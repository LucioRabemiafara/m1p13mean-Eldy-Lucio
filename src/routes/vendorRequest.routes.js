const express = require('express');
const router = express.Router();
const vendorRequestController = require('../controllers/vendorRequest.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { clientOnly } = require('../middleware/role.middleware');
const { mongoIdValidation } = require('../middleware/validation.middleware');
const { uploadVendorDocuments, uploadMultiple } = require('../middleware/upload.middleware');
router.use(authenticate);
router.post('/',
  clientOnly,
  ...uploadVendorDocuments(),
  vendorRequestController.createRequest
);
router.get('/my', vendorRequestController.getMyRequest);
router.get('/:id', mongoIdValidation(), vendorRequestController.getRequest);
router.post('/:id/message',
  mongoIdValidation(),
  ...uploadMultiple('attachments', 5),
  vendorRequestController.addMessage
);
router.post('/:id/documents',
  mongoIdValidation(),
  ...uploadMultiple('documents', 5),
  vendorRequestController.uploadDocuments
);
router.delete('/:id', mongoIdValidation(), vendorRequestController.cancelRequest);
module.exports = router;