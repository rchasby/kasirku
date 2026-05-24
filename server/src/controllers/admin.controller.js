const Joi             = require('joi');
const db              = require('../config/database');
const TenantModel     = require('../models/tenant.model');
const UserModel       = require('../models/user.model');
const ModuleTypeModel = require('../models/moduleType.model');
const { hashPassword } = require('../utils/hashPassword');
const { generateSlug } = require('../utils/generateSlug');
const { AppError }    = require('../middleware/errorHandler');

// ── Global platform stats ─────────────────────────────────────────────────────

async function getStats(req, res, next) {
  try {
    const { rows: [s] } = await db.query(`
      SELECT
        COUNT(*)                                         AS total_tenants,
        COUNT(*) FILTER (WHERE status = 'active')        AS active_tenants,
        COUNT(*) FILTER (WHERE status = 'trial')         AS trial_tenants,
        COUNT(*) FILTER (WHERE status = 'suspended')     AS suspended_tenants,
        COUNT(*) FILTER (WHERE status = 'expired')       AS expired_tenants,
        COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days') AS new_this_month,
        COUNT(*) FILTER (WHERE created_at >= DATE_TRUNC('day', NOW())) AS new_today
      FROM tenants
    `);

    const { rows: [rev] } = await db.query(`
      SELECT
        COALESCE(SUM(amount) FILTER (WHERE status = 'paid' AND paid_at >= DATE_TRUNC('month', NOW())), 0) AS mrr,
        COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0) AS total_revenue,
        COUNT(*) FILTER (WHERE status = 'unpaid') AS unpaid_invoices
      FROM invoices
    `);

    const { rows: daily } = await db.query(`
      SELECT
        DATE_TRUNC('day', created_at) AS date,
        COUNT(*) AS count
      FROM tenants
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY DATE_TRUNC('day', created_at)
      ORDER BY date
    `);

    res.json({
      success: true,
      data: {
        tenants: {
          total:     parseInt(s.total_tenants, 10),
          active:    parseInt(s.active_tenants, 10),
          trial:     parseInt(s.trial_tenants, 10),
          suspended: parseInt(s.suspended_tenants, 10),
          expired:   parseInt(s.expired_tenants, 10),
          new_this_month: parseInt(s.new_this_month, 10),
          new_today:      parseInt(s.new_today, 10),
        },
        revenue: {
          mrr:             parseInt(rev.mrr, 10),
          total:           parseInt(rev.total_revenue, 10),
          unpaid_invoices: parseInt(rev.unpaid_invoices, 10),
        },
        signups_daily: daily.map(d => ({ date: d.date, count: parseInt(d.count, 10) })),
      },
    });
  } catch (err) { next(err); }
}

// ── Tenant list ───────────────────────────────────────────────────────────────

async function listTenants(req, res, next) {
  try {
    const { search = '', status = '', page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const conditions = ['1=1'];
    const values     = [];

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`(t.name ILIKE $${values.length} OR t.slug ILIKE $${values.length})`);
    }
    if (status) {
      values.push(status);
      conditions.push(`t.status = $${values.length}`);
    }

    const where = conditions.join(' AND ');

    const { rows } = await db.query(`
      SELECT
        t.id, t.name, t.slug, t.module_type, t.tier, t.status,
        t.trial_ends_at, t.created_at, t.phone, t.city,
        u.name AS owner_name, u.phone AS owner_phone,
        (SELECT COUNT(*) FROM orders WHERE tenant_id = t.id)::int AS total_orders,
        (SELECT COUNT(*) FROM users WHERE tenant_id = t.id)::int AS user_count,
        r.name AS reseller_name
      FROM tenants t
      LEFT JOIN users u ON u.tenant_id = t.id AND u.role = 'owner'
      LEFT JOIN resellers r ON r.id = t.reseller_id
      WHERE ${where}
      ORDER BY t.created_at DESC
      LIMIT $${values.length + 1} OFFSET $${values.length + 2}
    `, [...values, parseInt(limit, 10), offset]);

    const { rows: [{ total }] } = await db.query(
      `SELECT COUNT(*) AS total FROM tenants t WHERE ${where}`,
      values
    );

    res.json({
      success: true,
      data: rows,
      meta: { total: parseInt(total, 10), page: parseInt(page, 10), limit: parseInt(limit, 10) },
    });
  } catch (err) { next(err); }
}

