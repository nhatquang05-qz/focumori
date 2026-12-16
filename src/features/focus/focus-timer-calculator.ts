import type { ActiveFocusSession } from '@/types';

import type {
  BreakTimerSnapshot,
  BreakTimerState,
  FocusTimerSnapshot,
  PlantGrowthStage,
} from './focus-timer-types';

const STOPWATCH_GROWTH_CYCLE_SECONDS = 25 * 60;

function parseTimestampMs(iso: string | null | undefined): number | null {
  if (!iso) {
    return null;
  }
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

export function calculatePlantGrowthStage(progress: number): PlantGrowthStage {
  const clamped = Math.max(
    0,
    Math.min(1, Number.isFinite(progress) ? progress : 0),
  );
  if (clamped >= 1) {
    return 4;
  }
  if (clamped >= 0.5) {
    return 3;
  }
  if (clamped >= 0.25) {
    return 2;
  }
  return 1;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function calculateFocusTimerSnapshot(
  session: ActiveFocusSession | null,
  now: Date,
  fallbackPlannedSeconds: number = 1500,
): FocusTimerSnapshot {
  if (!session) {
    const planned = Math.max(1, Math.floor(fallbackPlannedSeconds));
    return {
      status: 'idle',
      focusMode: 'pomodoro',
      plannedDurationSeconds: planned,
      elapsedSeconds: 0,
      remainingSeconds: planned,
      progress: 0,
      growthStage: 1,
      isExpired: false,
      logicalCompletedAt: null,
    };
  }

  const focusMode = session.focusMode ?? 'pomodoro';

  // Stopwatch mode: counts up from updatedAt (resume point) + persisted actualDurationSeconds.
  if (focusMode === 'stopwatch') {
    const persistedActual = Math.max(0, Math.floor(session.actualDurationSeconds));
    if (session.status === 'paused') {
      const progress = Math.min(1, persistedActual / STOPWATCH_GROWTH_CYCLE_SECONDS);
      return {
        status: 'paused',
        focusMode: 'stopwatch',
        plannedDurationSeconds: session.plannedDurationSeconds,
        elapsedSeconds: persistedActual,
        remainingSeconds: 0,
        progress,
        growthStage: calculatePlantGrowthStage(progress),
        isExpired: false,
        logicalCompletedAt: null,
      };
    }

    const segmentStartMs =
      parseTimestampMs(session.updatedAt) ?? parseTimestampMs(session.startedAt);
    const deltaSeconds =
      segmentStartMs !== null
        ? Math.max(0, Math.floor((now.getTime() - segmentStartMs) / 1000))
        : 0;
    const elapsedSeconds = persistedActual + deltaSeconds;
    const progress = Math.min(1, elapsedSeconds / STOPWATCH_GROWTH_CYCLE_SECONDS);

    return {
      status: 'running',
      focusMode: 'stopwatch',
      plannedDurationSeconds: session.plannedDurationSeconds,
      elapsedSeconds,
      remainingSeconds: 0,
      progress,
      growthStage: calculatePlantGrowthStage(progress),
      isExpired: false,
      logicalCompletedAt: null,
    };
  }

  const planned = Math.max(1, Math.floor(session.plannedDurationSeconds));
  const persistedActual = Math.max(
    0,
    Math.min(planned, Math.floor(session.actualDurationSeconds)),
  );

  if (session.status === 'paused') {
    const remaining = Math.max(0, planned - persistedActual);
    const progress = Math.max(0, Math.min(1, persistedActual / planned));
    return {
      status: 'paused',
      focusMode,
      plannedDurationSeconds: planned,
      elapsedSeconds: persistedActual,
      remainingSeconds: remaining,
      progress,
      growthStage: calculatePlantGrowthStage(progress),
      isExpired: false,
      logicalCompletedAt: null,
    };
  }

  const nowMs = now.getTime();
  const expectedEndMs = parseTimestampMs(session.expectedEndAt);
  const startedMs = parseTimestampMs(session.startedAt);

  if (expectedEndMs === null) {
    const remaining = Math.max(0, planned - persistedActual);
    const progress = Math.max(0, Math.min(1, persistedActual / planned));
    return {
      status: 'running',
      focusMode,
      plannedDurationSeconds: planned,
      elapsedSeconds: persistedActual,
      remainingSeconds: remaining,
      progress,
      growthStage: calculatePlantGrowthStage(progress),
      isExpired: remaining === 0,
      logicalCompletedAt: remaining === 0 ? now.toISOString() : null,
    };
  }

  const rawRemainingMs = expectedEndMs - nowMs;
  const maxRemainingSeconds = Math.max(0, planned - persistedActual);
  const clampedRemainingSeconds = Math.max(
    0,
    Math.min(maxRemainingSeconds, Math.ceil(rawRemainingMs / 1000)),
  );

  const isExpired = rawRemainingMs <= 0 || clampedRemainingSeconds === 0;
  const elapsedSeconds = isExpired
    ? planned
    : Math.max(
        persistedActual,
        Math.min(planned, planned - clampedRemainingSeconds),
      );
  const progress = isExpired
    ? 1
    : Math.max(0, Math.min(1, elapsedSeconds / planned));

  const logicalCompletedAt = isExpired
    ? startedMs !== null && expectedEndMs < startedMs
      ? new Date(startedMs + planned * 1000).toISOString()
      : new Date(expectedEndMs).toISOString()
    : null;

  return {
    status: 'running',
    focusMode,
    plannedDurationSeconds: planned,
    elapsedSeconds,
    remainingSeconds: isExpired ? 0 : clampedRemainingSeconds,
    progress,
    growthStage: calculatePlantGrowthStage(progress),
    isExpired,
    logicalCompletedAt,
  };
}

export function calculateResumeExpectedEndAt(
  session: ActiveFocusSession,
  now: Date,
): string {
  if (session.focusMode === 'stopwatch') {
    return new Date(now.getTime() + 180 * 60 * 1000).toISOString();
  }
  const planned = Math.max(1, Math.floor(session.plannedDurationSeconds));
  const persistedActual = Math.max(
    0,
    Math.min(planned, Math.floor(session.actualDurationSeconds)),
  );
  const remainingSeconds = Math.max(0, planned - persistedActual);
  return new Date(now.getTime() + remainingSeconds * 1000).toISOString();
}

export function calculateBreakTimerSnapshot(
  activeBreak: BreakTimerState,
  now: Date,
): BreakTimerSnapshot {
  const planned = Math.max(1, Math.floor(activeBreak.plannedDurationSeconds));
  const expectedEndMs = parseTimestampMs(activeBreak.expectedEndAt);
  if (expectedEndMs === null) {
    return {
      kind: activeBreak.kind,
      plannedDurationSeconds: planned,
      remainingSeconds: 0,
      progress: 1,
      isExpired: true,
    };
  }

  const rawRemainingMs = expectedEndMs - now.getTime();
  const remainingSeconds = Math.max(
    0,
    Math.min(planned, Math.ceil(rawRemainingMs / 1000)),
  );
  const isExpired = rawRemainingMs <= 0 || remainingSeconds === 0;
  const elapsed = planned - remainingSeconds;
  const progress = isExpired ? 1 : Math.max(0, Math.min(1, elapsed / planned));

  return {
    kind: activeBreak.kind,
    plannedDurationSeconds: planned,
    remainingSeconds: isExpired ? 0 : remainingSeconds,
    progress,
    isExpired,
  };
}
