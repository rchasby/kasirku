const { query } = require('../config/database');
const { AppError } = require('./errorHandler');

/**
 * Resolves the active tenant from:
 * 1. X-Tenant-ID header  (web app — UUID)
 * 2. Subdomain of Host header (mini website — slug)
 * 3. req.user.tenantId  (already authenticated, skip DB lookup if same)
 *
 * Injects req.tenant and enforces status check.
 */
async function resolveTenant(req, res, next) {
  try {
    let tenantId   = req.headers['x-tenant-id'];
    let tenantSlug = null;

    if (!tenantId) {
      const host = req.headers.host ?? '';
      const match = host.match(/^([^.]+)\.kasirku\.id$/);
      if (match) tenantSlug = match[1];
    }

    // Fallback: ambil dari JWT payload (req.user di-set oleh authenticate middleware)
    if (!tenantId && !tenantSlug && req.user?.tenantId) {
      tenantId = req.user.tenantId;
    }

    if (!tenantId && !tenantSlug) {
      return next(new AppError('Tenant tidak dapat diidentifikasi', 'TENANT_NOT_FOUND', 400));
    }

    const whereClause = tenantId ? 't.id = $1' : 't.slug = $1';
    const param       = tenantId ?? tenantSlug;
    const { rows } = await query(
      `SELECT t.id, t.name, t.slug, t.module_type, t.tier, t.status,
              mt.order_statuses, mt.pricing_types, mt.label AS module_label
       FROM tenants t
       LEFT JOIN module_types mt ON mt.slug = t.module_type
       WHERE ${whereClause}`,
      [param]
    );

    if (!rows.length) {
      return next(new AppError('Tenant tidak ditemukan', 'TENANT_NOT_FOUND', 404));
    }

    const tenant = rows[0];

    if (tenant.status === 'suspended') {
      return next(new AppError('Akun usaha sedang disuspend', 'TENANT_SUSPENDED', 403));
    }
    if (tenant.status === 'expired') {
      return next(new AppError('Masa berlangganan habis', 'TENANT_TRIAL_EXPIRED', 403));
    }

    req.tenant = tenant;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { resolveTenant };
