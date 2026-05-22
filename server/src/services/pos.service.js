const db            = require('../config/database');
const ProductModel  = require('../models/product.model');
const CustomerModel = require('../models/customer.model');
const OrderModel    = require('../models/order.model');
const { generateTrackingToken, generateOrderNumber } = require('../utils/generateToken');
const { AppError }  = require('../middleware/errorHandler');

async function checkout(tenantId, kasirId, { items, customer, payment_method, note, discount_type, discount_value }) {
  if (!items?.length) throw new AppError('Keranjang kosong', 'VALIDATION_ERROR', 422);

  // Load all products in one query
  const productIds = items.map(i => i.product_id);
  const { rows: products } = await db.query(
    `SELECT * FROM products WHERE id = ANY($1) AND tenant_id = $2 AND is_active = true`,
    [productIds, tenantId]
  );
  const productMap = Object.fromEntries(products.map(p => [p.id, p]));

  // Validate all products exist and have enough stock
  for (const item of items) {
    const prod = productMap[item.product_id];
    if (!prod) throw new AppError(`Produk tidak ditemukan`, 'VALIDATION_ERROR', 422);
    if (prod.stock_qty < item.qty) {
      throw new AppError(
        `Stok ${prod.name} tidak cukup (tersedia: ${prod.stock_qty} ${prod.unit})`,
        'INSUFFICIENT_STOCK', 422
      );
    }
  }

  const builtItems = items.map(item => {
    const prod = productMap[item.product_id];
    return {
      product_id:   prod.id,
      service_name: prod.name,
      pricing_type: 'per_item',
      unit_price:   prod.price,
      quantity:     item.qty,
      subtotal:     prod.price * item.qty,
      notes:        item.notes ?? null,
    };
  });

  const subtotalAmount = builtItems.reduce((s, i) => s + i.subtotal, 0);

  // Hitung diskon
  const dVal = parseFloat(discount_value) || 0;
  let discountAmount = 0;
  if (discount_type === 'percent' && dVal > 0) {
    discountAmount = Math.round(subtotalAmount * Math.min(dVal, 100) / 100);
  } else if (discount_type === 'fixed' && dVal > 0) {
    discountAmount = Math.min(dVal, subtotalAmount);
  }
  const totalAmount = subtotalAmount - discountAmount;

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    // Resolve customer
    const cust = customer?.phone
      ? await CustomerModel.findOrCreate(client, tenantId, customer)
      : null;

    const nextNum  = await OrderModel.getNextOrderNumber(client, tenantId);
    const orderNum = generateOrderNumber('toko', nextNum);
    const token    = generateTrackingToken();

    const { rows: [order] } = await client.query(
      `INSERT INTO orders
         (tenant_id, order_number, tracking_token, customer_id, kasir_id,
          status, payment_status, payment_method, paid_amount,
          subtotal_amount, discount_type, discount_value, discount_amount, total_amount,
          notes, metadata)
       VALUES ($1,$2,$3,$4,$5,'paid','paid',$6,$7,$8,$9,$10,$11,$12,$13,'{}')
       RETURNING *`,
      [tenantId, orderNum, token, cust?.id ?? null, kasirId,
       payment_method, totalAmount,
       subtotalAmount, discount_type ?? null, dVal, discountAmount, totalAmount,
       note ?? null]
    );

    // Insert items + deduct stock + record movement
    for (const item of builtItems) {
      await client.query(
        `INSERT INTO order_items
           (order_id, tenant_id, product_id, service_name, pricing_type, unit_price, quantity, subtotal, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [order.id, tenantId, item.product_id, item.service_name,
         item.pricing_type, item.unit_price, item.quantity, item.subtotal, item.notes]
      );

      const prod = productMap[item.product_id];
      const stockAfter = parseFloat(prod.stock_qty) - item.quantity;

      await client.query(
        `UPDATE products SET stock_qty = $1, updated_at = NOW() WHERE id = $2`,
        [stockAfter, item.product_id]
      );

      await client.query(
        `INSERT INTO stock_movements
           (tenant_id, product_id, type, qty, stock_before, stock_after, note, reference_id, created_by)
         VALUES ($1,$2,'out',$3,$4,$5,'Penjualan',$6,$7)`,
        [tenantId, item.product_id, item.quantity, prod.stock_qty, stockAfter, order.id, kasirId]
      );
    }

    if (cust) await CustomerModel.incrementStats(client, cust.id, totalAmount);

    await client.query('COMMIT');
    return { ...order, items: builtItems, customer: cust };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function addStock(tenantId, userId, productId, { qty, note }) {
  const product = await ProductModel.findById(tenantId, productId);
  if (!product) throw new AppError('Produk tidak ditemukan', 'NOT_FOUND', 404);

  const stockBefore = parseFloat(product.stock_qty);
  const stockAfter  = stockBefore + qty;

  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    await client.query(
      'UPDATE products SET stock_qty = $1, updated_at = NOW() WHERE id = $2',
      [stockAfter, productId]
    );
    await client.query(
      `INSERT INTO stock_movements
         (tenant_id, product_id, type, qty, stock_before, stock_after, note, created_by)
       VALUES ($1,$2,'in',$3,$4,$5,$6,$7)`,
      [tenantId, productId, qty, stockBefore, stockAfter, note ?? 'Stok masuk', userId]
    );
    await client.query('COMMIT');
    return { ...product, stock_qty: stockAfter };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function adjustStock(tenantId, userId, productId, { qty, note }) {
  const product = await ProductModel.findById(tenantId, productId);
  if (!product) throw new AppError('Produk tidak ditemukan', 'NOT_FOUND', 404);

  const stockBefore = parseFloat(product.stock_qty);

  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    await client.query(
      'UPDATE products SET stock_qty = $1, updated_at = NOW() WHERE id = $2',
      [qty, productId]
    );
    await client.query(
      `INSERT INTO stock_movements
         (tenant_id, product_id, type, qty, stock_before, stock_after, note, created_by)
       VALUES ($1,$2,'adjustment',$3,$4,$5,$6,$7)`,
      [tenantId, productId, qty - stockBefore, stockBefore, qty, note ?? 'Penyesuaian stok', userId]
    );
    await client.query('COMMIT');
    return { ...product, stock_qty: qty };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getStockMovements(tenantId, { productId, type, limit = 50 } = {}) {
  const conditions = ['sm.tenant_id = $1'];
  const params = [tenantId];
  let i = 2;
  if (productId) { conditions.push(`sm.product_id = $${i++}`); params.push(productId); }
  if (type)      { conditions.push(`sm.type = $${i++}`); params.push(type); }

  const { rows } = await db.query(
    `SELECT sm.*, p.name AS product_name, p.unit, u.name AS created_by_name
     FROM stock_movements sm
     JOIN products p ON p.id = sm.product_id
     LEFT JOIN users u ON u.id = sm.created_by
     WHERE ${conditions.join(' AND ')}
     ORDER BY sm.created_at DESC
     LIMIT $${i}`,
    [...params, limit]
  );
  return rows;
}

module.exports = { checkout, addStock, adjustStock, getStockMovements };
