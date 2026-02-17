const express = require('express');
const router = express.Router();
const boxController = require('../controllers/box.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { adminOnly } = require('../middleware/role.middleware');
const { uploadMultiple } = require('../middleware/upload.middleware');

// Apply authentication and admin middleware to all routes
router.use(authenticate, adminOnly);

/**
 * @swagger
 * tags:
 *   name: Boxes
 *   description: Box management endpoints (Admin only)
 */

/**
 * @swagger
 * /api/admin/boxes/statistics:
 *   get:
 *     summary: Get box statistics
 *     tags: [Boxes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Box statistics
 */
router.get('/statistics', boxController.getStatistics);

/**
 * @swagger
 * /api/admin/boxes/available:
 *   get:
 *     summary: Get available boxes
 *     tags: [Boxes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of available boxes
 */
router.get('/available', boxController.getAvailableBoxes);

/**
 * @swagger
 * /api/admin/boxes:
 *   get:
 *     summary: Get all boxes
 *     tags: [Boxes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [usable, not_usable]
 *       - in: query
 *         name: floor
 *         schema:
 *           type: string
 *       - in: query
 *         name: zone
 *         schema:
 *           type: string
 *       - in: query
 *         name: occupied
 *         schema:
 *           type: boolean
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
 *         description: List of boxes
 */
router.get('/', boxController.getAllBoxes);

/**
 * @swagger
 * /api/admin/boxes/{id}:
 *   get:
 *     summary: Get box by ID
 *     tags: [Boxes]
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
 *         description: Box details
 *       404:
 *         description: Box not found
 */
router.get('/:id', boxController.getBoxById);

/**
 * @swagger
 * /api/admin/boxes:
 *   post:
 *     summary: Create a new box
 *     tags: [Boxes]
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
 *               - currentRent
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               equipment:
 *                 type: array
 *                 items:
 *                   type: string
 *               location:
 *                 type: object
 *               dimensions:
 *                 type: object
 *               currentRent:
 *                 type: object
 *     responses:
 *       201:
 *         description: Box created
 */
router.post('/', boxController.createBox);

/**
 * @swagger
 * /api/admin/boxes/{id}:
 *   put:
 *     summary: Update a box
 *     tags: [Boxes]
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
 *         description: Box updated
 */
router.put('/:id', boxController.updateBox);

/**
 * @swagger
 * /api/admin/boxes/{id}:
 *   delete:
 *     summary: Delete a box
 *     tags: [Boxes]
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
 *         description: Box deleted
 */
router.delete('/:id', boxController.deleteBox);

/**
 * @swagger
 * /api/admin/boxes/{id}/images:
 *   post:
 *     summary: Upload images to box gallery
 *     tags: [Boxes]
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
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       200:
 *         description: Images uploaded
 */
router.post('/:id/images', ...uploadMultiple('images', 10), boxController.uploadImages);

/**
 * @swagger
 * /api/admin/boxes/{id}/images/{imageIndex}:
 *   delete:
 *     summary: Remove image from gallery
 *     tags: [Boxes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: imageIndex
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Image removed
 */
router.delete('/:id/images/:imageIndex', boxController.removeImage);

/**
 * @swagger
 * /api/admin/boxes/{id}/availability:
 *   put:
 *     summary: Update box availability
 *     tags: [Boxes]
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
 *                 enum: [usable, not_usable]
 *               reason:
 *                 type: string
 *               reasonDetails:
 *                 type: string
 *               note:
 *                 type: string
 *     responses:
 *       200:
 *         description: Availability updated
 */
router.put('/:id/availability', boxController.updateAvailability);

/**
 * @swagger
 * /api/admin/boxes/{id}/rent:
 *   put:
 *     summary: Update box rent
 *     tags: [Boxes]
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
 *               amount:
 *                 type: number
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Rent updated
 */
router.put('/:id/rent', boxController.updateRent);

/**
 * @swagger
 * /api/admin/boxes/{id}/assign:
 *   put:
 *     summary: Assign box to a shop
 *     tags: [Boxes]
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
 *               shopId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Box assigned
 */
router.put('/:id/assign', boxController.assignToShop);

/**
 * @swagger
 * /api/admin/boxes/{id}/unassign:
 *   put:
 *     summary: Unassign box from shop
 *     tags: [Boxes]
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
 *         description: Box unassigned
 */
router.put('/:id/unassign', boxController.unassignFromShop);

module.exports = router;
