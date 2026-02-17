const express = require('express');
const router = express.Router();
const sellerController = require('../controllers/seller.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { shopOwner } = require('../middleware/role.middleware');
const { uploadSingle } = require('../middleware/upload.middleware');

// Apply authentication and shop owner middleware to all routes
router.use(authenticate, shopOwner);

/**
 * @swagger
 * tags:
 *   name: Sellers
 *   description: Seller management endpoints (Shop Owner)
 */

/**
 * @swagger
 * /api/shop/sellers/statistics:
 *   get:
 *     summary: Get seller statistics
 *     tags: [Sellers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Seller statistics
 */
router.get('/statistics', sellerController.getStatistics);

/**
 * @swagger
 * /api/shop/sellers/top-performers:
 *   get:
 *     summary: Get top performers
 *     tags: [Sellers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of top performers
 */
router.get('/top-performers', sellerController.getTopPerformers);

/**
 * @swagger
 * /api/shop/sellers/by-permission/{permission}:
 *   get:
 *     summary: Get sellers by permission
 *     tags: [Sellers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: permission
 *         required: true
 *         schema:
 *           type: string
 *           enum: [sales, stock, cashRegister, orders, customers, reports]
 *     responses:
 *       200:
 *         description: List of sellers with permission
 */
router.get('/by-permission/:permission', sellerController.getByPermission);

/**
 * @swagger
 * /api/shop/sellers:
 *   get:
 *     summary: Get all sellers
 *     tags: [Sellers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, on_leave]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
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
 *         description: List of sellers
 */
router.get('/', sellerController.getSellers);

/**
 * @swagger
 * /api/shop/sellers/{id}:
 *   get:
 *     summary: Get seller by ID
 *     tags: [Sellers]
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
 *         description: Seller details
 */
router.get('/:id', sellerController.getSellerById);

/**
 * @swagger
 * /api/shop/sellers:
 *   post:
 *     summary: Create a new seller
 *     tags: [Sellers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - firstName
 *               - lastName
 *               - email
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               permissions:
 *                 type: object
 *               schedule:
 *                 type: object
 *               hiredAt:
 *                 type: string
 *                 format: date
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Seller created
 */
router.post('/', sellerController.createSeller);

/**
 * @swagger
 * /api/shop/sellers/{id}:
 *   put:
 *     summary: Update seller
 *     tags: [Sellers]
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
 *         description: Seller updated
 */
router.put('/:id', sellerController.updateSeller);

/**
 * @swagger
 * /api/shop/sellers/{id}/permissions:
 *   put:
 *     summary: Update seller permissions
 *     tags: [Sellers]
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
 *             properties:
 *               permissions:
 *                 type: object
 *     responses:
 *       200:
 *         description: Permissions updated
 */
router.put('/:id/permissions', sellerController.updatePermissions);

/**
 * @swagger
 * /api/shop/sellers/{id}/status:
 *   put:
 *     summary: Update seller status
 *     tags: [Sellers]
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
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [active, inactive, on_leave]
 *     responses:
 *       200:
 *         description: Status updated
 */
router.put('/:id/status', sellerController.updateStatus);

/**
 * @swagger
 * /api/shop/sellers/{id}/avatar:
 *   post:
 *     summary: Upload seller avatar
 *     tags: [Sellers]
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
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               avatar:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Avatar uploaded
 */
router.post('/:id/avatar', ...uploadSingle('avatar'), sellerController.uploadAvatar);

/**
 * @swagger
 * /api/shop/sellers/{id}/sale:
 *   post:
 *     summary: Record a sale for seller
 *     tags: [Sellers]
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
 *             properties:
 *               orderTotal:
 *                 type: number
 *     responses:
 *       200:
 *         description: Sale recorded
 */
router.post('/:id/sale', sellerController.recordSale);

/**
 * @swagger
 * /api/shop/sellers/{id}:
 *   delete:
 *     summary: Delete seller
 *     tags: [Sellers]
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
 *         description: Seller deleted
 */
router.delete('/:id', sellerController.deleteSeller);

module.exports = router;
