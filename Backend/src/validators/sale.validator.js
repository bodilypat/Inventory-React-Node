/* *************************************************** */
/* Inventory management system                         */
/* validator sales orders and sale items               */
/* File: #src/validators/sale.validator.js             */
/* *************************************************** */

const { body, param } = require("express-validator");

const positiveInteger = (field, label = field) =>
  body(field)
    .isInt({ min: 1 })
    .withMessage(`${label} must be a positive integer`);

const nonNegativeNumber = (field, label = field) =>
  body(field)
    .optional({ nullable: true })
    .isFloat({ min: 0 })
    .withMessage(`${label} must be zero or a positive number`);

const saleItemValidators = [
  body("items")
    .isArray({ min: 1 })
    .withMessage("items must contain at least one sale item"),
  positiveInteger("items.*.product_id", "Product ID")
    .bail(),
  body("items.*.quantity")
    .isInt({ min: 1 })
    .withMessage("Quantity must be a positive integer")
    .bail(),
  body("items.*.unit_price")
    .optional({ nullable: true })
    .isFloat({ min: 0 })
    .withMessage("Unit price must be zero or a positive number"),
  body("items.*.discount")
    .optional({ nullable: true })
    .isFloat({ min: 0 })
    .withMessage("Discount must be zero or a positive number"),
  body("items.*.tax")
    .optional({ nullable: true })
    .isFloat({ min: 0 })
    .withMessage("Tax must be zero or a positive number"),
];

const validateCreateSale = [
  body("customer_id")
    .optional({ nullable: true })
    .isInt({ min: 1 })
    .withMessage("Customer ID must be a positive integer"),
  body("sale_date")
    .optional({ nullable: true })
    .isISO8601()
    .withMessage("Sale date must be a valid ISO 8601 date"),
  body("status")
    .optional({ nullable: true })
    .isIn(["pending", "completed", "cancelled"])
    .withMessage("Status must be pending, completed, or cancelled"),
  body("payment_method")
    .optional({ nullable: true })
    .isIn(["cash", "card", "bank_transfer", "credit", "other"])
    .withMessage("Invalid payment method"),
  nonNegativeNumber("subtotal", "Subtotal"),
  nonNegativeNumber("discount", "Discount"),
  nonNegativeNumber("tax", "Tax"),
  nonNegativeNumber("total", "Total"),
  nonNegativeNumber("paid_amount", "Paid amount"),
  body("notes")
    .optional({ nullable: true })
    .isString()
    .withMessage("Notes must be text")
    .isLength({ max: 1000 })
    .withMessage("Notes cannot exceed 1000 characters"),
  ...saleItemValidators,
];

const validateUpdateSale = [
  body().custom((value) => {
    if (!value || Object.keys(value).length === 0) {
      throw new Error("At least one field must be provided");
    }
    return true;
  }),
  body("customer_id")
    .optional({ nullable: true })
    .isInt({ min: 1 })
    .withMessage("Customer ID must be a positive integer"),
  body("sale_date")
    .optional({ nullable: true })
    .isISO8601()
    .withMessage("Sale date must be a valid ISO 8601 date"),
  body("status")
    .optional({ nullable: true })
    .isIn(["pending", "completed", "cancelled"])
    .withMessage("Status must be pending, completed, or cancelled"),
  body("payment_method")
    .optional({ nullable: true })
    .isIn(["cash", "card", "bank_transfer", "credit", "other"])
    .withMessage("Invalid payment method"),
  nonNegativeNumber("subtotal", "Subtotal"),
  nonNegativeNumber("discount", "Discount"),
  nonNegativeNumber("tax", "Tax"),
  nonNegativeNumber("total", "Total"),
  nonNegativeNumber("paid_amount", "Paid amount"),
  body("notes")
    .optional({ nullable: true })
    .isString()
    .withMessage("Notes must be text")
    .isLength({ max: 1000 })
    .withMessage("Notes cannot exceed 1000 characters"),
  body("items")
    .optional({ nullable: true })
    .isArray({ min: 1 })
    .withMessage("items must contain at least one sale item"),
  positiveInteger("items.*.product_id", "Product ID").optional({ checkFalsy: true }),
  body("items.*.quantity")
    .optional({ checkFalsy: true })
    .isInt({ min: 1 })
    .withMessage("Quantity must be a positive integer"),
  body("items.*.unit_price")
    .optional({ nullable: true })
    .isFloat({ min: 0 })
    .withMessage("Unit price must be zero or a positive number"),
  body("items.*.discount")
    .optional({ nullable: true })
    .isFloat({ min: 0 })
    .withMessage("Discount must be zero or a positive number"),
  body("items.*.tax")
    .optional({ nullable: true })
    .isFloat({ min: 0 })
    .withMessage("Tax must be zero or a positive number"),
];

const validateSaleId = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Sale ID must be a positive integer"),
];

const validateSaleItem = [
  positiveInteger("product_id", "Product ID"),
  body("quantity")
    .isInt({ min: 1 })
    .withMessage("Quantity must be a positive integer"),
  nonNegativeNumber("unit_price", "Unit price"),
  nonNegativeNumber("discount", "Discount"),
  nonNegativeNumber("tax", "Tax"),
];

module.exports = {
  validateCreateSale,
  validateUpdateSale,
  validateSale,
  validateSaleId,
  validateSaleItem,
  validateCreateSaleItem: validateSaleItem,
  validateUpdateSaleItem: validateSaleItem,
  saleItemValidators,
};
