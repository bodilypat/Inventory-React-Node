/*
 * Inventory Management System
 * REST API routes for Settings
 * backend/src/routes/setting.routes.js
 */

const express = require("express");
const settingController = require("../controllers/setting.controller");

const router = express.Router();

// List settings and create a setting.
router.route("/")
	.get(settingController.getAllSettings)
	.post(settingController.createSetting);

// Retrieve, update, or delete a setting by its ID.
router.route("/:id")
	.get(settingController.getSettingById)
	.put(settingController.updateSetting)
	.patch(settingController.updateSetting)
	.delete(settingController.deleteSetting);

module.exports = router;
