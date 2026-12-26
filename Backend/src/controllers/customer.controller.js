/*
 * Inventory Management System
 * Customer HTTP request and response handlers
 * backend/src/controllers/customer.routes.js
 */

const Customer = require('../models/customer.model');

const sendError = (res, error, message = 'Internal server error') => {
	if (error.name === 'CastError' || error.name === 'ValidationError') {
		return res.status(400).json({ success: false, message: error.message });
	}

	return res.status(500).json({ success: false, message });
};

exports.createCustomer = async (req, res) => {
	try {
		const customer = await Customer.create(req.body);
		return res.status(201).json({ success: true, data: customer });
	} catch (error) {
		return sendError(res, error, 'Unable to create customer');
	}
};

exports.getCustomers = async (req, res) => {
	try {
		const customers = await Customer.find();
		return res.status(200).json({ success: true, count: customers.length, data: customers });
	} catch (error) {
		return sendError(res, error, 'Unable to retrieve customers');
	}
};

exports.getCustomerById = async (req, res) => {
	try {
		const customer = await Customer.findById(req.params.id);
		if (!customer) {
			return res.status(404).json({ success: false, message: 'Customer not found' });
		}
		return res.status(200).json({ success: true, data: customer });
	} catch (error) {
		return sendError(res, error, 'Unable to retrieve customer');
	}
};

exports.updateCustomer = async (req, res) => {
	try {
		const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, {
			new: true,
			runValidators: true,
		});
		if (!customer) {
			return res.status(404).json({ success: false, message: 'Customer not found' });
		}
		return res.status(200).json({ success: true, data: customer });
	} catch (error) {
		return sendError(res, error, 'Unable to update customer');
	}
};

exports.deleteCustomer = async (req, res) => {
	try {
		const customer = await Customer.findByIdAndDelete(req.params.id);
		if (!customer) {
			return res.status(404).json({ success: false, message: 'Customer not found' });
		}
		return res.status(200).json({ success: true, message: 'Customer deleted successfully' });
	} catch (error) {
		return sendError(res, error, 'Unable to delete customer');
	}
};

