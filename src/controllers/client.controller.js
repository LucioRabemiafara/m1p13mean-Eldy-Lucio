const User = require('../models/User');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Promotion = require('../models/Promotion');
const Ticket = require('../models/Ticket');
const Shop = require('../models/Shop');
const StockMovement = require('../models/StockMovement');
const { getPagination, buildPaginationResponse } = require('../utils/helpers');
const emailService = require('../services/email.service');
const paymentService = require('../services/payment.service');
const { emitToShop, emitToUser } = require('../config/socket');

/**
 * @desc Get client profile
 * @route GET /api/client/profile
 * @access Client
 */
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password -refreshToken -passwordResetToken');

    res.json({
      success: true,
      data: { user }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du profil.'
    });
  }
};

/**
 * @desc Update client profile
 * @route PUT /api/client/profile
 * @access Client
 */
const updateProfile = async (req, res) => {
  try {
    const allowedFields = ['firstName', 'lastName', 'phone', 'avatar'];
    const updates = {};

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    ).select('-password -refreshToken');

    res.json({
      success: true,
      message: 'Profil mis à jour.',
      data: { user }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du profil.'
    });
  }
};

/**
 * @desc Get addresses
 * @route GET /api/client/addresses
 * @access Client
 */
const getAddresses = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('addresses');

    res.json({
      success: true,
      data: { addresses: user.addresses }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des adresses.'
    });
  }
};

/**
 * @desc Add address
 * @route POST /api/client/addresses
 * @access Client
 */
const addAddress = async (req, res) => {
  try {
    const { label, street, city, zipCode, country, isDefault } = req.body;

    const user = await User.findById(req.user._id);

    // If setting as default, unset other defaults
    if (isDefault) {
      user.addresses.forEach(addr => {
        addr.isDefault = false;
      });
    }

    user.addresses.push({
      label,
      street,
      city,
      zipCode,
      country: country || 'France',
      isDefault: isDefault || user.addresses.length === 0
    });

    await user.save();

    res.status(201).json({
      success: true,
      message: 'Adresse ajoutée.',
      data: { addresses: user.addresses }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout de l\'adresse.'
    });
  }
};

/**
 * @desc Update address
 * @route PUT /api/client/addresses/:id
 * @access Client
 */
const updateAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const address = user.addresses.id(req.params.id);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Adresse non trouvée.'
      });
    }

    const allowedFields = ['label', 'street', 'city', 'zipCode', 'country', 'isDefault'];
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        address[field] = req.body[field];
      }
    });

    // Handle default address
    if (req.body.isDefault === true) {
      user.addresses.forEach(addr => {
        addr.isDefault = addr._id.toString() === req.params.id;
      });
    }

    await user.save();

    res.json({
      success: true,
      message: 'Adresse mise à jour.',
      data: { addresses: user.addresses }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de l\'adresse.'
    });
  }
};

/**
 * @desc Delete address
 * @route DELETE /api/client/addresses/:id
 * @access Client
 */
const deleteAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const address = user.addresses.id(req.params.id);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Adresse non trouvée.'
      });
    }

    user.addresses.pull(req.params.id);

    // Set new default if needed
    if (address.isDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }

    await user.save();

    res.json({
      success: true,
      message: 'Adresse supprimée.',
      data: { addresses: user.addresses }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de l\'adresse.'
    });
  }
};

/**
 * @desc Get favorites
 * @route GET /api/client/favorites
 * @access Client
 */
const getFavorites = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate({
        path: 'favorites',
        populate: { path: 'shopId', select: 'name slug logo' }
      });

    res.json({
      success: true,
      data: { favorites: user.favorites }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des favoris.'
    });
  }
};

/**
 * @desc Add to favorites
 * @route POST /api/client/favorites/:productId
 * @access Client
 */
const addToFavorites = async (req, res) => {
  try {
    const { productId } = req.params;

    // Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé.'
      });
    }

    const user = await User.findById(req.user._id);

    if (user.favorites.includes(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Produit déjà dans les favoris.'
      });
    }

    user.favorites.push(productId);
    await user.save();

    res.json({
      success: true,
      message: 'Ajouté aux favoris.',
      data: { favoriteCount: user.favorites.length }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout aux favoris.'
    });
  }
};

/**
 * @desc Remove from favorites
 * @route DELETE /api/client/favorites/:productId
 * @access Client
 */
