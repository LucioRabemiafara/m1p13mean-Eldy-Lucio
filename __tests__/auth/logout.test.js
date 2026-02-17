const request = require('supertest');
const app = require('../../src/app');
const { loginTestUser } = require('../helpers');

describe('POST /api/auth/logout', () => {
  it('should logout successfully (200)', async () => {
    const { accessToken } = await loginTestUser(app);

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should return 401 without authentication token', async () => {
    const res = await request(app)
      .post('/api/auth/logout');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
