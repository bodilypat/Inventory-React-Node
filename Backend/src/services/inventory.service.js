/*
 * Inventory Management System
 * Inventory business rules and transactions
 * Backend/src/services/inventory.service.js
 */

/**
 * Inventory service.
 *
 * This service contains domain rules only. Persistence can be supplied either
 * as a repository (findById/update/create) or as a model with
 * findById/findByPk/get? and save/update methods.
 */
class InventoryService {
  constructor({ repository, transactionManager, now = () => new Date() } = {}) {
    this.repository = repository;
    this.transactionManager = transactionManager;
    this.now = now;
  }

  assertPositive(value, name) {
    if (!Number.isFinite(Number(value)) || Number(value) <= 0) {
      throw new Error(`${name} must be greater than zero`);
    }
  }

  assertQuantity(quantity) {
    if (!Number.isInteger(Number(quantity)) || Number(quantity) < 0) {
      throw new Error('quantity must be a non-negative integer');
    }
  }

  async runInTransaction(work) {
    if (!this.transactionManager) return work(null);

    if (typeof this.transactionManager.transaction === 'function') {
      return this.transactionManager.transaction(work);
    }
    if (typeof this.transactionManager === 'function') {
      return this.transactionManager(work);
    }
    throw new Error('Invalid transaction manager');
  }

  async findById(id, transaction) {
    if (!this.repository) throw new Error('Inventory repository is not configured');

    const item = typeof this.repository.findById === 'function'
      ? await this.repository.findById(id, transaction ? { transaction } : undefined)
      : typeof this.repository.findByPk === 'function'
        ? await this.repository.findByPk(id, transaction ? { transaction } : undefined)
        : null;

    if (!item) throw new Error('Inventory item not found');
    return item;
  }

  getItemQuantity(item) {
    const quantity = item.quantity ?? item.stock ?? item.quantityOnHand;
    if (quantity === undefined) throw new Error('Inventory item has no quantity');
    return Number(quantity);
  }

  getReorderLevel(item) {
    return Number(item.reorderLevel ?? item.minimumStock ?? item.minStock ?? 0);
  }

  async persist(item, changes, transaction) {
    if (typeof this.repository?.update === 'function') {
      const id = item.id ?? item._id;
      return this.repository.update(id, changes, transaction ? { transaction } : undefined);
    }

    if (typeof item.set === 'function') item.set(changes);
    else Object.assign(item, changes);

    if (typeof item.save === 'function') await item.save(transaction ? { transaction } : undefined);
    return item;
  }

  async create(data = {}) {
    if (!data.sku || !String(data.sku).trim()) throw new Error('sku is required');
    if (data.quantity !== undefined) this.assertQuantity(data.quantity);

    const quantity = data.quantity === undefined ? 0 : Number(data.quantity);
    const reorderLevel = data.reorderLevel === undefined
      ? 0
      : Number(data.reorderLevel);

    if (!Number.isInteger(reorderLevel) || reorderLevel < 0) {
      throw new Error('reorderLevel must be a non-negative integer');
    }

    return this.runInTransaction(async (transaction) => {
      if (typeof this.repository?.exists === 'function') {
        const exists = await this.repository.exists(
          { sku: data.sku.trim() },
          transaction ? { transaction } : undefined
        );
        if (exists) throw new Error('SKU already exists');
      }

      if (typeof this.repository?.create !== 'function') {
        throw new Error('Inventory repository is not configured for create');
      }

      return this.repository.create({
        ...data,
        sku: data.sku.trim().toUpperCase(),
        quantity,
        reorderLevel,
        reservedQuantity: 0,
        createdAt: this.now(),
        updatedAt: this.now()
      }, transaction ? { transaction } : undefined);
    });
  }

  async checkAvailability(id, quantity) {
    this.assertPositive(quantity, 'quantity');
    this.assertQuantity(quantity);

    const item = await this.findById(id);
    const onHand = this.getItemQuantity(item);
    const reserved = Number(item.reservedQuantity ?? 0);

    const available = onHand - reserved;
    return { available, sufficient: available >= Number(quantity) };
  }

  async reserveStock(id, quantity) {
    this.assertPositive(quantity, 'quantity');
    this.assertQuantity(quantity);

    return this.runInTransaction(async (transaction) => {
      const item = await this.findById(id, transaction);
      const onHand = this.getItemQuantity(item);
      const reserved = Number(item.reservedQuantity ?? 0);
      const requested = Number(quantity);

      if (onHand - reserved < requested) {
        throw new Error('Insufficient available stock');
      }

      const result = await this.persist(item, {
        reservedQuantity: reserved + requested,
        updatedAt: this.now()
      }, transaction);

      return { item: result, reservedQuantity: reserved + requested };
    });
  }

