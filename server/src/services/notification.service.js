const https  = require('https');
const logger = require('../utils/logger');
const db     = require('../config/database');

const FONNTE_KEY    = process.env.FONNTE_API_KEY;
const APP_URL       = process.env.APP_URL ?? 'http://localhost:5173';

// ─── Fonnte API call ──────────────────────────────────────────────────────────

function sendWA(phone, message) {
  if (!FONNTE_KEY || FONNTE_KEY === 'your_fonnte_key_here') {
    logger.debug(`[WA-skip] No Fonnte key. To: ${phone}`);
    return Promise.resolve(null);
  }

  const body = JSON.stringify({ target: phone, message, countryCode: '62' });

  return new Promise((resolve) => {
    const req = https.request(
      { hostname: 'api.fonnte.com', path: '/send', method: 'POST',
        headers: { 'Authorization': FONNTE_KEY, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } },
      res => {
        let data = '';
        res.on('data', c => { data += c; });
        res.on('end', () => resolve(JSON.parse(data)));
      }
    );
    req.on('error', err => { logger.warn('[WA] request error:', err.message); resolve(null); });
    req.write(body);
    req.end();
  });
}

async function logNotif(tenantId, orderId, channel, recipient, message, providerRef) {
  try {
    await db.query(
      `INSERT INTO notifications_log (tenant_id, order_id, channel, recipient, message, provider_ref)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [tenantId, orderId, channel, recipient, message, providerRef ?? null]
    );
  } catch (err) {
    logger.warn('[notif-log] Failed to log:', err.message);
  }
}

// ─── Public triggers ──────────────────────────────────────────────────────────

async function notifyOrderCreated(order, tenant) {
  if (!order.customer_phone) return;

  const trackUrl = `${APP_URL}/track/${order.tracking_token}`;
  const message  =
    `Halo ${order.customer_name ?? 'Kak'}! Order #${order.order_number} di *${tenant.name}* sudah kami terima 🎉\n` +
    `Pantau status pesanan kamu di:\n${trackUrl}`;

  const result = await sendWA(order.customer_phone, message);
  await logNotif(tenant.id, order.id, 'whatsapp', order.customer_phone, message, result?.id);
}

async function notifyOrderReady(order, tenant) {
  if (!order.customer_phone) return;

  const message =
    `Kabar baik, ${order.customer_name ?? 'Kak'}! 🎉\n` +
    `Order *#${order.order_number}* di *${tenant.name}* sudah SELESAI dan siap diambil.\n` +
    `Total: Rp ${Number(order.total_amount).toLocaleString('id-ID')}\n` +
    `Terima kasih sudah percaya pada kami! 🙏`;

  const result = await sendWA(order.customer_phone, message);
  await logNotif(tenant.id, order.id, 'whatsapp', order.customer_phone, message, result?.id);
}

module.exports = { notifyOrderCreated, notifyOrderReady };
