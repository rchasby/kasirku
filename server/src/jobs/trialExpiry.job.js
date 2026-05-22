const cron = require('node-cron');
const db   = require('../config/database');

// Warn owners 3 days before trial ends (notification placeholder — extend with WA/email later)
async function warnExpiringTrials() {
  const { rows } = await db.query(`
    SELECT t.id, t.name, t.trial_ends_at, u.phone, u.name AS owner_name
    FROM tenants t
    JOIN users u ON u.tenant_id = t.id AND u.role = 'owner'
    WHERE t.status = 'trial'
      AND t.trial_ends_at BETWEEN NOW() AND NOW() + INTERVAL '3 days'
  `);

  for (const tenant of rows) {
    const daysLeft = Math.ceil((new Date(tenant.trial_ends_at) - Date.now()) / 86400000);
    console.log(`[trialExpiry] Warn: ${tenant.name} (${tenant.phone}) — ${daysLeft} days left`);
    // TODO: integrate Fonnte/email notification here
  }
}

// Suspend tenants whose trial has expired
async function suspendExpiredTrials() {
  const { rowCount } = await db.query(`
    UPDATE tenants
    SET status = 'expired', updated_at = NOW()
    WHERE status = 'trial'
      AND trial_ends_at < NOW()
  `);
  if (rowCount > 0) {
    console.log(`[trialExpiry] Suspended ${rowCount} expired trial tenant(s)`);
  }
}

function start() {
  // Run every day at 08:00
  cron.schedule('0 8 * * *', async () => {
    console.log('[trialExpiry] Running daily check...');
    try {
      await warnExpiringTrials();
      await suspendExpiredTrials();
    } catch (err) {
      console.error('[trialExpiry] Error:', err.message);
    }
  }, { timezone: 'Asia/Jakarta' });

  console.log('[trialExpiry] Scheduled — daily 08:00 WIB');
}

module.exports = { start };