  async releaseReservation(id, quantity) {
    this.assertPositive(quantity, 'quantity');
    this.assertQuantity(quantity);

    return this.runInTransaction(async (transaction) => {
      const item = await this.findById(id, transaction);
      const reserved = Number(item.reservedQuantity ?? 0);
      const requested = Number(quantity);

      if (requested > reserved) {
        throw new Error('Cannot release more stock than is reserved');
      }

      const reservedQuantity = reserved - requested;
      const result = await this.persist(item, {
        reservedQuantity,
        updatedAt: this.now()
      }, transaction);

      return { item: result, reservedQuantity };
    });
  }

  async receiveStock(id, quantity, reference = null) {
    this.assertPositive(quantity, 'quantity');
    this.assertQuantity(quantity);

    return this.runInTransaction(async (transaction) => {
      const item = await this.findById(id, transaction);
      const quantityOnHand = this.getItemQuantity(item) + Number(quantity);

      return this.persist(item, {
        quantity: quantityOnHand,
        stock: quantityOnHand,
        quantityOnHand,
        lastReceivedAt: this.now(),
        lastReference: reference,
        updatedAt: this.now()
      }, transaction);
    });
  }

  async dispatchStock(id, quantity, reference = null) {
    this.assertPositive(quantity, 'quantity');
    this.assertQuantity(quantity);

    return this.runInTransaction(async (transaction) => {
      const item = await this.findById(id, transaction);
      const reserved = Number(item.reservedQuantity ?? 0);
      const onHand = this.getItemQuantity(item);
      const requested = Number(quantity);

      if (onHand - reserved < requested) {
        throw new Error('Insufficient available stock');
      }

      const quantityOnHand = onHand - requested;
      return this.persist(item, {
        quantity: quantityOnHand,
        stock: quantityOnHand,
        quantityOnHand,
        reservedQuantity: Math.max(0, reserved - requested),
        lastDispatchedAt: this.now(),
        lastReference: reference,
        updatedAt: this.now()
      }, transaction);
    });
  }

  async adjustStock(id, quantity, reason = null) {
    this.assertQuantity(quantity);

    return this.runInTransaction(async (transaction) => {
      const item = await this.findById(id, transaction);
      const onHand = this.getItemQuantity(item);
      const reserved = Number(item.reservedQuantity ?? 0);

      if (Number(quantity) < reserved) {
        throw new Error('Adjusted quantity cannot be below reserved stock');
      }

      return this.persist(item, {
        quantity: Number(quantity),
        stock: Number(quantity),
        quantityOnHand: Number(quantity),
        lastAdjustment: {
          previousQuantity: onHand,
          quantity: Number(quantity),
          reason,
          adjustedAt: this.now()
        },
        updatedAt: this.now()
      }, transaction);
    });
  }

  async transferStock(fromId, toId, quantity) {
    this.assertPositive(quantity, 'quantity');
    this.assertQuantity(quantity);
    if (String(fromId) === String(toId)) throw new Error('Source and destination must differ');

    return this.runInTransaction(async (transaction) => {
      const source = await this.findById(fromId, transaction);
      const destination = await this.findById(toId, transaction);
      const sourceAvailable = this.getItemQuantity(source) - Number(source.reservedQuantity ?? 0);
      const requested = Number(quantity);

      if (sourceAvailable < requested) throw new Error('Insufficient available stock');

      const sourceQuantity = this.getItemQuantity(source) - requested;
      const destinationQuantity = this.getItemQuantity(destination) + requested;

      await this.persist(source, {
        quantity: sourceQuantity,
        stock: sourceQuantity,
        quantityOnHand: sourceQuantity,
        updatedAt: this.now()
      }, transaction);

      return this.persist(destination, {
        quantity: destinationQuantity,
        stock: destinationQuantity,
        quantityOnHand: destinationQuantity,
        updatedAt: this.now()
      }, transaction);
    });
  }

  async getLowStockItems(items) {
    if (!items) {
      if (typeof this.repository?.findLowStock === 'function') {
        return this.repository.findLowStock();
      }
      if (typeof this.repository?.findAll === 'function') {
        items = await this.repository.findAll();
      } else {
        throw new Error('Inventory repository cannot list items');
      }
    }

    return items.filter((item) =>
      this.getItemQuantity(item) <= this.getReorderLevel(item)
    );
  }
}

module.exports = InventoryService;
module.exports.InventoryService = InventoryService;

// Named exports keep both destructured and default import styles working.
module.exports.checkAvailability = (service, id, quantity) =>
  (service || new InventoryService()).checkAvailability(id, quantity);
module.exports.reserveStock = (service, id, quantity) =>
  (service || new InventoryService()).reserveStock(id, quantity);
module.exports.receiveStock = (service, id, quantity, reference) =>
  (service || new InventoryService()).receiveStock(id, quantity, reference);
module.exports.dispatchStock = (service, id, quantity, reference) =>
  (service || new InventoryService()).dispatchStock(id, quantity, reference);
module.exports.adjustStock = (service, id, quantity, reason) =>
  (service || new InventoryService()).adjustStock(id, quantity, reason);
module.exports.transferStock = (service, fromId, toId, quantity) =>
  (service || new InventoryService()).transferStock(fromId, toId, quantity);


