const express = require('express');
const router = express.Router();
const shopController = require('../controllers/shop.controller');
const stockController = require('../controllers/stock.controller');
const deliveryController = require('../controllers/delivery.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { shopOwner, approvedShopOnly } = require('../middleware/role.middleware');
const { productValidation, promotionValidation, orderValidation, mongoIdValidation, paginationValidation } = require('../middleware/validation.middleware');
const { uploadSingle, uploadMultiple } = require('../middleware/upload.middleware');

// Apply authentication and shop owner middleware to all routes
router.use(authenticate, shopOwner);

/**
 * @swagger
 * tags:
 *   name: Shop
 *   description: Shop management endpoints
 */

// Dashboard
/**
 * @swagger
 * /api/shop/dashboard:
 *   get:
 *     summary: Get shop dashboard
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [today, week, month, year]
 *     responses:
 *       200:
 *         description: Dashboard data
 */
router.get('/dashboard', shopController.getDashboard);

// Statistics
router.get('/stats', shopController.getStats);

// Profile management
/**
 * @swagger
 * /api/shop/profile:
 *   get:
 *     summary: Get shop profile
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Shop profile
 */
router.get('/profile', shopController.getProfile);

/**
 * @swagger
 * /api/shop/profile:
 *   put:
 *     summary: Update shop profile
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               contact:
 *                 type: object
 *               hours:
 *                 type: array
 *     responses:
 *       200:
 *         description: Profile updated
 */
router.put('/profile', shopController.updateProfile);

// Image upload
router.post('/upload/:type', ...uploadSingle('image'), shopController.uploadImage);

// Product routes (require approved shop)
/**
 * @swagger
 * /api/shop/products:
 *   get:
 *     summary: Get shop products
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: List of products
 */
router.get('/products', paginationValidation, shopController.getProducts);

/**
 * @swagger
 * /api/shop/products/{id}:
 *   get:
 *     summary: Get single product
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Product details
 */
router.get('/products/:id', mongoIdValidation(), shopController.getProduct);

/**
 * @swagger
 * /api/shop/products:
 *   post:
 *     summary: Create a new product
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - basePrice
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               basePrice:
 *                 type: number
 *               stock:
 *                 type: integer
 *               categories:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       201:
 *         description: Product created
 */
router.post('/products', approvedShopOnly, productValidation.create, shopController.createProduct);

/**
 * @swagger
 * /api/shop/products/{id}:
 *   put:
 *     summary: Update a product
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Product updated
 */
router.put('/products/:id', approvedShopOnly, productValidation.update, shopController.updateProduct);

/**
 * @swagger
 * /api/shop/products/{id}:
 *   delete:
 *     summary: Delete a product
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Product deleted
 */
router.delete('/products/:id', mongoIdValidation(), shopController.deleteProduct);

/**
 * @swagger
 * /api/shop/products/{id}/duplicate:
 *   post:
 *     summary: Duplicate a product
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       201:
 *         description: Product duplicated
 */
router.post('/products/:id/duplicate', mongoIdValidation(), shopController.duplicateProduct);

// Product images
router.post('/products/:id/images', mongoIdValidation(), ...uploadMultiple('images', 5), shopController.uploadProductImages);
router.delete('/products/:id/images/:imageIndex', shopController.deleteProductImage);

// Order routes
/**
 * @swagger
 * /api/shop/orders/stats:
 *   get:
 *     summary: Get order statistics (counts by status)
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Order counts by status
 */
router.get('/orders/stats', shopController.getOrderStats);

/**
 * @swagger
 * /api/shop/orders:
 *   get:
 *     summary: Get shop orders
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: List of orders
 */
router.get('/orders', paginationValidation, shopController.getOrders);

/**
 * @swagger
 * /api/shop/orders/{id}:
 *   get:
 *     summary: Get single order
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Order details
 */
router.get('/orders/:id', mongoIdValidation(), shopController.getOrder);

/**
 * @swagger
 * /api/shop/orders/{id}/status:
 *   put:
 *     summary: Update order status
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [confirmed, preparing, ready]
 *               note:
 *                 type: string
 *     responses:
 *       200:
 *         description: Status updated
 */
router.put('/orders/:id/status', mongoIdValidation(), shopController.updateOrderStatus);

/**
 * @swagger
 * /api/shop/orders/{id}/confirm-payment:
 *   put:
 *     summary: Confirm pickup payment (mark as paid at store)
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               paymentMethod:
 *                 type: string
 *                 enum: [cash, card, mobile_money]
 *     responses:
 *       200:
 *         description: Payment confirmed
 */
router.put('/orders/:id/confirm-payment', mongoIdValidation(), shopController.confirmPickupPayment);

// Promotion routes
/**
 * @swagger
 * /api/shop/promotions:
 *   get:
 *     summary: Get shop promotions
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of promotions
 */
router.get('/promotions', paginationValidation, shopController.getPromotions);

/**
 * @swagger
 * /api/shop/promotions:
 *   post:
 *     summary: Create a promotion
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - type
 *               - value
 *               - startDate
 *               - endDate
 *             properties:
 *               code:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [percentage, fixed]
 *               value:
 *                 type: number
 *               startDate:
 *                 type: string
 *                 format: date
 *               endDate:
 *                 type: string
 *                 format: date
 *     responses:
 *       201:
 *         description: Promotion created
 */
router.post('/promotions', approvedShopOnly, promotionValidation.create, shopController.createPromotion);

/**
 * @swagger
 * /api/shop/promotions/{id}:
 *   put:
 *     summary: Update a promotion
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Promotion updated
 */
router.put('/promotions/:id', mongoIdValidation(), shopController.updatePromotion);

/**
 * @swagger
 * /api/shop/promotions/{id}:
 *   delete:
 *     summary: Delete a promotion
 *     tags: [Shop]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Promotion deleted
 */
router.delete('/promotions/:id', mongoIdValidation(), shopController.deletePromotion);

// ==========================================
// STOCK MANAGEMENT ROUTES
// ==========================================

/**
 * @swagger
 * /api/shop/stock/products:
 *   get:
 *     summary: Get products with stock levels
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 */
router.get('/stock/products', paginationValidation, stockController.getProductsWithStock);

/**
 * @swagger
 * /api/shop/stock/products/{id}/movements:
 *   get:
 *     summary: Get stock movements for a product
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 */
router.get('/stock/products/:id/movements', mongoIdValidation(), paginationValidation, stockController.getProductMovements);

/**
 * @swagger
 * /api/shop/stock/products/{id}/adjustment:
 *   post:
 *     summary: Make stock adjustment
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 */
router.post('/stock/products/:id/adjustment', mongoIdValidation(), stockController.makeStockAdjustment);

/**
 * @swagger
 * /api/shop/stock/low-stock:
 *   get:
 *     summary: Get low stock products
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 */
router.get('/stock/low-stock', stockController.getLowStockProducts);

/**
 * @swagger
 * /api/shop/stock/movements:
 *   get:
 *     summary: Get all stock movements
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 */
router.get('/stock/movements', paginationValidation, stockController.getAllMovements);

/**
 * @swagger
 * /api/shop/stock/bulk-update:
 *   post:
 *     summary: Bulk update stock
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 */
router.post('/stock/bulk-update', stockController.bulkUpdateStock);

/**
 * @swagger
 * /api/shop/stock/settings:
 *   get:
 *     summary: Get stock settings
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 */
router.get('/stock/settings', stockController.getStockSettings);

/**
 * @swagger
 * /api/shop/stock/settings:
 *   put:
 *     summary: Update stock settings
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 */
router.put('/stock/settings', stockController.updateStockSettings);

// ==========================================
// DELIVERY MANAGEMENT ROUTES
// ==========================================

/**
 * @swagger
 * /api/shop/delivery/settings:
 *   get:
 *     summary: Get delivery settings
 *     tags: [Delivery]
 *     security:
 *       - bearerAuth: []
 */
router.get('/delivery/settings', deliveryController.getDeliverySettings);

/**
 * @swagger
 * /api/shop/delivery/settings:
 *   put:
 *     summary: Update delivery settings
 *     tags: [Delivery]
 *     security:
 *       - bearerAuth: []
 */
router.put('/delivery/settings', deliveryController.updateDeliverySettings);

/**
 * @swagger
 * /api/shop/delivery/zones:
 *   get:
 *     summary: Get delivery zones
 *     tags: [Delivery]
 *     security:
 *       - bearerAuth: []
 */
router.get('/delivery/zones', deliveryController.getDeliveryZones);

/**
 * @swagger
 * /api/shop/delivery/zones:
 *   post:
 *     summary: Create delivery zone
 *     tags: [Delivery]
 *     security:
 *       - bearerAuth: []
 */
router.post('/delivery/zones', deliveryController.createDeliveryZone);

/**
 * @swagger
 * /api/shop/delivery/zones/{id}:
 *   put:
 *     summary: Update delivery zone
 *     tags: [Delivery]
 *     security:
 *       - bearerAuth: []
 */
router.put('/delivery/zones/:id', mongoIdValidation(), deliveryController.updateDeliveryZone);

/**
 * @swagger
 * /api/shop/delivery/zones/{id}:
 *   delete:
 *     summary: Delete delivery zone
 *     tags: [Delivery]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/delivery/zones/:id', mongoIdValidation(), deliveryController.deleteDeliveryZone);

module.exports = router;
