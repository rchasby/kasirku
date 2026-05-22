const { rateLimit } = require('express-rate-limit');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Terlalu banyak percobaan login. Coba lagi 15 menit.' },
  },
});

const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.tenantId ?? req.ip,
  message: {
    success: false,
    error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Terlalu banyak request.' },
  },
});

module.exports = { authLimiter, apiLimiter };
