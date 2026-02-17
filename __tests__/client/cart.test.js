const request = require('supertest');
const app = require('../../src/app');
const { loginTestUser } = require('../helpers');
const Product = require('../../src/models/Product');
const Shop = require('../../src/models/Shop');
const User = require('../../src/models/User');

// Mock socket.io to prevent errors
jest.mock('../../src/config/socket', () => ({
  emitToShop: jest.fn(),
  emitToUser: jest.fn(),
  initializeSocket: jest.fn()
}));

// Mock payment service
jest.mock('../../src/services/payment.service', () => ({
  processPayment: jest.fn().mockResolvedValue({ success: true, transactionId: 'TX123' }),
  refundPayment: jest.fn().mockResolvedValue({ success: true })
}));

describe('Client Cart API', () => {
  let clientToken;
  let shop;
  let product;

  beforeEach(async () => {
    const shopOwner = await User.create({
      email: 'shopowner@test.com',
      password: 'password123',
      firstName: 'Shop',
      lastName: 'Owner',
      role: 'shop'
    });

    shop = await Shop.create({
      name: 'Test Shop',
      ownerId: shopOwner._id,
      status: 'approved'
    });

    product = await Product.create({
      name: 'Test Product',
      shopId: shop._id,
      basePrice: 29.99,
      stock: 10
    });

    const { accessToken } = await loginTestUser(app, {
      email: 'client@test.com',
      password: 'password123',
      firstName: 'Client',
      lastName: 'User'
    });
    clientToken = accessToken;
  });

  // ── GET /api/client/cart ──
  describe('GET /api/client/cart', () => {
    it('should return empty cart for new user', async () => {
      const res = await request(app)
        .get('/api/client/cart')
        .set('Authorization', `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should return 401 without auth', async () => {
      const res = await request(app).get('/api/client/cart');
      expect(res.status).toBe(401);
    });
  });

  // ── POST /api/client/cart ──
  describe('POST /api/client/cart', () => {
    it('should add product to cart', async () => {
      const res = await request(app)
        .post('/api/client/cart')
        .set('Authorization', `Bearer ${clientToken}`)
        .send({ productId: product._id.toString(), quantity: 2 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should return error for non-existent product', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const res = await request(app)
        .post('/api/client/cart')
        .set('Authorization', `Bearer ${clientToken}`)
        .send({ productId: fakeId, quantity: 1 });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  // ── DELETE /api/client/cart ──
  describe('DELETE /api/client/cart', () => {
    it('should clear the cart', async () => {
      // Add to cart first
      await request(app)
        .post('/api/client/cart')
        .set('Authorization', `Bearer ${clientToken}`)
        .send({ productId: product._id.toString(), quantity: 1 });

      const res = await request(app)
        .delete('/api/client/cart')
        .set('Authorization', `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
