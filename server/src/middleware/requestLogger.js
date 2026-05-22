const logger = require('../utils/logger');

function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const msg = `${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`;
    res.statusCode >= 400 ? logger.warn(msg) : logger.debug(msg);
  });
  next();
}

module.exports = { requestLogger };
