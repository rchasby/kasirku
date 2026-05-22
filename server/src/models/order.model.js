const db = require('../config/database');

async function findById(tenantId, id) {
  const { rows } = await db.query(
    `SELECT o.*,
            c.name AS customer_name, c.phone AS customer_phone,
            u.name AS kasir_name
     FROM orders o
     LEFT JOIN customers c ON c.id = o.customer_id
     LEFT JOIN users     u ON u.id = o.kasir_id
     WHERE o.tenant_id = $1 AND o.id = $2`,
    [tenantId, id]
  );
  return rows[0] ?? null;
}

async function findByToken(token) {
  const { rows } = await db.query(
    `SELECT o.*,
            c.name AS customer_name,
            t.name AS tenant_name, t.module_type
     FROM orders o
     LEFT JOIN customers c ON c.id = o.customer_id
     LEFT JOIN tenants   t ON t.id = o.tenant_id
     WHERE o.tracking_token = $1`,
    [token]
  );
  return rows[0] ?? null;
}

async function list(tenantId, { status, from, to, kasir_id, page = 1, limit = 20 } = {}) {
  const conditions = ['o.tenant_id = $1'];
  const params     = [tenantId];
  let   p          = 2;

  if (status) {
    const statuses = status.split(',').map(s => s.trim()).filter(Boolean);
    if (statuses.length === 1) {
      conditions.push(`o.status = $${p++}`);
      params.push(statuses[0]);
    } else {
      conditions.push(`o.status = ANY($${p++})`);
      params.push(statuses);
    }
  }
  if (kasir_id) { conditions.push(`o.kasir_id = $${p++}`);    params.push(kasir_id); }
  if (from)     { conditions.push(`o.created_at >= $${p++}`); params.push(from); }
  if (to)       { conditions.push(`o.created_at <= $${p++}`); params.push(to); }

  const offset = (page - 1) * limit;
  const where  = conditions.join(' AND ');

  const [dataResult, countResult] = await Promise.all([
    db.query(
      `SELECT o.id, o.order_number, o.tracking_token, o.status, o.total_amount,
              o.payment_status, o.created_at, o.scheduled_at,
              c.name AS customer_name, c.phone AS customer_phone,
              u.name AS kasir_name,
              (SELECT COUNT(*) FROM order_items WHERE order_id = o.id)::int AS items_count
       FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id
       LEFT JOIN users     u ON u.id = o.kasir_id
       WHERE ${where}
       ORDER BY o.created_at DESC
       LIMIT $${p} OFFSET $${p + 1}`,
      [...params, limit, offset]
    ),
    db.query(`SELECT COUNT(*) FROM orders o WHERE ${where}`, params),
  ]);

  return {
    data:  dataResult.rows,
    total: parseInt(countResult.rows[0].count, 10),
    page,
    limit,
  };
}

async function getNextOrderNumber(client, tenantId) {
  const { rows } = await client.query(
    `SELECT COALESCE(MAX(
       CASE WHEN order_number ~ '^[A-Z]+-[0-9]+$'
            THEN CAST(split_part(order_number, '-', 2) AS INTEGER)
            ELSE 0 END
     ), 0) + 1 AS next_num
     FROM orders
     WHERE tenant_id = $1`,
    [tenantId]
  );
  return rows[0].next_num;
}

async function getItems(orderId) {
  const { rows } = await db.query(
    'SELECT * FROM order_items WHERE order_id = $1 ORDER BY id',
    [orderId]
  );
  return rows;
}

async function getStatusLogs(orderId) {
  const { rows } = await db.query(
    `SELECT sl.*, u.name AS changed_by_name
     FROM order_status_logs sl
     LEFT JOIN users u ON u.id = sl.changed_by
     WHERE sl.order_id = $1
     ORDER BY sl.created_at ASC`,
    [orderId]
  );
  return rows;
}

async function updateStatus(client, tenantId, orderId, { fromStatus, toStatus, changedBy, note }) {
  const completedAt = ['picked_up', 'paid'].includes(toStatus) ? 'NOW()' : 'completed_at';
  await client.query(
    `UPDATE orders
     SET status = $3, updated_at = NOW(), completed_at = ${completedAt}
     WHERE tenant_id = $1 AND id = $2`,
    [tenantId, orderId, toStatus]
  );

  const { rows } = await client.query(
    `INSERT INTO order_status_logs (order_id, tenant_id, from_status, to_status, changed_by, note)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [orderId, tenantId, fromStatus, toStatus, changedBy, note ?? null]
  );
  return rows[0];
}

module.exports = { findById, findByToken, list, getNextOrderNumber, getItems, getStatusLogs, updateStatus };
