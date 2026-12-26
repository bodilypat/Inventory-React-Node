/*
 * Inventory Management System
 * Product business rules and transactions
 * Backend/src/services/product.service.js
 */

const Product = require('../models/product.model');
const Inventory = require('../models/inventory.model');

const { Op } = require('sequelize');

const productService = {
  async createProduct(data, transaction) {
    const normalized = {
      ...data,
      name: data.name?.trim(),
      sku: data.sku?.trim().toUpperCase()
    };

    if (!normalized.name) throw new Error('Product name is required');
    if (!normalized.sku) throw new Error('SKU is required');

    const existing = await Product.findOne({
      where: { sku: normalized.sku },
      transaction
    });

    if (existing) throw new Error('A product with this SKU already exists');

    const product = await Product.create(normalized, { transaction });

    if (normalized.initial_quantity !== undefined) {
      await Inventory.create({
        product_id: product.id,
        quantity: normalized.initial_quantity,
        reserved_quantity: 0
      }, { transaction });
    }

    return product;
  },

  async updateProduct(id, data, transaction) {
    const product = await Product.findByPk(id, { transaction });
    if (!product) throw new Error('Product not found');

    const updates = { ...data };
    if (updates.name !== undefined) {
      updates.name = updates.name.trim();
      if (!updates.name) throw new Error('Product name is required');
    }

    if (updates.sku !== undefined) {
      updates.sku = updates.sku.trim().toUpperCase();
      if (!updates.sku) throw new Error('SKU is required');

      const existing = await Product.findOne({
        where: { sku: updates.sku, id: { [Op.ne]: id } },
        transaction
      });
      if (existing) throw new Error('A product with this SKU already exists');
    }

    delete updates.initial_quantity;
    delete updates.quantity;

    await product.update(updates, { transaction });
    return product;
  },

  async deleteProduct(id, transaction) {
    const product = await Product.findByPk(id, { transaction });
    if (!product) throw new Error('Product not found');

    const inventory = await Inventory.findOne({
      where: { product_id: id },
      transaction
    });

    if (inventory && (inventory.quantity > 0 || inventory.reserved_quantity > 0)) {
      throw new Error('Cannot delete a product with stock');
    }

    await Inventory.destroy({ where: { product_id: id }, transaction });
    await product.destroy({ transaction });
    return { id, deleted: true };
  },

  async getProductById(id, options = {}) {
    const product = await Product.findByPk(id, {
      include: options.include || undefined,
      transaction: options.transaction
    });

    if (!product) throw new Error('Product not found');
    return product;
  },

  async listProducts(filters = {}, options = {}) {
    const page = Math.max(Number(filters.page) || 1, 1);
    const limit = Math.min(Math.max(Number(filters.limit) || 20, 1), 100);
    const offset = (page - 1) * limit;

    const where = {};

    if (filters.category_id) where.category_id = filters.category_id;
    if (filters.status) where.status = filters.status;
    if (filters.search) {
      const search = `%${filters.search.trim()}%`;
      where[Op.or] = [
        { name: { [Op.iLike]: search } },
        { sku: { [Op.iLike]: search } }
      ];
    }

    return Product.findAndCountAll({
      where,
      include: options.include,
      limit,
      offset,
      order: options.order || [['name', 'ASC']],
      transaction: options.transaction
    });
  },

  async adjustStock(productId, quantityChange, transaction) {
    if (!Number.isFinite(Number(quantityChange)) || Number(quantityChange) === 0) {
      throw new Error('Quantity change must be a non-zero number');
    }

    const product = await Product.findByPk(productId, { transaction });
    if (!product) throw new Error('Product not found');

    let inventory = await Inventory.findOne({
      where: { product_id: productId },
      transaction,
      lock: transaction ? transaction.LOCK.UPDATE : undefined
    });

    if (!inventory) {
      inventory = await Inventory.create({
        product_id: productId,
        quantity: 0,
        reserved_quantity: 0
      }, { transaction });
    }

    const nextQuantity = inventory.quantity + Number(quantityChange);
    if (nextQuantity < 0) throw new Error('Insufficient stock');

    await inventory.update({ quantity: nextQuantity }, { transaction });
    return inventory;
  },

  async reserveStock(productId, quantity, transaction) {
    const amount = Number(quantity);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Reservation quantity must be greater than zero');
    }

    const inventory = await Inventory.findOne({
      where: { product_id: productId },
      transaction,
      lock: transaction ? transaction.LOCK.UPDATE : undefined
    });

    if (!inventory) throw new Error('Product inventory not found');

    const available = inventory.quantity - inventory.reserved_quantity;
    if (available < amount) throw new Error('Insufficient available stock');

    await inventory.update({
      reserved_quantity: inventory.reserved_quantity + amount
    }, { transaction });

    return inventory;
  },

  async releaseReservation(productId, quantity, transaction) {
    const amount = Number(quantity);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Release quantity must be greater than zero');
    }

    const inventory = await Inventory.findOne({
      where: { product_id: productId },
      transaction,
      lock: transaction ? transaction.LOCK.UPDATE : undefined
    });

    if (!inventory) throw new Error('Product inventory not found');

    if (inventory.reserved_quantity < amount) {
      throw new Error('Reservation quantity is insufficient');
    }

    await inventory.update({
      reserved_quantity: inventory.reserved_quantity - amount
    }, { transaction });

    return inventory;
  }
};

module.exports = productService;

