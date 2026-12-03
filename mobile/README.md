# Crypto White Paper Digital Book

Native Expo app for the Crypto White Paper library. It reads the same catalog, covers and public Supabase
project as the web app at the repository root, and does not bundle the PDFs.

## Run
```bash
cd mobile
npm install
npm run catalog   # refresh catalog, covers and the PDF.js reader from the web app
npx expo start
```
`npm run android`, `npm run ios` and `npm run web` start the matching target. `npm run catalog` is safe to re-run.

## Check
`npm run typecheck && npm run lint && npm test`, then `npm run export:web`. The tests and lint rules hold the
release rules (app id, version code, EAS profiles, no secrets or keystores in git, anon Supabase key only,
Hermes has no Web Crypto, no `react-native-pdf`). Read them before adding a note here.

## Build: decisions that are not in code
- Do not run an EAS build until Jesse's Expo account is logged in.
- No upload keystore is in this repo. The existing APK keystore is held separately and goes to EAS when the
  current app is replaced in place. Never generate a new keystore for this package id.
- The PDF reader is a WebView running the same PDF.js build as the website, so it works in Expo Go, a dev
  build and the web export. Opening a PDF on a device saves it for offline use.
- Before the first `development` build, run `npx expo install expo-dev-client`.
