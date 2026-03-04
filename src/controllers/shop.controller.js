const Shop = require('../models/Shop');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Promotion = require('../models/Promotion');
const CategoryProduct = require('../models/CategoryProduct');
const { getPagination, buildPaginationResponse, getDateRange } = require('../utils/helpers');
const { emitToUser } = require('../config/socket');

/**
 * @desc Get shop dashboard
 * @route GET /api/shop/dashboard
 * @access Shop Owner
 */
const getDashboard = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { period = 'month' } = req.query;
    const { startDate, endDate } = getDateRange(period);

    // Calculate previous period for growth comparison
    const periodDuration = endDate - startDate;
    const previousStartDate = new Date(startDate.getTime() - periodDuration);
    const previousEndDate = new Date(startDate.getTime() - 1);

    // Get statistics in parallel
    const [
      shop,
      totalProducts,
      activeProducts,
      orderStats,
      previousOrderStats,
      recentOrders,
      lowStockProducts,
      topProducts,
      ordersByStatus,
      totalVisits
    ] = await Promise.all([
      Shop.findById(shopId),
      Product.countDocuments({ shopId }),
      Product.countDocuments({ shopId, isActive: true }),
      Order.aggregate([
        { $unwind: '$items' },
        {
          $match: {
            'items.shopId': shopId,
            createdAt: { $gte: startDate, $lte: endDate },
            'payment.status': 'completed'
          }
        },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: { $sum: '$items.total' },
            avgOrderValue: { $avg: '$items.total' }
          }
        }
      ]),
      // Previous period stats for growth calculation
      Order.aggregate([
        { $unwind: '$items' },
        {
          $match: {
            'items.shopId': shopId,
            createdAt: { $gte: previousStartDate, $lte: previousEndDate },
            'payment.status': 'completed'
          }
        },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: { $sum: '$items.total' }
          }
        }
      ]),
      Order.find({ 'items.shopId': shopId })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('userId', 'firstName lastName')
        .select('orderNumber total status createdAt items'),
      Product.find({
        shopId,
        isActive: true,
        $or: [
          { stock: { $lte: 5 } },
          { 'variations.options.stock': { $lte: 5 } }
        ]
      }).limit(10).select('name stock variations images'),
      Order.aggregate([
        { $unwind: '$items' },
        {
          $match: {
            'items.shopId': shopId,
            createdAt: { $gte: startDate, $lte: endDate }
          }
        },
        {
          $lookup: {
            from: 'products',
            localField: 'items.productId',
            foreignField: '_id',
            as: 'product'
          }
        },
        { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: '$items.productId',
            name: { $first: '$items.name' },
            image: { $first: { $arrayElemAt: ['$product.images', 0] } },
            totalSold: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.total' },
            stock: { $first: '$product.stock' }
          }
        },
        { $sort: { totalSold: -1 } },
        { $limit: 5 }
      ]),
      Order.aggregate([
        { $match: { 'items.shopId': shopId } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      // Estimate visits based on product views (if tracked) or use order count as proxy
      Shop.findById(shopId).select('stats.totalViews')
    ]);

    // Calculate growth percentages
    const currentRevenue = orderStats[0]?.totalRevenue || 0;
    const previousRevenue = previousOrderStats[0]?.totalRevenue || 0;
    const currentOrders = orderStats[0]?.totalOrders || 0;
    const previousOrders = previousOrderStats[0]?.totalOrders || 0;

    const revenueGrowth = previousRevenue > 0
      ? ((currentRevenue - previousRevenue) / previousRevenue * 100).toFixed(1)
      : currentRevenue > 0 ? 100 : 0;

    const ordersGrowth = previousOrders > 0
      ? ((currentOrders - previousOrders) / previousOrders * 100).toFixed(1)
      : currentOrders > 0 ? 100 : 0;

    // Estimate conversion rate (orders / estimated visits)
    // Using a simplified calculation: 2-5% is typical for ecommerce
    const estimatedVisits = totalVisits?.stats?.totalViews || (currentOrders * 25);
    const conversionRate = estimatedVisits > 0
      ? ((currentOrders / estimatedVisits) * 100).toFixed(2)
      : 0;

    // Process orders to only include shop's items
    const processedOrders = recentOrders.map(order => {
      const shopItems = order.items.filter(item =>
        item.shopId.toString() === shopId.toString()
      );
      return {
        ...order.toObject(),
        items: shopItems,
        shopTotal: shopItems.reduce((sum, item) => sum + item.total, 0)
      };
    });

    res.json({
      success: true,
      data: {
        shop: {
          name: shop.name,
          status: shop.status,
          rating: shop.rating
        },
        overview: {
          totalProducts,
          activeProducts,
          totalOrders: currentOrders,
          totalRevenue: currentRevenue,
          avgOrderValue: orderStats[0]?.avgOrderValue || 0
        },
        growth: {
          revenueGrowth: parseFloat(revenueGrowth),
          ordersGrowth: parseFloat(ordersGrowth),
          conversionRate: parseFloat(conversionRate)
        },
        recentOrders: processedOrders,
        lowStockProducts,
        topProducts: topProducts.map(p => ({
          _id: p._id,
          name: p.name,
          image: p.image,
          sold: p.totalSold,
          revenue: p.revenue,
          stock: p.stock || 0
        })),
        ordersByStatus: ordersByStatus.reduce((acc, s) => ({
          ...acc,
          [s._id]: s.count
        }), {})
      }
    });
  } catch (error) {
    console.error('Shop dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du dashboard.'
    });
  }
};

