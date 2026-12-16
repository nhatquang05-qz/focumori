# Focumori — UI Screen Specification (Phase 1.4)

## 1. Visual System

- Follows the **Cozy Botanical Fantasy** art direction (warm cream `#F8F5E9`, forest green `#355E3B`, sage green `#A8C3A0`, earth brown `#967259`, soft yellow `#F4D58D`, dark green `#243D2B`, night blue `#192C3D`).
- Supports Light, Dark, and System theme modes dynamically via `useAppTheme()`.
- Full EN/VI localization via `useTranslation()` with system fonts for reliable Vietnamese diacritic rendering.
- Minimum `48dp × 48dp` touch targets, Android edge-to-edge safe areas, and accessible labels on all interactive controls.

## 2. Screen Responsibilities & Functional Status

| Screen | Route | Implemented in Phase 1.4 | Planned for Later Phases |
| --- | --- | --- | --- |
| **Startup Gate** | `/` | Branded loader, SQLite + Zustand bootstrap, retryable error state, deterministic redirect | Final launch icon/splash build verification |
| **Onboarding** | `/onboarding` | 3-step Mori & Focumori intro, Skip/Next/Get Started, page dots, AsyncStorage persistence | Optional post-launch polish |
| **Focus** | `/(tabs)/focus` | Branded header, Leaf/Dew balances, Mori frame-based animator, radial `TimerRing` (0–100% + 4-stage plant visuals), live `MM:SS`/`HH:MM:SS` countdown, pause/resume/cancel confirmation sheet, completion summary + short/long break timers, startup & foreground reconciliation, cross-tab `ActiveSessionBanner` | Local completion notifications, audio/haptics (Phase 2.2), and atomic Leaf/Dew/EXP/plant rewards (Phase 2.3) |
| **Garden** | `/(tabs)/garden` | Header, Leaf/Dew balances, garden size (`6 × 6`), lightweight static isometric `GardenPreview` (clearly labeled Preview), Edit/Inventory/Shop entry points, honest empty garden guidance | Interactive garden engine, tile placement, pan/zoom, collisions (Phase 3) |
| **Collection** | `/(tabs)/collection` | Catalog progress bar, Plants/Decorations toggle, Owned/All filter, virtualized 2-column `FlatList`, 3 authoritative SQLite starter plants + clearly labeled upcoming previews, navigation to Plant Details | Full catalog migration & unlock flow (Phase 4) |
| **Plant Details** | `/plant/[id]` | Plant artwork, localized name/description, rarity badge, 4 growth stages, real ownership count, recoverable not-found state for invalid IDs | Direct planting / seed purchase actions (Phase 3–4) |
| **Statistics** | `/(tabs)/statistics` | Today/Week/Month controls, real total focused time, completed sessions, daily goal %, streak, lightweight bar chart, history list, honest empty state | Richer category breakdowns & exports (Phase 5) |
| **Profile** | `/(tabs)/profile` | Mori avatar, display name, level, EXP, focus/garden summaries, shortcuts to Rewards, Achievements, Settings, and DEV-only tools | Final XP curve & level progression (Phase 4) |
| **Settings** | `/settings` | Persisted EN/VI language, System/Light/Dark theme, display name, default focus/short break/long break/daily goal durations, persisted sound/haptics preferences, notification status | Live audio/haptic playback & local notifications (Phase 2/5) |
| **Shop** | `/shop` | Seeds/Plants/Decorations tabs, Leaf/Dew display, upcoming preview items | Purchasing & inventory granting (Phase 4) |
| **Rewards** | `/rewards` | Real daily goal progress + upcoming daily/milestone reward previews | Reward claiming & opt-in AdMob (Phase 4/6) |
| **Achievements** | `/achievements` | Locked achievement previews & empty state | Automatic milestone unlocking (Phase 4) |
| **Asset Review** | `/dev-asset-review` | DEV-only prototype art & 4-frame sequence inspection | Removed or gated from production |

## 3. Known Prototype Artwork Limitations

- Prototype art pack (`assets/focumori/`) is active; production visual approval remains pending (see `docs/ART_DIRECTION.md`).
- `app-icon.png` has pre-baked rounded corners and `android-icon-monochrome.png` is a placeholder geometric silhouette.
- Remaining 17 illustrated plant sets are intentionally kept out of SQLite `plant_catalog` until Phase 4.
