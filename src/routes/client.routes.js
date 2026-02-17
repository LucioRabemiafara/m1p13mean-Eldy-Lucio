const express = require('express');
const router = express.Router();
const clientController = require('../controllers/client.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { clientOnly } = require('../middleware/role.middleware');
const { ticketValidation, mongoIdValidation, paginationValidation } = require('../middleware/validation.middleware');

// Apply authentication middleware to all routes
router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Client
 *   description: Client endpoints
 */

// Profile routes
/**
 * @swagger
 * /api/client/profile:
 *   get:
 *     summary: Get client profile
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Client profile
 */
router.get('/profile', clientController.getProfile);

/**
 * @swagger
 * /api/client/profile:
 *   put:
 *     summary: Update client profile
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile updated
 */
router.put('/profile', clientController.updateProfile);

// Address routes
/**
 * @swagger
 * /api/client/addresses:
 *   get:
 *     summary: Get all addresses
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of addresses
 */
router.get('/addresses', clientController.getAddresses);

/**
 * @swagger
 * /api/client/addresses:
 *   post:
 *     summary: Add new address
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - label
 *               - street
 *               - city
 *               - zipCode
 *             properties:
 *               label:
 *                 type: string
 *               street:
 *                 type: string
 *               city:
 *                 type: string
 *               zipCode:
 *                 type: string
 *               isDefault:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Address added
 */
router.post('/addresses', clientController.addAddress);

/**
 * @swagger
 * /api/client/addresses/{id}:
 *   put:
 *     summary: Update address
 *     tags: [Client]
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
 *         description: Address updated
 */
router.put('/addresses/:id', clientController.updateAddress);

/**
 * @swagger
 * /api/client/addresses/{id}:
 *   delete:
 *     summary: Delete address
 *     tags: [Client]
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
 *         description: Address deleted
 */
router.delete('/addresses/:id', clientController.deleteAddress);

// Favorites routes
/**
 * @swagger
 * /api/client/favorites:
 *   get:
 *     summary: Get favorites
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of favorite products
 */
router.get('/favorites', clientController.getFavorites);

/**
 * @swagger
 * /api/client/favorites/{productId}:
 *   post:
 *     summary: Add to favorites
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Added to favorites
 */
router.post('/favorites/:productId', mongoIdValidation('productId'), clientController.addToFavorites);

/**
 * @swagger
 * /api/client/favorites/{productId}:
 *   delete:
 *     summary: Remove from favorites
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Removed from favorites
 */
router.delete('/favorites/:productId', mongoIdValidation('productId'), clientController.removeFromFavorites);

// Cart routes
/**
 * @swagger
 * /api/client/cart:
 *   get:
 *     summary: Get cart
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cart contents
 */
router.get('/cart', clientController.getCart);

/**
 * @swagger
 * /api/client/cart:
 *   post:
 *     summary: Add to cart
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - productId
 *             properties:
 *               productId:
 *                 type: string
 *               quantity:
 *                 type: integer
 *                 default: 1
 *               variation:
 *                 type: object
 *     responses:
 *       200:
 *         description: Added to cart
 */
router.post('/cart', clientController.addToCart);

/**
 * @swagger
 * /api/client/cart/{itemId}:
 *   put:
 *     summary: Update cart item
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Cart updated
 */
router.put('/cart/:itemId', clientController.updateCartItem);

/**
 * @swagger
 * /api/client/cart/{itemId}:
 *   delete:
 *     summary: Remove from cart
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Item removed
 */
router.delete('/cart/:itemId', clientController.removeFromCart);

/**
 * @swagger
 * /api/client/cart:
 *   delete:
 *     summary: Clear cart
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cart cleared
 */
router.delete('/cart', clientController.clearCart);

/**
 * @swagger
 * /api/client/cart/promo:
 *   post:
 *     summary: Apply promo code
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *               - shopId
 *             properties:
 *               code:
 *                 type: string
 *               shopId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Promo applied
 */
router.post('/cart/promo', clientController.applyPromoCode);

// Checkout
/**
 * @swagger
 * /api/client/checkout:
 *   post:
 *     summary: Process checkout
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - deliveryMethod
 *               - paymentMethod
 *             properties:
 *               deliveryMethod:
 *                 type: string
 *                 enum: [pickup, delivery]
 *               deliveryAddress:
 *                 type: object
 *               pickupShopId:
 *                 type: string
 *               paymentMethod:
 *                 type: string
 *                 enum: [card, cash, paypal]
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Order created
 */
router.post('/checkout', clientController.checkout);

// Order routes
/**
 * @swagger
 * /api/client/orders:
 *   get:
 *     summary: Get orders
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of orders
 */
router.get('/orders', paginationValidation, clientController.getOrders);

/**
 * @swagger
 * /api/client/orders/{id}:
 *   get:
 *     summary: Get order details
 *     tags: [Client]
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
 *         description: Order details
 */
router.get('/orders/:id', mongoIdValidation(), clientController.getOrder);

/**
 * @swagger
 * /api/client/orders/{id}/cancel:
 *   put:
 *     summary: Cancel order
 *     tags: [Client]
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
 *         description: Order cancelled
 */
router.put('/orders/:id/cancel', mongoIdValidation(), clientController.cancelOrder);

// Ticket routes
/**
 * @swagger
 * /api/client/tickets:
 *   get:
 *     summary: Get tickets
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of tickets
 */
router.get('/tickets', paginationValidation, clientController.getTickets);

/**
 * @swagger
 * /api/client/tickets:
 *   post:
 *     summary: Create ticket
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - subject
 *               - message
 *             properties:
 *               subject:
 *                 type: string
 *               message:
 *                 type: string
 *               category:
 *                 type: string
 *               orderId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Ticket created
 */
router.post('/tickets', ticketValidation.create, clientController.createTicket);

/**
 * @swagger
 * /api/client/tickets/{id}:
 *   get:
 *     summary: Get ticket details
 *     tags: [Client]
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
 *         description: Ticket details
 */
router.get('/tickets/:id', mongoIdValidation(), clientController.getTicket);

/**
 * @swagger
 * /api/client/tickets/{id}/reply:
 *   post:
 *     summary: Reply to ticket
 *     tags: [Client]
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
 *               - message
 *             properties:
 *               message:
 *                 type: string
 *     responses:
 *       200:
 *         description: Reply added
 */
router.post('/tickets/:id/reply', ticketValidation.reply, clientController.replyToTicket);

module.exports = router;
