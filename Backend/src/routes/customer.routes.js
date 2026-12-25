/*
 * Inventory Management System
 * REST API routes for Customer
 * backend/src/routes/customer.routes.js
 */

import express from 'express';
import customerController from '../controllers/customer.controller.js';

const router = express.Router();

// List customers and create a customer.
router.route('/')
	.get(customerController.getCustomer)
	.post(customerController.createCustomer);

// Retrieve, update, or delete a customer by its ID.
router.route('/:id')
	.get(customerController.getCustomerById)
	.put(customerController.updateCustomer)
	.delete(customerController.deleteCustomer);

export default router;

