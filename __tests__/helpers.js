const User = require('../src/models/User');
const request = require('supertest');

const defaultUser = {
  email: 'test@example.com',
  password: 'password123',
  firstName: 'John',
  lastName: 'Doe'
};

/**
 * Create a test user directly in the database
 * @param {Object} overrides - Fields to override
 * @returns {Object} Created user document
 */
const createTestUser = async (overrides = {}) => {
  const userData = { ...defaultUser, ...overrides };
  const user = await User.create(userData);
  return user;
};

/**
 * Register and login a test user via API, returns tokens
 * @param {Object} app - Express app instance
 * @param {Object} overrides - User data overrides
 * @returns {Object} { user, accessToken, refreshToken }
 */
const loginTestUser = async (app, overrides = {}) => {
  const userData = { ...defaultUser, ...overrides };

  // Register
  await request(app)
    .post('/api/auth/register')
    .send(userData);

  // Login
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: userData.email, password: userData.password });

  return {
    user: res.body.data.user,
    accessToken: res.body.data.accessToken,
    refreshToken: res.body.data.refreshToken
  };
};

module.exports = {
  defaultUser,
  createTestUser,
  loginTestUser
};
