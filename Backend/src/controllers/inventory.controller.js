/*
 * Inventory Management System
 * HTTP request and response
 * Backend/src/controllers/inventory.controller.js
 */

const Inventory = require("../models/inventoryModel");

const handleError = (res, error) => {
	if (error.name === "ValidationError" || error.name === "CastError") {
		return res.status(400).json({ message: error.message });
	}

	return res.status(500).json({ message: "An unexpected server error occurred." });
};

const getInventory = async (req, res) => {
	try {
		const inventory = await Inventory.find();
		return res.status(200).json(inventory);
	} catch (error) {
		return handleError(res, error);
	}
};

const getInventoryById = async (req, res) => {
	try {
		const inventory = await Inventory.findById(req.params.id);
		if (!inventory) {
			return res.status(404).json({ message: "Inventory item not found." });
		}
		return res.status(200).json(inventory);
	} catch (error) {
		return handleError(res, error);
	}
};

const createInventory = async (req, res) => {
	try {
		const inventory = await Inventory.create(req.body);
		return res.status(201).json(inventory);
	} catch (error) {
		return handleError(res, error);
	}
};

const updateInventory = async (req, res) => {
	try {
		const inventory = await Inventory.findByIdAndUpdate(req.params.id, req.body, {
			new: true,
			runValidators: true,
		});
		if (!inventory) {
			return res.status(404).json({ message: "Inventory item not found." });
		}
		return res.status(200).json(inventory);
	} catch (error) {
		return handleError(res, error);
	}
};

const deleteInventory = async (req, res) => {
	try {
		const inventory = await Inventory.findByIdAndDelete(req.params.id);
		if (!inventory) {
			return res.status(404).json({ message: "Inventory item not found." });
		}
		return res.status(200).json({ message: "Inventory item deleted successfully." });
	} catch (error) {
		return handleError(res, error);
	}
};

module.exports = {
	getInventory,
	getInventoryById,
	createInventory,
	updateInventory,
	deleteInventory,
};


