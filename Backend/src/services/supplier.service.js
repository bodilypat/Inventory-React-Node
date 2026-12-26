/*
 * Inventory Management System
 * Supplier business rules and transactions
 * Backend/src/services/supplier.service.js
 */

const pool = require('../config/database');

class SupplierError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'SupplierError';
    this.statusCode = statusCode;
  }
}

const normalizeText = (value) =>
  typeof value === 'string' ? value.trim() : value;

const validateSupplier = (supplier, isUpdate = false) => {
  const name = normalizeText(supplier.name);
  const email = normalizeText(supplier.email);
  const phone = normalizeText(supplier.phone);

  if (!isUpdate && !name) {
    throw new SupplierError('Supplier name is required', 400);
  }

  if (name !== undefined && (!name || name.length > 150)) {
    throw new SupplierError('Supplier name must be between 1 and 150 characters', 400);
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new SupplierError('Invalid supplier email address', 400);
  }

  if (phone && !/^\+?[0-9 ()-]{7,25}$/.test(phone)) {
    throw new SupplierError('Invalid supplier phone number', 400);
  }

  return {
    name,
    contact_person: normalizeText(supplier.contact_person),
    email,
    phone,
    address: normalizeText(supplier.address),
    status: supplier.status === undefined ? 'active' : normalizeText(supplier.status)
  };
};

const getAllSuppliers = async (filters = {}) => {
  const where = [];
  const params = [];

  if (filters.status) {
    where.push('status = ?');
    params.push(filters.status);
  }

  if (filters.search) {
    where.push('(name LIKE ? OR contact_person LIKE ? OR email LIKE ?)');
    const search = `%${normalizeText(filters.search)}%`;
    params.push(search, search, search);
  }

  const sql = `
    SELECT id, name, contact_person, email, phone, address, status, created_at, updated_at
    FROM suppliers
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY name ASC
  `;
  const [rows] = await pool.execute(sql, params);
  return rows;
};

const getSupplierById = async (id) => {
  if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
    throw new SupplierError('Invalid supplier ID', 400);
  }

  const [rows] = await pool.execute(
    `SELECT id, name, contact_person, email, phone, address, status, created_at, updated_at
     FROM suppliers WHERE id = ?`,
    [id]
  );

  if (!rows[0]) {
    throw new SupplierError('Supplier not found', 404);
  }
  return rows[0];
};

const createSupplier = async (supplier) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const data = validateSupplier(supplier || {});

    if (!['active', 'inactive'].includes(data.status)) {
      throw new SupplierError('Supplier status must be active or inactive', 400);
    }

    const [existing] = await connection.execute(
      'SELECT id FROM suppliers WHERE name = ? OR (email IS NOT NULL AND email = ?) LIMIT 1',
      [data.name, data.email]
    );
    if (existing.length) {
      throw new SupplierError('A supplier with that name or email already exists', 409);
    }

    const [result] = await connection.execute(
      `INSERT INTO suppliers
       (name, contact_person, email, phone, address, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.name, data.contact_person || null, data.email || null,
       data.phone || null, data.address || null, data.status]
    );

    await connection.commit();
    return await getSupplierById(result.insertId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const updateSupplier = async (id, supplier) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await getSupplierById(id);

    const data = validateSupplier(supplier || {}, true);
    const suppliedFields = Object.fromEntries(
      Object.entries(supplier || {}).filter(([, value]) => value !== undefined)
    );

    if (suppliedFields.status !== undefined &&
        !['active', 'inactive'].includes(data.status)) {
      throw new SupplierError('Supplier status must be active or inactive', 400);
    }

    const updateData = {};
    if (suppliedFields.name !== undefined) updateData.name = data.name;
    if (suppliedFields.contact_person !== undefined) updateData.contact_person = data.contact_person || null;
    if (suppliedFields.email !== undefined) updateData.email = data.email || null;
    if (suppliedFields.phone !== undefined) updateData.phone = data.phone || null;
    if (suppliedFields.address !== undefined) updateData.address = data.address || null;
    if (suppliedFields.status !== undefined) updateData.status = data.status;

    if (!Object.keys(updateData).length) {
      throw new SupplierError('No supplier fields were provided for update', 400);
    }

    if (updateData.name || updateData.email) {
      const [existing] = await connection.execute(
        `SELECT id FROM suppliers
         WHERE id <> ? AND (name = ? OR (email IS NOT NULL AND email = ?))
         LIMIT 1`,
        [id, updateData.name || null, updateData.email || null]
      );
      if (existing.length) {
        throw new SupplierError('A supplier with that name or email already exists', 409);
      }
    }

    const fields = Object.keys(updateData);
    const setClause = fields.map((field) => `${field} = ?`).join(', ');
    await connection.execute(
      `UPDATE suppliers SET ${setClause} WHERE id = ?`,
      [...fields.map((field) => updateData[field]), id]
    );

    await connection.commit();
    return await getSupplierById(id);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const deleteSupplier = async (id) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await getSupplierById(id);

    const [purchaseOrders] = await connection.execute(
      `SELECT id FROM purchase_orders WHERE supplier_id = ? LIMIT 1`,
      [id]
    );
    if (purchaseOrders.length) {
      throw new SupplierError('Cannot delete a supplier with purchase orders', 409);
    }

    await connection.execute('DELETE FROM suppliers WHERE id = ?', [id]);
    await connection.commit();
    return { id: Number(id), deleted: true };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

module.exports = {
  SupplierError,
  getAllSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier
};
