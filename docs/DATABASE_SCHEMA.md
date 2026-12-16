# Focumori — Database Schema & Persistence Reference

## 1. Overview

- **Database Engine:** SQLite via `expo-sqlite` (asynchronous APIs, Expo Go compatible)
- **Database Name:** `focumori.db`
- **Source of Truth:** SQLite is the single authoritative local store for all gameplay, economy, focus, and garden data.
- **Constraints Enforced:** `PRAGMA foreign_keys = ON`, `CHECK` constraints for non-negative balances/XP/quantities and valid enums, and `UNIQUE` constraints for idempotency and grid occupancy.
- **Conventions:**
  - Stable string primary keys (`default-user`, `cat-*`, `plant-*`, or prefixed unique local IDs).
  - Timestamps stored consistently as UTC ISO-8601 `TEXT`.
  - Durations stored as integer seconds (`INTEGER`).
  - Currency balances, experience, and quantities stored as non-negative integers (`INTEGER >= 0`).

## 2. Tables & Relationships

### Internal

#### `schema_migrations`
Tracks applied forward-only schema versions.

| Column | Type | Constraints |
| --- | --- | --- |
| `version` | `INTEGER` | `PRIMARY KEY NOT NULL` |
| `name` | `TEXT` | `NOT NULL` |
| `applied_at` | `TEXT` | `NOT NULL` |

### User

#### `user_profile`
Stores gardener identity, progression level/XP, and garden grid dimensions.

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `TEXT` | `PRIMARY KEY NOT NULL` |
| `display_name` | `TEXT` | `NOT NULL` |
| `level` | `INTEGER` | `NOT NULL DEFAULT 1 CHECK (level >= 1)` |
| `experience` | `INTEGER` | `NOT NULL DEFAULT 0 CHECK (experience >= 0)` |
| `garden_width` | `INTEGER` | `NOT NULL DEFAULT 6 CHECK (garden_width >= 1)` |
| `garden_height` | `INTEGER` | `NOT NULL DEFAULT 6 CHECK (garden_height >= 1)` |
| `created_at` | `TEXT` | `NOT NULL` |
| `updated_at` | `TEXT` | `NOT NULL` |

#### `user_settings`
1:1 with `user_profile` (`user_id UNIQUE REFERENCES user_profile(id) ON DELETE CASCADE`).

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `TEXT` | `PRIMARY KEY NOT NULL` |
| `user_id` | `TEXT` | `NOT NULL UNIQUE FK -> user_profile(id)` |
| `daily_focus_goal_seconds` | `INTEGER` | `NOT NULL DEFAULT 3600 CHECK (> 0)` |
| `focus_duration_seconds` | `INTEGER` | `NOT NULL DEFAULT 1500 CHECK (> 0)` |
| `short_break_seconds` | `INTEGER` | `NOT NULL DEFAULT 300 CHECK (> 0)` |
| `long_break_seconds` | `INTEGER` | `NOT NULL DEFAULT 900 CHECK (> 0)` |
| `language` | `TEXT` | `NOT NULL DEFAULT 'en'` |
| `theme` | `TEXT` | `NOT NULL DEFAULT 'system' CHECK (IN ('system', 'light', 'dark'))` |
| `sound_enabled` | `INTEGER` | `NOT NULL DEFAULT 1 CHECK (IN (0, 1))` |
| `haptics_enabled` | `INTEGER` | `NOT NULL DEFAULT 1 CHECK (IN (0, 1))` |
| `created_at` | `TEXT` | `NOT NULL` |
| `updated_at` | `TEXT` | `NOT NULL` |

### Economy

