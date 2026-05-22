const logger = require('../utils/logger');

function errorHandler(err, req, res, next) {
  const status = err.status ?? err.statusCode ?? 500;
  const code   = err.code ?? 'INTERNAL_ERROR';
  const message = err.message ?? 'Terjadi kesalahan pada server';

  if (status >= 500) {
    logger.error({ code, message, stack: err.stack, url: req.url, method: req.method });
  }

  res.status(status).json({
    success: false,
    error: { code, message, ...(process.env.NODE_ENV !== 'production' && { details: err.details }) },
  });
}

class AppError extends Error {
  constructor(message, code, status = 400) {
    super(message);
    this.code   = code;
    this.status = status;
  }
}

module.exports = { errorHandler, AppError };
