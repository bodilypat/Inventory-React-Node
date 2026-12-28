/*
 * Inventory Management System
 * Inventory reusable database queries using mysql2.
 * backend/src/models/inventoryModel.js 
 */

const db = require('../config/db');

const TABLE = 'inventory';
const COLUMNS = ['name', 'description', 'quantity', 'unit_price', 'category', 'sku'];

async function findAll() {
	const [rows] = await db.execute(`SELECT * FROM ${TABLE} ORDER BY id DESC`);
	return rows;
}

async function findById(id) {
	const [rows] = await db.execute(`SELECT * FROM ${TABLE} WHERE id = ? LIMIT 1`, [id]);
	return rows[0] || null;
}

async function findBySku(sku) {
	const [rows] = await db.execute(`SELECT * FROM ${TABLE} WHERE sku = ? LIMIT 1`, [sku]);
	return rows[0] || null;
}

async function search(term) {
	const value = `%${term}%`;
	const [rows] = await db.execute(
		`SELECT * FROM ${TABLE}
		 WHERE name LIKE ? OR sku LIKE ? OR category LIKE ?
		 ORDER BY name ASC`,
		[value, value, value]
	);
	return rows;
}

async function create(item) {
	const columns = COLUMNS.filter((column) => item[column] !== undefined);
	if (!columns.length) throw new Error('No inventory fields provided');

	const placeholders = columns.map(() => '?').join(', ');
	const values = columns.map((column) => item[column]);
	const [result] = await db.execute(
		`INSERT INTO ${TABLE} (${columns.join(', ')}) VALUES (${placeholders})`,
		values
	);
	return findById(result.insertId);
}

async function update(id, changes) {
	const columns = COLUMNS.filter((column) => changes[column] !== undefined);
	if (!columns.length) throw new Error('No valid inventory fields provided');

	const assignments = columns.map((column) => `${column} = ?`).join(', ');
	const values = columns.map((column) => changes[column]);
	const [result] = await db.execute(
		`UPDATE ${TABLE} SET ${assignments} WHERE id = ?`,
		[...values, id]
	);
	return result.affectedRows ? findById(id) : null;
}

async function remove(id) {
	const [result] = await db.execute(`DELETE FROM ${TABLE} WHERE id = ?`, [id]);
	return result.affectedRows > 0;
}

module.exports = { findAll, findById, findBySku, search, create, update, remove };

