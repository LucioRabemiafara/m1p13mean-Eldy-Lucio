const request = require('supertest');
const app = require('../../src/app');
const { createTestUser, defaultUser } = require('../helpers');

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await createTestUser();
  });

  it('should login successfully (200)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: defaultUser.email,
        password: defaultUser.password
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.refreshToken).toBeDefined();
    expect(res.body.data.user.email).toBe(defaultUser.email);
    expect(res.body.data.user._id).toBeDefined();
  });

  it('should return 401 for non-existent email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'nonexistent@example.com',
        password: 'password123'
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should return 401 for incorrect password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: defaultUser.email,
        password: 'wrongpassword'
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should return 401 for inactive account', async () => {
    await createTestUser({
      email: 'inactive@example.com',
      isActive: false
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'inactive@example.com',
        password: defaultUser.password
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
