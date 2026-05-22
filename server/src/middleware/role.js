const { AppError } = require('./errorHandler');

/**
 * Factory: requireRole('owner', 'kasir')
 * Must be used AFTER authenticate middleware.
 * superadmin bypasses tenant-scoped role checks.
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Tidak terautentikasi', 'AUTH_UNAUTHORIZED', 401));
    }
    if (req.user.role === 'superadmin') return next();
    if (!roles.includes(req.user.role)) {
      return next(new AppError('Akses ditolak', 'AUTH_UNAUTHORIZED', 403));
    }

    // Ensure the authenticated user belongs to the resolved tenant
    if (req.tenant && req.user.tenantId !== req.tenant.id) {
      return next(new AppError('Akses ditolak', 'AUTH_UNAUTHORIZED', 403));
    }

    next();
  };
}

module.exports = { requireRole };
