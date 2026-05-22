const db = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

// Look up reseller record by user_id (from JWT)
async function getResellerByUserId(userId) {
  const { rows } = await db.query('SELECT * FROM resellers WHERE user_id = $1', [userId]);
  return rows[0] ?? null;
}

// ── Reseller profile ──────────────────────────────────────────────────────────

async function getMe(req, res, next) {
  try {
    const reseller = await getResellerByUserId(req.user.id);
    if (!reseller) return next(new AppError('Reseller tidak ditemukan', 'NOT_FOUND', 404));

    const { rows: [stats] } = await db.query(`
      SELECT
        COUNT(DISTINCT t.id)::int AS client_count,
        COALESCE(SUM(c.amount) FILTER (WHERE c.status = 'pending'), 0) AS pending_commission,
        COALESCE(SUM(c.amount) FILTER (WHERE c.status = 'paid'), 0)    AS paid_commission
      FROM tenants t
      LEFT JOIN commissions c ON c.reseller_id = $1
      WHERE t.reseller_id = $1
    `, [reseller.id]);

    res.json({ success: true, data: { ...reseller, stats } });
  } catch (err) { next(err); }
}

// ── Clients (tenants referred by this reseller) ───────────────────────────────

async function getClients(req, res, next) {
  try {
    const reseller = await getResellerByUserId(req.user.id);
    if (!reseller) return next(new AppError('Reseller tidak ditemukan', 'NOT_FOUND', 404));

    const { rows } = await db.query(`
      SELECT
        t.id, t.name, t.slug, t.module_type, t.tier, t.status,
        t.trial_ends_at, t.created_at, t.city,
        u.name AS owner_name, u.phone AS owner_phone,
        (SELECT COUNT(*) FROM orders WHERE tenant_id = t.id)::int AS total_orders
      FROM tenants t
      LEFT JOIN users u ON u.tenant_id = t.id AND u.role = 'owner'
      WHERE t.reseller_id = $1
      ORDER BY t.created_at DESC
    `, [reseller.id]);

    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

// ── Commissions ───────────────────────────────────────────────────────────────

async function getCommissions(req, res, next) {
  try {
    const reseller = await getResellerByUserId(req.user.id);
    if (!reseller) return next(new AppError('Reseller tidak ditemukan', 'NOT_FOUND', 404));

    const { rows } = await db.query(`
      SELECT
        c.id, c.amount, c.status, c.paid_at, c.created_at,
        t.name AS tenant_name,
        i.invoice_number, i.period_start, i.period_end
      FROM commissions c
      JOIN tenants t ON t.id = c.tenant_id
      JOIN invoices i ON i.id = c.invoice_id
      WHERE c.reseller_id = $1
      ORDER BY c.created_at DESC
    `, [reseller.id]);

    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

module.exports = { getMe, getClients, getCommissions };
