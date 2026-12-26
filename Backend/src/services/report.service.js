/*
 * Inventory Management System
 * Report business rules and transactions
 * Backend/src/services/report.service.js
 */

'use strict';

const db = require('../models');

const MODEL_CANDIDATES = {
	products: ['Product', 'Products', 'Item', 'Items'],
	sales: ['Sale', 'Sales', 'Order', 'Orders'],
	purchases: ['Purchase', 'Purchases'],
};

function getModel(type) {
	const models = db.models || db;
	const model = MODEL_CANDIDATES[type].map((name) => models[name]).find(Boolean);
	if (!model || typeof model.findAll !== 'function') {
		throw new Error(`No ${type} model is configured for reporting`);
	}
	return model;
}

function toPlain(record) {
	return record && typeof record.get === 'function'
		? record.get({ plain: true })
		: record;
}

function numberFrom(record, fields) {
	for (const field of fields) {
		const value = record[field];
		if (value !== null && value !== undefined && value !== '') {
			const number = Number(value);
			if (Number.isFinite(number)) return number;
		}
	}
	return 0;
}

function makeDateFilter(from, to) {
	const start = from ? new Date(from) : null;
	const end = to ? new Date(to) : null;
	if (start && Number.isNaN(start.getTime())) throw new TypeError('from must be a valid date');
	if (end && Number.isNaN(end.getTime())) throw new TypeError('to must be a valid date');
	if (start && end && start > end) throw new RangeError('from must not be later than to');
	if (!start && !end) return {};

	const { Op } = require('sequelize');
	const range = {};
	if (start) range[Op.gte] = start;
	if (end) range[Op.lte] = end;
	return { createdAt: range };
}

async function inReadTransaction(callback) {
	if (!db.sequelize || typeof db.sequelize.transaction !== 'function') return callback();
	return db.sequelize.transaction({ readOnly: true }, callback);
}

async function findRecords(model, options, transaction) {
	return model.findAll({ ...options, ...(transaction ? { transaction } : {}) });
}

/** Return current inventory, valuation, and products at or below their reorder level. */
async function getInventoryReport() {
	return inReadTransaction(async (transaction) => {
		const products = (await findRecords(getModel('products'), {
			order: [['name', 'ASC']],
		}, transaction)).map(toPlain);

		const records = products.map((product) => {
			const quantity = numberFrom(product, ['quantity', 'stockQuantity', 'stock', 'onHand']);
			const unitCost = numberFrom(product, ['costPrice', 'purchasePrice', 'unitCost', 'price']);
			return { ...product, quantity, stockValue: quantity * unitCost };
		});
		const lowStock = records.filter((product) => {
			const reorderLevel = numberFrom(product, ['reorderLevel', 'minimumStock', 'lowStockThreshold']);
			return product.quantity <= reorderLevel;
		});

		return {
			generatedAt: new Date().toISOString(),
			products: records,
			lowStock,
			summary: {
				productCount: records.length,
				totalUnits: records.reduce((sum, product) => sum + product.quantity, 0),
				stockValue: records.reduce((sum, product) => sum + product.stockValue, 0),
				lowStockCount: lowStock.length,
			},
		};
	});
}

/** Return a date-filtered sales or purchase report with summaries and pagination. */
async function getActivityReport(type, options = {}) {
	if (type !== 'sales' && type !== 'purchases') {
		throw new TypeError('type must be sales or purchases');
	}
	const limit = options.limit === undefined ? 100 : Number(options.limit);
	const offset = options.offset === undefined ? 0 : Number(options.offset);
	if (!Number.isInteger(limit) || limit < 1 || limit > 1000) {
		throw new RangeError('limit must be an integer from 1 to 1000');
	}
	if (!Number.isInteger(offset) || offset < 0) throw new RangeError('offset must be a non-negative integer');

	return inReadTransaction(async (transaction) => {
		const records = (await findRecords(getModel(type), {
			where: makeDateFilter(options.from, options.to),
			order: [['createdAt', 'DESC']],
		}, transaction)).map(toPlain);
		const totalAmount = records.reduce((sum, record) => sum + numberFrom(record, [
			'totalAmount', 'grandTotal', 'total', 'amount', 'purchaseTotal',
		]), 0);

		return {
			generatedAt: new Date().toISOString(),
			period: { from: options.from || null, to: options.to || null },
			records: records.slice(offset, offset + limit),
			pagination: { total: records.length, limit, offset },
			summary: {
				count: records.length,
				totalAmount,
				averageAmount: records.length ? totalAmount / records.length : 0,
			},
		};
	});
}

/** Combine the principal inventory and transaction metrics for a dashboard. */
async function getDashboardReport(options = {}) {
	const [inventory, sales, purchases] = await Promise.all([
		getInventoryReport(),
		getActivityReport('sales', { ...options, limit: 1000, offset: 0 }),
		getActivityReport('purchases', { ...options, limit: 1000, offset: 0 }),
	]);
	return {
		generatedAt: new Date().toISOString(),
		inventory: inventory.summary,
		sales: sales.summary,
		purchases: purchases.summary,
	};
}

module.exports = { getInventoryReport, getActivityReport, getDashboardReport };

