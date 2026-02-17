const request = require('supertest');
const app = require('../../src/app');
const { loginTestUser } = require('../helpers');

describe('POST /api/auth/refresh', () => {
  it('should refresh tokens successfully (200)', async () => {
    const { refreshToken } = await loginTestUser(app);

    const res = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.refreshToken).toBeDefined();
  });

  it('should return 400 if refreshToken is missing', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should return error if refreshToken is invalid', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: 'invalid-token-value' });

    expect([401, 500]).toContain(res.status);
    expect(res.body.success).toBe(false);
  });
});
