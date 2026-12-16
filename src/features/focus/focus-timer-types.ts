import type {
  ActiveFocusSession,
  FocusMode,
  FocusSession,
  RewardReceipt,
} from '@/types';

export type Clock = () => Date;

export const systemClock: Clock = () => new Date();

export type PlantGrowthStage = 1 | 2 | 3 | 4;

export type BreakKind = 'short' | 'long';

export interface FocusTimerSnapshot {
  status: 'idle' | 'running' | 'paused';
  focusMode: FocusMode;
  plannedDurationSeconds: number;
  elapsedSeconds: number;
  remainingSeconds: number;
  progress: number;
  growthStage: PlantGrowthStage;
  isExpired: boolean;
  logicalCompletedAt: string | null;
}

export interface BreakTimerState {
  kind: BreakKind;
  plannedDurationSeconds: number;
  startedAt: string;
  expectedEndAt: string;
}

export interface BreakTimerSnapshot {
  kind: BreakKind;
  plannedDurationSeconds: number;
  remainingSeconds: number;
  progress: number;
  isExpired: boolean;
}

export interface StartFocusSessionInput {
  durationMinutes: number;
  focusMode?: FocusMode;
  categoryId: string | null;
  plantCatalogId: string | null;
  title?: string | null;
  sessionNote?: string | null;
  userId?: string;
}

export interface ReconcileResult {
  action: 'none' | 'restored' | 'completed';
  activeSession: ActiveFocusSession | null;
  completedSession: FocusSession | null;
  rewardReceipt: RewardReceipt | null;
}

export interface SessionActionResult {
  outcome: 'started' | 'paused' | 'resumed' | 'completed' | 'cancelled';
  session: FocusSession;
  activeSession: ActiveFocusSession | null;
  rewardReceipt?: RewardReceipt | null;
}

export class InvalidFocusDurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidFocusDurationError';
  }
}

export class ActiveSessionExistsError extends Error {
  readonly existingSessionId: string;

  constructor(existingSessionId: string) {
    super(
      `An active focus session ("${existingSessionId}") is already in progress.`,
    );
    this.name = 'ActiveSessionExistsError';
    this.existingSessionId = existingSessionId;
  }
}

export class InvalidSessionTransitionError extends Error {
  readonly fromStatus: string;
  readonly toStatus: string;

  constructor(fromStatus: string, toStatus: string) {
    super(
      `Invalid focus session transition from "${fromStatus}" to "${toStatus}".`,
    );
    this.name = 'InvalidSessionTransitionError';
    this.fromStatus = fromStatus;
    this.toStatus = toStatus;
  }
}

export class StaleSessionError extends Error {
  readonly expectedSessionId: string;
  readonly actualSessionId: string | null;

  constructor(expectedSessionId: string, actualSessionId: string | null) {
    super(
      `Stale focus session operation for "${expectedSessionId}" (active: "${actualSessionId ?? 'none'}").`,
    );
    this.name = 'StaleSessionError';
    this.expectedSessionId = expectedSessionId;
    this.actualSessionId = actualSessionId;
  }
}

export class SessionNotFoundError extends Error {
  readonly sessionId: string;

  constructor(sessionId: string) {
    super(`Focus session "${sessionId}" was not found.`);
    this.name = 'SessionNotFoundError';
    this.sessionId = sessionId;
  }
}
