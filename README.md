# Focumori

> **Every minute grows a little world.**

Focumori is an offline-first commercial mobile application combining a focus timer, productivity tools, and cozy garden-building gameplay. Users complete focus sessions to grow plants, earn rewards, unlock decorations, and cultivate their personal gardens.

## Technology Stack

- **Framework:** React Native (`0.88.2`) + Expo (`~58.1.3`)
- **Language:** TypeScript (`~6.0.3`, strict mode)
- **Navigation:** Expo Router (`~58.1.0`)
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
npx expo-doctor         # Diagnose Expo SDK and dependency compatibility
```

> Always install Expo-compatible packages using `npx expo install <package>` rather than `npm install <package>`.

## Architecture Overview

```text
focumori/
├── assets/               # Application artwork, icons, fonts, and audio
├── docs/                 # Product, architecture, roadmap, and status docs
├── src/
│   ├── app/              # Expo Router file-based routes
│   ├── components/       # Reusable UI components
│   ├── constants/        # App-wide constants and metadata
│   ├── database/         # Planned local persistence layer (SQLite)
│   ├── features/         # Domain feature modules
│   │   ├── collection/   # Plant & decoration catalog
│   │   ├── economy/      # Currencies & reward balances
│   │   ├── focus/        # Focus timer & session engine
│   │   ├── garden/       # Cozy garden grid & placement
│   │   ├── rewards/      # Achievements, streaks & milestones
│   │   ├── settings/     # App preferences & audio/notification toggles
│   │   ├── shop/         # Unlockable plants & decorations
│   │   └── statistics/   # Focus history & productivity insights
│   ├── hooks/            # Shared custom React hooks
│   ├── locales/          # Localization resources
│   ├── services/         # Platform & native service adapters
│   ├── stores/           # Client state management
│   ├── theme/            # Color palette & design tokens
│   ├── types/            # Shared TypeScript domain types
│   └── utils/            # Pure utility functions
└── tests/                # Automated test suites
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed boundaries and technical plans.

## Current Project Status

- **Current Phase:** Phase 0.1 — Project Foundation (`v0.1.0`)
- **Status:** Foundation configured, template cleaned, modular directory structure established, temporary welcome screen active, and core documentation created.

For detailed progress, decisions, and upcoming milestones, see:
- [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md)
- [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md)
- [docs/ROADMAP.md](docs/ROADMAP.md)
