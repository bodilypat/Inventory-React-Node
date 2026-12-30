/* *************************************************** */
/* Inventory management system                         */
/* validator Supplier details and contact information  */
/* File: #src/validators/supplier.validator.js         */
/* *************************************************** */

const { body, validationResult } = require('express-validator');

const supplierValidationRules = [
	body('name')
		.trim()
		.notEmpty()
		.withMessage('Supplier name is required.')
		.isLength({ max: 100 })
		.withMessage('Supplier name must be 100 characters or fewer.'),
	body('contactPerson')
		.optional({ values: 'falsy' })
		.trim()
		.isLength({ max: 100 })
		.withMessage('Contact person must be 100 characters or fewer.'),
	body('email')
		.trim()
		.notEmpty()
		.withMessage('Supplier email is required.')
		.isEmail()
		.withMessage('Enter a valid supplier email address.')
		.normalizeEmail(),
	body('phone')
		.trim()
		.notEmpty()
		.withMessage('Supplier phone number is required.')
		.isLength({ min: 7, max: 20 })
		.withMessage('Supplier phone number must be between 7 and 20 characters.'),
	body('address')
		.optional({ values: 'falsy' })
		.trim()
		.isLength({ max: 500 })
		.withMessage('Supplier address must be 500 characters or fewer.'),
	body('taxId')
		.optional({ values: 'falsy' })
		.trim()
		.isLength({ max: 50 })
		.withMessage('Tax ID must be 50 characters or fewer.'),
];

const validateSupplier = (req, res, next) => {
	const errors = validationResult(req);

	if (!errors.isEmpty()) {
		return res.status(400).json({ errors: errors.array() });
	}

	return next();
};

module.exports = {
	supplierValidationRules,
	validateSupplier,
};

