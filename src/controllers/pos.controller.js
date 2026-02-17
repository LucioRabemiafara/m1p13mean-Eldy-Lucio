const Order = require('../models/Order');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const Shop = require('../models/Shop');

/**
 * @desc Search products for POS
 * @route GET /api/shop/pos/products
 * @access Private (Shop Owner)
 */
const searchProducts = async (req, res) => {
  try {
    const { search, barcode, category, limit = 20 } = req.query;
    const shopId = req.user.shopId;

    const filter = {
      shopId,
      isActive: true
    };

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { barcode: search }
      ];
    }

    if (barcode) {
      filter.barcode = barcode;
    }

    if (category) {
      filter.categoryId = category;
    }

    const products = await Product.find(filter)
      .select('name images basePrice compareAtPrice stock variations sku barcode')
      .limit(parseInt(limit))
      .lean();

    // Format products for POS display
    const formattedProducts = products.map(product => {
      const items = [];

      // If product has variations, create an item for each option
      if (product.variations && product.variations.length > 0) {
        product.variations.forEach(variation => {
          variation.options.forEach(option => {
            // Price is basePrice + priceModifier
            const price = product.basePrice + (option.priceModifier || 0);
            items.push({
              productId: product._id,
              variationId: variation._id,
              optionId: option._id,
              name: product.name,
              variantName: `${variation.name}: ${option.value}`,
              image: option.image || product.images?.[0] || null,
              price,
              stock: option.stock,
              sku: option.sku || product.sku,
              barcode: product.barcode
            });
          });
        });
      } else {
        // Simple product without variations
        items.push({
          productId: product._id,
          variationId: null,
          optionId: null,
          name: product.name,
          variantName: null,
          image: product.images?.[0] || null,
          price: product.basePrice,
          stock: product.stock,
          sku: product.sku,
          barcode: product.barcode
        });
      }

      return items;
    }).flat();

    res.json({
      success: true,
      data: {
        products: formattedProducts
      }
    });
  } catch (error) {
    console.error('POS search products error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche des produits.'
    });
  }
};

/**
 * @desc Create POS order (in-store sale)
 * @route POST /api/shop/pos/orders
 * @access Private (Shop Owner)
 */
