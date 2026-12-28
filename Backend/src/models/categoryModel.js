/*
 * Inventory Management System
 * Category reusable database queries using mysql2.
 * backend/src/models/categoryModel.js 
 */

const db = require('../config/db');
const pool = typeof db.promise === 'function' ? db.promise() : db;

const listCategories = async () => {
	const [rows] = await pool.execute(
		'SELECT category_id, category_name, description FROM categories ORDER BY category_name'
	);
	return rows;
};

const getCategoryById = async (categoryId) => {
	const [rows] = await pool.execute(
		'SELECT category_id, category_name, description FROM categories WHERE category_id = ?',
		[categoryId]
	);
	return rows[0] || null;
};

const createCategory = async ({ category_name, description = null }) => {
	const [result] = await pool.execute(
		'INSERT INTO categories (category_name, description) VALUES (?, ?)',
		[category_name, description]
	);
	return { category_id: result.insertId, category_name, description };
};

const updateCategory = async (categoryId, { category_name, description = null }) => {
	const [result] = await pool.execute(
		'UPDATE categories SET category_name = ?, description = ? WHERE category_id = ?',
		[category_name, description, categoryId]
	);
	return result.affectedRows > 0;
};

const deleteCategory = async (categoryId) => {
	const [result] = await pool.execute(
		'DELETE FROM categories WHERE category_id = ?',
		[categoryId]
	);
	return result.affectedRows > 0;
};

module.exports = {
	listCategories,
	getCategoryById,
	createCategory,
	updateCategory,
	deleteCategory,
};

 