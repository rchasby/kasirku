const router     = require('express').Router();
const ctrl       = require('../controllers/website.controller');
const { authenticate }  = require('../middleware/auth');
const { resolveTenant } = require('../middleware/tenant');
const { requireRole }   = require('../middleware/role');

router.use(authenticate, resolveTenant, requireRole('owner', 'superadmin'));

router.get('/',  ctrl.getConfig);
router.put('/',  ctrl.updateConfig);

module.exports = router;
