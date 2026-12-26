/*
 * Inventory Management System
 * Report HTTP request and response handlers
 * backend/src/controllers/report.controller.js
 */

const reportService = require('../services/report.service');

const sendReport = (res, report) => res.status(200).json({ success: true, data: report });

const handleReportError = (error, next) => {
	if (typeof next === 'function') return next(error);
	throw error;
};

const createReportHandler = (serviceMethod) => async (req, res, next) => {
	try {
		const report = await reportService[serviceMethod](req.query);
		return sendReport(res, report);
	} catch (error) {
		return handleReportError(error, next);
	}
};

const getInventoryReport = createReportHandler('getInventoryReport');
const getSalesReport = createReportHandler('getSalesReport');
const getPurchaseReport = createReportHandler('getPurchaseReport');
const getLowStockReport = createReportHandler('getLowStockReport');

const generateReport = async (req, res, next) => {
	try {
		const { type, ...filters } = req.query;
		if (!type || typeof reportService.generateReport !== 'function') {
			return res.status(400).json({ success: false, message: 'A supported report type is required.' });
		}

		const report = await reportService.generateReport(type, filters);
		return sendReport(res, report);
	} catch (error) {
		return handleReportError(error, next);
	}
};

module.exports = {
	generateReport,
	getInventoryReport,
	getSalesReport,
	getPurchaseReport,
	getLowStockReport,
};

