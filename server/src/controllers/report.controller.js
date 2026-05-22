const db       = require('../config/database');
const ExcelJS  = require('exceljs');

// period → { from, to } dalam UTC
function parsePeriod(period, from, to) {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  if (from && to) return { from, to: to + 'T23:59:59' };

  switch (period) {
    case 'today':
      return { from: today, to: today + 'T23:59:59' };
    case 'week': {
      const d = new Date(now); d.setDate(d.getDate() - 6);
      return { from: d.toISOString().slice(0, 10), to: today + 'T23:59:59' };
    }
    case 'last_month': {
      const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const e = new Date(now.getFullYear(), now.getMonth(), 0);
      return { from: d.toISOString().slice(0, 10), to: e.toISOString().slice(0, 10) + 'T23:59:59' };
    }
    case 'month':
    default: {
      const d = new Date(now.getFullYear(), now.getMonth(), 1);
      return { from: d.toISOString().slice(0, 10), to: today + 'T23:59:59' };
    }
  }
}

async function summary(req, res, next) {
  try {
    const { period = 'month', from, to } = req.query;
    const range = parsePeriod(period, from, to);

    const { rows: [s] } = await db.query(
      `SELECT
         COUNT(*)                                            AS total_orders,
         COALESCE(SUM(total_amount), 0)                     AS total_revenue,
         COALESCE(AVG(total_amount), 0)                     AS avg_order_value,
         COUNT(DISTINCT customer_id)                        AS unique_customers,
         COUNT(*) FILTER (WHERE status = 'cancelled')       AS cancelled_orders,
         COUNT(*) FILTER (WHERE payment_status = 'paid')    AS paid_orders
       FROM orders
       WHERE tenant_id = $1 AND created_at >= $2 AND created_at <= $3`,
      [req.tenant.id, range.from, range.to]
    );

    res.json({
      success: true,
      data: {
        period: range,
        total_orders:     parseInt(s.total_orders, 10),
        total_revenue:    parseInt(s.total_revenue, 10),
        avg_order_value:  Math.round(parseFloat(s.avg_order_value)),
        unique_customers: parseInt(s.unique_customers, 10),
        cancelled_orders: parseInt(s.cancelled_orders, 10),
        paid_orders:      parseInt(s.paid_orders, 10),
      },
    });
  } catch (err) { next(err); }
}

async function services(req, res, next) {
  try {
    const { period = 'month', from, to } = req.query;
    const range = parsePeriod(period, from, to);

    const { rows } = await db.query(
      `SELECT
         oi.service_name,
         COUNT(DISTINCT o.id)  AS order_count,
         SUM(oi.quantity)      AS total_qty,
         SUM(oi.subtotal)      AS total_revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.tenant_id = $1
         AND o.created_at >= $2 AND o.created_at <= $3
         AND o.status != 'cancelled'
       GROUP BY oi.service_name
       ORDER BY total_revenue DESC
       LIMIT 10`,
      [req.tenant.id, range.from, range.to]
    );

    res.json({
      success: true,
      data: rows.map(r => ({
        service_name:  r.service_name,
        order_count:   parseInt(r.order_count, 10),
        total_qty:     parseFloat(r.total_qty),
        total_revenue: parseInt(r.total_revenue, 10),
      })),
    });
  } catch (err) { next(err); }
}

async function daily(req, res, next) {
  try {
    const { period = 'month', from, to } = req.query;
    const range = parsePeriod(period, from, to);

    const { rows } = await db.query(
      `SELECT
         created_at::date          AS date,
         COUNT(*)                  AS orders,
         COALESCE(SUM(total_amount), 0) AS revenue
       FROM orders
       WHERE tenant_id = $1
         AND created_at >= $2 AND created_at <= $3
         AND status != 'cancelled'
       GROUP BY created_at::date
       ORDER BY date`,
      [req.tenant.id, range.from, range.to]
    );

    res.json({
      success: true,
      data: rows.map(r => ({
        date:    r.date,
        orders:  parseInt(r.orders, 10),
        revenue: parseInt(r.revenue, 10),
      })),
    });
  } catch (err) { next(err); }
}

