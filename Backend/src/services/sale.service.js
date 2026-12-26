/*
 * Inventory Management System
 * Sale business rules and transactions
 * Backend/src/services/sale.service.js
 */

const models = require('../models');

const { Sale, SaleItem, Product, sequelize } = models;

class SaleServiceError extends Error {
	constructor(message, statusCode = 400) {
		super(message);
		this.name = 'SaleServiceError';
		this.statusCode = statusCode;
	}
}

function requireModel(model, name) {
	if (!model) throw new Error(`${name} model is not configured`);
	return model;
}

function fieldFor(model, candidates) {
	const attributes = model.rawAttributes || {};
	return candidates.find((field) => Object.prototype.hasOwnProperty.call(attributes, field)) || candidates[0];
}

function filteredRecord(values, model) {
	if (!model.rawAttributes) return values;
	return Object.fromEntries(Object.entries(values).filter(([key]) => model.rawAttributes[key]));
}

function positiveInteger(value, label) {
	const number = Number(value);
	if (!Number.isSafeInteger(number) || number <= 0) {
		throw new SaleServiceError(`${label} must be a positive integer`);
	}
	return number;
}

function money(value, label) {
	const number = Number(value || 0);
	if (!Number.isFinite(number) || number < 0) {
		throw new SaleServiceError(`${label} must be a non-negative number`);
	}
	return Math.round((number + Number.EPSILON) * 100) / 100;
}

async function createSale(data = {}) {
	requireModel(Sale, 'Sale');
	requireModel(SaleItem, 'SaleItem');
	requireModel(Product, 'Product');
	if (!sequelize) throw new Error('Sequelize instance is not configured');
	if (!Array.isArray(data.items) || data.items.length === 0) {
		throw new SaleServiceError('A sale must contain at least one item');
	}

	const transaction = await sequelize.transaction();
	try {
		const productIdField = fieldFor(Product, ['id', 'productId']);
		const stockField = fieldFor(Product, ['stock', 'quantity', 'stockQuantity', 'currentStock']);
		const priceField = fieldFor(Product, ['price', 'sellingPrice', 'unitPrice']);
		const itemProductField = fieldFor(SaleItem, ['productId', 'ProductId']);
		const itemQuantityField = fieldFor(SaleItem, ['quantity', 'qty']);
		const itemPriceField = fieldFor(SaleItem, ['unitPrice', 'price']);
		const itemTotalField = fieldFor(SaleItem, ['lineTotal', 'total', 'subtotal']);
		const saleItems = [];
		let subtotal = 0;

		for (const item of data.items) {
			if (!item || item.productId == null) throw new SaleServiceError('Each item must have a productId');
			const quantity = positiveInteger(item.quantity, 'Item quantity');
			const product = await Product.findByPk(item.productId, {
				transaction,
				...(transaction.LOCK ? { lock: transaction.LOCK.UPDATE } : {}),
			});
			if (!product) throw new SaleServiceError(`Product ${item.productId} was not found`, 404);

			const available = Number(product[stockField]);
			if (!Number.isFinite(available) || available < quantity) {
				throw new SaleServiceError(`Insufficient stock for product ${item.productId}`);
			}
			const unitPrice = money(product[priceField], `Price for product ${item.productId}`);
			const lineTotal = money(unitPrice * quantity, 'Item total');
			subtotal = money(subtotal + lineTotal, 'Sale subtotal');

			await product.update({ [stockField]: available - quantity }, { transaction });
			saleItems.push(filteredRecord({
				[itemProductField]: product[productIdField],
				[itemQuantityField]: quantity,
				[itemPriceField]: unitPrice,
				[itemTotalField]: lineTotal,
			}, SaleItem));
		}

		const discount = money(data.discount, 'Discount');
		const tax = money(data.tax, 'Tax');
		if (discount > subtotal) throw new SaleServiceError('Discount cannot exceed the sale subtotal');
		const total = money(subtotal - discount + tax, 'Sale total');
		const sale = await Sale.create(filteredRecord({
			customerId: data.customerId ?? null,
			subtotal,
			discount,
			tax,
			total,
			status: 'completed',
		}, Sale), { transaction });

		const saleIdField = fieldFor(SaleItem, ['saleId', 'SaleId']);
		await SaleItem.bulkCreate(
			saleItems.map((line) => ({ ...line, [saleIdField]: sale.id ?? sale.saleId })),
			{ transaction },
		);
		await transaction.commit();
		return sale;
	} catch (error) {
		await transaction.rollback();
		throw error;
	}
}

async function getSaleById(id) {
	requireModel(Sale, 'Sale');
	const options = SaleItem ? { include: [{ model: SaleItem, as: 'items', required: false }] } : {};
	const sale = await Sale.findByPk(id, options);
	if (!sale) throw new SaleServiceError('Sale was not found', 404);
	return sale;
}

async function listSales({ page = 1, limit = 50 } = {}) {
	requireModel(Sale, 'Sale');
	const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
	const safePage = Math.max(Number(page) || 1, 1);
	return Sale.findAndCountAll({
		limit: safeLimit,
		offset: (safePage - 1) * safeLimit,
		order: [['createdAt', 'DESC']],
	});
}

async function cancelSale(id) {
	requireModel(Sale, 'Sale');
	requireModel(SaleItem, 'SaleItem');
	requireModel(Product, 'Product');
	if (!sequelize) throw new Error('Sequelize instance is not configured');

	const transaction = await sequelize.transaction();
	try {
		const sale = await Sale.findByPk(id, {
			transaction,
			...(transaction.LOCK ? { lock: transaction.LOCK.UPDATE } : {}),
		});
		if (!sale) throw new SaleServiceError('Sale was not found', 404);
		if (sale.status === 'cancelled') throw new SaleServiceError('Sale is already cancelled');

		const saleIdField = fieldFor(SaleItem, ['saleId', 'SaleId']);
		const items = await SaleItem.findAll({ where: { [saleIdField]: id }, transaction });
		const productIdField = fieldFor(Product, ['id', 'productId']);
		const stockField = fieldFor(Product, ['stock', 'quantity', 'stockQuantity', 'currentStock']);
		const itemProductField = fieldFor(SaleItem, ['productId', 'ProductId']);
		const itemQuantityField = fieldFor(SaleItem, ['quantity', 'qty']);

		for (const item of items) {
			const productId = item[itemProductField];
			const product = await Product.findByPk(productId, {
				transaction,
				...(transaction.LOCK ? { lock: transaction.LOCK.UPDATE } : {}),
			});
			if (!product) throw new SaleServiceError(`Product ${productId} was not found`, 404);
			await product.update({
				[stockField]: Number(product[stockField]) + Number(item[itemQuantityField]),
			}, { transaction });
		}

		await sale.update({ status: 'cancelled' }, { transaction });
		await transaction.commit();
		return sale;
	} catch (error) {
		await transaction.rollback();
		throw error;
	}
}

module.exports = { createSale, getSaleById, listSales, cancelSale, SaleServiceError };

