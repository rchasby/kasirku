const db = require('../config/database');

async function list(tenantId) {
  const { rows } = await db.query(
    'SELECT * FROM product_categories WHERE tenant_id = $1 ORDER BY sort_order ASC, name ASC',
    [tenantId]
  );
  return rows;
}

async function create(tenantId, { name, sort_order }) {
  const { rows } = await db.query(
    'INSERT INTO product_categories (tenant_id, name, sort_order) VALUES ($1,$2,$3) RETURNING *',
    [tenantId, name, sort_order ?? 0]
  );
  return rows[0];
}

async function update(tenantId, id, { name, sort_order }) {
  const { rows } = await db.query(
    'UPDATE product_categories SET name=$1, sort_order=$2 WHERE id=$3 AND tenant_id=$4 RETURNING *',
    [name, sort_order ?? 0, id, tenantId]
  );
  return rows[0] ?? null;
}

async function remove(tenantId, id) {
  await db.query('DELETE FROM product_categories WHERE id=$1 AND tenant_id=$2', [id, tenantId]);
}

module.exports = { list, create, update, remove };