async function products(req, res, next) {
  try {
    const { period = 'month', from, to } = req.query;
    const range = parsePeriod(period, from, to);

    const { rows } = await db.query(
      `SELECT
         oi.service_name                AS product_name,
         p.unit,
         p.sku,
         COUNT(DISTINCT o.id)           AS order_count,
         SUM(oi.quantity)               AS total_qty,
         SUM(oi.subtotal)               AS total_revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       LEFT JOIN products p ON p.id = oi.product_id
       WHERE o.tenant_id = $1
         AND o.created_at >= $2 AND o.created_at <= $3
         AND o.status != 'cancelled'
         AND oi.product_id IS NOT NULL
       GROUP BY oi.service_name, p.unit, p.sku
       ORDER BY total_revenue DESC
       LIMIT 20`,
      [req.tenant.id, range.from, range.to]
    );

    res.json({
      success: true,
      data: rows.map(r => ({
        product_name:  r.product_name,
        unit:          r.unit ?? '',
        sku:           r.sku ?? '',
        order_count:   parseInt(r.order_count, 10),
        total_qty:     parseFloat(r.total_qty),
        total_revenue: parseInt(r.total_revenue, 10),
      })),
    });
  } catch (err) { next(err); }
}

async function exportExcel(req, res, next) {
  try {
    const { period = 'month', from, to } = req.query;
    const range = parsePeriod(period, from, to);

    const isToko = req.tenant.module_type === 'toko';

    const itemsQuery = isToko
      ? `SELECT oi.service_name AS product_name, p.unit,
                COUNT(DISTINCT o.id) AS order_count,
                SUM(oi.quantity) AS total_qty, SUM(oi.subtotal) AS total_revenue
         FROM order_items oi JOIN orders o ON o.id=oi.order_id
         LEFT JOIN products p ON p.id=oi.product_id
         WHERE o.tenant_id=$1 AND o.created_at>=$2 AND o.created_at<=$3
           AND o.status!='cancelled' AND oi.product_id IS NOT NULL
         GROUP BY oi.service_name, p.unit ORDER BY total_revenue DESC`
      : `SELECT oi.service_name, COUNT(DISTINCT o.id) AS order_count,
                SUM(oi.quantity) AS total_qty, SUM(oi.subtotal) AS total_revenue
         FROM order_items oi JOIN orders o ON o.id=oi.order_id
         WHERE o.tenant_id=$1 AND o.created_at>=$2 AND o.created_at<=$3 AND o.status!='cancelled'
         GROUP BY oi.service_name ORDER BY total_revenue DESC`;

    const [summaryRes, ordersRes, itemsRes] = await Promise.all([
      db.query(
        `SELECT COUNT(*) AS total_orders, COALESCE(SUM(total_amount),0) AS total_revenue,
                COALESCE(AVG(total_amount),0) AS avg_order_value,
                COUNT(DISTINCT customer_id) AS unique_customers
         FROM orders WHERE tenant_id=$1 AND created_at>=$2 AND created_at<=$3 AND status!='cancelled'`,
        [req.tenant.id, range.from, range.to]
      ),
      db.query(
        `SELECT o.order_number, c.name AS customer_name, o.status, o.payment_status,
                o.total_amount, o.created_at,
                STRING_AGG(oi.service_name || ' x' || oi.quantity::text, ', ') AS items
         FROM orders o
         LEFT JOIN customers c ON c.id = o.customer_id
         LEFT JOIN order_items oi ON oi.order_id = o.id
         WHERE o.tenant_id=$1 AND o.created_at>=$2 AND o.created_at<=$3
         GROUP BY o.id, c.name
         ORDER BY o.created_at DESC`,
        [req.tenant.id, range.from, range.to]
      ),
      db.query(itemsQuery, [req.tenant.id, range.from, range.to]),
    ]);

    const s = summaryRes.rows[0];
    const wb = new ExcelJS.Workbook();
    wb.creator = 'KasirKu';
    wb.created = new Date();

    // ── Sheet 1: Ringkasan ──────────────────────────────────────
    const wsSummary = wb.addWorksheet('Ringkasan');
    wsSummary.columns = [
      { header: 'Metrik', key: 'label', width: 28 },
      { header: 'Nilai',  key: 'value', width: 20 },
    ];
    wsSummary.getRow(1).font = { bold: true };
    wsSummary.addRows([
      { label: 'Periode',          value: `${range.from} s/d ${range.to.slice(0,10)}` },
      { label: 'Total Transaksi',  value: parseInt(s.total_orders) },
      { label: 'Total Pendapatan', value: parseInt(s.total_revenue) },
      { label: 'Rata-rata Nilai',  value: Math.round(parseFloat(s.avg_order_value)) },
      { label: 'Pelanggan Unik',   value: parseInt(s.unique_customers) },
    ]);

    // ── Sheet 2: Semua Order ────────────────────────────────────
    const wsOrders = wb.addWorksheet('Semua Order');
    wsOrders.columns = [
      { header: 'No. Order',   key: 'order_number',   width: 18 },
      { header: 'Tanggal',     key: 'created_at',     width: 20 },
      { header: 'Pelanggan',   key: 'customer_name',  width: 22 },
      { header: 'Items',       key: 'items',          width: 40 },
      { header: 'Status',      key: 'status',         width: 14 },
      { header: 'Pembayaran',  key: 'payment_status', width: 14 },
      { header: 'Total (Rp)',  key: 'total_amount',   width: 16 },
    ];
    wsOrders.getRow(1).font = { bold: true };
    ordersRes.rows.forEach(r => wsOrders.addRow({
      ...r,
      created_at:   new Date(r.created_at).toLocaleString('id-ID'),
      total_amount: parseInt(r.total_amount),
    }));

    // ── Sheet 3: Per Produk / Per Layanan ───────────────────────
    if (isToko) {
      const wsProd = wb.addWorksheet('Per Produk');
      wsProd.columns = [
        { header: 'Produk',          key: 'product_name',  width: 28 },
        { header: 'Satuan',          key: 'unit',          width: 12 },
        { header: 'Transaksi',       key: 'order_count',   width: 14 },
        { header: 'Total Terjual',   key: 'total_qty',     width: 16 },
        { header: 'Pendapatan (Rp)', key: 'total_revenue', width: 18 },
      ];
      wsProd.getRow(1).font = { bold: true };
      itemsRes.rows.forEach(r => wsProd.addRow({
        product_name:  r.product_name,
        unit:          r.unit ?? '',
        order_count:   parseInt(r.order_count),
        total_qty:     parseFloat(r.total_qty),
        total_revenue: parseInt(r.total_revenue),
      }));
    } else {
      const wsServices = wb.addWorksheet('Per Layanan');
      wsServices.columns = [
        { header: 'Layanan',          key: 'service_name',  width: 28 },
        { header: 'Jumlah Order',     key: 'order_count',   width: 16 },
        { header: 'Total Qty',        key: 'total_qty',     width: 14 },
        { header: 'Pendapatan (Rp)',  key: 'total_revenue', width: 18 },
      ];
      wsServices.getRow(1).font = { bold: true };
      itemsRes.rows.forEach(r => wsServices.addRow({
        service_name:  r.service_name,
        order_count:   parseInt(r.order_count),
        total_qty:     parseFloat(r.total_qty),
        total_revenue: parseInt(r.total_revenue),
      }));
    }

    const filename = `laporan_${range.from}_${range.to.slice(0,10)}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (err) { next(err); }
}

async function exportProducts(req, res, next) {
  try {
    const { rows } = await db.query(
      `SELECT p.name, p.sku, p.barcode, pc.name AS category,
              p.price, p.unit, p.stock_qty, p.min_stock,
              CASE WHEN p.stock_qty <= p.min_stock THEN 'Rendah' ELSE 'Aman' END AS status_stok,
              p.is_active, p.created_at
       FROM products p
       LEFT JOIN product_categories pc ON pc.id = p.category_id
       WHERE p.tenant_id = $1
       ORDER BY pc.name NULLS LAST, p.name`,
      [req.tenant.id]
    );

    const wb = new ExcelJS.Workbook();
    wb.creator = 'KasirKu'; wb.created = new Date();

    const ws = wb.addWorksheet('Daftar Produk');
    ws.columns = [
      { header: 'Nama Produk',  key: 'name',       width: 28 },
      { header: 'Kategori',     key: 'category',   width: 18 },
      { header: 'SKU',          key: 'sku',         width: 16 },
      { header: 'Barcode',      key: 'barcode',     width: 16 },
      { header: 'Harga (Rp)',   key: 'price',       width: 14 },
      { header: 'Satuan',       key: 'unit',        width: 10 },
      { header: 'Stok',         key: 'stock_qty',   width: 10 },
      { header: 'Min. Stok',    key: 'min_stock',   width: 12 },
      { header: 'Status Stok',  key: 'status_stok', width: 14 },
      { header: 'Aktif',        key: 'is_active',   width: 8  },
    ];
    ws.getRow(1).font = { bold: true };
    rows.forEach(r => ws.addRow({
      ...r,
      price:     parseInt(r.price),
      stock_qty: parseFloat(r.stock_qty),
      min_stock: parseFloat(r.min_stock),
      is_active: r.is_active ? 'Ya' : 'Tidak',
    }));

    // Warnai baris stok rendah
    ws.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const statusCell = row.getCell('status_stok');
      if (statusCell.value === 'Rendah') {
        statusCell.font = { color: { argb: 'FFDC2626' }, bold: true };
      }
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="produk_${Date.now()}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (err) { next(err); }
}

async function exportStock(req, res, next) {
  try {
    const { type } = req.query;
    const conditions = ['sm.tenant_id = $1'];
    const params     = [req.tenant.id];
    if (type && type !== 'all') { conditions.push(`sm.type = $2`); params.push(type); }

    const { rows } = await db.query(
      `SELECT sm.created_at, p.name AS product_name, p.unit,
              sm.type, sm.qty, sm.stock_before, sm.stock_after,
              sm.note, u.name AS created_by
       FROM stock_movements sm
       JOIN products p ON p.id = sm.product_id
       LEFT JOIN users u ON u.id = sm.created_by
       WHERE ${conditions.join(' AND ')}
       ORDER BY sm.created_at DESC
       LIMIT 5000`,
      params
    );

    const TYPE_LABEL = { in: 'Masuk', out: 'Keluar', adjustment: 'Penyesuaian' };
    const wb = new ExcelJS.Workbook();
    wb.creator = 'KasirKu'; wb.created = new Date();

    const ws = wb.addWorksheet('Riwayat Stok');
    ws.columns = [
      { header: 'Tanggal',     key: 'created_at',   width: 20 },
      { header: 'Produk',      key: 'product_name', width: 28 },
      { header: 'Satuan',      key: 'unit',         width: 10 },
      { header: 'Tipe',        key: 'type',         width: 14 },
      { header: 'Qty',         key: 'qty',          width: 10 },
      { header: 'Stok Awal',   key: 'stock_before', width: 12 },
      { header: 'Stok Akhir',  key: 'stock_after',  width: 12 },
      { header: 'Catatan',     key: 'note',         width: 28 },
      { header: 'Oleh',        key: 'created_by',   width: 18 },
    ];
    ws.getRow(1).font = { bold: true };
    rows.forEach(r => ws.addRow({
      ...r,
      created_at:   new Date(r.created_at).toLocaleString('id-ID'),
      type:         TYPE_LABEL[r.type] ?? r.type,
      qty:          parseFloat(r.qty),
      stock_before: parseFloat(r.stock_before),
      stock_after:  parseFloat(r.stock_after),
    }));

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="stok_${Date.now()}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (err) { next(err); }
}

module.exports = { summary, services, products, daily, exportExcel, exportProducts, exportStock };
