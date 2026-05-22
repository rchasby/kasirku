const db = require('../config/database');

async function list(tenantId, { residentId, status, month, year, limit = 100 } = {}) {
  const conditions = ['ki.tenant_id = $1'];
  const params = [tenantId];
  let i = 2;

  if (residentId) { conditions.push(`ki.resident_id = $${i++}`); params.push(residentId); }
  if (status)     { conditions.push(`ki.status = $${i++}`);      params.push(status); }
  if (month)      { conditions.push(`ki.period_month = $${i++}`); params.push(month); }
  if (year)       { conditions.push(`ki.period_year = $${i++}`);  params.push(year); }

  const { rows } = await db.query(
    `SELECT ki.*, r.name AS resident_name, ro.number AS room_number,
            u.name AS paid_by_name
     FROM kost_invoices ki
     JOIN residents r  ON r.id  = ki.resident_id
     JOIN rooms     ro ON ro.id = ki.room_id
     LEFT JOIN users u ON u.id  = ki.paid_by
     WHERE ${conditions.join(' AND ')}
     ORDER BY ki.period_year DESC, ki.period_month DESC
     LIMIT $${i}`,
    [...params, limit]
  );
  return rows;
}

async function findById(tenantId, id) {
  const { rows } = await db.query(
    `SELECT ki.*, r.name AS resident_name, ro.number AS room_number
     FROM kost_invoices ki
     JOIN residents r  ON r.id  = ki.resident_id
     JOIN rooms     ro ON ro.id = ki.room_id
     WHERE ki.id = $1 AND ki.tenant_id = $2`,
    [id, tenantId]
  );
  return rows[0] ?? null;
}

async function findUnpaidByResident(tenantId, residentId) {
  const { rows } = await db.query(
    `SELECT ki.*, ro.number AS room_number
     FROM kost_invoices ki
     JOIN rooms ro ON ro.id = ki.room_id
     WHERE ki.tenant_id = $1 AND ki.resident_id = $2 AND ki.status != 'paid'
     ORDER BY ki.period_year ASC, ki.period_month ASC`,
    [tenantId, residentId]
  );
  return rows;
}

async function nextInvoiceNumber(tenantId) {
  const { rows } = await db.query(
    `SELECT COUNT(*) FROM kost_invoices WHERE tenant_id = $1`,
    [tenantId]
  );
  const seq = parseInt(rows[0].count) + 1;
  const now = new Date();
  const ym  = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2,'0')}`;
  return `KST-${ym}-${String(seq).padStart(4,'0')}`;
}

async function create(tenantId, fields) {
  const {
    resident_id, room_id, invoice_number, period_month, period_year,
    amount, extra_charges, extra_notes, discount, total_amount,
    due_date, notes,
  } = fields;
  const { rows } = await db.query(
    `INSERT INTO kost_invoices
       (tenant_id, resident_id, room_id, invoice_number, period_month, period_year,
        amount, extra_charges, extra_notes, discount, total_amount, due_date, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
    [tenantId, resident_id, room_id, invoice_number, period_month, period_year,
     amount, extra_charges ?? 0, extra_notes ?? null, discount ?? 0,
     total_amount, due_date, notes ?? null]
  );
  return rows[0];
}

async function markPaid(tenantId, id, { paid_by, payment_method, notes } = {}) {
  const { rows } = await db.query(
    `UPDATE kost_invoices
     SET status = 'paid', paid_at = NOW(), paid_by = $3, payment_method = $4,
         notes = COALESCE($5, notes)
     WHERE id = $1 AND tenant_id = $2 AND status != 'paid'
     RETURNING *`,
    [id, tenantId, paid_by ?? null, payment_method ?? null, notes ?? null]
  );
  return rows[0] ?? null;
}

async function markOverdue(tenantId) {
  await db.query(
    `UPDATE kost_invoices SET status = 'overdue'
     WHERE tenant_id = $1 AND status = 'unpaid' AND due_date < CURRENT_DATE`,
    [tenantId]
  );
}

async function summaryStats(tenantId) {
  const { rows } = await db.query(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'unpaid' OR status = 'overdue')  AS unpaid_count,
       COUNT(*) FILTER (WHERE status = 'overdue')                       AS overdue_count,
       COALESCE(SUM(total_amount) FILTER (WHERE status = 'paid'
         AND DATE_TRUNC('month', paid_at) = DATE_TRUNC('month', NOW())), 0) AS revenue_this_month
     FROM kost_invoices WHERE tenant_id = $1`,
    [tenantId]
  );
  return rows[0];
}

module.exports = { list, findById, findUnpaidByResident, nextInvoiceNumber,
                   create, markPaid, markOverdue, summaryStats };
