require('dotenv').config();

const express = require('express');
const helmet  = require('helmet');
const cors    = require('cors');
const { rateLimit } = require('express-rate-limit');
const { requestLogger } = require('./middleware/requestLogger');
const { errorHandler }  = require('./middleware/errorHandler');
const routes     = require('./routes/index');
const siteRoutes = require('./routes/site.routes');
const { startAllJobs } = require('./jobs/index');

const app = express();

// ─── Security & parsing ──────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.APP_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Logging ─────────────────────────────────────────────────────────────────
app.use(requestLogger);

// ─── Global rate limit ───────────────────────────────────────────────────────
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Terlalu banyak request, coba lagi sebentar.' } },
}));

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/v1', routes);
app.use('/u',  siteRoutes); // Public mini-website per tenant

app.get('/health', (req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ─── 404 ─────────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Endpoint tidak ditemukan' } });
});

// ─── Error handler ───────────────────────────────────────────────────────────
app.use(errorHandler);

module.exports = app;
