/*
 * Inventory Management System
 * Customer business rules and transactions
 * Backend/src/services/customer.service.js
 */

const Customer = require('../models/customer.model');

class CustomerService {
  constructor(model = Customer) {
    this.model = model;
  }

  normalizePayload(payload = {}) {
    const normalized = { ...payload };

    if (normalized.name != null) normalized.name = String(normalized.name).trim();
    if (normalized.email != null) normalized.email = String(normalized.email).trim().toLowerCase();
    if (normalized.phone != null) normalized.phone = String(normalized.phone).trim();
    if (normalized.address != null) normalized.address = String(normalized.address).trim();

    return normalized;
  }

  validateCustomer(payload, { partial = false } = {}) {
    const data = this.normalizePayload(payload);

    if (!partial || data.name != null) {
      if (!data.name) throw new Error('Customer name is required');
    }

    if ((!partial || data.email != null) && data.email) {
      if (!/^\S+@\S+\.\S+$/.test(data.email)) {
        throw new Error('Invalid customer email');
      }
    }

    if (data.phone != null) {
      data.phone = String(data.phone).trim();
    }

    if (data.creditLimit != null) {
      const creditLimit = Number(data.creditLimit);
      if (Number.isNaN(creditLimit) || creditLimit < 0) {
        throw new Error('Credit limit cannot be negative');
      }
      data.creditLimit = creditLimit;
    }

    if (data.balance != null) {
1
      const balance = Number(data.balance);
      if (Number.isNaN(balance) || balance < 0) {
        throw new Error('Customer balance cannot be negative');
      }
      data.balance = balance;
    }

    return data;
  }

  async ensureUniqueEmail(email, excludedId = null) {
    if (!email) return;

    const query = { email };
    if (excludedId) query._id = { $ne: excludedId };

    if (typeof this.model.findOne === 'function') {
      const customer = await this.model.findOne(query);
      if (customer) throw new Error('A customer with this email already exists');
    }
  }

  async createCustomer(payload) {
    const data = this.validateCustomer(payload);
    await this.ensureUniqueEmail(data.email);

    if (typeof this.model.create === 'function') {
      return this.model.create(data);
    }
    const customer = new this.model(data);
    return customer.save();
  }

  async getCustomers(filter = {}) {
    const query = { ...filter };
    if (typeof this.model.find === 'function') {
      return this.model.find(query);
    }
    return [];
  }

  async getAllCustomers(filter = {}) {
    return this.getCustomers(filter);
  }

  async getCustomerById(id) {
    if (!id) throw new Error('Customer id is required');

    if (typeof this.model.findById === 'function') {
      return this.model.findById(id);
    }
    return null;
  }

  async updateCustomer(id, payload) {
    if (!id) throw new Error('Customer id is required');

    const data = this.validateCustomer(payload, { partial: true });
    await this.ensureUniqueEmail(data.email, id);

    if (typeof this.model.findByIdAndUpdate === 'function') {
      return this.model.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    }
    if (typeof this.model.update === 'function') {
      return this.model.update({ _id: id }, { $set: data });
    }
    throw new Error('Customer model does not support updates');
  }

  async deleteCustomer(id) {
    if (!id) throw new Error('Customer id is required');

    if (typeof this.model.findByIdAndDelete === 'function') {
      return this.model.findByIdAndDelete(id);
    }
    if (typeof this.model.deleteOne === 'function') {
      return this.model.deleteOne({ _id: id });
    }
    throw new Error('Customer model does not support deletion');
  }

  async searchCustomers(searchTerm) {
    const term = String(searchTerm || '').trim();
    if (!term) return this.getAllCustomers();

    const pattern = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    if (typeof this.model.find === 'function') {
      return this.model.find({
        $or: [
          { name: pattern },
          { email: pattern },
          { phone: pattern }
        ]
      });
    }
    return [];
  }
}

const customerService = new CustomerService();

module.exports = customerService;
module.exports.CustomerService = CustomerService;
module.exports.default = customerService;

