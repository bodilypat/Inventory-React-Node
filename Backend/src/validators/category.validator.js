/* *************************************************** */
/* Inventory management system                         */
/* validator category name and description             */
/* File: #src/validators/category.validator.js         */
/* *************************************************** */

const { body } = require('express-validator');

/**
 * Validation rules for creating or updating an inventory category.
 */
const validateCategory = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Category name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Category name must be between 2 and 100 characters'),

  body('description')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must not exceed 500 characters')
];

module.exports = validateCategory;
module.exports.validateCategory = validateCategory;

