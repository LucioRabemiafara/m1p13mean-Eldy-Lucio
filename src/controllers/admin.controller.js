const User = require('../models/User');
const Shop = require('../models/Shop');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Category = require('../models/Category');
const Ticket = require('../models/Ticket');
const Settings = require('../models/Settings');
const { getPagination, buildPaginationResponse, getDateRange } = require('../utils/helpers');
const emailService = require('../services/email.service');

/**
 * @desc Get admin dashboard data
 * @route GET /api/admin/dashboard
 * @access Admin
 */
const getDashboard = async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    const { startDate, endDate } = getDateRange(period);

    // Get statistics in parallel
    const [
      totalUsers,
      totalShops,
      totalProducts,
      totalOrders,
      orderStats,
      recentOrders,
      pendingShops,
      openTickets,
      topShops,
      revenueByDay
    ] = await Promise.all([
      User.countDocuments({ role: 'client' }),
      Shop.countDocuments({ status: 'approved' }),
      Product.countDocuments({ isActive: true }),
      Order.countDocuments(),
      Order.getAnalytics(null, period),
      Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('userId', 'firstName lastName email')
        .select('orderNumber total status createdAt'),
      Shop.countDocuments({ status: 'pending' }),
      Ticket.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate, $lte: endDate },
            'payment.status': 'completed'
          }
        },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.shopId',
            totalRevenue: { $sum: '$items.total' },
            ordersCount: { $sum: 1 }
          }
        },
        { $sort: { totalRevenue: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'shops',
            localField: '_id',
            foreignField: '_id',
            as: 'shop'
          }
        },
        { $unwind: '$shop' },
        {
          $project: {
            shopId: '$_id',
            name: '$shop.name',
            logo: '$shop.logo',
            totalRevenue: 1,
            ordersCount: 1
          }
        }
      ]),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate, $lte: endDate },
            'payment.status': 'completed'
          }
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenue: { $sum: '$total' },
            orders: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ])
    ]);

    res.json({
      success: true,
      data: {
        overview: {
          totalUsers,
          totalShops,
          totalProducts,
          totalOrders,
          pendingShops,
          openTickets
        },
        sales: {
          totalRevenue: orderStats.totalRevenue,
          totalOrders: orderStats.totalOrders,
          avgOrderValue: orderStats.avgOrderValue,
          period
        },
        recentOrders,
        topShops,
        revenueByDay
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du dashboard.'
    });
  }
};

/**
 * @desc Get all shops
 * @route GET /api/admin/shops
 * @access Admin
 */
const getShops = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { status, search, sort = '-createdAt' } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { 'contact.email': { $regex: search, $options: 'i' } }
      ];
    }

    const [shops, total] = await Promise.all([
      Shop.find(filter)
        .populate('ownerId', 'firstName lastName email phone')
        .populate('category', 'name')
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Shop.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        shops,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des boutiques.'
    });
  }
};

/**
 * @desc Get shop by ID
 * @route GET /api/admin/shops/:id
 * @access Admin
 */
const getShop = async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.id)
      .populate('ownerId', 'firstName lastName email phone createdAt')
      .populate('category', 'name');

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Boutique non trouvée.'
      });
    }

    // Get shop stats
    const [productsCount, ordersStats] = await Promise.all([
      Product.countDocuments({ shopId: shop._id }),
      Order.aggregate([
        { $unwind: '$items' },
        { $match: { 'items.shopId': shop._id, 'payment.status': 'completed' } },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: { $sum: '$items.total' }
          }
        }
      ])
    ]);

    res.json({
      success: true,
      data: {
        shop,
        stats: {
          productsCount,
          ordersCount: ordersStats[0]?.totalOrders || 0,
          totalRevenue: ordersStats[0]?.totalRevenue || 0
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la boutique.'
    });
  }
};

/**
 * @desc Update shop status
 * @route PUT /api/admin/shops/:id/status
 * @access Admin
 */
