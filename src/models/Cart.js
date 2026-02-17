const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: true
  },
  variation: {
    variationId: mongoose.Schema.Types.ObjectId,
    optionId: mongoose.Schema.Types.ObjectId,
    variationName: String,
    optionValue: String
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1'],
    max: [99, 'Quantity cannot exceed 99']
  },
  addedAt: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

const cartSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  items: [cartItemSchema],
  promotionCode: {
    type: String,
    trim: true,
    uppercase: true
  },
  metadata: {
    lastActivity: {
      type: Date,
      default: Date.now
    },
    source: {
      type: String,
      enum: ['web', 'mobile'],
      default: 'web'
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index (userId already indexed via unique: true)
cartSchema.index({ updatedAt: 1 });

// Virtual for item count
cartSchema.virtual('itemCount').get(function() {
  return this.items.reduce((count, item) => count + item.quantity, 0);
});

// Virtual for unique products count
cartSchema.virtual('uniqueItemCount').get(function() {
  return this.items.length;
});

// Virtual for shops in cart
cartSchema.virtual('shopIds').get(function() {
  return [...new Set(this.items.map(item => item.shopId.toString()))];
});

// Virtual for items grouped by shop
cartSchema.virtual('itemsByShop').get(function() {
  const grouped = {};

  this.items.forEach(item => {
    const shopId = item.shopId.toString();
    if (!grouped[shopId]) {
      grouped[shopId] = [];
    }
    grouped[shopId].push(item);
  });

  return grouped;
});

// Pre-save middleware to update lastActivity
cartSchema.pre('save', function(next) {
  this.metadata.lastActivity = new Date();
  try{
    next();
  } catch(error){
    
  }  
  // next();
});

// Method to add item to cart
cartSchema.methods.addItem = function(productId, shopId, quantity, variation = null) {
  // Check if item already exists
  const existingIndex = this.items.findIndex(item => {
    const sameProduct = item.productId.toString() === productId.toString();
    if (!sameProduct) return false;

    // Check variation match
    if (variation && item.variation) {
      return (
        item.variation.variationId?.toString() === variation.variationId?.toString() &&
        item.variation.optionId?.toString() === variation.optionId?.toString()
      );
    }

    return !variation && !item.variation?.variationId;
  });

  if (existingIndex > -1) {
    // Update quantity
    this.items[existingIndex].quantity += quantity;
    if (this.items[existingIndex].quantity > 99) {
      this.items[existingIndex].quantity = 99;
    }
  } else {
    // Add new item
    this.items.push({
      productId,
      shopId,
      quantity,
      variation,
      addedAt: new Date()
    });
  }

  return this;
};

// Method to update item quantity
cartSchema.methods.updateItemQuantity = function(itemId, quantity) {
  const item = this.items.id(itemId);
  if (!item) {
    throw new Error('Item not found in cart');
  }

  if (quantity <= 0) {
    // Remove item
    this.items.pull(itemId);
  } else {
    item.quantity = Math.min(quantity, 99);
  }

  return this;
};

// Method to remove item
cartSchema.methods.removeItem = function(itemId) {
  this.items.pull(itemId);
  return this;
};

// Method to clear cart
cartSchema.methods.clear = function() {
  this.items = [];
  this.promotionCode = null;
  return this;
};

// Method to clear items from specific shop
cartSchema.methods.clearShop = function(shopId) {
  this.items = this.items.filter(
    item => item.shopId.toString() !== shopId.toString()
  );
  return this;
};

// Method to calculate subtotal (requires populated products)
cartSchema.methods.calculateSubtotal = async function() {
  const Product = mongoose.model('Product');

  let subtotal = 0;

  for (const item of this.items) {
    const product = await Product.findById(item.productId);
    if (!product) continue;

    let price = product.basePrice;

    // Apply variation price modifier
    if (item.variation && item.variation.variationId && item.variation.optionId) {
      const variation = product.variations.id(item.variation.variationId);
      if (variation) {
        const option = variation.options.id(item.variation.optionId);
        if (option) {
          price += option.priceModifier || 0;
        }
      }
    }

    subtotal += price * item.quantity;
  }

  return subtotal;
};

// Method to validate cart items (check stock, availability)
cartSchema.methods.validateItems = async function() {
  const Product = mongoose.model('Product');
  const Shop = mongoose.model('Shop');

  const errors = [];
  const validItems = [];

  for (const item of this.items) {
    const product = await Product.findById(item.productId).populate('shopId');

    if (!product) {
      errors.push({
        itemId: item._id,
        message: 'Produit non trouvé',
        action: 'remove'
      });
      continue;
    }

    if (!product.isActive) {
      errors.push({
        itemId: item._id,
        productId: product._id,
        message: `${product.name} n'est plus disponible`,
        action: 'remove'
      });
      continue;
    }

    const shop = await Shop.findById(item.shopId);
    if (!shop || shop.status !== 'approved') {
      errors.push({
        itemId: item._id,
        message: 'Boutique non disponible',
        action: 'remove'
      });
      continue;
    }

    // Check stock
    const hasStock = product.checkStock(
      item.variation?.variationId,
      item.variation?.optionId,
      item.quantity
    );

    if (!hasStock) {
      const availableStock = item.variation?.optionId
        ? product.variations.id(item.variation.variationId)?.options.id(item.variation.optionId)?.stock || 0
        : product.stock;

      if (availableStock === 0) {
        errors.push({
          itemId: item._id,
          productId: product._id,
          message: `${product.name} est en rupture de stock`,
          action: 'remove'
        });
      } else {
        errors.push({
          itemId: item._id,
          productId: product._id,
          message: `Stock limité à ${availableStock} pour ${product.name}`,
          action: 'reduce',
          newQuantity: availableStock
        });
        item.quantity = availableStock;
        validItems.push(item);
      }
      continue;
    }

    validItems.push(item);
  }

  return { valid: errors.length === 0, errors, validItems };
};

// Static method to get or create cart
cartSchema.statics.getOrCreate = async function(userId) {
  let cart = await this.findOne({ userId });

  if (!cart) {
    cart = await this.create({ userId, items: [] });
  }

  return cart;
};

// Static method to merge guest cart with user cart
cartSchema.statics.mergeGuestCart = async function(userId, guestItems) {
  const cart = await this.getOrCreate(userId);

  for (const guestItem of guestItems) {
    cart.addItem(
      guestItem.productId,
      guestItem.shopId,
      guestItem.quantity,
      guestItem.variation
    );
  }

  await cart.save();
  return cart;
};

const Cart = mongoose.model('Cart', cartSchema);

module.exports = Cart;
