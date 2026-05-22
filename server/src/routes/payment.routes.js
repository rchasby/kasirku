const router = require('express').Router();
const ctrl   = require('../controllers/payment.controller');
const { authenticate }  = require('../middleware/auth');
const { resolveTenant } = require('../middleware/tenant');
const { requireRole }   = require('../middleware/role');

// Webhook: public, no auth (Midtrans posts here)
router.post('/webhook', ctrl.webhook);

// Protected owner routes
router.use(authenticate, resolveTenant, requireRole('owner'));
router.get('/invoices',           ctrl.getInvoices);
router.post('/invoices/:id/pay',  ctrl.createPayment);

module.exports = router;
