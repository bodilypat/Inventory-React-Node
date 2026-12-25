/*
 * Inventory Management System
 * REST API routes for Supplier
 * backend/src/routes/supplier.routes.js
 */

import express from 'express';
import supplierController from '../controllers/supplier.controller.js';

const router = express.Router();

// List suppliers and create a supplier.
router.route('/')
	.get(supplierController.getSupplier)
	.post(supplierController.createSupplier);

// Retrieve, update, or delete a supplier by its ID.
router.route('/:id')
	.get(supplierController.getSupplierById)
	.put(supplierController.updateSupplier)
	.delete(supplierController.deleteSupplier);

module.exports = router;
