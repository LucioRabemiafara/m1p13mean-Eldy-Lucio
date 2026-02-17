const request = require('supertest');
const app = require('../../src/app');
const { loginTestUser } = require('../helpers');

describe('GET /api/auth/me', () => {
  it('should return current user profile (200)', async () => {
    const { accessToken } = await loginTestUser(app);

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toBeDefined();
    expect(res.body.data.user.email).toBeDefined();
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('should return 401 without token', async () => {
    const res = await request(app)
      .get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});

describe('PUT /api/auth/me', () => {
  it('should update user profile (200)', async () => {
    const { accessToken } = await loginTestUser(app);

    const res = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        firstName: 'Updated',
        lastName: 'Name',
        phone: '0612345678'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.firstName).toBe('Updated');
    expect(res.body.data.user.lastName).toBe('Name');
  });
});
