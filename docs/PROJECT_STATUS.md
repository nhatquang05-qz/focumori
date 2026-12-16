# Focumori — Project Status

## Current Phase

- **Phase:** `Mega Phase 3.0 — Complete Pre-Monetization Application`
- **Version:** `0.1.0`
- **Status:** Pre-Monetization Code Complete (all automated checks and Android JS bundle export passing; physical Android QA, final-art replacement, and signing credentials pending)

## Completed Milestones (A – Q)

- **Phase 0.1 – 2.1:** Foundation, SQLite/Zustand architecture, branding/design system, 5-tab navigation, and timestamp-driven Focus Timer Engine.
- **Mega Phase 3.0:**
  - **Milestone A–B:** Installed 7 SDK 58 packages (`expo-notifications`, `expo-audio`, `expo-haptics`, `expo-keep-awake`, `expo-file-system`, `expo-sharing`, `expo-document-picker`) with `microphonePermission: false` and `recordAudioAndroid: false`. Implemented 6 focus modes (including Stopwatch), task/note fields, fullscreen distraction-free mode, local notifications, 4 UI chimes, 8 offline procedural ambient tracks (mixer up to 3 tracks), haptics, and keep-awake.
  - **Milestone C–E:** Implemented Migration `002_mega_phase_schema`, atomic session reward granting (`Leaf = floor(sec/60)`, `EXP = floor(sec/60)`, 1 mature plant, `reward_receipts`), pending Phase 2.1 reward recovery, multi-level-up progression (`100 + (level-1)*50`), Wallet & Ledger UI, all 20 plant species, Clover 4-stage fix, and permanent species unlocks.
  - **Milestone F–H:** Built interactive `IsometricGardenCanvas` (Gesture Handler + Reanimated pan/pinch/double-tap, depth sorting), View/Edit modes, multi-tile collisions, move/rotate/store, atomic garden expansion (`6×6` to `16×16`), searchable Inventory sheet, 20-species Collection, and functional atomic Shop.
  - **Milestone I–K:** Implemented 4 Daily Missions, 7-Day Login cycle, Streaks, 26 Achievements with idempotent `reward_claims`, custom Focus Categories CRUD, paginated `/history`, full Today/7d/30d/All Statistics + 28-day heatmap, complete Settings, versioned JSON Backup/Restore, and confirmed Reset All Data.
  - **Milestone L–Q:** Removed prototype preview copy, achieved 100% EN/VI localization parity, added `eas.json`, passed 28/28 automated tests + lint + typecheck + doctor + Android JS bundle export, and completed full technical & Play Store release documentation.

## Pending External / Pre-Publish Blockers

- Physical Android device QA (`docs/MANUAL_ANDROID_QA.md`).
- Final-art sign-off & replacement backlog (`docs/ART_DIRECTION.md`).
- EAS project initialization, signing keystore setup, real screenshots, Feature Graphic, and hosted Privacy Policy URL.
- Future Phase 6: Ethical Google AdMob monetization (`docs/MONETIZATION_NEXT_PHASE.md`).
