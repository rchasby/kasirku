const router = require('express').Router();
const db     = require('../config/database');
const { generateSiteHtml } = require('../utils/siteHtml');

const APP_URL = process.env.APP_URL ?? 'http://localhost:5173';

router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;

    // Fetch tenant + website_config
    const { rows: [tenant] } = await db.query(
      `SELECT t.id, t.name, t.slug, t.phone, t.address, t.city, t.province, t.module_type
       FROM tenants t WHERE t.slug = $1 AND t.status = 'active'`,
      [slug]
    );
    if (!tenant) return res.status(404).send('<h1>Halaman tidak ditemukan</h1>');

    const { rows: [config] } = await db.query(
      'SELECT * FROM website_config WHERE tenant_id = $1',
      [tenant.id]
    );
    if (!config || config.is_published === false) {
      return res.status(404).send('<h1>Website belum dipublikasikan</h1>');
    }

    // Fetch content based on module type
    let services = [];
    let products = [];

    if (tenant.module_type === 'toko') {
      const { rows } = await db.query(
        `SELECT name, price, unit, stock_qty FROM products
         WHERE tenant_id = $1 AND is_active = true
         ORDER BY name LIMIT 24`,
        [tenant.id]
      );
      products = rows;
    } else {
      const { rows } = await db.query(
        `SELECT name, base_price, description FROM services
         WHERE tenant_id = $1 AND is_active = true
         ORDER BY sort_order, name LIMIT 16`,
        [tenant.id]
      );
      services = rows;
    }

    const html = generateSiteHtml({ tenant, config, services, products, appUrl: APP_URL });

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300'); // 5 menit cache
    res.send(html);
  } catch (err) {
    console.error('[site]', err.message);
    res.status(500).send('<h1>Terjadi kesalahan</h1>');
  }
});

module.exports = router;
