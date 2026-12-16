# Changelog

All notable changes to Focumori are documented in this file.

## [0.1.0] — Phase 3.6: Full Asset-Driven Cozy Game UI Transformation

### Added
- Reusable illustrated cozy game UI component library under `src/components/game-ui/`: `GameScreen`, `IllustratedBackground`, `NineSlicePanel`, `PaperPanel`, `WoodenPanel`, `BotanicalFrame`, `GameButton`, `GameIconButton`, `BotanicalTimer`, `GameCurrencyHUD`, `GameProgressBar`, `GamePriceTag`, `IllustratedBadge`, `GameInventorySlot`, `GameTabBar`, `GameTab`, `GameDialog`, `RewardDialog`, `GameFilterSheet`, `GameCheckbox`, `GameRadio`, `GameSwitch`, `GameSlider`, and typed `GAME_UI_SKIN_MANIFEST` + `computeNineSliceRects`.
- Natural botanical categories (`src/constants/botanical-categories.ts`) mapping all 20 catalog species to Flowers, Herbs, Succulents & Cacti, Fruit Plants, Trees, and Ornamental Plants.
- Phase 3.6 automated tests (`tests/phase36-game-ui.test.ts`) and docs (`docs/GAME_UI_ARCHITECTURE.md`, `docs/GAME_UI_ASSET_REQUIREMENTS.md`, `docs/BOTANICAL_CATEGORIES.md`).

### Changed
- Removed 100% of visible RPG rarity tiers (`RarityBadge`, rarity filters, rarity sorting, rarity labels) from Collection, Plant Details, Shop, Focus plant picker, and Session Summary while keeping legacy SQLite `rarity` columns intact for backward compatibility.
- Updated EN/VI copy to warm, gentle gardening language (`Lá xanh`, `Giọt sương`, `Điểm chăm chỉ`, `Sổ thực vật`, `Tiệm làm vườn`, `Túi làm vườn`, `Việc nhỏ hôm nay`, `Quà mỗi ngày`, `Kỷ niệm`, `Những ngày chăm chỉ`, `Hành trình của tôi`).
- Replaced the default React Navigation bottom tab bar with custom illustrated wooden `GameTabBar`, and transformed Startup, Focus, Garden, Collection, Plant Details, Shop, Statistics, Profile, and `PopupProvider` to illustrated game UI components.
- Fixed iOS Expo Go crash by removing dynamic `import('react-native')` from `src/services/notifications-service.ts`.

## [0.1.0] — Phase 3.5C: Original Artwork Integration & Visual Polish

### Changed
- Selectively integrated 52 approved Artwork V2 replacement assets (`Focumori_Artwork_V2_Approved_Style/assets/focumori/`) into `assets/focumori/`: 11 Mori static poses, 4 Mori walk frames, 17 garden decorations/trees, 14 UI icons, and 6 effects. Preserved all 9 `assets/focumori/branding/*` files byte-for-byte (SHA-256 verified). Excluded all 85 `review-candidates` and 5 `rejected-candidates`.
- Updated `MoriAnimator` (`src/features/focus/mori-animator.tsx`) to use crisp approved static V2 poses (`mascot_focus`, `mascot_celebrate`) instead of defective legacy `read`/`celebrate` animation frames, and wired the newly supplied 4-frame V2 `walk` sequence.
- Calibrated `src/features/garden/garden-render-metadata.ts` against Artwork V2 normalized `384×384` canvases (`anchor [0.5, 0.88]`) for proportional building/prop/plant scaling.
- Upgraded `IsometricGardenCanvas` to render paths and water (`item-stone-path`, `item-wood-path`, `item-water-tile`) as flat 64:32 isometric SVG terrain overlays instead of raised block sprites, added subtle meadow texture tufts, and upgraded `GardenScreenView` with an icon-labeled toolbar (`Edit`, `Inventory`, `Shop`) and taller viewport.
- Fixed splash screen logo sizing (`160–210dp` explicit `width`/`height` + `resizeMode: "contain"`) and enforced a 3-second minimum startup splash display.

## [0.1.0] — Phase 3.5: Complete Visual Overhaul, Garden Redesign & UX Refinement

### Added
- `react-native-svg` (`15.16.0`, SDK 58 / Expo Go compatible) for continuous procedural isometric terrain rendering.
- Global overlay popup system (`src/components/popup/popup-provider.tsx`, `popup-store.ts`, `error-mapper.ts`) with queued/deduplicated floating banners, centered confirmation dialogs, celebration modals, and localized friendly error masking.
- 8 differentiated selection & filter components (`SegmentedControl`, `CategoryTabs`, `FilterButton`, `FilterSheet`, `SelectionRow`, `RadioOption`, `SortSelector`, `StatusBadge`).
- Typed garden sprite metadata (`src/features/garden/garden-render-metadata.ts`) and pure collection filter/sort utilities (`src/features/collection/collection-filter-utils.ts`).
- `docs/VISUAL_UX_AUDIT.md`, `docs/ASSET_REPLACEMENT_SPEC.md`, and `tests/phase35-visual-garden-ux.test.ts`.

