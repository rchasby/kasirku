const router = require('express').Router();
const ctrl   = require('../controllers/reseller.controller');
const { authenticate } = require('../middleware/auth');
const { requireRole }  = require('../middleware/role');

router.use(authenticate, requireRole('reseller', 'superadmin'));

router.get('/me',          ctrl.getMe);
router.get('/clients',     ctrl.getClients);
router.get('/commissions', ctrl.getCommissions);

module.exports = router;
