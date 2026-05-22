const router = require('express').Router();
const ctrl   = require('../controllers/kost.controller');
const { authenticate }  = require('../middleware/auth');
const { resolveTenant } = require('../middleware/tenant');
const { requireRole }   = require('../middleware/role');
const { apiLimiter }    = require('../middleware/rateLimiter');

router.use(authenticate, resolveTenant, apiLimiter);

// Stats (owner only)
router.get('/stats', requireRole('owner'), ctrl.invoiceStats);

// Rooms
router.get ('/rooms',         requireRole('owner','kasir'), ctrl.listRooms);
router.get ('/rooms/stats',   requireRole('owner'),         ctrl.roomStats);
router.get ('/rooms/:id',     requireRole('owner','kasir'), ctrl.getRoom);
router.post('/rooms',         requireRole('owner'),         ctrl.createRoom);
router.put ('/rooms/:id',     requireRole('owner'),         ctrl.updateRoom);
router.delete('/rooms/:id',  requireRole('owner'),         ctrl.deleteRoom);

// Residents
router.get ('/residents',                         requireRole('owner','kasir'), ctrl.listResidents);
router.get ('/residents/:id',                     requireRole('owner','kasir'), ctrl.getResident);
router.get ('/residents/:residentId/invoices/unpaid', requireRole('owner','kasir'), ctrl.unpaidByResident);
router.post('/residents',                         requireRole('owner'),         ctrl.createResident);
router.put ('/residents/:id',                     requireRole('owner'),         ctrl.updateResident);
router.post('/residents/:id/checkout',            requireRole('owner'),         ctrl.checkoutResident);

// Invoices
router.get ('/invoices',          requireRole('owner','kasir'), ctrl.listInvoices);
router.get ('/invoices/:id',      requireRole('owner','kasir'), ctrl.getInvoice);
router.post('/invoices',          requireRole('owner'),         ctrl.generateInvoice);
router.post('/invoices/:id/pay',  requireRole('owner','kasir'), ctrl.payInvoice);

module.exports = router;
