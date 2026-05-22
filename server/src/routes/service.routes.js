const router  = require('express').Router();
const ctrl    = require('../controllers/service.controller');
const { authenticate }  = require('../middleware/auth');
const { resolveTenant } = require('../middleware/tenant');
const { requireRole }   = require('../middleware/role');
const { apiLimiter }    = require('../middleware/rateLimiter');

router.use(authenticate, resolveTenant, apiLimiter);

router.get('/',          requireRole('owner', 'kasir'), ctrl.list);
router.post('/',         requireRole('owner'),          ctrl.create);
router.get('/:id',       requireRole('owner', 'kasir'), ctrl.get);
router.put('/:id',       requireRole('owner'),          ctrl.update);
router.delete('/:id',    requireRole('owner'),          ctrl.remove);
router.patch('/reorder', requireRole('owner'),          ctrl.reorder);

module.exports = router;
