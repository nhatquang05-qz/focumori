import {
  createFocusSession,
  getActiveFocusSession,
  getDatabase,
  getFocusCategories,
  getFocusSessionById,
  getPlantCatalog,
  updateFocusSessionState,
  type DatabaseClient,
} from '../../database';
import type { ActiveFocusSession, FocusSession } from '../../types';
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

/**
 * Serializes all focus session lifecycle mutations so double-taps and
 * concurrent async calls cannot create orphaned sessions or race conditions.
 */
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
): Promise<FocusSession> {
  const snapshot = calculateFocusTimerSnapshot(active, now);
  const completedAt = snapshot.logicalCompletedAt ?? now.toISOString();

  return updateFocusSessionState(db, active.sessionId, {
    status: 'completed',
    actualDurationSeconds: active.plannedDurationSeconds,
    completedAt,
    rewardStatus: 'pending',
    updatedAt: now.toISOString(),
  });
}

async function reconcileActiveInternal(
  db: DatabaseClient,
  clock: Clock,
): Promise<ReconcileResult> {
  const active = await getActiveFocusSession(db);
  if (!active) {
    return { action: 'none', activeSession: null, completedSession: null };
  }

  const now = clock();

  if (active.status === 'paused') {
    return { action: 'restored', activeSession: active, completedSession: null };
  }

  if (active.status === 'running') {
    const snapshot = calculateFocusTimerSnapshot(active, now);
    if (snapshot.isExpired) {
      const completedSession = await completeExpiredSessionInternal(
        db,
        active,
        now,
      );
      return {
        action: 'completed',
        activeSession: null,
        completedSession,
      };
    }

    return { action: 'restored', activeSession: active, completedSession: null };
  }

  return { action: 'none', activeSession: null, completedSession: null };
}

/**
 * Reconciles any persisted active focus session on app startup, foreground
 * return, or timer expiration. Completes expired running sessions exactly once.
 */
export function reconcileActiveFocusSession(
  clock: Clock = systemClock,
  db: DatabaseClient = getDatabase(),
): Promise<ReconcileResult> {
  return enqueueFocusOperation(() => reconcileActiveInternal(db, clock));
}

/**
 * Starts a new focus session after validating duration, category, plant, and
 * ensuring no active session already exists.
 */
export function startFocusSession(
  input: StartFocusSessionInput,
  clock: Clock = systemClock,
  db: DatabaseClient = getDatabase(),
): Promise<SessionActionResult> {
  return enqueueFocusOperation(async () => {
    const durationCheck = validateCustomFocusMinutes(input.durationMinutes);
    if (!durationCheck.valid || durationCheck.minutes === null) {
      throw new InvalidFocusDurationError(
        `Focus duration must be an integer between 5 and 180 minutes. Received: ${input.durationMinutes}`,
      );
    }

    // Reconcile any expired running session before checking active exclusivity.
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
      const plants = await getPlantCatalog(db);
      if (!plants.some((p) => p.id === input.plantCatalogId)) {
        throw new Error(`Invalid starter plant "${input.plantCatalogId}".`);
      }
    }

    const now = clock();
    const plannedDurationSeconds = durationCheck.minutes * 60;
    const startedAt = now.toISOString();
    const expectedEndAt = new Date(
      now.getTime() + plannedDurationSeconds * 1000,
    ).toISOString();

    const session = await createFocusSession(db, {
      userId: input.userId,
      categoryId: input.categoryId,
      plantCatalogId: input.plantCatalogId,
      title: input.title ?? null,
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

/**
 * Pauses a running session. If the session has already expired at the current
 * timestamp, reconciles and completes it instead of accepting a conflicting pause.
 */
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

    // Reconcile expired running session as completed before accepting pause.
    if (snapshot.isExpired) {
      const completed = await completeExpiredSessionInternal(db, active, now);
      return {
        outcome: 'completed',
        session: completed,
        activeSession: null,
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

/**
 * Resumes a paused session by generating a new expectedEndAt from the frozen
 * remaining duration while preserving the original startedAt timestamp.
 */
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
 * Cancels an active running or paused session. If a running session has already
 * expired, reconciles and completes it instead of forfeiting it.
 */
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

    // Reconcile expired running session as completed before accepting cancel.
    if (active.status === 'running' && snapshot.isExpired) {
      const completed = await completeExpiredSessionInternal(db, active, now);
      return {
        outcome: 'completed',
        session: completed,
        activeSession: null,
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
