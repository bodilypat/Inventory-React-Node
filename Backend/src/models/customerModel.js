/*
 * Inventory Management System
 * Customer reusable database queries using mysql2.
 * backend/src/models/customerModel.js
 */

const pool = require('../config/db');
const db = typeof pool.promise === 'function' ? pool.promise() : pool;

const CUSTOMER_FIELDS = ['customer_name', 'email', 'phone', 'address'];

async function getAllCustomers() {
	const [rows] = await db.query('SELECT * FROM customers ORDER BY customer_id DESC');
	return rows;
}

async function getCustomerById(customerId) {
	const [rows] = await db.query(
		'SELECT * FROM customers WHERE customer_id = ?',
		[customerId]
	);
	return rows[0] || null;
}

async function createCustomer(customer) {
	const fields = CUSTOMER_FIELDS.filter((field) => customer[field] !== undefined);
	if (fields.length === 0) {
		throw new Error('At least one customer field is required');
	}

	const values = fields.map((field) => customer[field]);
	const placeholders = fields.map(() => '?').join(', ');
	const [result] = await db.query(
		`INSERT INTO customers (${fields.join(', ')}) VALUES (${placeholders})`,
		values
	);
	return getCustomerById(result.insertId);
}

async function updateCustomer(customerId, customer) {
	const fields = CUSTOMER_FIELDS.filter((field) => customer[field] !== undefined);
	if (fields.length === 0) {
		throw new Error('At least one customer field is required');
	}

	const assignments = fields.map((field) => `${field} = ?`).join(', ');
	const values = fields.map((field) => customer[field]);
	await db.query(
		`UPDATE customers SET ${assignments} WHERE customer_id = ?`,
		[...values, customerId]
	);
	return getCustomerById(customerId);
}

async function deleteCustomer(customerId) {
	const [result] = await db.query(
		'DELETE FROM customers WHERE customer_id = ?',
		[customerId]
	);
	return result.affectedRows > 0;
}

module.exports = {
	getAllCustomers,
	getCustomerById,
	createCustomer,
	updateCustomer,
	deleteCustomer,
};

