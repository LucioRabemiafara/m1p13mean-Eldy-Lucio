const request = require('supertest');
const app = require('../../src/app');
const { createTestUser } = require('../helpers');

describe('POST /api/auth/register', () => {
  it('should register a new user successfully (201)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'newuser@example.com',
        password: 'password123',
        firstName: 'Jane',
        lastName: 'Doe'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.refreshToken).toBeDefined();
    expect(res.body.data.user.email).toBe('newuser@example.com');
    expect(res.body.data.user.firstName).toBe('Jane');
    expect(res.body.data.user.lastName).toBe('Doe');
    expect(res.body.data.user.role).toBe('client');
  });

  it('should return 400 if email already exists', async () => {
    await createTestUser({ email: 'duplicate@example.com' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'duplicate@example.com',
        password: 'password123',
        firstName: 'Jane',
        lastName: 'Doe'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should return 400 for invalid email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'not-an-email',
        password: 'password123',
        firstName: 'Jane',
        lastName: 'Doe'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should return 400 if password is too short', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'short@example.com',
        password: '123',
        firstName: 'Jane',
        lastName: 'Doe'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should return 400 if required fields are missing', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'missing@example.com'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
