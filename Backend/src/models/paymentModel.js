/*
 * Inventory Management System
 * Payment reusable database queries using mysql2.
 * backend/src/models/paymentModel.js
 */

const db = require('../config/db');

const TABLE = 'payments';
const writableFields = new Set([
	'order_id',
	'amount',
	'payment_method',
	'payment_status',
	'transaction_id',
	'payment_date',
]);

const Payment = {
	async create(payment) {
		const fields = Object.keys(payment).filter((field) => writableFields.has(field));
		if (!fields.length) throw new Error('At least one valid payment field is required');

		const values = fields.map((field) => payment[field]);
		const placeholders = fields.map(() => '?').join(', ');
		const [result] = await db.execute(
			`INSERT INTO ${TABLE} (${fields.join(', ')}) VALUES (${placeholders})`,
			values,
		);
		return { id: result.insertId, ...payment };
	},

	async findById(id) {
		const [rows] = await db.execute(`SELECT * FROM ${TABLE} WHERE id = ? LIMIT 1`, [id]);
		return rows[0] || null;
	},

	async findByOrderId(orderId) {
		const [rows] = await db.execute(
			`SELECT * FROM ${TABLE} WHERE order_id = ? ORDER BY payment_date DESC, id DESC`,
			[orderId],
		);
		return rows;
	},

	async findAll({ payment_status, payment_method, limit = 50, offset = 0 } = {}) {
		const conditions = [];
		const values = [];

		if (payment_status !== undefined) {
			conditions.push('payment_status = ?');
			values.push(payment_status);
		}
		if (payment_method !== undefined) {
			conditions.push('payment_method = ?');
			values.push(payment_method);
		}

		const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
		const safeLimit = Math.max(1, Math.min(500, Number.parseInt(limit, 10) || 50));
		const safeOffset = Math.max(0, Number.parseInt(offset, 10) || 0);
		const [rows] = await db.execute(
			`SELECT * FROM ${TABLE} ${where} ORDER BY payment_date DESC, id DESC LIMIT ? OFFSET ?`,
			[...values, safeLimit, safeOffset],
		);
		return rows;
	},

	async update(id, updates) {
		const fields = Object.keys(updates).filter((field) => writableFields.has(field));
		if (!fields.length) throw new Error('At least one valid payment field is required');

		const assignments = fields.map((field) => `${field} = ?`).join(', ');
		const values = fields.map((field) => updates[field]);
		const [result] = await db.execute(
			`UPDATE ${TABLE} SET ${assignments} WHERE id = ?`,
			[...values, id],
		);
		return result.affectedRows > 0;
	},

	async delete(id) {
		const [result] = await db.execute(`DELETE FROM ${TABLE} WHERE id = ?`, [id]);
		return result.affectedRows > 0;
	},
};

module.exports = Payment;


