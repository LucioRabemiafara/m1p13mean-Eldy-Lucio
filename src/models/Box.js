const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ['usable', 'not_usable'],
    required: true
  },
  reason: {
    type: String,
    enum: ['maintenance', 'repairs', 'dispute', 'renovation', 'other']
  },
  reasonDetails: {
    type: String,
    trim: true
  },
  changedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  changedAt: {
    type: Date,
    default: Date.now
  },
  note: {
    type: String,
    trim: true
  }
}, { _id: true });

const rentHistorySchema = new mongoose.Schema({
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  previousAmount: {
    type: Number,
    min: 0
  },
  changedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  changedAt: {
    type: Date,
    default: Date.now
  },
  reason: {
    type: String,
    trim: true
  }
}, { _id: true });

const boxSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Le nom du box est requis'],
    unique: true,
    trim: true,
    maxlength: [100, 'Le nom ne peut pas dépasser 100 caractères']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'La description ne peut pas dépasser 1000 caractères']
  },
  equipment: [{
    type: String,
    enum: ['electricity', 'water', 'ac', 'heating', 'internet', 'security_camera', 'fire_alarm', 'parking', 'storage']
  }],
  gallery: [{
    type: String
  }],
  location: {
    floor: {
      type: String,
      trim: true
    },
    zone: {
      type: String,
      trim: true
    },
    position: {
      type: String,
      trim: true
    }
  },
  dimensions: {
    area: {
      type: Number,
      min: 0
    },
    length: {
      type: Number,
      min: 0
    },
    width: {
      type: Number,
      min: 0
    }
  },
  availability: {
    status: {
      type: String,
      enum: ['usable', 'not_usable'],
      default: 'usable'
    },
    reason: {
      type: String,
      enum: ['maintenance', 'repairs', 'dispute', 'renovation', 'other']
    },
    reasonDetails: {
      type: String,
      trim: true
    }
  },
  statusHistory: [statusHistorySchema],
  currentRent: {
    amount: {
      type: Number,
      required: [true, 'Le montant du loyer est requis'],
      min: [0, 'Le loyer ne peut pas être négatif']
    },
    currency: {
      type: String,
      default: 'MGA'
    }
  },
  rentHistory: [rentHistorySchema],
  currentShopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
boxSchema.index({ name: 1 });
boxSchema.index({ 'location.floor': 1 });
boxSchema.index({ 'location.zone': 1 });
boxSchema.index({ 'availability.status': 1 });
boxSchema.index({ currentShopId: 1 });
boxSchema.index({ isActive: 1 });

// Virtual for checking if box is occupied
boxSchema.virtual('isOccupied').get(function() {
  return this.currentShopId !== null;
});

// Virtual for checking if box is available for rent
boxSchema.virtual('isAvailableForRent').get(function() {
  return this.availability.status === 'usable' && !this.currentShopId && this.isActive;
});

// Virtual to populate current shop
boxSchema.virtual('currentShop', {
  ref: 'Shop',
  localField: 'currentShopId',
  foreignField: '_id',
  justOne: true
});

/**
 * Update availability status with history tracking
 * @param {String} status - New status
 * @param {String} reason - Reason for status change
 * @param {ObjectId} userId - User making the change
 * @param {String} note - Optional note
 */
boxSchema.methods.updateAvailability = function(status, reason, userId, note = '') {
  // Add to history
  this.statusHistory.push({
    status: this.availability.status,
    reason: this.availability.reason,
    reasonDetails: this.availability.reasonDetails,
    changedBy: userId,
    changedAt: new Date(),
    note
  });

  // Update current status
  this.availability.status = status;
  if (status === 'not_usable') {
    this.availability.reason = reason;
  } else {
    this.availability.reason = undefined;
    this.availability.reasonDetails = undefined;
  }

  return this;
};

/**
 * Update rent with history tracking
 * @param {Number} newAmount - New rent amount
 * @param {ObjectId} userId - User making the change
 * @param {String} reason - Reason for change
 */
boxSchema.methods.updateRent = function(newAmount, userId, reason = '') {
  const previousAmount = this.currentRent.amount;

  // Add to history
  this.rentHistory.push({
    amount: newAmount,
    previousAmount,
    changedBy: userId,
    changedAt: new Date(),
    reason
  });

  // Update current rent
  this.currentRent.amount = newAmount;

  return this;
};

/**
 * Assign box to a shop
 * @param {ObjectId} shopId - Shop ID to assign
 */
boxSchema.methods.assignToShop = function(shopId) {
  if (this.availability.status !== 'usable') {
    throw new Error('Le box n\'est pas disponible.');
  }
  this.currentShopId = shopId;
  return this;
};

/**
 * Release box from shop
 */
boxSchema.methods.releaseFromShop = function() {
  this.currentShopId = null;
  return this;
};

// Static method to get available boxes
boxSchema.statics.getAvailableBoxes = function() {
  return this.find({
    'availability.status': 'usable',
    currentShopId: null,
    isActive: true
  });
};

// Static method to get boxes by floor
boxSchema.statics.getByFloor = function(floor) {
  return this.find({ 'location.floor': floor, isActive: true });
};

// Static method to get occupied boxes
boxSchema.statics.getOccupiedBoxes = function() {
  return this.find({
    currentShopId: { $ne: null },
    isActive: true
  }).populate('currentShopId', 'name logo');
};

// Static method for box statistics
boxSchema.statics.getStatistics = async function() {
  const stats = await this.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: null,
        totalBoxes: { $sum: 1 },
        occupiedBoxes: {
          $sum: { $cond: [{ $ne: ['$currentShopId', null] }, 1, 0] }
        },
        usableBoxes: {
          $sum: { $cond: [{ $eq: ['$availability.status', 'usable'] }, 1, 0] }
        },
        totalRent: { $sum: '$currentRent.amount' },
        averageRent: { $avg: '$currentRent.amount' },
        totalArea: { $sum: '$dimensions.area' }
      }
    }
  ]);

  return stats[0] || {
    totalBoxes: 0,
    occupiedBoxes: 0,
    usableBoxes: 0,
    totalRent: 0,
    averageRent: 0,
    totalArea: 0
  };
};

const Box = mongoose.model('Box', boxSchema);

module.exports = Box;
