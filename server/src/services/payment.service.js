const env = require('../config/env');
const db  = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

const SANDBOX_BASE = 'https://app.sandbox.midtrans.com';
const PROD_BASE    = 'https://app.midtrans.com';

function midtransBase() {
  return env.MIDTRANS_IS_PRODUCTION ? PROD_BASE : SANDBOX_BASE;
}

function midtransAuthHeader() {
  return 'Basic ' + Buffer.from(`${env.MIDTRANS_SERVER_KEY}:`).toString('base64');
}

function isMidtransConfigured() {
  return env.MIDTRANS_SERVER_KEY && env.MIDTRANS_SERVER_KEY.length > 10;
}

// ── Generate monthly invoice for a tenant ─────────────────────────────────────

async function generateMonthlyInvoice(tenantId, periodStart, periodEnd, amount) {
  const year  = new Date(periodStart).getFullYear();
  const month = String(new Date(periodStart).getMonth() + 1).padStart(2, '0');
  const invoiceNumber = `INV-${year}${month}-${tenantId.slice(0, 8).toUpperCase()}`;

  const { rows } = await db.query(
    `INSERT INTO invoices (tenant_id, invoice_number, period_start, period_end, amount)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (invoice_number) DO NOTHING
     RETURNING *`,
    [tenantId, invoiceNumber, periodStart, periodEnd, amount]
  );
  return rows[0] ?? null;
}

// ── Create Midtrans Snap payment token ────────────────────────────────────────

async function createSnapToken(invoice, tenant) {
  if (!isMidtransConfigured()) {
    throw new AppError('Pembayaran online belum dikonfigurasi', 'PAYMENT_NOT_CONFIGURED', 503);
  }

  const resp = await fetch(`${midtransBase()}/snap/v1/transactions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: midtransAuthHeader(),
    },
    body: JSON.stringify({
      transaction_details: {
        order_id:    invoice.invoice_number,
        gross_amount: Math.round(Number(invoice.amount)),
      },
      customer_details: {
        first_name: tenant.name,
        phone:      tenant.phone ?? '',
      },
      item_details: [{
        id:       'subscription',
        price:    Math.round(Number(invoice.amount)),
        quantity: 1,
        name:     `KasirKu ${tenant.tier ?? 'basic'} - ${invoice.invoice_number}`,
      }],
    }),
  });

  if (!resp.ok) {
    const body = await resp.text();
    throw new AppError(`Midtrans error: ${resp.status} — ${body}`, 'PAYMENT_GATEWAY_ERROR', 502);
  }

  const { token, redirect_url } = await resp.json();

  await db.query(
    'UPDATE invoices SET midtrans_token = $2 WHERE id = $1',
    [invoice.id, token]
  );

  return { token, redirect_url };
}

// ── Verify Midtrans webhook signature ─────────────────────────────────────────

function verifySignature(orderId, statusCode, grossAmount, serverKey, signatureKey) {
  const crypto = require('crypto');
  const raw    = orderId + statusCode + grossAmount + serverKey;
  const hash   = crypto.createHash('sha512').update(raw).digest('hex');
  return hash === signatureKey;
}

// ── Handle webhook notification from Midtrans ─────────────────────────────────

async function handleWebhook(notification) {
  const {
    order_id,
    transaction_status,
    fraud_status,
    signature_key,
    status_code,
    gross_amount,
  } = notification;

  if (env.MIDTRANS_SERVER_KEY && signature_key) {
    const valid = verifySignature(order_id, status_code, gross_amount, env.MIDTRANS_SERVER_KEY, signature_key);
    if (!valid) throw new AppError('Signature tidak valid', 'PAYMENT_SIGNATURE_INVALID', 400);
  }

  const { rows: [invoice] } = await db.query(
    'SELECT * FROM invoices WHERE invoice_number = $1',
    [order_id]
  );
  if (!invoice) return { skipped: true };

  const isPaid = (transaction_status === 'capture' && fraud_status === 'accept')
              || transaction_status === 'settlement';
  const isExpired = transaction_status === 'expire' || transaction_status === 'cancel';

  if (isPaid) {
    await db.query(
      `UPDATE invoices SET status = 'paid', paid_at = NOW() WHERE id = $1 AND status = 'unpaid'`,
      [invoice.id]
    );
    // Activate tenant subscription
    await db.query(
      `UPDATE tenants SET status = 'active', updated_at = NOW() WHERE id = $1`,
      [invoice.tenant_id]
    );
    // Record commission if tenant has reseller
    const { rows: [tenant] } = await db.query('SELECT * FROM tenants WHERE id = $1', [invoice.tenant_id]);
    if (tenant?.reseller_id) {
      const { rows: [reseller] } = await db.query('SELECT * FROM resellers WHERE id = $1', [tenant.reseller_id]);
      if (reseller) {
        const commissionAmt = Number(invoice.amount) * (Number(reseller.commission_rate) / 100);
        await db.query(
          `INSERT INTO commissions (reseller_id, tenant_id, invoice_id, amount) VALUES ($1, $2, $3, $4)`,
          [reseller.id, invoice.tenant_id, invoice.id, commissionAmt]
        );
      }
    }
  } else if (isExpired) {
    await db.query(
      `UPDATE invoices SET status = 'expired' WHERE id = $1 AND status = 'unpaid'`,
      [invoice.id]
    );
  }

  return { processed: true, status: isPaid ? 'paid' : isExpired ? 'expired' : 'pending' };
}

module.exports = { generateMonthlyInvoice, createSnapToken, handleWebhook };
