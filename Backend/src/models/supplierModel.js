/*
 * Inventory Management System
 * Supplier reusable database queries using mysql2.
 * backend/src/models/supplierModel.js
 */

const db = require("../config/db");

const SUPPLIER_FIELDS = [
	"supplier_name",
	"contact_person",
	"phone",
	"email",
	"address",
];

async function getAllSuppliers() {
	const [rows] = await db.execute(
		"SELECT * FROM suppliers ORDER BY supplier_id DESC"
	);
	return rows;
}

async function getSupplierById(supplierId) {
	const [rows] = await db.execute(
		"SELECT * FROM suppliers WHERE supplier_id = ?",
		[supplierId]
	);
	return rows[0] || null;
}

async function createSupplier(supplier) {
	const values = SUPPLIER_FIELDS.map((field) => supplier[field] ?? null);
	const [result] = await db.execute(
		`INSERT INTO suppliers (${SUPPLIER_FIELDS.join(", ")}) VALUES (?, ?, ?, ?, ?)`,
		values
	);
	return getSupplierById(result.insertId);
}

async function updateSupplier(supplierId, supplier) {
	const fields = SUPPLIER_FIELDS.filter((field) => supplier[field] !== undefined);
	if (fields.length === 0) return getSupplierById(supplierId);

	const assignments = fields.map((field) => `${field} = ?`).join(", ");
	const values = fields.map((field) => supplier[field]);
	const [result] = await db.execute(
		`UPDATE suppliers SET ${assignments} WHERE supplier_id = ?`,
		[...values, supplierId]
	);
	return result.affectedRows ? getSupplierById(supplierId) : null;
}

async function deleteSupplier(supplierId) {
	const [result] = await db.execute(
		"DELETE FROM suppliers WHERE supplier_id = ?",
		[supplierId]
	);
	return result.affectedRows > 0;
}

module.exports = {
	getAllSuppliers,
	getSupplierById,
	createSupplier,
	updateSupplier,
	deleteSupplier,
};
