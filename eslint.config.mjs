/** @type {import('eslint').Linter.FlatConfig} */
const config = [
  {
    name: 'eslint-root-config',
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        process: true,
        __dirname: true,
        console: true,
      },
    },
    files: ['**/*.js', '!node_modules/**'],
    rules: {
      'no-undef': 'error',
      'no-unused-vars': 'error',
    },
  },
  {
    name: 'eslint-commonjs',
    files: ['jest.config.cjs', 'babel.config.cjs'],
    languageOptions: {
      globals: {
        __dirname: true,
        module: true,
        require: true,
      },
    },
  },
  {
    name: 'eslint-jest-globals',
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
  {
    name: 'eslint-jest-temp-globals',
    files: ['scripts/__tests__/*.test.js'],
    languageOptions: {
      globals: {
        test: true,
        describe: true,
        it: true,
        beforeAll: true,
        afterAll: true,
        beforeEach: true,
        afterEach: true,
      },
    },
  },
];

export default config;
