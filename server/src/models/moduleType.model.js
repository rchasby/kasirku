const db = require('../config/database');

async function list({ activeOnly = false } = {}) {
  const where = activeOnly ? 'WHERE is_active = true' : '';
  const { rows } = await db.query(
    `SELECT id, slug, label, icon, description, order_statuses, pricing_types,
            default_services, is_active, sort_order, created_at, updated_at
     FROM module_types ${where}
     ORDER BY sort_order ASC, label ASC`
  );
  return rows;
}

async function findBySlug(slug) {
  const { rows } = await db.query('SELECT * FROM module_types WHERE slug = $1', [slug]);
  return rows[0] ?? null;
}

async function findById(id) {
  const { rows } = await db.query('SELECT * FROM module_types WHERE id = $1', [id]);
  return rows[0] ?? null;
}

async function create({ slug, label, icon, description, order_statuses, pricing_types, default_services, sort_order }) {
  const { rows } = await db.query(
    `INSERT INTO module_types (slug, label, icon, description, order_statuses, pricing_types, default_services, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [slug, label, icon ?? '🏪', description ?? null,
     JSON.stringify(order_statuses), JSON.stringify(pricing_types),
     JSON.stringify(default_services ?? []), sort_order ?? 0]
  );
  return rows[0];
}

async function update(id, fields) {
  const allowed = ['label', 'icon', 'description', 'order_statuses', 'pricing_types', 'default_services', 'is_active', 'sort_order'];
  const entries = Object.entries(fields)
    .filter(([k]) => allowed.includes(k))
    .map(([k, v]) => [k, typeof v === 'object' && v !== null ? JSON.stringify(v) : v]);

  if (!entries.length) return findById(id);

  const setClauses = entries.map(([k], i) => `${k} = $${i + 2}`).join(', ');
  const values     = [id, ...entries.map(([, v]) => v)];

  const { rows } = await db.query(
    `UPDATE module_types SET ${setClauses}, updated_at = NOW() WHERE id = $1 RETURNING *`,
    values
  );
  return rows[0] ?? null;
}

async function remove(id) {
  // Check if any tenant uses this module type
  const { rows: [mt] } = await db.query('SELECT slug FROM module_types WHERE id = $1', [id]);
  if (!mt) return { deleted: false, reason: 'not_found' };

  const { rows: [{ count }] } = await db.query(
    'SELECT COUNT(*) FROM tenants WHERE module_type = $1',
    [mt.slug]
  );
  if (parseInt(count, 10) > 0) return { deleted: false, reason: 'in_use', count: parseInt(count, 10) };

  await db.query('DELETE FROM module_types WHERE id = $1', [id]);
  return { deleted: true };
}

module.exports = { list, findBySlug, findById, create, update, remove };