#### `wallet`
1:1 with `user_profile` (`user_id UNIQUE REFERENCES user_profile(id) ON DELETE CASCADE`).

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `TEXT` | `PRIMARY KEY NOT NULL` |
| `user_id` | `TEXT` | `NOT NULL UNIQUE FK -> user_profile(id)` |
| `leaf_balance` | `INTEGER` | `NOT NULL DEFAULT 0 CHECK (leaf_balance >= 0)` |
| `dew_balance` | `INTEGER` | `NOT NULL DEFAULT 0 CHECK (dew_balance >= 0)` |
| `updated_at` | `TEXT` | `NOT NULL` |

#### `wallet_transactions`
Immutable ledger of every wallet credit/debit. Indexed on `(wallet_id, created_at DESC)`.

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `TEXT` | `PRIMARY KEY NOT NULL` |
| `wallet_id` | `TEXT` | `NOT NULL FK -> wallet(id) ON DELETE CASCADE` |
| `currency` | `TEXT` | `NOT NULL CHECK (IN ('leaf', 'dew'))` |
| `direction` | `TEXT` | `NOT NULL CHECK (IN ('credit', 'debit'))` |
| `amount` | `INTEGER` | `NOT NULL CHECK (amount > 0)` |
| `balance_after` | `INTEGER` | `NOT NULL CHECK (balance_after >= 0)` |
| `reason` | `TEXT` | `NOT NULL` |
| `reference_type` | `TEXT` | Nullable |
| `reference_id` | `TEXT` | Nullable |
| `idempotency_key` | `TEXT` | `UNIQUE` (prevents duplicate reward claims) |
| `metadata_json` | `TEXT` | Nullable |
| `created_at` | `TEXT` | `NOT NULL` |

### Productivity

#### `focus_categories`
Focus session categories with localization keys (`label_key`). Indexed on `(is_archived, sort_order ASC)`.

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `TEXT` | `PRIMARY KEY NOT NULL` |
| `slug` | `TEXT` | `NOT NULL UNIQUE` |
| `label_key` | `TEXT` | `NOT NULL` |
| `color_hex` | `TEXT` | Nullable |
| `icon_name` | `TEXT` | Nullable |
| `sort_order` | `INTEGER` | `NOT NULL DEFAULT 0` |
| `is_default` | `INTEGER` | `NOT NULL DEFAULT 0 CHECK (IN (0, 1))` |
| `is_archived` | `INTEGER` | `NOT NULL DEFAULT 0 CHECK (IN (0, 1))` |
| `created_at` / `updated_at` | `TEXT` | `NOT NULL` |

#### `focus_sessions`
Historical and in-progress focus session records. Indexed on `(user_id, started_at DESC)`, `(status)`, and `(category_id)`.

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `TEXT` | `PRIMARY KEY NOT NULL` |
| `user_id` | `TEXT` | `NOT NULL FK -> user_profile(id) ON DELETE CASCADE` |
| `category_id` | `TEXT` | `FK -> focus_categories(id) ON DELETE SET NULL` |
| `title` | `TEXT` | Nullable |
| `planned_duration_seconds` | `INTEGER` | `NOT NULL CHECK (> 0)` |
| `actual_duration_seconds` | `INTEGER` | `NOT NULL DEFAULT 0 CHECK (>= 0)` |
| `started_at` | `TEXT` | `NOT NULL` |
| `expected_end_at` | `TEXT` | `NOT NULL` |
| `completed_at` | `TEXT` | Nullable |
| `status` | `TEXT` | `NOT NULL CHECK (IN ('idle', 'running', 'paused', 'completed', 'cancelled'))` |
| `reward_status` | `TEXT` | `NOT NULL DEFAULT 'pending' CHECK (IN ('pending', 'granted', 'forfeited', 'not_applicable'))` |
| `plant_catalog_id` | `TEXT` | `FK -> plant_catalog(id) ON DELETE SET NULL` |
| `user_plant_id` | `TEXT` | `FK -> user_plants(id) ON DELETE SET NULL` |
| `created_at` / `updated_at` | `TEXT` | `NOT NULL` |

