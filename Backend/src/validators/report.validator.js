/* *************************************************** */
/* Inventory management system                         */
/* validator report date ranges and report filters     */
/* File: #src/validators/report.validator.js           */
/* *************************************************** */

const { query, validationResult } = require('express-validator');

const validateReportDateRange = [
	query('startDate')
		.optional({ checkFalsy: true })
		.isISO8601({ strict: true, strictSeparator: true })
		.withMessage('startDate must be a valid ISO 8601 date.'),
	query('endDate')
		.optional({ checkFalsy: true })
		.isISO8601({ strict: true, strictSeparator: true })
		.withMessage('endDate must be a valid ISO 8601 date.')
		.custom((endDate, { req }) => {
			const { startDate } = req.query;
			if (!startDate || !endDate) return true;

			return new Date(startDate) <= new Date(endDate);
		})
		.withMessage('endDate must be on or after startDate.'),
];

const validateReportFilters = [
	query('categoryId')
		.optional({ checkFalsy: true })
		.isInt({ min: 1 })
		.withMessage('categoryId must be a positive integer.')
		.toInt(),
	query('productId')
		.optional({ checkFalsy: true })
		.isInt({ min: 1 })
		.withMessage('productId must be a positive integer.')
		.toInt(),
	query('status')
		.optional({ checkFalsy: true })
		.trim()
		.isString()
		.isLength({ min: 1, max: 50 })
		.withMessage('status must be between 1 and 50 characters.'),
	query('search')
		.optional({ checkFalsy: true })
		.trim()
		.isLength({ max: 100 })
		.withMessage('search must be no more than 100 characters.'),
];

const validateReportRequest = [...validateReportDateRange, ...validateReportFilters];

const handleReportValidationErrors = (req, res, next) => {
	const errors = validationResult(req);
	if (errors.isEmpty()) return next();

	return res.status(400).json({
		message: 'Invalid report parameters.',
		errors: errors.array().map(({ path, param, msg }) => ({
			field: path || param,
			message: msg,
		})),
	});
};

module.exports = {
	validateReportDateRange,
	validateReportFilters,
	validateReportRequest,
	handleReportValidationErrors,
};