### Changed
- Startup screen (`src/app/index.tsx`): constrained logo to `152–196dp`, removed consumer version chip, refined minimal loader.
- `AppHeader` & `Card`: replaced oversized tab header banner with compact `24dp` leaf mark + title; softened card borders and shadows.
- Focus screen (`src/features/focus/focus-screen-view.tsx`): calm minimal hierarchy with primary CTA above the fold and sheet-based configuration rows.
- Isometric Garden (`isometric-garden-canvas.tsx`, `isometric-math.ts`, `garden-screen-view.tsx`): replaced broken mixed-perspective grass checkerboard with continuous procedural SVG terrain (outer perimeter soil walls only, edit-only grid lines), exact `screenPointToGrid` camera-inverted tap hit-testing, dynamic `6×6`–`16×16` camera fit, `useEffect` camera sync, and two-step Preview → Confirm/Cancel placement/move UX.
- Redesigned Collection, Shop, Statistics, History, Rewards, Achievements, Plant Details, and Settings to use differentiated controls and floating overlay popups instead of inline `<Toast>` banners.

## [0.1.0] — Mega Phase 3.0: Complete Pre-Monetization Application

### Added
- Migration `002_mega_phase_schema`: added `reward_receipts`, `unlocked_species`, `reward_claims`, `daily_login_state`, `achievements_state`, and extended columns on `focus_sessions`, `active_focus_session`, `user_settings`, `plant_catalog`, `user_plants`, `item_catalog`, and `garden_items` (including Clover `max_growth_stage = 4` fix).
- 7 Expo SDK 58 packages: `expo-notifications`, `expo-audio`, `expo-haptics`, `expo-keep-awake`, `expo-file-system`, `expo-sharing`, `expo-document-picker`.
- 12 locally generated procedural offline WAV audio files (`assets/audio/*.wav`) for cues and 8 ambient soundscapes.
- Complete Focus Engine: 6 modes (Quick, Pomodoro, Deep, Long, Custom, Stopwatch), task/note fields, fullscreen distraction-free mode, ambient mixer, local notifications, haptics, and keep-awake.
- Atomic session rewards (`src/features/economy/reward-service.ts`), pending reward recovery, level progression (`100 + (level-1)*50`), and Wallet & Ledger UI.
- Complete 20-species plant catalog and 14 garden/shop items (`src/constants/balancing.ts`, `src/features/collection/plant-assets.ts`).
- Interactive Isometric Garden Engine & Editor (`src/features/garden/isometric-garden-canvas.tsx`, `isometric-math.ts`, `garden-engine-service.ts`) with pan/pinch/reset camera, multi-tile footprints, move/rotate/store, searchable Inventory sheet, and atomic garden expansion (`6×6` to `16×16`).
- Functional offline Shop (`src/app/shop.tsx`), Daily Missions / 7-Day Login / Streaks (`src/app/rewards.tsx`), 26 Achievements (`src/app/achievements.tsx`), paginated Focus History (`src/app/history.tsx`), custom Focus Categories CRUD, and 28-day Statistics heatmap.
- Local JSON Backup Export, validated atomic Restore, and explicit confirmed Reset (`src/services/backup-service.ts`).
- `eas.json`, comprehensive `tests/mega-phase-30.test.ts`, and full Milestone Q documentation suite.

## [0.1.0] — Phase 2.1: Focus Timer Engine

### Added
- Timestamp-driven focus timer calculator (`src/features/focus/focus-timer-calculator.ts`), typed lifecycle errors (`src/features/focus/focus-timer-types.ts`), and serialized session controller (`src/features/focus/focus-session-controller.ts`).
- Local UI countdown & `AppState` reconciliation hook (`src/features/focus/use-focus-timer.ts`), frame-based `MoriAnimator` (background-safe and reduced-motion-aware), `FocusSessionSummary` modal, and cross-tab `ActiveSessionBanner`.
- SQLite date-range (`getFocusSessionsSince`) and aggregate (`getCompletedFocusSummary`) queries in `src/database/repositories/focus-repository.ts`.
- Comprehensive Phase 2.1 automated test suite (`tests/phase21-focus-timer-engine.test.ts`) with deterministic controllable clocks.
- `docs/FOCUS_TIMER_ENGINE.md` technical specification.

