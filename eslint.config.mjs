/** @type {import('eslint').Linter.FlatConfig} */
const config = [
  {
    ignores: [
      '**/node_modules/**',
      '**/coverage/**',
      '**/evidence/**',
      '**/.github/**',
      '**/.specify/**',
      '**/.venv/**',
      '**/.git/**',
    ],
  },
  {
    name: 'eslint-research-config',
    files: ['scripts/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        process: true,
        console: true,
      },
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': 'error',
    },
  },
  {
    name: 'eslint-config-files',
    files: ['eslint.config.mjs', 'jest.config.cjs', 'babel.config.cjs'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': 'error',
    },
  },
  {
    name: 'eslint-commonjs-files',
    files: ['jest.config.cjs', 'babel.config.cjs'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'commonjs',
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
        jest: 'readonly',
      },
    },
  },
];

export default config;
