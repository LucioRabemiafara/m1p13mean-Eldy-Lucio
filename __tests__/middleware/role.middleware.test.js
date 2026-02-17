const request = require('supertest');
const express = require('express');
const mongoose = require('mongoose');
const { authorize, adminOnly, shopOwner, clientOnly, shopOrAdmin, approvedShopOnly } = require('../../src/middleware/role.middleware');
const Shop = require('../../src/models/Shop');
const User = require('../../src/models/User');

// Helper to create a minimal Express app with a middleware under test
const createApp = (middleware) => {
  const app = express();
  app.use(express.json());

  // Inject req.user from x-test-user header
  app.use((req, res, next) => {
    const header = req.headers['x-test-user'];
    if (header) {
      req.user = JSON.parse(header);
    }
    next();
  });

  app.get('/test', ...(Array.isArray(middleware) ? middleware : [middleware]), (req, res) => {
    res.json({ success: true, shop: req.shop || null });
  });

  return app;
};

describe('Role Middleware', () => {

  // ── authorize ──
  describe('authorize(...roles)', () => {
    const app = createApp(authorize('admin', 'shop'));

    it('should return 401 if no user on request', async () => {
      const res = await request(app).get('/test');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should return 403 if user role is not allowed', async () => {
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: 'abc', role: 'client' }));
      expect(res.status).toBe(403);
    });

    it('should pass if user role is allowed', async () => {
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: 'abc', role: 'admin' }));
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should pass for second allowed role', async () => {
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: 'abc', role: 'shop' }));
      expect(res.status).toBe(200);
    });
  });

  // ── adminOnly ──
  describe('adminOnly', () => {
    const app = createApp(adminOnly);

    it('should return 403 if no user', async () => {
      const res = await request(app).get('/test');
      expect(res.status).toBe(403);
    });

    it('should return 403 for non-admin', async () => {
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: 'abc', role: 'client' }));
      expect(res.status).toBe(403);
    });

    it('should pass for admin', async () => {
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: 'abc', role: 'admin' }));
      expect(res.status).toBe(200);
    });
  });

  // ── clientOnly ──
  describe('clientOnly', () => {
    const app = createApp(clientOnly);

    it('should return 401 if no user', async () => {
      const res = await request(app).get('/test');
      expect(res.status).toBe(401);
    });

    it('should return 403 for shop role', async () => {
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: 'abc', role: 'shop' }));
      expect(res.status).toBe(403);
    });

    it('should pass for client', async () => {
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: 'abc', role: 'client' }));
      expect(res.status).toBe(200);
    });

    it('should pass for admin (admins allowed)', async () => {
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: 'abc', role: 'admin' }));
      expect(res.status).toBe(200);
    });
  });

  // ── shopOrAdmin ──
  describe('shopOrAdmin', () => {
    const app = createApp(shopOrAdmin);

    it('should return 401 if no user', async () => {
      const res = await request(app).get('/test');
      expect(res.status).toBe(401);
    });

    it('should return 403 for client', async () => {
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: 'abc', role: 'client' }));
      expect(res.status).toBe(403);
    });

    it('should pass for shop', async () => {
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: 'abc', role: 'shop' }));
      expect(res.status).toBe(200);
    });

    it('should pass for admin', async () => {
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: 'abc', role: 'admin' }));
      expect(res.status).toBe(200);
    });
  });

  // ── shopOwner ──
  describe('shopOwner', () => {
    let ownerId;
    let shopId;

    beforeEach(async () => {
      const owner = await User.create({
        email: 'shopowner@test.com',
        password: 'password123',
        firstName: 'Shop',
        lastName: 'Owner',
        role: 'shop'
      });
      ownerId = owner._id;

      const shop = await Shop.create({
        name: 'Test Shop',
        ownerId: owner._id
      });
      shopId = shop._id;
    });

    it('should return 401 if no user', async () => {
      const app = createApp(shopOwner);
      const res = await request(app).get('/test');
      expect(res.status).toBe(401);
    });

    it('should return 403 for client role', async () => {
      const app = createApp(shopOwner);
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: ownerId.toString(), role: 'client', shopId: shopId.toString() }));
      expect(res.status).toBe(403);
    });

    it('should return 400 if no shopId available', async () => {
      const app = createApp(shopOwner);
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: ownerId.toString(), role: 'shop' }));
      expect(res.status).toBe(400);
    });

    it('should return 404 if shop not found', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const app = createApp(shopOwner);
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: ownerId.toString(), role: 'shop', shopId: fakeId.toString() }));
      expect(res.status).toBe(404);
    });

    it('should return 403 if user is not the owner', async () => {
      const otherUser = await User.create({
        email: 'other@test.com',
        password: 'password123',
        firstName: 'Other',
        lastName: 'User',
        role: 'shop'
      });
      const app = createApp(shopOwner);
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: otherUser._id.toString(), role: 'shop', shopId: shopId.toString() }));
      expect(res.status).toBe(403);
    });

    it('should pass for the actual owner', async () => {
      const app = createApp(shopOwner);
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: ownerId.toString(), role: 'shop', shopId: shopId.toString() }));
      expect(res.status).toBe(200);
      expect(res.body.shop).toBeTruthy();
    });

    it('should pass for admin (any shop)', async () => {
      const app = createApp(shopOwner);
      const adminId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: adminId.toString(), role: 'admin', shopId: shopId.toString() }));
      expect(res.status).toBe(200);
    });
  });

  // ── approvedShopOnly ──
  describe('approvedShopOnly', () => {
    let ownerId;

    beforeEach(async () => {
      const owner = await User.create({
        email: 'approved@test.com',
        password: 'password123',
        firstName: 'Approved',
        lastName: 'Owner',
        role: 'shop'
      });
      ownerId = owner._id;
    });

    it('should pass for admin without checking shop', async () => {
      const app = createApp(approvedShopOnly);
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: ownerId.toString(), role: 'admin' }));
      expect(res.status).toBe(200);
    });

    it('should return 400 if no shopId', async () => {
      const app = createApp(approvedShopOnly);
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: ownerId.toString(), role: 'shop' }));
      expect(res.status).toBe(400);
    });

    it('should return 404 if shop not found', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const app = createApp(approvedShopOnly);
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: ownerId.toString(), role: 'shop', shopId: fakeId.toString() }));
      expect(res.status).toBe(404);
    });

    it('should return 403 if shop is pending', async () => {
      const shop = await Shop.create({ name: 'Pending Shop', ownerId, status: 'pending' });
      const app = createApp(approvedShopOnly);
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: ownerId.toString(), role: 'shop', shopId: shop._id.toString() }));
      expect(res.status).toBe(403);
      expect(res.body.shopStatus).toBe('pending');
    });

    it('should pass if shop is approved', async () => {
      const shop = await Shop.create({ name: 'Approved Shop', ownerId, status: 'approved' });
      const app = createApp(approvedShopOnly);
      const res = await request(app)
        .get('/test')
        .set('x-test-user', JSON.stringify({ _id: ownerId.toString(), role: 'shop', shopId: shop._id.toString() }));
      expect(res.status).toBe(200);
    });
  });
});