const removeFromFavorites = async (req, res) => {
  try {
    const { productId } = req.params;

    const user = await User.findById(req.user._id);
    user.favorites.pull(productId);
    await user.save();

    res.json({
      success: true,
      message: 'Retiré des favoris.',
      data: { favoriteCount: user.favorites.length }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression des favoris.'
    });
  }
};

/**
 * @desc Get cart
 * @route GET /api/client/cart
 * @access Client
 */
const getCart = async (req, res) => {
  try {
    let cart = await Cart.getOrCreate(req.user._id);

    // Populate product details
    await cart.populate([
      {
        path: 'items.productId',
        select: 'name images basePrice variations isActive stock'
      },
      {
        path: 'items.shopId',
        select: 'name logo status'
      }
    ]);

    // Calculate subtotal
    let subtotal = 0;
    const itemsWithPrices = cart.items.map(item => {
      const product = item.productId;
      if (!product) return null;

      let price = product.basePrice;

      if (item.variation?.variationId && item.variation?.optionId) {
        const variation = product.variations?.id(item.variation.variationId);
        const option = variation?.options?.id(item.variation.optionId);
        if (option) {
          price += option.priceModifier || 0;
        }
      }

      const itemTotal = price * item.quantity;
      subtotal += itemTotal;

      return {
        ...item.toObject(),
        unitPrice: price,
        total: itemTotal
      };
    }).filter(Boolean);

    res.json({
      success: true,
      data: {
        cart: {
          _id: cart._id,
          items: itemsWithPrices,
          itemCount: cart.itemCount,
          subtotal,
          promotionCode: cart.promotionCode
        }
      }
    });
  } catch (error) {
    console.error('Get cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du panier.'
    });
  }
};

/**
 * @desc Add to cart
 * @route POST /api/client/cart
 * @access Client
 */
const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1, variation } = req.body;

    // Validate product
    const product = await Product.findById(productId).populate('shopId');

    if (!product || !product.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé ou indisponible.'
      });
    }

    if (product.shopId.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Cette boutique n\'est pas disponible.'
      });
    }

    // Check stock
    const hasStock = product.checkStock(
      variation?.variationId,
      variation?.optionId,
      quantity
    );

    if (!hasStock) {
      return res.status(400).json({
        success: false,
        message: 'Stock insuffisant.'
      });
    }

    // Get or create cart
    const cart = await Cart.getOrCreate(req.user._id);

    // Add item
    cart.addItem(productId, product.shopId._id, quantity, variation);
    await cart.save();

    res.json({
      success: true,
      message: 'Produit ajouté au panier.',
      data: { itemCount: cart.itemCount }
    });
  } catch (error) {
    console.error('Add to cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout au panier.'
    });
  }
};

/**
 * @desc Update cart item
 * @route PUT /api/client/cart/:itemId
 * @access Client
 */
const updateCartItem = async (req, res) => {
  try {
    const { quantity } = req.body;

    const cart = await Cart.findOne({ userId: req.user._id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Panier non trouvé.'
      });
    }

    cart.updateItemQuantity(req.params.itemId, quantity);
    await cart.save();

    res.json({
      success: true,
      message: 'Panier mis à jour.',
      data: { itemCount: cart.itemCount }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la mise à jour du panier.'
    });
  }
};

/**
 * @desc Remove from cart
 * @route DELETE /api/client/cart/:itemId
 * @access Client
 */
const removeFromCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Panier non trouvé.'
      });
    }

    cart.removeItem(req.params.itemId);
    await cart.save();

    res.json({
      success: true,
      message: 'Produit retiré du panier.',
      data: { itemCount: cart.itemCount }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression.'
    });
  }
};

/**
 * @desc Clear cart
 * @route DELETE /api/client/cart
 * @access Client
 */
const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id });

    if (cart) {
      cart.clear();
      await cart.save();
    }

    res.json({
      success: true,
      message: 'Panier vidé.'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du panier.'
    });
  }
};

/**
 * @desc Apply promo code
 * @route POST /api/client/cart/promo
 * @access Client
 */
const applyPromoCode = async (req, res) => {
  try {
    const { code, shopId } = req.body;

    const promotion = await Promotion.findByCode(code, shopId);

    if (!promotion) {
      return res.status(404).json({
        success: false,
        message: 'Code promo invalide ou expiré.'
      });
    }

    const cart = await Cart.getOrCreate(req.user._id);

    // Validate promotion
    const subtotal = await cart.calculateSubtotal();
    const validation = await promotion.validateForUser(req.user._id, cart.items, subtotal);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0]
      });
    }

    cart.promotionCode = code;
    await cart.save();

    const discount = promotion.calculateDiscount(subtotal);

    res.json({
      success: true,
      message: 'Code promo appliqué.',
      data: {
        promotion: {
          code: promotion.code,
          type: promotion.type,
          value: promotion.value,
          discount
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'application du code promo.'
    });
  }
};

