/*
 * Inventory Management System
 * Sale Item reusable database queries using mysql2.
 * backend/src/models/saleItemModel.js
 */

const db = require('../config/db');

const SaleItem = {
	async create({ sale_id, product_id, quantity, unit_price, subtotal }) {
		const [result] = await db.execute(
			`INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, subtotal)
			 VALUES (?, ?, ?, ?, ?)`,
			[sale_id, product_id, quantity, unit_price, subtotal]
		);

		return { id: result.insertId, sale_id, product_id, quantity, unit_price, subtotal };
	},

	async findById(id) {
		const [rows] = await db.execute(
			'SELECT * FROM sale_items WHERE id = ? LIMIT 1',
			[id]
		);
		return rows[0] || null;
	},

	async findBySaleId(saleId) {
		const [rows] = await db.execute(
			'SELECT * FROM sale_items WHERE sale_id = ? ORDER BY id',
			[saleId]
		);
		return rows;
	},

	async update(id, { product_id, quantity, unit_price, subtotal }) {
		const [result] = await db.execute(
			`UPDATE sale_items
			 SET product_id = ?, quantity = ?, unit_price = ?, subtotal = ?
			 WHERE id = ?`,
			[product_id, quantity, unit_price, subtotal, id]
		);
		return result.affectedRows > 0;
	},

	async delete(id) {
		const [result] = await db.execute(
			'DELETE FROM sale_items WHERE id = ?',
			[id]
		);
		return result.affectedRows > 0;
	},

	async deleteBySaleId(saleId) {
		const [result] = await db.execute(
			'DELETE FROM sale_items WHERE sale_id = ?',
			[saleId]
		);
		return result.affectedRows;
	}
};

module.exports = SaleItem;
