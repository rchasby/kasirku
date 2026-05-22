const router = require('express').Router();
const ctrl   = require('../controllers/admin.controller');
const { authenticate } = require('../middleware/auth');
const { requireRole }  = require('../middleware/role');

// All admin routes: authenticated superadmin only, no tenant resolution needed
router.use(authenticate, requireRole('superadmin'));

router.get('/stats',           ctrl.getStats);
router.get('/tenants',         ctrl.listTenants);
router.post('/tenants',        ctrl.createTenant);
router.get('/tenants/:id',     ctrl.getTenant);
router.patch('/tenants/:id',   ctrl.updateTenant);
router.get('/resellers',       ctrl.listResellers);
router.post('/resellers',      ctrl.createReseller);

module.exports = router;
