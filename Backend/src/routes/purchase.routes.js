/*
 * Inventory Management System
 * REST API routes for purchase
 * backend/src/routes/purchase.routes.js
 */

import express from 'express';
import purchaseController from '../controllers/purchase.controller.js';

const router = express.Router();

// List purchases and create a purchase.
router.route('/')
	.get(purchaseController.getPurchases)
	.post(purchaseController.createPurchase);

// Retrieve, update, or delete a purchase by its ID.
router.route('/:id')
	.get(purchaseController.getPurchaseById)
	.put(purchaseController.updatePurchase)
	.delete(purchaseController.deletePurchase);

export default router;
