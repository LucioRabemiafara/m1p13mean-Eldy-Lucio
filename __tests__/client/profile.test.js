const request = require('supertest');
const app = require('../../src/app');
const { loginTestUser } = require('../helpers');

describe('Client Profile API', () => {
  let clientToken;
  let clientUser;

  beforeEach(async () => {
    const { accessToken, user } = await loginTestUser(app, {
      email: 'client@test.com',
      password: 'password123',
      firstName: 'Client',
      lastName: 'User'
    });
    clientToken = accessToken;
    clientUser = user;
  });

  // ── GET /api/client/profile ──
  describe('GET /api/client/profile', () => {
    it('should return client profile', async () => {
      const res = await request(app)
        .get('/api/client/profile')
        .set('Authorization', `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('client@test.com');
      expect(res.body.data.user.firstName).toBe('Client');
    });

    it('should return 401 without token', async () => {
      const res = await request(app).get('/api/client/profile');
      expect(res.status).toBe(401);
    });
  });

  // ── PUT /api/client/profile ──
  describe('PUT /api/client/profile', () => {
    it('should update profile fields', async () => {
      const res = await request(app)
        .put('/api/client/profile')
        .set('Authorization', `Bearer ${clientToken}`)
        .send({ firstName: 'Updated', phone: '0612345678' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.firstName).toBe('Updated');
      expect(res.body.data.user.phone).toBe('0612345678');
    });

    it('should not update restricted fields like role', async () => {
      const res = await request(app)
        .put('/api/client/profile')
        .set('Authorization', `Bearer ${clientToken}`)
        .send({ role: 'admin', firstName: 'Test' });

      expect(res.status).toBe(200);
      expect(res.body.data.user.role).toBe('client');
    });
  });

  // ── Addresses ──
  describe('Addresses', () => {
    it('should add an address', async () => {
      const res = await request(app)
        .post('/api/client/addresses')
        .set('Authorization', `Bearer ${clientToken}`)
        .send({
          label: 'Home',
          street: '123 Test Street',
          city: 'Paris',
          zipCode: '75001'
        });

      expect(res.status).toBe(201);
      expect(res.body.data.addresses).toHaveLength(1);
      expect(res.body.data.addresses[0].label).toBe('Home');
      expect(res.body.data.addresses[0].isDefault).toBe(true); // First address is default
    });

    it('should get all addresses', async () => {
      // Add address first
      await request(app)
        .post('/api/client/addresses')
        .set('Authorization', `Bearer ${clientToken}`)
        .send({ label: 'Home', street: '123 Street', city: 'Paris', zipCode: '75001' });

      const res = await request(app)
        .get('/api/client/addresses')
        .set('Authorization', `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.addresses).toHaveLength(1);
    });

    it('should update an address', async () => {
      const addRes = await request(app)
        .post('/api/client/addresses')
        .set('Authorization', `Bearer ${clientToken}`)
        .send({ label: 'Home', street: '123 Street', city: 'Paris', zipCode: '75001' });

      const addressId = addRes.body.data.addresses[0]._id;

      const res = await request(app)
        .put(`/api/client/addresses/${addressId}`)
        .set('Authorization', `Bearer ${clientToken}`)
        .send({ label: 'Work', city: 'Lyon' });

      expect(res.status).toBe(200);
      const updated = res.body.data.addresses.find(a => a._id === addressId);
      expect(updated.label).toBe('Work');
      expect(updated.city).toBe('Lyon');
    });

    it('should delete an address', async () => {
      const addRes = await request(app)
        .post('/api/client/addresses')
        .set('Authorization', `Bearer ${clientToken}`)
        .send({ label: 'Home', street: '123 Street', city: 'Paris', zipCode: '75001' });

      const addressId = addRes.body.data.addresses[0]._id;

      const res = await request(app)
        .delete(`/api/client/addresses/${addressId}`)
        .set('Authorization', `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.addresses).toHaveLength(0);
    });

    it('should return 404 when updating non-existent address', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const res = await request(app)
        .put(`/api/client/addresses/${fakeId}`)
        .set('Authorization', `Bearer ${clientToken}`)
        .send({ label: 'Work' });

      expect(res.status).toBe(404);
    });

    it('should set second address as non-default and handle default switching', async () => {
      // Add first address (auto-default)
      await request(app)
        .post('/api/client/addresses')
        .set('Authorization', `Bearer ${clientToken}`)
        .send({ label: 'Home', street: '123 Street', city: 'Paris', zipCode: '75001' });

      // Add second address as default
      const res = await request(app)
        .post('/api/client/addresses')
        .set('Authorization', `Bearer ${clientToken}`)
        .send({ label: 'Work', street: '456 Avenue', city: 'Lyon', zipCode: '69001', isDefault: true });

      expect(res.status).toBe(201);
      expect(res.body.data.addresses).toHaveLength(2);
      const workAddr = res.body.data.addresses.find(a => a.label === 'Work');
      const homeAddr = res.body.data.addresses.find(a => a.label === 'Home');
      expect(workAddr.isDefault).toBe(true);
      expect(homeAddr.isDefault).toBe(false);
    });
  });
});
