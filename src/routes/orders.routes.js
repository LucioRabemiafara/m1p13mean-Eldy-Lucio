const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const { authenticate } = require('../middleware/auth.middleware');
const { adminOnly } = require('../middleware/role.middleware');
const { mongoIdValidation, paginationValidation } = require('../middleware/validation.middleware');
const { getPagination, buildPaginationResponse } = require('../utils/helpers');

// All routes require authentication
router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Orders
 *   description: Order management endpoints
 */

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: Get all orders (admin only)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *       - in: query
 *         name: shopId
 *         schema:
 *           type: string
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: List of orders
 */
router.get('/', adminOnly, paginationValidation, async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { status, userId, shopId, startDate, endDate } = req.query;

    const filter = {};

    if (status) filter.status = status;
    if (userId) filter.userId = userId;
    if (shopId) filter['items.shopId'] = shopId;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('userId', 'firstName lastName email')
        .populate('items.shopId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        orders,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des commandes.'
    });
  }
});

/**
 * @swagger
 * /api/orders/{id}:
 *   get:
 *     summary: Get order by ID (admin only)
 *     tags: [Orders]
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
router.get('/:id', adminOnly, mongoIdValidation(), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('userId', 'firstName lastName email phone addresses')
      .populate('items.shopId', 'name logo contact')
      .populate('items.productId', 'name images');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Commande non trouvée.'
      });
    }

    res.json({
      success: true,
      data: { order }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la commande.'
    });
  }
});

/**
 * @swagger
 * /api/orders/{id}/status:
 *   put:
 *     summary: Update order status (admin only)
 *     tags: [Orders]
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
 *                 enum: [confirmed, preparing, ready, shipped, delivered, cancelled, refunded]
 *               note:
 *                 type: string
 *     responses:
 *       200:
 *         description: Status updated
 */
router.put('/:id/status', adminOnly, mongoIdValidation(), async (req, res) => {
  try {
    const { status, note } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Commande non trouvée.'
      });
    }

    await order.updateStatus(status, req.user._id, note);

    // Send notification to user
    const { emitToUser } = require('../config/socket');
    const Notification = require('../models/Notification');

    await Notification.orderNotification(order, `order_${status}`);
    emitToUser(order.userId.toString(), 'order_status_update', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      status
    });

    // Send email
    const emailService = require('../services/email.service');
    const User = require('../models/User');
    const user = await User.findById(order.userId);

    if (user) {
      try {
        await emailService.sendOrderStatusUpdate(order, user, status);
      } catch (emailError) {
        console.error('Failed to send status update email:', emailError);
      }
    }

    res.json({
      success: true,
      message: 'Statut mis à jour.',
      data: { order }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la mise à jour du statut.'
    });
  }
});

/**
 * @swagger
 * /api/orders/{id}/refund:
 *   post:
 *     summary: Refund order (admin only)
 *     tags: [Orders]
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
 *         description: Order refunded
 */
router.post('/:id/refund', adminOnly, mongoIdValidation(), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Commande non trouvée.'
      });
    }

    if (order.payment.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cette commande n\'a pas été payée.'
      });
    }

    // Process refund (simulated)
    const paymentService = require('../services/payment.service');
    const refundResult = await paymentService.processRefund(order.payment.transactionId, order.total);

    if (!refundResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Échec du remboursement.'
      });
    }

    order.payment.status = 'refunded';
    order.status = 'refunded';
    order.statusHistory.push({
      status: 'refunded',
      changedBy: req.user._id,
      timestamp: new Date()
    });
    await order.save();

    res.json({
      success: true,
      message: 'Commande remboursée.',
      data: { order }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors du remboursement.'
    });
  }
});

/**
 * @swagger
 * /api/orders/number/{orderNumber}:
 *   get:
 *     summary: Get order by order number
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderNumber
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Order details
 */
router.get('/number/:orderNumber', async (req, res) => {
  try {
    const order = await Order.findOne({ orderNumber: req.params.orderNumber })
      .populate('items.shopId', 'name logo');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Commande non trouvée.'
      });
    }

    // Check authorization
    const isOwner = order.userId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    const isShopOwner = req.user.role === 'shop' &&
      order.items.some(item => item.shopId && item.shopId._id.toString() === req.user.shopId?.toString());

    if (!isOwner && !isAdmin && !isShopOwner) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé.'
      });
    }

    res.json({
      success: true,
      data: { order }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la commande.'
    });
  }
});

/**
 * @swagger
 * /api/orders/{id}/invoice:
 *   get:
 *     summary: Get order invoice HTML
 *     tags: [Orders]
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
 *         description: Invoice HTML
 */
router.get('/:id/invoice', mongoIdValidation(), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Commande non trouvée.'
      });
    }

    // Check authorization
    const isOwner = order.userId && order.userId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    const isShopOwner = req.user.role === 'shop' &&
      order.items.some(item => item.shopId.toString() === req.user.shopId?.toString());

    if (!isOwner && !isAdmin && !isShopOwner) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé.'
      });
    }

    // Generate invoice number if not exists
    const invoiceService = require('../services/invoice.service');
    if (!order.invoice?.number) {
      await invoiceService.generateInvoice(order._id);
    }

    // Generate invoice HTML
    const html = await invoiceService.generateInvoiceHTML(order._id);

    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  } catch (error) {
    console.error('Invoice error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération de la facture.'
    });
  }
});

/**
 * @swagger
 * /api/orders/{id}/invoice/generate:
 *   post:
 *     summary: Generate invoice for order
 *     tags: [Orders]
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
 *         description: Invoice generated
 */
router.post('/:id/invoice/generate', mongoIdValidation(), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Commande non trouvée.'
      });
    }

    // Check authorization
    const isOwner = order.userId && order.userId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    const isShopOwner = req.user.role === 'shop' &&
      order.items.some(item => item.shopId.toString() === req.user.shopId?.toString());

    if (!isOwner && !isAdmin && !isShopOwner) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé.'
      });
    }

    const invoiceService = require('../services/invoice.service');
    const result = await invoiceService.generateInvoice(order._id);

    res.json({
      success: true,
      message: 'Facture générée.',
      data: {
        invoiceNumber: result.invoiceNumber,
        order: result.order
      }
    });
  } catch (error) {
    console.error('Invoice generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération de la facture.'
    });
  }
});

module.exports = router;
