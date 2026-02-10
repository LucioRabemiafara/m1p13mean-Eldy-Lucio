const Seller = require('../models/Seller');
const { getPagination, buildPaginationResponse } = require('../utils/helpers');

/**
 * @desc Get all sellers for shop
 * @route GET /api/shop/sellers
 * @access Shop Owner
 */
const getSellers = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { status, search } = req.query;
    const { page, limit } = getPagination(req.query.page, req.query.limit);

    const result = await Seller.getShopSellers(shopId, {
      page,
      limit,
      status,
      search
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Get sellers error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des vendeurs.'
    });
  }
};

/**
 * @desc Get seller by ID
 * @route GET /api/shop/sellers/:id
 * @access Shop Owner
 */
const getSellerById = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const seller = await Seller.findOne({ _id: req.params.id, shopId });

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Vendeur non trouvé.'
      });
    }

    res.json({
      success: true,
      data: { seller }
    });
  } catch (error) {
    console.error('Get seller by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du vendeur.'
    });
  }
};

/**
 * @desc Create a new seller
 * @route POST /api/shop/sellers
 * @access Shop Owner
 */
const createSeller = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const {
      firstName,
      lastName,
      email,
      phone,
      permissions,
      schedule,
      hiredAt,
      notes
    } = req.body;

    // Check if email already exists for this shop
    const existingSeller = await Seller.findOne({ email, shopId });
    if (existingSeller) {
      return res.status(400).json({
        success: false,
        message: 'Un vendeur avec cet email existe déjà.'
      });
    }

    const seller = await Seller.create({
      shopId,
      firstName,
      lastName,
      email,
      phone,
      permissions: permissions || {},
      schedule: schedule || {},
      hiredAt: hiredAt ? new Date(hiredAt) : new Date(),
      notes
    });

    res.status(201).json({
      success: true,
      message: 'Vendeur créé avec succès.',
      data: { seller }
    });
  } catch (error) {
    console.error('Create seller error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du vendeur.'
    });
  }
};

/**
 * @desc Update seller
 * @route PUT /api/shop/sellers/:id
 * @access Shop Owner
 */
const updateSeller = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const {
      firstName,
      lastName,
      email,
      phone,
      schedule,
      notes
    } = req.body;

    const seller = await Seller.findOne({ _id: req.params.id, shopId });

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Vendeur non trouvé.'
      });
    }

    // Check if email is being changed and already exists
    if (email && email !== seller.email) {
      const existingSeller = await Seller.findOne({ email, shopId });
      if (existingSeller) {
        return res.status(400).json({
          success: false,
          message: 'Un vendeur avec cet email existe déjà.'
        });
      }
      seller.email = email;
    }

    if (firstName) seller.firstName = firstName;
    if (lastName) seller.lastName = lastName;
    if (phone !== undefined) seller.phone = phone;
    if (schedule) seller.schedule = { ...seller.schedule, ...schedule };
    if (notes !== undefined) seller.notes = notes;

    await seller.save();

    res.json({
      success: true,
      message: 'Vendeur mis à jour.',
      data: { seller }
    });
  } catch (error) {
    console.error('Update seller error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du vendeur.'
    });
  }
};

/**
 * @desc Update seller permissions
 * @route PUT /api/shop/sellers/:id/permissions
 * @access Shop Owner
 */
const updatePermissions = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { permissions } = req.body;

    const seller = await Seller.findOne({ _id: req.params.id, shopId });

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Vendeur non trouvé.'
      });
    }

    seller.updatePermissions(permissions);
    await seller.save();

    res.json({
      success: true,
      message: 'Permissions mises à jour.',
      data: { permissions: seller.permissions }
    });
  } catch (error) {
    console.error('Update permissions error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour des permissions.'
    });
  }
};

/**
 * @desc Update seller status
 * @route PUT /api/shop/sellers/:id/status
 * @access Shop Owner
 */
