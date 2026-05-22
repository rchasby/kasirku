const jwt = require('jsonwebtoken');
const { AppError } = require('./errorHandler');

function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError('Token tidak ditemukan', 'AUTH_UNAUTHORIZED', 401));
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = {
      id:       payload.sub,
      tenantId: payload.tenantId,
      role:     payload.role,
      name:     payload.name,
    };
    next();
  } catch (err) {
    next(new AppError('Token tidak valid atau sudah expired', 'AUTH_TOKEN_EXPIRED', 401));
  }
}

module.exports = { authenticate };
