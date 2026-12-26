/*
 * Inventory Management System
 * HTTP request and response
 * Backend/src/controllers/sale.controller.js
 */

const Sale = require('../models/sale.model');

const toNumber = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

// POST /sales
exports.createSale = async (req, res) => {
  try {
    const { product, customer, quantity, unitPrice, totalAmount, paymentMethod, status } = req.body;

    if (!product || !quantity || unitPrice === undefined) {
      return res.status(400).json({
        success: false,
        message: 'product, quantity, and unitPrice are required',
      });
    }

    const parsedQuantity = toNumber(quantity);
    const parsedUnitPrice = toNumber(unitPrice);

    if (parsedQuantity === null || parsedQuantity <= 0 || parsedUnitPrice === null || parsedUnitPrice < 0) {
      return res.status(400).json({
        success: false,
        message: 'quantity must be greater than zero and unitPrice must not be negative',
      });
    }

    const sale = await Sale.create({
      product,
      customer,
      quantity: parsedQuantity,
      unitPrice: parsedUnitPrice,
      totalAmount: totalAmount === undefined
        ? parsedQuantity * parsedUnitPrice
        : toNumber(totalAmount),
      paymentMethod,
      status,
    });

    return res.status(201).json({
      success: true,
      message: 'Sale created successfully',
      data: sale,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Unable to create sale',
      error: error.message,
    });
  }
};

// GET /sales
exports.getSales = async (req, res) => {
  try {
    const sales = await Sale.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: sales.length,
      data: sales,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve sales',
      error: error.message,
    });
  }
};

// GET /sales/:id
exports.getSaleById = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id);

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: 'Sale not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: sale,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve sale',
      error: error.message,
    });
  }
};

// PUT /sales/:id
exports.updateSale = async (req, res) => {
  try {
    const updates = { ...req.body };

    if (updates.quantity !== undefined) {
      updates.quantity = toNumber(updates.quantity);
      if (updates.quantity === null || updates.quantity <= 0) {
        return res.status(400).json({
          success: false,
          message: 'quantity must be greater than zero',
        });
      }
    }

    if (updates.unitPrice !== undefined) {
      updates.unitPrice = toNumber(updates.unitPrice);
      if (updates.unitPrice === null || updates.unitPrice < 0) {
        return res.status(400).json({
          success: false,
          message: 'unitPrice must not be negative',
        });
      }
    }

    if (updates.totalAmount !== undefined) {
      updates.totalAmount = toNumber(updates.totalAmount);
    }

    const sale = await Sale.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: 'Sale not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Sale updated successfully',
      data: sale,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Unable to update sale',
      error: error.message,
    });
  }
};

// DELETE /sales/:id
exports.deleteSale = async (req, res) => {
  try {
    const sale = await Sale.findByIdAndDelete(req.params.id);

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: 'Sale not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Sale deleted successfully',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Unable to delete sale',
      error: error.message,
    });
  }
};

 
