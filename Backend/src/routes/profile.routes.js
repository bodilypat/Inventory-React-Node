/*
 * Inventory Management System
 * REST API routes for User
 * backend/src/routes/profile.routes.js
 */

const express = require('express');
const profileController = require('../controllers/profile.controller');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

// Require authentication for every profile operation.
router.use(authenticate);

router
  .route('/')
  .get(profileController.getProfile)
  .put(profileController.updateProfile);

module.exports = router;
