const Shop = require('../models/Shop');

/**
 * Role-based access control middleware
 * @param  {...string} allowedRoles - Roles allowed to access the route
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentification requise.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Permissions insuffisantes.'
      });
    }

    next();
  };
};

/**
 * Admin only middleware
 */
const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Accès réservé aux administrateurs.'
    });
  }
  next();
};

/**
 * Shop owner middleware
 * Verifies that user owns the shop they're trying to access
 */
const shopOwner = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentification requise.'
      });
    }

    if (req.user.role === 'admin') {
      // Admins can access any shop
      return next();
    }

    if (req.user.role !== 'shop') {
      return res.status(403).json({
        success: false,
        message: 'Accès réservé aux gérants de boutique.'
      });
    }

    // Get shop ID from params or user's shopId
    const shopId = req.params.shopId || req.user.shopId;

    if (!shopId) {
      return res.status(400).json({
        success: false,
        message: 'ID de boutique requis.'
      });
    }

    // Verify ownership
    const shop = await Shop.findById(shopId);

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Boutique non trouvée.'
      });
    }

    if (!shop.isOwner(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'êtes pas le propriétaire de cette boutique.'
      });
    }

    // Attach shop to request
    req.shop = shop;
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Erreur de vérification des droits.'
    });
  }
};

/**
 * Client only middleware
 */
const clientOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentification requise.'
    });
  }

  if (req.user.role !== 'client' && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Accès réservé aux clients.'
    });
  }

  next();
};

/**
 * Shop or Admin middleware
 */
const shopOrAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentification requise.'
    });
  }

  if (req.user.role !== 'shop' && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Accès refusé.'
    });
  }

  next();
};

/**
 * Check if shop is approved
 */
const approvedShopOnly = async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      return next();
    }

    const shopId = req.user.shopId || req.params.shopId;

    if (!shopId) {
      return res.status(400).json({
        success: false,
        message: 'Aucune boutique associée.'
      });
    }

    const shop = await Shop.findById(shopId);

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Boutique non trouvée.'
      });
    }

    if (shop.status !== 'approved') {
      return res.status(403).json({
        success: false,
        message: 'Votre boutique n\'est pas encore approuvée.',
        shopStatus: shop.status
      });
    }

    req.shop = shop;
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Erreur de vérification du statut de la boutique.'
    });
  }
};

module.exports = {
  authorize,
  adminOnly,
  shopOwner,
  clientOnly,
  shopOrAdmin,
  approvedShopOnly
};