const updateShopStatus = async (req, res) => {
  try {
    const { status, reason } = req.body;

    if (!['approved', 'suspended', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Statut invalide.'
      });
    }

    const shop = await Shop.findById(req.params.id);

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Boutique non trouvée.'
      });
    }

    shop.status = status;
    shop.statusReason = reason || '';
    await shop.save();

    // Notify shop owner
    const owner = await User.findById(shop.ownerId);
    if (owner && status === 'approved') {
      try {
        await emailService.sendShopApprovedEmail(owner, shop);
      } catch (emailError) {
        console.error('Failed to send approval email:', emailError);
      }
    }

    res.json({
      success: true,
      message: `Boutique ${status === 'approved' ? 'approuvée' : status === 'suspended' ? 'suspendue' : 'rejetée'}.`,
      data: { shop }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du statut.'
    });
  }
};

/**
 * @desc Get all categories
 * @route GET /api/admin/categories
 * @access Admin
 */
const getCategories = async (req, res) => {
  try {
    const { tree } = req.query;

    if (tree === 'true') {
      const categories = await Category.getTree();
      return res.json({
        success: true,
        data: { categories }
      });
    }

    const categories = await Category.find()
      .populate('parentId', 'name')
      .sort({ order: 1, name: 1 });

    res.json({
      success: true,
      data: { categories }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des catégories.'
    });
  }
};

/**
 * @desc Create category
 * @route POST /api/admin/categories
 * @access Admin
 */
const createCategory = async (req, res) => {
  try {
    const { name, description, parentId, order, isActive } = req.body;

    const category = await Category.create({
      name,
      description,
      parentId: parentId || null,
      order: order || 0,
      isActive: isActive !== false
    });

    res.status(201).json({
      success: true,
      message: 'Catégorie créée.',
      data: { category }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la catégorie.'
    });
  }
};

/**
 * @desc Update category
 * @route PUT /api/admin/categories/:id
 * @access Admin
 */
const updateCategory = async (req, res) => {
  try {
    const allowedFields = ['name', 'description', 'parentId', 'order', 'isActive', 'image', 'icon', 'isFeatured'];
    const updates = {};

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const category = await Category.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Catégorie non trouvée.'
      });
    }

    res.json({
      success: true,
      message: 'Catégorie mise à jour.',
      data: { category }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la catégorie.'
    });
  }
};

/**
 * @desc Delete category
 * @route DELETE /api/admin/categories/:id
 * @access Admin
 */
const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Catégorie non trouvée.'
      });
    }

    // Check if category has products
    const productsCount = await Product.countDocuments({ categories: category._id });

    if (productsCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cette catégorie contient ${productsCount} produit(s). Veuillez d'abord les déplacer.`
      });
    }

    await category.deleteOne();

    res.json({
      success: true,
      message: 'Catégorie supprimée.'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la catégorie.'
    });
  }
};

/**
 * @desc Get all tickets
 * @route GET /api/admin/tickets
 * @access Admin
 */
const getTickets = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { status, priority, search } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (search) {
      filter.$or = [
        { subject: { $regex: search, $options: 'i' } },
        { ticketNumber: { $regex: search, $options: 'i' } }
      ];
    }

    const [tickets, total, stats] = await Promise.all([
      Ticket.find(filter)
        .populate('userId', 'firstName lastName email')
        .populate('shopId', 'name')
        .populate('orderId', 'orderNumber')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Ticket.countDocuments(filter),
      Ticket.getStats()
    ]);

    res.json({
      success: true,
      data: {
        tickets,
        stats,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des tickets.'
    });
  }
};

/**
 * @desc Update ticket
 * @route PUT /api/admin/tickets/:id
 * @access Admin
 */
const updateTicket = async (req, res) => {
  try {
    const { status, priority, assignedTo, message } = req.body;

    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket non trouvé.'
      });
    }

    if (status) ticket.status = status;
    if (priority) ticket.priority = priority;
    if (assignedTo) ticket.assignedTo = assignedTo;

    if (message) {
      ticket.addMessage(req.user._id, 'admin', message);
    }

    await ticket.save();

    res.json({
      success: true,
      message: 'Ticket mis à jour.',
      data: { ticket }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du ticket.'
    });
  }
};

/**
 * @desc Get platform settings
 * @route GET /api/admin/settings
 * @access Admin
 */
