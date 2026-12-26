/*
 * Inventory Management System
 * Purchase business rules and transactions
 * Backend/src/services/purchase.service.js
 */

'use strict';

const ACTIVE_PURCHASE_STATUSES = new Set(['draft', 'ordered']);

function createPurchaseService({ sequelize, Purchase, PurchaseItem, Product, Supplier }) {
	if (!sequelize || !Purchase || !PurchaseItem || !Product || !Supplier) {
		throw new Error('Purchase service requires sequelize, Purchase, PurchaseItem, Product, and Supplier.');
	}

	const includeItems = [{ model: PurchaseItem, as: 'items' }];

	function normalizeItems(items) {
		if (!Array.isArray(items) || items.length === 0) {
			throw new Error('A purchase must contain at least one item.');
		}

		return items.map((item, index) => {
			const productId = item.productId || item.product_id;
			const quantity = Number(item.quantity);
			const unitCost = Number(item.unitCost ?? item.unit_cost);

			if (!productId) throw new Error(`Item ${index + 1} requires a productId.`);
			if (!Number.isFinite(quantity) || quantity <= 0) {
				throw new Error(`Item ${index + 1} quantity must be greater than zero.`);
			}
			if (!Number.isFinite(unitCost) || unitCost < 0) {
				throw new Error(`Item ${index + 1} unit cost must be zero or greater.`);
			}

			return { productId, quantity, unitCost, subtotal: quantity * unitCost };
		});
	}

	async function createPurchase(data) {
		if (!data || !(data.supplierId || data.supplier_id)) {
			throw new Error('A supplierId is required.');
		}

		const items = normalizeItems(data.items);
		const status = data.status || 'draft';
		if (!ACTIVE_PURCHASE_STATUSES.has(status)) {
			throw new Error('New purchases must have draft or ordered status.');
		}

		return sequelize.transaction(async (transaction) => {
			const supplier = await Supplier.findByPk(data.supplierId || data.supplier_id, {
				transaction,
				lock: transaction.LOCK && transaction.LOCK.UPDATE,
			});
			if (!supplier) throw new Error('Supplier not found.');

			const productIds = [...new Set(items.map((item) => item.productId))];
			const products = await Product.findAll({ where: { id: productIds }, transaction });
			const foundIds = new Set(products.map((product) => String(product.id)));
			const missingId = productIds.find((id) => !foundIds.has(String(id)));
			if (missingId) throw new Error(`Product ${missingId} not found.`);

			const purchase = await Purchase.create({
				supplierId: data.supplierId || data.supplier_id,
				purchaseDate: data.purchaseDate || data.purchase_date || new Date(),
				status,
				notes: data.notes || null,
				total: items.reduce((sum, item) => sum + item.subtotal, 0),
			}, { transaction });

			await PurchaseItem.bulkCreate(items.map((item) => ({
				purchaseId: purchase.id,
				productId: item.productId,
				quantity: item.quantity,
				unitCost: item.unitCost,
				subtotal: item.subtotal,
			})), { transaction });

			return Purchase.findByPk(purchase.id, { include: includeItems, transaction });
		});
	}

	async function getPurchaseById(id) {
		const purchase = await Purchase.findByPk(id, { include: includeItems });
		if (!purchase) throw new Error('Purchase not found.');
		return purchase;
	}

	async function listPurchases(options = {}) {
		const limit = Math.min(Math.max(Number(options.limit) || 50, 1), 100);
		const offset = Math.max(Number(options.offset) || 0, 0);
		return Purchase.findAndCountAll({
			where: options.status ? { status: options.status } : undefined,
			include: includeItems,
			limit,
			offset,
			order: [['createdAt', 'DESC']],
			distinct: true,
		});
	}

	async function receivePurchase(id) {
		return sequelize.transaction(async (transaction) => {
			const purchase = await Purchase.findByPk(id, {
				include: includeItems,
				transaction,
				lock: transaction.LOCK && transaction.LOCK.UPDATE,
			});
			if (!purchase) throw new Error('Purchase not found.');
			if (!ACTIVE_PURCHASE_STATUSES.has(purchase.status)) {
				throw new Error(`Cannot receive a purchase with status "${purchase.status}".`);
			}

			const items = purchase.items || [];
			if (items.length === 0) throw new Error('A purchase without items cannot be received.');

			for (const item of items) {
				const product = await Product.findByPk(item.productId || item.product_id, {
					transaction,
					lock: transaction.LOCK && transaction.LOCK.UPDATE,
				});
				if (!product) throw new Error(`Product ${item.productId || item.product_id} not found.`);

				const quantity = Number(item.quantity);
				const currentStock = Number(product.stock ?? product.quantity ?? 0);
				if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(currentStock)) {
					throw new Error('Purchase item or product stock contains an invalid quantity.');
				}

				if (typeof product.increment === 'function') {
					await product.increment('stock', { by: quantity, transaction });
				} else {
					product.stock = currentStock + quantity;
					await product.save({ transaction });
				}
			}

			purchase.status = 'received';
			purchase.receivedAt = new Date();
			await purchase.save({ transaction });
			return purchase;
		});
	}

	async function cancelPurchase(id) {
		return sequelize.transaction(async (transaction) => {
			const purchase = await Purchase.findByPk(id, {
				transaction,
				lock: transaction.LOCK && transaction.LOCK.UPDATE,
			});
			if (!purchase) throw new Error('Purchase not found.');
			if (!ACTIVE_PURCHASE_STATUSES.has(purchase.status)) {
				throw new Error(`Cannot cancel a purchase with status "${purchase.status}".`);
			}

			purchase.status = 'cancelled';
			await purchase.save({ transaction });
			return purchase;
		});
	}

	return { createPurchase, getPurchaseById, listPurchases, receivePurchase, cancelPurchase };
}

module.exports = { createPurchaseService };

