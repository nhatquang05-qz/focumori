# Focumori — Project Status

## Current Phase

- **Phase:** `Phase 3.5C — Original Artwork Integration & Visual Polish`
- **Version:** `0.1.0`
- **Status:** Selective Asset Integration Complete (52 approved V2 assets integrated, original branding SHA-256 locked, all automated checks and Android Hermes bundle export passing; physical Android device review and commercial HD plant/animation/icon sign-off pending)

## Completed Milestones

- **Phase 0.1 – 2.1:** Foundation, SQLite/Zustand architecture, branding/design system, 5-tab navigation, and timestamp-driven Focus Timer Engine.
- **Mega Phase 3.0 (Milestones A – Q):** Complete offline pre-monetization gameplay loop, 20 plant species, 14 garden items, atomic rewards, progression, missions/login/streaks/26 achievements, statistics, backup/restore, and Android release prep.
- **Phase 3.5 (Visual & Rendering Overhaul):**
  - Created `docs/VISUAL_UX_AUDIT.md` and `docs/ASSET_REPLACEMENT_SPEC.md`.
  - Built root-level `PopupProvider` + `usePopupStore` + `mapErrorToFriendlyMessage` replacing all inline layout-shifting `<Toast>` notices across 8 screens.
  - Built 8 differentiated selection/filter primitives (`SegmentedControl`, `CategoryTabs`, `FilterButton`, `FilterSheet`, `SelectionRow`, `RadioOption`, `SortSelector`, `StatusBadge`).
  - Redesigned Startup (`152–196dp` logo, no consumer version chip), compact `AppHeader`, and calm sheet-based Focus screen.
  - Rebuilt Isometric Garden Engine using `react-native-svg` continuous procedural terrain (outer soil walls only, edit-only grid lines), exact `screenPointToGrid` camera-inverted tap picking, `6×6`–`16×16` dynamic camera fit, `getGardenItemRenderMeta` sprite anchoring, and two-step Preview → Confirm/Cancel editor UX.
  - Redesigned Collection (CategoryTabs, SegmentedControl, search, FilterSheet with Rarity & Sort, full-opacity `PlantCard`), Shop, Statistics, History, Rewards, Achievements, Plant Details, and Settings.
  - Added `tests/phase35-visual-garden-ux.test.ts` (34/34 total tests passing).

## Pending External / Pre-Publish Blockers

- Physical Android device visual review & QA (`docs/MANUAL_ANDROID_QA.md`).
- Replacement of rejected prototype artwork pack with approved commercial assets (`docs/ASSET_REPLACEMENT_SPEC.md`).
- EAS project initialization, signing keystore setup, real screenshots, Feature Graphic, and hosted Privacy Policy URL.
- Future Phase 6: Ethical Google AdMob monetization (`docs/MONETIZATION_NEXT_PHASE.md`).
