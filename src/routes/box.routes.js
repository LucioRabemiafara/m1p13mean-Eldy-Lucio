const express = require('express');
const router = express.Router();
const boxController = require('../controllers/box.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { adminOnly } = require('../middleware/role.middleware');
const { uploadMultiple } = require('../middleware/upload.middleware');


router.use(authenticate, adminOnly);
router.get('/statistics', boxController.getStatistics);
router.get('/available', boxController.getAvailableBoxes);
router.get('/', boxController.getAllBoxes);
router.get('/:id', boxController.getBoxById);
router.post('/', boxController.createBox);
router.put('/:id', boxController.updateBox);
router.delete('/:id', boxController.deleteBox);
router.post('/:id/images', ...uploadMultiple('images', 10), boxController.uploadImages);
router.delete('/:id/images/:imageIndex', boxController.removeImage);
router.put('/:id/availability', boxController.updateAvailability);
router.put('/:id/rent', boxController.updateRent);
router.put('/:id/assign', boxController.assignToShop);
router.put('/:id/unassign', boxController.unassignFromShop);

module.exports = router;
