const { Server } = require('socket.io');
const { verifyAccessToken } = require('./jwt');

let io;

/**
 * Initialize Socket.io server
 * @param {Object} server - HTTP server instance
 */
const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:4200',
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  // Authentication middleware for socket connections
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = verifyAccessToken(token);
      socket.user = decoded;
      next();
    } catch (error) {
      return next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.id} (${socket.user.role})`);

    // Join user to their personal room
    socket.join(`user:${socket.user.id}`);

    // Join role-based rooms
    socket.join(`role:${socket.user.role}`);

    // Shop owners join their shop room
    if (socket.user.shopId) {
      socket.join(`shop:${socket.user.shopId}`);
    }

    // Handle joining specific rooms
    socket.on('join:shop', (shopId) => {
      if (socket.user.role === 'shop' || socket.user.role === 'admin') {
        socket.join(`shop:${shopId}`);
        console.log(`User ${socket.user.id} joined shop room: ${shopId}`);
      }
    });

    // Handle leaving rooms
    socket.on('leave:shop', (shopId) => {
      socket.leave(`shop:${shopId}`);
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.id}`);
    });
  });

  console.log('Socket.io initialized');
  return io;
};

/**
 * Get Socket.io instance
 * @returns {Object} Socket.io server instance
 */
const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

/**
 * Emit event to specific user
 * @param {String} userId - User ID
 * @param {String} event - Event name
 * @param {Object} data - Event data
 */
const emitToUser = (userId, event, data) => {
  if (io) {
    io.to(`user:${userId}`).emit(event, data);
  }
};

/**
 * Emit event to all users with specific role
 * @param {String} role - User role (admin, shop, client)
 * @param {String} event - Event name
 * @param {Object} data - Event data
 */
const emitToRole = (role, event, data) => {
  if (io) {
    io.to(`role:${role}`).emit(event, data);
  }
};

/**
 * Emit event to specific shop
 * @param {String} shopId - Shop ID
 * @param {String} event - Event name
 * @param {Object} data - Event data
 */
const emitToShop = (shopId, event, data) => {
  if (io) {
    io.to(`shop:${shopId}`).emit(event, data);
  }
};

/**
 * Emit event to all connected clients
 * @param {String} event - Event name
 * @param {Object} data - Event data
 */
const broadcast = (event, data) => {
  if (io) {
    io.emit(event, data);
  }
};

module.exports = {
  initializeSocket,
  getIO,
  emitToUser,
  emitToRole,
  emitToShop,
  broadcast
};
