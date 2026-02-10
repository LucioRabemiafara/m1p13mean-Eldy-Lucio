const Coupon = require('../models/Coupon');
const Order = require('../models/Order');
const { getPagination, buildPaginationResponse } = require('../utils/helpers');

/**
 * @desc Get shop coupons (Shop)
 * @route GET /api/shop/coupons
 * @access Shop Owner
 */
const getShopCoupons = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { includeExpired } = req.query;
    const { page, limit } = getPagination(req.query.page, req.query.limit);

    const result = await Coupon.getShopCoupons(shopId, {
      page,
      limit,
      includeExpired: includeExpired === 'true'
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Get shop coupons error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des coupons.'
    });
  }
};

/**
 * @desc Get coupon by ID (Shop)
 * @route GET /api/shop/coupons/:id
 * @access Shop Owner
 */
const getCouponById = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const coupon = await Coupon.findOne({ _id: req.params.id, shopId })
      .populate('conditions.eligibleProducts', 'name images')
      .populate('conditions.eligibleCategories', 'name')
      .populate('usage.usageHistory.userId', 'firstName lastName email')
      .populate('usage.usageHistory.orderId', 'orderNumber total');

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: 'Coupon non trouvé.'
      });
    }

    res.json({
      success: true,
      data: { coupon }
    });
  } catch (error) {
    console.error('Get coupon by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du coupon.'
    });
  }
};

/**
 * @desc Create coupon (Shop)
 * @route POST /api/shop/coupons
 * @access Shop Owner
 */
const createCoupon = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const {
      code,
      name,
      description,
      type,
      value,
      conditions,
      validity
    } = req.body;

    // Check if code already exists for this shop
    const existingCoupon = await Coupon.findOne({
      code: code.toUpperCase(),
      shopId
    });

    if (existingCoupon) {
      return res.status(400).json({
        success: false,
        message: 'Un coupon avec ce code existe déjà.'
      });
    }

    // Validate percentage value
    if (type === 'percentage' && value > 100) {
      return res.status(400).json({
        success: false,
        message: 'Le pourcentage ne peut pas dépasser 100%.'
      });
    }

    const coupon = await Coupon.create({
      shopId,
      code: code.toUpperCase(),
      name,
      description,
      type,
      value,
      conditions: conditions || {},
      validity: {
        startDate: new Date(validity.startDate),
        endDate: new Date(validity.endDate),
        isFlashPromotion: validity.isFlashPromotion || false,
        flashStartTime: validity.flashStartTime,
        flashEndTime: validity.flashEndTime
      },
      createdBy: req.user._id
    });

    res.status(201).json({
      success: true,
      message: 'Coupon créé avec succès.',
      data: { coupon }
    });
  } catch (error) {
    console.error('Create coupon error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du coupon.'
    });
  }
};

/**
 * @desc Update coupon (Shop)
 * @route PUT /api/shop/coupons/:id
 * @access Shop Owner
 */
const updateCoupon = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const {
      name,
      description,
      value,
      conditions,
      validity,
      isActive
    } = req.body;

    const coupon = await Coupon.findOne({ _id: req.params.id, shopId });

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: 'Coupon non trouvé.'
      });
    }

    // Don't allow changing code or type after creation
    if (name !== undefined) coupon.name = name;
    if (description !== undefined) coupon.description = description;
    if (value !== undefined) {
      if (coupon.type === 'percentage' && value > 100) {
        return res.status(400).json({
          success: false,
          message: 'Le pourcentage ne peut pas dépasser 100%.'
        });
      }
      coupon.value = value;
    }
    if (conditions) coupon.conditions = { ...coupon.conditions, ...conditions };
    if (validity) {
      if (validity.startDate) coupon.validity.startDate = new Date(validity.startDate);
      if (validity.endDate) coupon.validity.endDate = new Date(validity.endDate);
      if (validity.isFlashPromotion !== undefined) coupon.validity.isFlashPromotion = validity.isFlashPromotion;
      if (validity.flashStartTime) coupon.validity.flashStartTime = validity.flashStartTime;
      if (validity.flashEndTime) coupon.validity.flashEndTime = validity.flashEndTime;
    }
    if (isActive !== undefined) coupon.isActive = isActive;

    await coupon.save();

    res.json({
      success: true,
      message: 'Coupon mis à jour.',
      data: { coupon }
    });
  } catch (error) {
    console.error('Update coupon error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du coupon.'
    });
  }
};

/**
 * @desc Delete coupon (Shop)
 * @route DELETE /api/shop/coupons/:id
 * @access Shop Owner
 */
const deleteCoupon = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const coupon = await Coupon.findOne({ _id: req.params.id, shopId });

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: 'Coupon non trouvé.'
      });
    }

    // Soft delete by deactivating
    coupon.isActive = false;
    await coupon.save();

    res.json({
      success: true,
      message: 'Coupon supprimé.'
    });
  } catch (error) {
    console.error('Delete coupon error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du coupon.'
    });
  }
};

/**
 * @desc Toggle coupon status (Shop)
 * @route PUT /api/shop/coupons/:id/toggle
 * @access Shop Owner
 */
const toggleStatus = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const coupon = await Coupon.findOne({ _id: req.params.id, shopId });

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: 'Coupon non trouvé.'
      });
    }

    coupon.isActive = !coupon.isActive;
    await coupon.save();

    res.json({
      success: true,
      message: coupon.isActive ? 'Coupon activé.' : 'Coupon désactivé.',
      data: { isActive: coupon.isActive }
    });
  } catch (error) {
    console.error('Toggle status error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du changement de statut.'
    });
  }
};

