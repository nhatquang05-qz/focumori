# Focumori — Development Roadmap

## Phase 0: Foundation

- **Phase 0.1 — Project Foundation (Current):** App configuration (`app.json`), template cleanup, modular directory structure, TypeScript strict mode, ESLint setup, temporary welcome screen with preliminary palette, and core documentation.
- **Phase 0.2 — Core Tooling & Testing Baseline:** Unit test runner setup, path/formatting conventions, error boundary, and foundational shared utilities.

## Phase 1: Branding and Design System

- **Phase 1.1–1.3 — Branding Integration & Design System (Completed — Prototype):** Prototype icon/splash integration, semantic light/dark design tokens, EN/VI localization, reusable accessible UI library, and DEV-only asset review.
- **Phase 1.4 — Navigation & Main Screens (Completed):** Root Stack + 5-tab Expo Router architecture, 3-step onboarding, Focus/Garden/Collection/Statistics/Profile views, functional persisted Settings, and secondary routes.
- **Final-Art Replacement (Pre-Release Backlog):** Final icons, monochrome silhouette, polished mascot/plant/tile sprites, and licensed Vietnamese-ready typography before Google Play launch.

## Phase 2: Focus Engine

- **Phase 2.1 — Focus Timer Engine (Completed):** Timestamp-driven countdown, serialized SQLite lifecycle controller, pause/resume/cancel/complete transitions, startup & foreground reconciliation, visual 4-stage plant growth, frame-based Mori animation, transient short/long breaks, and cross-tab active banner.
- **Phase 2.2 — Notifications, Audio & Haptics:** Local completion notifications, subtle audio/haptic cues wired to persisted settings, and optional keep-awake.
- **Phase 2.3 — Focus Rewards & Plant Progression:** Atomic Leaf/Dew/EXP reward granting with idempotency keys (`reward_status: 'pending' -> 'granted'`) and starter plant ownership awarding.

## Phase 3: Garden Engine

- Cozy garden canvas and plot/tile placement architecture.
- Plant growth stages tied to focus session outcomes.
- Placing, moving, storing, and inspecting plants and decorations in the garden.
- Smooth, battery-friendly mobile rendering and interactions.

## Phase 4: Progression and Economy

- Offline currency ledger and reward calculations per completed session.
- Collection catalog (plants and decorations) with discovery states.
- Local shop for unlocking new seeds, plants, and garden items.
- Streaks, milestones, and achievement rewards.

## Phase 5: Productivity Features

- Focus session tags/categories and lightweight session notes.
- Daily, weekly, and monthly focus statistics and visual summaries.
- Daily focus goals, gentle reminders, and settings customization.
- Localization readiness and accessibility polish.

## Phase 6: Monetization

- Google AdMob SDK integration via Expo config plugin and development builds.
- Opt-in rewarded ads and non-intrusive placements strictly outside active focus sessions.
- Offline-safe ad fallbacks and consent/privacy compliance (UMP/GDPR where applicable).

## Phase 7: Quality Assurance

- Comprehensive automated unit and integration tests for timer, economy, and persistence.
- Physical Android device testing across screen sizes, Android versions, dark mode, and background/doze states.
- Performance profiling (memory, startup time, frame rate, battery usage).
- Edge-case verification (clock changes, app kills mid-session, low storage).

## Phase 8: Google Play Release

- Store listing assets (screenshots, feature graphic, privacy policy, data safety declarations).
- Signed Android App Bundle (`.aab`) generation via EAS Build.
- Google Play Internal Testing, Closed Testing, crash/ANR monitoring, and staged production launch.

## Phase 9: Growth

- Post-launch user feedback iteration and retention improvements.
- New plant packs, garden biomes, and seasonal collections.
- iOS release preparation and App Store launch.
- Evaluation of optional cloud sync and premium cosmetic upgrades.
