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
        describe: true,
        expect: true,
        it: true,
        test: true,
        beforeAll: true,
        afterAll: true,
        beforeEach: true,
        afterEach: true,
      },
    },
  },
];

export default config;
