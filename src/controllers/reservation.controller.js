const Reservation = require('../models/Reservation');
const Product = require('../models/Product');
const Shop = require('../models/Shop');
const Notification = require('../models/Notification');
const { getPagination, buildPaginationResponse } = require('../utils/helpers');

/**
 * @desc Create a reservation (Client)
 * @route POST /api/client/reservations
 * @access Client
 */
const createReservation = async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      shopId,
      items,
      type,
      scheduledDate,
      scheduledTimeSlot,
      customerNote,
      couponCode
    } = req.body;

    // Validate shop
    const shop = await Shop.findOne({ _id: shopId, status: 'approved' });
    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Boutique non trouvée.'
      });
    }

    // Validate and build items
    const reservationItems = [];
    let subtotal = 0;

    for (const item of items) {
      const product = await Product.findOne({
        _id: item.productId,
        shopId,
        isActive: true
      });

      if (!product) {
        return res.status(400).json({
          success: false,
          message: `Produit ${item.productId} non trouvé.`
        });
      }

      // Check stock
      let stockAvailable = false;
      let unitPrice = product.basePrice;
      let variationDetails = null;

      if (item.variationId && item.optionId) {
        const variation = product.variations?.id(item.variationId);
        const option = variation?.options?.id(item.optionId);

        if (!variation || !option) {
          return res.status(400).json({
            success: false,
            message: `Variation non trouvée pour le produit ${product.name}.`
          });
        }

        stockAvailable = option.stock >= item.quantity;
        if (option.priceAdjustment) {
          unitPrice += option.priceAdjustment;
        }
        variationDetails = {
          name: variation.name,
          value: option.value
        };
      } else {
        stockAvailable = product.stock >= item.quantity;
      }

      if (!stockAvailable) {
        return res.status(400).json({
          success: false,
          message: `Stock insuffisant pour ${product.name}.`
        });
      }

      const itemTotal = unitPrice * item.quantity;
      subtotal += itemTotal;

      reservationItems.push({
        productId: product._id,
        name: product.name,
        image: product.images?.[0],
        quantity: item.quantity,
        unitPrice,
        variationId: item.variationId || null,
        optionId: item.optionId || null,
        variationDetails
      });
    }

    // Calculate expiration (24h from now by default)
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    // Create reservation
    const reservation = await Reservation.create({
      userId,
      shopId,
      items: reservationItems,
      type,
      pickupDetails: {
        scheduledDate: new Date(scheduledDate),
        scheduledTimeSlot: scheduledTimeSlot || {},
        instructions: shop.address?.location || ''
      },
      subtotal,
      total: subtotal,
      customerNote,
      couponCode,
      expiresAt
    });

    // Notify shop owner
    await Notification.notify(
      shop.ownerId,
      'reservation_created',
      'Nouvelle réservation',
      `Nouvelle réservation ${reservation.reservationNumber} reçue.`,
      { reservationId: reservation._id, shopId }
    );

    res.status(201).json({
      success: true,
      message: 'Réservation créée avec succès.',
      data: { reservation }
    });
  } catch (error) {
    console.error('Create reservation error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la réservation.'
    });
  }
};

/**
 * @desc Get user reservations (Client)
 * @route GET /api/client/reservations
 * @access Client
 */
const getUserReservations = async (req, res) => {
  try {
    const userId = req.user._id;
    const { status } = req.query;
    const { page, limit } = getPagination(req.query.page, req.query.limit);

    const result = await Reservation.getUserReservations(userId, {
      page,
      limit,
      status
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Get user reservations error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des réservations.'
    });
  }
};

/**
 * @desc Get reservation by ID (Client)
 * @route GET /api/client/reservations/:id
 * @access Client
 */
const getUserReservationById = async (req, res) => {
  try {
    const userId = req.user._id;
    const reservation = await Reservation.findOne({ _id: req.params.id, userId })
      .populate('shopId', 'name logo contact address hours');

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Réservation non trouvée.'
      });
    }

    res.json({
      success: true,
      data: { reservation }
    });
  } catch (error) {
    console.error('Get user reservation by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la réservation.'
    });
  }
};

