const db      = require('../config/database');
const paymentSvc = require('../services/payment.service');
const { AppError } = require('../middleware/errorHandler');

// ── List invoices for current tenant ─────────────────────────────────────────

async function getInvoices(req, res, next) {
  try {
    const { rows } = await db.query(
      `SELECT * FROM invoices WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 24`,
      [req.tenant.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

// ── Create Snap payment token for an unpaid invoice ───────────────────────────

async function createPayment(req, res, next) {
  try {
    const { rows: [invoice] } = await db.query(
      `SELECT * FROM invoices WHERE id = $1 AND tenant_id = $2`,
      [req.params.id, req.tenant.id]
    );
    if (!invoice) return next(new AppError('Invoice tidak ditemukan', 'NOT_FOUND', 404));
    if (invoice.status !== 'unpaid') return next(new AppError('Invoice sudah dibayar atau expired', 'INVOICE_NOT_PAYABLE', 409));

    const result = await paymentSvc.createSnapToken(invoice, req.tenant);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
}

// ── Midtrans webhook (no auth — Midtrans calls this directly) ─────────────────

async function webhook(req, res, next) {
  try {
    const result = await paymentSvc.handleWebhook(req.body);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
}

module.exports = { getInvoices, createPayment, webhook };
