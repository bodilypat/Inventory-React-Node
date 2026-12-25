/*
 * Inventory Management System
 * Dashboard REST API routes
 */

import express from 'express';
import dashboardController from '../controllers/dashboard.controller';

const router = express.Router();

router.get('/summary', dashboardController.getSummary);
router.get('/sales', dashboardController.getSalesOverview);
router.get('/inventory', dashboardController.getInventoryOverview);
router.get('/low-stock', dashboardController.getLowStockItems);
router.get('/recent-activity', dashboardController.getRecentActivity);

export default router;
