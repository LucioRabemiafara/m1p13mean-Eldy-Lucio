const Notification = require('../models/Notification');
const { emitToUser, emitToRole, emitToShop } = require('../config/socket');

/**
 * Notification Service
 * Handles both database notifications and real-time socket events
 */
class NotificationService {
  /**
   * Send notification to a user
   * @param {String} userId - User ID
   * @param {String} type - Notification type
   * @param {String} title - Notification title
   * @param {String} message - Notification message
   * @param {Object} data - Additional data
   */
  async notifyUser(userId, type, title, message, data = {}) {
    try {
      // Create database notification
      const notification = await Notification.create({
        userId,
        type,
        title,
        message,
        data
      });

      // Send real-time notification
      emitToUser(userId.toString(), 'notification', {
        _id: notification._id,
        type,
        title,
        message,
        data,
        createdAt: notification.createdAt
      });

      return notification;
    } catch (error) {
      console.error('Notification error:', error);
      return null;
    }
  }

  /**
   * Send notification to all users with a specific role
   * @param {String} role - User role
   * @param {String} type - Notification type
   * @param {String} title - Notification title
   * @param {String} message - Notification message
   * @param {Object} data - Additional data
   */
  async notifyRole(role, type, title, message, data = {}) {
    try {
      const User = require('../models/User');
      const users = await User.find({ role, isActive: true }).select('_id');

      const notifications = await Promise.all(
        users.map(user => this.notifyUser(user._id, type, title, message, data))
      );

      // Also emit to role room for immediate delivery
      emitToRole(role, 'notification', { type, title, message, data });

      return notifications.filter(Boolean);
    } catch (error) {
      console.error('Role notification error:', error);
      return [];
    }
  }

  /**
   * Notify shop owner about new order
   * @param {Object} order - Order object
   * @param {Object} shop - Shop object
   */
  async notifyNewOrder(order, shop) {
    const User = require('../models/User');
    const owner = await User.findById(shop.ownerId);

    if (!owner) return;

    // Calculate shop's portion
    const shopItems = order.items.filter(
      item => item.shopId.toString() === shop._id.toString()
    );
    const shopTotal = shopItems.reduce((sum, item) => sum + item.total, 0);

    const notification = await this.notifyUser(
      owner._id,
      'new_order',
      'Nouvelle commande',
      `Vous avez reçu une nouvelle commande #${order.orderNumber} (${shopTotal.toFixed(2)}€)`,
      {
        orderId: order._id,
        orderNumber: order.orderNumber,
        total: shopTotal,
        itemCount: shopItems.length,
        link: `/shop/orders/${order._id}`
      }
    );

    // Also emit to shop room
    emitToShop(shop._id.toString(), 'new_order', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      total: shopTotal,
      itemCount: shopItems.length
    });

