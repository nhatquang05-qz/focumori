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
├── docs/                     # Product, architecture, roadmap, and status docs
├── src/
│   ├── app/                  # Expo Router routes & layouts (thin screen entrypoints)
│   ├── components/           # Shared, domain-agnostic UI primitives
│   ├── constants/            # App metadata and static configuration
│   ├── database/             # Local database client, schema, and migrations (planned)
│   ├── features/             # Vertical domain slices
│   │   ├── collection/       # Discovered plants, catalog metadata, unlock states
│   │   ├── economy/          # Currency ledger, rewards calculation, balances
│   │   ├── focus/            # Timer state machine, session lifecycle, presets
│   │   ├── garden/           # Garden layout, tile/slot placement, rendering
│   │   ├── rewards/          # Streaks, achievements, daily bonuses
│   │   ├── settings/         # User preferences (theme, audio, haptics, notifications)
│   │   ├── shop/             # Purchasable seeds, plants, and garden decorations
│   │   └── statistics/       # Aggregated focus history, charts, and summaries
│   ├── hooks/                # Reusable cross-feature React hooks
│   ├── locales/              # i18n strings and locale utilities (planned)
│   ├── services/             # Device/native wrappers (notifications, audio, haptics, ads)
│   ├── stores/               # Client state stores bridging UI and persistence (planned)
│   ├── theme/                # Color palette, typography, spacing, and theme helpers
│   ├── types/                # Shared TypeScript interfaces and domain types
│   └── utils/                # Pure, side-effect-free helper functions
└── tests/                    # Unit and integration tests
```

## 3. Feature Boundaries

- **`src/app/`** holds Expo Router routes and navigation layouts only. Routes should stay thin and delegate business logic and complex UI to `src/features/*`.
- **`src/features/<domain>/`** owns its domain models, pure logic, hooks, and feature-specific components. Cross-feature communication should occur through well-defined public exports, shared stores, or database repositories rather than reaching into another feature's internal files.
- **`src/components/`** contains only reusable UI primitives with no business-domain coupling.
- **`src/services/`** encapsulates native/platform side effects (notifications, haptics, sound playback, future AdMob SDK) behind narrow interfaces so features remain testable and offline-safe.
- **`src/database/`** owns local schema definitions, versioned migrations, and repository access so persistence details stay decoupled from UI components.

## 4. Planned Data Persistence

- **Primary Store (Planned — Phase 2/3):** `expo-sqlite` for structured, transactional, offline-first local storage of:
  - Focus sessions, durations, tags, and completion status.
  - Garden plots, placed plants, and decoration coordinates.
  - Inventory, unlocked catalog items, currency ledger, and streak/achievement records.
- **Lightweight Preferences (Planned):** Key-value storage (e.g., `expo-sqlite/kv-store` or SQLite settings table) for theme preference, audio/haptic settings, and onboarding flags.
- **Schema Evolution:** Forward-only numbered migrations executed on app startup with strict TypeScript data mappers.

## 5. Planned State Management

- **Client/UI State:** Lightweight store architecture in `src/stores/` (e.g., Zustand or React Context + reducers, decided when Focus Engine begins) for active timer state, garden editor selection, and hydrated user balances.
- **Persistence Boundary:** Stores coordinate with `src/database/` repositories so state changes are durably committed offline and survive app restarts or backgrounding.
- **Timer Resilience:** Active focus sessions will persist start timestamps and target end timestamps rather than relying solely on in-memory JS intervals, guaranteeing accuracy when Android backgrounds or suspends the app.

## 6. Planned Native Integrations

Introduced only in their respective phases via Expo-compatible modules and config plugins (never by hand-editing generated `android/` or `ios/` folders):

- **Notifications (`expo-notifications`):** Local session-complete alerts and optional gentle focus reminders (Phase 2 / Phase 5).
- **Audio & Haptics (`expo-audio`, `expo-haptics`):** Tactile feedback and subtle completion/ambient cues (Phase 2 / Phase 5).
- **Keep Awake (`expo-keep-awake`):** Optional screen-on mode during focus sessions (Phase 2).
- **Monetization (`react-native-google-mobile-ads`):** Non-intrusive rewarded/interstitial placements configured via Expo config plugin, strictly disabled during active focus sessions (Phase 6).

## 7. Android Release Strategy

- **Package Identity:** `com.focumori.app` (configured in `app.json`).
- **Continuous Native Generation (CNG):** Keep `android/` and `ios/` excluded from version control and generate native projects cleanly via `app.json` and Expo config plugins.
- **Development Builds:** Once native modules beyond Expo Go are introduced (e.g., SQLite customizations or Google Mobile Ads), use Expo Development Builds (`eas build --profile development` or local `npx expo run:android`).
- **Release Pipeline (Phase 8):** Build signed Android App Bundles (`.aab`) via EAS Build, validate through Google Play Internal Testing -> Closed Testing -> Production rollout, and keep permissions strictly minimal.
