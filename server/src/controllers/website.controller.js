const Joi = require('joi');
const db  = require('../config/database');

const configSchema = Joi.object({
  tagline:         Joi.string().max(200).optional().allow('', null),
  about_text:      Joi.string().max(2000).optional().allow('', null),
  operating_hours: Joi.object().optional().allow(null),
  social_links:    Joi.object({
    instagram: Joi.string().optional().allow('', null),
    tiktok:    Joi.string().optional().allow('', null),
    facebook:  Joi.string().optional().allow('', null),
    whatsapp:  Joi.string().optional().allow('', null),
  }).optional().allow(null),
  seo_title:       Joi.string().max(160).optional().allow('', null),
  seo_description: Joi.string().max(320).optional().allow('', null),
  is_published:    Joi.boolean().optional(),
});

async function getConfig(req, res, next) {
  try {
    const { rows } = await db.query(
      'SELECT * FROM website_config WHERE tenant_id = $1',
      [req.tenant.id]
    );

    if (!rows.length) {
      // Auto-create default config on first access
      const { rows: [created] } = await db.query(
        `INSERT INTO website_config (tenant_id, tagline, about_text, operating_hours, social_links)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [
          req.tenant.id,
          `${req.tenant.name} — melayani dengan sepenuh hati`,
          null,
          JSON.stringify({ senin: '08:00–21:00', selasa: '08:00–21:00', rabu: '08:00–21:00', kamis: '08:00–21:00', jumat: '08:00–21:00', sabtu: '08:00–21:00', minggu: '09:00–18:00' }),
          JSON.stringify({ instagram: '', tiktok: '', facebook: '', whatsapp: req.tenant.phone ?? '' }),
        ]
      );
      return res.json({ success: true, data: created });
    }

    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
}

async function updateConfig(req, res, next) {
  try {
    const { error, value } = configSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(422).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: error.details.map(d => d.message).join(', ') },
    });

    const allowed = ['tagline', 'about_text', 'operating_hours', 'social_links', 'seo_title', 'seo_description', 'is_published'];
    const updates = Object.entries(value)
      .filter(([k]) => allowed.includes(k))
      .map(([k, v]) => [k, typeof v === 'object' && v !== null ? JSON.stringify(v) : v]);

    if (!updates.length) {
      const { rows } = await db.query('SELECT * FROM website_config WHERE tenant_id = $1', [req.tenant.id]);
      return res.json({ success: true, data: rows[0] ?? null });
    }

    const setClauses = updates.map(([k], i) => `${k} = $${i + 2}`).join(', ');
    const vals = [req.tenant.id, ...updates.map(([, v]) => v)];

    const { rows } = await db.query(
      `INSERT INTO website_config (tenant_id, ${updates.map(([k]) => k).join(', ')})
       VALUES ($1, ${updates.map((_, i) => `$${i + 2}`).join(', ')})
       ON CONFLICT (tenant_id) DO UPDATE
       SET ${setClauses}, updated_at = NOW()
       RETURNING *`,
      vals
    );
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
}

module.exports = { getConfig, updateConfig };
