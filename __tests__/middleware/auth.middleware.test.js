const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const { createTestUser } = require('../helpers');

describe('authenticate middleware', () => {
  it('should pass with a valid token', async () => {
    const user = await createTestUser();
    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should reject without Authorization header (401)', async () => {
    const res = await request(app)
      .get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should reject with expired token (401, code TOKEN_EXPIRED)', async () => {
    const user = await createTestUser();
    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '0s' }
    );

    // Small delay to ensure token is expired
    await new Promise(resolve => setTimeout(resolve, 50));

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('TOKEN_EXPIRED');
  });

  it('should reject with malformed token (401)', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not.a.valid.jwt.token');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
