/*
 * Inventory Management System
 * HTTP request and response 
 * Backend/src/controllers/auth.controller.js
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const signToken = (userId) => jwt.sign(
	{ id: userId },
	process.env.JWT_SECRET,
	{ expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
);

const register = async (req, res) => {
	try {
		const { name, email, password } = req.body;
		if (!name || !email || !password) {
			return res.status(400).json({ message: 'Name, email, and password are required.' });
		}

		const normalizedEmail = email.trim().toLowerCase();
		const existingUser = await User.findOne({ email: normalizedEmail });
		if (existingUser) {
			return res.status(409).json({ message: 'An account with this email already exists.' });
		}

		const user = await User.create({
			name: name.trim(),
			email: normalizedEmail,
			password: await bcrypt.hash(password, 12),
		});

		return res.status(201).json({
			message: 'Account created successfully.',
			token: signToken(user.id),
			user: { id: user.id, name: user.name, email: user.email },
		});
	} catch (error) {
		return res.status(500).json({ message: 'Unable to create account.' });
	}
};

const login = async (req, res) => {
	try {
		const { email, password } = req.body;
		if (!email || !password) {
			return res.status(400).json({ message: 'Email and password are required.' });
		}

		const user = await User.findOne({ email: email.trim().toLowerCase() });
		if (!user || !(await bcrypt.compare(password, user.password))) {
			return res.status(401).json({ message: 'Invalid email or password.' });
		}

		return res.status(200).json({
			message: 'Login successful.',
			token: signToken(user.id),
			user: { id: user.id, name: user.name, email: user.email },
		});
	} catch (error) {
		return res.status(500).json({ message: 'Unable to log in.' });
	}
};

const getMe = async (req, res) => {
	try {
		const user = await User.findById(req.user.id).select('-password');
		if (!user) {
			return res.status(404).json({ message: 'User not found.' });
		}
		return res.status(200).json({ user });
	} catch (error) {
		return res.status(500).json({ message: 'Unable to retrieve account.' });
	}
};

const logout = (req, res) => res.status(200).json({ message: 'Logout successful.' });

module.exports = { register, login, getMe, logout };
 