### Changed
- Hardened `createFocusSession` and `updateFocusSessionState` to prevent active session replacement, invalid transitions, terminal resurrection, and stale-ID mutations.
- Extended `useFocusStore` with SQLite-first lifecycle actions (`startSession`, `pauseSession`, `resumeSession`, `cancelSession`, `reconcileActiveSession`), transient short/long break timers, and recoverable operation errors.
- Updated `app-bootstrap.ts` to reconcile persisted active/expired focus sessions on startup before hydrating stores.
- Upgraded `TimerRing` with accurate 0–100% radial progress arc and preloaded 4-stage selected plant stack.
- Updated `FocusScreenView` to run live sessions, lock configuration while active, confirm cancellation via `ModalSheet`, show completion summary with break options, and added EN/VI localization keys.

## [0.1.0] — Phase 1.4: Navigation & Main Screens

### Added
- Expo Router root `Stack` + 5-tab primary navigator (`src/app/(tabs)/_layout.tsx`) for Focus, Garden, Collection, Statistics, and Profile with illustrated icons, localized labels, and safe-area insets.
- 3-step EN/VI onboarding flow (`src/app/onboarding.tsx`) with `OnboardingSlide` and AsyncStorage `onboarding_completed` persistence.
- Feature views and components: `FocusScreenView` (`MascotPanel`, `TimerRing`, `DurationSelector`), `GardenScreenView` (`GardenPreview`), `CollectionScreenView` (`PlantCard`, `plant-assets`), `StatisticsScreenView` (`stats-calculator`), `ProfileScreenView`, and functional persisted `SettingsScreenView`.
- Secondary routes: `src/app/shop.tsx`, `src/app/rewards.tsx`, `src/app/achievements.tsx`, `src/app/settings.tsx`, and `src/app/plant/[id].tsx` with recoverable invalid-ID handling.
- Additional shared UI components: `AppHeader`, `CurrencyDisplay`, `SectionHeader`, `RarityBadge`, `StatCard`, `SettingsRow`, and `BottomTabItem`.
- Automated Phase 1.4 test suite (`tests/phase14-navigation-screens.test.ts`).
- Documentation: `docs/NAVIGATION.md` and `docs/UI_SCREEN_SPEC.md`.

### Changed
- Updated `src/app/index.tsx`, `src/app/_layout.tsx`, `src/services/app-bootstrap.ts`, and `src/stores/use-app-store.ts` to route initialized users cleanly to `/onboarding` or `/(tabs)/focus` without flicker or redirect loops.
- Moved DEV-only diagnostics access into the Profile screen's `__DEV__`-gated Development Tools sheet so production screens never expose database diagnostics.
- Expanded EN and VI translation dictionaries with complete key parity across all Phase 1.4 screens.

## [0.1.0] — Phase 1.1–1.3: Branding Integration & Design System

### Added
- Typed semantic theme system (`src/theme/tokens.ts`, `src/theme/use-app-theme.ts`) supporting light/dark modes, spacing, radii, system typography, shadows, focus/status/rarity/currency tokens, and `48dp` touch targets.
- EN/VI localization system (`src/locales/en.ts`, `src/locales/vi.ts`, `src/locales/i18n.ts`) with full key parity and interpolation.
- Reusable accessible UI component library (`src/components/ui/`): `Text`, `Button`, `IconButton`, `Card`, `Screen`, `Chip`, `WalletBadge`, `ProgressBar`, `EmptyState`, `ErrorState`, `ModalSheet`, and `Toast`.
- DEV-only prototype asset review route (`src/app/dev-asset-review.tsx`) with preloaded 4-frame mascot sequence viewer (background-safe via `AppState`), starter plant stages, tiles, logo, and currency icons.
- Automated Phase 1 test suite (`tests/phase1-design-system.test.ts`) verifying all 169 static asset requires in `assets/focumori/index.ts` and EN/VI translation key parity.
- `docs/ART_DIRECTION.md` documenting prototype asset audit findings and the final-art replacement backlog.

### Changed
- Updated `app.json` icon, Android adaptive icon (`foregroundImage`, `backgroundImage`, `monochromeImage`), and `expo-splash-screen` (`splash-icon.png`) to prototype assets under `assets/focumori/branding/`.
- Updated `src/app/index.tsx` to display the responsive Focumori horizontal logo using the new design system, safe areas, localized strings, and retryable error UI.
- Updated `src/components/dev-diagnostics-panel.tsx` to use reusable UI components, EN/VI localization, `WalletBadge`, and a DEV link to `/dev-asset-review`.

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
