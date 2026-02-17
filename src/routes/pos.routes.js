const express = require('express');
const router = express.Router();
const posController = require('../controllers/pos.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { shopOwner } = require('../middleware/role.middleware');
const { mongoIdValidation, paginationValidation } = require('../middleware/validation.middleware');

// Apply authentication and shop owner middleware to all routes
router.use(authenticate, shopOwner);

/**
 * @swagger
 * tags:
 *   name: POS
 *   description: Point of Sale endpoints for in-store sales
 */

/**
 * @swagger
 * /api/shop/pos/products:
 *   get:
 *     summary: Search products for POS
 *     tags: [POS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by name, SKU, or barcode
 *       - in: query
 *         name: barcode
 *         schema:
 *           type: string
 *         description: Exact barcode match
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category ID
 *     responses:
 *       200:
 *         description: List of products formatted for POS
 */
router.get('/products', posController.searchProducts);

/**
 * @swagger
 * /api/shop/pos/orders:
 *   post:
 *     summary: Create a POS order (in-store sale)
 *     tags: [POS]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - items
 *               - paymentMethod
 *             properties:
 *               items:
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
 *                     quantity:
 *                       type: number
 *               paymentMethod:
 *                 type: string
 *                 enum: [cash, card]
 *               customerName:
 *                 type: string
 *               customerPhone:
 *                 type: string
 *               cashReceived:
 *                 type: number
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Order created
 */
router.post('/orders', posController.createPosOrder);

/**
 * @swagger
 * /api/shop/pos/orders:
 *   get:
 *     summary: Get POS orders history
 *     tags: [POS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *         description: List of POS orders
 */
router.get('/orders', paginationValidation, posController.getPosOrders);

/**
 * @swagger
 * /api/shop/pos/summary:
 *   get:
 *     summary: Get daily POS summary
 *     tags: [POS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *         description: Date for summary (defaults to today)
 *     responses:
 *       200:
 *         description: Daily summary statistics
 */
router.get('/summary', posController.getDailySummary);

/**
 * @swagger
 * /api/shop/pos/orders/{id}:
 *   get:
 *     summary: Get single POS order (for receipt)
 *     tags: [POS]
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
 *         description: Order details with shop info
 */
router.get('/orders/:id', mongoIdValidation(), posController.getPosOrder);

module.exports = router;
