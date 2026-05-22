const router          = require('express').Router();
const authRoutes      = require('./auth.routes');
const orderRoutes     = require('./order.routes');
const serviceRoutes   = require('./service.routes');
const tenantRoutes    = require('./tenant.routes');
const customerRoutes  = require('./customer.routes');
const reportRoutes    = require('./report.routes');
const adminRoutes     = require('./admin.routes');
const paymentRoutes   = require('./payment.routes');
const resellerRoutes    = require('./reseller.routes');
const moduleTypeRoutes  = require('./moduleType.routes');
const websiteRoutes     = require('./website.routes');
const productRoutes     = require('./product.routes');
const kostRoutes        = require('./kost.routes');

router.use('/auth',         authRoutes);
router.use('/orders',    orderRoutes);
router.use('/services',  serviceRoutes);
router.use('/tenant',    tenantRoutes);
router.use('/customers', customerRoutes);
router.use('/reports',   reportRoutes);
router.use('/admin',        adminRoutes);
router.use('/payment',      paymentRoutes);
router.use('/reseller',     resellerRoutes);
router.use('/module-types', moduleTypeRoutes);
router.use('/website',      websiteRoutes);
router.use('/products',     productRoutes);
router.use('/kost',         kostRoutes);

router.get('/', (req, res) => res.json({ success: true, data: { api: 'KasirKu API', version: '1.0.0' } }));

module.exports = router;
