const router = require('express').Router();
const ctrl   = require('../controllers/product.controller');
const { authenticate }  = require('../middleware/auth');
const { resolveTenant } = require('../middleware/tenant');
const { requireRole }   = require('../middleware/role');
const { apiLimiter }    = require('../middleware/rateLimiter');

router.use(authenticate, resolveTenant, apiLimiter);

// Categories (owner only)
router.get('/categories',         requireRole('owner', 'kasir'), ctrl.listCategories);
router.post('/categories',        requireRole('owner'), ctrl.createCategory);
router.put('/categories/:id',     requireRole('owner'), ctrl.updateCategory);
router.delete('/categories/:id',  requireRole('owner'), ctrl.deleteCategory);

// Static routes BEFORE /:id to avoid param capture
router.get('/low-stock',          requireRole('owner'), ctrl.getLowStock);
router.get('/barcode/:barcode',   requireRole('owner', 'kasir'), ctrl.findByBarcode);
router.get('/stock/movements',    requireRole('owner'), ctrl.getMovements);
router.post('/pos/checkout',      requireRole('owner', 'kasir'), ctrl.checkout);

// Products CRUD
router.get('/',      requireRole('owner', 'kasir'), ctrl.listProducts);
router.post('/',     requireRole('owner'),          ctrl.createProduct);
router.get('/:id',   requireRole('owner', 'kasir'), ctrl.getProduct);
router.put('/:id',   requireRole('owner'),          ctrl.updateProduct);
router.delete('/:id',requireRole('owner'),          ctrl.deleteProduct);

// Stock per product
router.post('/:id/stock/add',    requireRole('owner'), ctrl.addStock);
router.post('/:id/stock/adjust', requireRole('owner'), ctrl.adjustStock);

module.exports = router;
