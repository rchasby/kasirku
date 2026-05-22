const router  = require('express').Router();
const ctrl    = require('../controllers/order.controller');
const { authenticate }  = require('../middleware/auth');
const { resolveTenant } = require('../middleware/tenant');
const { requireRole }   = require('../middleware/role');
const { apiLimiter }    = require('../middleware/rateLimiter');

// Public — no auth
router.get('/track/:token', ctrl.track);

// Protected — all routes below require auth + tenant
router.use(authenticate, resolveTenant, apiLimiter);

router.get('/',    requireRole('owner', 'kasir'), ctrl.list);
router.post('/',   requireRole('owner', 'kasir'), ctrl.create);
router.get('/:id', requireRole('owner', 'kasir'), ctrl.get);

router.patch('/:id/status',  requireRole('owner', 'kasir'), ctrl.updateStatus);
router.patch('/:id/payment', requireRole('owner', 'kasir'), ctrl.recordPayment);
router.delete('/:id',        requireRole('owner'),          ctrl.cancel);

module.exports = router;