const updateStatus = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { status } = req.body;

    if (!['active', 'inactive', 'on_leave'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Statut invalide.'
      });
    }

    const seller = await Seller.findOne({ _id: req.params.id, shopId });

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Vendeur non trouvé.'
      });
    }

    switch (status) {
      case 'active':
        seller.reactivate();
        break;
      case 'inactive':
        seller.deactivate();
        break;
      case 'on_leave':
        seller.setOnLeave();
        break;
    }

    await seller.save();

    res.json({
      success: true,
      message: 'Statut mis à jour.',
      data: { status: seller.status }
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du statut.'
    });
  }
};

/**
 * @desc Upload seller avatar
 * @route POST /api/shop/sellers/:id/avatar
 * @access Shop Owner
 */
const uploadAvatar = async (req, res) => {
  try {
    const shopId = req.user.shopId;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Aucune image fournie.'
      });
    }

    const seller = await Seller.findOne({ _id: req.params.id, shopId });

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Vendeur non trouvé.'
      });
    }

    seller.avatar = req.file.path.replace(/\\/g, '/');
    await seller.save();

    res.json({
      success: true,
      message: 'Avatar mis à jour.',
      data: { avatar: seller.avatar }
    });
  } catch (error) {
    console.error('Upload avatar error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'upload de l\'avatar.'
    });
  }
};

/**
 * @desc Delete seller
 * @route DELETE /api/shop/sellers/:id
 * @access Shop Owner
 */
const deleteSeller = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const seller = await Seller.findOne({ _id: req.params.id, shopId });

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Vendeur non trouvé.'
      });
    }

    await Seller.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Vendeur supprimé.'
    });
  } catch (error) {
    console.error('Delete seller error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du vendeur.'
    });
  }
};

/**
 * @desc Record a sale for seller
 * @route POST /api/shop/sellers/:id/sale
 * @access Shop Owner
 */
const recordSale = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { orderTotal } = req.body;

    if (typeof orderTotal !== 'number' || orderTotal < 0) {
      return res.status(400).json({
        success: false,
        message: 'Montant invalide.'
      });
    }

    const seller = await Seller.findOne({ _id: req.params.id, shopId });

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Vendeur non trouvé.'
      });
    }

    seller.recordSale(orderTotal);
    await seller.save();

    res.json({
      success: true,
      message: 'Vente enregistrée.',
      data: { performance: seller.performance }
    });
  } catch (error) {
    console.error('Record sale error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'enregistrement de la vente.'
    });
  }
};

/**
 * @desc Get top performers
 * @route GET /api/shop/sellers/top-performers
 * @access Shop Owner
 */
const getTopPerformers = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const limit = parseInt(req.query.limit) || 5;

    const sellers = await Seller.getTopPerformers(shopId, limit);

    res.json({
      success: true,
      data: { sellers }
    });
  } catch (error) {
    console.error('Get top performers error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des meilleurs vendeurs.'
    });
  }
};

/**
 * @desc Get seller statistics
 * @route GET /api/shop/sellers/statistics
 * @access Shop Owner
 */
const getStatistics = async (req, res) => {
  try {
    const shopId = req.user.shopId;

    const [stats, activeCount] = await Promise.all([
      Seller.getShopSellerStats(shopId),
      Seller.getActiveCount(shopId)
    ]);

    res.json({
      success: true,
      data: {
        byStatus: stats,
        activeCount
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
 * @desc Get sellers by permission
 * @route GET /api/shop/sellers/by-permission/:permission
 * @access Shop Owner
 */
const getByPermission = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { permission } = req.params;

    const validPermissions = ['sales', 'stock', 'cashRegister', 'orders', 'customers', 'reports'];
    if (!validPermissions.includes(permission)) {
      return res.status(400).json({
        success: false,
        message: 'Permission invalide.'
      });
    }

    const sellers = await Seller.getByPermission(shopId, permission);

    res.json({
      success: true,
      data: { sellers }
    });
  } catch (error) {
    console.error('Get by permission error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des vendeurs.'
    });
  }
};

module.exports = {
  getSellers,
  getSellerById,
  createSeller,
  updateSeller,
  updatePermissions,
  updateStatus,
  uploadAvatar,
  deleteSeller,
  recordSale,
  getTopPerformers,
  getStatistics,
  getByPermission
};
