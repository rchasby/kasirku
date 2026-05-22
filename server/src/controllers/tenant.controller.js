const Joi         = require('joi');
const TenantModel = require('../models/tenant.model');
const UserModel   = require('../models/user.model');
const db          = require('../config/database');
const { hashPassword } = require('../utils/hashPassword');
const { AppError }     = require('../middleware/errorHandler');

async function getMe(req, res, next) {
  try {
    res.json({ success: true, data: req.tenant });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const tenant = await TenantModel.update(req.tenant.id, req.body);
    res.json({ success: true, data: tenant });
  } catch (err) { next(err); }
}

async function getStats(req, res, next) {
  try {
    const stats = await TenantModel.getStats(req.tenant.id);
    res.json({ success: true, data: stats });
  } catch (err) { next(err); }
}

// ── Staff management ─────────────────────────────────────────────────────────

async function listStaff(req, res, next) {
  try {
    const { rows } = await db.query(
      `SELECT id, name, phone, role, is_active, last_login_at, created_at
       FROM users WHERE tenant_id = $1 ORDER BY role, name`,
      [req.tenant.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

const staffSchema = Joi.object({
  name:     Joi.string().min(2).max(150).required(),
  phone:    Joi.string().pattern(/^08\d{8,12}$/).required(),
  password: Joi.string().min(6).required(),
  role:     Joi.string().valid('kasir').default('kasir'),
});

async function createStaff(req, res, next) {
  try {
    const { error, value } = staffSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(422).json({ success: false, error: { code: 'VALIDATION_ERROR', message: error.details.map(d => d.message).join(', ') } });
    }

    const existing = await UserModel.findByPhone(value.phone);
    if (existing) return next(new AppError('Nomor HP sudah digunakan', 'PHONE_TAKEN', 409));

    const passwordHash = await hashPassword(value.password);
    const client = await db.getClient();
    try {
      const user = await UserModel.create(client, {
        tenantId: req.tenant.id, name: value.name, phone: value.phone,
        passwordHash, role: value.role,
      });
      res.status(201).json({ success: true, data: user });
    } finally { client.release(); }
  } catch (err) { next(err); }
}

async function updateStaff(req, res, next) {
  try {
    const { is_active } = req.body;
    if (is_active === undefined) return res.status(422).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'is_active required' } });

    // Pastikan staff milik tenant ini
    const { rows } = await db.query(
      'UPDATE users SET is_active = $3 WHERE tenant_id = $1 AND id = $2 AND role != \'owner\' RETURNING id, name, phone, role, is_active',
      [req.tenant.id, req.params.id, is_active]
    );
    if (!rows.length) return next(new AppError('Karyawan tidak ditemukan', 'NOT_FOUND', 404));
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
}

async function getNotificationsLog(req, res, next) {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
    const { rows } = await db.query(
      `SELECT nl.id, nl.channel, nl.recipient, nl.message, nl.status, nl.sent_at,
              o.order_number
       FROM notifications_log nl
       LEFT JOIN orders o ON o.id = nl.order_id
       WHERE nl.tenant_id = $1
       ORDER BY nl.sent_at DESC
       LIMIT $2`,
      [req.tenant.id, limit]
    );
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

module.exports = { getMe, update, getStats, listStaff, createStaff, updateStaff, getNotificationsLog };
