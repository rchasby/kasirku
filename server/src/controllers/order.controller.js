const Joi          = require('joi');
const orderService = require('../services/order.service');

const customerSchema = Joi.object({
  name:    Joi.string().min(2).max(150).required(),
  phone:   Joi.string().pattern(/^08\d{8,12}$/).required(),
  address: Joi.string().max(300).optional(),
});

const itemSchema = Joi.object({
  service_id: Joi.string().uuid().required(),
  quantity:   Joi.number().positive().required(),
  notes:      Joi.string().max(200).optional(),
});

const createSchema = Joi.object({
  customer:       customerSchema.optional(),
  items:          Joi.array().items(itemSchema).min(1).required(),
  notes:          Joi.string().max(500).optional(),
  metadata:       Joi.object().optional(),
  scheduled_at:   Joi.string().isoDate().optional(),
  discount_type:  Joi.string().valid('fixed', 'percent').optional().allow(null),
  discount_value: Joi.number().min(0).optional().default(0),
});

const statusSchema = Joi.object({
  status: Joi.string().required(),
  note:   Joi.string().max(300).optional(),
});

function err422(details) {
  return { success: false, error: { code: 'VALIDATION_ERROR', message: details.map(d => d.message).join(', ') } };
}

async function list(req, res, next) {
  try {
    const { status, from, to, kasir_id, page, limit } = req.query;
    const result = await orderService.listOrders(req.tenant.id, {
      status, from, to, kasir_id,
      page:  page  ? parseInt(page, 10)  : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
    res.json({ success: true, data: result.data, meta: { page: result.page, limit: result.limit, total: result.total } });
  } catch (err) { next(err); }
}

async function get(req, res, next) {
  try {
    const order = await orderService.getOrder(req.tenant.id, req.params.id);
    res.json({ success: true, data: order });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const { error, value } = createSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(422).json(err422(error.details));

    const order = await orderService.createOrder(
      req.tenant.id,
      req.tenant.module_type,
      req.user.id,
      value
    );
    res.status(201).json({ success: true, data: order });
  } catch (err) { next(err); }
}

async function updateStatus(req, res, next) {
  try {
    const { error, value } = statusSchema.validate(req.body);
    if (error) return res.status(422).json(err422(error.details));

    const log = await orderService.updateStatus(
      req.tenant.id,
      req.tenant.module_type,
      req.params.id,
      req.user.id,
      value
    );
    res.json({ success: true, data: log });
  } catch (err) { next(err); }
}

const paymentSchema = Joi.object({
  payment_method: Joi.string().valid('cash', 'transfer', 'qris').required(),
  paid_amount:    Joi.number().positive().optional(),
});

async function recordPayment(req, res, next) {
  try {
    const { error, value } = paymentSchema.validate(req.body);
    if (error) return res.status(422).json(err422(error.details));

    const order = await orderService.recordPayment(
      req.tenant.id,
      req.params.id,
      req.user.id,
      value
    );
    res.json({ success: true, data: order });
  } catch (err) { next(err); }
}

async function cancel(req, res, next) {
  try {
    const log = await orderService.cancelOrder(req.tenant.id, req.params.id, req.user.id);
    res.json({ success: true, data: log });
  } catch (err) { next(err); }
}

async function track(req, res, next) {
  try {
    const order = await orderService.trackByToken(req.params.token);
    res.json({ success: true, data: order });
  } catch (err) { next(err); }
}

module.exports = { list, get, create, updateStatus, recordPayment, cancel, track };
