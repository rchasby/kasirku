const Joi           = require('joi');
const CustomerModel = require('../models/customer.model');
const { AppError }  = require('../middleware/errorHandler');

const schema = Joi.object({
  name:    Joi.string().min(2).max(150).required(),
  phone:   Joi.string().pattern(/^08\d{8,12}$/).required(),
  address: Joi.string().max(300).optional(),
});

function err422(details) {
  return { success: false, error: { code: 'VALIDATION_ERROR', message: details.map(d => d.message).join(', ') } };
}

async function list(req, res, next) {
  try {
    const { search, page, limit } = req.query;
    const result = await CustomerModel.list(req.tenant.id, {
      search,
      page:  page  ? parseInt(page, 10)  : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
    res.json({ success: true, data: result.data, meta: { page: result.page, limit: result.limit, total: result.total } });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const { error, value } = schema.validate(req.body, { abortEarly: false });
    if (error) return res.status(422).json(err422(error.details));

    const existing = await CustomerModel.findByPhone(req.tenant.id, value.phone);
    if (existing) return next(new AppError('Nomor HP sudah terdaftar', 'PHONE_TAKEN', 409));

    // Use findOrCreate pattern with a fake client wrapper
    const db = require('../config/database');
    const client = await db.getClient();
    let cust;
    try {
      cust = await CustomerModel.findOrCreate(client, req.tenant.id, value);
    } finally { client.release(); }

    res.status(201).json({ success: true, data: cust });
  } catch (err) { next(err); }
}

async function get(req, res, next) {
  try {
    const cust = await CustomerModel.findById(req.tenant.id, req.params.id);
    if (!cust) return next(new AppError('Pelanggan tidak ditemukan', 'NOT_FOUND', 404));
    res.json({ success: true, data: cust });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const cust = await CustomerModel.update(req.tenant.id, req.params.id, req.body);
    if (!cust) return next(new AppError('Pelanggan tidak ditemukan', 'NOT_FOUND', 404));
    res.json({ success: true, data: cust });
  } catch (err) { next(err); }
}

async function getOrders(req, res, next) {
  try {
    const orders = await CustomerModel.getOrders(req.tenant.id, req.params.id);
    res.json({ success: true, data: orders });
  } catch (err) { next(err); }
}

module.exports = { list, create, get, update, getOrders };