const getSettings = async (req, res) => {
  try {
    const settings = await Settings.getPlatformSettings();

    res.json({
      success: true,
      data: { settings }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des paramètres.'
    });
  }
};

/**
 * @desc Update platform settings
 * @route PUT /api/admin/settings
 * @access Admin
 */
const updateSettings = async (req, res) => {
  try {
    const { key, value } = req.body;

    if (!['platform', 'payment', 'delivery', 'notifications', 'email'].includes(key)) {
      return res.status(400).json({
        success: false,
        message: 'Clé de paramètre invalide.'
      });
    }

    await Settings.set(key, value);

    const settings = await Settings.getPlatformSettings();

    res.json({
      success: true,
      message: 'Paramètres mis à jour.',
      data: { settings }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour des paramètres.'
    });
  }
};

/**
 * @desc Get all transactions
 * @route GET /api/admin/transactions
 * @access Admin
 */
const getTransactions = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { status, startDate, endDate } = req.query;

    const filter = { 'payment.status': { $in: ['completed', 'refunded'] } };

    if (status) filter['payment.status'] = status;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('userId', 'firstName lastName email')
        .select('orderNumber total payment createdAt items')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        transactions: orders,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des transactions.'
    });
  }
};

/**
 * @desc Get all users
 * @route GET /api/admin/users
 * @access Admin
 */
const getUsers = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { role, search, isActive } = req.query;

    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (search) {
      filter.$or = [
        { email: { $regex: search, $options: 'i' } },
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } }
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password -refreshToken -passwordResetToken')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        users,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des utilisateurs.'
    });
  }
};

/**
 * @desc Update user status
 * @route PUT /api/admin/users/:id/status
 * @access Admin
 */
const updateUserStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé.'
      });
    }

    if (user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Impossible de modifier un administrateur.'
      });
    }

    user.isActive = isActive;
    await user.save();

    res.json({
      success: true,
      message: `Utilisateur ${isActive ? 'activé' : 'désactivé'}.`,
      data: { user }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du statut.'
    });
  }
};

/**
 * @desc Promote user to shop role (create shop and assign box)
 * @route POST /api/admin/users/:id/promote-to-vendor
 * @access Admin
 */
const promoteToVendor = async (req, res) => {
  try {
    const { shopName, boxId, categoryId } = req.body;

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé.'
      });
    }

    if (user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Impossible de modifier un administrateur.'
      });
    }

    if (user.role === 'shop') {
      return res.status(400).json({
        success: false,
        message: 'Cet utilisateur est déjà un vendeur.'
      });
    }

    // Check if box is available if provided
    let box = null;
    if (boxId) {
      const Box = require('../models/Box');
      box = await Box.findById(boxId);
      if (!box) {
        return res.status(404).json({
          success: false,
          message: 'Box non trouvé.'
        });
      }
      if (box.currentShopId) {
        return res.status(400).json({
          success: false,
          message: 'Ce box est déjà occupé.'
        });
      }
    }

    // Create shop
    const shop = await Shop.create({
      name: shopName || `Boutique de ${user.firstName}`,
      ownerId: user._id,
      category: categoryId || null,
      boxId: boxId || null,
      status: 'approved',
      contact: {
        email: user.email,
        phone: user.phone || ''
      }
    });

    // Update user role
    user.role = 'shop';
    user.shopId = shop._id;
    await user.save();

    // Update box if assigned
    if (box) {
      box.currentShopId = shop._id;
      box.occupancy = {
        status: 'occupied',
        since: new Date()
      };
      await box.save();
    }

    // Send notification email
    try {
      await emailService.sendShopApprovedEmail(user, shop);
    } catch (emailError) {
      console.error('Failed to send notification email:', emailError);
    }

    res.status(201).json({
      success: true,
      message: 'Utilisateur promu vendeur avec succès.',
      data: { user, shop }
    });
  } catch (error) {
    console.error('Promote to vendor error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la promotion de l\'utilisateur.'
    });
  }
};

module.exports = {
  getDashboard,
  getShops,
  getShop,
  updateShopStatus,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getTickets,
  updateTicket,
  getSettings,
  updateSettings,
  getTransactions,
  getUsers,
  updateUserStatus,
  promoteToVendor
};
