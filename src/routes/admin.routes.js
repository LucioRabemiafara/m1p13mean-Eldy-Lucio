const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const vendorRequestController = require('../controllers/vendorRequest.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { adminOnly } = require('../middleware/role.middleware');
const { categoryValidation, mongoIdValidation, paginationValidation } = require('../middleware/validation.middleware');
const { uploadSingle } = require('../middleware/upload.middleware');

// Apply authentication and admin-only middleware to all routes
router.use(authenticate, adminOnly);

/**
 * @swagger
 * tags:
 *   name: Admin
 *   description: Admin management endpoints
 */

/**
 * @swagger
 * /api/admin/dashboard:
 *   get:
 *     summary: Get admin dashboard data
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [today, week, month, year]
 *         description: Time period for statistics
 *     responses:
 *       200:
 *         description: Dashboard data
 */
router.get('/dashboard', adminController.getDashboard);

// Shop management routes
/**
 * @swagger
 * /api/admin/shops:
 *   get:
 *     summary: Get all shops
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, approved, suspended, rejected]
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
 *         description: List of shops
 */
router.get('/shops', paginationValidation, adminController.getShops);

/**
 * @swagger
 * /api/admin/shops/{id}:
 *   get:
 *     summary: Get shop by ID
 *     tags: [Admin]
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
 *         description: Shop details
 *       404:
 *         description: Shop not found
 */
router.get('/shops/:id', mongoIdValidation(), adminController.getShop);

/**
 * @swagger
 * /api/admin/shops/{id}/status:
 *   put:
 *     summary: Update shop status
 *     tags: [Admin]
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
 *                 enum: [approved, suspended, rejected]
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Status updated
 */
router.put('/shops/:id/status', mongoIdValidation(), adminController.updateShopStatus);

// Category management routes
/**
 * @swagger
 * /api/admin/categories:
 *   get:
 *     summary: Get all categories
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: tree
 *         schema:
 *           type: boolean
 *         description: Return as tree structure
 *     responses:
 *       200:
 *         description: List of categories
 */
router.get('/categories', adminController.getCategories);

/**
 * @swagger
 * /api/admin/categories:
 *   post:
 *     summary: Create a new category
 *     tags: [Admin]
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
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               parentId:
 *                 type: string
 *               order:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Category created
 */
router.post('/categories', categoryValidation.create, adminController.createCategory);

/**
 * @swagger
 * /api/admin/categories/{id}:
 *   put:
 *     summary: Update a category
 *     tags: [Admin]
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
 *         description: Category updated
 */
router.put('/categories/:id', mongoIdValidation(), adminController.updateCategory);

/**
 * @swagger
 * /api/admin/categories/{id}:
 *   delete:
 *     summary: Delete a category
 *     tags: [Admin]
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
 *         description: Category deleted
 */
router.delete('/categories/:id', mongoIdValidation(), adminController.deleteCategory);

// Category image upload
router.post('/categories/:id/image', mongoIdValidation(), ...uploadSingle('category'), async (req, res) => {
  try {
    const Category = require('../models/Category');
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { image: `/uploads/categories/${req.file.filename}` },
      { new: true }
    );

    res.json({
      success: true,
      data: { category }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors du téléchargement de l\'image.'
    });
  }
});

// Ticket management routes
/**
 * @swagger
 * /api/admin/tickets:
 *   get:
 *     summary: Get all tickets
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of tickets
 */
router.get('/tickets', paginationValidation, adminController.getTickets);

/**
 * @swagger
 * /api/admin/tickets/{id}:
 *   put:
 *     summary: Update a ticket
 *     tags: [Admin]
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
 *         description: Ticket updated
 */
router.put('/tickets/:id', mongoIdValidation(), adminController.updateTicket);

// Settings routes
/**
 * @swagger
 * /api/admin/settings:
 *   get:
 *     summary: Get platform settings
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Platform settings
 */
router.get('/settings', adminController.getSettings);

/**
 * @swagger
 * /api/admin/settings:
 *   put:
 *     summary: Update platform settings
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Settings updated
 */
router.put('/settings', adminController.updateSettings);

// Transaction routes
/**
 * @swagger
 * /api/admin/transactions:
 *   get:
 *     summary: Get all transactions
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of transactions
 */
router.get('/transactions', paginationValidation, adminController.getTransactions);

// User management routes
/**
 * @swagger
 * /api/admin/users:
 *   get:
 *     summary: Get all users
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of users
 */
router.get('/users', paginationValidation, adminController.getUsers);

/**
 * @swagger
 * /api/admin/users/{id}/status:
 *   put:
 *     summary: Update user status
 *     tags: [Admin]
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
 *         description: Status updated
 */
router.put('/users/:id/status', mongoIdValidation(), adminController.updateUserStatus);

/**
 * @swagger
 * /api/admin/users/{id}/promote-to-vendor:
 *   post:
 *     summary: Promote a client user to vendor (create shop and optionally assign box)
 *     tags: [Admin]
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
 *               shopName:
 *                 type: string
 *               boxId:
 *                 type: string
 *               categoryId:
 *                 type: string
 *     responses:
 *       201:
 *         description: User promoted to vendor
 */
router.post('/users/:id/promote-to-vendor', mongoIdValidation(), adminController.promoteToVendor);

// Vendor request management routes
/**
 * @swagger
 * /api/admin/vendor-requests:
 *   get:
 *     summary: Get all vendor requests
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, under_review, documents_requested, approved, rejected]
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
 *         description: List of vendor requests
 */
router.get('/vendor-requests', paginationValidation, vendorRequestController.getAllRequests);

/**
 * @swagger
 * /api/admin/vendor-requests/stats:
 *   get:
 *     summary: Get vendor request statistics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Vendor request statistics
 */
router.get('/vendor-requests/stats', vendorRequestController.getRequestStats);

/**
 * @swagger
 * /api/admin/vendor-requests/{id}:
 *   get:
 *     summary: Get vendor request by ID
 *     tags: [Admin]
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
 *         description: Vendor request details
 *       404:
 *         description: Request not found
 */
router.get('/vendor-requests/:id', mongoIdValidation(), vendorRequestController.getRequestAdmin);

/**
 * @swagger
 * /api/admin/vendor-requests/{id}/status:
 *   put:
 *     summary: Update vendor request status
 *     tags: [Admin]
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
 *                 enum: [under_review, documents_requested, approved, rejected]
 *               note:
 *                 type: string
 *               message:
 *                 type: string
 *     responses:
 *       200:
 *         description: Status updated
 */
router.put('/vendor-requests/:id/status', mongoIdValidation(), vendorRequestController.updateRequestStatus);

/**
 * @swagger
 * /api/admin/vendor-requests/{id}/message:
 *   post:
 *     summary: Send message to vendor request
 *     tags: [Admin]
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
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *     responses:
 *       200:
 *         description: Message sent
 */
router.post('/vendor-requests/:id/message', mongoIdValidation(), vendorRequestController.addMessageAdmin);

/**
 * @swagger
 * /api/admin/vendor-requests/{id}/assign:
 *   put:
 *     summary: Assign vendor request to admin
 *     tags: [Admin]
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
 *               adminId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Request assigned
 */
router.put('/vendor-requests/:id/assign', mongoIdValidation(), vendorRequestController.assignRequest);

module.exports = router;
