const mongoose = require('mongoose');
const crypto = require('crypto');

const reservationItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  image: String,
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  unitPrice: {
    type: Number,
    required: true,
    min: 0
  },
  variationId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  optionId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  variationDetails: {
    name: String,
    value: String
  }
}, { _id: true });

const reservationSchema = new mongoose.Schema({
  reservationNumber: {
    type: String,
    unique: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'L\'ID utilisateur est requis']
  },
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: [true, 'L\'ID de la boutique est requis']
  },
  items: [reservationItemSchema],
  type: {
    type: String,
    enum: ['pay_at_pickup', 'paid_in_advance'],
    required: [true, 'Le type de réservation est requis']
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'ready', 'collected', 'cancelled', 'expired'],
    default: 'pending'
  },
  pickupDetails: {
    scheduledDate: {
      type: Date,
      required: [true, 'La date de retrait est requise']
    },
    scheduledTimeSlot: {
      start: String,
      end: String
    },
    actualPickupDate: Date,
    pickupCode: String,
    instructions: {
      type: String,
      trim: true
    }
  },
  payment: {
    status: {
      type: String,
      enum: ['unpaid', 'paid', 'refunded'],
      default: 'unpaid'
    },
    method: {
      type: String,
      enum: ['cash', 'card', 'online']
    },
    paidAt: Date,
    transactionId: String
  },
  subtotal: {
    type: Number,
    required: true,
    min: 0
  },
  total: {
    type: Number,
    required: true,
    min: 0
  },
  discount: {
    type: Number,
    default: 0,
    min: 0
  },
  couponCode: String,
  expiresAt: {
    type: Date,
    required: true
  },
  statusHistory: [{
    status: String,
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: String
  }],
  customerNote: {
    type: String,
    trim: true,
    maxlength: 500
  },
  shopNote: {
    type: String,
    trim: true,
    maxlength: 500
  },
  cancelledBy: {
    type: String,
    enum: ['customer', 'shop', 'system']
  },
  cancellationReason: {
    type: String,
    trim: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
reservationSchema.index({ userId: 1, createdAt: -1 });
reservationSchema.index({ shopId: 1, status: 1 });
reservationSchema.index({ reservationNumber: 1 });
reservationSchema.index({ status: 1 });
reservationSchema.index({ 'pickupDetails.scheduledDate': 1 });
reservationSchema.index({ expiresAt: 1 });

// Virtual for items count
reservationSchema.virtual('itemsCount').get(function() {
  return this.items.reduce((sum, item) => sum + item.quantity, 0);
});

// Virtual for status label
reservationSchema.virtual('statusLabel').get(function() {
  const labels = {
    pending: 'En attente',
    confirmed: 'Confirmée',
    ready: 'Prête',
    collected: 'Récupérée',
    cancelled: 'Annulée',
    expired: 'Expirée'
  };
  return labels[this.status] || this.status;
});

// Virtual for type label
reservationSchema.virtual('typeLabel').get(function() {
  const labels = {
    pay_at_pickup: 'Paiement au retrait',
    paid_in_advance: 'Paiement anticipé'
  };
  return labels[this.type] || this.type;
});

// Virtual to check if reservation can be cancelled
reservationSchema.virtual('canBeCancelled').get(function() {
  return ['pending', 'confirmed'].includes(this.status);
});

// Virtual to check if reservation is expired
reservationSchema.virtual('isExpired').get(function() {
  return new Date() > this.expiresAt && this.status === 'pending';
});

// Pre-save middleware
reservationSchema.pre('save', function(next) {
  // Generate reservation number
  if (this.isNew && !this.reservationNumber) {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = crypto.randomBytes(3).toString('hex').toUpperCase();
    this.reservationNumber = `RES-${dateStr}-${random}`;
  }

  // Generate pickup code
  if (this.isNew && !this.pickupDetails.pickupCode) {
    this.pickupDetails.pickupCode = crypto.randomBytes(3).toString('hex').toUpperCase();
  }

  // Calculate totals
  if (this.isModified('items') || this.isNew) {
    this.subtotal = this.items.reduce((sum, item) => {
      return sum + (item.unitPrice * item.quantity);
    }, 0);
    this.total = this.subtotal - (this.discount || 0);
  }

  // Track status changes
  if (this.isModified('status') && !this.isNew) {
    this.statusHistory.push({
      status: this.status,
      changedAt: new Date()
    });
  }

  try{
    next();
  } catch(error){
    
  }
});

/**
 * Confirm reservation
 * @param {ObjectId} userId - User confirming
 */
reservationSchema.methods.confirm = function(userId) {
  if (this.status !== 'pending') {
    throw new Error('Seules les réservations en attente peuvent être confirmées.');
  }

  this.status = 'confirmed';
  this.statusHistory.push({
    status: 'confirmed',
    changedBy: userId,
    changedAt: new Date()
  });

  return this;
};

/**
 * Mark as ready for pickup
 * @param {ObjectId} userId - User marking ready
 */
reservationSchema.methods.markReady = function(userId) {
  if (this.status !== 'confirmed') {
    throw new Error('Seules les réservations confirmées peuvent être marquées prêtes.');
  }

  this.status = 'ready';
  this.statusHistory.push({
    status: 'ready',
    changedBy: userId,
    changedAt: new Date()
  });

  return this;
};

/**
 * Mark as collected
 * @param {ObjectId} userId - User marking collected
 */
reservationSchema.methods.markCollected = function(userId) {
  if (this.status !== 'ready') {
    throw new Error('Seules les réservations prêtes peuvent être marquées récupérées.');
  }

  this.status = 'collected';
  this.pickupDetails.actualPickupDate = new Date();

  if (this.type === 'pay_at_pickup') {
    this.payment.status = 'paid';
    this.payment.paidAt = new Date();
  }

  this.statusHistory.push({
    status: 'collected',
    changedBy: userId,
    changedAt: new Date()
  });

  return this;
};

/**
 * Cancel reservation
 * @param {String} cancelledBy - Who cancelled (customer, shop, system)
 * @param {String} reason - Cancellation reason
 * @param {ObjectId} userId - User cancelling
 */
reservationSchema.methods.cancel = function(cancelledBy, reason, userId) {
  if (!this.canBeCancelled) {
    throw new Error('Cette réservation ne peut pas être annulée.');
  }

  this.status = 'cancelled';
  this.cancelledBy = cancelledBy;
  this.cancellationReason = reason;

  this.statusHistory.push({
    status: 'cancelled',
    changedBy: userId,
    changedAt: new Date(),
    note: reason
  });

  return this;
};

/**
 * Mark as expired
 */
reservationSchema.methods.expire = function() {
  if (this.status !== 'pending') {
    throw new Error('Seules les réservations en attente peuvent expirer.');
  }

  this.status = 'expired';
  this.statusHistory.push({
    status: 'expired',
    changedAt: new Date(),
    note: 'Expiration automatique'
  });

  return this;
};

/**
 * Record payment
 * @param {String} method - Payment method
 * @param {String} transactionId - Transaction ID
 */
reservationSchema.methods.recordPayment = function(method, transactionId = null) {
  this.payment.status = 'paid';
  this.payment.method = method;
  this.payment.paidAt = new Date();
  if (transactionId) {
    this.payment.transactionId = transactionId;
  }

  return this;
};

// Static method to get user reservations
reservationSchema.statics.getUserReservations = async function(userId, options = {}) {
  const { page = 1, limit = 10, status } = options;

  const filter = { userId };
  if (status) filter.status = status;

  const [reservations, total] = await Promise.all([
    this.find(filter)
      .populate('shopId', 'name logo')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    this.countDocuments(filter)
  ]);

  return {
    reservations,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  };
};

// Static method to get shop reservations
reservationSchema.statics.getShopReservations = async function(shopId, options = {}) {
  const { page = 1, limit = 20, status, date } = options;

  const filter = { shopId };
  if (status) filter.status = status;
  if (date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    filter['pickupDetails.scheduledDate'] = { $gte: startOfDay, $lte: endOfDay };
  }

  const [reservations, total] = await Promise.all([
    this.find(filter)
      .populate('userId', 'firstName lastName email phone')
      .sort({ 'pickupDetails.scheduledDate': 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    this.countDocuments(filter)
  ]);

  return {
    reservations,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  };
};

// Static method to get today's reservations for a shop
reservationSchema.statics.getTodayReservations = async function(shopId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  return this.find({
    shopId,
    'pickupDetails.scheduledDate': { $gte: today, $lt: tomorrow },
    status: { $in: ['confirmed', 'ready'] }
  })
    .populate('userId', 'firstName lastName phone')
    .sort({ 'pickupDetails.scheduledDate': 1 });
};

// Static method to find by pickup code
reservationSchema.statics.findByPickupCode = async function(shopId, pickupCode) {
  return this.findOne({
    shopId,
    'pickupDetails.pickupCode': pickupCode.toUpperCase(),
    status: 'ready'
  }).populate('userId', 'firstName lastName');
};

// Static method to expire old pending reservations
reservationSchema.statics.expirePendingReservations = async function() {
  const expired = await this.find({
    status: 'pending',
    expiresAt: { $lt: new Date() }
  });

  const results = [];
  for (const reservation of expired) {
    reservation.expire();
    await reservation.save();
    results.push(reservation._id);
  }

  return results;
};

// Static method to get reservation statistics for shop
reservationSchema.statics.getShopStatistics = async function(shopId, period = 'month') {
  const { getDateRange } = require('../utils/helpers');
  const { startDate, endDate } = getDateRange(period);

  const stats = await this.aggregate([
    {
      $match: {
        shopId: new mongoose.Types.ObjectId(shopId),
        createdAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$total' }
      }
    }
  ]);

  const result = {
    pending: { count: 0, amount: 0 },
    confirmed: { count: 0, amount: 0 },
    ready: { count: 0, amount: 0 },
    collected: { count: 0, amount: 0 },
    cancelled: { count: 0, amount: 0 },
    expired: { count: 0, amount: 0 }
  };

  stats.forEach(s => {
    result[s._id] = { count: s.count, amount: s.totalAmount };
  });

  return result;
};

const Reservation = mongoose.model('Reservation', reservationSchema);

module.exports = Reservation;
