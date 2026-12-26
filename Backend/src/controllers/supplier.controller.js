/*
 * Inventory Management System
 * HTTP request and response
 * backend/src/controllers/supplier.controller.js
 */

const Supplier = require('../models/supplier.model');

// POST /api/suppliers
exports.createSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Supplier created successfully',
      data: supplier,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Unable to create supplier',
      error: error.message,
    });
  }
};

// GET /api/suppliers
exports.getAllSuppliers = async (req, res) => {
  try {
    const suppliers = await Supplier.findAll();
    res.status(200).json({
      success: true,
      message: 'Suppliers retrieved successfully',
      data: suppliers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Unable to retrieve suppliers',
      error: error.message,
    });
  }
};

// GET /api/suppliers/:id
exports.getSupplierById = async (req, res) => {
  try {
    const supplier = await Supplier.findByPk(req.params.id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Supplier retrieved successfully',
      data: supplier,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Unable to retrieve supplier',
      error: error.message,
    });
  }
};

// PUT /api/suppliers/:id
exports.updateSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findByPk(req.params.id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found',
      });
    }

    await supplier.update(req.body);

    res.status(200).json({
      success: true,
      message: 'Supplier updated successfully',
      data: supplier,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Unable to update supplier',
      error: error.message,
    });
  }
};

// DELETE /api/suppliers/:id
exports.deleteSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findByPk(req.params.id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found',
      });
    }

    await supplier.destroy();

    res.status(200).json({
      success: true,
      message: 'Supplier deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Unable to delete supplier',
      error: error.message,
    });
  }
};

