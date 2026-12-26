/*
 * Inventory Management System
 * Profile HTTP request and response handlers
 * backend/src/controllers/user.controller.js
 */

const User = require('../models/user.model');

const getAuthenticatedUserId = (req) => req.user?._id || req.user?.id;

const getProfile = async (req, res, next) => {
	try {
		const userId = getAuthenticatedUserId(req);
		if (!userId) {
			return res.status(401).json({ message: 'Authentication required' });
		}

		const user = await User.findById(userId).select('-password');
		if (!user) {
			return res.status(404).json({ message: 'User not found' });
		}

		return res.status(200).json({ user });
	} catch (error) {
		return next(error);
	}
};

const updateProfile = async (req, res, next) => {
	try {
		const userId = getAuthenticatedUserId(req);
		if (!userId) {
			return res.status(401).json({ message: 'Authentication required' });
		}

		const allowedFields = ['name', 'email', 'phone', 'address'];
		const updates = {};
		for (const field of allowedFields) {
			if (Object.prototype.hasOwnProperty.call(req.body || {}, field)) {
				updates[field] = req.body[field];
			}
		}

		if (Object.keys(updates).length === 0) {
			return res.status(400).json({ message: 'No valid profile fields provided' });
		}

		const user = await User.findByIdAndUpdate(userId, updates, {
			new: true,
			runValidators: true,
		}).select('-password');

		if (!user) {
			return res.status(404).json({ message: 'User not found' });
		}

		return res.status(200).json({ message: 'Profile updated successfully', user });
	} catch (error) {
		return next(error);
	}
};

module.exports = { getProfile, updateProfile };


