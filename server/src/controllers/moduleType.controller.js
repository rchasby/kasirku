const Joi   = require('joi');
const Model = require('../models/moduleType.model');
const { AppError } = require('../middleware/errorHandler');

// ── Public: list active module types (used by register form, tenant create) ───

async function listPublic(req, res, next) {
  try {
    const types = await Model.list({ activeOnly: true });
    res.json({ success: true, data: types });
  } catch (err) { next(err); }
}

// ── Admin: list all (including inactive) ─────────────────────────────────────

async function listAdmin(req, res, next) {
  try {
    const types = await Model.list({ activeOnly: false });
    res.json({ success: true, data: types });
  } catch (err) { next(err); }
}

// ── Admin: single ─────────────────────────────────────────────────────────────

async function getOne(req, res, next) {
  try {
    const mt = await Model.findById(req.params.id);
    if (!mt) return next(new AppError('Jenis usaha tidak ditemukan', 'NOT_FOUND', 404));
    res.json({ success: true, data: mt });
  } catch (err) { next(err); }
}

// ── Admin: create ─────────────────────────────────────────────────────────────

const createSchema = Joi.object({
  slug:             Joi.string().pattern(/^[a-z0-9_]+$/).min(2).max(50).required()
                       .messages({ 'string.pattern.base': 'Slug hanya huruf kecil, angka, underscore' }),
  label:            Joi.string().min(2).max(100).required(),
  icon:             Joi.string().max(10).optional().allow(''),
  description:      Joi.string().max(500).optional().allow(''),
  order_statuses:   Joi.array().items(Joi.string().min(1)).min(2).required()
                       .messages({ 'array.min': 'Minimal 2 tahap status order' }),
  pricing_types:    Joi.array().items(Joi.string().valid('per_kg','per_item','flat','per_hour')).min(1).required(),
  default_services: Joi.array().items(Joi.object({
    name:             Joi.string().required(),
    pricing_type:     Joi.string().valid('per_kg','per_item','flat','per_hour').required(),
    base_price:       Joi.number().min(0).required(),
    unit_label:       Joi.string().optional().allow(null, ''),
    duration_minutes: Joi.number().integer().positive().optional().allow(null),
  })).optional().default([]),
  sort_order: Joi.number().integer().min(0).default(0),
});

async function create(req, res, next) {
  try {
    const { error, value } = createSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(422).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: error.details.map(d => d.message).join(', ') },
    });

    const existing = await Model.findBySlug(value.slug);
    if (existing) return next(new AppError('Slug sudah digunakan', 'SLUG_TAKEN', 409));

    const mt = await Model.create(value);
    res.status(201).json({ success: true, data: mt });
  } catch (err) { next(err); }
}

// ── Admin: update ─────────────────────────────────────────────────────────────

const updateSchema = Joi.object({
  label:            Joi.string().min(2).max(100).optional(),
  icon:             Joi.string().max(10).optional().allow(''),
  description:      Joi.string().max(500).optional().allow(''),
  order_statuses:   Joi.array().items(Joi.string().min(1)).min(2).optional(),
  pricing_types:    Joi.array().items(Joi.string().valid('per_kg','per_item','flat','per_hour')).min(1).optional(),
  default_services: Joi.array().items(Joi.object({
    name:             Joi.string().required(),
    pricing_type:     Joi.string().valid('per_kg','per_item','flat','per_hour').required(),
    base_price:       Joi.number().min(0).required(),
    unit_label:       Joi.string().optional().allow(null, ''),
    duration_minutes: Joi.number().integer().positive().optional().allow(null),
  })).optional(),
  is_active:  Joi.boolean().optional(),
  sort_order: Joi.number().integer().min(0).optional(),
}).min(1);

async function update(req, res, next) {
  try {
    const { error, value } = updateSchema.validate(req.body);
    if (error) return res.status(422).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: error.details.map(d => d.message).join(', ') },
    });

    const mt = await Model.update(req.params.id, value);
    if (!mt) return next(new AppError('Jenis usaha tidak ditemukan', 'NOT_FOUND', 404));
    res.json({ success: true, data: mt });
  } catch (err) { next(err); }
}

// ── Admin: delete ─────────────────────────────────────────────────────────────

async function remove(req, res, next) {
  try {
    const result = await Model.remove(req.params.id);
    if (result.reason === 'not_found') return next(new AppError('Jenis usaha tidak ditemukan', 'NOT_FOUND', 404));
    if (result.reason === 'in_use') {
      return res.status(409).json({
        success: false,
        error: { code: 'MODULE_TYPE_IN_USE', message: `Tidak bisa dihapus — digunakan oleh ${result.count} tenant. Nonaktifkan saja.` },
      });
    }
    res.json({ success: true, data: { deleted: true } });
  } catch (err) { next(err); }
}

module.exports = { listPublic, listAdmin, getOne, create, update, remove };