const createPosOrder = async (req, res) => {
  try {
    const { items, paymentMethod, customerName, customerPhone, cashReceived, notes } = req.body;
    const shopId = req.user.shopId;
    const cashierName = `${req.user.firstName} ${req.user.lastName}`;

    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Le panier est vide.'
      });
    }

    // Validate and get product details
    const orderItems = [];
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
          message: `Produit non trouvé: ${item.productId}`
        });
      }

      let price = product.basePrice;
      let stock = product.stock;
      let variationInfo = null;

      // Handle variations
      if (item.variationId && item.optionId) {
        const variation = product.variations.id(item.variationId);
        const option = variation?.options.id(item.optionId);

        if (!option) {
          return res.status(400).json({
            success: false,
            message: `Variante non trouvée pour ${product.name}`
          });
        }

        price = product.basePrice + (option.priceModifier || 0);
        stock = option.stock;
        variationInfo = {
          variationId: variation._id,
          optionId: option._id,
          variationName: variation.name,
          optionValue: option.value
        };
      }

      // Check stock
      if (stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Stock insuffisant pour ${product.name}. Disponible: ${stock}`
        });
      }

      const itemTotal = price * item.quantity;
      subtotal += itemTotal;

      orderItems.push({
        productId: product._id,
        shopId,
        name: product.name,
        image: product.images?.[0] || null,
        variation: variationInfo,
        quantity: item.quantity,
        unitPrice: price,
        total: itemTotal
      });
    }

    // Calculate change for cash payments
    let changeGiven = 0;
    if (paymentMethod === 'cash' && cashReceived) {
      if (cashReceived < subtotal) {
        return res.status(400).json({
          success: false,
          message: 'Montant reçu insuffisant.'
        });
      }
      changeGiven = cashReceived - subtotal;
    }

    // Create the order
    const order = new Order({
      items: orderItems,
      status: 'delivered', // POS orders are immediately completed
      deliveryMethod: 'pickup',
      pickupInfo: {
        shopId
      },
      subtotal,
      deliveryFee: 0,
      serviceFee: 0,
      discount: 0,
      total: subtotal,
      payment: {
        method: paymentMethod,
        status: 'completed',
        paidAt: new Date()
      },
      notes: {
        customer: notes || null,
        internal: 'Vente en caisse'
      },
      metadata: {
        source: 'pos'
      },
      posData: {
        cashierName,
        customerName: customerName || 'Client de passage',
        customerPhone: customerPhone || null,
        cashReceived: cashReceived || null,
        changeGiven
      }
    });

    // Add initial status to history
    order.statusHistory.push({
      status: 'delivered',
      changedBy: req.user._id,
      note: 'Vente en caisse',
      timestamp: new Date()
    });

    await order.save();

    // Update stock for each item
    for (const item of items) {
      const product = await Product.findById(item.productId);

      if (item.variationId && item.optionId) {
        // Update variation stock
        const variation = product.variations.id(item.variationId);
        const option = variation.options.id(item.optionId);
        const previousStock = option.stock;
        option.stock -= item.quantity;
        await product.save();

        // Record stock movement
        await StockMovement.create({
          shopId,
          productId: item.productId,
          variationId: item.variationId,
          optionId: item.optionId,
          type: 'order',
          quantity: -item.quantity,
          previousStock,
          newStock: option.stock,
          reason: 'Vente en caisse',
          orderId: order._id,
          createdBy: req.user._id
        });
      } else {
        // Update simple product stock
        const previousStock = product.stock;
        product.stock -= item.quantity;
        await product.save();

        // Record stock movement
        await StockMovement.create({
          shopId,
          productId: item.productId,
          type: 'order',
          quantity: -item.quantity,
          previousStock,
          newStock: product.stock,
          reason: 'Vente en caisse',
          orderId: order._id,
          createdBy: req.user._id
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Vente enregistrée avec succès.',
      data: {
        order: {
          _id: order._id,
          orderNumber: order.orderNumber,
          items: order.items,
          subtotal: order.subtotal,
          total: order.total,
          payment: order.payment,
          posData: order.posData,
          createdAt: order.createdAt
        }
      }
    });
  } catch (error) {
    console.error('POS create order error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'enregistrement de la vente.'
    });
  }
};

/**
 * @desc Get POS orders history
 * @route GET /api/shop/pos/orders
 * @access Private (Shop Owner)
 */
const getPosOrders = async (req, res) => {
  try {
    const { page = 1, limit = 20, startDate, endDate } = req.query;
    const shopId = req.user.shopId;

    const filter = {
      'items.shopId': shopId,
      'metadata.source': 'pos'
    };

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit))
      .lean();

    const total = await Order.countDocuments(filter);

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('POS get orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des ventes.'
    });
  }
};

/**
 * @desc Get POS daily summary
 * @route GET /api/shop/pos/summary
 * @access Private (Shop Owner)
 */
const getDailySummary = async (req, res) => {
  try {
    const { date } = req.query;
    const shopId = req.user.shopId;

    const targetDate = date ? new Date(date) : new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const orders = await Order.find({
      'items.shopId': shopId,
      'metadata.source': 'pos',
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    }).lean();

    const summary = {
      date: targetDate.toISOString().split('T')[0],
      totalOrders: orders.length,
      totalRevenue: orders.reduce((sum, o) => sum + o.total, 0),
      totalItems: orders.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0), 0),
      paymentBreakdown: {
        cash: orders.filter(o => o.payment.method === 'cash').reduce((sum, o) => sum + o.total, 0),
        card: orders.filter(o => o.payment.method === 'card').reduce((sum, o) => sum + o.total, 0)
      },
      averageOrderValue: orders.length > 0 ? orders.reduce((sum, o) => sum + o.total, 0) / orders.length : 0
    };

    res.json({
      success: true,
      data: { summary }
    });
  } catch (error) {
    console.error('POS daily summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du calcul du résumé.'
    });
  }
};

/**
 * @desc Get single POS order (for receipt)
 * @route GET /api/shop/pos/orders/:id
 * @access Private (Shop Owner)
 */
const getPosOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const shopId = req.user.shopId;

    const order = await Order.findOne({
      _id: id,
      'items.shopId': shopId,
      'metadata.source': 'pos'
    }).lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Vente non trouvée.'
      });
    }

    // Get shop info for receipt
    const shop = await Shop.findById(shopId).select('name address phone').lean();

    res.json({
      success: true,
      data: {
        order,
        shop
      }
    });
  } catch (error) {
    console.error('POS get order error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la vente.'
    });
  }
};

module.exports = {
  searchProducts,
  createPosOrder,
  getPosOrders,
  getDailySummary,
  getPosOrder
};
