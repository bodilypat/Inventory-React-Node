/*
 * Inventory Management System
 * Reusable database queries using mysql2.
 */

const pool = require('../config/db');

const isSafeIdentifier = (value) =>
	typeof value === 'string' && /^[A-Za-z_][A-Za-z0-9_]*$/.test(value);

class BaseModel {
	constructor(tableName, database = pool) {
		if (!isSafeIdentifier(tableName)) {
			throw new TypeError('A valid table name is required');
		}

		this.tableName = tableName;
		this.database = database;
	}

	async findAll() {
		const [rows] = await this.database.execute(`SELECT * FROM \`${this.tableName}\``);
		return rows;
	}

	async findById(id) {
		const [rows] = await this.database.execute(
			`SELECT * FROM \`${this.tableName}\` WHERE id = ? LIMIT 1`,
			[id]
		);
		return rows[0] || null;
	}

	async create(data) {
		const entries = Object.entries(data || {});
		if (!entries.length || entries.some(([column]) => !isSafeIdentifier(column))) {
			throw new TypeError('Valid data fields are required');
		}

		const columns = entries.map(([column]) => `\`${column}\``).join(', ');
		const placeholders = entries.map(() => '?').join(', ');
		const values = entries.map(([, value]) => value);
		const [result] = await this.database.execute(
			`INSERT INTO \`${this.tableName}\` (${columns}) VALUES (${placeholders})`,
			values
		);
		return { id: result.insertId, affectedRows: result.affectedRows };
	}

	async updateById(id, data) {
		const entries = Object.entries(data || {});
		if (!entries.length || entries.some(([column]) => !isSafeIdentifier(column))) {
			throw new TypeError('Valid data fields are required');
		}

		const assignments = entries.map(([column]) => `\`${column}\` = ?`).join(', ');
		const values = entries.map(([, value]) => value);
		const [result] = await this.database.execute(
			`UPDATE \`${this.tableName}\` SET ${assignments} WHERE id = ?`,
			[...values, id]
		);
		return result.affectedRows;
	}

	async deleteById(id) {
		const [result] = await this.database.execute(
			`DELETE FROM \`${this.tableName}\` WHERE id = ?`,
			[id]
		);
		return result.affectedRows;
	}
}

module.exports = BaseModel;