/**
 * @desc Cancel reservation (Client)
 * @route PUT /api/client/reservations/:id/cancel
 * @access Client
 */
const cancelUserReservation = async (req, res) => {
  try {
    const userId = req.user._id;
    const { reason } = req.body;

    const reservation = await Reservation.findOne({ _id: req.params.id, userId })
      .populate('shopId', 'name ownerId');

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Réservation non trouvée.'
      });
    }

    reservation.cancel('customer', reason, userId);
    await reservation.save();

    // Notify shop owner
    if (reservation.shopId?.ownerId) {
      await Notification.notify(
        reservation.shopId.ownerId,
        'reservation_cancelled',
        'Réservation annulée',
        `La réservation ${reservation.reservationNumber} a été annulée par le client.`,
        { reservationId: reservation._id }
      );
    }

    res.json({
      success: true,
      message: 'Réservation annulée.',
      data: { reservation }
    });
  } catch (error) {
    console.error('Cancel user reservation error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de l\'annulation.'
    });
  }
};

// ========== SHOP ROUTES ==========

/**
 * @desc Get shop reservations (Shop)
 * @route GET /api/shop/reservations
 * @access Shop Owner
 */
const getShopReservations = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { status, date } = req.query;
    const { page, limit } = getPagination(req.query.page, req.query.limit);

    const result = await Reservation.getShopReservations(shopId, {
      page,
      limit,
      status,
      date
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Get shop reservations error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des réservations.'
    });
  }
};

/**
 * @desc Get today's reservations (Shop)
 * @route GET /api/shop/reservations/today
 * @access Shop Owner
 */
const getTodayReservations = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const reservations = await Reservation.getTodayReservations(shopId);

    res.json({
      success: true,
      data: { reservations }
    });
  } catch (error) {
    console.error('Get today reservations error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des réservations du jour.'
    });
  }
};

/**
 * @desc Get reservation by ID (Shop)
 * @route GET /api/shop/reservations/:id
 * @access Shop Owner
 */
const getShopReservationById = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const reservation = await Reservation.findOne({ _id: req.params.id, shopId })
      .populate('userId', 'firstName lastName email phone');

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Réservation non trouvée.'
      });
    }

    res.json({
      success: true,
      data: { reservation }
    });
  } catch (error) {
    console.error('Get shop reservation by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la réservation.'
    });
  }
};

/**
 * @desc Confirm reservation (Shop)
 * @route PUT /api/shop/reservations/:id/confirm
 * @access Shop Owner
 */
const confirmReservation = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const reservation = await Reservation.findOne({ _id: req.params.id, shopId });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Réservation non trouvée.'
      });
    }

    reservation.confirm(req.user._id);
    await reservation.save();

    // Notify customer
    await Notification.notify(
      reservation.userId,
      'reservation_confirmed',
      'Réservation confirmée',
      `Votre réservation ${reservation.reservationNumber} a été confirmée.`,
      { reservationId: reservation._id }
    );

    res.json({
      success: true,
      message: 'Réservation confirmée.',
      data: { reservation }
    });
  } catch (error) {
    console.error('Confirm reservation error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la confirmation.'
    });
  }
};

/**
 * @desc Mark reservation as ready (Shop)
 * @route PUT /api/shop/reservations/:id/ready
 * @access Shop Owner
 */
const markReady = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const reservation = await Reservation.findOne({ _id: req.params.id, shopId });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Réservation non trouvée.'
      });
    }

    reservation.markReady(req.user._id);
    await reservation.save();

    // Notify customer
    await Notification.notify(
      reservation.userId,
      'reservation_ready',
      'Réservation prête',
      `Votre réservation ${reservation.reservationNumber} est prête à être récupérée. Code: ${reservation.pickupDetails.pickupCode}`,
      { reservationId: reservation._id }
    );

    res.json({
      success: true,
      message: 'Réservation marquée comme prête.',
      data: { reservation }
    });
  } catch (error) {
    console.error('Mark ready error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la mise à jour.'
    });
  }
};