/**
 * @desc Get shop profile
 * @route GET /api/shop/profile
 * @access Shop Owner
 */
const getProfile = async (req, res) => {
  try {
    const shop = await Shop.findById(req.user.shopId)
      .populate('category', 'name');

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Boutique non trouvée.'
      });
    }

    res.json({
      success: true,
      data: { shop }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du profil.'
    });
  }
};

/**
 * @desc Update shop profile
 * @route PUT /api/shop/profile
 * @access Shop Owner
 */
const updateProfile = async (req, res) => {
  try {
    const allowedFields = [
      'name', 'description', 'shortDescription', 'category',
      'contact', 'address', 'hours', 'socialLinks', 'tags'
    ];

    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const shop = await Shop.findByIdAndUpdate(
      req.user.shopId,
      updates,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Profil mis à jour.',
      data: { shop }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du profil.'
    });
  }
};

/**
 * @desc Upload shop logo/banner (stored as Base64 in database)
 * @route POST /api/shop/upload/:type
 * @access Shop Owner
 */
const uploadImage = async (req, res) => {
  try {
    const { type } = req.params;

    if (!['logo', 'banner'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Type d\'image invalide.'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Aucune image fournie.'
      });
    }

    // Convert file to Base64
    const { fileToBase64 } = require('../middleware/upload.middleware');
    const base64Image = fileToBase64(req.file);

    const shop = await Shop.findByIdAndUpdate(
      req.user.shopId,
      { [type]: base64Image },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Image téléchargée.',
      data: { [type]: shop[type] }
    });
  } catch (error) {
    console.error('Upload shop image error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du téléchargement de l\'image.'
    });
  }
};

/**
 * @desc Get shop products
 * @route GET /api/shop/products
 * @access Shop Owner
 */
const getProducts = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { search, category, isActive, sort = '-createdAt' } = req.query;

    const filter = { shopId: req.user.shopId };

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by category using CategoryProduct
    if (category) {
      const categoryProducts = await CategoryProduct.find({ categoryId: category }).select('productId');
      const productIds = categoryProducts.map(cp => cp.productId);
      filter._id = { $in: productIds };
    }

    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter)
    ]);

    // Fetch categories for each product
    const productIds = products.map(p => p._id);
    const categoryProducts = await CategoryProduct.find({
      productId: { $in: productIds }
    }).populate('categoryId', 'name slug');

    // Map categories to products
    const productsWithCategories = products.map(product => {
      const productCategories = categoryProducts
        .filter(cp => cp.productId.toString() === product._id.toString())
        .map(cp => cp.categoryId);
      return { ...product, categories: productCategories };
    });

    res.json({
      success: true,
      data: {
        products: productsWithCategories,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des produits.'
    });
  }
};

/**
 * @desc Get single product
 * @route GET /api/shop/products/:id
 * @access Shop Owner
 */
const getProduct = async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      shopId: req.user.shopId
    }).lean();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    // Get categories for this product
    const categoryProducts = await CategoryProduct.find({ productId: product._id })
      .populate('categoryId', 'name slug');
    product.categories = categoryProducts.map(cp => cp.categoryId);

    res.json({
      success: true,
      data: { product }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du produit.'
    });
  }
};

/**
 * @desc Create product
 * @route POST /api/shop/products
 * @access Shop Owner
 */
