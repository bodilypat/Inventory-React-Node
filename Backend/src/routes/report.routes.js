/*
 * Inventory Management System
 * REST API routes for Report
 * backend/src/routes/report.routes.js
 */

import express from 'express';
import reportController from '../controllers/report.controller.js';

const router = express.Router();

// Define report endpoints separately to keep route matching explicit.
router.get('/sales', reportController.getSalesReport);
router.get('/inventory', reportController.getInventoryReport);
router.get('/purchases', reportController.getPurchaseReport);
router.get('/profit-loss', reportController.getProfitLossReport);

export { router }; 
export default router;