/**
 * @desc Checkout
 * @route POST /api/client/checkout
 * @access Client
 */
const checkout = async (req, res) => {
  try {
    const {
      deliveryMethod,
      deliveryAddress,
      pickupShopId,
      paymentMethod,
      notes
    } = req.body;

    // Get cart
    const cart = await Cart.getOrCreate(req.user._id);

    if (cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Votre panier est vide.'
      });
    }

    // Validate cart
    const validation = await cart.validateItems();
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: 'Certains articles ne sont plus disponibles.',
        errors: validation.errors
      });
    }

    // Build order items
    const orderItems = [];
    for (const item of cart.items) {
      const product = await Product.findById(item.productId);
      if (!product) continue;

      let price = product.basePrice;
      let variationData = null;

      if (item.variation?.variationId && item.variation?.optionId) {
        const variation = product.variations.id(item.variation.variationId);
        const option = variation?.options?.id(item.variation.optionId);
        if (option) {
          price += option.priceModifier || 0;
          variationData = {
            variationId: item.variation.variationId,
            optionId: item.variation.optionId,
            variationName: variation.name,
            optionValue: option.value
          };
        }
      }

      orderItems.push({
        productId: product._id,
        shopId: item.shopId,
        name: product.name,
        image: product.images[0],
        variation: variationData,
        quantity: item.quantity,
        unitPrice: price,
        total: price * item.quantity
      });
    }

    // Calculate totals
    let subtotal = orderItems.reduce((sum, item) => sum + item.total, 0);
    let discount = 0;
    let promotionId = null;

    // Apply promotion
    if (cart.promotionCode) {
      const shopIds = [...new Set(orderItems.map(i => i.shopId.toString()))];
      for (const shopId of shopIds) {
        const promotion = await Promotion.findByCode(cart.promotionCode, shopId);
        if (promotion) {
          const shopSubtotal = orderItems
            .filter(i => i.shopId.toString() === shopId)
            .reduce((sum, i) => sum + i.total, 0);

          discount += promotion.calculateDiscount(shopSubtotal);
          promotionId = promotion._id;
        }
      }
    }

    // Calculate delivery fee based on zones
    let deliveryFee = 0;
    const deliveryDetails = {};

    if (deliveryMethod === 'delivery' && deliveryAddress) {
      const shopIds = [...new Set(orderItems.map(i => i.shopId.toString()))];

      for (const shopId of shopIds) {
        const shop = await Shop.findById(shopId).select('deliverySettings deliveryZones');

        if (shop?.deliverySettings?.offersDelivery) {
          // Calculate shop subtotal for free delivery threshold check
          const shopSubtotal = orderItems
            .filter(i => i.shopId.toString() === shopId)
            .reduce((sum, i) => sum + i.total, 0);

          // Check free delivery threshold
          if (shop.deliverySettings.freeDeliveryThreshold &&
              shopSubtotal >= shop.deliverySettings.freeDeliveryThreshold) {
            deliveryDetails[shopId] = { fee: 0, freeDelivery: true };
            continue;
          }

          // Find matching zone
          let matchedZone = null;
          for (const zone of shop.deliveryZones) {
            if (!zone.isActive) continue;

            if (zone.type === 'postal_codes' && deliveryAddress.zipCode) {
              if (zone.postalCodes.includes(deliveryAddress.zipCode)) {
                matchedZone = zone;
                break;
              }
            } else if (zone.type === 'cities' && deliveryAddress.city) {
              if (zone.cities.some(c => c.toLowerCase() === deliveryAddress.city.toLowerCase())) {
                matchedZone = zone;
                break;
              }
            }
          }

          if (matchedZone) {
            deliveryDetails[shopId] = {
              fee: matchedZone.deliveryFee,
              zoneName: matchedZone.name,
              estimatedTime: matchedZone.estimatedTime
            };
            deliveryFee += matchedZone.deliveryFee;
          } else if (shop.deliverySettings.defaultDeliveryFee !== undefined) {
            deliveryDetails[shopId] = { fee: shop.deliverySettings.defaultDeliveryFee };
            deliveryFee += shop.deliverySettings.defaultDeliveryFee;
          } else {
            // Default fallback
            deliveryDetails[shopId] = { fee: 5 };
            deliveryFee += 5;
          }
        }
      }
    }

    const total = subtotal + deliveryFee - discount;

    // Handle payment based on delivery method
    let paymentResult = { success: true, transactionId: null };
    let paymentStatus = 'pending';

    // For pickup orders, payment is done at the store - no online payment needed
    if (deliveryMethod === 'pickup') {
      paymentStatus = 'pending'; // Will be paid at pickup
    } else {
      // Process online payment for delivery orders
      paymentResult = await paymentService.processPayment({
        amount: total,
        method: paymentMethod,
        userId: req.user._id
      });
      paymentStatus = paymentResult.success ? 'completed' : 'failed';
    }

    // Create order
    const order = await Order.create({
      userId: req.user._id,
      items: orderItems,
      deliveryMethod,
      deliveryAddress: deliveryMethod === 'delivery' ? deliveryAddress : null,
      pickupInfo: deliveryMethod === 'pickup' ? { shopId: pickupShopId } : null,
      subtotal,
      deliveryFee,
      discount,
      total,
      promotionId,
      promotionCode: cart.promotionCode,
      payment: {
        method: deliveryMethod === 'pickup' ? 'cash' : paymentMethod,
        status: paymentStatus,
        transactionId: paymentResult.transactionId,
        paidAt: paymentStatus === 'completed' ? new Date() : null
      },
      notes: { customer: notes }
    });

    // Update stock and create stock movements
    for (const item of orderItems) {
      const product = await Product.findById(item.productId);
      if (product) {
        // Get previous stock
        let previousStock;
        if (item.variation?.variationId && item.variation?.optionId) {
          const variation = product.variations.id(item.variation.variationId);
          const option = variation?.options?.id(item.variation.optionId);
          previousStock = option ? option.stock : 0;
        } else {
          previousStock = product.stock;
        }

        // Reduce stock
        product.reduceStock(
          item.quantity,
          item.variation?.variationId,
          item.variation?.optionId
        );
        product.salesCount += item.quantity;
        await product.save();

        // Calculate new stock
        const newStock = previousStock - item.quantity;

        // Create stock movement record
        await StockMovement.createMovement({
          productId: product._id,
          shopId: item.shopId,
          variationId: item.variation?.variationId || null,
          optionId: item.variation?.optionId || null,
          type: 'order',
          quantity: -item.quantity,
          previousStock,
          newStock: Math.max(0, newStock),
          reason: 'Commande client',
          reference: { type: 'order', id: order._id },
          createdBy: req.user._id,
          note: `Commande ${order.orderNumber}`
        });
      }
    }

    // Record promotion usage
    if (promotionId) {
      const promotion = await Promotion.findById(promotionId);
      if (promotion) {
        await promotion.recordUsage(req.user._id, order._id);
      }
    }

    // Clear cart
    cart.clear();
    await cart.save();

    // Update shop stats
    const shopIds = [...new Set(orderItems.map(i => i.shopId.toString()))];
    for (const shopId of shopIds) {
      const shopTotal = orderItems
        .filter(i => i.shopId.toString() === shopId)
        .reduce((sum, i) => sum + i.total, 0);

      await Shop.findByIdAndUpdate(shopId, {
        $inc: {
          'stats.totalOrders': 1,
          'stats.totalRevenue': shopTotal
        }
      });

      // Notify shop
      emitToShop(shopId, 'new_order', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        total: shopTotal
      });
    }

    // Generate invoice if payment was completed (not for pickup pending payments)
    let invoiceNumber = null;
    if (paymentStatus === 'completed') {
      try {
        const invoiceService = require('../services/invoice.service');
        const invoiceResult = await invoiceService.generateInvoice(order._id);
        invoiceNumber = invoiceResult.invoiceNumber;
      } catch (invoiceError) {
        console.error('Failed to generate invoice:', invoiceError);
      }
    }

    // Send confirmation email
    const user = await User.findById(req.user._id);
    try {
      await emailService.sendOrderConfirmation(order, user);
    } catch (emailError) {
      console.error('Failed to send order confirmation email:', emailError);
    }

    res.status(201).json({
      success: true,
      message: 'Commande créée avec succès.',
      data: {
        order: {
          _id: order._id,
          orderNumber: order.orderNumber,
          total: order.total,
          status: order.status,
          paymentStatus: order.payment.status,
          invoiceNumber
        }
      }
    });
  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la commande.'
    });
  }
};