const createProduct = async (req, res) => {
  try {
    const { categories, ...restData } = req.body;
    const productData = {
      ...restData,
      shopId: req.user.shopId
    };

    const product = await Product.create(productData);

    // Add categories through CategoryProduct
    if (categories && categories.length > 0) {
      await product.setCategories(categories);
    }

    // Update shop product count
    await Shop.findByIdAndUpdate(req.user.shopId, {
      $inc: { 'stats.totalProducts': 1 }
    });

    // Get categories for response
    const productCategories = await product.getCategories();

    res.status(201).json({
      success: true,
      message: 'Produit créé.',
      data: { product: { ...product.toObject(), categories: productCategories } }
    });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du produit.'
    });
  }
};

/**
 * @desc Update product
 * @route PUT /api/shop/products/:id
 * @access Shop Owner
 */
const updateProduct = async (req, res) => {
  try {
    const allowedFields = [
      'name', 'description', 'shortDescription', 'basePrice', 'compareAtPrice',
      'variations', 'stock', 'sku', 'barcode', 'weight',
      'dimensions', 'isActive', 'isFeatured', 'tags', 'images'
    ];

    const { categories, ...restBody } = req.body;
    const updates = {};
    allowedFields.forEach(field => {
      if (restBody[field] !== undefined) {
        updates[field] = restBody[field];
      }
    });

    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, shopId: req.user.shopId },
      updates,
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    // Update categories if provided
    if (categories !== undefined) {
      await product.setCategories(categories);
    }

    // Get categories for response
    const productCategories = await product.getCategories();

    res.json({
      success: true,
      message: 'Produit mis à jour.',
      data: { product: { ...product.toObject(), categories: productCategories } }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du produit.'
    });
  }
};

/**
 * @desc Delete product
 * @route DELETE /api/shop/products/:id
 * @access Shop Owner
 */
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({
      _id: req.params.id,
      shopId: req.user.shopId
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    // Delete CategoryProduct associations
    await CategoryProduct.deleteMany({ productId: product._id });

    // Update shop product count
    await Shop.findByIdAndUpdate(req.user.shopId, {
      $inc: { 'stats.totalProducts': -1 }
    });

    res.json({
      success: true,
      message: 'Produit supprimé.'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du produit.'
    });
  }
};

/**
 * @desc Upload product images (stored as Base64 in database)
 * @route POST /api/shop/products/:id/images
 * @access Shop Owner
 */
const uploadProductImages = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Aucune image fournie.'
      });
    }

    // Convert files to Base64
    const { filesToBase64 } = require('../middleware/upload.middleware');
    const base64Images = filesToBase64(req.files);

    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, shopId: req.user.shopId },
      { $push: { images: { $each: base64Images } } },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    res.json({
      success: true,
      message: 'Images téléchargées.',
      data: { images: product.images }
    });
  } catch (error) {
    console.error('Upload product images error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du téléchargement des images.'
    });
  }
};

/**
 * @desc Delete product image
 * @route DELETE /api/shop/products/:id/images/:imageIndex
 * @access Shop Owner
 */
const deleteProductImage = async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      shopId: req.user.shopId
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    const imageIndex = parseInt(req.params.imageIndex);
    if (imageIndex < 0 || imageIndex >= product.images.length) {
      return res.status(400).json({
        success: false,
        message: 'Index d\'image invalide.'
      });
    }

    product.images.splice(imageIndex, 1);
    await product.save();

    res.json({
      success: true,
      message: 'Image supprimée.',
      data: { images: product.images }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de l\'image.'
    });
  }
};

/**
 * @desc Get shop orders
 * @route GET /api/shop/orders
 * @access Shop Owner
 */
const getOrders = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { status, startDate, endDate } = req.query;

    const filter = { 'items.shopId': req.user.shopId };

    if (status) filter.status = status;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('userId', 'firstName lastName email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(filter)
    ]);

    // Filter items to only show shop's items
    const processedOrders = orders.map(order => {
      const shopItems = order.items.filter(item =>
        item.shopId.toString() === req.user.shopId.toString()
      );
      return {
        ...order.toObject(),
        items: shopItems,
        shopTotal: shopItems.reduce((sum, item) => sum + item.total, 0)
      };
    });

    res.json({
      success: true,
      data: {
        orders: processedOrders,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des commandes.'
    });
  }
};

/**
 * @desc Get single order
 * @route GET /api/shop/orders/:id
 * @access Shop Owner
 */
const getOrder = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      'items.shopId': req.user.shopId
    }).populate('userId', 'firstName lastName email phone addresses');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Commande non trouvée.'
      });
    }

    // Filter items
    const shopItems = order.items.filter(item =>
      item.shopId.toString() === req.user.shopId.toString()
    );

    res.json({
      success: true,
      data: {
        order: {
          ...order.toObject(),
          items: shopItems,
          shopTotal: shopItems.reduce((sum, item) => sum + item.total, 0)
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la commande.'
    });
  }
};

