const db = require('../config/database');

async function list(tenantId, { active } = {}) {
  const conditions = ['r.tenant_id = $1'];
  const params = [tenantId];
  if (active !== undefined) { conditions.push(`r.is_active = $2`); params.push(active); }

  const { rows } = await db.query(
    `SELECT r.*, ro.number AS room_number, ro.type AS room_type
     FROM residents r
     LEFT JOIN rooms ro ON ro.id = r.room_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY r.name ASC`,
    params
  );
  return rows;
}

async function findById(tenantId, id) {
  const { rows } = await db.query(
    `SELECT r.*, ro.number AS room_number, ro.type AS room_type
     FROM residents r
     LEFT JOIN rooms ro ON ro.id = r.room_id
     WHERE r.id = $1 AND r.tenant_id = $2`,
    [id, tenantId]
  );
  return rows[0] ?? null;
}

async function create(tenantId, fields) {
  const { room_id, name, phone, id_card, check_in, check_out,
          monthly_price, due_day, deposit, notes } = fields;
  const { rows } = await db.query(
    `INSERT INTO residents
       (tenant_id, room_id, name, phone, id_card, check_in, check_out,
        monthly_price, due_day, deposit, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [tenantId, room_id ?? null, name, phone ?? null, id_card ?? null,
     check_in, check_out ?? null, monthly_price, due_day ?? 1,
     deposit ?? 0, notes ?? null]
  );
  return rows[0];
}

async function update(tenantId, id, fields) {
  const allowed = ['room_id','name','phone','id_card','check_in','check_out',
                   'monthly_price','due_day','deposit','notes','is_active'];
  const entries = Object.entries(fields).filter(([k]) => allowed.includes(k));
  if (!entries.length) return findById(tenantId, id);

  const setClauses = entries.map(([k], i) => `${k} = $${i + 3}`).join(', ');
  const vals = [tenantId, id, ...entries.map(([, v]) => v)];
  const { rows } = await db.query(
    `UPDATE residents SET ${setClauses}, updated_at = NOW()
     WHERE tenant_id = $1 AND id = $2 RETURNING *`,
    vals
  );
  return rows[0] ?? null;
}

async function remove(tenantId, id) {
  await db.query('DELETE FROM residents WHERE id = $1 AND tenant_id = $2', [id, tenantId]);
}

module.exports = { list, findById, create, update, remove };