/**
 * @desc Get coupon statistics (Shop)
 * @route GET /api/shop/coupons/statistics
 * @access Shop Owner
 */
const getShopCouponStats = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const stats = await Coupon.getStatistics(shopId);

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get coupon stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques.'
    });
  }
};

// ========== PUBLIC/CLIENT ROUTES ==========

/**
 * @desc Validate coupon code (Client/Public)
 * @route POST /api/coupons/validate
 * @access Public
 */
const validateCoupon = async (req, res) => {
  try {
    const { code, shopId, subtotal, items } = req.body;
    const userId = req.user?._id;

    const coupon = await Coupon.findValidByCode(code, shopId);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: 'Coupon invalide ou expiré.'
      });
    }

    // Check if user can use this coupon
    if (userId) {
      // Check if this is user's first order (for firstOrderOnly condition)
      const orderCount = await Order.countDocuments({ userId, status: { $ne: 'cancelled' } });
      const isFirstOrder = orderCount === 0;

      const { canUse, reason } = coupon.canUserUse(userId, isFirstOrder);
      if (!canUse) {
        return res.status(400).json({
          success: false,
          message: reason
        });
      }
    }

    // Check minimum order amount
    if (subtotal < coupon.conditions.minOrderAmount) {
      return res.status(400).json({
        success: false,
        message: `Montant minimum de ${coupon.conditions.minOrderAmount}€ requis.`
      });
    }

    // Calculate discount
    const discount = coupon.calculateDiscount(subtotal, items || []);

    res.json({
      success: true,
      data: {
        coupon: {
          _id: coupon._id,
          code: coupon.code,
          name: coupon.name,
          type: coupon.type,
          value: coupon.value
        },
        discount,
        newTotal: subtotal - discount
      }
    });
  } catch (error) {
    console.error('Validate coupon error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la validation du coupon.'
    });
  }
};

/**
 * @desc Get public coupons (Client)
 * @route GET /api/coupons/public
 * @access Public
 */
const getPublicCoupons = async (req, res) => {
  try {
    const { shopId } = req.query;
    const coupons = await Coupon.getPublicCoupons(shopId || null);

    res.json({
      success: true,
      data: { coupons }
    });
  } catch (error) {
    console.error('Get public coupons error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des coupons.'
    });
  }
};

/**
 * @desc Get active flash promotions (Client)
 * @route GET /api/coupons/flash
 * @access Public
 */
const getFlashPromotions = async (req, res) => {
  try {
    const { shopId } = req.query;
    const coupons = await Coupon.getActiveFlashPromotions(shopId || null);

    res.json({
      success: true,
      data: { coupons }
    });
  } catch (error) {
    console.error('Get flash promotions error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des promotions flash.'
    });
  }
};

// ========== ADMIN ROUTES ==========

/**
 * @desc Get all coupons (Admin)
 * @route GET /api/admin/coupons
 * @access Admin
 */
const getAllCoupons = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { shopId, type, isActive } = req.query;

    const filter = {};
    if (shopId) filter.shopId = shopId;
    if (type) filter.type = type;
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const [coupons, total] = await Promise.all([
      Coupon.find(filter)
        .populate('shopId', 'name logo')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Coupon.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        coupons,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    console.error('Get all coupons error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des coupons.'
    });
  }
};

/**
 * @desc Create platform coupon (Admin)
 * @route POST /api/admin/coupons
 * @access Admin
 */
const createPlatformCoupon = async (req, res) => {
  try {
    const {
      code,
      name,
      description,
      type,
      value,
      conditions,
      validity
    } = req.body;

    // Platform coupons have shopId = null
    const existingCoupon = await Coupon.findOne({
      code: code.toUpperCase(),
      shopId: null
    });

    if (existingCoupon) {
      return res.status(400).json({
        success: false,
        message: 'Un coupon plateforme avec ce code existe déjà.'
      });
    }

    const coupon = await Coupon.create({
      shopId: null,
      code: code.toUpperCase(),
      name,
      description,
      type,
      value,
      conditions: conditions || {},
      validity: {
        startDate: new Date(validity.startDate),
        endDate: new Date(validity.endDate),
        isFlashPromotion: validity.isFlashPromotion || false,
        flashStartTime: validity.flashStartTime,
        flashEndTime: validity.flashEndTime
      },
      createdBy: req.user._id
    });

    res.status(201).json({
      success: true,
      message: 'Coupon plateforme créé avec succès.',
      data: { coupon }
    });
  } catch (error) {
    console.error('Create platform coupon error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du coupon.'
    });
  }
};

/**
 * @desc Get global coupon statistics (Admin)
 * @route GET /api/admin/coupons/statistics
 * @access Admin
 */
const getGlobalCouponStats = async (req, res) => {
  try {
    const stats = await Coupon.getStatistics(null);

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get global coupon stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques.'
    });
  }
};

module.exports = {
  // Shop
  getShopCoupons,
  getCouponById,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  toggleStatus,
  getShopCouponStats,
  // Public/Client
  validateCoupon,
  getPublicCoupons,
  getFlashPromotions,
  // Admin
  getAllCoupons,
  createPlatformCoupon,
  getGlobalCouponStats
};
