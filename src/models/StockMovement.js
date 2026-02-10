const mongoose = require('mongoose');

const stockMovementSchema = new mongoose.Schema({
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
  variationId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  optionId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  type: {
    type: String,
    enum: ['in', 'out', 'adjustment', 'return', 'order', 'initial'],
    required: true
  },
  quantity: {
    type: Number,
    required: true
  },
  previousStock: {
    type: Number,
    required: true
  },
  newStock: {
    type: Number,
    required: true
  },
  reason: {
    type: String,
    trim: true
  },
  reference: {
    type: {
      type: String,
      enum: ['order', 'manual', 'return', 'initial']
    },
    id: {
      type: mongoose.Schema.Types.ObjectId
    }
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  note: {
    type: String,
    trim: true,
    maxlength: 500
  },
  // Cost tracking for FIFO/CMUP
  unitCost: {
    type: Number,
    min: 0,
    default: null
  },
  totalCost: {
    type: Number,
    min: 0,
    default: null
  },
  valuationMethod: {
    type: String,
    enum: ['fifo', 'cmup'],
    default: 'fifo'
  }
}, {
  timestamps: true
});

// Indexes
stockMovementSchema.index({ productId: 1, createdAt: -1 });
stockMovementSchema.index({ shopId: 1, createdAt: -1 });
stockMovementSchema.index({ type: 1 });
stockMovementSchema.index({ 'reference.type': 1, 'reference.id': 1 });

/**
 * Static method to create a stock movement entry
 */
stockMovementSchema.statics.createMovement = async function(data) {
  const {
    productId,
    shopId,
    variationId,
    optionId,
    type,
    quantity,
    previousStock,
    newStock,
    reason,
    reference,
    createdBy,
    note
  } = data;

  const movement = await this.create({
    productId,
    shopId,
    variationId: variationId || null,
    optionId: optionId || null,
    type,
    quantity,
    previousStock,
    newStock,
    reason,
    reference,
    createdBy,
    note
  });

  return movement;
};

/**
 * Static method to get movements for a product
 */
stockMovementSchema.statics.getProductMovements = function(productId, options = {}) {
  const { variationId, optionId, page = 1, limit = 20, startDate, endDate } = options;

  const filter = { productId };

  if (variationId) filter.variationId = variationId;
  if (optionId) filter.optionId = optionId;

  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) filter.createdAt.$lte = new Date(endDate);
  }

  return this.find(filter)
    .populate('createdBy', 'firstName lastName')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
};

/**
 * Static method to get movements for a shop
 */
stockMovementSchema.statics.getShopMovements = function(shopId, options = {}) {
  const { type, page = 1, limit = 50, startDate, endDate } = options;

  const filter = { shopId };

  if (type) filter.type = type;

  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) filter.createdAt.$lte = new Date(endDate);
  }

  return this.find(filter)
    .populate('productId', 'name images')
    .populate('createdBy', 'firstName lastName')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
};

/**
 * Static method to get movement summary for a product
 */
stockMovementSchema.statics.getProductSummary = async function(productId, period = 'month') {
  const { getDateRange } = require('../utils/helpers');
  const { startDate, endDate } = getDateRange(period);

  const pipeline = [
    {
      $match: {
        productId: new mongoose.Types.ObjectId(productId),
        createdAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$type',
        totalQuantity: { $sum: '$quantity' },
        count: { $sum: 1 }
      }
    }
  ];

  return this.aggregate(pipeline);
};

const StockMovement = mongoose.model('StockMovement', stockMovementSchema);

module.exports = StockMovement;
