const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: [
      'order_placed',
      'order_confirmed',
      'order_preparing',
      'order_ready',
      'order_shipped',
      'order_delivered',
      'order_cancelled',
      'new_order',
      'new_message',
      'ticket_update',
      'shop_approved',
      'shop_suspended',
      'promotion_expiring',
      'low_stock',
      'system',
      // Rent payment notifications
      'rent_due',
      'rent_late',
      'rent_received',
      'rent_validated',
      'rent_rejected',
      // Request notifications
      'box_change_request',
      'problem_reported',
      'termination_request',
      'request_approved',
      'request_rejected',
      // Reservation notifications
      'reservation_created',
      'reservation_confirmed',
      'reservation_ready',
      'reservation_cancelled',
      'reservation_expired'
    ],
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: [500, 'Message cannot exceed 500 characters']
  },
  data: {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order'
    },
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop'
    },
    ticketId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket'
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product'
    },
    boxId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Box'
    },
    rentPaymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RentPayment'
    },
    shopRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShopRequest'
    },
    reservationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Reservation'
    },
    link: String,
    extra: mongoose.Schema.Types.Mixed
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: Date,
  isArchived: {
    type: Boolean,
    default: false
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  expiresAt: Date
}, {
  timestamps: true
});

// Indexes
notificationSchema.index({ userId: 1, isRead: 1 });
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Method to mark as read
notificationSchema.methods.markAsRead = function() {
  if (!this.isRead) {
    this.isRead = true;
    this.readAt = new Date();
  }
  return this;
};

// Static method to create notification
notificationSchema.statics.notify = async function(userId, type, title, message, data = {}) {
  const notification = await this.create({
    userId,
    type,
    title,
    message,
    data
  });

  // Emit socket event
  try {
    const { emitToUser } = require('../config/socket');
    emitToUser(userId.toString(), 'notification', {
      _id: notification._id,
      type,
      title,
      message,
      data,
      createdAt: notification.createdAt
    });
  } catch (error) {
    // Socket might not be initialized
    console.log('Socket not available for notification');
  }

  return notification;
};

// Static method to get unread count
notificationSchema.statics.getUnreadCount = async function(userId) {
  return this.countDocuments({ userId, isRead: false, isArchived: false });
};

// Static method to get user notifications
notificationSchema.statics.getUserNotifications = async function(userId, options = {}) {
  const { page = 1, limit = 20, unreadOnly = false } = options;

  const filter = { userId, isArchived: false };
  if (unreadOnly) filter.isRead = false;

  const [notifications, total] = await Promise.all([
    this.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    this.countDocuments(filter)
  ]);

  return {
    notifications,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  };
};

// Static method to mark all as read
notificationSchema.statics.markAllAsRead = async function(userId) {
  return this.updateMany(
    { userId, isRead: false },
    { isRead: true, readAt: new Date() }
  );
};

// Static method to delete old notifications
notificationSchema.statics.cleanupOld = async function(daysOld = 30) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - daysOld);

  return this.deleteMany({
    isRead: true,
    createdAt: { $lt: cutoff }
  });
};

// Static method to create order notification
notificationSchema.statics.orderNotification = async function(order, type) {
  const titles = {
    order_placed: 'Commande passée',
    order_confirmed: 'Commande confirmée',
    order_preparing: 'Commande en préparation',
    order_ready: 'Commande prête',
    order_shipped: 'Commande expédiée',
    order_delivered: 'Commande livrée',
    order_cancelled: 'Commande annulée'
  };

  const messages = {
    order_placed: `Votre commande ${order.orderNumber} a été passée avec succès.`,
    order_confirmed: `Votre commande ${order.orderNumber} a été confirmée.`,
    order_preparing: `Votre commande ${order.orderNumber} est en cours de préparation.`,
    order_ready: `Votre commande ${order.orderNumber} est prête à être récupérée.`,
    order_shipped: `Votre commande ${order.orderNumber} a été expédiée.`,
    order_delivered: `Votre commande ${order.orderNumber} a été livrée.`,
    order_cancelled: `Votre commande ${order.orderNumber} a été annulée.`
  };

  return this.notify(
    order.userId,
    type,
    titles[type] || 'Mise à jour commande',
    messages[type] || `Mise à jour de votre commande ${order.orderNumber}`,
    {
      orderId: order._id,
      link: `/orders/${order._id}`
    }
  );
};

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
