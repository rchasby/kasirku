const cron      = require('node-cron');
const db        = require('../config/database');
const paymentSvc = require('../services/payment.service');

// Tier pricing (IDR/month)
const TIER_PRICE = {
  basic:    149000,
  pro:      299000,
  business: 499000,
};

async function generateInvoices() {
  // Period = last calendar month
  const now        = new Date();
  const periodStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const periodEnd   = new Date(now.getFullYear(), now.getMonth(), 0);

  const { rows: tenants } = await db.query(
    `SELECT id, tier FROM tenants WHERE status IN ('active', 'trial')`
  );

  let created = 0;
  for (const tenant of tenants) {
    const amount = TIER_PRICE[tenant.tier] ?? TIER_PRICE.basic;
    const inv = await paymentSvc.generateMonthlyInvoice(
      tenant.id,
      periodStart.toISOString().slice(0, 10),
      periodEnd.toISOString().slice(0, 10),
      amount
    );
    if (inv) created++;
  }

  console.log(`[invoiceGenerate] Created ${created} invoice(s) for ${periodStart.toISOString().slice(0, 7)}`);
}

function start() {
  // Run on the 1st of every month at 00:01
  cron.schedule('1 0 1 * *', async () => {
    console.log('[invoiceGenerate] Generating monthly invoices...');
    try {
      await generateInvoices();
    } catch (err) {
      console.error('[invoiceGenerate] Error:', err.message);
    }
  }, { timezone: 'Asia/Jakarta' });

  console.log('[invoiceGenerate] Scheduled — 1st of month 00:01 WIB');
}

module.exports = { start };
