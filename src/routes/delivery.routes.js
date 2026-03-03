const express = require('express');
const router = express.Router();
const deliveryController = require('../controllers/delivery.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { shopOwner } = require('../middleware/role.middleware');
const { mongoIdValidation } = require('../middleware/validation.middleware');
router.post('/calculate', deliveryController.calculateDeliveryFee);
router.get('/shops/:shopId/zones', mongoIdValidation('shopId'), deliveryController.getShopDeliveryZones);
module.exports = router;