/*
 * Inventory Management System
 * HTTP request and response
 * Backend/src/controllers/productController.js
 */

const Product = require('../models/Product');

const createProduct = async (req, res) => {
	try {
		const product = await Product.create(req.body);
		return res.status(201).json({ success: true, data: product });
	} catch (error) {
		return res.status(400).json({ success: false, message: error.message });
	}
};

const getProducts = async (req, res) => {
	try {
		const products = await Product.find();
		return res.status(200).json({ success: true, data: products });
	} catch (error) {
		return res.status(500).json({ success: false, message: error.message });
	}
};

const getProductById = async (req, res) => {
	try {
		const product = await Product.findById(req.params.id);
		if (!product) {
			return res.status(404).json({ success: false, message: 'Product not found' });
		}
		return res.status(200).json({ success: true, data: product });
	} catch (error) {
		const status = error.name === 'CastError' ? 400 : 500;
		return res.status(status).json({ success: false, message: error.message });
	}
};

const updateProduct = async (req, res) => {
	try {
		const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
			new: true,
			runValidators: true,
		});
		if (!product) {
			return res.status(404).json({ success: false, message: 'Product not found' });
		}
		return res.status(200).json({ success: true, data: product });
	} catch (error) {
		const status = error.name === 'CastError' ? 400 : 400;
		return res.status(status).json({ success: false, message: error.message });
	}
};

const deleteProduct = async (req, res) => {
	try {
		const product = await Product.findByIdAndDelete(req.params.id);
		if (!product) {
			return res.status(404).json({ success: false, message: 'Product not found' });
		}
		return res.status(200).json({ success: true, message: 'Product deleted successfully' });
	} catch (error) {
		const status = error.name === 'CastError' ? 400 : 500;
		return res.status(status).json({ success: false, message: error.message });
	}
};

module.exports = {
	createProduct,
	getProducts,
	getProductById,
	updateProduct,
	deleteProduct,
};
