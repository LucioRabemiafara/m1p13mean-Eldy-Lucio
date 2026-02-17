const request = require('supertest');
const app = require('../../src/app');
const { loginTestUser } = require('../helpers');
const Product = require('../../src/models/Product');
const Shop = require('../../src/models/Shop');
const User = require('../../src/models/User');
const mongoose = require('mongoose');

describe('Client Favorites API', () => {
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
      name: 'Favorite Product',
      shopId: shop._id,
      basePrice: 15.99,
      stock: 5
    });

    const { accessToken } = await loginTestUser(app, {
      email: 'client@test.com',
      password: 'password123',
      firstName: 'Client',
      lastName: 'User'
    });
    clientToken = accessToken;
  });

  // ── GET /api/client/favorites ──
  describe('GET /api/client/favorites', () => {
    it('should return empty favorites for new user', async () => {
      const res = await request(app)
        .get('/api/client/favorites')
        .set('Authorization', `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // ── POST /api/client/favorites/:productId ──
  describe('POST /api/client/favorites/:productId', () => {
    it('should add product to favorites', async () => {
      const res = await request(app)
        .post(`/api/client/favorites/${product._id}`)
        .set('Authorization', `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should return 400 for invalid product ID', async () => {
      const res = await request(app)
        .post('/api/client/favorites/invalid-id')
        .set('Authorization', `Bearer ${clientToken}`);

      expect(res.status).toBe(400);
    });

    it('should return 401 without auth', async () => {
      const res = await request(app)
        .post(`/api/client/favorites/${product._id}`);

      expect(res.status).toBe(401);
    });
  });

  // ── DELETE /api/client/favorites/:productId ──
  describe('DELETE /api/client/favorites/:productId', () => {
    it('should remove product from favorites', async () => {
      // Add first
      await request(app)
        .post(`/api/client/favorites/${product._id}`)
        .set('Authorization', `Bearer ${clientToken}`);

      // Remove
      const res = await request(app)
        .delete(`/api/client/favorites/${product._id}`)
        .set('Authorization', `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
