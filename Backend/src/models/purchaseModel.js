/*
 * Inventory Management System
 * Purchase reusable database queries using mysql2.
 * backend/src/models/purchaseModel.js 
 */

const db = require("../config/db");

const PURCHASE_COLUMNS = "purchase_id, supplier_id, purchase_date, total_amount, status";

async function getAllPurchases() {
	const [rows] = await db.execute(
		`SELECT ${PURCHASE_COLUMNS} FROM purchases ORDER BY purchase_date DESC`
	);
	return rows;
}

async function getPurchaseById(purchaseId) {
	const [rows] = await db.execute(
		`SELECT ${PURCHASE_COLUMNS} FROM purchases WHERE purchase_id = ? LIMIT 1`,
		[purchaseId]
	);
	return rows[0] || null;
}

async function createPurchase({ supplier_id, purchase_date, total_amount, status = "pending" }) {
	const [result] = await db.execute(
		"INSERT INTO purchases (supplier_id, purchase_date, total_amount, status) VALUES (?, ?, ?, ?)",
		[supplier_id, purchase_date, total_amount, status]
	);
	return result.insertId;
}

async function updatePurchase(purchaseId, { supplier_id, purchase_date, total_amount, status }) {
	const [result] = await db.execute(
		`UPDATE purchases
		 SET supplier_id = ?, purchase_date = ?, total_amount = ?, status = ?
		 WHERE purchase_id = ?`,
		[supplier_id, purchase_date, total_amount, status, purchaseId]
	);
	return result.affectedRows > 0;
}

async function deletePurchase(purchaseId) {
	const [result] = await db.execute(
		"DELETE FROM purchases WHERE purchase_id = ?",
		[purchaseId]
	);
	return result.affectedRows > 0;
}

module.exports = {
	getAllPurchases,
	getPurchaseById,
	createPurchase,
	updatePurchase,
	deletePurchase,
};
