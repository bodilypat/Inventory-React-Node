/*
 * Inventory Management System
 * Sale reusable database queries using mysql2.
 * backend/src/models/saleModel.js
 */

const pool = require('../config/db');

const getAllSales = async () => {
	const [rows] = await pool.query('SELECT * FROM sales ORDER BY sale_date DESC');
	return rows;
};

const getSaleById = async (saleId) => {
	const [rows] = await pool.execute(
		'SELECT * FROM sales WHERE sale_id = ?',
		[saleId]
	);
	return rows[0] || null;
};

const createSale = async ({ customer_id, user_id, total_amount, payment_method, sale_date }) => {
	const [result] = await pool.execute(
		`INSERT INTO sales (customer_id, user_id, total_amount, payment_method, sale_date)
		 VALUES (?, ?, ?, ?, ?)`,
		[customer_id, user_id, total_amount, payment_method, sale_date]
	);
	return getSaleById(result.insertId);
};

const updateSale = async (saleId, { customer_id, user_id, total_amount, payment_method, sale_date }) => {
	const [result] = await pool.execute(
		`UPDATE sales
		 SET customer_id = ?, user_id = ?, total_amount = ?, payment_method = ?, sale_date = ?
		 WHERE sale_id = ?`,
		[customer_id, user_id, total_amount, payment_method, sale_date, saleId]
	);
	return result.affectedRows > 0 ? getSaleById(saleId) : null;
};

const deleteSale = async (saleId) => {
	const [result] = await pool.execute(
		'DELETE FROM sales WHERE sale_id = ?',
		[saleId]
	);
	return result.affectedRows > 0;
};

module.exports = {
	getAllSales,
	getSaleById,
	createSale,
	updateSale,
	deleteSale,
};

