const mongoose = require('mongoose');
const crypto = require('crypto');

const attachmentSchema = new mongoose.Schema({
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

const shopRequestSchema = new mongoose.Schema({
  requestNumber: {
    type: String,
    unique: true
  },
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: [true, 'L\'ID de la boutique est requis']
  },
  type: {
    type: String,
    enum: ['box_change', 'problem_report', 'termination'],
    required: [true, 'Le type de demande est requis']
  },
  status: {
    type: String,
    enum: ['pending', 'in_review', 'approved', 'rejected', 'completed'],
    default: 'pending'
  },

  // Box change specific fields
  boxChange: {
    currentBoxId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Box'
    },
    requestedBoxId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Box'
    },
    reason: {
      type: String,
      trim: true
    },
    preferredMoveDate: Date
  },

  // Problem report specific fields
  problemReport: {
    boxId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Box'
    },
    problemType: {
      type: String,
      enum: ['electricity', 'plumbing', 'ac_heating', 'security', 'pests', 'other']
    },
    description: {
      type: String,
      trim: true
    },
    urgency: {
      type: String,
      enum: ['low', 'medium', 'urgent', 'critical'],
      default: 'medium'
    },
    photos: [{
      type: String
    }]
  },

  // Termination specific fields
  termination: {
    boxId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Box'
    },
    departureDate: Date,
    reason: {
      type: String,
      trim: true
    }
  },

  attachments: [attachmentSchema],

  adminResponse: {
    respondedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    respondedAt: Date,
    decision: {
      type: String,
      enum: ['approved', 'rejected'],
    },
    reason: {
      type: String,
      trim: true
    },
    notes: {
      type: String,
      trim: true
    }
  },

  statusHistory: [{
    status: {
      type: String,
      enum: ['pending', 'in_review', 'approved', 'rejected', 'completed']
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    changedAt: {
      type: Date,
      default: Date.now
    },
    note: String
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
shopRequestSchema.index({ shopId: 1, createdAt: -1 });
shopRequestSchema.index({ type: 1 });
shopRequestSchema.index({ status: 1 });
shopRequestSchema.index({ requestNumber: 1 });
shopRequestSchema.index({ 'problemReport.urgency': 1 });
shopRequestSchema.index({ createdAt: -1 });

// Virtual for type label
shopRequestSchema.virtual('typeLabel').get(function() {
  const labels = {
    box_change: 'Changement de box',
    problem_report: 'Signalement de problème',
    termination: 'Résiliation'
  };
  return labels[this.type] || this.type;
});

// Virtual for status label
shopRequestSchema.virtual('statusLabel').get(function() {
  const labels = {
    pending: 'En attente',
    in_review: 'En cours d\'examen',
    approved: 'Approuvée',
    rejected: 'Rejetée',
    completed: 'Terminée'
  };
  return labels[this.status] || this.status;
});

// Virtual for urgency label
shopRequestSchema.virtual('urgencyLabel').get(function() {
  if (this.type !== 'problem_report') return null;
  const labels = {
    low: 'Faible',
    medium: 'Moyenne',
    urgent: 'Urgente',
    critical: 'Critique'
  };
  return labels[this.problemReport?.urgency] || null;
});

// Pre-save middleware to generate request number
shopRequestSchema.pre('save', function(next) {
  if (this.isNew && !this.requestNumber) {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = crypto.randomBytes(3).toString('hex').toUpperCase();
    const prefix = {
      box_change: 'CHG',
      problem_report: 'PBM',
      termination: 'TRM'
    };
    this.requestNumber = `${prefix[this.type] || 'REQ'}-${dateStr}-${random}`;
  }
  try{
    next();
  } catch(error){
    
  }
});

// Pre-save middleware to track status changes
shopRequestSchema.pre('save', function(next) {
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
 * Update status with tracking
 * @param {String} newStatus - New status
 * @param {ObjectId} userId - User making the change
 * @param {String} note - Optional note
 */
shopRequestSchema.methods.updateStatus = function(newStatus, userId, note = '') {
  const validTransitions = {
    pending: ['in_review', 'approved', 'rejected'],
    in_review: ['approved', 'rejected', 'pending'],
    approved: ['completed'],
    rejected: [],
    completed: []
  };

  if (!validTransitions[this.status].includes(newStatus)) {
    throw new Error(`Transition de ${this.status} vers ${newStatus} non autorisée.`);
  }

  this.statusHistory.push({
    status: newStatus,
    changedBy: userId,
    changedAt: new Date(),
    note
  });

  this.status = newStatus;
  return this;
};

/**
 * Approve the request
 * @param {ObjectId} userId - Admin user ID
 * @param {String} notes - Admin notes
 */
shopRequestSchema.methods.approve = function(userId, notes = '') {
  if (this.status !== 'pending' && this.status !== 'in_review') {
    throw new Error('Cette demande ne peut pas être approuvée.');
  }

  this.status = 'approved';
  this.adminResponse = {
    respondedBy: userId,
    respondedAt: new Date(),
    decision: 'approved',
    notes
  };

  this.statusHistory.push({
    status: 'approved',
    changedBy: userId,
    changedAt: new Date(),
    note: notes
  });

  return this;
};

/**
 * Reject the request
 * @param {ObjectId} userId - Admin user ID
 * @param {String} reason - Rejection reason
 */
shopRequestSchema.methods.reject = function(userId, reason) {
  if (this.status !== 'pending' && this.status !== 'in_review') {
    throw new Error('Cette demande ne peut pas être rejetée.');
  }

  this.status = 'rejected';
  this.adminResponse = {
    respondedBy: userId,
    respondedAt: new Date(),
    decision: 'rejected',
    reason
  };

  this.statusHistory.push({
    status: 'rejected',
    changedBy: userId,
    changedAt: new Date(),
    note: reason
  });

  return this;
};

/**
 * Mark as completed
 * @param {ObjectId} userId - Admin user ID
 * @param {String} notes - Completion notes
 */
shopRequestSchema.methods.complete = function(userId, notes = '') {
  if (this.status !== 'approved') {
    throw new Error('Seules les demandes approuvées peuvent être complétées.');
  }

  this.status = 'completed';
  this.statusHistory.push({
    status: 'completed',
    changedBy: userId,
    changedAt: new Date(),
    note: notes
  });

  return this;
};

// Static method to get requests by shop
shopRequestSchema.statics.getShopRequests = async function(shopId, options = {}) {
  const { page = 1, limit = 10, type, status } = options;

  const filter = { shopId };
  if (type) filter.type = type;
  if (status) filter.status = status;

  const [requests, total] = await Promise.all([
    this.find(filter)
      .populate('boxChange.currentBoxId', 'name')
      .populate('boxChange.requestedBoxId', 'name')
      .populate('problemReport.boxId', 'name')
      .populate('termination.boxId', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    this.countDocuments(filter)
  ]);

  return {
    requests,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  };
};

// Static method to get pending requests for admin
shopRequestSchema.statics.getPendingRequests = async function(options = {}) {
  const { page = 1, limit = 20, type } = options;

  const filter = { status: { $in: ['pending', 'in_review'] } };
  if (type) filter.type = type;

  const [requests, total] = await Promise.all([
    this.find(filter)
      .populate('shopId', 'name logo')
      .populate('boxChange.currentBoxId', 'name location')
      .populate('boxChange.requestedBoxId', 'name location currentRent')
      .populate('problemReport.boxId', 'name location')
      .populate('termination.boxId', 'name location')
      .sort({
        'problemReport.urgency': -1,
        createdAt: 1
      })
      .skip((page - 1) * limit)
      .limit(limit),
    this.countDocuments(filter)
  ]);

  return {
    requests,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  };
};

// Static method to get urgent problem reports
shopRequestSchema.statics.getUrgentProblems = async function() {
  return this.find({
    type: 'problem_report',
    status: { $in: ['pending', 'in_review'] },
    'problemReport.urgency': { $in: ['urgent', 'critical'] }
  })
    .populate('shopId', 'name')
    .populate('problemReport.boxId', 'name location')
    .sort({ 'problemReport.urgency': -1, createdAt: 1 });
};

// Static method to get request statistics
shopRequestSchema.statics.getStatistics = async function() {
  const stats = await this.aggregate([
    {
      $facet: {
        byType: [
          { $group: { _id: '$type', count: { $sum: 1 } } }
        ],
        byStatus: [
          { $group: { _id: '$status', count: { $sum: 1 } } }
        ],
        pendingCount: [
          { $match: { status: { $in: ['pending', 'in_review'] } } },
          { $count: 'count' }
        ],
        urgentCount: [
          {
            $match: {
              type: 'problem_report',
              status: { $in: ['pending', 'in_review'] },
              'problemReport.urgency': { $in: ['urgent', 'critical'] }
            }
          },
          { $count: 'count' }
        ]
      }
    }
  ]);

  return {
    byType: stats[0].byType,
    byStatus: stats[0].byStatus,
    pendingCount: stats[0].pendingCount[0]?.count || 0,
    urgentCount: stats[0].urgentCount[0]?.count || 0
  };
};

const ShopRequest = mongoose.model('ShopRequest', shopRequestSchema);

module.exports = ShopRequest;
