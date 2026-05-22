const db              = require('../config/database');
const OrderModel      = require('../models/order.model');
const ServiceModel    = require('../models/service.model');
const CustomerModel   = require('../models/customer.model');
const TenantModel     = require('../models/tenant.model');
const { calculateSubtotal } = require('./pricing.service');
const { generateTrackingToken, generateOrderNumber } = require('../utils/generateToken');
const { AppError }    = require('../middleware/errorHandler');
const MODULE_REGISTRY = require('../modules/index');
const notif           = require('./notification.service');

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getValidNextStatuses(moduleType, currentStatus) {
  const module   = MODULE_REGISTRY[moduleType];
  const statuses = module?.orderStatuses ?? [];
  const idx      = statuses.indexOf(currentStatus);
  const next     = idx >= 0 && idx < statuses.length - 1 ? [statuses[idx + 1]] : [];
  return [...next, 'cancelled', 'on_hold'];
}

function getInitialStatus(moduleType) {
  return MODULE_REGISTRY[moduleType]?.orderStatuses[0] ?? 'new';
}

// ─── listOrders ───────────────────────────────────────────────────────────────

async function listOrders(tenantId, filters) {
  return OrderModel.list(tenantId, filters);
}

// ─── getOrder ─────────────────────────────────────────────────────────────────

async function getOrder(tenantId, orderId) {
  const order = await OrderModel.findById(tenantId, orderId);
  if (!order) throw new AppError('Order tidak ditemukan', 'ORDER_NOT_FOUND', 404);

  const [items, logs] = await Promise.all([
    OrderModel.getItems(orderId),
    OrderModel.getStatusLogs(orderId),
  ]);

  return { ...order, items, status_logs: logs };
}

// ─── createOrder ──────────────────────────────────────────────────────────────

