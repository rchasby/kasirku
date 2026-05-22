const app    = require('./app');
const logger = require('./utils/logger');
const { connect: connectRedis } = require('./config/redis');
const { pool } = require('./config/database');
const { startAllJobs } = require('./jobs/index');

const PORT = process.env.PORT || 4000;

async function start() {
  await connectRedis();
  logger.info('Redis connected');

  await pool.query('SELECT 1');
  logger.info('PostgreSQL connected');

  startAllJobs();

  app.listen(PORT, () => {
    logger.info(`KasirKu API running on port ${PORT} [${process.env.NODE_ENV}]`);
  });
}

start().catch((err) => {
  logger.error('Failed to start server:', err);
  process.exit(1);
});
