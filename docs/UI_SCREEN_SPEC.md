# Focumori — UI Screen Specification (Updated Phase 3.5)

## 1. Visual System & Interaction Primitives

- Follows the **Cozy Botanical Fantasy** art direction (warm cream `#F8F5E9`, forest green `#355E3B`, sage green `#A8C3A0`, earth brown `#967259`, soft yellow `#F4D58D`, dark green `#243D2B`, night blue `#192C3D`).
- Supports Light, Dark, and System theme modes dynamically via `useAppTheme()`.
- Full EN/VI localization via `useTranslation()` with system fonts for reliable Vietnamese diacritic rendering (Nunito deferred until properly licensed Vietnamese-verified font files are bundled).
- Minimum `48dp × 48dp` touch targets, Android edge-to-edge safe areas, and accessible labels on all interactive controls.
- **Differentiated Selection Controls (`src/components/ui/`):** `CategoryTabs` (primary navigation), `SegmentedControl` (mutually exclusive filters/periods), `FilterButton` + `FilterSheet` + `SortSelector`, `SelectionRow`, `RadioOption`, and non-interactive `StatusBadge`.
- **Global Overlay Popups (`src/components/popup/`):** Root-level `PopupProvider` + `usePopupStore` for non-layout-shifting floating banners (queued & deduplicated), centered confirmation dialogs, celebration modals, and friendly localized error masking (`mapErrorToFriendlyMessage`).

## 2. Screen Responsibilities & Phase 3.5 Refinements

| Screen | Route | Current Implementation (Phase 3.5) |
| --- | --- | --- |
| **Startup Gate** | `/` | Responsive `152–196dp` logo, no consumer version chip, minimal loader, SQLite + Zustand bootstrap, retryable error state |
| **Onboarding** | `/onboarding` | 3-step Mori & Focumori intro, Skip/Next/Get Started, page dots, AsyncStorage persistence |
| **Focus** | `/(tabs)/focus` | Compact brand header (`24dp` leaf icon + title + `CurrencyDisplay`), hero `TimerRing`, `MascotPanel`, primary Start/Pause/Resume CTA above the fold, sheet-based `SelectionRow` config (Mode/Duration, Plant, Category, Task/Note, Ambient), compact daily goal bar, distraction-free fullscreen mode, floating popups & centered cancel dialog |
| **Garden** | `/(tabs)/garden` | Tall continuous procedural SVG isometric terrain (outer soil walls only, edit-only grid lines), dynamic `6×6`–`16×16` camera fit, floating Reset/Expand controls, two-step Preview → Confirm/Cancel editor with ghost sprite & green/red footprint diamond, `CategoryTabs` Inventory sheet |
| **Collection** | `/(tabs)/collection` | `CategoryTabs` (Plants/Decorations), `SegmentedControl` (All/Owned/Unlocked), search + `FilterButton` → `FilterSheet` (Rarity + Sort + Reset), result count, full-opacity redesigned `PlantCard` |
| **Plant Details** | `/plant/[id]` | Clean borderless hero artwork, `StatusBadge`, 4 growth stages, ownership summary, permanent species unlock with celebration modal |
| **Shop** | `/shop` | Scrollable `CategoryTabs` (Plants/Decorations/Terrain/Expansion), search input, larger `60dp` artwork, `StatusBadge` level requirements, centered `popupApi.confirm` & celebration modals |
| **Statistics** | `/(tabs)/statistics` | `SegmentedControl` (Today/7d/30d/All), 6 metric cards, daily goal progress, bar chart, 28-day heatmap, category breakdown, recent history |
| **History** | `/history` | `SegmentedControl` status filter, category filter, `StatusBadge` rows, paginated SQLite loading |
| **Profile** | `/(tabs)/profile` | Mori avatar, level/EXP progress, focus/garden summaries, sanctuary shortcuts |
| **Rewards** | `/rewards` | 7-day check-in grid, daily missions, streak milestones, `StatusBadge` claimed states, floating popups |
| **Achievements** | `/achievements` | 26 offline milestones with progress bars, `StatusBadge` locked/claimed states, floating popups |
| **Settings** | `/settings` | `SegmentedControl` for Language/Theme/Volume, profile & timer durations, audio/haptics/keep-awake/notifications toggles, custom categories CRUD, JSON Backup/Restore, centered confirmation dialog for Reset All Data |
| **Asset Review** | `/dev-asset-review` | DEV-only prototype art & 4-frame sequence inspection |

## 3. Known Prototype Artwork Limitations

- Prototype art pack (`assets/focumori/`) remains active and rejected for commercial release; see `docs/ASSET_REPLACEMENT_SPEC.md` and `docs/ART_DIRECTION.md`.
- `app-icon.png` has pre-baked rounded corners and `android-icon-monochrome.png` is a placeholder geometric silhouette.
- Remaining 17 illustrated plant sets are intentionally kept out of SQLite `plant_catalog` until Phase 4.


## Phase 3.6 Game UI Transformation Update
- Replaced generic white-card surfaces and the default tab bar with illustrated cozy game UI primitives (`src/components/game-ui/`, `GameScreen`, `IllustratedBackground`, `PaperPanel`, `WoodenPanel`, `BotanicalFrame`, `GameButton`, `BotanicalTimer`, `GameTabBar`, `GameDialog`, `RewardDialog`, `GamePriceTag`, `GameInventorySlot`).
- Removed all visible RPG rarity labels/badges/filters/sorts from the UX and replaced them with 6 natural botanical categories (`docs/BOTANICAL_CATEGORIES.md`).
- Updated EN/VI copy to warm, gentle gardening terminology.
- Missing commercial hand-painted PNG UI skin assets are explicitly tracked in `docs/GAME_UI_ASSET_REQUIREMENTS.md`.
