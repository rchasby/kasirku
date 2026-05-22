const router = require('express').Router();
const ctrl   = require('../controllers/tenant.controller');
const { authenticate }  = require('../middleware/auth');
const { resolveTenant } = require('../middleware/tenant');
const { requireRole }   = require('../middleware/role');
const { apiLimiter }    = require('../middleware/rateLimiter');

router.use(authenticate, resolveTenant, apiLimiter);

router.get('/me',          ctrl.getMe);
router.put('/me',          requireRole('owner'), ctrl.update);
router.get('/stats',       requireRole('owner'), ctrl.getStats);
router.get('/staff',       requireRole('owner'), ctrl.listStaff);
router.post('/staff',      requireRole('owner'), ctrl.createStaff);
router.patch('/staff/:id',       requireRole('owner'), ctrl.updateStaff);
router.get('/notifications',    requireRole('owner'), ctrl.getNotificationsLog);

module.exports = router;
