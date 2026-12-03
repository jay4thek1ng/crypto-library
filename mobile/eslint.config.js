const expoConfig = require('eslint-config-expo/flat');
const { defineConfig } = require('eslint/config');

// Rules that used to be written down. __tests__/lint-rules.test.ts proves each one fires.
const NATIVE_APP = ['app/**/*.{ts,tsx}', 'src/**/*.{ts,tsx}'];
const NODE_ONLY = ['node:*', 'fs', 'path', 'child_process', 'os'];

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/**', 'dist-web/**', 'node_modules/**', 'web-build/**', 'assets/**', 'src/data/covers.ts', 'src/data/reader-assets.ts'],
  },
  {
    // Hermes (Android) has no Web Crypto and no localStorage: that crashed first launch in 2.0.0 (versionCode 3).
    files: NATIVE_APP,
    ignores: ['**/*.web.{ts,tsx}'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'crypto', message: 'Hermes has no Web Crypto. Use expo-crypto (randomUUID, getRandomBytes).' },
        { name: 'localStorage', message: 'Not available on native. Use AsyncStorage through src/lib/storage.ts.' },
        { name: 'sessionStorage', message: 'Not available on native. Use AsyncStorage through src/lib/storage.ts.' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'globalThis', property: 'crypto', message: 'Hermes has no Web Crypto. Use expo-crypto (randomUUID, getRandomBytes).' },
        { object: 'globalThis', property: 'localStorage', message: 'Not available on native. Use AsyncStorage.' },
        { object: 'window', property: 'crypto', message: 'Hermes has no Web Crypto. Use expo-crypto.' },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: 'react-native-pdf', message: 'Needs a custom native module, so it breaks Expo Go. The reader is a WebView with PDF.js.' }],
          patterns: [{ group: NODE_ONLY, message: 'The app runs on a phone; only scripts and tests use Node built-ins.' }],
        },
      ],
    },
  },
]);