async function createOrder(tenantId, moduleType, kasirId, { customer, items, notes, metadata, scheduled_at, discount_type, discount_value }) {
  if (!items?.length) throw new AppError('Order harus memiliki minimal 1 item', 'VALIDATION_ERROR', 422);

  const serviceIds = items.map(i => i.service_id);
  const services   = await ServiceModel.findManyByIds(tenantId, serviceIds);
  const serviceMap = Object.fromEntries(services.map(s => [s.id, s]));

  const missing = serviceIds.find(id => !serviceMap[id]);
  if (missing) throw new AppError('Layanan tidak ditemukan atau tidak aktif', 'VALIDATION_ERROR', 422);

  const builtItems = items.map(item => {
    const svc      = serviceMap[item.service_id];
    const quantity = item.quantity ?? 1;
    const subtotal = calculateSubtotal(svc.pricing_type, svc.base_price, quantity);
    return {
      service_id:   svc.id,
      service_name: svc.name,
      pricing_type: svc.pricing_type,
      unit_price:   svc.base_price,
      quantity,
      subtotal,
      notes:        item.notes ?? null,
    };
  });

  const subtotalAmount = builtItems.reduce((sum, i) => sum + i.subtotal, 0);
  const dVal = parseFloat(discount_value) || 0;
  let discountAmount = 0;
  if (discount_type === 'percent' && dVal > 0) {
    discountAmount = Math.round(subtotalAmount * Math.min(dVal, 100) / 100);
  } else if (discount_type === 'fixed' && dVal > 0) {
    discountAmount = Math.min(dVal, subtotalAmount);
  }
  const totalAmount   = subtotalAmount - discountAmount;
  const trackingToken  = generateTrackingToken();
  const initialStatus  = getInitialStatus(moduleType);

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const cust = customer?.phone
      ? await CustomerModel.findOrCreate(client, tenantId, customer)
      : null;

    const nextNum    = await OrderModel.getNextOrderNumber(client, tenantId);
    const orderNum   = generateOrderNumber(moduleType, nextNum);

    const { rows: [order] } = await client.query(
      `INSERT INTO orders
         (tenant_id, order_number, tracking_token, customer_id, kasir_id,
          status, subtotal_amount, discount_type, discount_value, discount_amount, total_amount,
          notes, metadata, scheduled_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING *`,
      [tenantId, orderNum, trackingToken, cust?.id ?? null, kasirId,
       initialStatus, subtotalAmount, discount_type ?? null, dVal, discountAmount, totalAmount,
       notes ?? null, metadata ? JSON.stringify(metadata) : '{}', scheduled_at ?? null]
    );

    await Promise.all(builtItems.map(item =>
      client.query(
        `INSERT INTO order_items
           (order_id, tenant_id, service_id, service_name, pricing_type, unit_price, quantity, subtotal, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [order.id, tenantId, item.service_id, item.service_name,
         item.pricing_type, item.unit_price, item.quantity, item.subtotal, item.notes]
      )
    ));

    await client.query(
      `INSERT INTO order_status_logs (order_id, tenant_id, from_status, to_status, changed_by)
       VALUES ($1,$2,NULL,$3,$4)`,
      [order.id, tenantId, initialStatus, kasirId]
    );

    if (cust) await CustomerModel.incrementStats(client, cust.id, totalAmount);

    await client.query('COMMIT');

    const result = { ...order, items: builtItems, customer: cust };

    // Fire-and-forget WA notification — don't block the response
    TenantModel.findById(tenantId).then(tenant => {
      if (tenant && cust?.phone) notif.notifyOrderCreated({ ...result, customer_phone: cust.phone, customer_name: cust.name }, tenant).catch(() => {});
    }).catch(() => {});

    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// ─── updateStatus ─────────────────────────────────────────────────────────────

async function updateStatus(tenantId, moduleType, orderId, userId, { status: toStatus, note }) {
  const order = await OrderModel.findById(tenantId, orderId);
  if (!order) throw new AppError('Order tidak ditemukan', 'ORDER_NOT_FOUND', 404);

  if (order.status === toStatus) {
    throw new AppError('Status sudah sama', 'ORDER_INVALID_STATUS_TRANSITION', 422);
  }

  const validNext = getValidNextStatuses(moduleType, order.status);
  if (!validNext.includes(toStatus)) {
    throw new AppError(
      `Tidak bisa pindah dari '${order.status}' ke '${toStatus}'`,
      'ORDER_INVALID_STATUS_TRANSITION', 422
    );
  }

  // Diambil / paid hanya bisa jika sudah lunas
  if ((toStatus === 'picked_up' || toStatus === 'paid') && order.payment_status !== 'paid') {
    throw new AppError(
      'Selesaikan pembayaran terlebih dahulu sebelum order bisa diambil',
      'ORDER_PAYMENT_REQUIRED', 422
    );
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const log = await OrderModel.updateStatus(client, tenantId, orderId, {
      fromStatus: order.status, toStatus, changedBy: userId, note,
    });
    await client.query('COMMIT');

    // Fire-and-forget WA notification when order is ready for pickup
    if (toStatus === 'ready' || toStatus === 'done') {
      Promise.all([TenantModel.findById(tenantId), OrderModel.findById(tenantId, orderId)])
        .then(([tenant, updated]) => {
          if (tenant && updated?.customer_phone) notif.notifyOrderReady(updated, tenant).catch(() => {});
        }).catch(() => {});
    }

    return log;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// ─── recordPayment ────────────────────────────────────────────────────────────

async function recordPayment(tenantId, orderId, userId, { payment_method, paid_amount }) {
  const order = await OrderModel.findById(tenantId, orderId);
  if (!order) throw new AppError('Order tidak ditemukan', 'ORDER_NOT_FOUND', 404);
  if (order.payment_status === 'paid') {
    throw new AppError('Order sudah lunas', 'ORDER_ALREADY_PAID', 422);
  }

  const amount = paid_amount ?? order.total_amount;

  const { rows: [updated] } = await db.query(
    `UPDATE orders
     SET payment_status = 'paid',
         payment_method = $1,
         paid_amount    = $2
     WHERE id = $3 AND tenant_id = $4
     RETURNING *`,
    [payment_method, amount, orderId, tenantId]
  );

  return updated;
}

// ─── trackByToken ─────────────────────────────────────────────────────────────

async function trackByToken(token) {
  const order = await OrderModel.findByToken(token);
  if (!order) throw new AppError('Order tidak ditemukan', 'ORDER_NOT_FOUND', 404);

  const logs = await OrderModel.getStatusLogs(order.id);
  return { ...order, status_logs: logs };
}

// ─── cancelOrder ─────────────────────────────────────────────────────────────

async function cancelOrder(tenantId, orderId, userId) {
  return updateStatus(tenantId, 'laundry', orderId, userId, { status: 'cancelled', note: 'Dibatalkan oleh owner' });
}

module.exports = { listOrders, getOrder, createOrder, updateStatus, recordPayment, trackByToken, cancelOrder };
