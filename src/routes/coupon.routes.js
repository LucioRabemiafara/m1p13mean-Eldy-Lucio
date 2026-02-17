const express = require('express');
const router = express.Router();
const couponController = require('../controllers/coupon.controller');
const { authenticate, optionalAuth } = require('../middleware/auth.middleware');
const { adminOnly, shopOwner } = require('../middleware/role.middleware');

/**
 * @swagger
 * tags:
 *   name: Coupons
 *   description: Coupon management endpoints
 */

// ========== PUBLIC ROUTES ==========
const publicRouter = express.Router();

/**
 * @swagger
 * /api/coupons/public:
 *   get:
 *     summary: Get public coupons
 *     tags: [Coupons]
 *     parameters:
 *       - in: query
 *         name: shopId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of public coupons
 */
publicRouter.get('/public', couponController.getPublicCoupons);

/**
 * @swagger
 * /api/coupons/flash:
 *   get:
 *     summary: Get active flash promotions
 *     tags: [Coupons]
 *     parameters:
 *       - in: query
 *         name: shopId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of flash promotions
 */
publicRouter.get('/flash', couponController.getFlashPromotions);

/**
 * @swagger
 * /api/coupons/validate:
 *   post:
 *     summary: Validate coupon code
 *     tags: [Coupons]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *               - subtotal
 *             properties:
 *               code:
 *                 type: string
 *               shopId:
 *                 type: string
 *               subtotal:
 *                 type: number
 *               items:
 *                 type: array
 *     responses:
 *       200:
 *         description: Coupon validation result
 */
publicRouter.post('/validate', optionalAuth, couponController.validateCoupon);

// ========== SHOP ROUTES ==========
const shopRouter = express.Router();
shopRouter.use(authenticate, shopOwner);

/**
 * @swagger
 * /api/shop/coupons/statistics:
 *   get:
 *     summary: Get coupon statistics
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Coupon statistics
 */
shopRouter.get('/statistics', couponController.getShopCouponStats);

/**
 * @swagger
 * /api/shop/coupons:
 *   get:
 *     summary: Get shop coupons
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: includeExpired
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of coupons
 */
shopRouter.get('/', couponController.getShopCoupons);

/**
 * @swagger
 * /api/shop/coupons/{id}:
 *   get:
 *     summary: Get coupon by ID
 *     tags: [Coupons]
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
 *         description: Coupon details
 */
shopRouter.get('/:id', couponController.getCouponById);

/**
 * @swagger
 * /api/shop/coupons:
 *   post:
 *     summary: Create a coupon
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *               - type
 *               - value
 *               - validity
 *             properties:
 *               code:
 *                 type: string
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [percentage, fixed_amount, free_shipping]
 *               value:
 *                 type: number
 *               conditions:
 *                 type: object
 *               validity:
 *                 type: object
 *                 properties:
 *                   startDate:
 *                     type: string
 *                     format: date
 *                   endDate:
 *                     type: string
 *                     format: date
 *                   isFlashPromotion:
 *                     type: boolean
 *                   flashStartTime:
 *                     type: string
 *                   flashEndTime:
 *                     type: string
 *     responses:
 *       201:
 *         description: Coupon created
 */
shopRouter.post('/', couponController.createCoupon);

/**
 * @swagger
 * /api/shop/coupons/{id}:
 *   put:
 *     summary: Update coupon
 *     tags: [Coupons]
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
 *     responses:
 *       200:
 *         description: Coupon updated
 */
shopRouter.put('/:id', couponController.updateCoupon);

/**
 * @swagger
 * /api/shop/coupons/{id}/toggle:
 *   put:
 *     summary: Toggle coupon status
 *     tags: [Coupons]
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
 *         description: Status toggled
 */
shopRouter.put('/:id/toggle', couponController.toggleStatus);

/**
 * @swagger
 * /api/shop/coupons/{id}:
 *   delete:
 *     summary: Delete coupon
 *     tags: [Coupons]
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
 *         description: Coupon deleted
 */
shopRouter.delete('/:id', couponController.deleteCoupon);

// ========== ADMIN ROUTES ==========
const adminRouter = express.Router();
adminRouter.use(authenticate, adminOnly);

/**
 * @swagger
 * /api/admin/coupons/statistics:
 *   get:
 *     summary: Get global coupon statistics
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Global coupon statistics
 */
adminRouter.get('/statistics', couponController.getGlobalCouponStats);

/**
 * @swagger
 * /api/admin/coupons:
 *   get:
 *     summary: Get all coupons
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: shopId
 *         schema:
 *           type: string
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of all coupons
 */
adminRouter.get('/', couponController.getAllCoupons);

/**
 * @swagger
 * /api/admin/coupons:
 *   post:
 *     summary: Create platform coupon
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *               - type
 *               - value
 *               - validity
 *             properties:
 *               code:
 *                 type: string
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [percentage, fixed_amount, free_shipping]
 *               value:
 *                 type: number
 *               conditions:
 *                 type: object
 *               validity:
 *                 type: object
 *     responses:
 *       201:
 *         description: Platform coupon created
 */
adminRouter.post('/', couponController.createPlatformCoupon);

module.exports = { publicRouter, shopRouter, adminRouter };
