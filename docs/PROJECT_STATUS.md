# Focumori — Project Status

## Current Phase

- **Phase:** `1.1–1.3 — Branding Integration & Design System`
- **Version:** `0.1.0`
- **Status:** Prototype Ready (automated checks passing; production visual approval pending)

## Completed Tasks

### Phase 0.1 — Project Foundation
- Configured `app.json` (`Focumori`, `com.focumori.app`, `portrait`, `automatic` theme, minimal permissions), ESLint, TypeScript strict mode, modular folder structure, and core documentation.

### Phase 0.2 — Database & State Management
- Installed Expo Go-compatible `expo-sqlite`, `zustand`, and `@react-native-async-storage/async-storage`.
- Implemented `focumori.db` (14 tables), versioned migrations, idempotent default seeding, Economy/Focus/Garden repositories & services, 7 modular Zustand stores, startup bootstrapper, and 8 automated SQLite integration tests.

### Phase 1.1–1.3 — Branding Integration & Design System
- Verified `assets/focumori/` and confirmed all 169 static `require(...)` paths in `assets/focumori/index.ts` exist on disk.
- Visually audited prototype branding assets and configured `app.json` `icon`, `android.adaptiveIcon` (`foregroundImage`, `backgroundImage`, `monochromeImage`), and `expo-splash-screen` (`splash-icon.png`, distinct from `splash-art.png`) while retaining `com.focumori.app`, Expo SDK 58, and existing plugins with zero dependency churn.
- Established typed semantic theme tokens (`src/theme/tokens.ts`, `src/theme/use-app-theme.ts`) covering light/dark surfaces, accessible contrast, spacing, radii, system typography (Vietnamese-safe), shadows, focus colors, rarity/status tokens, and `48dp` touch targets.
- Implemented EN/VI localization (`src/locales/en.ts`, `src/locales/vi.ts`, `src/locales/i18n.ts`) with full key parity and interpolation.
- Built reusable accessible UI component library in `src/components/ui/`: `Text`, `Button`, `IconButton`, `Card`, `Screen`, `Chip`, `WalletBadge`, `ProgressBar`, `EmptyState`, `ErrorState`, `ModalSheet`, and `Toast`.
- Integrated Focumori horizontal logo on `src/app/index.tsx` with responsive dimensions, `contain` resize mode, safe areas, localized loading/retryable error states, and preserved DEV diagnostics.
- Created DEV-only asset review route (`src/app/dev-asset-review.tsx`) showing logo, currency icons, mascot idle/focus poses, preloaded 4-frame sequences (stable layout, no CSS stretching, auto-paused in background via `AppState`), starter plants (4 stages), and garden tiles, marked as provisional art.
- Preserved SQLite schema, seed catalog, reward rules, focus lifecycle, and Zustand boundaries untouched.
- Added automated Phase 1 asset manifest & EN/VI localization parity tests (`tests/phase1-design-system.test.ts`).
- Created `docs/ART_DIRECTION.md` with explicit final-art replacement backlog and updated `docs/PROJECT_STATUS.md`, `docs/CHANGELOG.md`, and `docs/ARCHITECTURE.md`.

## Pending Tasks

- Physical Android device / Expo Go manual review of welcome screen, light/dark modes, EN/VI text wrapping, and DEV asset review route.
- Actual development/release build verification of native Android adaptive icon, monochrome icon, and splash screen safe zones (cannot be verified in Expo Go).
- Final-art replacement backlog execution (tracked in `docs/ART_DIRECTION.md`).
- Phase 1.4: Navigation shell and main screen placeholders.
- Phase 2+: Focus Engine, Garden Engine, Progression & Economy UI, Productivity features, Monetization, QA, and Google Play release.

## Known Issues

- Physical Android device / emulator runtime testing has not yet been performed.
- Prototype art quality issues documented in `docs/ART_DIRECTION.md`:
  - `app-icon.png` contains pre-baked rounded corners instead of full-bleed square art.
  - `android-icon-monochrome.png` is a rough geometric silhouette placeholder.
  - Several prototype PNGs (`logo.png`, `splash-art.png`) are unoptimized in file size.
- Native icon and splash screen appearance must be validated in an actual development or release build, not Expo Go.

## Technical Decisions

- **Prototype Art Boundary:** Kept the 20 illustrated plant sets purely as static asset references without altering SQLite `plant_catalog` seed data (3 starter plants preserved).
- **System Fonts for Phase 1:** Deferred custom font bundling until properly licensed font files with verified Vietnamese diacritic support are available.
- **Zero-Flicker 4-Frame Review:** Preloaded all 4 sequence frames inside a fixed-dimension `StyleSheet.absoluteFillObject` stack toggling `opacity`, paired with `AppState` background pause, avoiding image stretching and background CPU usage.

## Recommended Next Phase

- **Phase 1.4 — Navigation Shell & Main Screen Architecture:** Establish primary bottom tab / stack navigation (Focus, Garden, Collection/Shop, Statistics, Settings) using the Phase 1.1–1.3 design system, EN/VI localization, and hydrated Zustand stores.
