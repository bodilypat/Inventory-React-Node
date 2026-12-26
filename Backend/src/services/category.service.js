/*
 * Inventory Management System
 * Category business rules and transactions
 * Backend/src/services/category.service.js
 */

const mongoose = require("mongoose");
const Category = require("../models/category.model");

class CategoryServiceError extends Error {
  constructor(message, statusCode = 400, code = "CATEGORY_ERROR") {
    super(message);
    this.name = "CategoryServiceError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

const normalizeCategory = (category) => {
  if (!category || typeof category !== "object") {
    throw new CategoryServiceError("Invalid category data", 400, "INVALID_CATEGORY");
  }

  const normalized = {};

  if (Object.prototype.hasOwnProperty.call(category, "name")) {
    normalized.name = String(category.name || "").trim().replace(/\s+/g, " ");
  }

  if (Object.prototype.hasOwnProperty.call(category, "description")) {
    normalized.description = category.description == null
      ? ""
      : String(category.description).trim();
  }

  if (Object.prototype.hasOwnProperty.call(category, "isActive")) {
    if (typeof category.isActive !== "boolean") {
      throw new CategoryServiceError("isActive must be a boolean", 400, "INVALID_CATEGORY");
    }
    normalized.isActive = category.isActive;
  }

  if (normalized.name !== undefined && normalized.name.length < 2) {
    throw new CategoryServiceError("Category name must be at least 2 characters", 400, "INVALID_CATEGORY_NAME");
  }

  if (normalized.name !== undefined && normalized.name.length > 100) {
    throw new CategoryServiceError("Category name cannot exceed 100 characters", 400, "INVALID_CATEGORY_NAME");
  }

  if (normalized.description !== undefined && normalized.description.length > 500) {
    throw new CategoryServiceError("Description cannot exceed 500 characters", 400, "INVALID_CATEGORY_DESCRIPTION");
  }

  return normalized;
};

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const ensureUniqueName = async (name, excludedId = null, session = null) => {
  if (!name) return;

  const query = { name: new RegExp(`^${escapeRegex(name)}$`, "i") };
  if (excludedId) query._id = { $ne: excludedId };

  const exists = await Category.exists(query).session(session);
  if (exists) {
    throw new CategoryServiceError("A category with this name already exists", 409, "CATEGORY_EXISTS");
  }
};

const createCategory = async (data) => {
  const session = await mongoose.startSession();

  try {
    let createdCategory;

    await session.withTransaction(async () => {
      const normalized = normalizeCategory(data);
      if (!normalized.name) {
        throw new CategoryServiceError("Category name is required", 400, "CATEGORY_NAME_REQUIRED");
      }

      await ensureUniqueName(normalized.name, null, session);
      createdCategory = await Category.create([{ ...normalized, isActive: normalized.isActive ?? true }], { session });
      createdCategory = createdCategory[0];
    });

    return createdCategory;
  } finally {
    await session.endSession();
  }
};

const updateCategory = async (categoryId, data) => {
  if (!mongoose.isValidObjectId(categoryId)) {
    throw new CategoryServiceError("Invalid category id", 400, "INVALID_CATEGORY_ID");
  }

  const session = await mongoose.startSession();

  try {
    let updatedCategory;

    await session.withTransaction(async () => {
      const normalized = normalizeCategory(data);
      if (Object.keys(normalized).length === 0) {
        throw new CategoryServiceError("No valid category fields supplied", 400, "NO_CATEGORY_CHANGES");
      }

      const category = await Category.findById(categoryId).session(session);
      if (!category) {
        throw new CategoryServiceError("Category not found", 404, "CATEGORY_NOT_FOUND");
      }

      if (normalized.name) {
        await ensureUniqueName(normalized.name, categoryId, session);
      }

      Object.assign(category, normalized);
      updatedCategory = await category.save({ session });
    });

    return updatedCategory;
  } finally {
    await session.endSession();
  }
};

const getCategoryById = async (categoryId) => {
  if (!mongoose.isValidObjectId(categoryId)) {
    throw new CategoryServiceError("Invalid category id", 400, "INVALID_CATEGORY_ID");
  }

  const category = await Category.findById(categoryId);
  if (!category) {
    throw new CategoryServiceError("Category not found", 404, "CATEGORY_NOT_FOUND");
  }

  return category;
};

const listCategories = async (options = {}) => {
  const page = Math.max(1, Number.parseInt(options.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(options.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const filter = {};
  if (options.search) {
    const search = escapeRegex(String(options.search).trim());
    filter.$or = [
      { name: new RegExp(search, "i") },
      { description: new RegExp(search, "i") }
    ];
  }
  if (typeof options.isActive === "boolean") filter.isActive = options.isActive;

  const sort = options.sortBy === "name"
    ? { name: options.sortOrder === "desc" ? -1 : 1 }
    : { createdAt: options.sortOrder === "asc" ? 1 : -1 };

  const [categories, total] = await Promise.all([
    Category.find(filter).sort(sort).skip(skip).limit(limit),
    Category.countDocuments(filter)
  ]);

  return {
    categories,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
};

const deleteCategory = async (categoryId) => {
  if (!mongoose.isValidObjectId(categoryId)) {
    throw new CategoryServiceError("Invalid category id", 400, "INVALID_CATEGORY_ID");
  }

  const session = await mongoose.startSession();

  try {
    let deletedCategory;

    await session.withTransaction(async () => {
      const category = await Category.findById(categoryId).session(session);
      if (!category) {
        throw new CategoryServiceError("Category not found", 404, "CATEGORY_NOT_FOUND");
      }

      deletedCategory = await Category.findByIdAndDelete(categoryId, { session });
    });

    return deletedCategory;
  } finally {
    await session.endSession();
  }
};

module.exports = {
  CategoryServiceError,
  createCategory,
  updateCategory,
  getCategoryById,
  listCategories,
  deleteCategory,
  getCategories: listCategories,
  normalizeCategory
};

