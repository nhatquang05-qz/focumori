# Focumori — Project Status

## Current Phase

- **Phase:** `0.2 — Database & State Management`
- **Version:** `0.1.0`
- **Status:** Complete (ready for Phase 1)

## Completed Tasks

### Phase 0.1 — Project Foundation
- Inspected existing Expo SDK (`~58.1.3`), React Native (`0.88.2`), Expo Router (`~58.1.0`), and TypeScript (`~6.0.3`) setup.
- Configured `app.json` (`Focumori`, `com.focumori.app`, `portrait`, `automatic` theme, minimal permissions).
- Configured ESLint (`eslint-config-expo`), TypeScript strict mode, `.gitignore`, modular folder structure, temporary welcome screen, and core documentation.

### Phase 0.2 — Database & State Management
- Installed Expo SDK 58-compatible `expo-sqlite` (`~58.0.19`), `zustand` (`^5.1.0`), and `@react-native-async-storage/async-storage` (`2.2.0`), preserving Expo Go compatibility.
- Implemented asynchronous SQLite client (`focumori.db`), connection management, transaction helper, foreign key enforcement, versioned migration runner (`001_initial_schema`), and idempotent seeding (`src/database/`).
- Created 14 tables (`user_profile`, `user_settings`, `wallet`, `wallet_transactions`, `focus_sessions`, `active_focus_session`, `focus_categories`, `daily_goals`, `plant_catalog`, `user_plants`, `garden_items`, `item_catalog`, `inventory`, `schema_migrations`).
- Implemented typed repositories and domain services for Economy, Focus, and Garden with atomic wallet updates, insufficient balance rejection, duplicate reward idempotency protection, active session recovery persistence, and provisional `6 × 6` garden grid/rotation validation.
- Implemented 7 modular Zustand stores (`useAppStore`, `useUserStore`, `useWalletStore`, `useSettingsStore`, `useFocusStore`, `useGardenStore`, `useInventoryStore`) and non-authoritative AsyncStorage preference helper.
- Implemented the 8-step startup bootstrap (`src/services/app-bootstrap.ts`), clean loading state, recoverable retryable error state, and `__DEV__`-only diagnostics panel (`src/components/dev-diagnostics-panel.tsx`).
- Added automated SQLite + Zustand integration test suite (`tests/phase02-database-state.test.ts`) covering all Phase 0.2 validation scenarios.
- Created `docs/DATABASE_SCHEMA.md` and `docs/CHANGELOG.md`; updated `docs/ARCHITECTURE.md`, `docs/PROJECT_STATUS.md`, and `README.md`.

## Pending Tasks

- Physical Android device / Expo Go runtime verification.
- Phase 1: Branding and Design System (final visual identity, icons/splash, complete design tokens, core UI component library, navigation shell).
- Phase 2+: Focus Engine (timer countdown & notifications), Garden Engine (rendering & placement UI), Progression & Economy UI, Productivity features, Monetization, QA, and Google Play release.

## Known Issues

- Physical Android device / emulator runtime testing has not yet been performed; automated validation covers real SQLite integration tests (`npm test`), ESLint (`npm run lint`), TypeScript strict checking (`npx tsc --noEmit`), and Expo health checks (`npx expo-doctor`).
- Default Expo placeholder icon/splash assets remain until Phase 1 (Branding and Design System).

## Technical Decisions

- **SQLite as Authoritative Store:** All persistent gameplay, economy, focus, and garden data live in `focumori.db`. Zustand caches runtime slices for UI rendering, and AsyncStorage is strictly limited to non-authoritative UI preferences.
- **DatabaseClient Interface:** Defined a thin `DatabaseClient` contract structurally matching `expo-sqlite`'s `SQLiteDatabase` async methods so production runs natively on `expo-sqlite` while automated tests run against Node 24's built-in `node:sqlite` engine with zero extra test dependencies.
- **Idempotency Keys for Rewards:** Enforced unique `idempotency_key` in `wallet_transactions` plus in-transaction verification to guarantee duplicate reward claims are rejected atomically.
- **Device Locale Fallback:** Resolved default language via `Intl.DateTimeFormat().resolvedOptions().locale` with `'en'` fallback to avoid adding an unnecessary native localization module in Phase 0.2.

## Recommended Next Phase

- **Phase 1 — Branding and Design System:** Define final Focumori brand identity, typography, light/dark design tokens, reusable UI component library, and main navigation shell on top of the verified Phase 0.2 data layer.
