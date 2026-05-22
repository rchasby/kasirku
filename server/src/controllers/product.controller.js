const Joi            = require('joi');
const ProductModel   = require('../models/product.model');
const CategoryModel  = require('../models/productCategory.model');
const posService     = require('../services/pos.service');
const { AppError }   = require('../middleware/errorHandler');

const productSchema = Joi.object({
  name:        Joi.string().min(1).max(200).required(),
  category_id: Joi.string().uuid().optional().allow(null, ''),
  sku:         Joi.string().max(100).optional().allow(null, ''),
  barcode:     Joi.string().max(100).optional().allow(null, ''),
  price:       Joi.number().min(0).required(),
  unit:        Joi.string().max(30).default('pcs'),
  stock_qty:   Joi.number().min(0).default(0),
  min_stock:   Joi.number().min(0).default(0),
});

const checkoutSchema = Joi.object({
  items: Joi.array().items(Joi.object({
    product_id: Joi.string().uuid().required(),
    qty:        Joi.number().positive().required(),
    notes:      Joi.string().max(200).optional().allow('', null),
  })).min(1).required(),
  payment_method: Joi.string().valid('cash', 'transfer', 'qris').required(),
  note:           Joi.string().max(300).optional().allow('', null),
  discount_type:  Joi.string().valid('fixed', 'percent').optional().allow(null),
  discount_value: Joi.number().min(0).optional().default(0),
  customer:       Joi.object({
    name:    Joi.string().min(2).max(150).required(),
    phone:   Joi.string().pattern(/^08\d{8,12}$/).required(),
    address: Joi.string().max(300).optional(),
  }).optional(),
});

function err422(msg) {
  return { success: false, error: { code: 'VALIDATION_ERROR', message: msg } };
}

// ── Categories ────────────────────────────────────────────────────────────────

async function listCategories(req, res, next) {
  try {
    const rows = await CategoryModel.list(req.tenant.id);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

async function createCategory(req, res, next) {
  try {
    const { name, sort_order } = req.body;
    if (!name) return res.status(422).json(err422('Nama kategori wajib diisi'));
    const row = await CategoryModel.create(req.tenant.id, { name, sort_order });
    res.status(201).json({ success: true, data: row });
  } catch (err) { next(err); }
}

async function updateCategory(req, res, next) {
  try {
    const row = await CategoryModel.update(req.tenant.id, req.params.id, req.body);
    if (!row) return next(new AppError('Kategori tidak ditemukan', 'NOT_FOUND', 404));
    res.json({ success: true, data: row });
  } catch (err) { next(err); }
}

async function deleteCategory(req, res, next) {
  try {
    await CategoryModel.remove(req.tenant.id, req.params.id);
    res.json({ success: true });
  } catch (err) { next(err); }
}

// ── Products ──────────────────────────────────────────────────────────────────

async function listProducts(req, res, next) {
  try {
    const { category_id, search, active } = req.query;
    const rows = await ProductModel.list(req.tenant.id, {
      categoryId: category_id,
      search,
      activeOnly: active === 'true',
    });
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

async function getProduct(req, res, next) {
  try {
    const row = await ProductModel.findById(req.tenant.id, req.params.id);
    if (!row) return next(new AppError('Produk tidak ditemukan', 'NOT_FOUND', 404));
    res.json({ success: true, data: row });
  } catch (err) { next(err); }
}

async function findByBarcode(req, res, next) {
  try {
    const row = await ProductModel.findByBarcode(req.tenant.id, req.params.barcode);
    if (!row) return next(new AppError('Produk tidak ditemukan', 'NOT_FOUND', 404));
    res.json({ success: true, data: row });
  } catch (err) { next(err); }
}

async function createProduct(req, res, next) {
  try {
    const { error, value } = productSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(422).json(err422(error.details.map(d => d.message).join(', ')));
    const row = await ProductModel.create(req.tenant.id, value);
    res.status(201).json({ success: true, data: row });
  } catch (err) { next(err); }
}

async function updateProduct(req, res, next) {
  try {
    const row = await ProductModel.update(req.tenant.id, req.params.id, req.body);
    if (!row) return next(new AppError('Produk tidak ditemukan', 'NOT_FOUND', 404));
    res.json({ success: true, data: row });
  } catch (err) { next(err); }
}

async function deleteProduct(req, res, next) {
  try {
    await ProductModel.remove(req.tenant.id, req.params.id);
    res.json({ success: true });
  } catch (err) { next(err); }
}

async function getLowStock(req, res, next) {
  try {
    const rows = await ProductModel.getLowStock(req.tenant.id);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

// ── Stock management ──────────────────────────────────────────────────────────

async function addStock(req, res, next) {
  try {
    const { qty, note } = req.body;
    if (!qty || qty <= 0) return res.status(422).json(err422('Jumlah stok harus lebih dari 0'));
    const result = await posService.addStock(req.tenant.id, req.user.id, req.params.id, { qty, note });
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
}

async function adjustStock(req, res, next) {
  try {
    const { qty, note } = req.body;
    if (qty === undefined || qty < 0) return res.status(422).json(err422('Jumlah stok tidak valid'));
    const result = await posService.adjustStock(req.tenant.id, req.user.id, req.params.id, { qty, note });
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
}

async function getMovements(req, res, next) {
  try {
    const { product_id, type, limit } = req.query;
    const rows = await posService.getStockMovements(req.tenant.id, {
      productId: product_id,
      type,
      limit: limit ? parseInt(limit) : 100,
    });
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

// ── POS Checkout ──────────────────────────────────────────────────────────────

async function checkout(req, res, next) {
  try {
    const { error, value } = checkoutSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(422).json(err422(error.details.map(d => d.message).join(', ')));
    const result = await posService.checkout(req.tenant.id, req.user.id, value);
    res.status(201).json({ success: true, data: result });
  } catch (err) { next(err); }
}

module.exports = {
  listCategories, createCategory, updateCategory, deleteCategory,
  listProducts, getProduct, findByBarcode, createProduct, updateProduct, deleteProduct, getLowStock,
  addStock, adjustStock, getMovements,
  checkout,
};
