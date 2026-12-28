/*
 * Inventory Management System
 * Reusable database queries using mysql2.
 * backend/src/models/roleModel.js 
 */

const db = require('../config/db');
const pool = typeof db.promise === 'function' ? db.promise() : db;

const findAll = async () => {
	const [rows] = await pool.execute(
		'SELECT id, name, description FROM roles ORDER BY name'
	);
	return rows;
};

const findById = async (id) => {
	const [rows] = await pool.execute(
		'SELECT id, name, description FROM roles WHERE id = ?',
		[id]
	);
	return rows[0] || null;
};

const create = async ({ name, description = null }) => {
	const [result] = await pool.execute(
		'INSERT INTO roles (name, description) VALUES (?, ?)',
		[name, description]
	);
	return { id: result.insertId, name, description };
};

const update = async (id, { name, description = null }) => {
	const [result] = await pool.execute(
		'UPDATE roles SET name = ?, description = ? WHERE id = ?',
		[name, description, id]
	);
	return result.affectedRows > 0;
};

const remove = async (id) => {
	const [result] = await pool.execute('DELETE FROM roles WHERE id = ?', [id]);
	return result.affectedRows > 0;
};

module.exports = { findAll, findById, create, update, remove };


