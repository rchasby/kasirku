const db = require('../config/database');

async function list(tenantId, { status } = {}) {
  const conditions = ['tenant_id = $1'];
  const params = [tenantId];
  if (status) { conditions.push(`status = $2`); params.push(status); }

  const { rows } = await db.query(
    `SELECT * FROM rooms WHERE ${conditions.join(' AND ')} ORDER BY number ASC`,
    params
  );
  return rows;
}

async function findById(tenantId, id) {
  const { rows } = await db.query(
    'SELECT * FROM rooms WHERE id = $1 AND tenant_id = $2',
    [id, tenantId]
  );
  return rows[0] ?? null;
}

async function create(tenantId, fields) {
  const { number, type, floor, price_monthly, facilities, status, notes } = fields;
  const { rows } = await db.query(
    `INSERT INTO rooms (tenant_id, number, type, floor, price_monthly, facilities, status, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [tenantId, number, type ?? 'Standar', floor ?? null, price_monthly ?? 0,
     facilities ?? null, status ?? 'available', notes ?? null]
  );
  return rows[0];
}

async function update(tenantId, id, fields) {
  const allowed = ['number','type','floor','price_monthly','facilities','status','notes'];
  const entries = Object.entries(fields).filter(([k]) => allowed.includes(k));
  if (!entries.length) return findById(tenantId, id);

  const setClauses = entries.map(([k], i) => `${k} = $${i + 3}`).join(', ');
  const vals = [tenantId, id, ...entries.map(([, v]) => v)];
  const { rows } = await db.query(
    `UPDATE rooms SET ${setClauses} WHERE tenant_id = $1 AND id = $2 RETURNING *`,
    vals
  );
  return rows[0] ?? null;
}

async function remove(tenantId, id) {
  await db.query('DELETE FROM rooms WHERE id = $1 AND tenant_id = $2', [id, tenantId]);
}

async function stats(tenantId) {
  const { rows } = await db.query(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'available')   AS available,
       COUNT(*) FILTER (WHERE status = 'occupied')    AS occupied,
       COUNT(*) FILTER (WHERE status = 'maintenance') AS maintenance,
       COUNT(*)                                        AS total
     FROM rooms WHERE tenant_id = $1`,
    [tenantId]
  );
  return rows[0];
}

module.exports = { list, findById, create, update, remove, stats };
