const RentPayment = require('../models/RentPayment');
const Box = require('../models/Box');
const Shop = require('../models/Shop');
const Notification = require('../models/Notification');
const { getPagination, buildPaginationResponse } = require('../utils/helpers');

/**
 * @desc Submit a rent payment (Shop)
 * @route POST /api/shop/rent-payments
 * @access Shop Owner
 */
const submitPayment = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { month, year, amount, paymentMethod, paymentDate, notes } = req.body;

    // Get shop and box info
    const shop = await Shop.findById(shopId).populate('boxId');
    if (!shop || !shop.boxId) {
      return res.status(400).json({
        success: false,
        message: 'Votre boutique n\'est pas assignée à un box.'
      });
    }

    // Check if payment already exists for this period
    const exists = await RentPayment.paymentExistsForPeriod(shopId, month, year);
    if (exists) {
      return res.status(400).json({
        success: false,
        message: 'Un paiement existe déjà pour cette période.'
      });
    }

    // Calculate due date (5th of the month)
    const dueDate = new Date(year, month - 1, 5);

    const payment = await RentPayment.create({
      shopId,
      boxId: shop.boxId._id,
      period: { month, year },
      amount: amount || shop.boxId.currentRent.amount,
      paymentMethod,
      paymentDate: new Date(paymentDate),
      dueDate,
      notes
    });

    // Notify admins
    const User = require('../models/User');
    const admins = await User.find({ role: 'admin' }).select('_id');
    for (const admin of admins) {
      await Notification.notify(
        admin._id,
        'rent_received',
        'Paiement de loyer reçu',
        `La boutique ${shop.name} a soumis un paiement de loyer pour ${payment.periodLabel}.`,
        { rentPaymentId: payment._id, shopId }
      );
    }

    res.status(201).json({
      success: true,
      message: 'Paiement soumis avec succès.',
      data: { payment }
    });
  } catch (error) {
    console.error('Submit payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la soumission du paiement.'
    });
  }
};

/**
 * @desc Get shop payment history
 * @route GET /api/shop/rent-payments
 * @access Shop Owner
 */
const getShopPayments = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { year, status } = req.query;
    const { page, limit } = getPagination(req.query.page, req.query.limit);

    const result = await RentPayment.getShopPayments(shopId, {
      page,
      limit,
      year,
      status
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Get shop payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des paiements.'
    });
  }
};

/**
 * @desc Add payment proof
 * @route PUT /api/shop/rent-payments/:id/proof
 * @access Shop Owner
 */
const addPaymentProof = async (req, res) => {
  try {
    const { id } = req.params;
    const shopId = req.user.shopId;

    const payment = await RentPayment.findOne({ _id: id, shopId });
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Paiement non trouvé.'
      });
    }

    if (payment.status === 'validated') {
      return res.status(400).json({
        success: false,
        message: 'Ce paiement a déjà été validé.'
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Aucun fichier fourni.'
      });
    }

    const newProofs = req.files.map(file => ({
      filename: file.originalname,
      path: file.path.replace(/\\/g, '/')
    }));

    payment.paymentProof.push(...newProofs);
    await payment.save();

    res.json({
      success: true,
      message: 'Justificatifs ajoutés avec succès.',
      data: { paymentProof: payment.paymentProof }
    });
  } catch (error) {
    console.error('Add payment proof error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout des justificatifs.'
    });
  }
};

/**
 * @desc Get all payments (Admin)
 * @route GET /api/admin/rent-payments
 * @access Admin
 */
const getAllPayments = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { status, year, month, shopId } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (year) filter['period.year'] = parseInt(year);
    if (month) filter['period.month'] = parseInt(month);
    if (shopId) filter.shopId = shopId;

    const [payments, total] = await Promise.all([
      RentPayment.find(filter)
        .populate('shopId', 'name logo')
        .populate('boxId', 'name location')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      RentPayment.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        payments,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    console.error('Get all payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des paiements.'
    });
  }
};

/**
 * @desc Get pending payments (Admin)
 * @route GET /api/admin/rent-payments/pending
 * @access Admin
 */
const getPendingPayments = async (req, res) => {
  try {
    const { page, limit } = getPagination(req.query.page, req.query.limit);

    const result = await RentPayment.getPendingPayments({ page, limit });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Get pending payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des paiements en attente.'
    });
  }
};

/**
 * @desc Get payment by ID (Admin)
 * @route GET /api/admin/rent-payments/:id
 * @access Admin
 */
const getPaymentById = async (req, res) => {
  try {
    const payment = await RentPayment.findById(req.params.id)
      .populate('shopId', 'name logo ownerId contact')
      .populate('boxId', 'name location currentRent')
      .populate('validation.validatedBy', 'firstName lastName');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Paiement non trouvé.'
      });
    }

    res.json({
      success: true,
      data: { payment }
    });
  } catch (error) {
    console.error('Get payment by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du paiement.'
    });
  }
};

/**
 * @desc Validate payment (Admin)
 * @route PUT /api/admin/rent-payments/:id/validate
 * @access Admin
 */
const validatePayment = async (req, res) => {
  try {
    const payment = await RentPayment.findById(req.params.id)
      .populate('shopId', 'name ownerId');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Paiement non trouvé.'
      });
    }

    payment.validate(req.user._id);
    await payment.save();

    // Notify shop owner
    if (payment.shopId?.ownerId) {
      await Notification.notify(
        payment.shopId.ownerId,
        'rent_validated',
        'Paiement de loyer validé',
        `Votre paiement de loyer pour ${payment.periodLabel} a été validé.`,
        { rentPaymentId: payment._id }
      );
    }

    res.json({
      success: true,
      message: 'Paiement validé avec succès.',
      data: { payment }
    });
  } catch (error) {
    console.error('Validate payment error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la validation du paiement.'
    });
  }
};