    return notification;
  }

  /**
   * Notify customer about order status change
   * @param {Object} order - Order object
   * @param {String} status - New status
   */
  async notifyOrderStatus(order, status) {
    const statusMessages = {
      confirmed: 'Votre commande a été confirmée',
      preparing: 'Votre commande est en cours de préparation',
      ready: 'Votre commande est prête à être récupérée',
      shipped: 'Votre commande a été expédiée',
      delivered: 'Votre commande a été livrée',
      cancelled: 'Votre commande a été annulée'
    };

    const message = statusMessages[status] || `Votre commande a été mise à jour: ${status}`;

    return await this.notifyUser(
      order.userId,
      `order_${status}`,
      `Commande #${order.orderNumber}`,
      message,
      {
        orderId: order._id,
        orderNumber: order.orderNumber,
        status,
        link: `/orders/${order._id}`
      }
    );
  }

  /**
   * Notify admin about new shop registration
   * @param {Object} shop - Shop object
   * @param {Object} owner - Shop owner
   */
  async notifyNewShopRegistration(shop, owner) {
    return await this.notifyRole(
      'admin',
      'new_shop',
      'Nouvelle demande de boutique',
      `${owner.firstName} ${owner.lastName} a demandé l'ouverture de "${shop.name}"`,
      {
        shopId: shop._id,
        shopName: shop.name,
        ownerId: owner._id,
        ownerEmail: owner.email,
        link: `/admin/shops/${shop._id}`
      }
    );
  }

  /**
   * Notify shop owner about shop approval
   * @param {Object} shop - Shop object
   */
  async notifyShopApproved(shop) {
    return await this.notifyUser(
      shop.ownerId,
      'shop_approved',
      'Boutique approuvée !',
      `Félicitations ! Votre boutique "${shop.name}" a été approuvée.`,
      {
        shopId: shop._id,
        shopName: shop.name,
        link: '/shop/dashboard'
      }
    );
  }

  /**
   * Notify shop owner about shop suspension
   * @param {Object} shop - Shop object
   * @param {String} reason - Suspension reason
   */
  async notifyShopSuspended(shop, reason) {
    return await this.notifyUser(
      shop.ownerId,
      'shop_suspended',
      'Boutique suspendue',
      `Votre boutique "${shop.name}" a été suspendue. Raison: ${reason || 'Non spécifiée'}`,
      {
        shopId: shop._id,
        shopName: shop.name,
        reason,
        link: '/shop/settings'
      }
    );
  }

  /**
   * Notify about low stock
   * @param {Object} product - Product object
   * @param {Object} shop - Shop object
   * @param {Number} currentStock - Current stock level
   */
  async notifyLowStock(product, shop, currentStock) {
    return await this.notifyUser(
      shop.ownerId,
      'low_stock',
      'Stock faible',
      `Le produit "${product.name}" n'a plus que ${currentStock} unité(s) en stock`,
      {
        productId: product._id,
        productName: product.name,
        currentStock,
        link: `/shop/products/${product._id}`
      }
    );
  }

  /**
   * Notify about new ticket message
   * @param {Object} ticket - Ticket object
   * @param {Object} sender - Message sender
   * @param {String} recipientId - Recipient user ID
   */
  async notifyTicketMessage(ticket, sender, recipientId) {
    return await this.notifyUser(
      recipientId,
      'new_message',
      `Ticket #${ticket.ticketNumber}`,
      `${sender.firstName} a répondu à votre ticket`,
      {
        ticketId: ticket._id,
        ticketNumber: ticket.ticketNumber,
        link: `/tickets/${ticket._id}`
      }
    );
  }

  /**
   * Notify about promotion expiring soon
   * @param {Object} promotion - Promotion object
   * @param {Object} shop - Shop object
   * @param {Number} daysLeft - Days until expiration
   */
  async notifyPromotionExpiring(promotion, shop, daysLeft) {
    return await this.notifyUser(
      shop.ownerId,
      'promotion_expiring',
      'Promotion bientôt expirée',
      `Votre promotion "${promotion.code}" expire dans ${daysLeft} jour(s)`,
      {
        promotionId: promotion._id,
        code: promotion.code,
        daysLeft,
        link: `/shop/promotions/${promotion._id}`
      }
    );
  }

  /**
   * Get unread notifications count for user
   * @param {String} userId - User ID
   * @returns {Number} Unread count
   */
  async getUnreadCount(userId) {
    return await Notification.getUnreadCount(userId);
  }

  /**
   * Mark notification as read
   * @param {String} notificationId - Notification ID
   * @param {String} userId - User ID
   */
  async markAsRead(notificationId, userId) {
    const notification = await Notification.findOne({
      _id: notificationId,
      userId
    });

    if (notification) {
      notification.markAsRead();
      await notification.save();
    }

    return notification;
  }

  /**
   * Mark all notifications as read for user
   * @param {String} userId - User ID
   */
  async markAllAsRead(userId) {
    return await Notification.markAllAsRead(userId);
  }

  /**
   * Delete notification
   * @param {String} notificationId - Notification ID
   * @param {String} userId - User ID
   */
  async deleteNotification(notificationId, userId) {
    return await Notification.findOneAndDelete({
      _id: notificationId,
      userId
    });
  }

  /**
   * Clean up old notifications
   * @param {Number} daysOld - Delete notifications older than this
   */
  async cleanup(daysOld = 30) {
    return await Notification.cleanupOld(daysOld);
  }
}

module.exports = new NotificationService();
