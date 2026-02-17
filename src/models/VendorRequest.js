const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  senderRole: {
    type: String,
    enum: ['client', 'admin'],
    required: true
  },
  content: {
    type: String,
    required: true,
    trim: true,
    maxlength: [2000, 'Message cannot exceed 2000 characters']
  },
  attachments: [{
    filename: String,
    path: String,
    mimetype: String
  }],
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: Date
}, {
  timestamps: true
});

const documentSchema = new mongoose.Schema({
  filename: String,
  path: String,
  mimetype: String,
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  label: String
}, { _id: false });

const vendorRequestSchema = new mongoose.Schema({
  requestNumber: {
    type: String,
    unique: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Shop Information
  shopInfo: {
    name: {
      type: String,
      required: [true, 'Shop name is required'],
      trim: true,
      maxlength: [100, 'Shop name cannot exceed 100 characters']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters']
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category'
    }
  },

  // Professional Contact
  professionalContact: {
    phone: {
      type: String,
      required: [true, 'Professional phone is required'],
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    }
  },

  // Business Information
  businessInfo: {
    registrationNumber: {
      type: String,
      required: [true, 'Business registration number is required'],
      trim: true
    },
    registrationType: {
      type: String,
      enum: ['siret', 'rc', 'other'],
      default: 'siret'
    }
  },

  // Commercial Address
  commercialAddress: {
    street: {
      type: String,
      required: [true, 'Street address is required'],
      trim: true
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    zipCode: {
      type: String,
      required: [true, 'Zip code is required'],
      trim: true
    },
    country: {
      type: String,
      default: 'France',
      trim: true
    }
  },

  // Documents
  documents: {
    idDocument: documentSchema,
    businessDocument: documentSchema,
    additionalDocuments: [documentSchema]
  },

  // Messages (exchange between admin and requester)
  messages: [messageSchema],

  // Status workflow
  status: {
    type: String,
    enum: ['pending', 'under_review', 'documents_requested', 'approved', 'rejected'],
    default: 'pending'
  },

  // Admin handling
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Resolution
  resolution: {
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    resolvedAt: Date,
    note: String
  },

  // Reference to created shop (when approved)
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    default: null
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
vendorRequestSchema.index({ userId: 1 });
vendorRequestSchema.index({ status: 1 });
vendorRequestSchema.index({ createdAt: -1 });
vendorRequestSchema.index({ assignedTo: 1 });

// Virtual for unread messages count
vendorRequestSchema.virtual('unreadCount').get(function() {
  return this.messages.filter(m => !m.isRead).length;
});

// Virtual for last message
vendorRequestSchema.virtual('lastMessage').get(function() {
  return this.messages.length > 0
    ? this.messages[this.messages.length - 1]
    : null;
});

// Pre-save middleware to generate request number
vendorRequestSchema.pre('save', function(next) {
  if (this.isNew && !this.requestNumber) {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.requestNumber = `VDR-${dateStr}-${random}`;
  }
  try{
    next();
  } catch(error){
    
  }
});

// Method to add message
vendorRequestSchema.methods.addMessage = function(senderId, senderRole, content, attachments = []) {
  this.messages.push({
    senderId,
    senderRole,
    content,
    attachments
  });

  // Update status based on who replied
  if (senderRole === 'admin' && this.status === 'pending') {
    this.status = 'under_review';
  }

  return this;
};

// Method to mark messages as read
vendorRequestSchema.methods.markAsRead = function(userId) {
  this.messages.forEach(message => {
    if (message.senderId.toString() !== userId.toString() && !message.isRead) {
      message.isRead = true;
      message.readAt = new Date();
    }
  });
  return this;
};

// Method to request documents
vendorRequestSchema.methods.requestDocuments = function(adminId, message) {
  this.status = 'documents_requested';
  this.addMessage(adminId, 'admin', message);
  return this;
};

// Method to approve request
vendorRequestSchema.methods.approve = function(adminId, note = '') {
  this.status = 'approved';
  this.resolution = {
    resolvedBy: adminId,
    resolvedAt: new Date(),
    note
  };
  return this;
};

// Method to reject request
vendorRequestSchema.methods.reject = function(adminId, note = '') {
  this.status = 'rejected';
  this.resolution = {
    resolvedBy: adminId,
    resolvedAt: new Date(),
    note
  };
  return this;
};

// Static method to get stats
vendorRequestSchema.statics.getStats = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  return {
    byStatus: stats.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {}),
    total: stats.reduce((sum, s) => sum + s.count, 0),
    pending: stats.find(s => s._id === 'pending')?.count || 0,
    underReview: stats.find(s => s._id === 'under_review')?.count || 0,
    documentsRequested: stats.find(s => s._id === 'documents_requested')?.count || 0
  };
};

// Static method to check if user has pending request
vendorRequestSchema.statics.hasPendingRequest = async function(userId) {
  const request = await this.findOne({
    userId,
    status: { $in: ['pending', 'under_review', 'documents_requested'] }
  });
  return !!request;
};

const VendorRequest = mongoose.model('VendorRequest', vendorRequestSchema);

module.exports = VendorRequest;