/**
 * @desc Get orders
 * @route GET /api/client/orders
 * @access Client
 */
const getOrders = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { status } = req.query;

    const filter = { userId: req.user._id };
    if (status) filter.status = status;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('items.shopId', 'name logo')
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
};

/**
 * @desc Get single order
 * @route GET /api/client/orders/:id
 * @access Client
 */
const getOrder = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      userId: req.user._id
    })
      .populate('items.shopId', 'name logo contact address')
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
};

/**
 * @desc Cancel order
 * @route PUT /api/client/orders/:id/cancel
 * @access Client
 */
const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Commande non trouvée.'
      });
    }

    if (!order.canBeCancelled()) {
      return res.status(400).json({
        success: false,
        message: 'Cette commande ne peut plus être annulée.'
      });
    }

    await order.updateStatus('cancelled', req.user._id, req.body.reason);

    // Restore stock and create stock movements
    for (const item of order.items) {
      const product = await Product.findById(item.productId);
      if (product) {
        let previousStock;
        let newStock;

        if (item.variation?.variationId && item.variation?.optionId) {
          const variation = product.variations.id(item.variation.variationId);
          const option = variation?.options.id(item.variation.optionId);
          if (option) {
            previousStock = option.stock;
            option.stock += item.quantity;
            newStock = option.stock;
          }
        } else {
          previousStock = product.stock;
          product.stock += item.quantity;
          newStock = product.stock;
        }
        await product.save();

        // Create stock movement for return
        await StockMovement.createMovement({
          productId: product._id,
          shopId: item.shopId,
          variationId: item.variation?.variationId || null,
          optionId: item.variation?.optionId || null,
          type: 'return',
          quantity: item.quantity,
          previousStock,
          newStock,
          reason: 'Annulation de commande',
          reference: { type: 'order', id: order._id },
          createdBy: req.user._id,
          note: `Annulation commande ${order.orderNumber}`
        });
      }
    }

    res.json({
      success: true,
      message: 'Commande annulée.',
      data: { order }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'annulation.'
    });
  }
};

