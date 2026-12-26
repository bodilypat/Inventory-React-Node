/*
 * Inventory Management System
 * Setting HTTP request and response handlers
 * backend/src/controllers/setting.controller.js
 */

let Setting;

try {
  Setting = require('../models/setting.model');
} catch (error) {
  try {
    Setting = require('../models').Setting;
  } catch (_) {
    Setting = null;
  }
}

const hasModel = () => {
  if (!Setting) {
    return false;
  }
  return true;
};

const sendServerError = (res, error) => {
  console.error('Setting controller error:', error);
  return res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: error.message,
  });
};

/** Get all system settings. */
exports.getSettings = async (req, res) => {
  if (!hasModel()) {
    return res.status(500).json({ success: false, message: 'Setting model is not configured' });
  }

  try {
    const settings = typeof Setting.findAll === 'function'
      ? await Setting.findAll()
      : await Setting.find();

    return res.status(200).json({ success: true, data: settings });
  } catch (error) {
    return sendServerError(res, error);
  }
};

/** Get a setting by key or ID. */
exports.getSetting = async (req, res) => {
  if (!hasModel()) {
    return res.status(500).json({ success: false, message: 'Setting model is not configured' });
  }

  try {
    const identifier = req.params.key || req.params.id;
    if (!identifier) {
      return res.status(400).json({ success: false, message: 'Setting key or ID is required' });
    }

    let setting;
    if (req.params.id && typeof Setting.findByPk === 'function') {
      setting = await Setting.findByPk(req.params.id);
    } else if (typeof Setting.findOne === 'function') {
      setting = await Setting.findOne({
        where: { key: identifier },
      }).catch(() => Setting.findOne({ key: identifier }));
    } else if (typeof Setting.findById === 'function') {
      setting = await Setting.findById(identifier);
    }

    if (!setting) {
      return res.status(404).json({ success: false, message: 'Setting not found' });
    }

    return res.status(200).json({ success: true, data: setting });
  } catch (error) {
    return sendServerError(res, error);
  }
};

/** Create a setting. */
exports.createSetting = async (req, res) => {
  if (!hasModel()) {
    return res.status(500).json({ success: false, message: 'Setting model is not configured' });
  }

  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ success: false, message: 'Setting data is required' });
    }

    const setting = typeof Setting.create === 'function'
      ? await Setting.create(req.body)
      : await new Setting(req.body).save();

    return res.status(201).json({
      success: true,
      message: 'Setting created successfully',
      data: setting,
    });
  } catch (error) {
    return sendServerError(res, error);
  }
};

/** Create or update settings in a bulk request. */
exports.updateSettings = async (req, res) => {
  if (!hasModel()) {
    return res.status(500).json({ success: false, message: 'Setting model is not configured' });
  }

  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ success: false, message: 'Settings data is required' });
    }

    const entries = Array.isArray(req.body)
      ? req.body
      : Object.entries(req.body).map(([key, value]) => ({ key, value }));

    if (!entries.length) {
      return res.status(400).json({ success: false, message: 'At least one setting is required' });
    }

    const updated = [];
    for (const entry of entries) {
      if (!entry.key) {
        return res.status(400).json({ success: false, message: 'Each setting must include a key' });
      }

      let setting;
      if (typeof Setting.findOneAndUpdate === 'function') {
        setting = await Setting.findOneAndUpdate(
          { key: entry.key },
          { $set: { value: entry.value } },
          { new: true, upsert: true, runValidators: true }
        );
      } else if (typeof Setting.upsert === 'function') {
        setting = await Setting.upsert(entry);
      } else if (typeof Setting.findOne === 'function') {
        const existing = await Setting.findOne({ key: entry.key }).catch(() => null);
        if (existing && typeof existing.update === 'function') {
          await existing.update(entry);
          setting = existing;
        } else {
          setting = await Setting.create(entry);
        }
      }
      updated.push(setting);
    }

    return res.status(200).json({
      success: true,
      message: 'Settings updated successfully',
      data: updated,
    });
  } catch (error) {
    return sendServerError(res, error);
  }
};

/** Update a setting by key or ID. */
exports.updateSetting = async (req, res) => {
  if (!hasModel()) {
    return res.status(500).json({ success: false, message: 'Setting model is not configured' });
  }

  try {
    const identifier = req.params.key || req.params.id;
    if (!identifier) {
      return res.status(400).json({ success: false, message: 'Setting key or ID is required' });
    }

    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ success: false, message: 'Update data is required' });
    }

    let setting;
    if (req.params.id && typeof Setting.findByIdAndUpdate === 'function') {
      setting = await Setting.findByIdAndUpdate(
        req.params.id,
        { $set: req.body },
        { new: true, runValidators: true }
      );
    } else if (typeof Setting.findOneAndUpdate === 'function') {
      setting = await Setting.findOneAndUpdate(
        { key: identifier },
        { $set: req.body },
        { new: true, runValidators: true }
      );
    } else if (typeof Setting.findByPk === 'function') {
      const existing = await Setting.findByPk(identifier);
      if (existing) {
        setting = await existing.update(req.body);
      }
    }

    if (!setting) {
      return res.status(404).json({ success: false, message: 'Setting not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Setting updated successfully',
      data: setting,
    });
  } catch (error) {
    return sendServerError(res, error);
  }
};

/** Delete a setting by key or ID. */
exports.deleteSetting = async (req, res) => {
  if (!hasModel()) {
    return res.status(500).json({ success: false, message: 'Setting model is not configured' });
  }

  try {
    const identifier = req.params.key || req.params.id;
    if (!identifier) {
      return res.status(400).json({ success: false, message: 'Setting key or ID is required' });
    }

    let deleted;
    if (req.params.id && typeof Setting.findByIdAndDelete === 'function') {
      deleted = await Setting.findByIdAndDelete(req.params.id);
    } else if (typeof Setting.findOneAndDelete === 'function') {
      deleted = await Setting.findOneAndDelete({ key: identifier });
    } else if (typeof Setting.destroy === 'function') {
      deleted = await Setting.destroy({
        where: req.params.id ? { id: identifier } : { key: identifier },
      });
      deleted = deleted ? { deleted } : null;
    }

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Setting not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Setting deleted successfully',
    });
  } catch (error) {
    return sendServerError(res, error);
  }
};
