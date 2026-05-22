const router = require('express').Router();
const ctrl   = require('../controllers/report.controller');
const { authenticate }  = require('../middleware/auth');
const { resolveTenant } = require('../middleware/tenant');
const { requireRole }   = require('../middleware/role');
const { apiLimiter }    = require('../middleware/rateLimiter');

router.use(authenticate, resolveTenant, apiLimiter, requireRole('owner'));

router.get('/summary',         ctrl.summary);
router.get('/services',        ctrl.services);
router.get('/products',        ctrl.products);
router.get('/daily',           ctrl.daily);
router.get('/export',          ctrl.exportExcel);
router.get('/export/products', ctrl.exportProducts);
router.get('/export/stock',    ctrl.exportStock);

module.exports = router;
