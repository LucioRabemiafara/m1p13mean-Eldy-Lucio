const mongoose = require('mongoose');
const crypto = require('crypto');

const paymentProofSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true
  },
  path: {
    type: String,
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

const rentPaymentSchema = new mongoose.Schema({
  paymentNumber: {
    type: String,
    unique: true
  },
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: [true, 'L\'ID de la boutique est requis']
  },
  boxId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Box',
    required: [true, 'L\'ID du box est requis']
  },
  period: {
    month: {
      type: Number,
      required: [true, 'Le mois est requis'],
      min: 1,
      max: 12
    },
    year: {
      type: Number,
      required: [true, 'L\'année est requise']
    }
  },
  amount: {
    type: Number,
    required: [true, 'Le montant est requis'],
    min: [0, 'Le montant ne peut pas être négatif']
  },
  status: {
    type: String,
    enum: ['pending', 'validated', 'rejected', 'late'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'check', 'bank_transfer'],
    required: [true, 'Le mode de paiement est requis']
  },
  paymentDate: {
    type: Date,
    required: [true, 'La date de paiement est requise']
  },
  paymentProof: [paymentProofSchema],
  validation: {
    validatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    validatedAt: Date,
    rejectionReason: {
      type: String,
      trim: true
    }
  },
  invoice: {
    number: String,
    generatedAt: Date,
    path: String
  },
  dueDate: {
    type: Date,
    required: [true, 'La date d\'échéance est requise']
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 500
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
rentPaymentSchema.index({ shopId: 1, 'period.year': -1, 'period.month': -1 });
rentPaymentSchema.index({ boxId: 1 });
rentPaymentSchema.index({ status: 1 });
rentPaymentSchema.index({ dueDate: 1 });
rentPaymentSchema.index({ paymentNumber: 1 });
rentPaymentSchema.index({ 'period.year': 1, 'period.month': 1 });

// Virtual for period label
rentPaymentSchema.virtual('periodLabel').get(function() {
  const months = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];
  return `${months[this.period.month - 1]} ${this.period.year}`;
});

// Virtual to check if payment is late
rentPaymentSchema.virtual('isLate').get(function() {
  return this.status === 'pending' && new Date() > this.dueDate;
});

// Virtual for days until due
rentPaymentSchema.virtual('daysUntilDue').get(function() {
  const now = new Date();
  const due = new Date(this.dueDate);
  const diff = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
  return diff;
});

// Pre-save middleware to generate payment number
rentPaymentSchema.pre('save', function(next) {
  if (this.isNew && !this.paymentNumber) {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = crypto.randomBytes(3).toString('hex').toUpperCase();
    this.paymentNumber = `PAY-${dateStr}-${random}`;
  }
  try{
    next();
  } catch(error){
    
  }
});

// Pre-save middleware to check for late payments
rentPaymentSchema.pre('save', function(next) {
  if (this.status === 'pending' && new Date() > this.dueDate) {
    this.status = 'late';
  }
  try{
    next();
  } catch(error){
    
  }
});

/**
 * Validate payment
 * @param {ObjectId} userId - User validating the payment
 */
rentPaymentSchema.methods.validate = function(userId) {
  if (this.status !== 'pending' && this.status !== 'late') {
    throw new Error('Ce paiement ne peut pas être validé.');
  }

  this.status = 'validated';
  this.validation.validatedBy = userId;
  this.validation.validatedAt = new Date();

  return this;
};

/**
 * Reject payment
 * @param {ObjectId} userId - User rejecting the payment
 * @param {String} reason - Rejection reason
 */
rentPaymentSchema.methods.reject = function(userId, reason) {
  if (this.status !== 'pending' && this.status !== 'late') {
    throw new Error('Ce paiement ne peut pas être rejeté.');
  }

  this.status = 'rejected';
  this.validation.validatedBy = userId;
  this.validation.validatedAt = new Date();
  this.validation.rejectionReason = reason;

  return this;
};

/**
 * Generate invoice number
 */
rentPaymentSchema.methods.generateInvoice = function(invoicePath) {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const random = crypto.randomBytes(2).toString('hex').toUpperCase();

  this.invoice.number = `INV-${dateStr}-${random}`;
  this.invoice.generatedAt = date;
  this.invoice.path = invoicePath;

  return this;
};

// Static method to get payments by shop
rentPaymentSchema.statics.getShopPayments = async function(shopId, options = {}) {
  const { page = 1, limit = 12, year, status } = options;

  const filter = { shopId };
  if (year) filter['period.year'] = parseInt(year);
  if (status) filter.status = status;

  const [payments, total] = await Promise.all([
    this.find(filter)
      .populate('boxId', 'name')
      .sort({ 'period.year': -1, 'period.month': -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    this.countDocuments(filter)
  ]);

  return {
    payments,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  };
};

// Static method to get pending payments
rentPaymentSchema.statics.getPendingPayments = async function(options = {}) {
  const { page = 1, limit = 20 } = options;

  const filter = { status: { $in: ['pending', 'late'] } };

  const [payments, total] = await Promise.all([
    this.find(filter)
      .populate('shopId', 'name logo')
      .populate('boxId', 'name location')
      .sort({ dueDate: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    this.countDocuments(filter)
  ]);

  return {
    payments,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  };
};

// Static method to get late payments
rentPaymentSchema.statics.getLatePayments = async function() {
  return this.find({
    status: 'late'
  })
    .populate('shopId', 'name logo ownerId')
    .populate('boxId', 'name')
    .sort({ dueDate: 1 });
};

// Static method to check if payment exists for period
rentPaymentSchema.statics.paymentExistsForPeriod = async function(shopId, month, year) {
  const exists = await this.findOne({
    shopId,
    'period.month': month,
    'period.year': year,
    status: { $ne: 'rejected' }
  });
  return !!exists;
};

// Static method to get payment statistics
rentPaymentSchema.statics.getStatistics = async function(year) {
  const matchStage = year ? { 'period.year': parseInt(year) } : {};

  const stats = await this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$amount' }
      }
    }
  ]);

  const result = {
    pending: { count: 0, amount: 0 },
    validated: { count: 0, amount: 0 },
    rejected: { count: 0, amount: 0 },
    late: { count: 0, amount: 0 }
  };

  stats.forEach(s => {
    result[s._id] = { count: s.count, amount: s.totalAmount };
  });

  return result;
};

// Static method to get monthly revenue
rentPaymentSchema.statics.getMonthlyRevenue = async function(year) {
  return this.aggregate([
    {
      $match: {
        'period.year': parseInt(year),
        status: 'validated'
      }
    },
    {
      $group: {
        _id: '$period.month',
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);
};

const RentPayment = mongoose.model('RentPayment', rentPaymentSchema);

module.exports = RentPayment;
