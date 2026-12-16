# Focumori — Technical Architecture

## 1. Architectural Principles

- **Offline-First:** All core workflows operate locally with zero backend dependency in MVP.
- **Modular Feature Boundaries:** Domain logic is isolated inside `src/features/*` so features evolve independently without tangling UI, persistence, and business rules.
- **Android-First, Cross-Platform Ready:** Portrait-first layouts, safe area awareness, and Expo managed/CNG conventions ensure smooth Android delivery and clean future iOS support.
- **Minimal Dependencies:** Prefer official Expo modules and React Native primitives; avoid unnecessary third-party abstractions.

## 2. Project Structure

```text
focumori/
├── assets/                   # Static media: icons, images, fonts, audio
├── docs/                     # Product, architecture, schema, roadmap, and status docs
├── src/
│   ├── app/                  # Expo Router routes & layouts (thin screen entrypoints)
│   ├── components/           # Shared, domain-agnostic UI primitives & dev diagnostics
│   ├── constants/            # App metadata and static configuration
│   ├── database/             # SQLite client, migrations, seeders, and repositories
│   │   ├── migrations/       # Forward-only versioned schema migrations
│   │   └── repositories/     # Parameterized SQLite repository modules
│   ├── features/             # Vertical domain slices
│   │   ├── collection/       # Discovered plants, catalog metadata, unlock states
│   │   ├── economy/          # Wallet service, atomic ledger mutations, reward guards
│   │   ├── focus/            # Focus session service & recovery persistence
│   │   ├── garden/           # Garden placement, plant growth, and inventory services
│   │   ├── rewards/          # Streaks, achievements, daily bonuses
│   │   ├── settings/         # User preferences (theme, audio, haptics, notifications)
│   │   ├── shop/             # Purchasable seeds, plants, and garden decorations
│   │   └── statistics/       # Aggregated focus history, charts, and summaries
│   ├── hooks/                # Reusable cross-feature React hooks
│   ├── locales/              # Device locale helper and translation keys
│   ├── services/             # App startup bootstrap, preferences storage, native adapters
│   ├── stores/               # Modular Zustand stores hydrated from SQLite
│   ├── theme/                # Color palette, typography, spacing, and theme helpers
│   ├── types/                # Shared TypeScript interfaces and domain types
│   └── utils/                # Pure, side-effect-free helper functions
└── tests/                    # Automated SQLite and store integration tests
```

## 3. Feature Boundaries

- **`src/app/`** holds thin Expo Router routes and layouts (`_layout.tsx`, `index.tsx`, `onboarding.tsx`, `(tabs)/*`, `shop.tsx`, `rewards.tsx`, `achievements.tsx`, `settings.tsx`, `plant/[id].tsx`, `dev-asset-review.tsx`). See [docs/NAVIGATION.md](NAVIGATION.md) and [docs/UI_SCREEN_SPEC.md](UI_SCREEN_SPEC.md).
- **`src/features/<domain>/`** owns its domain services, rules, hooks, and feature-specific components. Cross-feature communication occurs through public service exports, shared stores, or database repositories.
- **`src/components/`** contains reusable, domain-agnostic UI primitives (`src/components/ui/`: `Text`, `Button`, `IconButton`, `Card`, `Screen`, `Chip`, `WalletBadge`, `ProgressBar`, `EmptyState`, `ErrorState`, `ModalSheet`, `Toast`) and DEV-only diagnostics.
- **`src/theme/`** defines typed semantic light/dark design tokens, spacing, radii, system typography, shadows, focus/rarity/status/currency colors, and `48dp` touch target constants.
- **`src/locales/`** provides EN/VI translation dictionaries, interpolation, and device-locale fallback.
- **`assets/focumori/`** holds static prototype artwork referenced exclusively via static `require(...)` entries in `assets/focumori/index.ts`. See [docs/ART_DIRECTION.md](ART_DIRECTION.md) for the final-art replacement backlog.
- **`src/database/`** owns connection management (`focumori.db`), migrations, idempotent seed data, and parameterized SQLite repositories.
- **`src/stores/`** holds modular Zustand runtime caches hydrated from SQLite.
- **`src/services/`** orchestrates cross-cutting startup (`app-bootstrap.ts`), lightweight UI preferences (`preferences-storage.ts`), and future native integrations.

