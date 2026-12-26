/*
 * Inventory Management System
 * HTTP request and response
 * Backend/src/controllers/category.controller.js
 */

const Category = require("../models/Category");

const getCategories = async (req, res) => {
	try {
		const categories = await Category.find();
		return res.status(200).json({ success: true, data: categories });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Failed to retrieve categories." });
	}
};

const getCategoryById = async (req, res) => {
	try {
		const category = await Category.findById(req.params.id);
		if (!category) {
			return res.status(404).json({ success: false, message: "Category not found." });
		}
		return res.status(200).json({ success: true, data: category });
	} catch (error) {
		const invalidId = error.name === "CastError";
		return res.status(invalidId ? 400 : 500).json({
			success: false,
			message: invalidId ? "Invalid category ID." : "Failed to retrieve category.",
		});
	}
};

const createCategory = async (req, res) => {
	try {
		const category = await Category.create(req.body);
		return res.status(201).json({ success: true, data: category });
	} catch (error) {
		const invalidData = error.name === "ValidationError";
		return res.status(invalidData ? 400 : 500).json({
			success: false,
			message: invalidData ? error.message : "Failed to create category.",
		});
	}
};

const updateCategory = async (req, res) => {
	try {
		const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
			new: true,
			runValidators: true,
		});
		if (!category) {
			return res.status(404).json({ success: false, message: "Category not found." });
		}
		return res.status(200).json({ success: true, data: category });
	} catch (error) {
		const invalidId = error.name === "CastError";
		const invalidData = error.name === "ValidationError";
		const status = invalidId || invalidData ? 400 : 500;
		return res.status(status).json({
			success: false,
			message: invalidId ? "Invalid category ID." : invalidData ? error.message : "Failed to update category.",
		});
	}
};

const deleteCategory = async (req, res) => {
	try {
		const category = await Category.findByIdAndDelete(req.params.id);
		if (!category) {
			return res.status(404).json({ success: false, message: "Category not found." });
		}
		return res.status(200).json({ success: true, message: "Category deleted successfully." });
	} catch (error) {
		const invalidId = error.name === "CastError";
		return res.status(invalidId ? 400 : 500).json({
			success: false,
			message: invalidId ? "Invalid category ID." : "Failed to delete category.",
		});
	}
};

module.exports = {
	getCategories,
	getCategoryById,
	createCategory,
	updateCategory,
	deleteCategory,
};