/**
 * @desc Reject payment (Admin)
 * @route PUT /api/admin/rent-payments/:id/reject
 * @access Admin
 */
const rejectPayment = async (req, res) => {
  try {
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'La raison du rejet est requise.'
      });
    }

    const payment = await RentPayment.findById(req.params.id)
      .populate('shopId', 'name ownerId');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Paiement non trouvé.'
      });
    }

    payment.reject(req.user._id, reason);
    await payment.save();

    // Notify shop owner
    if (payment.shopId?.ownerId) {
      await Notification.notify(
        payment.shopId.ownerId,
        'rent_rejected',
        'Paiement de loyer rejeté',
        `Votre paiement de loyer pour ${payment.periodLabel} a été rejeté. Raison: ${reason}`,
        { rentPaymentId: payment._id }
      );
    }

    res.json({
      success: true,
      message: 'Paiement rejeté.',
      data: { payment }
    });
  } catch (error) {
    console.error('Reject payment error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors du rejet du paiement.'
    });
  }
};

/**
 * @desc Generate invoice for payment (Admin)
 * @route POST /api/admin/rent-payments/:id/invoice
 * @access Admin
 */
const generateInvoice = async (req, res) => {
  try {
    const payment = await RentPayment.findById(req.params.id)
      .populate('shopId', 'name contact address')
      .populate('boxId', 'name location');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Paiement non trouvé.'
      });
    }

    if (payment.status !== 'validated') {
      return res.status(400).json({
        success: false,
        message: 'Le paiement doit être validé avant de générer une facture.'
      });
    }

    // Generate invoice path (in production, this would generate a PDF)
    const invoicePath = `invoices/rent/${payment.paymentNumber}.pdf`;
    payment.generateInvoice(invoicePath);
    await payment.save();

    res.json({
      success: true,
      message: 'Facture générée avec succès.',
      data: { invoice: payment.invoice }
    });
  } catch (error) {
    console.error('Generate invoice error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération de la facture.'
    });
  }
};

/**
 * @desc Get late payments (Admin)
 * @route GET /api/admin/rent-payments/late
 * @access Admin
 */
const getLatePayments = async (req, res) => {
  try {
    const payments = await RentPayment.getLatePayments();

    res.json({
      success: true,
      data: { payments }
    });
  } catch (error) {
    console.error('Get late payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des paiements en retard.'
    });
  }
};

/**
 * @desc Get payment statistics (Admin)
 * @route GET /api/admin/rent-payments/statistics
 * @access Admin
 */
const getStatistics = async (req, res) => {
  try {
    const { year } = req.query;
    const currentYear = year || new Date().getFullYear();

    const [statusStats, monthlyRevenue] = await Promise.all([
      RentPayment.getStatistics(currentYear),
      RentPayment.getMonthlyRevenue(currentYear)
    ]);

    res.json({
      success: true,
      data: {
        year: currentYear,
        byStatus: statusStats,
        monthlyRevenue
      }
    });
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques.'
    });
  }
};

/**
 * @desc Get current month payment status for shop
 * @route GET /api/shop/rent-payments/current-status
 * @access Shop Owner
 */
const getCurrentMonthStatus = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const shop = await Shop.findById(shopId).populate('boxId');
    if (!shop || !shop.boxId) {
      return res.status(400).json({
        success: false,
        message: 'Boutique non assignée à un box.'
      });
    }

    const payment = await RentPayment.findOne({
      shopId,
      'period.month': currentMonth,
      'period.year': currentYear
    });

    res.json({
      success: true,
      data: {
        box: {
          _id: shop.boxId._id,
          name: shop.boxId.name,
          rent: shop.boxId.currentRent
        },
        currentPeriod: {
          month: currentMonth,
          year: currentYear
        },
        payment: payment || null,
        isPaid: payment?.status === 'validated',
        isSubmitted: !!payment
      }
    });
  } catch (error) {
    console.error('Get current month status error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du statut.'
    });
  }
};

/**
 * @desc Get shop payment statistics
 * @route GET /api/shop/rent-payments/statistics
 * @access Shop Owner
 */
const getShopStats = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { year } = req.query;
    const currentYear = year || new Date().getFullYear();

    // Get all payments for this shop this year
    const payments = await RentPayment.find({
      shopId,
      'period.year': currentYear
    });

    // Calculate statistics
    const stats = {
      year: currentYear,
      totalPaid: 0,
      totalPending: 0,
      monthsPaid: 0,
      monthsPending: 0,
      payments: []
    };

    payments.forEach(p => {
      if (p.status === 'validated') {
        stats.totalPaid += p.amount;
        stats.monthsPaid++;
      } else if (p.status === 'pending') {
        stats.totalPending += p.amount;
        stats.monthsPending++;
      }
      stats.payments.push({
        month: p.period.month,
        year: p.period.year,
        amount: p.amount,
        status: p.status
      });
    });

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get shop stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques.'
    });
  }
};

module.exports = {
  submitPayment,
  getShopPayments,
  addPaymentProof,
  getAllPayments,
  getPendingPayments,
  getPaymentById,
  validatePayment,
  rejectPayment,
  generateInvoice,
  getLatePayments,
  getStatistics,
  getCurrentMonthStatus,
  getShopStats
};
