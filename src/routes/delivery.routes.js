const express = require('express');
const router = express.Router();
const deliveryController = require('../controllers/delivery.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { shopOwner } = require('../middleware/role.middleware');
const { mongoIdValidation } = require('../middleware/validation.middleware');

/**
 * @swagger
 * tags:
 *   name: Delivery
 *   description: Delivery zone management endpoints
 */

// ==========================================
// PUBLIC ROUTES (for clients)
// ==========================================

/**
 * @swagger
 * /api/delivery/calculate:
 *   post:
 *     summary: Calculate delivery fee for an address
 *     tags: [Delivery]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - shopIds
 *             properties:
 *               shopIds:
 *                 type: array
 *                 items:
 *                   type: string
 *               postalCode:
 *                 type: string
 *               city:
 *                 type: string
 *               coordinates:
 *                 type: object
 *                 properties:
 *                   lat:
 *                     type: number
 *                   lng:
 *                     type: number
 *     responses:
 *       200:
 *         description: Delivery fee calculated
 */
router.post('/calculate', deliveryController.calculateDeliveryFee);

/**
 * @swagger
 * /api/delivery/shops/{shopId}/zones:
 *   get:
 *     summary: Get delivery zones for a shop
 *     tags: [Delivery]
 *     parameters:
 *       - in: path
 *         name: shopId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Shop delivery zones
 */
router.get('/shops/:shopId/zones', mongoIdValidation('shopId'), deliveryController.getShopDeliveryZones);

module.exports = router;
