/*
 * Inventory Management System
 * Setting reusable database queries using mysql2.
 * backend/src/models/settingModel.js
 */

const db = require("../config/db");

/** Return all settings, ordered by key. */
const getAllSettings = async () => {
	const [rows] = await db.execute(
		"SELECT setting_key, setting_value FROM settings ORDER BY setting_key"
	);
	return rows;
};

/** Return one setting by its key, or null when it does not exist. */
const getSettingByKey = async (key) => {
	const [rows] = await db.execute(
		"SELECT setting_key, setting_value FROM settings WHERE setting_key = ? LIMIT 1",
		[key]
	);
	return rows[0] || null;
};

/** Insert a setting or replace its value when the key already exists. */
const upsertSetting = async (key, value) => {
	const [result] = await db.execute(
		`INSERT INTO settings (setting_key, setting_value)
		 VALUES (?, ?)
		 ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
		[key, value]
	);
	return result;
};

/** Delete a setting by its key. */
const deleteSetting = async (key) => {
	const [result] = await db.execute(
		"DELETE FROM settings WHERE setting_key = ?",
		[key]
	);
	return result;
};

module.exports = {
	getAllSettings,
	getSettingByKey,
	upsertSetting,
	deleteSetting,
};

