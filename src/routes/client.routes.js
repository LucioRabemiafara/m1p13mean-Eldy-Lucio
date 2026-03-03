const express = require('express');
const router = express.Router();
const clientController = require('../controllers/client.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { clientOnly } = require('../middleware/role.middleware');
const { ticketValidation, mongoIdValidation, paginationValidation } = require('../middleware/validation.middleware');


router.use(authenticate);
router.get('/profile', clientController.getProfile);
router.put('/profile', clientController.updateProfile);
router.get('/addresses', clientController.getAddresses);
router.post('/addresses', clientController.addAddress);
router.put('/addresses/:id', clientController.updateAddress);
router.delete('/addresses/:id', clientController.deleteAddress);
router.get('/favorites', clientController.getFavorites);
router.post('/favorites/:productId', mongoIdValidation('productId'), clientController.addToFavorites);
router.delete('/favorites/:productId', mongoIdValidation('productId'), clientController.removeFromFavorites);
router.get('/cart', clientController.getCart);
router.post('/cart', clientController.addToCart);
router.put('/cart/:itemId', clientController.updateCartItem);
router.delete('/cart/:itemId', clientController.removeFromCart);
router.delete('/cart', clientController.clearCart);
router.post('/cart/promo', clientController.applyPromoCode);
router.post('/checkout', clientController.checkout);
router.get('/orders', paginationValidation, clientController.getOrders);
router.get('/orders/:id', mongoIdValidation(), clientController.getOrder);
router.put('/orders/:id/cancel', mongoIdValidation(), clientController.cancelOrder);
router.get('/tickets', paginationValidation, clientController.getTickets);
router.post('/tickets', ticketValidation.create, clientController.createTicket);
router.get('/tickets/:id', mongoIdValidation(), clientController.getTicket);
router.post('/tickets/:id/reply', ticketValidation.reply, clientController.replyToTicket);

module.exports = router;
