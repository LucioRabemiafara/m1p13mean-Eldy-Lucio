const mongoose = require('mongoose');
const { generateOrderNumber } = require('../utils/helpers');

const orderItemSchema = new mongoose.Schema({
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
  name: {
    type: String,
    required: true
  },
  image: {
    type: String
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
    min: 1
  },
  unitPrice: {
    type: Number,
    required: true
  },
  total: {
    type: Number,
    required: true
  }
}, { _id: true });

const statusHistorySchema = new mongoose.Schema({
  status: {
    type: String,
    required: true
  },
  changedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  note: String,
  timestamp: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false // Optional for POS orders (walk-in customers)
  },
  items: [orderItemSchema],
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'preparing', 'ready', 'shipped', 'delivered', 'cancelled', 'refunded'],
    default: 'pending'
  },
  statusHistory: [statusHistorySchema],
  deliveryMethod: {
    type: String,
    enum: ['pickup', 'delivery'],
    required: true
  },
  deliveryAddress: {
    label: String,
    street: String,
    city: String,
    zipCode: String,
    country: String,
    phone: String,
    instructions: String
  },
  pickupInfo: {
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop'
    },
    scheduledTime: Date
  },
  subtotal: {
    type: Number,
    required: true
  },
  deliveryFee: {
    type: Number,
    default: 0
  },
  serviceFee: {
    type: Number,
    default: 0
  },
  discount: {
    type: Number,
    default: 0
  },
  total: {
    type: Number,
    required: true
  },
  promotionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Promotion'
  },
  promotionCode: String,
  payment: {
    method: {
      type: String,
      enum: ['card', 'cash', 'paypal'],
      default: 'card'
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'refunded'],
      default: 'pending'
    },
    transactionId: String,
    paidAt: Date,
    cardLast4: String,
    receipt: String
  },
  notes: {
    customer: String,
    internal: String
  },
  rating: {
    score: {
      type: Number,
      min: 1,
      max: 5
    },
    comment: String,
    ratedAt: Date
  },
  invoice: {
    number: {
      type: String,
      sparse: true
    },
    generatedAt: Date
  },
  metadata: {
    ipAddress: String,
    userAgent: String,
    source: {
      type: String,
      enum: ['web', 'mobile', 'api', 'pos'],
      default: 'web'
    }
  },
  // POS specific fields
  posData: {
    cashierName: String,
    customerName: String,
    customerPhone: String,
    cashReceived: Number,
    changeGiven: Number,
    receiptPrinted: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes (orderNumber already indexed via unique: true)
orderSchema.index({ userId: 1 });
orderSchema.index({ 'items.shopId': 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'payment.status': 1 });

// Virtual for grouped items by shop
orderSchema.virtual('itemsByShop').get(function() {
  const grouped = {};
  if(this.items === undefined){
    return [];
  }
  this.items.forEach(item => {
    const shopId = item.shopId.toString();
    if (!grouped[shopId]) {
      grouped[shopId] = {
        shopId: item.shopId,
        items: [],
        subtotal: 0
      };
    }
    grouped[shopId].items.push(item);
    grouped[shopId].subtotal += item.total;
  });

  return Object.values(grouped);
});

// Pre-save middleware to generate order number
orderSchema.pre('save', function(next) {
  if (this.isNew && !this.orderNumber) {
    this.orderNumber = generateOrderNumber();
  }

  // Add status to history if changed
  if (this.isModified('status')) {
    this.statusHistory.push({
      status: this.status,
      timestamp: new Date()
    });
  }
  try{
    next();
  } catch(error){
    
  }

});

// Method to calculate totals
orderSchema.methods.calculateTotals = function() {
  this.subtotal = this.items.reduce((sum, item) => sum + item.total, 0);
  this.total = this.subtotal + this.deliveryFee + this.serviceFee - this.discount;
  return this.total;
};

// Method to update status
orderSchema.methods.updateStatus = async function(newStatus, userId, note = '') {
  const validTransitions = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['preparing', 'cancelled'],
    preparing: ['ready', 'cancelled'],
    ready: ['shipped', 'delivered', 'cancelled'],
    shipped: ['delivered'],
    delivered: ['refunded'],
    cancelled: [],
    refunded: []
  };

  if (!validTransitions[this.status].includes(newStatus)) {
    throw new Error(`Cannot transition from ${this.status} to ${newStatus}`);
  }

  this.status = newStatus;
  this.statusHistory.push({
    status: newStatus,
    changedBy: userId,
    note,
    timestamp: new Date()
  });

  await this.save();
  return this;
};

// Method to check if order can be cancelled
orderSchema.methods.canBeCancelled = function() {
  return ['pending', 'confirmed', 'preparing', 'ready'].includes(this.status);
};

// Static method to get orders for a shop
orderSchema.statics.getShopOrders = function(shopId, options = {}) {
  const { status, page = 1, limit = 20, startDate, endDate } = options;

  const filter = { 'items.shopId': shopId };

  if (status) filter.status = status;
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) filter.createdAt.$lte = new Date(endDate);
  }

  return this.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('userId', 'firstName lastName email phone')
    .populate('items.productId', 'name images');
};

// Static method for analytics
orderSchema.statics.getAnalytics = async function(shopId, period = 'month') {
  const { getDateRange } = require('../utils/helpers');
  const { startDate, endDate } = getDateRange(period);

  const matchStage = {
    createdAt: { $gte: startDate, $lte: endDate },
    'payment.status': 'completed'
  };

  if (shopId) {
    matchStage['items.shopId'] = new mongoose.Types.ObjectId(shopId);
  }

  const pipeline = [
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalRevenue: { $sum: '$total' },
        avgOrderValue: { $avg: '$total' },
        totalItems: { $sum: { $size: '$items' } }
      }
    }
  ];

  const result = await this.aggregate(pipeline);

  return result[0] || {
    totalOrders: 0,
    totalRevenue: 0,
    avgOrderValue: 0,
    totalItems: 0
  };
};

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
