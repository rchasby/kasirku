const router = require('express').Router();
const ctrl   = require('../controllers/customer.controller');
const { authenticate }  = require('../middleware/auth');
const { resolveTenant } = require('../middleware/tenant');
const { requireRole }   = require('../middleware/role');
const { apiLimiter }    = require('../middleware/rateLimiter');

router.use(authenticate, resolveTenant, apiLimiter);

router.get('/',        requireRole('owner', 'kasir'), ctrl.list);
router.post('/',       requireRole('owner', 'kasir'), ctrl.create);
router.get('/:id',     requireRole('owner', 'kasir'), ctrl.get);
router.put('/:id',     requireRole('owner'),          ctrl.update);
router.get('/:id/orders', requireRole('owner', 'kasir'), ctrl.getOrders);

module.exports = router;
