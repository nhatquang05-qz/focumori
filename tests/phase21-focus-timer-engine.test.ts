import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';

import {
  closeDatabase,
  getActiveFocusSession,
  getCompletedFocusSummary,
  getDatabase,
  getFocusSessionById,
  setDatabaseClientFactory,
  updateFocusSessionState,
  type DatabaseClient,
} from '../src/database';
import {
  cancelFocusSession,
  pauseFocusSession,
  reconcileActiveFocusSession,
  resumeFocusSession,
  startFocusSession,
} from '../src/features/focus/focus-session-controller';
import {
  calculateBreakTimerSnapshot,
  calculateFocusTimerSnapshot,
  calculatePlantGrowthStage,
  formatCountdown,
} from '../src/features/focus/focus-timer-calculator';
import {
  ActiveSessionExistsError,
  InvalidFocusDurationError,
  InvalidSessionTransitionError,
  StaleSessionError,
  type Clock,
} from '../src/features/focus/focus-timer-types';
import { computeStatistics } from '../src/features/statistics/stats-calculator';
import {
  bootstrapApplication,
  resetAllStores,
} from '../src/services/app-bootstrap';
import { setPreferencesStorageAdapter } from '../src/services/preferences-storage';
import { useFocusStore } from '../src/stores';
import { createNodeSqliteClient } from './node-sqlite-adapter';

function createControllableClock(initialIso: string) {
  let currentMs = Date.parse(initialIso);
  const clock: Clock = () => new Date(currentMs);
  return {
    clock,
    advanceSeconds(seconds: number) {
      currentMs += seconds * 1000;
    },
    setIso(iso: string) {
      currentMs = Date.parse(iso);
    },
    now(): Date {
      return new Date(currentMs);
    },
  };
}

