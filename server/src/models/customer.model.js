const db = require('../config/database');

async function findByPhone(tenantId, phone) {
  const { rows } = await db.query(
    'SELECT * FROM customers WHERE tenant_id = $1 AND phone = $2',
    [tenantId, phone]
  );
  return rows[0] ?? null;
}

async function findById(tenantId, id) {
  const { rows } = await db.query(
    'SELECT * FROM customers WHERE tenant_id = $1 AND id = $2',
    [tenantId, id]
  );
  return rows[0] ?? null;
}

async function findOrCreate(client, tenantId, { name, phone, address }) {
  const { rows: existing } = await client.query(
    'SELECT * FROM customers WHERE tenant_id = $1 AND phone = $2',
    [tenantId, phone]
  );
  if (existing.length) return existing[0];

  const { rows } = await client.query(
    `INSERT INTO customers (tenant_id, name, phone, address)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [tenantId, name, phone, address ?? null]
  );
  return rows[0];
}

async function incrementStats(client, customerId, amount) {
  await client.query(
    `UPDATE customers
     SET total_orders = total_orders + 1,
         total_spend  = total_spend + $2
     WHERE id = $1`,
    [customerId, amount]
  );
}

async function list(tenantId, { search, page = 1, limit = 20 } = {}) {
  const conditions = ['tenant_id = $1'];
  const params     = [tenantId];
  let   p          = 2;

  if (search) {
    conditions.push(`(name ILIKE $${p} OR phone ILIKE $${p})`);
    params.push(`%${search}%`);
    p++;
  }

  const where  = conditions.join(' AND ');
  const offset = (page - 1) * limit;

  const [data, count] = await Promise.all([
    db.query(
      `SELECT * FROM customers WHERE ${where}
       ORDER BY total_orders DESC, created_at DESC
       LIMIT $${p} OFFSET $${p + 1}`,
      [...params, limit, offset]
    ),
    db.query(`SELECT COUNT(*) FROM customers WHERE ${where}`, params),
  ]);

  return { data: data.rows, total: parseInt(count.rows[0].count, 10), page, limit };
}

async function update(tenantId, id, fields) {
  const allowed = ['name', 'phone', 'address'];
  const updates = Object.entries(fields).filter(([k, v]) => allowed.includes(k) && v !== undefined);
  if (!updates.length) return findById(tenantId, id);

  const set    = updates.map(([k], i) => `${k} = $${i + 3}`).join(', ');
  const values = [tenantId, id, ...updates.map(([, v]) => v)];

  const { rows } = await db.query(
    `UPDATE customers SET ${set} WHERE tenant_id = $1 AND id = $2 RETURNING *`,
    values
  );
  return rows[0] ?? null;
}

async function getOrders(tenantId, customerId, limit = 20) {
  const { rows } = await db.query(
    `SELECT id, order_number, status, total_amount, payment_status, created_at
     FROM orders WHERE tenant_id = $1 AND customer_id = $2
     ORDER BY created_at DESC LIMIT $3`,
    [tenantId, customerId, limit]
  );
  return rows;
}

module.exports = { findByPhone, findById, findOrCreate, incrementStats, list, update, getOrders };
