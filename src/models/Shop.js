const mongoose = require('mongoose');

const hoursSchema = new mongoose.Schema({
  day: {
    type: Number,
    required: true,
    min: 0,
    max: 6
  },
  open: {
    type: String,
    default: '09:00'
  },
  close: {
    type: String,
    default: '19:00'
  },
  isClosed: {
    type: Boolean,
    default: false
  }
}, { _id: false });

const shopSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Shop name is required'],
    trim: true,
    maxlength: [100, 'Shop name cannot exceed 100 characters']
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true
  },
  description: {
    type: String,
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  shortDescription: {
    type: String,
    trim: true,
    maxlength: [200, 'Short description cannot exceed 200 characters']
  },
  logo: {
    type: String,
    default: null
  },
  banner: {
    type: String,
    default: null
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  boxId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Box',
    default: null
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  },
  contact: {
    email: {
      type: String,
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      trim: true
    },
    website: {
      type: String,
      trim: true
    }
  },
  address: {
    location: {
      type: String,
      trim: true
    },
    floor: {
      type: String,
      trim: true
    },
    mapCoordinates: {
      lat: Number,
      lng: Number
    }
  },
  hours: {
    type: [hoursSchema],
    default: [
      { day: 0, isClosed: true },
      { day: 1, open: '09:00', close: '19:00', isClosed: false },
      { day: 2, open: '09:00', close: '19:00', isClosed: false },
      { day: 3, open: '09:00', close: '19:00', isClosed: false },
      { day: 4, open: '09:00', close: '19:00', isClosed: false },
      { day: 5, open: '09:00', close: '19:00', isClosed: false },
      { day: 6, open: '09:00', close: '18:00', isClosed: false }
    ]
  },
  commission: {
    type: Number,
    default: 5,
    min: 0,
    max: 100
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'suspended', 'rejected'],
    default: 'pending'
  },
  statusReason: {
    type: String,
    trim: true
  },
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  stats: {
    totalProducts: {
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
    }
  },
  socialLinks: {
    facebook: String,
    instagram: String,
    twitter: String
  },
  tags: [String],
  isFeatured: {
    type: Boolean,
    default: false
  },
  // Delivery settings
  deliverySettings: {
    offersDelivery: {
      type: Boolean,
      default: false
    },
    offersPickup: {
      type: Boolean,
      default: true
    },
    freeDeliveryThreshold: {
      type: Number,
      default: null
    },
    defaultDeliveryFee: {
      type: Number,
      default: 0
    },
    maxDeliveryDistance: {
      type: Number,
      default: null
    }
  },
  // Delivery zones
  deliveryZones: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    type: {
      type: String,
      enum: ['postal_codes', 'cities', 'radius'],
      required: true
    },
    postalCodes: [{
      type: String,
      trim: true
    }],
    cities: [{
      type: String,
      trim: true
    }],
    centerCoordinates: {
      lat: Number,
      lng: Number
    },
    radiusKm: {
      type: Number,
      min: 0
    },
    deliveryFee: {
      type: Number,
      default: 0,
      min: 0
    },
    minOrderAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    estimatedTime: {
      type: String,
      trim: true
    },
    isActive: {
      type: Boolean,
      default: true
    }
  }],
  // Stock settings
  stockSettings: {
    valuationMethod: {
      type: String,
      enum: ['fifo', 'cmup'],
      default: 'fifo'
    },
    lowStockThreshold: {
      type: Number,
      default: 5
    },
    enableLowStockAlerts: {
      type: Boolean,
      default: true
    },
    trackMovements: {
      type: Boolean,
      default: true
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes (slug already indexed via unique: true)
shopSchema.index({ ownerId: 1 });
shopSchema.index({ status: 1 });
shopSchema.index({ category: 1 });
shopSchema.index({ 'rating.average': -1 });
shopSchema.index({ name: 'text', description: 'text' });

// Pre-save middleware to generate slug
shopSchema.pre('save', function(next) {
  if (this.isModified('name') || !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/--+/g, '-');
  }
  try{
    next();
  } catch(error){
    
  }
});

// Virtual for checking if shop is open now
shopSchema.virtual('isOpenNow').get(function() {
  if (!this.hours) return false;

  const now = new Date();
  const dayOfWeek = now.getDay();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const todayHours = this.hours.find(h => h.day === dayOfWeek);

  if (!todayHours || todayHours.isClosed) return false;

  return currentTime >= todayHours.open && currentTime <= todayHours.close;
});

// Virtual to get products count
shopSchema.virtual('products', {
  ref: 'Product',
  localField: '_id',
  foreignField: 'shopId',
  count: true
});

// Static method to get approved shops
shopSchema.statics.getApprovedShops = function() {
  return this.find({ status: 'approved' });
};

// Method to check if user is owner
shopSchema.methods.isOwner = function(userId) {
  return this.ownerId.toString() === userId.toString();
};

const Shop = mongoose.model('Shop', shopSchema);

module.exports = Shop;
