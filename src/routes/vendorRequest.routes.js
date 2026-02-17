const express = require('express');
const router = express.Router();
const vendorRequestController = require('../controllers/vendorRequest.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { clientOnly } = require('../middleware/role.middleware');
const { mongoIdValidation } = require('../middleware/validation.middleware');
const { uploadVendorDocuments, uploadMultiple } = require('../middleware/upload.middleware');

// All routes require authentication
router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: VendorRequests
 *   description: Vendor request management for clients
 */

/**
 * @swagger
 * /api/vendor-requests:
 *   post:
 *     summary: Submit a vendor request
 *     tags: [VendorRequests]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - shopInfo.name
 *               - professionalContact.phone
 *               - businessInfo.registrationNumber
 *               - commercialAddress.street
 *               - commercialAddress.city
 *               - commercialAddress.zipCode
 *             properties:
 *               shopInfo.name:
 *                 type: string
 *               shopInfo.description:
 *                 type: string
 *               shopInfo.category:
 *                 type: string
 *               professionalContact.phone:
 *                 type: string
 *               professionalContact.email:
 *                 type: string
 *               businessInfo.registrationNumber:
 *                 type: string
 *               businessInfo.registrationType:
 *                 type: string
 *                 enum: [siret, rc, other]
 *               commercialAddress.street:
 *                 type: string
 *               commercialAddress.city:
 *                 type: string
 *               commercialAddress.zipCode:
 *                 type: string
 *               idDocument:
 *                 type: string
 *                 format: binary
 *               businessDocument:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Request submitted successfully
 *       400:
 *         description: Validation error or pending request exists
 */
router.post('/',
  clientOnly,
  ...uploadVendorDocuments(),
  vendorRequestController.createRequest
);

/**
 * @swagger
 * /api/vendor-requests/my:
 *   get:
 *     summary: Get current user's vendor request
 *     tags: [VendorRequests]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Vendor request details
 *       404:
 *         description: No request found
 */
router.get('/my', vendorRequestController.getMyRequest);

/**
 * @swagger
 * /api/vendor-requests/{id}:
 *   get:
 *     summary: Get vendor request by ID
 *     tags: [VendorRequests]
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
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Request not found
 */
router.get('/:id', mongoIdValidation(), vendorRequestController.getRequest);

/**
 * @swagger
 * /api/vendor-requests/{id}/message:
 *   post:
 *     summary: Add message to vendor request
 *     tags: [VendorRequests]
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
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *               attachments:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       200:
 *         description: Message sent
 */
router.post('/:id/message',
  mongoIdValidation(),
  ...uploadMultiple('attachments', 5),
  vendorRequestController.addMessage
);

/**
 * @swagger
 * /api/vendor-requests/{id}/documents:
 *   post:
 *     summary: Upload additional documents
 *     tags: [VendorRequests]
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
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               documents:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *               label:
 *                 type: string
 *     responses:
 *       200:
 *         description: Documents uploaded
 */
router.post('/:id/documents',
  mongoIdValidation(),
  ...uploadMultiple('documents', 5),
  vendorRequestController.uploadDocuments
);

/**
 * @swagger
 * /api/vendor-requests/{id}:
 *   delete:
 *     summary: Cancel/withdraw vendor request
 *     tags: [VendorRequests]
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
 *       400:
 *         description: Can only cancel pending requests
 */
router.delete('/:id', mongoIdValidation(), vendorRequestController.cancelRequest);

module.exports = router;
