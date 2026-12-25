/*
 * Inventory Management System
 * REST API routes for sales
 * backend/src/routes/sale.routes.js
 */

import express from 'express';
import saleController from '../controllers/sale.controller.js';

const router = express.Router();

/**
 * Sales collection routes.
 * GET    / - List sales
 * POST   / - Create a sale
 */
router
	.route('/')
	.get(saleController.getSale)
	.post(saleController.createSale);

/**
 * Individual sale routes.
 * GET    /:id - Retrieve a sale
 * PUT    /:id - Replace or update a sale
 * DELETE /:id - Delete a sale
 */
router
	.route('/:id')
	.get(saleController.getSaleById)
	.put(saleController.updateSale)
	.delete(saleController.deleteSale);

export default router;


