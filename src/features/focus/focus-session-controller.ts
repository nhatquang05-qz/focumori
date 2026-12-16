import { FOCUS_REWARD_RULES } from '../../constants/balancing';
import {
  createFocusSession,
  getActiveFocusSession,
  getDatabase,
  getFocusCategories,
  getFocusSessionById,
  getPlantCatalog,
  getUnlockedSpecies,
  updateFocusSessionState,
  type DatabaseClient,
} from '../../database';
import type {
  ActiveFocusSession,
  FocusMode,
  FocusSession,
  RewardReceipt,
} from '../../types';
import { finalizeCompletedSessionReward } from '../economy/reward-service';
import { validateCustomFocusMinutes } from './duration-utils';
import {
  calculateFocusTimerSnapshot,
  calculateResumeExpectedEndAt,
} from './focus-timer-calculator';
import {
  ActiveSessionExistsError,
  InvalidFocusDurationError,
  InvalidSessionTransitionError,
  SessionNotFoundError,
  StaleSessionError,
  systemClock,
  type Clock,
  type ReconcileResult,
  type SessionActionResult,
  type StartFocusSessionInput,
} from './focus-timer-types';

let operationQueue: Promise<unknown> = Promise.resolve();

function enqueueFocusOperation<T>(task: () => Promise<T>): Promise<T> {
  const next = operationQueue.then(task, task);
  operationQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function completeExpiredSessionInternal(
  db: DatabaseClient,
  active: ActiveFocusSession,
  now: Date,
): Promise<{ session: FocusSession; rewardReceipt: RewardReceipt | null }> {
  const snapshot = calculateFocusTimerSnapshot(active, now);
  const completedAt = snapshot.logicalCompletedAt ?? now.toISOString();

  const completed = await updateFocusSessionState(db, active.sessionId, {
    status: 'completed',
    actualDurationSeconds: active.plannedDurationSeconds,
    completedAt,
    rewardStatus: 'pending',
    updatedAt: now.toISOString(),
  });

  const rewardResult = await finalizeCompletedSessionReward(completed.id, db);
  const refreshed = (await getFocusSessionById(db, completed.id)) ?? completed;
  return {
    session: refreshed,
    rewardReceipt: rewardResult?.receipt ?? null,
  };
}

async function reconcileActiveInternal(
  db: DatabaseClient,
  clock: Clock,
): Promise<ReconcileResult> {
  const active = await getActiveFocusSession(db);
  if (!active) {
    return {
      action: 'none',
      activeSession: null,
      completedSession: null,
      rewardReceipt: null,
    };
  }

  const now = clock();

  if (active.status === 'paused' || active.focusMode === 'stopwatch') {
    return {
      action: 'restored',
      activeSession: active,
      completedSession: null,
      rewardReceipt: null,
    };
  }

  if (active.status === 'running') {
    const snapshot = calculateFocusTimerSnapshot(active, now);
    if (snapshot.isExpired) {
      const { session, rewardReceipt } = await completeExpiredSessionInternal(
        db,
        active,
        now,
      );
      return {
        action: 'completed',
        activeSession: null,
        completedSession: session,
        rewardReceipt,
      };
    }

    return {
      action: 'restored',
      activeSession: active,
      completedSession: null,
      rewardReceipt: null,
    };
  }

  return {
    action: 'none',
    activeSession: null,
    completedSession: null,
    rewardReceipt: null,
  };
}

export function reconcileActiveFocusSession(
  clock: Clock = systemClock,
  db: DatabaseClient = getDatabase(),
): Promise<ReconcileResult> {
  return enqueueFocusOperation(() => reconcileActiveInternal(db, clock));
}

export function startFocusSession(
  input: StartFocusSessionInput,
  clock: Clock = systemClock,
  db: DatabaseClient = getDatabase(),
): Promise<SessionActionResult> {
  return enqueueFocusOperation(async () => {
    const focusMode: FocusMode = input.focusMode ?? 'pomodoro';
    let plannedDurationSeconds: number;

    if (focusMode === 'stopwatch') {
      // Stopwatch stores max reward-eligible window (180m) as reference planned duration.
      plannedDurationSeconds = FOCUS_REWARD_RULES.maxStopwatchRewardSeconds;
    } else {
      const durationCheck = validateCustomFocusMinutes(input.durationMinutes);
      if (!durationCheck.valid || durationCheck.minutes === null) {
        throw new InvalidFocusDurationError(
          `Focus duration must be an integer between 5 and 180 minutes. Received: ${input.durationMinutes}`,
        );
      }
      plannedDurationSeconds = durationCheck.minutes * 60;
    }

    const reconciled = await reconcileActiveInternal(db, clock);
    if (reconciled.activeSession) {
      throw new ActiveSessionExistsError(reconciled.activeSession.sessionId);
    }

    if (input.categoryId) {
      const categories = await getFocusCategories(db);
      if (!categories.some((c) => c.id === input.categoryId)) {
        throw new Error(`Invalid focus category "${input.categoryId}".`);
      }
    }

    if (input.plantCatalogId) {
      const [plants, unlocked] = await Promise.all([
        getPlantCatalog(db),
        getUnlockedSpecies(db),
      ]);
      const targetPlant = plants.find((p) => p.id === input.plantCatalogId);
      if (!targetPlant) {
        throw new Error(`Invalid plant "${input.plantCatalogId}".`);
      }
      const unlockedSet = new Set(unlocked.map((u) => u.plantCatalogId));
      if (!targetPlant.isStarter && !unlockedSet.has(targetPlant.id)) {
        throw new Error(`Plant species "${targetPlant.slug}" is not unlocked.`);
      }
    }

    const now = clock();
    const startedAt = now.toISOString();
    const expectedEndAt = new Date(
      now.getTime() + plannedDurationSeconds * 1000,
    ).toISOString();

    const session = await createFocusSession(db, {
      userId: input.userId,
      categoryId: input.categoryId,
      plantCatalogId: input.plantCatalogId,
      title: input.title ?? null,
      focusMode,
      sessionNote: input.sessionNote ?? null,
      plannedDurationSeconds,
      actualDurationSeconds: 0,
      startedAt,
      expectedEndAt,
      status: 'running',
      rewardStatus: 'pending',
    });

    const activeSession = await getActiveFocusSession(db);
    return {
      outcome: 'started',
      session,
      activeSession,
    };
  });
}

export function pauseFocusSession(
  sessionId: string,
  clock: Clock = systemClock,
  db: DatabaseClient = getDatabase(),
): Promise<SessionActionResult> {
  return enqueueFocusOperation(async () => {
    const existing = await getFocusSessionById(db, sessionId);
    if (!existing) {
      throw new SessionNotFoundError(sessionId);
    }
    if (existing.status === 'completed' || existing.status === 'cancelled') {
      throw new InvalidSessionTransitionError(existing.status, 'paused');
    }

    const active = await getActiveFocusSession(db);
    if (!active || active.sessionId !== sessionId) {
      throw new StaleSessionError(sessionId, active?.sessionId ?? null);
    }
    if (active.status !== 'running') {
      throw new InvalidSessionTransitionError(active.status, 'paused');
    }

    const now = clock();
    const snapshot = calculateFocusTimerSnapshot(active, now);

    if (active.focusMode !== 'stopwatch' && snapshot.isExpired) {
      const { session, rewardReceipt } = await completeExpiredSessionInternal(
        db,
        active,
        now,
      );
      return {
        outcome: 'completed',
        session,
        activeSession: null,
        rewardReceipt,
      };
    }

    const nowIsoStr = now.toISOString();
    const pausedSession = await updateFocusSessionState(db, sessionId, {
      status: 'paused',
      actualDurationSeconds: snapshot.elapsedSeconds,
      pausedAt: nowIsoStr,
      updatedAt: nowIsoStr,
    });

    const updatedActive = await getActiveFocusSession(db);
    return {
      outcome: 'paused',
      session: pausedSession,
      activeSession: updatedActive,
    };
  });
}

export function resumeFocusSession(
  sessionId: string,
  clock: Clock = systemClock,
  db: DatabaseClient = getDatabase(),
): Promise<SessionActionResult> {
  return enqueueFocusOperation(async () => {
    const existing = await getFocusSessionById(db, sessionId);
    if (!existing) {
      throw new SessionNotFoundError(sessionId);
    }
    if (existing.status === 'completed' || existing.status === 'cancelled') {
      throw new InvalidSessionTransitionError(existing.status, 'running');
    }

    const active = await getActiveFocusSession(db);
    if (!active || active.sessionId !== sessionId) {
      throw new StaleSessionError(sessionId, active?.sessionId ?? null);
    }
    if (active.status !== 'paused') {
      throw new InvalidSessionTransitionError(active.status, 'running');
    }

    const now = clock();
    const nowIsoStr = now.toISOString();
    const nextExpectedEndAt = calculateResumeExpectedEndAt(active, now);

    const resumedSession = await updateFocusSessionState(db, sessionId, {
      status: 'running',
      actualDurationSeconds: active.actualDurationSeconds,
      expectedEndAt: nextExpectedEndAt,
      pausedAt: null,
      updatedAt: nowIsoStr,
    });

    const updatedActive = await getActiveFocusSession(db);
    return {
      outcome: 'resumed',
      session: resumedSession,
      activeSession: updatedActive,
    };
  });
}

/**
 * Manually finishes a running or paused stopwatch session.
 * Grants atomic rewards if >= 5 actual focused minutes (capped at 180 min).
 */
export function finishStopwatchSession(
  sessionId: string,
  clock: Clock = systemClock,
  db: DatabaseClient = getDatabase(),
): Promise<SessionActionResult> {
  return enqueueFocusOperation(async () => {
    const existing = await getFocusSessionById(db, sessionId);
    if (!existing) {
      throw new SessionNotFoundError(sessionId);
    }
    if (existing.focusMode !== 'stopwatch') {
      throw new InvalidSessionTransitionError(existing.status, 'completed');
    }
    if (existing.status === 'completed' || existing.status === 'cancelled') {
      throw new InvalidSessionTransitionError(existing.status, 'completed');
    }

    const active = await getActiveFocusSession(db);
    if (!active || active.sessionId !== sessionId) {
      throw new StaleSessionError(sessionId, active?.sessionId ?? null);
    }

    const now = clock();
    const nowIsoStr = now.toISOString();
    const snapshot = calculateFocusTimerSnapshot(active, now);

    // If paused, allow completing directly by resuming internally in DB state check:
    if (active.status === 'paused') {
      await updateFocusSessionState(db, sessionId, {
        status: 'running',
        actualDurationSeconds: snapshot.elapsedSeconds,
        pausedAt: null,
        updatedAt: nowIsoStr,
      });
    }

    const completed = await updateFocusSessionState(db, sessionId, {
      status: 'completed',
      actualDurationSeconds: snapshot.elapsedSeconds,
      completedAt: nowIsoStr,
      rewardStatus:
        snapshot.elapsedSeconds >= FOCUS_REWARD_RULES.minEligibleSeconds
          ? 'pending'
          : 'not_applicable',
      updatedAt: nowIsoStr,
    });

    const rewardResult = await finalizeCompletedSessionReward(completed.id, db);
    const refreshed = (await getFocusSessionById(db, completed.id)) ?? completed;

    return {
      outcome: 'completed',
      session: refreshed,
      activeSession: null,
      rewardReceipt: rewardResult?.receipt ?? null,
    };
  });
}

export function cancelFocusSession(
  sessionId: string,
  clock: Clock = systemClock,
  db: DatabaseClient = getDatabase(),
): Promise<SessionActionResult> {
  return enqueueFocusOperation(async () => {
    const existing = await getFocusSessionById(db, sessionId);
    if (!existing) {
      throw new SessionNotFoundError(sessionId);
    }
    if (existing.status === 'completed' || existing.status === 'cancelled') {
      throw new InvalidSessionTransitionError(existing.status, 'cancelled');
    }

    const active = await getActiveFocusSession(db);
    if (!active || active.sessionId !== sessionId) {
      throw new StaleSessionError(sessionId, active?.sessionId ?? null);
    }

    const now = clock();
    const snapshot = calculateFocusTimerSnapshot(active, now);

    if (
      active.focusMode !== 'stopwatch' &&
      active.status === 'running' &&
      snapshot.isExpired
    ) {
      const { session, rewardReceipt } = await completeExpiredSessionInternal(
        db,
        active,
        now,
      );
      return {
        outcome: 'completed',
        session,
        activeSession: null,
        rewardReceipt,
      };
    }

    const nowIsoStr = now.toISOString();
    const cancelledSession = await updateFocusSessionState(db, sessionId, {
      status: 'cancelled',
      actualDurationSeconds: snapshot.elapsedSeconds,
      rewardStatus: 'forfeited',
      updatedAt: nowIsoStr,
    });

    return {
      outcome: 'cancelled',
      session: cancelledSession,
      activeSession: null,
    };
  });
}
