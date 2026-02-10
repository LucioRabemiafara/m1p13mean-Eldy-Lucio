const mongoose = require('mongoose');

const usageHistorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  },
  reservationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Reservation'
  },
  usedAt: {
    type: Date,
    default: Date.now
  },
  discountApplied: {
    type: Number,
    required: true
  },
  orderTotal: Number
}, { _id: true });

const couponSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    default: null
  },
  code: {
    type: String,
    required: [true, 'Le code coupon est requis'],
    uppercase: true,
    trim: true,
    maxlength: [20, 'Le code ne peut pas dépasser 20 caractères']
  },
  name: {
    type: String,
    trim: true,
    maxlength: [100, 'Le nom ne peut pas dépasser 100 caractères']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'La description ne peut pas dépasser 500 caractères']
  },
  type: {
    type: String,
    enum: ['percentage', 'fixed_amount', 'free_shipping'],
    required: [true, 'Le type de coupon est requis']
  },
  value: {
    type: Number,
    required: [true, 'La valeur est requise'],
    min: [0, 'La valeur ne peut pas être négative']
  },
  conditions: {
    minOrderAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    maxDiscount: {
      type: Number,
      min: 0
    },
    eligibleProducts: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product'
    }],
    eligibleCategories: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category'
    }],
    excludedProducts: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product'
    }],
    excludedCategories: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category'
    }],
    perCustomerLimit: {
      type: Number,
      default: 1,
      min: 1
    },
    firstOrderOnly: {
      type: Boolean,
      default: false
    },
    minItems: {
      type: Number,
      min: 1
    }
  },
  usage: {
    totalLimit: {
      type: Number,
      min: 1
    },
    currentUsage: {
      type: Number,
      default: 0
    },
    usageHistory: [usageHistorySchema]
  },
  validity: {
    startDate: {
      type: Date,
      required: [true, 'La date de début est requise']
    },
    endDate: {
      type: Date,
      required: [true, 'La date de fin est requise']
    },
    isFlashPromotion: {
      type: Boolean,
      default: false
    },
    flashStartTime: String,
    flashEndTime: String
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
couponSchema.index({ code: 1, shopId: 1 }, { unique: true });
couponSchema.index({ shopId: 1 });
couponSchema.index({ isActive: 1 });
couponSchema.index({ 'validity.startDate': 1, 'validity.endDate': 1 });
couponSchema.index({ 'validity.isFlashPromotion': 1 });

// Virtual for checking if coupon is currently valid
couponSchema.virtual('isValid').get(function() {
  const now = new Date();
  const isWithinDateRange = now >= this.validity.startDate && now <= this.validity.endDate;
  const isUnderUsageLimit = !this.usage.totalLimit || this.usage.currentUsage < this.usage.totalLimit;

  if (!this.isActive || !isWithinDateRange || !isUnderUsageLimit) {
    return false;
  }

  // Check flash promotion time
  if (this.validity.isFlashPromotion && this.validity.flashStartTime && this.validity.flashEndTime) {
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return currentTime >= this.validity.flashStartTime && currentTime <= this.validity.flashEndTime;
  }

  return true;
});

// Virtual for remaining uses
couponSchema.virtual('remainingUses').get(function() {
  if (!this.usage.totalLimit) return null;
  return Math.max(0, this.usage.totalLimit - this.usage.currentUsage);
});

// Virtual for type label
couponSchema.virtual('typeLabel').get(function() {
  const labels = {
    percentage: 'Pourcentage',
    fixed_amount: 'Montant fixe',
    free_shipping: 'Livraison gratuite'
  };
  return labels[this.type] || this.type;
});

// Virtual for formatted value
couponSchema.virtual('formattedValue').get(function() {
  if (this.type === 'percentage') {
    return `${this.value}%`;
  }
  if (this.type === 'fixed_amount') {
    return `${this.value}€`;
  }
  return 'Livraison gratuite';
});

/**
 * Calculate discount for an order
 * @param {Number} subtotal - Order subtotal
 * @param {Array} items - Order items with productId and categoryId
 * @returns {Number} Discount amount
 */
couponSchema.methods.calculateDiscount = function(subtotal, items = []) {
  if (!this.isValid) return 0;
  if (subtotal < this.conditions.minOrderAmount) return 0;

  // Check min items condition
  if (this.conditions.minItems) {
    const totalItems = items.reduce((sum, item) => sum + (item.quantity || 1), 0);
    if (totalItems < this.conditions.minItems) return 0;
  }

  // Check eligible products/categories
  let eligibleSubtotal = subtotal;
  if (this.conditions.eligibleProducts?.length > 0 || this.conditions.eligibleCategories?.length > 0) {
    eligibleSubtotal = items
      .filter(item => {
        const productMatch = this.conditions.eligibleProducts?.length === 0 ||
          this.conditions.eligibleProducts.some(p => p.toString() === item.productId?.toString());
        const categoryMatch = this.conditions.eligibleCategories?.length === 0 ||
          this.conditions.eligibleCategories.some(c => c.toString() === item.categoryId?.toString());
        return productMatch || categoryMatch;
      })
      .reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
  }

  // Check excluded products/categories
  if (this.conditions.excludedProducts?.length > 0 || this.conditions.excludedCategories?.length > 0) {
    eligibleSubtotal = items
      .filter(item => {
        const productExcluded = this.conditions.excludedProducts?.some(p => p.toString() === item.productId?.toString());
        const categoryExcluded = this.conditions.excludedCategories?.some(c => c.toString() === item.categoryId?.toString());
        return !productExcluded && !categoryExcluded;
      })
      .reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
  }

  if (eligibleSubtotal <= 0) return 0;

  let discount = 0;

  switch (this.type) {
    case 'percentage':
      discount = (eligibleSubtotal * this.value) / 100;
      break;
    case 'fixed_amount':
      discount = this.value;
      break;
    case 'free_shipping':
      return 0; // Shipping discount handled separately
  }

  // Apply max discount limit
  if (this.conditions.maxDiscount && discount > this.conditions.maxDiscount) {
    discount = this.conditions.maxDiscount;
  }

  // Discount cannot exceed subtotal
  return Math.min(discount, subtotal);
};

/**
 * Check if user can use this coupon
 * @param {ObjectId} userId - User ID
 * @param {Boolean} isFirstOrder - Is this the user's first order
 * @returns {Object} { canUse: boolean, reason: string }
 */
couponSchema.methods.canUserUse = function(userId, isFirstOrder = false) {
  if (!this.isValid) {
    return { canUse: false, reason: 'Ce coupon n\'est plus valide.' };
  }

  // Check first order only
  if (this.conditions.firstOrderOnly && !isFirstOrder) {
    return { canUse: false, reason: 'Ce coupon est réservé aux premières commandes.' };
  }

  // Check per customer limit
  const userUsageCount = this.usage.usageHistory.filter(
    h => h.userId.toString() === userId.toString()
  ).length;

  if (userUsageCount >= this.conditions.perCustomerLimit) {
    return { canUse: false, reason: 'Vous avez atteint la limite d\'utilisation de ce coupon.' };
  }

  return { canUse: true, reason: null };
};

/**
 * Record usage of this coupon
 * @param {ObjectId} userId - User ID
 * @param {ObjectId} orderId - Order ID (optional)
 * @param {ObjectId} reservationId - Reservation ID (optional)
 * @param {Number} discountApplied - Discount amount applied
 * @param {Number} orderTotal - Order total
 */
couponSchema.methods.recordUsage = function(userId, orderId, reservationId, discountApplied, orderTotal) {
  this.usage.currentUsage += 1;
  this.usage.usageHistory.push({
    userId,
    orderId,
    reservationId,
    usedAt: new Date(),
    discountApplied,
    orderTotal
  });

  return this;
};

// Static method to find valid coupon by code
couponSchema.statics.findValidByCode = async function(code, shopId = null) {
  const now = new Date();

  const filter = {
    code: code.toUpperCase(),
    isActive: true,
    'validity.startDate': { $lte: now },
    'validity.endDate': { $gte: now }
  };

  if (shopId) {
    filter.$or = [
      { shopId: null },
      { shopId }
    ];
  }

  return this.findOne(filter);
};

// Static method to get active coupons for a shop
couponSchema.statics.getShopCoupons = async function(shopId, options = {}) {
  const { page = 1, limit = 20, includeExpired = false } = options;
  const now = new Date();

  const filter = { shopId };
  if (!includeExpired) {
    filter['validity.endDate'] = { $gte: now };
    filter.isActive = true;
  }

  const [coupons, total] = await Promise.all([
    this.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    this.countDocuments(filter)
  ]);

  return {
    coupons,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  };
};

// Static method to get public coupons (for display to customers)
couponSchema.statics.getPublicCoupons = async function(shopId = null) {
  const now = new Date();

  const filter = {
    isActive: true,
    'validity.startDate': { $lte: now },
    'validity.endDate': { $gte: now }
  };

  if (shopId) {
    filter.$or = [
      { shopId: null },
      { shopId }
    ];
  } else {
    filter.shopId = null;
  }

  return this.find(filter)
    .select('code name description type value conditions.minOrderAmount validity')
    .sort({ 'validity.endDate': 1 });
};

// Static method to get flash promotions
couponSchema.statics.getActiveFlashPromotions = async function(shopId = null) {
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const filter = {
    isActive: true,
    'validity.isFlashPromotion': true,
    'validity.startDate': { $lte: now },
    'validity.endDate': { $gte: now },
    'validity.flashStartTime': { $lte: currentTime },
    'validity.flashEndTime': { $gte: currentTime }
  };

  if (shopId) {
    filter.$or = [
      { shopId: null },
      { shopId }
    ];
  }

  return this.find(filter);
};

// Static method to get coupon statistics
couponSchema.statics.getStatistics = async function(shopId = null) {
  const now = new Date();

  const matchStage = shopId ? { shopId: new mongoose.Types.ObjectId(shopId) } : {};

  const stats = await this.aggregate([
    { $match: matchStage },
    {
      $facet: {
        totalCoupons: [{ $count: 'count' }],
        activeCoupons: [
          {
            $match: {
              isActive: true,
              'validity.startDate': { $lte: now },
              'validity.endDate': { $gte: now }
            }
          },
          { $count: 'count' }
        ],
        totalUsage: [
          { $group: { _id: null, total: { $sum: '$usage.currentUsage' } } }
        ],
        totalDiscount: [
          { $unwind: '$usage.usageHistory' },
          { $group: { _id: null, total: { $sum: '$usage.usageHistory.discountApplied' } } }
        ]
      }
    }
  ]);

  return {
    totalCoupons: stats[0].totalCoupons[0]?.count || 0,
    activeCoupons: stats[0].activeCoupons[0]?.count || 0,
    totalUsage: stats[0].totalUsage[0]?.total || 0,
    totalDiscount: stats[0].totalDiscount[0]?.total || 0
  };
};

const Coupon = mongoose.model('Coupon', couponSchema);

module.exports = Coupon;
