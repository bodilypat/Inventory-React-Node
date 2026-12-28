/*
 * Inventory Management System
 * Reusable stock movement queries using mysql2.
 */

const db = require('../config/db');

// Supports both mysql2 pools/connections and mysql2/promise.
function execute(sql, params = []) {
	const connection = typeof db.promise === 'function' ? db.promise() : db;
	return connection.execute(sql, params);
}

async function create(movement) {
	const { product_id, movement_type, quantity, reference = null, notes = null } = movement;
	const [result] = await execute(
		`INSERT INTO stock_movements
			 (product_id, movement_type, quantity, reference, notes)
		 VALUES (?, ?, ?, ?, ?)`,
		[product_id, movement_type, quantity, reference, notes]
	);
	return getById(result.insertId);
}

async function getById(id) {
	const [rows] = await execute(
		'SELECT * FROM stock_movements WHERE id = ? LIMIT 1',
		[id]
	);
	return rows[0] || null;
}

async function getByProductId(productId, { limit = 100, offset = 0 } = {}) {
	const [rows] = await execute(
		`SELECT * FROM stock_movements
		 WHERE product_id = ?
		 ORDER BY created_at DESC, id DESC
		 LIMIT ? OFFSET ?`,
		[productId, Number(limit), Number(offset)]
	);
	return rows;
}

async function list({ productId, movementType, from, to, limit = 100, offset = 0 } = {}) {
	const conditions = [];
	const params = [];

	if (productId != null) {
		conditions.push('product_id = ?');
		params.push(productId);
	}
	if (movementType) {
		conditions.push('movement_type = ?');
		params.push(movementType);
	}
	if (from) {
		conditions.push('created_at >= ?');
		params.push(from);
	}
	if (to) {
		conditions.push('created_at <= ?');
		params.push(to);
	}

	const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
	const [rows] = await execute(
		`SELECT * FROM stock_movements ${where}
		 ORDER BY created_at DESC, id DESC
		 LIMIT ? OFFSET ?`,
		[...params, Number(limit), Number(offset)]
	);
	return rows;
}

module.exports = { create, getById, getByProductId, list };

