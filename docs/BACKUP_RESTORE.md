# Focumori — Backup, Restore & Data Reset

Implemented in `src/services/backup-service.ts`.

## 1. Versioned Local Backup Export
- Format: JSON (`format: "focumori-backup"`, `version: 1`).
- Includes all 15 user-owned SQLite tables: `user_profile`, `user_settings`, `wallet`, `wallet_transactions`, `focus_categories`, `focus_sessions`, `daily_goals`, `user_plants`, `inventory`, `garden_items`, `unlocked_species`, `reward_receipts`, `reward_claims`, `daily_login_state`, `achievements_state`.
- Excludes transient `active_focus_session`, `schema_migrations`, and internal device identifiers.
- Uses `expo-file-system` (`File`, `Paths.cache`) and `expo-sharing` to hand off the file via the Android system share sheet — zero cloud backend required.

## 2. Validated Atomic Restore
- Uses `expo-document-picker` + `expo-file-system` to read user-selected JSON.
- `validateBackupPayload()` strictly checks format identifier, supported version (`1`), required tables, non-empty profile/wallet/settings, non-negative Leaf/Dew balances, non-negative inventory quantities, valid user references, and unique profile IDs.
- Cancels all scheduled notifications, clears existing user tables, and restores rows in parent-before-child foreign key order inside a **single SQLite transaction** (any error rolls back completely).
- Rehydrates all 7 Zustand stores immediately via `reloadPersistedData()`.

## 3. Explicit Application Reset
- Accessible only from Settings -> **Reset All Data** with an explicit destructive confirmation `ModalSheet`.
- Cancels all scheduled notifications, wipes user tables atomically, and re-seeds clean default data (`Gardener`, `100 Leaf`, `0 Dew`, `6 × 6` garden, starter decorations).
- Never triggered automatically on startup or database errors.
