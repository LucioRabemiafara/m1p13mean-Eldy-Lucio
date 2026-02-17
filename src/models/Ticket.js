const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  senderRole: {
    type: String,
    enum: ['client', 'shop', 'admin'],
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

const ticketSchema = new mongoose.Schema({
  ticketNumber: {
    type: String,
    unique: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop'
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true,
    maxlength: [200, 'Subject cannot exceed 200 characters']
  },
  category: {
    type: String,
    enum: ['order', 'product', 'payment', 'delivery', 'refund', 'other'],
    default: 'other'
  },
  messages: [messageSchema],
  status: {
    type: String,
    enum: ['open', 'in_progress', 'waiting_customer', 'waiting_shop', 'resolved', 'closed'],
    default: 'open'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  tags: [String],
  resolution: {
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    resolvedAt: Date,
    note: String,
    satisfaction: {
      type: Number,
      min: 1,
      max: 5
    }
  },
  metadata: {
    source: {
      type: String,
      enum: ['web', 'email', 'phone'],
      default: 'web'
    },
    browser: String,
    platform: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes (ticketNumber already indexed via unique: true)
ticketSchema.index({ userId: 1 });
ticketSchema.index({ shopId: 1 });
ticketSchema.index({ status: 1 });
ticketSchema.index({ priority: 1 });
ticketSchema.index({ createdAt: -1 });
ticketSchema.index({ assignedTo: 1 });

// Virtual for unread messages count
ticketSchema.virtual('unreadCount').get(function() {
  return this.messages.filter(m => !m.isRead).length;
});

// Virtual for last message
ticketSchema.virtual('lastMessage').get(function() {
  return this.messages.length > 0
    ? this.messages[this.messages.length - 1]
    : null;
});

// Virtual for response time (first response after creation)
ticketSchema.virtual('firstResponseTime').get(function() {
  if (this.messages.length < 2) return null;

  const firstResponse = this.messages.find(
    m => m.senderRole !== 'client'
  );

  if (!firstResponse) return null;

  return firstResponse.createdAt - this.createdAt;
});

// Pre-save middleware to generate ticket number
ticketSchema.pre('save', function(next) {
  if (this.isNew && !this.ticketNumber) {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.ticketNumber = `TKT-${dateStr}-${random}`;
  }
  try{
    next();
  } catch(error){
    
  }
});

// Method to add message
ticketSchema.methods.addMessage = function(senderId, senderRole, content, attachments = []) {
  this.messages.push({
    senderId,
    senderRole,
    content,
    attachments
  });

  // Update status based on who replied
  if (senderRole === 'client') {
    if (this.status === 'waiting_customer') {
      this.status = 'in_progress';
    }
  } else {
    if (this.status === 'open' || this.status === 'in_progress') {
      this.status = 'waiting_customer';
    }
  }

  return this;
};

// Method to mark messages as read
ticketSchema.methods.markAsRead = function(userId) {
  this.messages.forEach(message => {
    if (message.senderId.toString() !== userId.toString() && !message.isRead) {
      message.isRead = true;
      message.readAt = new Date();
    }
  });
  return this;
};

// Method to resolve ticket
ticketSchema.methods.resolve = function(userId, note = '') {
  this.status = 'resolved';
  this.resolution = {
    resolvedBy: userId,
    resolvedAt: new Date(),
    note
  };
  return this;
};

// Method to close ticket
ticketSchema.methods.close = function() {
  this.status = 'closed';
  return this;
};

// Method to reopen ticket
ticketSchema.methods.reopen = function() {
  if (this.status === 'closed' || this.status === 'resolved') {
    this.status = 'open';
    this.resolution = undefined;
  }
  return this;
};

// Static method to get tickets for dashboard
ticketSchema.statics.getStats = async function(filter = {}) {
  const stats = await this.aggregate([
    { $match: filter },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  const priorityStats = await this.aggregate([
    { $match: { ...filter, status: { $nin: ['resolved', 'closed'] } } },
    {
      $group: {
        _id: '$priority',
        count: { $sum: 1 }
      }
    }
  ]);

  return {
    byStatus: stats.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {}),
    byPriority: priorityStats.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {}),
    total: stats.reduce((sum, s) => sum + s.count, 0),
    open: stats.find(s => s._id === 'open')?.count || 0
  };
};

const Ticket = mongoose.model('Ticket', ticketSchema);

module.exports = Ticket;