#### `active_focus_session`
Singleton recovery table (`id CHECK (id = 'current')`) storing timestamps and state so an active or paused session can be recovered cleanly after app termination. Linked via `session_id UNIQUE REFERENCES focus_sessions(id) ON DELETE CASCADE`.

#### `daily_goals`
Per-day focus progress snapshots with `UNIQUE (user_id, goal_date)`. Indexed on `(user_id, goal_date DESC)`.

### Garden

#### `plant_catalog`
Static and unlockable plant definitions (`slug UNIQUE`, `rarity`, `max_growth_stage`, `base_growth_seconds`, `seed_cost_leaf`, `seed_cost_dew`, `is_starter`).

#### `user_plants`
User-owned plant instances (`user_id`, `plant_catalog_id`, `nickname`, `growth_stage`, `total_focused_seconds`, `is_mature`). Indexed on `(user_id, plant_catalog_id)`.

#### `item_catalog`
Catalog of garden items (`item_type`: `'plant' | 'decoration' | 'path' | 'tile'`, `rarity`, `grid_width`, `grid_height`, `cost_leaf`, `cost_dew`).

#### `inventory`
User item/seed counts with `UNIQUE (user_id, item_kind, reference_id)` and `CHECK (quantity >= 0)`. Indexed on `(user_id, item_kind)`.

#### `garden_items`
Placed items on the user's garden grid with `UNIQUE (user_id, grid_x, grid_y)`, non-negative coordinates, and `rotation IN (0, 90, 180, 270)`. Indexed on `(user_id, grid_x, grid_y)`.

## 3. Migration Strategy

- Migrations live in `src/database/migrations/` and are registered in ascending numeric order in `MIGRATIONS`:
  - `001_initial_schema`: 14 foundational tables.
  - `002_mega_phase_schema`: non-destructive `ALTER TABLE` extensions (`focus_mode`, `session_note`, `notification_id`, audio/reminder/keep-awake settings, plant unlock metadata, Clover `max_growth_stage = 4` fix, `user_plants` session provenance, `garden_items` multi-tile footprints) plus 5 new tables (`reward_receipts`, `unlocked_species`, `reward_claims`, `daily_login_state`, `achievements_state`) and composite indexes.
- On startup, `runMigrations(db)` ensures `schema_migrations` exists, compares registered versions against applied versions, and runs each pending migration inside its own SQLite transaction.
- Existing databases are never dropped or recreated during normal startup. All migrations must be forward-only and preserve existing user data.

## 4. Default Seed Data (Idempotent)

Seeded via `INSERT OR IGNORE` inside a single transaction on startup (`src/database/seed.ts`):

- **User Profile (`default-user`):** `Gardener`, Level `1`, Experience `0`, Garden `6 × 6`.
- **Settings (`default-settings`):** Daily focus goal `3600s` (60 min), Focus `1500s` (25 min), Short break `300s` (5 min), Long break `900s` (15 min), Language = device locale with `'en'` fallback, Theme = `'system'`.
- **Wallet (`default-wallet`):** `100` Leaf, `0` Dew.
- **Focus Categories:** `categories.study`, `categories.work`, `categories.reading`, `categories.personal`, `categories.other`.
- **Preliminary Plant Catalog:** `plant-clover` (Clover), `plant-sunflower` (Sunflower), `plant-daisy` (Daisy).

## 5. Persistence & State Management Boundaries

- **SQLite (`src/database/`):** Authoritative source of truth for user profile, settings, wallet, transactions, focus sessions, daily goals, plants, inventory, and garden placement.
- **Zustand (`src/stores/`):** Runtime UI cache and reactive selectors (`useAppStore`, `useUserStore`, `useWalletStore`, `useSettingsStore`, `useFocusStore`, `useGardenStore`, `useInventoryStore`). Mutations commit to SQLite first, then update store state.
- **AsyncStorage (`src/services/preferences-storage.ts`):** Reserved strictly for lightweight, non-authoritative UI preferences. Never duplicates authoritative SQLite gameplay or economy data.
