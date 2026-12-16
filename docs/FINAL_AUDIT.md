# Focumori — Final Application Audit (Milestone P)

## End-to-End 22-Point User Flow Verification

| # | Capability | Implementation Path | Status |
| --- | --- | --- | --- |
| 1 | Install & open Focumori | `src/app/_layout.tsx`, `src/app/index.tsx` | Implemented |
| 2 | Complete onboarding | `src/app/onboarding.tsx`, `preferences-storage.ts` | Implemented & Tested |
| 3 | Select category & plant | `FocusScreenView` + unlocked species filter | Implemented & Tested |
| 4 | Start a focus session (6 modes) | `focus-session-controller.ts`, `useFocusStore` | Implemented & Tested |
| 5 | Pause & resume | `pauseFocusSession`, `resumeFocusSession` | Implemented & Tested |
| 6 | Leave & reopen app | `reconcileActiveFocusSession` on startup & `AppState` | Implemented & Tested |
| 7 | Complete session | Auto-reconcile countdown / manual `finishStopwatch` | Implemented & Tested |
| 8 | Receive rewards exactly once | `finalizeCompletedSessionReward` + `reward_receipts` | Implemented & Tested |
| 9 | Own earned plant | `user_plants` linked to `focus_session_id` | Implemented & Tested |
| 10 | Place plant in garden | `IsometricGardenCanvas` + `placeOwnedItemInGarden` | Implemented & Tested |
| 11 | Move & store garden items | `movePlacedItemInGarden`, `storePlacedItemToInventory` | Implemented & Tested |
| 12 | Buy decorations | `src/app/shop.tsx` + `purchaseGardenItem` | Implemented & Tested |
| 13 | Unlock plant species | `src/app/shop.tsx`, `plant/[id].tsx` + `unlockPlantSpecies` | Implemented & Tested |
| 14 | Increase level | `applyExperienceGain` (`100 + (level-1)*50`) | Implemented & Tested |
| 15 | Expand garden | `expandGarden` (`6×6` -> `16×16`) in Garden & Shop | Implemented & Tested |
| 16 | Complete daily missions | `src/app/rewards.tsx` + `claimDailyMission` | Implemented & Tested |
| 17 | Claim achievement rewards | `src/app/achievements.tsx` (26 achievements) | Implemented & Tested |
| 18 | Maintain focus streak | `computeStreaks` + 7d/30d milestones | Implemented & Tested |
| 19 | Review actual statistics | `StatisticsScreenView` + `src/app/history.tsx` | Implemented & Tested |
| 20 | Customize settings | `SettingsScreenView` (all persisted in SQLite) | Implemented & Tested |
| 21 | Back up & restore data | `src/services/backup-service.ts` + Settings UI | Implemented & Tested |
| 22 | Full offline usability | Zero backend, zero auth, zero ad/tracking SDKs | Implemented & Tested |

## Remaining External / Pre-Publish Blockers
1. **Physical Android Hardware QA:** Not yet executed on a real Android device.
2. **Prototype Art Polish:** `app-icon.png` pre-baked rounded corners, `android-icon-monochrome.png` geometric placeholder, oversized raw PNGs, and optional studio ambient recordings.
3. **Release Credentials & Store Assets:** EAS project link, Android upload keystore, real device screenshots, Feature Graphic (`1024×500`), and hosted Privacy Policy URL.
