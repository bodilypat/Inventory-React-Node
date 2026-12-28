/*
 * Inventory Management System
 * Reusable database queries using mysql2.
 * backend/src/models/productModel.js 
 */

const db = require('../config/db');

const Product = {
	async create({ name, description = null, price, quantity = 0, category_id = null }) {
		const [result] = await db.execute(
			`INSERT INTO products (name, description, price, quantity, category_id)
			 VALUES (?, ?, ?, ?, ?)`,
			[name, description, price, quantity, category_id]
		);

		return this.getById(result.insertId);
	},

	async getAll() {
		const [rows] = await db.execute('SELECT * FROM products ORDER BY id DESC');
		return rows;
	},

	async getById(id) {
		const [rows] = await db.execute('SELECT * FROM products WHERE id = ?', [id]);
		return rows[0] || null;
	},

	async update(id, { name, description, price, quantity, category_id }) {
		const [result] = await db.execute(
			`UPDATE products
			 SET name = ?, description = ?, price = ?, quantity = ?, category_id = ?
			 WHERE id = ?`,
			[name, description, price, quantity, category_id, id]
		);

		return result.affectedRows ? this.getById(id) : null;
	},

	async delete(id) {
		const [result] = await db.execute('DELETE FROM products WHERE id = ?', [id]);
		return result.affectedRows > 0;
	}
};

module.exports = Product;

