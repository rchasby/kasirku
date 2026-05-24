const Joi = require('joi');

const schema = Joi.object({
  NODE_ENV:              Joi.string().valid('development', 'production', 'test').default('development'),
  PORT:                  Joi.number().default(4000),
  DATABASE_URL:          Joi.string().uri().required(),
  REDIS_URL:             Joi.string().uri().required(),
  JWT_ACCESS_SECRET:     Joi.string().min(32).required(),
  JWT_REFRESH_SECRET:    Joi.string().min(32).required(),
  JWT_ACCESS_EXPIRES:    Joi.string().default('15m'),
  JWT_REFRESH_EXPIRES:   Joi.string().default('30d'),
  FONNTE_API_KEY:        Joi.string().optional().allow(''),
  ADMIN_PHONE:           Joi.string().optional().allow(''),
  MIDTRANS_SERVER_KEY:   Joi.string().optional().allow(''),
  MIDTRANS_CLIENT_KEY:   Joi.string().optional().allow(''),
  MIDTRANS_IS_PRODUCTION:Joi.boolean().default(false),
  R2_ACCOUNT_ID:         Joi.string().optional().allow(''),
  R2_ACCESS_KEY_ID:      Joi.string().optional().allow(''),
  R2_SECRET_ACCESS_KEY:  Joi.string().optional().allow(''),
  R2_BUCKET_NAME:        Joi.string().optional().allow(''),
  R2_PUBLIC_URL:         Joi.string().optional().allow(''),
  BREVO_API_KEY:         Joi.string().optional().allow(''),
  EMAIL_FROM:            Joi.string().email().default('noreply@kasirku.id'),
  EMAIL_FROM_NAME:       Joi.string().default('KasirKu'),
  SENTRY_DSN:            Joi.string().optional().allow(''),
}).unknown(true);

const { error, value } = schema.validate(process.env);

if (error) {
  process.stderr.write(`\n[FATAL] Environment validation failed:\n${error.message}\n\n`);
  process.exit(1);
}

module.exports = value;
