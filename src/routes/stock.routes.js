const express = require('express');
const router = express.Router();
const stockController = require('../controllers/stock.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { shopOwner } = require('../middleware/role.middleware');
const { mongoIdValidation, paginationValidation } = require('../middleware/validation.middleware');

// Apply authentication and shop owner middleware to all routes
router.use(authenticate, shopOwner);

/**
 * @swagger
 * tags:
 *   name: Stock
 *   description: Stock management endpoints
 */

/**
 * @swagger
 * /api/shop/stock/products:
 *   get:
 *     summary: Get products with stock levels
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: filter
 *         schema:
 *           type: string
 *           enum: [in_stock, low_stock, out_of_stock]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of products with stock
 */
router.get('/products', paginationValidation, stockController.getProductsWithStock);

/**
 * @swagger
 * /api/shop/stock/products/{id}/movements:
 *   get:
 *     summary: Get stock movements for a product
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: variationId
 *         schema:
 *           type: string
 *       - in: query
 *         name: optionId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Stock movement history
 */
router.get('/products/:id/movements', mongoIdValidation(), paginationValidation, stockController.getProductMovements);

/**
 * @swagger
 * /api/shop/stock/products/{id}/adjustment:
 *   post:
 *     summary: Make stock adjustment
 *     tags: [Stock]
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
 *               - newStock
 *               - reason
 *             properties:
 *               newStock:
 *                 type: number
 *               reason:
 *                 type: string
 *               note:
 *                 type: string
 *               variationId:
 *                 type: string
 *               optionId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Stock adjusted
 */
router.post('/products/:id/adjustment', mongoIdValidation(), stockController.makeStockAdjustment);

/**
 * @swagger
 * /api/shop/stock/low-stock:
 *   get:
 *     summary: Get low stock and out of stock products
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of low stock items
 */
router.get('/low-stock', stockController.getLowStockProducts);

/**
 * @swagger
 * /api/shop/stock/movements:
 *   get:
 *     summary: Get all recent stock movements
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [in, out, adjustment, return, order, initial]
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
 *         description: List of movements
 */
router.get('/movements', paginationValidation, stockController.getAllMovements);

/**
 * @swagger
 * /api/shop/stock/bulk-update:
 *   post:
 *     summary: Bulk update stock
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - updates
 *             properties:
 *               updates:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     productId:
 *                       type: string
 *                     variationId:
 *                       type: string
 *                     optionId:
 *                       type: string
 *                     newStock:
 *                       type: number
 *               reason:
 *                 type: string
 *               note:
 *                 type: string
 *     responses:
 *       200:
 *         description: Stock updated
 */
router.post('/bulk-update', stockController.bulkUpdateStock);

/**
 * @swagger
 * /api/shop/stock/settings:
 *   get:
 *     summary: Get stock settings
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Stock settings
 */
router.get('/settings', stockController.getStockSettings);

/**
 * @swagger
 * /api/shop/stock/settings:
 *   put:
 *     summary: Update stock settings
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               lowStockThreshold:
 *                 type: number
 *               enableLowStockAlerts:
 *                 type: boolean
 *               trackMovements:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Settings updated
 */
router.put('/settings', stockController.updateStockSettings);

module.exports = router;