/**
 * @desc Update order status
 * @route PUT /api/shop/orders/:id/status
 * @access Shop Owner
 */
const updateOrderStatus = async (req, res) => {
  try {
    const { status, note } = req.body;

    const allowedStatuses = ['confirmed', 'preparing', 'ready'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Statut invalide pour un gérant de boutique.'
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      'items.shopId': req.user.shopId
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Commande non trouvée.'
      });
    }

    await order.updateStatus(status, req.user._id, note);

    // Notify customer
    emitToUser(order.userId.toString(), 'order_status_update', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      status
    });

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
};

/**
 * @desc Confirm pickup payment (mark order as paid when customer pays at store)
 * @route PUT /api/shop/orders/:id/confirm-payment
 * @access Shop Owner
 */
const confirmPickupPayment = async (req, res) => {
  try {
    const { paymentMethod = 'cash' } = req.body;

    const order = await Order.findOne({
      _id: req.params.id,
      'items.shopId': req.user.shopId,
      deliveryMethod: 'pickup',
      'payment.status': 'pending'
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Commande non trouvée ou déjà payée.'
      });
    }

    // Update payment status
    order.payment.status = 'completed';
    order.payment.method = paymentMethod;
    order.payment.paidAt = new Date();
    order.payment.confirmedBy = req.user._id;

    // Update order status to completed if it was ready
    if (order.status === 'ready') {
      await order.updateStatus('completed', req.user._id, 'Paiement confirmé et commande retirée');
    }

    await order.save();

    // Generate invoice now that payment is confirmed
    try {
      const invoiceService = require('../services/invoice.service');
      await invoiceService.generateInvoice(order._id);
    } catch (invoiceError) {
      console.error('Failed to generate invoice:', invoiceError);
    }

    // Notify customer
    emitToUser(order.userId.toString(), 'payment_confirmed', {
      orderId: order._id,
      orderNumber: order.orderNumber
    });

    res.json({
      success: true,
      message: 'Paiement confirmé.',
      data: { order }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la confirmation du paiement.'
    });
  }
};

/**
 * @desc Get promotions
 * @route GET /api/shop/promotions
 * @access Shop Owner
 */
const getPromotions = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { isActive } = req.query;

    const filter = { shopId: req.user.shopId };
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const [promotions, total] = await Promise.all([
      Promotion.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Promotion.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        promotions,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des promotions.'
    });
  }
};

/**
 * @desc Create promotion
 * @route POST /api/shop/promotions
 * @access Shop Owner
 */
const createPromotion = async (req, res) => {
  try {
    const promotionData = {
      ...req.body,
      shopId: req.user.shopId
    };

    const promotion = await Promotion.create(promotionData);

    res.status(201).json({
      success: true,
      message: 'Promotion créée.',
      data: { promotion }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Ce code promo existe déjà.'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la promotion.'
    });
  }
};

/**
 * @desc Update promotion
 * @route PUT /api/shop/promotions/:id
 * @access Shop Owner
 */
const updatePromotion = async (req, res) => {
  try {
    const allowedFields = [
      'name', 'description', 'type', 'value', 'minPurchase', 'maxDiscount',
      'usageLimit', 'usagePerUser', 'startDate', 'endDate', 'isActive',
      'applicableProducts', 'applicableCategories', 'conditions'
    ];

    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const promotion = await Promotion.findOneAndUpdate(
      { _id: req.params.id, shopId: req.user.shopId },
      updates,
      { new: true, runValidators: true }
    );

    if (!promotion) {
      return res.status(404).json({
        success: false,
        message: 'Promotion non trouvée.'
      });
    }

    res.json({
      success: true,
      message: 'Promotion mise à jour.',
      data: { promotion }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la promotion.'
    });
  }
};

/**
 * @desc Delete promotion
 * @route DELETE /api/shop/promotions/:id
 * @access Shop Owner
 */
const deletePromotion = async (req, res) => {
  try {
    const promotion = await Promotion.findOneAndDelete({
      _id: req.params.id,
      shopId: req.user.shopId
    });

    if (!promotion) {
      return res.status(404).json({
        success: false,
        message: 'Promotion non trouvée.'
      });
    }

    res.json({
      success: true,
      message: 'Promotion supprimée.'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la promotion.'
    });
  }
};

/**
 * @desc Get shop statistics
 * @route GET /api/shop/stats
 * @access Shop Owner
 */
