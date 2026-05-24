const jwt    = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const db              = require('../config/database');
const { client: redis } = require('../config/redis');
const UserModel       = require('../models/user.model');
const TenantModel     = require('../models/tenant.model');
const { hashPassword, verifyPassword } = require('../utils/hashPassword');
const { generateSlug }   = require('../utils/generateSlug');
const { AppError }       = require('../middleware/errorHandler');
const MODULE_REGISTRY    = require('../modules/index');
const ModuleTypeModel    = require('../models/moduleType.model');
const { sendWhatsApp }   = require('../utils/fonnte');

const ACCESS_SECRET  = process.env.JWT_ACCESS_SECRET;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
const ACCESS_EXP     = process.env.JWT_ACCESS_EXPIRES  ?? '15m';
const REFRESH_EXP    = process.env.JWT_REFRESH_EXPIRES ?? '30d';

function parseTtlSeconds(str) {
  const unit = str.slice(-1);
  const val  = parseInt(str, 10);
  return val * ({ s: 1, m: 60, h: 3600, d: 86400 }[unit] ?? 1);
}

function issueAccessToken(user) {
  return jwt.sign(
    { sub: user.id, tenantId: user.tenant_id, role: user.role, name: user.name },
    ACCESS_SECRET,
    { expiresIn: ACCESS_EXP }
  );
}

async function issueRefreshToken(userId) {
  const jti   = uuidv4();
  const token = jwt.sign({ sub: userId, jti }, REFRESH_SECRET, { expiresIn: REFRESH_EXP });
  await redis.set(`rt:${jti}`, userId, { EX: parseTtlSeconds(REFRESH_EXP) });
  return token;
}

function sanitize(user) {
  const { password_hash, ...safe } = user;
  return safe;
}

// ─── register ────────────────────────────────────────────────────────────────

async function register({ name, slug: rawSlug, module_type, phone, password }) {
  const slug = rawSlug ? generateSlug(rawSlug) : generateSlug(name);

  const [existingSlug, existingPhone] = await Promise.all([
    TenantModel.findBySlug(slug),
    UserModel.findByPhone(phone),
  ]);
  if (existingSlug)  throw new AppError('Nama usaha/slug sudah digunakan', 'SLUG_TAKEN', 409);
  if (existingPhone) throw new AppError('Nomor HP sudah terdaftar', 'PHONE_TAKEN', 409);

  // Validate module_type exists and is active in DB
  const dbModuleType = await ModuleTypeModel.findBySlug(module_type);
  if (!dbModuleType || !dbModuleType.is_active) {
    throw new AppError('Jenis usaha tidak valid atau tidak tersedia', 'VALIDATION_ERROR', 422);
  }

  const passwordHash = await hashPassword(password);
  const module       = MODULE_REGISTRY[module_type];

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const tenant = await TenantModel.create(client, { name, slug, moduleType: module_type });
    const user   = await UserModel.create(client, {
      tenantId: tenant.id, name, phone, passwordHash, role: 'owner',
    });

    // Load default services from DB (falls back to hardcoded MODULE_REGISTRY)
    const defaultServices = dbModuleType?.default_services?.length
      ? dbModuleType.default_services
      : module?.defaultServiceDetails ?? [];

    if (defaultServices.length) {
      const inserts = defaultServices.map((svc, idx) =>
        client.query(
          `INSERT INTO services (tenant_id, name, pricing_type, base_price, unit_label, duration_minutes, sort_order)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [tenant.id, svc.name, svc.pricing_type, svc.base_price, svc.unit_label ?? null, svc.duration_minutes ?? null, idx + 1]
        )
      );
      await Promise.all(inserts);
    }

    await client.query('COMMIT');

    const accessToken  = issueAccessToken(user);
    const refreshToken = await issueRefreshToken(user.id);

    // Enrich tenant with module config
    const { rows: [enrichedTenant] } = await db.query(
      `SELECT t.id, t.name, t.slug, t.module_type, t.tier, t.status,
              mt.order_statuses, mt.pricing_types, mt.label AS module_label
       FROM tenants t
       LEFT JOIN module_types mt ON mt.slug = t.module_type
       WHERE t.id = $1`,
      [tenant.id]
    );

    const adminPhone = process.env.ADMIN_PHONE;
    if (adminPhone) {
      const msg = `🎉 *Tenant Baru KasirKu!*\n\n` +
        `Nama: ${name}\n` +
        `Tipe: ${dbModuleType.label ?? module_type}\n` +
        `Owner: ${phone}\n` +
        `Waktu: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`;
      sendWhatsApp(adminPhone, msg).catch(() => {});
    }

    return { user: sanitize(user), tenant: enrichedTenant ?? tenant, accessToken, refreshToken };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// ─── login ───────────────────────────────────────────────────────────────────

async function login({ phone, password }) {
  const user = await UserModel.findByPhone(phone);
  if (!user) throw new AppError('Nomor HP atau password salah', 'AUTH_INVALID_CREDENTIALS', 401);

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid)       throw new AppError('Nomor HP atau password salah', 'AUTH_INVALID_CREDENTIALS', 401);
  if (!user.is_active) throw new AppError('Akun tidak aktif', 'AUTH_UNAUTHORIZED', 403);

  if (user.tenant_id) {
    if (user.tenant_status === 'suspended') throw new AppError('Akun usaha disuspend', 'TENANT_SUSPENDED', 403);
    if (user.tenant_status === 'expired')   throw new AppError('Masa aktif habis', 'TENANT_TRIAL_EXPIRED', 403);
  }

  await UserModel.updateLastLogin(user.id);

  const accessToken  = issueAccessToken(user);
  const refreshToken = await issueRefreshToken(user.id);

  // Load tenant (with module config) for owner/kasir roles
  let tenant = null;
  if (user.tenant_id) {
    const { rows } = await db.query(
      `SELECT t.id, t.name, t.slug, t.module_type, t.tier, t.status,
              mt.order_statuses, mt.pricing_types, mt.label AS module_label
       FROM tenants t
       LEFT JOIN module_types mt ON mt.slug = t.module_type
       WHERE t.id = $1`,
      [user.tenant_id]
    );
    tenant = rows[0] ?? null;
  }

  return { user: sanitize(user), tenant, accessToken, refreshToken };
}

// ─── refresh ─────────────────────────────────────────────────────────────────

async function refresh(refreshTokenStr) {
  let payload;
  try {
    payload = jwt.verify(refreshTokenStr, REFRESH_SECRET);
  } catch {
    throw new AppError('Refresh token tidak valid atau sudah expired', 'AUTH_TOKEN_EXPIRED', 401);
  }

  const stored = await redis.get(`rt:${payload.jti}`);
  if (!stored) throw new AppError('Refresh token sudah dicabut', 'AUTH_TOKEN_EXPIRED', 401);

  const user = await UserModel.findById(payload.sub);
  if (!user || !user.is_active) throw new AppError('Akun tidak ditemukan', 'AUTH_UNAUTHORIZED', 401);

  return { accessToken: issueAccessToken(user) };
}

// ─── logout ──────────────────────────────────────────────────────────────────

async function logout(refreshTokenStr) {
  try {
    const payload = jwt.verify(refreshTokenStr, REFRESH_SECRET);
    await redis.del(`rt:${payload.jti}`);
  } catch {
    // Token sudah tidak valid — anggap berhasil
  }
}

module.exports = { register, login, refresh, logout };