/**
 * @desc Create ticket
 * @route POST /api/client/tickets
 * @access Client
 */
const createTicket = async (req, res) => {
  try {
    const { subject, message, category, orderId, shopId } = req.body;

    const ticket = await Ticket.create({
      userId: req.user._id,
      subject,
      category,
      orderId,
      shopId,
      messages: [{
        senderId: req.user._id,
        senderRole: 'client',
        content: message
      }]
    });

    res.status(201).json({
      success: true,
      message: 'Ticket créé.',
      data: { ticket }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du ticket.'
    });
  }
};

/**
 * @desc Get tickets
 * @route GET /api/client/tickets
 * @access Client
 */
const getTickets = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { status } = req.query;

    const filter = { userId: req.user._id };
    if (status) filter.status = status;

    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .populate('orderId', 'orderNumber')
        .populate('shopId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Ticket.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        tickets,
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
 * @desc Get single ticket
 * @route GET /api/client/tickets/:id
 * @access Client
 */
const getTicket = async (req, res) => {
  try {
    const ticket = await Ticket.findOne({
      _id: req.params.id,
      userId: req.user._id
    })
      .populate('orderId', 'orderNumber total status')
      .populate('shopId', 'name logo')
      .populate('messages.senderId', 'firstName lastName avatar');

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket non trouvé.'
      });
    }

    // Mark messages as read
    ticket.markAsRead(req.user._id);
    await ticket.save();

    res.json({
      success: true,
      data: { ticket }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du ticket.'
    });
  }
};

/**
 * @desc Reply to ticket
 * @route POST /api/client/tickets/:id/reply
 * @access Client
 */
const replyToTicket = async (req, res) => {
  try {
    const { message } = req.body;

    const ticket = await Ticket.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket non trouvé.'
      });
    }

    if (['closed', 'resolved'].includes(ticket.status)) {
      return res.status(400).json({
        success: false,
        message: 'Ce ticket est fermé.'
      });
    }

    ticket.addMessage(req.user._id, 'client', message);
    await ticket.save();

    res.json({
      success: true,
      message: 'Réponse ajoutée.',
      data: { ticket }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'envoi de la réponse.'
    });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  getFavorites,
  addToFavorites,
  removeFromFavorites,
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  applyPromoCode,
  checkout,
  getOrders,
  getOrder,
  cancelOrder,
  createTicket,
  getTickets,
  getTicket,
  replyToTicket
};
