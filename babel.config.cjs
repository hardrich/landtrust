module.exports = {
  presets: [
    [
      '@babel/preset-env',
      {
        targets: { node: '24.21.0' },
        modules: 'commonjs',
      },
    ],
  ],
};