// ── Single tenant ─────────────────────────────────────────────────────────────

async function getTenant(req, res, next) {
  try {
    const { rows } = await db.query(`
      SELECT
        t.*,
        u.name AS owner_name, u.phone AS owner_phone,
        r.name AS reseller_name,
        (SELECT COUNT(*) FROM orders WHERE tenant_id = t.id)::int AS total_orders,
        (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE tenant_id = t.id) AS total_revenue,
        (SELECT COUNT(*) FROM users WHERE tenant_id = t.id)::int AS user_count
      FROM tenants t
      LEFT JOIN users u ON u.tenant_id = t.id AND u.role = 'owner'
      LEFT JOIN resellers r ON r.id = t.reseller_id
      WHERE t.id = $1
    `, [req.params.id]);

    if (!rows.length) return next(new AppError('Tenant tidak ditemukan', 'NOT_FOUND', 404));
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
}

// ── Create tenant (superadmin) ────────────────────────────────────────────────

const createSchema = Joi.object({
  name:        Joi.string().min(3).max(150).required(),
  slug:        Joi.string().pattern(/^[a-z0-9-]+$/).min(3).max(100).optional(),
  module_type: Joi.string().required(),
  tier:        Joi.string().valid('basic', 'pro', 'business').default('basic'),
  owner_name:  Joi.string().min(2).max(150).required(),
  owner_phone: Joi.string().pattern(/^08\d{8,12}$/).required(),
  password:    Joi.string().min(8).required(),
  reseller_id: Joi.string().uuid().optional(),
  trial_days:  Joi.number().integer().min(0).max(90).default(14),
});

async function createTenant(req, res, next) {
  try {
    const { error, value } = createSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(422).json({ success: false, error: { code: 'VALIDATION_ERROR', message: error.details.map(d => d.message).join(', ') } });

    const slug = value.slug ? value.slug : generateSlug(value.name);

    const [existingSlug, existingPhone, moduleType] = await Promise.all([
      TenantModel.findBySlug(slug),
      UserModel.findByPhone(value.owner_phone),
      ModuleTypeModel.findBySlug(value.module_type),
    ]);
    if (existingSlug)  return next(new AppError('Slug sudah digunakan', 'SLUG_TAKEN', 409));
    if (existingPhone) return next(new AppError('Nomor HP sudah terdaftar', 'PHONE_TAKEN', 409));
    if (!moduleType || !moduleType.is_active) return next(new AppError('Jenis usaha tidak valid', 'VALIDATION_ERROR', 422));

    const passwordHash = await hashPassword(value.password);
    const client = await db.getClient();

    try {
      await client.query('BEGIN');

      const { rows: [tenant] } = await client.query(
        `INSERT INTO tenants (name, slug, module_type, tier, reseller_id, trial_ends_at)
         VALUES ($1, $2, $3, $4, $5, NOW() + ($6 || ' days')::INTERVAL)
         RETURNING *`,
        [value.name, slug, value.module_type, value.tier, value.reseller_id ?? null, value.trial_days]
      );

      const user = await UserModel.create(client, {
        tenantId: tenant.id, name: value.owner_name,
        phone: value.owner_phone, passwordHash, role: 'owner',
      });

      await client.query('COMMIT');
      res.status(201).json({ success: true, data: { tenant, owner: user } });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally { client.release(); }
  } catch (err) { next(err); }
}

// ── Update tenant status / tier ───────────────────────────────────────────────

const updateSchema = Joi.object({
  status:        Joi.string().valid('trial', 'active', 'suspended', 'expired').optional(),
  tier:          Joi.string().valid('basic', 'pro', 'business').optional(),
  trial_ends_at: Joi.string().isoDate().optional(),
  reseller_id:   Joi.string().uuid().allow(null).optional(),
  module_type:   Joi.string().min(1).max(50).optional(),
}).min(1);

async function updateTenant(req, res, next) {
  try {
    const { error, value } = updateSchema.validate(req.body);
    if (error) return res.status(422).json({ success: false, error: { code: 'VALIDATION_ERROR', message: error.details.map(d => d.message).join(', ') } });

    if (value.module_type) {
      const { rows: mt } = await db.query(
        'SELECT slug FROM module_types WHERE slug = $1 AND is_active = true',
        [value.module_type]
      );
      if (!mt.length) return res.status(422).json({ success: false, error: { message: 'Jenis usaha tidak valid atau tidak aktif' } });
    }

    const allowed = ['status', 'tier', 'trial_ends_at', 'reseller_id', 'module_type'];
    const updates = Object.entries(value).filter(([k]) => allowed.includes(k));
    const setClauses = updates.map(([k], i) => `${k} = $${i + 2}`).join(', ');
    const vals = [req.params.id, ...updates.map(([, v]) => v)];

    const { rows } = await db.query(
      `UPDATE tenants SET ${setClauses}, updated_at = NOW() WHERE id = $1 RETURNING *`,
      vals
    );
    if (!rows.length) return next(new AppError('Tenant tidak ditemukan', 'NOT_FOUND', 404));
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
}

// ── Reseller management ───────────────────────────────────────────────────────

async function listResellers(req, res, next) {
  try {
    const { rows } = await db.query(`
      SELECT
        r.*,
        u.phone AS login_phone,
        (SELECT COUNT(*) FROM tenants WHERE reseller_id = r.id)::int AS client_count,
        (SELECT COALESCE(SUM(amount), 0) FROM commissions WHERE reseller_id = r.id AND status = 'pending') AS pending_commission
      FROM resellers r
      LEFT JOIN users u ON u.id = r.user_id
      ORDER BY r.created_at DESC
    `);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

const resellerSchema = Joi.object({
  name:            Joi.string().min(2).max(150).required(),
  phone:           Joi.string().pattern(/^08\d{8,12}$/).required(),
  password:        Joi.string().min(6).required(),
  level:           Joi.string().valid('pemula', 'silver', 'gold', 'master').default('pemula'),
  commission_rate: Joi.number().min(0).max(100).default(20),
  city:            Joi.string().max(100).optional().allow(''),
  bank_name:       Joi.string().max(50).optional().allow(''),
  bank_account:    Joi.string().max(50).optional().allow(''),
});

async function createReseller(req, res, next) {
  try {
    const { error, value } = resellerSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(422).json({ success: false, error: { code: 'VALIDATION_ERROR', message: error.details.map(d => d.message).join(', ') } });

    const existing = await UserModel.findByPhone(value.phone);
    if (existing) return next(new AppError('Nomor HP sudah terdaftar', 'PHONE_TAKEN', 409));

    const passwordHash = await hashPassword(value.password);
    const client = await db.getClient();

    try {
      await client.query('BEGIN');

      const { rows: [user] } = await client.query(
        `INSERT INTO users (name, phone, password_hash, role) VALUES ($1, $2, $3, 'reseller') RETURNING id, name, phone, role`,
        [value.name, value.phone, passwordHash]
      );

      const { rows: [reseller] } = await client.query(
        `INSERT INTO resellers (name, phone, level, commission_rate, city, bank_name, bank_account, user_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [value.name, value.phone, value.level, value.commission_rate,
         value.city || null, value.bank_name || null, value.bank_account || null, user.id]
      );

      await client.query('COMMIT');
      res.status(201).json({ success: true, data: { reseller, user } });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally { client.release(); }
  } catch (err) { next(err); }
}

module.exports = { getStats, listTenants, getTenant, createTenant, updateTenant, listResellers, createReseller };
