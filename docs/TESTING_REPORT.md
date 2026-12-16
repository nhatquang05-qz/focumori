# Focumori — Automated Testing Report (Mega Phase 3.0)

## Test Environment
- **Runtime:** Node.js `v24.19.0` (`node:test` + built-in `node:sqlite`)
- **TypeScript:** `~6.0.3` (strict mode)
- **ESLint:** `eslint-config-expo@~58.0.4`

## Automated Test Suites (`npm test`)

| Suite | File | Tests | Scope |
| --- | --- | --- | --- |
| Phase 0.2 | `tests/phase02-database-state.test.ts` | 8 | First-launch schema/seeding, idempotency, atomic wallet/insufficient balance/duplicate rewards, migration data preservation, focus session lifecycle, garden bounds/collisions, Zustand hydration & error recovery, restart survival |
| Phase 1.1–1.3 | `tests/phase1-design-system.test.ts` | 2 | All 169 static `require(...)` paths in `assets/focumori/index.ts`, EN/VI translation key parity & interpolation |
| Phase 1.4 | `tests/phase14-navigation-screens.test.ts` | 5 | Onboarding preference persistence & startup routing, duration validation, persisted settings, valid/invalid plant ID resolution, statistics empty/real aggregation |
| Phase 2.1 | `tests/phase21-focus-timer-engine.test.ts` | 7 | Start/duplicate/concurrent starts, timestamp pause/resume exclusion, invalid/terminal/stale transitions, restart recovery (running/paused/expired), clock shifts & growth stages, DB failure rollback & break isolation |
| Mega Phase 3.0 | `tests/mega-phase-30.test.ts` | 6 | N1 stopwatch & notification denial, N2 atomic session rewards / multi-level-up / pending recovery / shop, N3 isometric math / multi-tile collisions / unique plant placement / rotation / store / garden expansion, N4 20-species / daily missions / 7-day login / 26 achievements / duplicate claims, N5 >50 sessions / custom categories / future-date exclusion, N6 backup export / validation / atomic restore / reset |

**Total:** 28/28 automated tests passing (`0` failed, `0` skipped).

## Intentional Regression Test Updates
- Updated `tests/phase02-database-state.test.ts` for Migration `002` (`schemaVersion: 2`, `20` catalog species, `3` starter decoration inventory rows).
- Updated `tests/phase14-navigation-screens.test.ts` because `plant-lavender` is now an authoritative catalog species rather than a temporary preview entry.
- Updated `tests/phase21-focus-timer-engine.test.ts` because completed sessions now automatically grant atomic rewards (`rewardStatus: 'granted'`, `leafEarned: 25`).

## Physical Device Testing Status
- Physical Android device testing, native notification delivery, audio playback, haptics, and real FPS profiling have **not** been executed in this environment. Use `docs/MANUAL_ANDROID_QA.md` on target hardware.
