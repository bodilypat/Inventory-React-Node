/* *************************************************** */
/* Inventory management system                         */
/* validator Customer details and contact information  */
/* File: #src/validators/customer.validator.js         */
/* *************************************************** */

const { body, validationResult } = require('express-validator');

const customerValidationRules = [
	body('firstName')
		.trim()
		.notEmpty()
		.withMessage('First name is required.')
		.isLength({ max: 100 })
		.withMessage('First name must be 100 characters or fewer.'),
	body('lastName')
		.trim()
		.notEmpty()
		.withMessage('Last name is required.')
		.isLength({ max: 100 })
		.withMessage('Last name must be 100 characters or fewer.'),
	body('email')
		.trim()
		.notEmpty()
		.withMessage('Email address is required.')
		.isEmail()
		.withMessage('Enter a valid email address.')
		.normalizeEmail(),
	body('phone')
		.optional({ values: 'falsy' })
		.trim()
		.matches(/^\+?[0-9().\s-]{7,20}$/)
		.withMessage('Enter a valid phone number.'),
	body('address')
		.optional({ values: 'falsy' })
		.trim()
		.isLength({ max: 255 })
		.withMessage('Address must be 255 characters or fewer.'),
	body('city')
		.optional({ values: 'falsy' })
		.trim()
		.isLength({ max: 100 })
		.withMessage('City must be 100 characters or fewer.'),
	body('state')
		.optional({ values: 'falsy' })
		.trim()
		.isLength({ max: 100 })
		.withMessage('State must be 100 characters or fewer.'),
	body('postalCode')
		.optional({ values: 'falsy' })
		.trim()
		.isLength({ max: 20 })
		.withMessage('Postal code must be 20 characters or fewer.'),
	body('country')
		.optional({ values: 'falsy' })
		.trim()
		.isLength({ max: 100 })
		.withMessage('Country must be 100 characters or fewer.'),
];

const validateCustomer = [
	...customerValidationRules,
	(req, res, next) => {
		const errors = validationResult(req);

		if (!errors.isEmpty()) {
			return res.status(400).json({ errors: errors.array() });
		}

		return next();
	},
];

module.exports = { customerValidationRules, validateCustomer };

