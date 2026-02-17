const mongoose = require('mongoose');

const sellerSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, 'Le prénom est requis'],
    trim: true,
    maxlength: [50, 'Le prénom ne peut pas dépasser 50 caractères']
  },
  lastName: {
    type: String,
    required: [true, 'Le nom est requis'],
    trim: true,
    maxlength: [50, 'Le nom ne peut pas dépasser 50 caractères']
  },
  email: {
    type: String,
    required: [true, 'L\'email est requis'],
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Email invalide']
  },
  phone: {
    type: String,
    trim: true
  },
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: [true, 'L\'ID de la boutique est requis']
  },
  employeeId: {
    type: String,
    trim: true
  },
  avatar: {
    type: String,
    default: null
  },
  permissions: {
    sales: {
      type: Boolean,
      default: true
    },
    stock: {
      type: Boolean,
      default: false
    },
    cashRegister: {
      type: Boolean,
      default: false
    },
    orders: {
      type: Boolean,
      default: true
    },
    customers: {
      type: Boolean,
      default: false
    },
    reports: {
      type: Boolean,
      default: false
    }
  },
  performance: {
    totalSales: {
      type: Number,
      default: 0
    },
    totalOrders: {
      type: Number,
      default: 0
    },
    totalRevenue: {
      type: Number,
      default: 0
    },
    averageOrderValue: {
      type: Number,
      default: 0
    },
    lastSaleAt: Date
  },
  schedule: {
    monday: { start: String, end: String, isOff: { type: Boolean, default: false } },
    tuesday: { start: String, end: String, isOff: { type: Boolean, default: false } },
    wednesday: { start: String, end: String, isOff: { type: Boolean, default: false } },
    thursday: { start: String, end: String, isOff: { type: Boolean, default: false } },
    friday: { start: String, end: String, isOff: { type: Boolean, default: false } },
    saturday: { start: String, end: String, isOff: { type: Boolean, default: false } },
    sunday: { start: String, end: String, isOff: { type: Boolean, default: true } }
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'on_leave'],
    default: 'active'
  },
  hiredAt: {
    type: Date,
    default: Date.now
  },
  terminatedAt: Date,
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
sellerSchema.index({ shopId: 1 });
sellerSchema.index({ email: 1, shopId: 1 }, { unique: true });
sellerSchema.index({ status: 1 });
sellerSchema.index({ employeeId: 1, shopId: 1 }, { sparse: true });

// Virtual for full name
sellerSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for employment duration
sellerSchema.virtual('employmentDuration').get(function() {
  const start = this.hiredAt || this.createdAt;
  const end = this.terminatedAt || new Date();
  const months = Math.floor((end - start) / (1000 * 60 * 60 * 24 * 30));

  if (months < 1) return 'Moins d\'un mois';
  if (months < 12) return `${months} mois`;

  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  if (remainingMonths === 0) return `${years} an${years > 1 ? 's' : ''}`;
  return `${years} an${years > 1 ? 's' : ''} et ${remainingMonths} mois`;
});

// Pre-save middleware to generate employee ID if not provided
sellerSchema.pre('save', async function(next) {
  if (this.isNew && !this.employeeId) {
    const count = await this.constructor.countDocuments({ shopId: this.shopId });
    this.employeeId = `EMP-${(count + 1).toString().padStart(4, '0')}`;
  }
  try{
    next();
  } catch(error){
    
  }
});

/**
 * Record a sale for this seller
 * @param {Number} orderTotal - Order total amount
 */
sellerSchema.methods.recordSale = function(orderTotal) {
  this.performance.totalSales += 1;
  this.performance.totalOrders += 1;
  this.performance.totalRevenue += orderTotal;
  this.performance.averageOrderValue =
    this.performance.totalRevenue / this.performance.totalSales;
  this.performance.lastSaleAt = new Date();

  return this;
};

/**
 * Deactivate seller
 */
sellerSchema.methods.deactivate = function() {
  this.status = 'inactive';
  this.terminatedAt = new Date();
  return this;
};

/**
 * Reactivate seller
 */
sellerSchema.methods.reactivate = function() {
  this.status = 'active';
  this.terminatedAt = undefined;
  return this;
};

/**
 * Set on leave status
 */
sellerSchema.methods.setOnLeave = function() {
  this.status = 'on_leave';
  return this;
};

/**
 * Update permissions
 * @param {Object} newPermissions - Permissions to update
 */
sellerSchema.methods.updatePermissions = function(newPermissions) {
  Object.keys(newPermissions).forEach(key => {
    if (this.permissions[key] !== undefined) {
      this.permissions[key] = newPermissions[key];
    }
  });
  return this;
};

// Static method to get shop sellers
sellerSchema.statics.getShopSellers = async function(shopId, options = {}) {
  const { page = 1, limit = 20, status, search } = options;

  const filter = { shopId };
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { firstName: { $regex: search, $options: 'i' } },
      { lastName: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { employeeId: { $regex: search, $options: 'i' } }
    ];
  }

  const [sellers, total] = await Promise.all([
    this.find(filter)
      .sort({ status: 1, firstName: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    this.countDocuments(filter)
  ]);

  return {
    sellers,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  };
};

// Static method to get active sellers count
sellerSchema.statics.getActiveCount = async function(shopId) {
  return this.countDocuments({ shopId, status: 'active' });
};

// Static method to get top performers
sellerSchema.statics.getTopPerformers = async function(shopId, limit = 5) {
  return this.find({ shopId, status: 'active' })
    .sort({ 'performance.totalRevenue': -1 })
    .limit(limit)
    .select('firstName lastName performance');
};

// Static method to get sellers by permission
sellerSchema.statics.getByPermission = async function(shopId, permission) {
  const permissionKey = `permissions.${permission}`;
  return this.find({
    shopId,
    status: 'active',
    [permissionKey]: true
  });
};

// Static method to get shop performance statistics
sellerSchema.statics.getShopSellerStats = async function(shopId) {
  const stats = await this.aggregate([
    { $match: { shopId: new mongoose.Types.ObjectId(shopId) } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalRevenue: { $sum: '$performance.totalRevenue' },
        totalSales: { $sum: '$performance.totalSales' }
      }
    }
  ]);

  const result = {
    active: { count: 0, revenue: 0, sales: 0 },
    inactive: { count: 0, revenue: 0, sales: 0 },
    on_leave: { count: 0, revenue: 0, sales: 0 }
  };

  stats.forEach(s => {
    result[s._id] = {
      count: s.count,
      revenue: s.totalRevenue,
      sales: s.totalSales
    };
  });

  return result;
};

const Seller = mongoose.model('Seller', sellerSchema);

module.exports = Seller;
