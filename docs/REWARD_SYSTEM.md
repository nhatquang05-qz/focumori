# Focumori — Reward System (Missions, Daily Login, Streaks & Achievements)

Implemented in `src/features/economy/reward-service.ts` and `src/features/rewards/rewards-service.ts`.

## 1. Atomic Session Rewards & Recovery
- Completed focus sessions execute `finalizeCompletedSessionReward(sessionId)` inside a single SQLite transaction: credits Leaf + writes ledger row, applies EXP + multi-level-up, inserts 1 mature `user_plants` instance linked to `focus_session_id`, sets `reward_status = 'granted'`, and writes a unique `reward_receipts` row.
- On startup, `recoverPendingSessionRewards()` automatically finalizes any completed sessions still marked `reward_status = 'pending'` (including sessions completed in Phase 2.1 prior to Mega Phase 3.0).

## 2. Daily Missions (4 Missions)
Computed strictly from authoritative local-day completed `focus_sessions`:
- Complete 1 focus session -> `10 Leaf`
- Complete 3 focus sessions -> `30 Leaf`
- Focus 60 minutes today -> `50 Leaf`
- Focus 120 minutes today -> `3 Dew`

## 3. 7-Day Daily Login Cycle
- Day 1: `20 Leaf`, Day 2: `30 Leaf`, Day 3: `40 Leaf`, Day 4: `50 Leaf`, Day 5: `2 Dew`, Day 6: `80 Leaf`, Day 7: `150 Leaf + 5 Dew`.
- **Consecutive & Missed-Day Policy:** Claiming on consecutive local calendar days advances `1 → 7` and wraps to `1`. Missing a day resets the login cycle back to Day 1 **without affecting** profile level, streaks, wallet, garden, or achievements.

## 4. Streaks & 26 Achievements
- A streak day requires at least one completed focus session on that local calendar day (future-dated and invalid timestamps are ignored).
- Streak milestone rewards: `7d` (`100 Leaf + 3 Dew`), `30d` (`400 Leaf + 10 Dew`).
- **26 Achievements** cover session counts, total hours, long sessions, daily goals met, streaks, species discovered, plants owned, garden placements, garden expansion, and Gardener level.

## 5. Idempotency & Offline Limitations
- All non-session claims insert a unique `claim_key` into `reward_claims` (`daily_mission:<date>:<id>`, `daily_login:<date>`, `streak_milestone:<id>`, `achievement:<id>`) inside the same transaction as the wallet credit, preventing duplicate claims across rapid taps and restarts.
- Offline limitation: without a remote time server, manual OS clock manipulation can advance local dates; defensive checks ignore future-dated sessions beyond `now + 60s`.
