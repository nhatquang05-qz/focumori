# Focumori — Focus Timer Engine (Phase 2.1)

## 1. Architecture Overview

The Focus Timer Engine is **timestamp-driven**, **offline-first**, and **SQLite-authoritative**:

- **`src/features/focus/focus-timer-types.ts`:** Domain snapshot types, break timer state, injectable `Clock` (`() => Date`), and typed lifecycle errors (`InvalidFocusDurationError`, `ActiveSessionExistsError`, `InvalidSessionTransitionError`, `StaleSessionError`, `SessionNotFoundError`).
- **`src/features/focus/focus-timer-calculator.ts`:** Pure functions deriving remaining seconds, elapsed seconds, progress (`0..1`), plant growth stage (`1..4`), and logical completion timestamps from persisted UTC timestamps.
- **`src/database/repositories/focus-repository.ts`:** Transactional SQLite persistence enforcing singleton `active_focus_session` exclusivity, valid transitions, terminal session immutability, stale-ID rejection, and date-range/aggregate statistics queries.
- **`src/features/focus/focus-session-controller.ts`:** Serialized async operation queue (`enqueueFocusOperation`) preventing race conditions and double-tap duplicate starts.
- **`src/stores/use-focus-store.ts`:** Runtime Zustand cache exposing SQLite-first actions (`startSession`, `pauseSession`, `resumeSession`, `cancelSession`, `reconcileActiveSession`, `reloadFocus`), transient break timer state, and granular selectors.
- **`src/features/focus/use-focus-timer.ts`:** Local 1-second display refresh hook (`setInterval` only while running) + `AppState` foreground reconciliation. Never writes countdown ticks to SQLite and never mutates unrelated Zustand slices every second.
- **UI Modules:** Upgraded `TimerRing` (0–100% radial arc + preloaded 4-stage plant stack), `MoriAnimator` (frame-based `read`/`celebrate` sequences with `AppState` background pause and reduced-motion support), `FocusSessionSummary`, and `ActiveSessionBanner`.

## 2. State Transition Rules

| From | Allowed To | Behavior |
| --- | --- | --- |
| `idle` | `running` | Validates duration (`5–180m`), category, plant, and active exclusivity; persists `focus_sessions` + `active_focus_session`. |
| `running` | `paused` | Reconciles first if expired (completing instead of pausing). Otherwise persists `actual_duration_seconds` and `paused_at`. |
| `paused` | `running` | Preserves original `started_at`, computes new `expected_end_at = now + (planned - actual)`, clears `paused_at`. |
| `running` | `completed` | Persists `actual_duration_seconds = planned_duration_seconds`, logical `completed_at = expected_end_at`, `reward_status = 'pending'`, clears `active_focus_session`. |
| `running` / `paused` | `cancelled` | Reconciles expired running sessions as `completed` first. Otherwise records `actual_duration_seconds`, sets `reward_status = 'forfeited'`, clears `active_focus_session`. |
| `completed` / `cancelled` | *(none)* | Terminal states; any transition or resurrection throws `InvalidSessionTransitionError`. |

## 3. Timestamp & Pause/Resume Semantics

- **Running:** `remainingSeconds = clamp(ceil((expectedEndAt - now) / 1000), 0, planned - persistedActual)`.
- **Paused:** Remaining time is frozen at `planned - persistedActual`. Time spent paused is never added to `actual_duration_seconds`.
- **Resuming:** `expectedEndAt = now + (planned - persistedActual) * 1000`. Original `startedAt` is preserved.
- **Completion:** Stores `actual_duration_seconds = planned_duration_seconds` and logical `completed_at = expected_end_at` so offline time spent after a session finishes is never counted as extra focus time.

## 4. Plant Growth Mapping (Visual Only in Phase 2.1)

- `0% – 24%` -> Stage 1 (Seedling)
- `25% – 49%` -> Stage 2 (Sprout)
- `50% – 99%` -> Stage 3 (Young)
- `100%` -> Stage 4 (Mature)

Visual growth never regresses across pause/resume and does **not** mutate `user_plants`, `inventory`, or `garden_items` (handled in Phase 2.3 / Phase 3).

## 5. Break Timer Behavior

- Short break (`settings.shortBreakSeconds`, default 5 min) and Long break (`settings.longBreakSeconds`, default 15 min) run using the same timestamp-based calculator.
- Break state is intentionally transient in Zustand (resets on app termination), never writes to `focus_sessions`, never generates rewards, and never inflates focus statistics.
- Only one timer mode (focus OR break) may run at a time.

## 6. Recovery, Clock Manipulation & Android Background Limitations

- **Startup & Foreground Recovery:** `bootstrapApplication()` and `useFocusTimer` (`AppState` `'active'` listener) run `reconcileActiveFocusSession()`. Running sessions restore live remaining time; paused sessions restore frozen state; expired running sessions complete exactly once.
- **Clock Manipulation Limitations:** Because Focumori is 100% offline with no time server, defensive clamping prevents negative remaining time, prevents backward clock jumps from exceeding `planned - persistedActual`, and caps elapsed time at `planned`. However, a determined user who manually advances the OS clock forward while offline can trigger early local completion.
- **Android Background Limitations:** JavaScript intervals do not run reliably when Android suspends or kills the app process. Focumori relies on persisted UTC timestamps for accurate reconciliation on foreground return or restart rather than a native foreground service. Local completion notifications and background alerts are scheduled for **Phase 2.2**.

## 7. Pending Phase 2.2 & Phase 2.3 Work

- **Phase 2.2:** Local completion notifications (`expo-notifications`), gentle audio cues, haptic feedback, and optional keep-awake.
- **Phase 2.3:** Atomic Leaf/Dew/EXP reward granting (`grantReward` with idempotency keys), `reward_status: 'pending' -> 'granted'` transition, and starter plant ownership awarding.
