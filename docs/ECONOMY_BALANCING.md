# Focumori — Economy & Progression Balancing

All economy constants are centralized in `src/constants/balancing.ts`.

## 1. Currencies

- **Leaf:** Primary offline currency earned from eligible completed focus sessions, daily missions, daily login check-ins, streaks, and achievements. Spent on plant species unlocks, garden decorations/paths, and garden expansion.
- **Dew:** Rare offline currency earned from longer daily missions (`120m`), Day 5 & Day 7 check-ins, 7-day/30-day streak milestones, and achievements. Spent on rare/epic/legendary plant unlocks and landmark decorations.
- **Zero Monetization / Zero Negative Balances:** All mutations commit atomically inside SQLite transactions with `CHECK (leaf_balance >= 0)` and `CHECK (dew_balance >= 0)`.

## 2. Focus Session Rewards

- **Eligibility:** Completed session with `actual_duration_seconds >= 300` (5 minutes). Cancelled sessions and break timers grant **0** rewards.
- **Stopwatch Cap:** Reward-eligible duration for stopwatch sessions is capped at `10,800s` (180 minutes).
- **Formulas:**
  - `Leaf = floor(cappedSeconds / 60)`
  - `EXP = floor(cappedSeconds / 60)`
  - **Plant Award:** 1 mature (`growth_stage = 4`, `is_mature = 1`) individually owned `user_plants` instance of the selected unlocked species, linked to `focus_session_id`.

## 3. Level Progression Model

- **Model:** Level-local EXP (`user_profile.experience` stores progress toward the next level).
- **Formula:** `requiredExpForNextLevel(level) = 100 + (level - 1) * 50`
  - Lv 1 -> 2: `100 XP`
  - Lv 2 -> 3: `150 XP`
  - Lv 3 -> 4: `200 XP`
- **Multi-Level-Up Overflow:** `applyExperienceGain()` loops until remaining EXP is below the next threshold, preserving all overflow EXP without discarding a single point.
