const mongoose = require('mongoose');
const { generatePromoCode } = require('../utils/helpers');

const promotionSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: true
  },
  code: {
    type: String,
    required: true,
    uppercase: true,
    trim: true
  },
  name: {
    type: String,
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  type: {
    type: String,
    enum: ['percentage', 'fixed'],
    required: true
  },
  value: {
    type: Number,
    required: true,
    min: [0, 'Value cannot be negative']
  },
  minPurchase: {
    type: Number,
    default: 0,
    min: 0
  },
  maxDiscount: {
    type: Number,
    default: null
  },
  applicableProducts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  }],
  applicableCategories: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  }],
  excludedProducts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  }],
  usageLimit: {
    type: Number,
    default: null
  },
  usagePerUser: {
    type: Number,
    default: 1
  },
  usedCount: {
    type: Number,
    default: 0
  },
  usedBy: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    usedAt: {
      type: Date,
      default: Date.now
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order'
    }
  }],
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  conditions: {
    firstOrderOnly: {
      type: Boolean,
      default: false
    },
    minItems: {
      type: Number,
      default: null
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound index for unique code per shop
promotionSchema.index({ shopId: 1, code: 1 }, { unique: true });
promotionSchema.index({ startDate: 1, endDate: 1 });
promotionSchema.index({ isActive: 1 });

// Virtual for checking if promotion is currently valid
promotionSchema.virtual('isValid').get(function() {
  const now = new Date();
  return (
    this.isActive &&
    now >= this.startDate &&
    now <= this.endDate &&
    (this.usageLimit === null || this.usedCount < this.usageLimit)
  );
});

// Virtual for remaining uses
promotionSchema.virtual('remainingUses').get(function() {
  if (this.usageLimit === null) return Infinity;
  return Math.max(0, this.usageLimit - this.usedCount);
});

// Virtual for discount display
promotionSchema.virtual('discountDisplay').get(function() {
  if (this.type === 'percentage') {
    return `${this.value}%`;
  }
  return `${this.value}€`;
});

// Pre-save middleware to generate code if not provided
promotionSchema.pre('save', function(next) {
  if (!this.code) {
    this.code = generatePromoCode();
  }
  try{
    next();
  } catch(error){
    
  }
});

// Method to validate promotion for a user and cart
promotionSchema.methods.validateForUser = async function(userId, cartItems, cartTotal) {
  const errors = [];

  // Check if active
  if (!this.isActive) {
    errors.push('Cette promotion n\'est plus active');
    return { valid: false, errors };
  }

  // Check dates
  const now = new Date();
  if (now < this.startDate) {
    errors.push('Cette promotion n\'a pas encore commencé');
    return { valid: false, errors };
  }
  if (now > this.endDate) {
    errors.push('Cette promotion a expiré');
    return { valid: false, errors };
  }

  // Check usage limit
  if (this.usageLimit !== null && this.usedCount >= this.usageLimit) {
    errors.push('Cette promotion a atteint sa limite d\'utilisation');
    return { valid: false, errors };
  }

  // Check user usage
  const userUsage = this.usedBy.filter(
    u => u.userId.toString() === userId.toString()
  ).length;

  if (userUsage >= this.usagePerUser) {
    errors.push('Vous avez déjà utilisé cette promotion');
    return { valid: false, errors };
  }

  // Check minimum purchase
  if (this.minPurchase > 0 && cartTotal < this.minPurchase) {
    errors.push(`Montant minimum requis: ${this.minPurchase}€`);
    return { valid: false, errors };
  }

  // Check minimum items
  if (this.conditions.minItems !== null) {
    const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    if (totalItems < this.conditions.minItems) {
      errors.push(`Minimum ${this.conditions.minItems} articles requis`);
      return { valid: false, errors };
    }
  }

  // Check first order only
  if (this.conditions.firstOrderOnly) {
    const Order = mongoose.model('Order');
    const previousOrders = await Order.countDocuments({
      userId,
      'payment.status': 'completed'
    });
    if (previousOrders > 0) {
      errors.push('Cette promotion est réservée aux premières commandes');
      return { valid: false, errors };
    }
  }

  // Check applicable products/categories
  if (this.applicableProducts.length > 0 || this.applicableCategories.length > 0) {
    const applicableItems = cartItems.filter(item => {
      if (this.excludedProducts.some(p => p.toString() === item.productId.toString())) {
        return false;
      }
      if (this.applicableProducts.length > 0) {
        return this.applicableProducts.some(p => p.toString() === item.productId.toString());
      }
      // Would need to check categories here
      return true;
    });

    if (applicableItems.length === 0) {
      errors.push('Aucun article éligible pour cette promotion');
      return { valid: false, errors };
    }
  }

  return { valid: true, errors: [] };
};

// Method to calculate discount
promotionSchema.methods.calculateDiscount = function(subtotal) {
  let discount = 0;

  if (this.type === 'percentage') {
    discount = (subtotal * this.value) / 100;
  } else {
    discount = this.value;
  }

  // Apply max discount limit
  if (this.maxDiscount !== null && discount > this.maxDiscount) {
    discount = this.maxDiscount;
  }

  // Discount cannot exceed subtotal
  return Math.min(discount, subtotal);
};

// Method to record usage
promotionSchema.methods.recordUsage = async function(userId, orderId) {
  this.usedCount += 1;
  this.usedBy.push({
    userId,
    orderId,
    usedAt: new Date()
  });
  await this.save();
};

// Static method to find valid promotion by code
promotionSchema.statics.findByCode = async function(code, shopId) {
  const now = new Date();

  return this.findOne({
    code: code.toUpperCase(),
    shopId,
    isActive: true,
    startDate: { $lte: now },
    endDate: { $gte: now }
  });
};

const Promotion = mongoose.model('Promotion', promotionSchema);

module.exports = Promotion;
