module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/scripts/__tests__/**/*.test.js'],
  transform: {
    '^.+\\.js$': 'babel-jest',
  },
};
