/*
 * Inventory Management System
 * REST API routes for Authentication
 * Backend/src/routes/authRoutes.js
 */

const express = require('express');

const { register, login, logout } = require('../controllers/authController');

const router = express.Router();

// Public authentication routes
router.post('/register', register);
router.post('/login', login);

// Session route
router.post('/logout', logout);

module.exports = router;

