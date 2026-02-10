const express = require('express');
const router = express.Router();
const shopRequestController = require('../controllers/shopRequest.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { adminOnly, shopOwner } = require('../middleware/role.middleware');
const { uploadMultiple } = require('../middleware/upload.middleware');

/**
 * @swagger
 * tags:
 *   name: ShopRequests
 *   description: Shop request management endpoints
 */

// ========== SHOP ROUTES ==========
const shopRouter = express.Router();
shopRouter.use(authenticate, shopOwner);

/**
 * @swagger
 * /api/shop/requests:
 *   get:
 *     summary: Get shop requests
 *     tags: [ShopRequests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [box_change, problem_report, termination]
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of requests
 */
shopRouter.get('/', shopRequestController.getShopRequests);

/**
 * @swagger
 * /api/shop/requests/{id}:
 *   get:
 *     summary: Get request by ID
 *     tags: [ShopRequests]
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
 *         description: Request details
 */
shopRouter.get('/:id', shopRequestController.getShopRequestById);

/**
 * @swagger
 * /api/shop/requests/box-change:
 *   post:
 *     summary: Create box change request
 *     tags: [ShopRequests]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - requestedBoxId
 *             properties:
 *               requestedBoxId:
 *                 type: string
 *               reason:
 *                 type: string
 *               preferredMoveDate:
 *                 type: string
 *                 format: date
 *     responses:
 *       201:
 *         description: Request created
 */
shopRouter.post('/box-change', shopRequestController.createBoxChangeRequest);

/**
 * @swagger
 * /api/shop/requests/problem:
 *   post:
 *     summary: Create problem report
 *     tags: [ShopRequests]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - problemType
 *               - description
 *             properties:
 *               problemType:
 *                 type: string
 *                 enum: [electricity, plumbing, ac_heating, security, pests, other]
 *               description:
 *                 type: string
 *               urgency:
 *                 type: string
 *                 enum: [low, medium, urgent, critical]
 *               photos:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       201:
 *         description: Problem reported
 */
shopRouter.post('/problem', ...uploadMultiple('photos', 5), shopRequestController.createProblemReport);

/**
 * @swagger
 * /api/shop/requests/termination:
 *   post:
 *     summary: Create termination request
 *     tags: [ShopRequests]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - departureDate
 *             properties:
 *               departureDate:
 *                 type: string
 *                 format: date
 *               reason:
 *                 type: string
 *     responses:
 *       201:
 *         description: Termination request created
 */
shopRouter.post('/termination', shopRequestController.createTerminationRequest);

/**
 * @swagger
 * /api/shop/requests/{id}/cancel:
 *   put:
 *     summary: Cancel request
 *     tags: [ShopRequests]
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
 *         description: Request cancelled
 */
shopRouter.put('/:id/cancel', shopRequestController.cancelRequest);

// ========== ADMIN ROUTES ==========
const adminRouter = express.Router();
adminRouter.use(authenticate, adminOnly);

/**
 * @swagger
 * /api/admin/shop-requests/statistics:
 *   get:
 *     summary: Get request statistics
 *     tags: [ShopRequests]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Request statistics
 */
adminRouter.get('/statistics', shopRequestController.getStatistics);

/**
 * @swagger
 * /api/admin/shop-requests/pending:
 *   get:
 *     summary: Get pending requests
 *     tags: [ShopRequests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of pending requests
 */
adminRouter.get('/pending', shopRequestController.getPendingRequests);

/**
 * @swagger
 * /api/admin/shop-requests/urgent:
 *   get:
 *     summary: Get urgent problems
 *     tags: [ShopRequests]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of urgent problems
 */
adminRouter.get('/urgent', shopRequestController.getUrgentProblems);

/**
 * @swagger
 * /api/admin/shop-requests:
 *   get:
 *     summary: Get all requests
 *     tags: [ShopRequests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: shopId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of all requests
 */
adminRouter.get('/', shopRequestController.getAllRequests);

/**
 * @swagger
 * /api/admin/shop-requests/{id}:
 *   get:
 *     summary: Get request by ID
 *     tags: [ShopRequests]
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
 *         description: Request details
 */
adminRouter.get('/:id', shopRequestController.getRequestById);

/**
 * @swagger
 * /api/admin/shop-requests/{id}/approve:
 *   put:
 *     summary: Approve request
 *     tags: [ShopRequests]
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
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Request approved
 */
adminRouter.put('/:id/approve', shopRequestController.approveRequest);

/**
 * @swagger
 * /api/admin/shop-requests/{id}/reject:
 *   put:
 *     summary: Reject request
 *     tags: [ShopRequests]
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
 *         description: Request rejected
 */
adminRouter.put('/:id/reject', shopRequestController.rejectRequest);

/**
 * @swagger
 * /api/admin/shop-requests/{id}/complete:
 *   put:
 *     summary: Complete request
 *     tags: [ShopRequests]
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
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Request completed
 */
adminRouter.put('/:id/complete', shopRequestController.completeRequest);

/**
 * @swagger
 * /api/admin/shop-requests/{id}/status:
 *   put:
 *     summary: Update request status
 *     tags: [ShopRequests]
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
 *               note:
 *                 type: string
 *     responses:
 *       200:
 *         description: Status updated
 */
adminRouter.put('/:id/status', shopRequestController.updateStatus);

module.exports = { shopRouter, adminRouter };
