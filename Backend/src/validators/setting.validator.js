/* *************************************************** */
/* Inventory management system                         */
/* validator Application setting                       */
/* File: #src/validators/setting.validator.js          */
/* *************************************************** */

const { body, validationResult } = require('express-validator');

const settingValidationRules = [
	body().custom((settings) => {
		if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
			throw new Error('Request body must be a settings object');
		}
		if (Object.keys(settings).length === 0) {
			throw new Error('At least one setting is required');
		}
		return true;
	}),
	body('companyName')
		.optional()
		.trim()
		.notEmpty().withMessage('Company name cannot be empty')
		.isLength({ max: 100 }).withMessage('Company name must be 100 characters or fewer'),
	body('companyEmail')
		.optional()
		.trim()
		.isEmail().withMessage('Enter a valid company email'),
	body('companyPhone')
		.optional()
		.trim()
		.isLength({ max: 30 }).withMessage('Company phone must be 30 characters or fewer'),
	body('companyAddress')
		.optional()
		.trim()
		.isLength({ max: 255 }).withMessage('Company address must be 255 characters or fewer'),
	body('currency')
		.optional()
		.trim()
		.matches(/^[A-Z]{3}$/).withMessage('Currency must be a three-letter uppercase code'),
	body('taxRate')
		.optional()
		.isFloat({ min: 0, max: 100 }).withMessage('Tax rate must be between 0 and 100')
		.toFloat(),
	body('lowStockThreshold')
		.optional()
		.isInt({ min: 0 }).withMessage('Low stock threshold must be a non-negative integer')
		.toInt(),
	body('invoicePrefix')
		.optional()
		.trim()
		.matches(/^[A-Za-z0-9-]{1,10}$/).withMessage('Invoice prefix must be 1–10 letters, numbers, or hyphens'),
];

const validateSetting = (req, res, next) => {
	const errors = validationResult(req);
	if (!errors.isEmpty()) {
		return res.status(400).json({ errors: errors.array() });
	}
	return next();
};

module.exports = { settingValidationRules, validateSetting };

