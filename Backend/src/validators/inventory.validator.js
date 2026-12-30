/* *************************************************** */
/* Inventory management system                         */
/* validator inventory Stock adjustment and transfers  */
/* File: #src/validators/inventory.validator.js        */
/* *************************************************** */

const isPresent = (value) =>
	(typeof value === 'string' && value.trim().length > 0) ||
	(typeof value === 'number' && Number.isFinite(value));

const validateRequest = (rules) => (req, res, next) => {
	const body = req.body;
	if (!body || typeof body !== 'object' || Array.isArray(body)) {
		return res.status(400).json({ message: 'A valid request body is required.' });
	}

	const errors = [];
	for (const [field, check, message] of rules) {
		if (!check(body[field])) errors.push({ field, message });
	}

	if (errors.length) {
		return res.status(400).json({ message: 'Validation failed.', errors });
	}
	return next();
};

const validQuantity = (value) =>
	value !== '' && Number.isFinite(Number(value)) && Number(value) > 0;

const validateStockAdjustment = validateRequest([
	['productId', isPresent, 'productId is required.'],
	['warehouseId', isPresent, 'warehouseId is required.'],
	['quantity', validQuantity, 'quantity must be a positive number.'],
	[
		'adjustmentType',
		(value) => ['INCREASE', 'DECREASE'].includes(value),
		'adjustmentType must be INCREASE or DECREASE.',
	],
	['reason', (value) => typeof value === 'string' && value.trim().length > 0, 'reason is required.'],
]);

const validateStockTransfer = validateRequest([
	['productId', isPresent, 'productId is required.'],
	['sourceWarehouseId', isPresent, 'sourceWarehouseId is required.'],
	['destinationWarehouseId', isPresent, 'destinationWarehouseId is required.'],
	['quantity', validQuantity, 'quantity must be a positive number.'],
]);

const validateDistinctTransferWarehouses = (req, res, next) => {
	if (req.body.sourceWarehouseId === req.body.destinationWarehouseId) {
		return res.status(400).json({
			message: 'Validation failed.',
			errors: [{ field: 'destinationWarehouseId', message: 'Destination must differ from source.' }],
		});
	}
	return next();
};

module.exports = {
	validateStockAdjustment,
	validateStockTransfer: [validateStockTransfer, validateDistinctTransferWarehouses],
};
