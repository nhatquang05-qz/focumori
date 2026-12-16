# Focumori

> **Every minute grows a little world.**

Focumori is an offline-first commercial mobile application combining a focus timer, productivity tools, and cozy garden-building gameplay. Users complete focus sessions to grow plants, earn rewards, unlock decorations, and cultivate their personal gardens.

## Technology Stack

- **Framework:** React Native (`0.88.2`) + Expo (`~58.1.3`)
- **Language:** TypeScript (`~6.0.3`, strict mode)
- **Navigation:** Expo Router (`~58.1.0`)
- **Local Persistence:** `expo-sqlite` (`focumori.db`) with versioned migrations & repositories
- **State Management:** `zustand` (7 modular runtime stores) + `@react-native-async-storage/async-storage` (lightweight non-authoritative UI preferences)
- **Package Manager:** npm
- **Linting:** ESLint (`eslint-config-expo`)
- **Primary Target:** Android (portrait orientation), with future iOS support
- **Architecture:** Offline-first, modular feature-based structure (no backend or authentication in MVP)

## Installation

1. Ensure Node.js and npm are installed.
2. Install project dependencies:

   ```bash
   npm install
   ```

## Development Commands

```bash
npm start               # Start the Expo development server
npm run android         # Start and open on Android emulator/device
npm run ios             # Start and open on iOS simulator
npm run web             # Start in web browser
npm run lint            # Run ESLint via Expo CLI
npm run typecheck       # Run TypeScript type checking (tsc --noEmit)
npm test                # Run automated SQLite & Zustand integration tests
npx expo-doctor         # Diagnose Expo SDK and dependency compatibility
```

> Always install Expo-compatible packages using `npx expo install <package>` rather than `npm install <package>`.

## Architecture Overview

```text
focumori/
├── assets/               # Application artwork, icons, fonts, and audio
├── docs/                 # Product, architecture, schema, roadmap, changelog, and status docs
├── src/
│   ├── app/              # Expo Router file-based routes
│   ├── components/       # Reusable UI components & dev-only diagnostics
│   ├── constants/        # App-wide constants and metadata
│   ├── database/         # SQLite client (focumori.db), migrations, seeders, repositories
│   ├── features/         # Domain feature modules
│   │   ├── collection/   # Plant & decoration catalog
│   │   ├── economy/      # Wallet service, atomic ledger mutations, reward guards
│   │   ├── focus/        # Focus session service & recovery persistence
│   │   ├── garden/       # Garden placement, plant growth, and inventory services
│   │   ├── rewards/      # Achievements, streaks & milestones
│   │   ├── settings/     # App preferences & audio/notification toggles
│   │   ├── shop/         # Unlockable plants & decorations
│   │   └── statistics/   # Focus history & productivity insights
│   ├── hooks/            # Shared custom React hooks
│   ├── locales/          # Device locale helper & localization keys
│   ├── services/         # Startup bootstrap, UI preferences, platform adapters
│   ├── stores/           # 7 modular Zustand stores hydrated from SQLite
│   ├── theme/            # Color palette & design tokens
│   ├── types/            # Shared TypeScript domain types
│   └── utils/            # Pure utility functions
└── tests/                # Automated SQLite and store integration tests
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) for detailed boundaries, schema definitions, and persistence rules.

## Current Project Status

- **Current Phase:** Mega Phase 3.0 — Complete Pre-Monetization Application (`v0.1.0`)
- **Status:** Complete offline Android MVP implemented: 6-mode Focus Engine (with Stopwatch, Notifications, Offline Ambient Audio Mixer, Haptics, Keep-Awake), atomic session rewards, 20-species plant catalog, interactive Isometric Garden Engine & Editor, Inventory, Shop, Daily Missions, 7-Day Login, Streaks, 26 Achievements, custom Categories, paginated History, full Statistics, and local Backup/Restore.

For detailed progress, decisions, and release guides, see:
- [docs/MEGA_PHASE_PROGRESS.md](docs/MEGA_PHASE_PROGRESS.md)
- [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md)
- [docs/FINAL_AUDIT.md](docs/FINAL_AUDIT.md)
- [docs/ANDROID_BUILD_GUIDE.md](docs/ANDROID_BUILD_GUIDE.md)
- [docs/GOOGLE_PLAY_RELEASE_CHECKLIST.md](docs/GOOGLE_PLAY_RELEASE_CHECKLIST.md)
- [docs/MONETIZATION_NEXT_PHASE.md](docs/MONETIZATION_NEXT_PHASE.md)
- [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md)
- [docs/MANUAL_ANDROID_QA.md](docs/MANUAL_ANDROID_QA.md)
