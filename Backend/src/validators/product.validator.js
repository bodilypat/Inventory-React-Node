/* *************************************************** */
/* Inventory management system                         */
/* Product name, SKU, price, catetgory                 */
/* File: #src/validators/product.validator.js          */
/* *************************************************** */

const validateProduct = (req, res, next) => {
	const body = req.body && typeof req.body === 'object' ? req.body : {};
	const errors = [];

	const requiredText = (field, label, maxLength) => {
		if (typeof body[field] !== 'string' || !body[field].trim()) {
			errors.push(`${label} is required.`);
			return;
		}

		if (body[field].trim().length > maxLength) {
			errors.push(`${label} must be no more than ${maxLength} characters.`);
		}
	};

	requiredText('name', 'Product name', 100);
	requiredText('sku', 'SKU', 50);
	requiredText('category', 'Category', 100);

	if (body.sku && typeof body.sku === 'string' && !/^[a-zA-Z0-9_-]+$/.test(body.sku.trim())) {
		errors.push('SKU may contain only letters, numbers, hyphens, and underscores.');
	}

	const price = typeof body.price === 'number' ? body.price : Number(body.price);
	if (body.price === undefined || body.price === null || body.price === '' || !Number.isFinite(price) || price < 0) {
		errors.push('Price must be a non-negative number.');
	} else {
		body.price = price;
	}

	if (errors.length) {
		return res.status(400).json({ message: 'Product validation failed.', errors });
	}

	body.name = body.name.trim();
	body.sku = body.sku.trim();
	body.category = body.category.trim();
	return next();
};

module.exports = validateProduct;
module.exports.validateProduct = validateProduct;
