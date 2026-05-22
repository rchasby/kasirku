const Joi            = require('joi');
const ServiceModel   = require('../models/service.model');
const { AppError }   = require('../middleware/errorHandler');

const createSchema = Joi.object({
  name:             Joi.string().min(2).max(150).required(),
  description:      Joi.string().max(500).optional(),
  pricing_type:     Joi.string().valid('per_kg', 'per_item', 'flat', 'per_hour').required(),
  base_price:       Joi.number().min(0).required(),
  unit_label:       Joi.string().max(30).optional(),
  duration_minutes: Joi.number().integer().min(1).optional(),
  sort_order:       Joi.number().integer().min(0).optional(),
});

const updateSchema = createSchema.fork(
  ['name', 'pricing_type', 'base_price'],
  field => field.optional()
).keys({ is_active: Joi.boolean().optional() });

const reorderSchema = Joi.array().items(
  Joi.object({ id: Joi.string().uuid().required(), sort_order: Joi.number().integer().required() })
).min(1);

function err422(details) {
  return { success: false, error: { code: 'VALIDATION_ERROR', message: details.map(d => d.message).join(', ') } };
}

async function list(req, res, next) {
  try {
    const { all } = req.query;
    const services = await ServiceModel.list(req.tenant.id, { activeOnly: all !== 'true' });
    res.json({ success: true, data: services });
  } catch (err) { next(err); }
}

async function get(req, res, next) {
  try {
    const svc = await ServiceModel.findById(req.tenant.id, req.params.id);
    if (!svc) return next(new AppError('Layanan tidak ditemukan', 'NOT_FOUND', 404));
    res.json({ success: true, data: svc });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const { error, value } = createSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(422).json(err422(error.details));
    const svc = await ServiceModel.create(req.tenant.id, value);
    res.status(201).json({ success: true, data: svc });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const { error, value } = updateSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(422).json(err422(error.details));
    const svc = await ServiceModel.update(req.tenant.id, req.params.id, value);
    if (!svc) return next(new AppError('Layanan tidak ditemukan', 'NOT_FOUND', 404));
    res.json({ success: true, data: svc });
  } catch (err) { next(err); }
}

async function remove(req, res, next) {
  try {
    const deleted = await ServiceModel.softDelete(req.tenant.id, req.params.id);
    if (!deleted) return next(new AppError('Layanan tidak ditemukan', 'NOT_FOUND', 404));
    res.json({ success: true, data: { message: 'Layanan dihapus' } });
  } catch (err) { next(err); }
}

async function reorder(req, res, next) {
  try {
    const { error, value } = reorderSchema.validate(req.body);
    if (error) return res.status(422).json(err422(error.details));
    await ServiceModel.reorder(req.tenant.id, value);
    res.json({ success: true, data: { message: 'Urutan diperbarui' } });
  } catch (err) { next(err); }
}

module.exports = { list, get, create, update, remove, reorder };
