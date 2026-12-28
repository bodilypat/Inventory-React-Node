/*
 * Inventory Management System
 * Reusable database queries using mysql2.
 * backend/src/models/userModel.js 
 */

const db = require('../config/db');

// Keep column names fixed; values are always passed separately to mysql2.
const editableFields = new Set(['username', 'email', 'password', 'role']);

async function createUser({ username, email, password, role = 'user' }) {
	const [result] = await db.execute(
		'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
		[username, email, password, role]
	);

	return { id: result.insertId, username, email, role };
}

async function getUsers() {
	const [rows] = await db.execute(
		'SELECT id, username, email, role FROM users ORDER BY id'
	);
	return rows;
}

async function getUserById(id) {
	const [rows] = await db.execute('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
	return rows[0] || null;
}

async function getUserByEmail(email) {
	const [rows] = await db.execute('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
	return rows[0] || null;
}

async function updateUser(id, updates) {
	const fields = Object.keys(updates).filter((field) => editableFields.has(field));
	if (fields.length === 0) return getUserById(id);

	const setClause = fields.map((field) => `\`${field}\` = ?`).join(', ');
	const values = fields.map((field) => updates[field]);
	await db.execute(`UPDATE users SET ${setClause} WHERE id = ?`, [...values, id]);
	return getUserById(id);
}

async function deleteUser(id) {
	const [result] = await db.execute('DELETE FROM users WHERE id = ?', [id]);
	return result.affectedRows > 0;
}

module.exports = {
	createUser,
	getUsers,
	getUserById,
	getUserByEmail,
	updateUser,
	deleteUser,
};