const getStats = async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    const { startDate, endDate } = getDateRange(period);
    const shopId = req.user.shopId;

    const [salesByDay, salesByCategory, topProducts] = await Promise.all([
      Order.aggregate([
        { $unwind: '$items' },
        {
          $match: {
            'items.shopId': shopId,
            createdAt: { $gte: startDate, $lte: endDate },
            'payment.status': 'completed'
          }
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenue: { $sum: '$items.total' },
            orders: { $sum: 1 },
            items: { $sum: '$items.quantity' }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      Order.aggregate([
        { $unwind: '$items' },
        {
          $match: {
            'items.shopId': shopId,
            createdAt: { $gte: startDate, $lte: endDate },
            'payment.status': 'completed'
          }
        },
        {
          $lookup: {
            from: 'categoryproducts',
            localField: 'items.productId',
            foreignField: 'productId',
            as: 'categoryProduct'
          }
        },
        { $unwind: { path: '$categoryProduct', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'categories',
            localField: 'categoryProduct.categoryId',
            foreignField: '_id',
            as: 'category'
          }
        },
        { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: '$category._id',
            name: { $first: '$category.name' },
            revenue: { $sum: '$items.total' },
            count: { $sum: '$items.quantity' }
          }
        },
        { $match: { _id: { $ne: null } } },
        { $sort: { revenue: -1 } },
        { $limit: 10 }
      ]),
      Order.aggregate([
        { $unwind: '$items' },
        {
          $match: {
            'items.shopId': shopId,
            createdAt: { $gte: startDate, $lte: endDate },
            'payment.status': 'completed'
          }
        },
        {
          $group: {
            _id: '$items.productId',
            name: { $first: '$items.name' },
            revenue: { $sum: '$items.total' },
            quantity: { $sum: '$items.quantity' }
          }
        },
        { $sort: { quantity: -1 } },
        { $limit: 10 }
      ])
    ]);

    res.json({
      success: true,
      data: {
        salesByDay,
        salesByCategory,
        topProducts,
        period
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques.'
    });
  }
};

/**
 * @desc Get order stats (counts by status)
 * @route GET /api/shop/orders/stats
 * @access Shop Owner
 */
const getOrderStats = async (req, res) => {
  try {
    const shopId = req.user.shopId;

    const stats = await Order.aggregate([
      { $match: { 'items.shopId': shopId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Transform into object
    const statusCounts = {
      pending: 0,
      confirmed: 0,
      preparing: 0,
      ready: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0
    };

    stats.forEach(s => {
      if (statusCounts.hasOwnProperty(s._id)) {
        statusCounts[s._id] = s.count;
      }
    });

    // Calculate totals
    const active = statusCounts.pending + statusCounts.confirmed + statusCounts.preparing + statusCounts.ready;
    const total = Object.values(statusCounts).reduce((a, b) => a + b, 0);

    res.json({
      success: true,
      data: {
        ...statusCounts,
        active,
        total
      }
    });
  } catch (error) {
    console.error('Get order stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques de commandes.'
    });
  }
};

/**
 * @desc Duplicate a product
 * @route POST /api/shop/products/:id/duplicate
 * @access Shop Owner
 */
const duplicateProduct = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const productId = req.params.id;

    const product = await Product.findOne({ _id: productId, shopId });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    // Get original product's categories
    const originalCategories = await product.getCategories();

    // Create duplicate
    const duplicateData = product.toObject();
    delete duplicateData._id;
    delete duplicateData.createdAt;
    delete duplicateData.updatedAt;
    duplicateData.name = `${product.name} (copie)`;
    duplicateData.sku = product.sku ? `${product.sku}-copy` : null;
    duplicateData.isActive = false; // Set as inactive by default
    duplicateData.salesCount = 0;
    duplicateData.rating = { average: 0, count: 0 };

    const newProduct = await Product.create(duplicateData);

    // Copy categories to the new product
    if (originalCategories.length > 0) {
      const categoryIds = originalCategories.map(c => c._id);
      await newProduct.setCategories(categoryIds);
    }

    // Get categories for response
    const productCategories = await newProduct.getCategories();

    res.status(201).json({
      success: true,
      message: 'Produit dupliqué avec succès.',
      data: { product: { ...newProduct.toObject(), categories: productCategories } }
    });
  } catch (error) {
    console.error('Duplicate product error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la duplication du produit.'
    });
  }
};

module.exports = {
  getDashboard,
  getProfile,
  updateProfile,
  uploadImage,
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImages,
  deleteProductImage,
  getOrders,
  getOrder,
  updateOrderStatus,
  confirmPickupPayment,
  getPromotions,
  createPromotion,
  updatePromotion,
  deletePromotion,
  getStats,
  getOrderStats,
  duplicateProduct
};
