/*
 * Inventory Management System
 * REST API routes for categories
 * backend/src/routes/category.routes.js
 */

import { Router } from 'express';
import categoryController from '../controllers/category.controller.js';

const router = Router();

/**
 * @route   /api/categories
 * @desc    Create or list categories
 */
router
	.route('/')
	.get(categoryController.getCategories)
	.post(categoryController.createCategory);

/**
 * @route   /api/categories/:id
 * @desc    Get, update, or delete a category
 */
router
	.route('/:id')
	.get(categoryController.getCategoryById)
	.put(categoryController.updateCategory)
	.delete(categoryController.deleteCategory);

module.exports = router;