/**
 * @desc Mark reservation as collected (Shop)
 * @route PUT /api/shop/reservations/:id/collected
 * @access Shop Owner
 */
const markCollected = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const reservation = await Reservation.findOne({ _id: req.params.id, shopId });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Réservation non trouvée.'
      });
    }

    reservation.markCollected(req.user._id);
    await reservation.save();

    res.json({
      success: true,
      message: 'Réservation récupérée.',
      data: { reservation }
    });
  } catch (error) {
    console.error('Mark collected error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la mise à jour.'
    });
  }
};

/**
 * @desc Cancel reservation (Shop)
 * @route PUT /api/shop/reservations/:id/cancel
 * @access Shop Owner
 */
const cancelShopReservation = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { reason } = req.body;

    const reservation = await Reservation.findOne({ _id: req.params.id, shopId });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Réservation non trouvée.'
      });
    }

    reservation.cancel('shop', reason, req.user._id);
    await reservation.save();

    // Notify customer
    await Notification.notify(
      reservation.userId,
      'reservation_cancelled',
      'Réservation annulée',
      `Votre réservation ${reservation.reservationNumber} a été annulée. Raison: ${reason}`,
      { reservationId: reservation._id }
    );

    res.json({
      success: true,
      message: 'Réservation annulée.',
      data: { reservation }
    });
  } catch (error) {
    console.error('Cancel shop reservation error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de l\'annulation.'
    });
  }
};

/**
 * @desc Find by pickup code (Shop)
 * @route GET /api/shop/reservations/pickup-code/:code
 * @access Shop Owner
 */
const findByPickupCode = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { code } = req.params;

    const reservation = await Reservation.findByPickupCode(shopId, code);

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Aucune réservation trouvée avec ce code.'
      });
    }

    res.json({
      success: true,
      data: { reservation }
    });
  } catch (error) {
    console.error('Find by pickup code error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche.'
    });
  }
};

/**
 * @desc Add shop note to reservation (Shop)
 * @route PUT /api/shop/reservations/:id/note
 * @access Shop Owner
 */
const addShopNote = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { note } = req.body;

    const reservation = await Reservation.findOne({ _id: req.params.id, shopId });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Réservation non trouvée.'
      });
    }

    reservation.shopNote = note;
    await reservation.save();

    res.json({
      success: true,
      message: 'Note ajoutée.',
      data: { shopNote: reservation.shopNote }
    });
  } catch (error) {
    console.error('Add shop note error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout de la note.'
    });
  }
};

/**
 * @desc Get reservation statistics (Shop)
 * @route GET /api/shop/reservations/statistics
 * @access Shop Owner
 */
const getStatistics = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { period } = req.query;

    const stats = await Reservation.getShopStatistics(shopId, period);

    res.json({
      success: true,
      data: stats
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
 * @desc Expire pending reservations (System/Cron)
 * @route POST /api/system/reservations/expire
 * @access System
 */
const expirePendingReservations = async (req, res) => {
  try {
    const expiredIds = await Reservation.expirePendingReservations();

    // Notify customers of expired reservations
    for (const id of expiredIds) {
      const reservation = await Reservation.findById(id);
      if (reservation) {
        await Notification.notify(
          reservation.userId,
          'reservation_expired',
          'Réservation expirée',
          `Votre réservation ${reservation.reservationNumber} a expiré.`,
          { reservationId: reservation._id }
        );
      }
    }

    res.json({
      success: true,
      message: `${expiredIds.length} réservations expirées.`,
      data: { expiredCount: expiredIds.length }
    });
  } catch (error) {
    console.error('Expire pending reservations error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'expiration des réservations.'
    });
  }
};

module.exports = {
  // Client
  createReservation,
  getUserReservations,
  getUserReservationById,
  cancelUserReservation,
  // Shop
  getShopReservations,
  getTodayReservations,
  getShopReservationById,
  confirmReservation,
  markReady,
  markCollected,
  cancelShopReservation,
  findByPickupCode,
  addShopNote,
  getStatistics,
  // System
  expirePendingReservations
};
