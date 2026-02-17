const request = require('supertest');
const crypto = require('crypto');
const app = require('../../src/app');
const User = require('../../src/models/User');
const { loginTestUser, defaultUser } = require('../helpers');

describe('PUT /api/auth/password', () => {
  it('should change password successfully (200)', async () => {
    const { accessToken } = await loginTestUser(app);

    const res = await request(app)
      .put('/api/auth/password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        currentPassword: defaultUser.password,
        newPassword: 'newpassword456'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.refreshToken).toBeDefined();
  });

  it('should return 400 if current password is incorrect', async () => {
    const { accessToken } = await loginTestUser(app);

    const res = await request(app)
      .put('/api/auth/password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        currentPassword: 'wrongpassword',
        newPassword: 'newpassword456'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

describe('POST /api/auth/forgot-password', () => {
  it('should return 200 even if email does not exist (security)', async () => {
    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'nonexistent@example.com' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should return 200 for existing email', async () => {
    await loginTestUser(app);

    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: defaultUser.email });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('POST /api/auth/reset-password', () => {
  it('should reset password with valid token (200)', async () => {
    await loginTestUser(app);

    // Simulate generating a reset token directly
    const token = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    await User.findOneAndUpdate(
      { email: defaultUser.email },
      {
        passwordResetToken: hashedToken,
        passwordResetExpires: Date.now() + 3600000
      }
    );

    const res = await request(app)
      .post('/api/auth/reset-password')
      .send({
        token,
        password: 'resetpassword789'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should return 400 with invalid/expired token', async () => {
    const res = await request(app)
      .post('/api/auth/reset-password')
      .send({
        token: 'invalid-token-value',
        password: 'newpassword123'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
