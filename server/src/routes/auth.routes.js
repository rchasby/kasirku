const router      = require('express').Router();
const ctrl        = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const { authLimiter }  = require('../middleware/rateLimiter');

// Public — rate limited
router.post('/register', authLimiter, ctrl.register);
router.post('/login',    authLimiter, ctrl.login);
router.post('/refresh',  authLimiter, ctrl.refresh);
router.post('/logout',   ctrl.logout);

// Protected
router.get('/me', authenticate, ctrl.me);

module.exports = router;
