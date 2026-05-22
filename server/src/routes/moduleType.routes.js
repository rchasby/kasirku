const router = require('express').Router();
const ctrl   = require('../controllers/moduleType.controller');
const { authenticate } = require('../middleware/auth');
const { requireRole }  = require('../middleware/role');

// Public — used by register form & tenant create dropdowns
router.get('/', ctrl.listPublic);

// Admin-only CRUD
router.use(authenticate, requireRole('superadmin'));
router.get('/admin',      ctrl.listAdmin);
router.post('/admin',     ctrl.create);
router.get('/admin/:id',  ctrl.getOne);
router.put('/admin/:id',  ctrl.update);
router.delete('/admin/:id', ctrl.remove);

module.exports = router;
