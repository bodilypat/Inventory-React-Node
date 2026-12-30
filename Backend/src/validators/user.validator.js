/* *************************************************** */
/* Inventory management system                         */
/* Validation User creation, updates, roles            */
/* File: #src/validators/user.validator.js             */
/* *************************************************** */

const { body, validationResult } = require('express-validator');

const USER_ROLES = Object.freeze(['admin', 'manager', 'staff']);

const validateRequest = (req, res, next) => {
	const errors = validationResult(req);

	if (!errors.isEmpty()) {
		return res.status(400).json({
			message: 'Validation failed',
			errors: errors.array(),
		});
	}

	next();
};

const createUserValidator = [
	body('name')
		.trim()
		.notEmpty().withMessage('Name is required')
		.isLength({ max: 100 }).withMessage('Name must be 100 characters or fewer'),
	body('email')
		.trim()
		.notEmpty().withMessage('Email is required')
		.isEmail().withMessage('Enter a valid email address')
		.normalizeEmail(),
	body('password')
		.isString().withMessage('Password must be a string')
		.isLength({ min: 8, max: 128 }).withMessage('Password must be between 8 and 128 characters'),
	body('role')
		.optional()
		.isIn(USER_ROLES).withMessage(`Role must be one of: ${USER_ROLES.join(', ')}`),
];

const updateUserValidator = [
	body('name')
		.optional()
		.trim()
		.notEmpty().withMessage('Name cannot be empty')
		.isLength({ max: 100 }).withMessage('Name must be 100 characters or fewer'),
	body('email')
		.optional()
		.trim()
		.notEmpty().withMessage('Email cannot be empty')
		.isEmail().withMessage('Enter a valid email address')
		.normalizeEmail(),
	body('password')
		.optional()
		.isString().withMessage('Password must be a string')
		.isLength({ min: 8, max: 128 }).withMessage('Password must be between 8 and 128 characters'),
	body('role')
		.optional()
		.isIn(USER_ROLES).withMessage(`Role must be one of: ${USER_ROLES.join(', ')}`),
];

const updateUserRoleValidator = [
	body('role')
		.notEmpty().withMessage('Role is required')
		.isIn(USER_ROLES).withMessage(`Role must be one of: ${USER_ROLES.join(', ')}`),
];

module.exports = {
	USER_ROLES,
	createUserValidator,
	updateUserValidator,
	updateUserRoleValidator,
	validateRequest,
};
