const db = require('../config/database');

async function list(tenantId, { activeOnly = true } = {}) {
  const where = activeOnly ? 'AND is_active = true' : '';
  const { rows } = await db.query(
    `SELECT * FROM services WHERE tenant_id = $1 ${where} ORDER BY sort_order, created_at`,
    [tenantId]
  );
  return rows;
}

async function findById(tenantId, id) {
  const { rows } = await db.query(
    'SELECT * FROM services WHERE tenant_id = $1 AND id = $2',
    [tenantId, id]
  );
  return rows[0] ?? null;
}

async function findManyByIds(tenantId, ids) {
  const { rows } = await db.query(
    'SELECT * FROM services WHERE tenant_id = $1 AND id = ANY($2) AND is_active = true',
    [tenantId, ids]
  );
  return rows;
}

async function create(tenantId, fields) {
  const { name, description, pricing_type, base_price, unit_label, duration_minutes, sort_order } = fields;
  const { rows } = await db.query(
    `INSERT INTO services (tenant_id, name, description, pricing_type, base_price, unit_label, duration_minutes, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [tenantId, name, description ?? null, pricing_type, base_price, unit_label ?? null, duration_minutes ?? null, sort_order ?? 0]
  );
  return rows[0];
}

async function update(tenantId, id, fields) {
  const allowed = ['name', 'description', 'pricing_type', 'base_price', 'unit_label', 'duration_minutes', 'sort_order', 'is_active'];
  const updates = Object.entries(fields).filter(([k]) => allowed.includes(k));
  if (!updates.length) return findById(tenantId, id);

  const setClauses = updates.map(([k], i) => `${k} = $${i + 3}`).join(', ');
  const values     = [tenantId, id, ...updates.map(([, v]) => v)];
  const { rows } = await db.query(
    `UPDATE services SET ${setClauses} WHERE tenant_id = $1 AND id = $2 RETURNING *`,
    values
  );
  return rows[0] ?? null;
}

async function softDelete(tenantId, id) {
  const { rows } = await db.query(
    'UPDATE services SET is_active = false WHERE tenant_id = $1 AND id = $2 RETURNING id',
    [tenantId, id]
  );
  return rows[0] ?? null;
}

async function reorder(tenantId, items) {
  const promises = items.map(({ id, sort_order }) =>
    db.query('UPDATE services SET sort_order = $3 WHERE tenant_id = $1 AND id = $2', [tenantId, id, sort_order])
  );
  await Promise.all(promises);
}

module.exports = { list, findById, findManyByIds, create, update, softDelete, reorder };
