# Changelog

All notable changes to Focumori are documented in this file.

## [0.1.0] — Phase 0.2: Database & State Management

### Added
- Installed SDK-compatible `expo-sqlite`, `zustand`, and `@react-native-async-storage/async-storage`.
- Implemented asynchronous SQLite client (`focumori.db`), transaction helper, versioned migration runner (`001_initial_schema`), and idempotent default data seeding (`src/database/`).
- Created 14 database tables covering user profile/settings, economy wallet/transactions, productivity sessions/categories/goals, garden catalog/plants/items/inventory, and internal schema migrations.
- Implemented typed repositories and domain services for Economy (`src/features/economy/wallet-service.ts`), Focus (`src/features/focus/focus-service.ts`), and Garden (`src/features/garden/garden-service.ts`).
- Implemented 7 modular Zustand stores (`useAppStore`, `useUserStore`, `useWalletStore`, `useSettingsStore`, `useFocusStore`, `useGardenStore`, `useInventoryStore`).
- Added application startup bootstrapper (`src/services/app-bootstrap.ts`) with loading and recoverable retryable error states in `src/app/_layout.tsx` and `src/app/index.tsx`.
- Added `__DEV__`-only diagnostics panel (`src/components/dev-diagnostics-panel.tsx`) with `+10 Leaf`, `-5 Leaf`, and `Reload Data` controls.
- Added automated SQLite + Zustand integration test suite (`tests/phase02-database-state.test.ts`) using Node's built-in `node:test` and `node:sqlite`.
- Added `docs/DATABASE_SCHEMA.md` and updated `docs/ARCHITECTURE.md`, `docs/PROJECT_STATUS.md`, and `README.md`.

## [0.1.0] — Phase 0.1: Project Foundation

### Added
- Configured `app.json` (`Focumori`, `com.focumori.app`, portrait orientation, automatic UI style).
- Cleaned template demo files and established modular feature-based directory structure.
- Configured ESLint (`eslint-config-expo`) and TypeScript strict mode (`typecheck` script).
- Implemented temporary welcome screen with preliminary color palette and safe area support.
- Created initial documentation (`README.md`, `docs/PRODUCT_SPEC.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`, `docs/PROJECT_STATUS.md`, `AGENTS.md`).
