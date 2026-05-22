const db = require('../config/database');

async function findBySlug(slug) {
  const { rows } = await db.query('SELECT * FROM tenants WHERE slug = $1', [slug]);
  return rows[0] ?? null;
}

async function findById(id) {
  const { rows } = await db.query('SELECT * FROM tenants WHERE id = $1', [id]);
  return rows[0] ?? null;
}

async function create(client, { name, slug, moduleType }) {
  const { rows } = await client.query(
    `INSERT INTO tenants (name, slug, module_type, trial_ends_at)
     VALUES ($1, $2, $3, NOW() + INTERVAL '14 days')
     RETURNING *`,
    [name, slug, moduleType]
  );
  return rows[0];
}

async function update(tenantId, fields) {
  const allowed = ['name', 'phone', 'address', 'city', 'province', 'google_maps_url', 'logo_url'];
  const updates = Object.entries(fields).filter(([k]) => allowed.includes(k));
  if (!updates.length) return findById(tenantId);

  const setClauses = updates.map(([k], i) => `${k} = $${i + 2}`).join(', ');
  const values     = [tenantId, ...updates.map(([, v]) => v)];

  const { rows } = await db.query(
    `UPDATE tenants SET ${setClauses}, updated_at = NOW() WHERE id = $1 RETURNING *`,
    values
  );
  return rows[0];
}

async function getStats(tenantId) {
  const { rows: [s] } = await db.query(
    `SELECT
       COUNT(*) FILTER (WHERE created_at::date = CURRENT_DATE)                                       AS orders_today,
       COALESCE(SUM(total_amount) FILTER (WHERE created_at::date = CURRENT_DATE), 0)                AS revenue_today,
       COUNT(*) FILTER (WHERE DATE_TRUNC('month', created_at) = DATE_TRUNC('month', NOW()))          AS orders_month,
       COALESCE(SUM(total_amount) FILTER (WHERE DATE_TRUNC('month', created_at) = DATE_TRUNC('month', NOW())), 0) AS revenue_month,
       COUNT(*) FILTER (WHERE status NOT IN ('picked_up','paid','cancelled'))                        AS active_orders,
       COUNT(*) FILTER (WHERE status IN ('ready','done'))                                            AS ready_orders
     FROM orders WHERE tenant_id = $1`,
    [tenantId]
  );

  const [dailyRes, lowStockRes] = await Promise.all([
    db.query(
      `SELECT created_at::date AS date, COUNT(*) AS orders, COALESCE(SUM(total_amount), 0) AS revenue
       FROM orders
       WHERE tenant_id = $1 AND created_at >= NOW() - INTERVAL '7 days'
       GROUP BY created_at::date ORDER BY date`,
      [tenantId]
    ),
    db.query(
      `SELECT COUNT(*) AS cnt
       FROM products
       WHERE tenant_id = $1 AND is_active = true AND stock_qty <= min_stock`,
      [tenantId]
    ),
  ]);

  return {
    orders_today:    parseInt(s.orders_today, 10),
    revenue_today:   parseInt(s.revenue_today, 10),
    orders_month:    parseInt(s.orders_month, 10),
    revenue_month:   parseInt(s.revenue_month, 10),
    active_orders:   parseInt(s.active_orders, 10),
    ready_orders:    parseInt(s.ready_orders, 10),
    low_stock_count: parseInt(lowStockRes.rows[0].cnt, 10),
    daily: dailyRes.rows.map(d => ({
      date:    d.date,
      orders:  parseInt(d.orders, 10),
      revenue: parseInt(d.revenue, 10),
    })),
  };
}

module.exports = { findBySlug, findById, create, update, getStats };
