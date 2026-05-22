const db = require('../config/database');

async function list(tenantId, { categoryId, search, activeOnly = false } = {}) {
  const conditions = ['p.tenant_id = $1'];
  const params = [tenantId];
  let i = 2;

  if (activeOnly) { conditions.push(`p.is_active = true`); }
  if (categoryId) { conditions.push(`p.category_id = $${i++}`); params.push(categoryId); }
  if (search)     { conditions.push(`p.name ILIKE $${i++}`); params.push(`%${search}%`); }

  const { rows } = await db.query(
    `SELECT p.*, pc.name AS category_name
     FROM products p
     LEFT JOIN product_categories pc ON pc.id = p.category_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY pc.sort_order ASC NULLS LAST, p.name ASC`,
    params
  );
  return rows;
}

async function findById(tenantId, id) {
  const { rows } = await db.query(
    `SELECT p.*, pc.name AS category_name
     FROM products p
     LEFT JOIN product_categories pc ON pc.id = p.category_id
     WHERE p.id = $1 AND p.tenant_id = $2`,
    [id, tenantId]
  );
  return rows[0] ?? null;
}

async function findByBarcode(tenantId, barcode) {
  const { rows } = await db.query(
    'SELECT * FROM products WHERE barcode = $1 AND tenant_id = $2 AND is_active = true',
    [barcode, tenantId]
  );
  return rows[0] ?? null;
}

async function create(tenantId, fields) {
  const { name, sku, barcode, price, unit, stock_qty, min_stock, category_id, image_url } = fields;
  const { rows } = await db.query(
    `INSERT INTO products
       (tenant_id, category_id, name, sku, barcode, price, unit, stock_qty, min_stock, image_url)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     RETURNING *`,
    [tenantId, category_id ?? null, name, sku ?? null, barcode ?? null,
     price, unit ?? 'pcs', stock_qty ?? 0, min_stock ?? 0, image_url ?? null]
  );
  return rows[0];
}

async function update(tenantId, id, fields) {
  const allowed = ['name','sku','barcode','price','unit','min_stock','category_id','image_url','is_active'];
  const entries = Object.entries(fields).filter(([k]) => allowed.includes(k));
  if (!entries.length) return findById(tenantId, id);

  const setClauses = entries.map(([k], i) => `${k} = $${i + 3}`).join(', ');
  const vals = [tenantId, id, ...entries.map(([, v]) => v)];

  const { rows } = await db.query(
    `UPDATE products SET ${setClauses}, updated_at = NOW()
     WHERE tenant_id = $1 AND id = $2 RETURNING *`,
    vals
  );
  return rows[0] ?? null;
}

async function remove(tenantId, id) {
  await db.query('DELETE FROM products WHERE id = $1 AND tenant_id = $2', [id, tenantId]);
}

// Deduct stock atomically, returns updated product
async function deductStock(client, tenantId, productId, qty) {
  const { rows } = await client.query(
    `UPDATE products SET stock_qty = stock_qty - $1, updated_at = NOW()
     WHERE id = $2 AND tenant_id = $3
     RETURNING *`,
    [qty, productId, tenantId]
  );
  return rows[0] ?? null;
}

async function addStock(client, tenantId, productId, qty) {
  const { rows } = await client.query(
    `UPDATE products SET stock_qty = stock_qty + $1, updated_at = NOW()
     WHERE id = $2 AND tenant_id = $3
     RETURNING *`,
    [qty, productId, tenantId]
  );
  return rows[0] ?? null;
}

async function getLowStock(tenantId) {
  const { rows } = await db.query(
    `SELECT * FROM products
     WHERE tenant_id = $1 AND is_active = true AND stock_qty <= min_stock AND min_stock > 0
     ORDER BY stock_qty ASC`,
    [tenantId]
  );
  return rows;
}

module.exports = { list, findById, findByBarcode, create, update, remove, deductStock, addStock, getLowStock };
