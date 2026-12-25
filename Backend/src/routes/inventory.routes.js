/*
 * Inventory Management System
 * REST API routes for inventory
 * backend/src/routes/inventory.routes.js
 */

import express from 'express';
import * as inventoryController from '../controllers/inventory.controller.js';

const router = express.Router();

// List inventory items and create a new item.
router.route('/')
	.get(inventoryController.getAllInventory)
	.post(inventoryController.createInventory);

// Retrieve, update, or delete one inventory item.
router.route('/:id')
	.get(inventoryController.getInventoryById)
	.put(inventoryController.updateInventory)
	.delete(inventoryController.deleteInventory);

export default router;

 