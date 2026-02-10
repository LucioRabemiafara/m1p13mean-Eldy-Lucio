const express = require('express');
const router = express.Router();
const rentPaymentController = require('../controllers/rentPayment.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { adminOnly, shopOwner } = require('../middleware/role.middleware');
const { uploadMultiple } = require('../middleware/upload.middleware');

/**
 * @swagger
 * tags:
 *   name: RentPayments
 *   description: Rent payment management endpoints
 */

// ========== SHOP ROUTES ==========
const shopRouter = express.Router();
shopRouter.use(authenticate, shopOwner);

/**
 * @swagger
 * /api/shop/rent-payments/statistics:
 *   get:
 *     summary: Get shop payment statistics
 *     tags: [RentPayments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Shop payment statistics
 */
shopRouter.get('/statistics', rentPaymentController.getShopStats);

/**
 * @swagger
 * /api/shop/rent-payments/current-status:
 *   get:
 *     summary: Get current month payment status
 *     tags: [RentPayments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current payment status
 */
shopRouter.get('/current-status', rentPaymentController.getCurrentMonthStatus);

/**
 * @swagger
 * /api/shop/rent-payments:
 *   get:
 *     summary: Get shop payment history
 *     tags: [RentPayments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, validated, rejected, late]
 *     responses:
 *       200:
 *         description: Payment history
 */
shopRouter.get('/', rentPaymentController.getShopPayments);

/**
 * @swagger
 * /api/shop/rent-payments:
 *   post:
 *     summary: Submit a rent payment
 *     tags: [RentPayments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - month
 *               - year
 *               - paymentMethod
 *               - paymentDate
 *             properties:
 *               month:
 *                 type: integer
 *               year:
 *                 type: integer
 *               amount:
 *                 type: number
 *               paymentMethod:
 *                 type: string
 *                 enum: [cash, check, bank_transfer]
 *               paymentDate:
 *                 type: string
 *                 format: date
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Payment submitted
 */
shopRouter.post('/', rentPaymentController.submitPayment);

/**
 * @swagger
 * /api/shop/rent-payments/{id}/proof:
 *   put:
 *     summary: Add payment proof
 *     tags: [RentPayments]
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
 *               files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       200:
 *         description: Proof added
 */
shopRouter.put('/:id/proof', ...uploadMultiple('files', 5), rentPaymentController.addPaymentProof);

// ========== ADMIN ROUTES ==========
const adminRouter = express.Router();
adminRouter.use(authenticate, adminOnly);

/**
 * @swagger
 * /api/admin/rent-payments/statistics:
 *   get:
 *     summary: Get payment statistics
 *     tags: [RentPayments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Payment statistics
 */
adminRouter.get('/statistics', rentPaymentController.getStatistics);

/**
 * @swagger
 * /api/admin/rent-payments/pending:
 *   get:
 *     summary: Get pending payments
 *     tags: [RentPayments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of pending payments
 */
adminRouter.get('/pending', rentPaymentController.getPendingPayments);

/**
 * @swagger
 * /api/admin/rent-payments/late:
 *   get:
 *     summary: Get late payments
 *     tags: [RentPayments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of late payments
 */
adminRouter.get('/late', rentPaymentController.getLatePayments);

/**
 * @swagger
 * /api/admin/rent-payments:
 *   get:
 *     summary: Get all payments
 *     tags: [RentPayments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *       - in: query
 *         name: shopId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of all payments
 */
adminRouter.get('/', rentPaymentController.getAllPayments);

/**
 * @swagger
 * /api/admin/rent-payments/{id}:
 *   get:
 *     summary: Get payment by ID
 *     tags: [RentPayments]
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
 *         description: Payment details
 */
adminRouter.get('/:id', rentPaymentController.getPaymentById);

/**
 * @swagger
 * /api/admin/rent-payments/{id}/validate:
 *   put:
 *     summary: Validate payment
 *     tags: [RentPayments]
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
 *         description: Payment validated
 */
adminRouter.put('/:id/validate', rentPaymentController.validatePayment);

/**
 * @swagger
 * /api/admin/rent-payments/{id}/reject:
 *   put:
 *     summary: Reject payment
 *     tags: [RentPayments]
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
 *               - reason
 *             properties:
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment rejected
 */
adminRouter.put('/:id/reject', rentPaymentController.rejectPayment);

/**
 * @swagger
 * /api/admin/rent-payments/{id}/invoice:
 *   post:
 *     summary: Generate invoice
 *     tags: [RentPayments]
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
 *         description: Invoice generated
 */
adminRouter.post('/:id/invoice', rentPaymentController.generateInvoice);

module.exports = { shopRouter, adminRouter };