function createMemoryPrefs() {
  const store = new Map<string, string>();
  return {
    async getItem(key: string) {
      return store.get(key) ?? null;
    },
    async setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

afterEach(async () => {
  await closeDatabase();
  setDatabaseClientFactory(null);
  setPreferencesStorageAdapter(null);
  resetAllStores();
});

describe('Focumori Phase 2.1 — Focus Timer Engine', () => {
  it('starts a valid focus session, rejects invalid durations, and prevents duplicates & concurrent starts', async () => {
    setPreferencesStorageAdapter(createMemoryPrefs());
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    const time = createControllableClock('2026-12-16T09:00:00.000Z');
    assert.equal(await bootstrapApplication(time.clock), true);

    // Reject invalid duration
    await assert.rejects(
      () =>
        startFocusSession(
          {
            durationMinutes: 3,
            categoryId: 'cat-study',
            plantCatalogId: 'plant-clover',
          },
          time.clock,
        ),
      InvalidFocusDurationError,
    );

    // Concurrent double-tap Start: exactly one succeeds, the second rejects
    const results = await Promise.allSettled([
      startFocusSession(
        {
          durationMinutes: 25,
          categoryId: 'cat-study',
          plantCatalogId: 'plant-clover',
        },
        time.clock,
      ),
      startFocusSession(
        {
          durationMinutes: 25,
          categoryId: 'cat-study',
          plantCatalogId: 'plant-clover',
        },
        time.clock,
      ),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);
    assert.ok(
      rejected[0].status === 'rejected' &&
        rejected[0].reason instanceof ActiveSessionExistsError,
    );

    // Explicit duplicate start also rejected
    await assert.rejects(
      () =>
        startFocusSession(
          {
            durationMinutes: 15,
            categoryId: 'cat-work',
            plantCatalogId: 'plant-sunflower',
          },
          time.clock,
        ),
      ActiveSessionExistsError,
    );
  });

  it('calculates remaining time from timestamps, pauses, resumes, and excludes paused time from actual duration', async () => {
    setPreferencesStorageAdapter(createMemoryPrefs());
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    const time = createControllableClock('2026-12-16T09:00:00.000Z');
    assert.equal(await bootstrapApplication(time.clock), true);

    const started = await startFocusSession(
      {
        durationMinutes: 25,
        categoryId: 'cat-study',
        plantCatalogId: 'plant-clover',
      },
      time.clock,
    );
    const originalStartedAt = started.session.startedAt;

    // 10 minutes pass -> 15 minutes remaining
    time.advanceSeconds(600);
    const runningSnap = calculateFocusTimerSnapshot(
      started.activeSession,
      time.now(),
    );
    assert.equal(runningSnap.elapsedSeconds, 600);
    assert.equal(runningSnap.remainingSeconds, 900);
    assert.equal(formatCountdown(runningSnap.remainingSeconds), '15:00');
    assert.equal(formatCountdown(5400), '01:30:00');

    // Pause at 10 minutes elapsed
    const paused = await pauseFocusSession(started.session.id, time.clock);
    assert.equal(paused.outcome, 'paused');
    assert.equal(paused.session.actualDurationSeconds, 600);
    assert.ok(paused.activeSession?.pausedAt);

    // 20 minutes pass while paused -> remaining stays frozen at 900s!
    time.advanceSeconds(1200);
    const pausedSnap = calculateFocusTimerSnapshot(
      paused.activeSession,
      time.now(),
    );
    assert.equal(pausedSnap.remainingSeconds, 900);
    assert.equal(pausedSnap.elapsedSeconds, 600);

    // Resume -> original startedAt preserved, expectedEndAt = now + 900s
    const resumed = await resumeFocusSession(started.session.id, time.clock);
    assert.equal(resumed.outcome, 'resumed');
    assert.equal(resumed.session.startedAt, originalStartedAt);
    assert.equal(resumed.session.actualDurationSeconds, 600);
    assert.equal(
      resumed.session.expectedEndAt,
      new Date(time.now().getTime() + 900 * 1000).toISOString(),
    );

    // Advance remaining 15 minutes -> expires & completes with exact planned duration (1500s)
    time.advanceSeconds(900);
    const reconciled = await reconcileActiveFocusSession(time.clock);
    assert.equal(reconciled.action, 'completed');
    assert.equal(reconciled.completedSession?.actualDurationSeconds, 1500);
    assert.equal(reconciled.completedSession?.rewardStatus, 'granted');
    assert.equal(reconciled.rewardReceipt?.leafEarned, 25);
    assert.equal(await getActiveFocusSession(getDatabase()), null);

    // Repeated reconcile does not duplicate completion
    const secondReconcile = await reconcileActiveFocusSession(time.clock);
    assert.equal(secondReconcile.action, 'none');
    assert.equal(secondReconcile.completedSession, null);
  });

  it('prevents invalid transitions, terminal session resurrection, and stale session ID mutations', async () => {
    setPreferencesStorageAdapter(createMemoryPrefs());
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    const time = createControllableClock('2026-12-16T09:00:00.000Z');
    assert.equal(await bootstrapApplication(time.clock), true);

    const first = await startFocusSession(
      {
        durationMinutes: 15,
        categoryId: 'cat-study',
        plantCatalogId: 'plant-clover',
      },
      time.clock,
    );

    // Cannot resume an already running session
    await assert.rejects(
      () => resumeFocusSession(first.session.id, time.clock),
      InvalidSessionTransitionError,
    );

    // Cancel after 5 minutes
    time.advanceSeconds(300);
    const cancelled = await cancelFocusSession(first.session.id, time.clock);
    assert.equal(cancelled.outcome, 'cancelled');
    assert.equal(cancelled.session.actualDurationSeconds, 300);
    assert.equal(cancelled.session.rewardStatus, 'forfeited');

    // Terminal session cannot be resurrected or transitioned
    await assert.rejects(
      () => resumeFocusSession(first.session.id, time.clock),
      InvalidSessionTransitionError,
    );
    await assert.rejects(
      () =>
        updateFocusSessionState(getDatabase(), first.session.id, {
          status: 'running',
        }),
      InvalidSessionTransitionError,
    );

    // Start a second session; stale ID cannot mutate it
    const second = await startFocusSession(
      {
        durationMinutes: 15,
        categoryId: 'cat-work',
        plantCatalogId: 'plant-daisy',
      },
      time.clock,
    );
    await assert.rejects(
      () =>
        updateFocusSessionState(getDatabase(), 'stale_session_id', {
          status: 'paused',
        }),
      /not found/i,
    );

    // Direct stale check when active session belongs to a different ID
    await assert.rejects(
      () =>
        cancelFocusSession(first.session.id, time.clock),
      InvalidSessionTransitionError,
    );

    // Simulate expired running session -> pause/cancel reconciles as completed instead of forfeiting
    time.advanceSeconds(1200);
    const pauseAfterExpiry = await pauseFocusSession(second.session.id, time.clock);
    assert.equal(pauseAfterExpiry.outcome, 'completed');
    assert.equal(pauseAfterExpiry.session.status, 'completed');
    assert.equal(pauseAfterExpiry.session.actualDurationSeconds, 900);
  });

  it('restores running, paused, and expired sessions cleanly across simulated app restarts', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'focumori-p21-'));
    const dbFile = path.join(tempDir, 'focumori.db');

    try {
      const time = createControllableClock('2026-12-16T08:00:00.000Z');
      setPreferencesStorageAdapter(createMemoryPrefs());
      setDatabaseClientFactory(async () => createNodeSqliteClient(dbFile));

      // 1. Start running session & simulate restart mid-session
      assert.equal(await bootstrapApplication(time.clock), true);
      const started = await useFocusStore.getState().startSession(
        {
          durationMinutes: 25,
          categoryId: 'cat-reading',
          plantCatalogId: 'plant-sunflower',
        },
        time.clock,
      );

      await closeDatabase();
      resetAllStores();
      time.advanceSeconds(300);

      setPreferencesStorageAdapter(createMemoryPrefs());
      setDatabaseClientFactory(async () => createNodeSqliteClient(dbFile));
      assert.equal(await bootstrapApplication(time.clock), true);

      const restoredRunning = useFocusStore.getState().activeSession;
      assert.ok(restoredRunning);
      assert.equal(restoredRunning?.sessionId, started.session.id);
      assert.equal(restoredRunning?.status, 'running');

      // 2. Pause & simulate restart while paused
      await useFocusStore.getState().pauseSession(time.clock);
      await closeDatabase();
      resetAllStores();
      time.advanceSeconds(1800);

      setPreferencesStorageAdapter(createMemoryPrefs());
      setDatabaseClientFactory(async () => createNodeSqliteClient(dbFile));
      assert.equal(await bootstrapApplication(time.clock), true);

      const restoredPaused = useFocusStore.getState().activeSession;
      assert.equal(restoredPaused?.status, 'paused');
      assert.equal(restoredPaused?.actualDurationSeconds, 300);

      // 3. Resume, advance past expiration, & simulate restart -> auto-completes once
      await useFocusStore.getState().resumeSession(time.clock);
      await closeDatabase();
      resetAllStores();
      time.advanceSeconds(2000);

      setPreferencesStorageAdapter(createMemoryPrefs());
      setDatabaseClientFactory(async () => createNodeSqliteClient(dbFile));
      assert.equal(await bootstrapApplication(time.clock), true);

      assert.equal(useFocusStore.getState().activeSession, null);
      assert.equal(
        useFocusStore.getState().lastCompletedSession?.id,
        started.session.id,
      );
      assert.equal(
        useFocusStore.getState().lastCompletedSession?.actualDurationSeconds,
        1500,
      );

      const persisted = await getFocusSessionById(
        getDatabase(),
        started.session.id,
      );
      assert.equal(persisted?.status, 'completed');
    } finally {
      await closeDatabase();
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('handles backward/forward clock shifts, prevents negative remaining time, and maps plant growth stages', () => {
    const baseSession = {
      id: 'current' as const,
      sessionId: 'fs_clock_test',
      userId: 'default-user',
      categoryId: 'cat-study',
      title: null,
      focusMode: 'pomodoro' as const,
      sessionNote: null,
      notificationId: null,
      plannedDurationSeconds: 1000,
      actualDurationSeconds: 200,
      startedAt: '2026-12-16T10:00:00.000Z',
      expectedEndAt: '2026-12-16T10:13:20.000Z', // 800s left from 10:00:00
      pausedAt: null,
      status: 'running' as const,
      rewardStatus: 'pending' as const,
      plantCatalogId: 'plant-clover',
      userPlantId: null,
      updatedAt: '2026-12-16T10:00:00.000Z',
    };

    // Backward clock jump (system clock set 2 hours earlier) -> clamped to maxRemaining (800s)
    const backwardSnap = calculateFocusTimerSnapshot(
      baseSession,
      new Date('2026-12-16T08:00:00.000Z'),
    );
    assert.equal(backwardSnap.remainingSeconds, 800);
    assert.equal(backwardSnap.elapsedSeconds, 200);
    assert.equal(backwardSnap.isExpired, false);

    // Forward clock jump (system clock set 3 hours later) -> clamped to 0 remaining, logical completedAt preserved
    const forwardSnap = calculateFocusTimerSnapshot(
      baseSession,
      new Date('2026-12-16T13:00:00.000Z'),
    );
    assert.equal(forwardSnap.remainingSeconds, 0);
    assert.equal(forwardSnap.elapsedSeconds, 1000);
    assert.equal(forwardSnap.isExpired, true);
    assert.equal(forwardSnap.logicalCompletedAt, '2026-12-16T10:13:20.000Z');

    // Growth stage mapping: 0-24% -> 1, 25-49% -> 2, 50-99% -> 3, 100% -> 4
    assert.equal(calculatePlantGrowthStage(0), 1);
    assert.equal(calculatePlantGrowthStage(0.24), 1);
    assert.equal(calculatePlantGrowthStage(0.25), 2);
    assert.equal(calculatePlantGrowthStage(0.49), 2);
    assert.equal(calculatePlantGrowthStage(0.5), 3);
    assert.equal(calculatePlantGrowthStage(0.99), 3);
    assert.equal(calculatePlantGrowthStage(1), 4);
  });

  it('keeps Zustand consistent on simulated DB failure, isolates break timers, and keeps stats accurate', async () => {
    setPreferencesStorageAdapter(createMemoryPrefs());
    const realDb = createNodeSqliteClient(':memory:');
    let failNextRun = false;

    const wrappedDb: DatabaseClient = {
      execAsync: (sql) => realDb.execAsync(sql),
      getFirstAsync: (sql, ...params) => realDb.getFirstAsync(sql, ...params),
      getAllAsync: (sql, ...params) => realDb.getAllAsync(sql, ...params),
      withTransactionAsync: (task) => realDb.withTransactionAsync(task),
      closeAsync: () => realDb.closeAsync(),
      runAsync: async (sql, ...params) => {
        if (failNextRun && sql.includes('INSERT INTO focus_sessions')) {
          failNextRun = false;
          throw new Error('Simulated disk full error');
        }
        return realDb.runAsync(sql, ...params);
      },
    };

    setDatabaseClientFactory(async () => wrappedDb);
    const time = createControllableClock('2026-12-16T10:00:00.000Z');
    assert.equal(await bootstrapApplication(time.clock), true);

    // Simulated persistence failure leaves store idle and error recoverable
    failNextRun = true;
    await assert.rejects(
      () =>
        useFocusStore.getState().startSession(
          {
            durationMinutes: 25,
            categoryId: 'cat-study',
            plantCatalogId: 'plant-clover',
          },
          time.clock,
        ),
      /Simulated disk full error/,
    );
    assert.equal(useFocusStore.getState().activeSession, null);
    assert.equal(useFocusStore.getState().isOperating, false);
    assert.ok(useFocusStore.getState().operationError);

    // Run a break timer -> must not create focus sessions or affect stats
    useFocusStore.getState().startBreak('short', 300, time.clock);
    const activeBreak = useFocusStore.getState().activeBreak;
    assert.ok(activeBreak);
    time.advanceSeconds(120);
    if (activeBreak) {
      const breakSnap = calculateBreakTimerSnapshot(activeBreak, time.now());
      assert.equal(breakSnap.remainingSeconds, 180);
    }
    useFocusStore.getState().completeBreak();
    assert.equal(useFocusStore.getState().activeBreak, null);

    // Complete 1 session (15m) and cancel 1 session (10m)
    await useFocusStore.getState().startSession(
      {
        durationMinutes: 15,
        categoryId: 'cat-study',
        plantCatalogId: 'plant-clover',
      },
      time.clock,
    );
    time.advanceSeconds(900);
    await useFocusStore.getState().reconcileActiveSession(time.clock);

    await useFocusStore.getState().startSession(
      {
        durationMinutes: 25,
        categoryId: 'cat-work',
        plantCatalogId: 'plant-daisy',
      },
      time.clock,
    );
    time.advanceSeconds(600);
    await useFocusStore.getState().cancelSession(time.clock);

    const summary = await getCompletedFocusSummary(
      getDatabase(),
      '2026-12-16T00:00:00.000Z',
    );
    assert.equal(summary.totalCompletedCount, 1);
    assert.equal(summary.todayCompletedSeconds, 900);

    const stats = computeStatistics(
      useFocusStore.getState().sessions,
      'today',
      3600,
      time.now(),
    );
    assert.equal(stats.completedSessionCount, 1);
    assert.equal(stats.totalFocusedSeconds, 900);
  });

  it('rejects stale active session ID directly at repository boundary', async () => {
    setPreferencesStorageAdapter(createMemoryPrefs());
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    const time = createControllableClock('2026-12-16T10:00:00.000Z');
    assert.equal(await bootstrapApplication(time.clock), true);

    const db = getDatabase();
    const s1 = await startFocusSession(
      {
        durationMinutes: 15,
        categoryId: 'cat-study',
        plantCatalogId: 'plant-clover',
      },
      time.clock,
      db,
    );

    // Manually insert an orphaned non-active running row to simulate stale ID
    await db.runAsync(
      `INSERT INTO focus_sessions (
        id, user_id, planned_duration_seconds, actual_duration_seconds,
        started_at, expected_end_at, status, reward_status, created_at, updated_at
      ) VALUES ('fs_stale', 'default-user', 900, 0, ?, ?, 'running', 'pending', ?, ?)`,
      time.now().toISOString(),
      time.now().toISOString(),
      time.now().toISOString(),
      time.now().toISOString(),
    );

    await assert.rejects(
      () => pauseFocusSession('fs_stale', time.clock, db),
      StaleSessionError,
    );
    // Original active session remains intact
    const active = await getActiveFocusSession(db);
    assert.equal(active?.sessionId, s1.session.id);
  });
});
