const expoConfig = require('eslint-config-expo/flat');
const { defineConfig } = require('eslint/config');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/**', 'dist-web/**', 'node_modules/**', 'web-build/**', 'assets/**', 'src/data/covers.ts', 'src/data/reader-assets.ts'],
  },
]);
