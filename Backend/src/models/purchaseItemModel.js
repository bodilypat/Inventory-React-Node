/*
 * Inventory Management System
 * Purchase Items reusable database queries using mysql2.
 * backend/src/models/purchaseItemModel.js
 */

const pool = require("../config/db");

const getAllPurchaseItems = async () => {
	const [rows] = await pool.execute("SELECT * FROM purchase_items ORDER BY purchase_item_id DESC");
	return rows;
};

const getPurchaseItemsByPurchaseId = async (purchaseId) => {
	const [rows] = await pool.execute(
		"SELECT * FROM purchase_items WHERE purchase_id = ? ORDER BY purchase_item_id ASC",
		[purchaseId]
	);
	return rows;
};

const getPurchaseItemById = async (purchaseItemId) => {
	const [rows] = await pool.execute(
		"SELECT * FROM purchase_items WHERE purchase_item_id = ? LIMIT 1",
		[purchaseItemId]
	);
	return rows[0] || null;
};

const createPurchaseItem = async ({ purchase_id, product_id, quantity, unit_price }) => {
	const [result] = await pool.execute(
		`INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_price)
		 VALUES (?, ?, ?, ?)`,
		[purchase_id, product_id, quantity, unit_price]
	);
	return { purchase_item_id: result.insertId, purchase_id, product_id, quantity, unit_price };
};

const updatePurchaseItem = async (purchaseItemId, { purchase_id, product_id, quantity, unit_price }) => {
	const [result] = await pool.execute(
		`UPDATE purchase_items
		 SET purchase_id = ?, product_id = ?, quantity = ?, unit_price = ?
		 WHERE purchase_item_id = ?`,
		[purchase_id, product_id, quantity, unit_price, purchaseItemId]
	);
	return result.affectedRows > 0;
};

const deletePurchaseItem = async (purchaseItemId) => {
	const [result] = await pool.execute(
		"DELETE FROM purchase_items WHERE purchase_item_id = ?",
		[purchaseItemId]
	);
	return result.affectedRows > 0;
};

module.exports = {
	getAllPurchaseItems,
	getPurchaseItemsByPurchaseId,
	getPurchaseItemById,
	createPurchaseItem,
	updatePurchaseItem,
	deletePurchaseItem,
};

