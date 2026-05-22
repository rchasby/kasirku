const Joi         = require('joi');
const authService = require('../services/auth.service');

const registerSchema = Joi.object({
  name:        Joi.string().min(3).max(150).required().messages({ 'any.required': 'Nama usaha wajib diisi' }),
  slug:        Joi.string().pattern(/^[a-z0-9-]+$/).min(3).max(100).optional(),
  module_type: Joi.string().required().messages({ 'any.required': 'Jenis usaha wajib dipilih' }),
  phone:       Joi.string().pattern(/^08\d{8,12}$/).required().messages({ 'string.pattern.base': 'Nomor HP harus diawali 08, 10–14 digit' }),
  password:    Joi.string().min(8).required().messages({ 'string.min': 'Password minimal 8 karakter' }),
});

const loginSchema = Joi.object({
  phone:    Joi.string().required(),
  password: Joi.string().required(),
});

function validationError(details) {
  return {
    success: false,
    error: { code: 'VALIDATION_ERROR', message: details.map(d => d.message).join(', ') },
  };
}

async function register(req, res, next) {
  try {
    const { error, value } = registerSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(422).json(validationError(error.details));
    const result = await authService.register(value);
    res.status(201).json({ success: true, data: result });
  } catch (err) { next(err); }
}

async function login(req, res, next) {
  try {
    const { error, value } = loginSchema.validate(req.body);
    if (error) return res.status(422).json(validationError(error.details));
    const result = await authService.login(value);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
}

async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json(validationError([{ message: 'refreshToken wajib diisi' }]));
    const result = await authService.refresh(refreshToken);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
}

async function logout(req, res, next) {
  try {
    const { refreshToken } = req.body;
    await authService.logout(refreshToken ?? '');
    res.json({ success: true, data: { message: 'Berhasil logout' } });
  } catch (err) { next(err); }
}

async function me(req, res) {
  res.json({ success: true, data: { user: req.user } });
}

module.exports = { register, login, refresh, logout, me };
