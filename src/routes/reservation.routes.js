const express = require('express');
const router = express.Router();
const reservationController = require('../controllers/reservation.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { shopOwner, clientOnly } = require('../middleware/role.middleware');

/**
 * @swagger
 * tags:
 *   name: Reservations
 *   description: Reservation management endpoints
 */

// ========== CLIENT ROUTES ==========
const clientRouter = express.Router();
clientRouter.use(authenticate, clientOnly);

/**
 * @swagger
 * /api/client/reservations:
 *   get:
 *     summary: Get user reservations
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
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
 *         description: List of reservations
 */
clientRouter.get('/', reservationController.getUserReservations);

/**
 * @swagger
 * /api/client/reservations/{id}:
 *   get:
 *     summary: Get reservation by ID
 *     tags: [Reservations]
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
 *         description: Reservation details
 */
clientRouter.get('/:id', reservationController.getUserReservationById);

/**
 * @swagger
 * /api/client/reservations:
 *   post:
 *     summary: Create a reservation
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - shopId
 *               - items
 *               - type
 *               - scheduledDate
 *             properties:
 *               shopId:
 *                 type: string
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     productId:
 *                       type: string
 *                     quantity:
 *                       type: integer
 *                     variationId:
 *                       type: string
 *                     optionId:
 *                       type: string
 *               type:
 *                 type: string
 *                 enum: [pay_at_pickup, paid_in_advance]
 *               scheduledDate:
 *                 type: string
 *                 format: date-time
 *               scheduledTimeSlot:
 *                 type: object
 *               customerNote:
 *                 type: string
 *               couponCode:
 *                 type: string
 *     responses:
 *       201:
 *         description: Reservation created
 */
clientRouter.post('/', reservationController.createReservation);

/**
 * @swagger
 * /api/client/reservations/{id}/cancel:
 *   put:
 *     summary: Cancel reservation
 *     tags: [Reservations]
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
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Reservation cancelled
 */
clientRouter.put('/:id/cancel', reservationController.cancelUserReservation);

// ========== SHOP ROUTES ==========
const shopRouter = express.Router();
shopRouter.use(authenticate, shopOwner);

/**
 * @swagger
 * /api/shop/reservations/statistics:
 *   get:
 *     summary: Get reservation statistics
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [today, week, month, year]
 *     responses:
 *       200:
 *         description: Reservation statistics
 */
shopRouter.get('/statistics', reservationController.getStatistics);

/**
 * @swagger
 * /api/shop/reservations/today:
 *   get:
 *     summary: Get today's reservations
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Today's reservations
 */
shopRouter.get('/today', reservationController.getTodayReservations);

/**
 * @swagger
 * /api/shop/reservations/pickup-code/{code}:
 *   get:
 *     summary: Find reservation by pickup code
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Reservation found
 *       404:
 *         description: No reservation found with this code
 */
shopRouter.get('/pickup-code/:code', reservationController.findByPickupCode);

/**
 * @swagger
 * /api/shop/reservations:
 *   get:
 *     summary: Get shop reservations
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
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
 *         description: List of reservations
 */
shopRouter.get('/', reservationController.getShopReservations);

/**
 * @swagger
 * /api/shop/reservations/{id}:
 *   get:
 *     summary: Get reservation by ID
 *     tags: [Reservations]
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
 *         description: Reservation details
 */
shopRouter.get('/:id', reservationController.getShopReservationById);

/**
 * @swagger
 * /api/shop/reservations/{id}/confirm:
 *   put:
 *     summary: Confirm reservation
 *     tags: [Reservations]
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
 *         description: Reservation confirmed
 */
shopRouter.put('/:id/confirm', reservationController.confirmReservation);

/**
 * @swagger
 * /api/shop/reservations/{id}/ready:
 *   put:
 *     summary: Mark reservation as ready
 *     tags: [Reservations]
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
 *         description: Reservation marked as ready
 */
shopRouter.put('/:id/ready', reservationController.markReady);

/**
 * @swagger
 * /api/shop/reservations/{id}/collected:
 *   put:
 *     summary: Mark reservation as collected
 *     tags: [Reservations]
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
 *         description: Reservation marked as collected
 */
shopRouter.put('/:id/collected', reservationController.markCollected);

/**
 * @swagger
 * /api/shop/reservations/{id}/cancel:
 *   put:
 *     summary: Cancel reservation
 *     tags: [Reservations]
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
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Reservation cancelled
 */
shopRouter.put('/:id/cancel', reservationController.cancelShopReservation);

/**
 * @swagger
 * /api/shop/reservations/{id}/note:
 *   put:
 *     summary: Add shop note to reservation
 *     tags: [Reservations]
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
 *               note:
 *                 type: string
 *     responses:
 *       200:
 *         description: Note added
 */
shopRouter.put('/:id/note', reservationController.addShopNote);

module.exports = { clientRouter, shopRouter };
