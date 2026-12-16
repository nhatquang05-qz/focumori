import {
  createFocusSession,
  getActiveFocusSession,
  getDatabase,
  getDailyGoal,
  getFocusCategories,
  getFocusSessionCount,
  getFocusSessions,
  updateFocusSessionState,
  upsertDailyGoalProgress,
  type CreateFocusSessionInput,
  type DatabaseClient,
  type UpdateFocusSessionInput,
} from '../../database';
import type {
  ActiveFocusSession,
  DailyGoal,
  FocusCategory,
  FocusSession,
} from '../../types';

export async function readFocusCategories(
  db: DatabaseClient = getDatabase(),
): Promise<FocusCategory[]> {
  return getFocusCategories(db);
}

export async function readFocusSessions(
  limit: number = 50,
  db: DatabaseClient = getDatabase(),
): Promise<FocusSession[]> {
  return getFocusSessions(db, limit);
}

export async function readFocusSessionCount(
  db: DatabaseClient = getDatabase(),
): Promise<number> {
  return getFocusSessionCount(db);
}

export async function readActiveFocusSession(
  db: DatabaseClient = getDatabase(),
): Promise<ActiveFocusSession | null> {
  return getActiveFocusSession(db);
}

export async function startOrRecordFocusSession(
  input: CreateFocusSessionInput,
  db: DatabaseClient = getDatabase(),
): Promise<FocusSession> {
  return createFocusSession(db, input);
}

export async function transitionFocusSession(
  sessionId: string,
  patch: UpdateFocusSessionInput,
  db: DatabaseClient = getDatabase(),
): Promise<FocusSession> {
  return updateFocusSessionState(db, sessionId, patch);
}

export async function readDailyGoal(
  goalDate: string,
  db: DatabaseClient = getDatabase(),
): Promise<DailyGoal | null> {
  return getDailyGoal(db, goalDate);
}

export async function recordDailyGoalProgress(
  goalDate: string,
  addSeconds: number,
  targetSeconds: number,
  db: DatabaseClient = getDatabase(),
): Promise<DailyGoal> {
  return upsertDailyGoalProgress(db, goalDate, addSeconds, targetSeconds);
}
