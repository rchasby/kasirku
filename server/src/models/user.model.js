const db = require('../config/database');

async function findByPhone(phone) {
  const { rows } = await db.query(
    `SELECT u.*, t.status AS tenant_status, t.slug AS tenant_slug, t.module_type
     FROM users u
     LEFT JOIN tenants t ON t.id = u.tenant_id
     WHERE u.phone = $1`,
    [phone]
  );
  return rows[0] ?? null;
}

async function findById(id) {
  const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] ?? null;
}

async function findByTenantAndRole(tenantId, role) {
  const { rows } = await db.query(
    'SELECT * FROM users WHERE tenant_id = $1 AND role = $2 AND is_active = true',
    [tenantId, role]
  );
  return rows;
}

async function updateLastLogin(id) {
  await db.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [id]);
}

async function create(client, { tenantId, name, phone, passwordHash, role }) {
  const { rows } = await client.query(
    `INSERT INTO users (tenant_id, name, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, tenant_id, name, phone, role, is_active, created_at`,
    [tenantId, name, phone, passwordHash, role]
  );
  return rows[0];
}

module.exports = { findByPhone, findById, findByTenantAndRole, updateLastLogin, create };
