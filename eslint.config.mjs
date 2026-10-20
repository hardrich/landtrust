import * as eslint from 'eslint';

/** @type {import('eslint').Linter.FlatConfig} */
const config = [
  {
    files: ['scripts/**/*.js', 'jest.config.cjs', 'babel.config.cjs'],
    languageOptions: {
      sourceType: 'module',
      ecmaVersion: 'latest',
      globals: {
        process: true,
        __dirname: true,
        module: true,
        require: true,
        console: true,
        moduleExports: true,
      },
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': 'error',
    },
  },
  {
    files: ['scripts/__tests__/**/*.test.js'],
    languageOptions: {
      globals: {
        ...['describe', 'expect', 'it', 'test', 'beforeAll', 'afterAll', 'beforeEach', 'afterEach'].reduce((acc, k) => {
          acc[k] = true;
          return acc;
        }, {}),
        itAsync: true,
        describeIt: true,
        expectAsymmetric: true,
      },
    },
  },
];

export default config;
