# Focumori — Android Build Guide (Pre-Monetization)

## 1. Prerequisites
- Node.js `v24+` (required for `node:sqlite` automated tests) and `npm`.
- Expo account (only when running cloud EAS Builds).
- Android package ID: `com.focumori.app` (configured in `app.json`).
- EAS profiles configured in `eas.json`: `development` (APK), `preview` (internal APK), `production` (Android App Bundle `.aab`).

## 2. Local Verification Commands
```bash
npm install
npm run lint
npm run typecheck
npm test
npx expo-doctor
npx expo install --check
npx expo export --platform android
```

## 3. Exact Android Build Commands (Manual Owner Execution)

### Option A — EAS Cloud Build (Recommended)
1. Authenticate and link your own Expo project ID (never fabricated in source):
   ```bash
   npx eas-cli@latest login
   npx eas-cli@latest init
   ```
2. Build an installable **Preview Android APK** for physical device QA:
   ```bash
   npx eas-cli@latest build --platform android --profile preview
   ```
3. Build a **Development Client APK** (if debugging native modules):
   ```bash
   npx eas-cli@latest build --platform android --profile development
   ```
4. Build a signed **Production Android App Bundle (`.aab`)** for Google Play Console:
   ```bash
   npx eas-cli@latest build --platform android --profile production
   ```

### Option B — Local Android Build (Requires Android SDK / JDK)
```bash
npx expo prebuild --platform android
npx expo run:android --variant release
```

> Never commit generated `android/` folders, `.jks` keystores, or signing passwords to source control.
