module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.js'],
  setupFilesAfterEnv: ['./__tests__/setup.js'],
  testTimeout: 30000,
  verbose: true,
  moduleNameMapper : {
    "^uuid$": "uuid"
  }
};
