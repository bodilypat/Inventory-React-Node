/*
 * Inventory Management System
 * Profile business rules and transactions
 * Backend/src/services/profile.service.js
 */

const bcrypt = require('bcryptjs');

let database;
try {
  database = require('../config/database');
} catch (_) {
  database = null;
}

const PUBLIC_PROFILE_FIELDS = [
  'id',
  'name',
  'email',
  'phone',
  'role',
  'created_at',
  'updated_at'
];

function getDatabase(db) {
  if (db) return db;
  if (database) return database;
  throw new Error('Database connection is not configured');
}

async function runTransaction(db, task) {
  if (!db || typeof db.getConnection !== 'function') {
    throw new Error('Database connection pool is required for transactions');
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const result = await task(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

function normalizeProfile(profile) {
  if (!profile) return null;
  const result = {};
  PUBLIC_PROFILE_FIELDS.forEach((field) => {
    if (Object.prototype.hasOwnProperty.call(profile, field)) {
      result[field] = profile[field];
    }
  });
  return result;
}

async function getProfile(userId, db) {
  if (!userId) throw new Error('User ID is required');

  const pool = getDatabase(db);
  const [rows] = await pool.execute(
    'SELECT id, name, email, phone, role, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
    [userId]
  );

  if (!rows || rows.length === 0) {
    const error = new Error('Profile not found');
    error.statusCode = 404;
    throw error;
  }

  return normalizeProfile(rows[0]);
}

async function updateProfile(userId, updates, db) {
  if (!userId) throw new Error('User ID is required');
  if (!updates || typeof updates !== 'object') {
    throw new Error('Profile updates are required');
  }

  const allowedFields = ['name', 'email', 'phone'];
  const fields = allowedFields.filter((field) => Object.prototype.hasOwnProperty.call(updates, field));
  if (fields.length === 0) throw new Error('No valid profile fields supplied');

  if (Object.prototype.hasOwnProperty.call(updates, 'name')) {
    if (typeof updates.name !== 'string' || !updates.name.trim()) {
      throw new Error('Name cannot be empty');
    }
  }

  if (Object.prototype.hasOwnProperty.call(updates, 'email')) {
    if (typeof updates.email !== 'string' || !/^\S+@\S+\.\S+$/.test(updates.email)) {
      throw new Error('A valid email address is required');
    }
  }

  const pool = getDatabase(db);

  return runTransaction(pool, async (connection) => {
    const [existing] = await connection.execute(
      'SELECT id, email FROM users WHERE id = ? LIMIT 1 FOR UPDATE',
      [userId]
    );
    if (!existing || existing.length === 0) {
      const error = new Error('Profile not found');
      error.statusCode = 404;
      throw error;
    }

    if (Object.prototype.hasOwnProperty.call(updates, 'email')) {
      const [duplicates] = await connection.execute(
        'SELECT id FROM users WHERE email = ? AND id <> ? LIMIT 1',
        [updates.email, userId]
      );
      if (duplicates && duplicates.length > 0) {
        const error = new Error('Email address is already in use');
        error.statusCode = 409;
        throw error;
      }
    }

    const assignments = fields.map((field) => `${field} = ?`).join(', ');
    const values = fields.map((field) => {
      if (field === 'name') return updates.name.trim();
      if (field === 'email') return updates.email.trim().toLowerCase();
      if (field === 'phone') return updates.phone;
      return updates[field];
    });

    await connection.execute(
      `UPDATE users SET ${assignments}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [...values, userId]
    );

    const [rows] = await connection.execute(
      'SELECT id, name, email, phone, role, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    return normalizeProfile(rows[0]);
  });
}

async function changePassword(userId, currentPassword, newPassword, db) {
  if (!userId) throw new Error('User ID is required');
  if (!currentPassword) throw new Error('Current password is required');
  if (!newPassword || newPassword.length < 8) {
    throw new Error('New password must be at least 8 characters long');
  }
  if (currentPassword === newPassword) {
    throw new Error('New password must be different from the current password');
  }

  const pool = getDatabase(db);

  return runTransaction(pool, async (connection) => {
    const [rows] = await connection.execute(
      'SELECT id, password FROM users WHERE id = ? LIMIT 1 FOR UPDATE',
      [userId]
    );
    if (!rows || rows.length === 0) {
      const error = new Error('Profile not found');
      error.statusCode = 404;
      throw error;
    }

    const passwordMatches = await bcrypt.compare(currentPassword, rows[0].password);
    if (!passwordMatches) {
      const error = new Error('Current password is incorrect');
      error.statusCode = 401;
      throw error;
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await connection.execute(
      'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [passwordHash, userId]
    );

    return { changed: true };
  });
}

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  runTransaction
};