## 4. Data Persistence (Implemented in Phase 0.2)

- **Authoritative Store:** `expo-sqlite` (`focumori.db`) using asynchronous APIs with `PRAGMA foreign_keys = ON`, explicit `CHECK` and `UNIQUE` constraints, and atomic transactions.
- **Schema & Migrations:** Forward-only versioned migrations tracked in `schema_migrations`, preserving existing data across app updates. See [docs/DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) for the complete table reference.
- **Idempotent Seeding:** Default gardener profile, settings, starter wallet (`100 Leaf`, `0 Dew`), 5 localized focus categories, and 3 preliminary plant definitions are inserted via `INSERT OR IGNORE` so restarts never duplicate rows or overwrite user edits.
- **Non-Authoritative Preferences:** `@react-native-async-storage/async-storage` (`src/services/preferences-storage.ts`) is reserved strictly for lightweight UI preferences and never duplicates authoritative gameplay or economy data.

## 5. State Management (Implemented in Phase 0.2)

- **Modular Zustand Stores:**
  - `useAppStore`: Startup lifecycle (`idle | initializing | ready | error`), DB readiness, schema version, and recoverable error message.
  - `useUserStore`: Hydrated `UserProfile` and profile updates.
  - `useWalletStore`: Hydrated `Wallet`, recent transactions, and atomic credit/debit/reward actions.
  - `useSettingsStore`: Hydrated `UserSettings` and preference updates.
  - `useFocusStore`: Focus categories, 35-day session history, SQLite `completedSummary` aggregates, `activeSession` recovery cache, SQLite-first timer lifecycle actions, and transient break timer state. See [docs/FOCUS_TIMER_ENGINE.md](FOCUS_TIMER_ENGINE.md).
  - `useGardenStore`: Plant catalog, user plants, and placed garden items.
  - `useInventoryStore`: User inventory quantities.
- **Persistence Rule:** Mutations write atomically to SQLite first and update Zustand state upon commit. Components subscribe to granular selectors to avoid unnecessary global rerenders.
- **Startup Sequence (`src/services/app-bootstrap.ts`):**
  1. Initialize SQLite (`focumori.db`)
  2. Apply pending migrations
  3. Seed missing default data
  4. Load user profile
  5. Load user settings
  6. Load wallet and domain state
  7. Hydrate Zustand stores
  8. Mark application as ready

## 6. Planned Native Integrations

Introduced only in their respective phases via Expo-compatible modules and config plugins (never by hand-editing generated `android/` or `ios/` folders):

- **Notifications (`expo-notifications`):** Local session-complete alerts and optional gentle focus reminders (Phase 2 / Phase 5).
- **Audio & Haptics (`expo-audio`, `expo-haptics`):** Tactile feedback and subtle completion/ambient cues (Phase 2 / Phase 5).
- **Keep Awake (`expo-keep-awake`):** Optional screen-on mode during focus sessions (Phase 2).
- **Monetization (`react-native-google-mobile-ads`):** Non-intrusive rewarded/interstitial placements configured via Expo config plugin, strictly disabled during active focus sessions (Phase 6).

## 7. Android Release Strategy

- **Package Identity:** `com.focumori.app` (configured in `app.json`).
- **Continuous Native Generation (CNG):** Keep `android/` and `ios/` excluded from version control and generate native projects cleanly via `app.json` and Expo config plugins.
- **Expo Go Compatibility:** Phase 0.2 uses only Expo Go-compatible packages (`expo-sqlite`, `zustand`, `@react-native-async-storage/async-storage`).
- **Release Pipeline (Phase 8):** Build signed Android App Bundles (`.aab`) via EAS Build, validate through Google Play Internal Testing -> Closed Testing -> Production rollout, and keep permissions strictly minimal.
