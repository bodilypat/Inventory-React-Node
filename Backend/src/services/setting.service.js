/*
 * Inventory Management System
 * Setting business rules and transactions
 * Backend/src/services/setting.service.js
 */

const crypto = require('crypto');

const SettingService = class SettingService {
  constructor(options = {}) {
    this.model = options.model || null;
    this.sequelize = options.sequelize || null;
    this.logger = options.logger || console;
    this.settings = new Map();
  }

  normalizeKey(key) {
    if (typeof key !== 'string' || !key.trim()) {
      throw new Error('Setting key is required');
    }

    const normalized = key.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_.-]/g, '_');
    if (normalized.length > 100) {
      throw new Error('Setting key must not exceed 100 characters');
    }
    return normalized;
  }

  validateSetting(key, value, metadata = {}) {
    const normalizedKey = this.normalizeKey(key);

    if (typeof value === 'undefined') {
      throw new Error(`Value is required for setting "${normalizedKey}"`);
    }

    if (typeof metadata.isPublic !== 'undefined' && typeof metadata.isPublic !== 'boolean') {
      throw new Error('isPublic must be a boolean');
    }

    if (typeof metadata.isLocked !== 'undefined' && typeof metadata.isLocked !== 'boolean') {
      throw new Error('isLocked must be a boolean');
    }

    return {
      key: normalizedKey,
      value,
      category: metadata.category || 'general',
      description: metadata.description || '',
      isPublic: metadata.isPublic === true,
      isLocked: metadata.isLocked === true,
    };
  }

  async runTransaction(work, existingTransaction = null) {
    if (existingTransaction) {
      return work(existingTransaction);
    }

    if (!this.sequelize || typeof this.sequelize.transaction !== 'function') {
      return work(null);
    }

    return this.sequelize.transaction(async (transaction) => work(transaction));
  }

  async getAll(options = {}) {
    if (this.model) {
      if (typeof this.model.findAll === 'function') {
        const settings = await this.model.findAll({ where: options.where || {}, transaction: options.transaction });
        return settings.map((setting) => (typeof setting.toJSON === 'function' ? setting.toJSON() : setting));
      }

      if (typeof this.model.find === 'function') {
        const query = this.model.find(options.where || {});
        return typeof query.lean === 'function' ? await query.lean() : await query;
      }
    }

    return Array.from(this.settings.values()).filter((setting) => {
      if (options.category) return setting.category === options.category;
      if (options.publicOnly) return setting.isPublic;
      return true;
    });
  }

  async get(key, options = {}) {
    const normalizedKey = this.normalizeKey(key);

    if (this.model) {
      if (typeof this.model.findOne === 'function') {
        const setting = await this.model.findOne({
          where: { key: normalizedKey },
          transaction: options.transaction,
        });
        if (!setting) return null;
        return typeof setting.toJSON === 'function' ? setting.toJSON() : setting;
      }

      if (typeof this.model.findById === 'function') {
        return this.model.findById(normalizedKey);
      }
    }

    return this.settings.get(normalizedKey) || null;
  }

  async set(key, value, metadata = {}, options = {}) {
    const setting = this.validateSetting(key, value, metadata);

    return this.runTransaction(async (transaction) => {
      const existing = await this.get(setting.key, { transaction });

      if (existing && (existing.isLocked || setting.isLocked === false && existing.isLocked)) {
        throw new Error(`Setting "${setting.key}" is locked and cannot be modified`);
      }

      const record = {
        ...setting,
        id: existing?.id || crypto.randomUUID(),
        createdAt: existing?.createdAt || new Date(),
        updatedAt: new Date(),
      };

      if (this.model) {
        if (typeof this.model.upsert === 'function') {
          const [saved] = await this.model.upsert(record, { transaction });
          return typeof saved?.toJSON === 'function' ? saved.toJSON() : saved;
        }

        if (existing && typeof this.model.update === 'function') {
          const updated = await this.model.update(record, {
            where: { key: setting.key },
            transaction,
            new: true,
          });
          return updated;
        }

        if (typeof this.model.create === 'function') {
          return this.model.create(record, { transaction });
        }
      }

      this.settings.set(setting.key, record);
      return record;
    });
  }

  async update(key, value, metadata = {}, options = {}) {
    return this.set(key, value, metadata, options);
  }

  async create(key, value, metadata = {}, options = {}) {
    const normalizedKey = this.normalizeKey(key);
    const existing = await this.get(normalizedKey, { transaction: options.transaction });
    if (existing) throw new Error(`Setting "${normalizedKey}" already exists`);
    return this.set(normalizedKey, value, metadata, options);
  }

  async updateMany(updates = {}, options = {}) {
    if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
      throw new Error('Settings updates must be an object');
    }

    return this.runTransaction(async (transaction) => {
      const saved = [];
      for (const [key, value] of Object.entries(updates)) {
        const input = value && typeof value === 'object' && !Array.isArray(value) && 'value' in value
          ? value
          : { value };

        saved.push(await this.set(key, input.value, input, { transaction }));
      }
      return saved;
    });
  }

  async bulkUpdate(updates, options = {}) {
    return this.updateMany(updates, options);
  }

  async delete(key, options = {}) {
    const normalizedKey = this.normalizeKey(key);

    return this.runTransaction(async (transaction) => {
      const existing = await this.get(normalizedKey, { transaction });
      if (!existing) return false;
      if (existing.isLocked) throw new Error(`Setting "${normalizedKey}" is locked and cannot be deleted`);

      if (this.model) {
        if (typeof this.model.destroy === 'function') {
          const result = await this.model.destroy({
            where: { key: normalizedKey },
            transaction,
          });
          return typeof result === 'number' ? result > 0 : true;
        }

        if (typeof this.model.deleteOne === 'function') {
          const result = await this.model.deleteOne({ key: normalizedKey });
          return result.deletedCount > 0;
        }
      }

      return this.settings.delete(normalizedKey);
    });
  }

  async remove(key, options = {}) {
    return this.delete(key, options);
  }

  async reset(defaults = {}, options = {}) {
    if (!defaults || typeof defaults !== 'object' || Array.isArray(defaults)) {
      throw new Error('Default settings must be an object');
    }

    return this.runTransaction(async (transaction) => {
      const saved = [];
      for (const [key, input] of Object.entries(defaults)) {
        const value = input && typeof input === 'object' && 'value' in input ? input.value : input;
        const metadata = input && typeof input === 'object' && 'value' in input ? input : {};
        saved.push(await this.set(key, value, metadata, { transaction }));
      }
      return saved;
    });
  }
};

const settingService = new SettingService();

module.exports = settingService;
module.exports.SettingService = SettingService;
module.exports.settingService = settingService;
module.exports.default = settingService;

