/*
 * Inventory Management System
 * User business rules and transactions
 * Backend/src/services/user.service.js
 */

const User = require('../models/user.model');

let bcrypt;
try {
  bcrypt = require('bcryptjs');
} catch (error) {
  bcrypt = require('bcrypt');
}

class UserService {
  async _withTransaction(operation) {
    if (typeof User.startSession !== 'function') {
      return operation(null);
    }

    const session = await User.startSession();
    session.startTransaction();

    try {
      const result = await operation(session);
      await session.commitTransaction();
      return result;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      await session.endSession();
    }
  }

  async createUser(userData) {
    const requiredFields = ['name', 'email', 'password'];
    for (const field of requiredFields) {
      if (!userData || !userData[field] || !String(userData[field]).trim()) {
        throw new Error(`${field} is required`);
      }
    }

    const email = String(userData.email).trim().toLowerCase();

    return this._withTransaction(async (session) => {
      const existingUser = await User.findOne({ email }).session(session);
      if (existingUser) {
        throw new Error('A user with this email already exists');
      }

      const password = await bcrypt.hash(String(userData.password), 10);
      const data = {
        name: String(userData.name).trim(),
        email,
        password,
        role: userData.role || 'staff',
        isActive: userData.isActive !== undefined ? userData.isActive : true
      };

      const result = await User.create([data], session ? { session } : undefined);
      return Array.isArray(result) ? result[0] : result;
    });
  }

  async getUsers(filters = {}) {
    const query = { ...filters };
    if (query.email) query.email = String(query.email).trim().toLowerCase();
    return User.find(query).select('-password');
  }

  async getUserById(userId) {
    if (!userId) throw new Error('User id is required');
    const user = await User.findById(userId).select('-password');
    if (!user) throw new Error('User not found');
    return user;
  }

  async updateUser(userId, updates) {
    if (!userId) throw new Error('User id is required');

    return this._withTransaction(async (session) => {
      const allowed = ['name', 'email', 'role', 'isActive', 'password'];
      const data = {};

      for (const field of allowed) {
        if (updates[field] !== undefined) data[field] = updates[field];
      }

      if (data.name !== undefined) {
        data.name = String(data.name).trim();
        if (!data.name) throw new Error('name cannot be empty');
      }

      if (data.email !== undefined) {
        data.email = String(data.email).trim().toLowerCase();
        if (!data.email) throw new Error('email cannot be empty');

        const existingUser = await User.findOne({
          email: data.email,
          _id: { $ne: userId }
        }).session(session);
        if (existingUser) throw new Error('A user with this email already exists');
      }

      if (data.password !== undefined) {
        if (String(data.password).length < 6) {
          throw new Error('password must contain at least 6 characters');
        }
        data.password = await bcrypt.hash(String(data.password), 10);
      }

      const options = { new: true, runValidators: true };
      if (session) options.session = session;

      const user = await User.findByIdAndUpdate(userId, data, options);
      if (!user) throw new Error('User not found');
      user.password = undefined;
      return user;
    });
  }

  async deleteUser(userId) {
    if (!userId) throw new Error('User id is required');

    return this._withTransaction(async (session) => {
      const options = session ? { session } : undefined;
      const user = await User.findByIdAndDelete(userId, options);
      if (!user) throw new Error('User not found');
      return { success: true, deletedUserId: String(userId) };
    });
  }

  async authenticate(email, password) {
    if (!email || !password) throw new Error('Email and password are required');

    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
      isActive: true
    });

    if (!user || !await bcrypt.compare(String(password), user.password)) {
      throw new Error('Invalid email or password');
    }

    user.password = undefined;
    return user;
  }
}

module.exports = new UserService();
module.exports.UserService = UserService;

