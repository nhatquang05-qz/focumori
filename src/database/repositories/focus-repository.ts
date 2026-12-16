import {
  ActiveSessionExistsError,
  InvalidSessionTransitionError,
  SessionNotFoundError,
  StaleSessionError,
} from '../../features/focus/focus-timer-types';
import type {
  ActiveFocusSession,
  DailyGoal,
  FocusCategory,
  FocusMode,
  FocusSession,
  FocusSessionStatus,
  RewardStatus,
} from '../../types';
import { createId, nowIso } from '../../utils/id';
import { runInTransaction } from '../client';
import { DEFAULT_USER_ID } from '../seed';
import type { DatabaseClient } from '../types';

interface FocusCategoryRow {
  id: string;
  slug: string;
  label_key: string;
  color_hex: string | null;
  icon_name: string | null;
  sort_order: number;
  is_default: number;
  is_archived: number;
  created_at: string;
  updated_at: string;
}

interface FocusSessionRow {
  id: string;
  user_id: string;
  category_id: string | null;
  title: string | null;
  focus_mode: FocusMode | null;
  session_note: string | null;
  planned_duration_seconds: number;
  actual_duration_seconds: number;
  started_at: string;
  expected_end_at: string;
  completed_at: string | null;
  status: FocusSessionStatus;
  reward_status: RewardStatus;
  plant_catalog_id: string | null;
  user_plant_id: string | null;
  created_at: string;
  updated_at: string;
}

interface ActiveFocusSessionRow {
  id: 'current';
  session_id: string;
  user_id: string;
  category_id: string | null;
  title: string | null;
  focus_mode: FocusMode | null;
  session_note: string | null;
  notification_id: string | null;
  planned_duration_seconds: number;
  actual_duration_seconds: number;
  started_at: string;
  expected_end_at: string;
  paused_at: string | null;
  status: FocusSessionStatus;
  reward_status: RewardStatus;
  plant_catalog_id: string | null;
  user_plant_id: string | null;
  updated_at: string;
}

interface DailyGoalRow {
  id: string;
  user_id: string;
  goal_date: string;
  target_seconds: number;
  completed_seconds: number;
  achieved_at: string | null;
  created_at: string;
  updated_at: string;
}

const ALLOWED_TRANSITIONS: Record<
  FocusSessionStatus,
  readonly FocusSessionStatus[]
> = {
  idle: ['running', 'cancelled'],
  running: ['paused', 'completed', 'cancelled'],
  paused: ['running', 'cancelled'],
  completed: [],
  cancelled: [],
};

function mapCategory(row: FocusCategoryRow): FocusCategory {
  return {
    id: row.id,
    slug: row.slug,
    labelKey: row.label_key,
    colorHex: row.color_hex,
    iconName: row.icon_name,
    sortOrder: row.sort_order,
    isDefault: row.is_default === 1,
    isArchived: row.is_archived === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSession(row: FocusSessionRow): FocusSession {
  return {
    id: row.id,
    userId: row.user_id,
    categoryId: row.category_id,
    title: row.title,
    focusMode: row.focus_mode ?? 'pomodoro',
    sessionNote: row.session_note ?? null,
    plannedDurationSeconds: row.planned_duration_seconds,
    actualDurationSeconds: row.actual_duration_seconds,
    startedAt: row.started_at,
    expectedEndAt: row.expected_end_at,
    completedAt: row.completed_at,
    status: row.status,
    rewardStatus: row.reward_status,
    plantCatalogId: row.plant_catalog_id,
    userPlantId: row.user_plant_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapActiveSession(row: ActiveFocusSessionRow): ActiveFocusSession {
  return {
    id: row.id,
    sessionId: row.session_id,
    userId: row.user_id,
    categoryId: row.category_id,
    title: row.title,
    focusMode: row.focus_mode ?? 'pomodoro',
    sessionNote: row.session_note ?? null,
    notificationId: row.notification_id ?? null,
    plannedDurationSeconds: row.planned_duration_seconds,
    actualDurationSeconds: row.actual_duration_seconds,
    startedAt: row.started_at,
    expectedEndAt: row.expected_end_at,
    pausedAt: row.paused_at,
    status: row.status,
    rewardStatus: row.reward_status,
    plantCatalogId: row.plant_catalog_id,
    userPlantId: row.user_plant_id,
    updatedAt: row.updated_at,
  };
}

function mapDailyGoal(row: DailyGoalRow): DailyGoal {
  return {
    id: row.id,
    userId: row.user_id,
    goalDate: row.goal_date,
    targetSeconds: row.target_seconds,
    completedSeconds: row.completed_seconds,
    achievedAt: row.achieved_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getFocusCategories(
  db: DatabaseClient,
  includeArchived: boolean = false,
): Promise<FocusCategory[]> {
  const rows = includeArchived
    ? await db.getAllAsync<FocusCategoryRow>(
        'SELECT * FROM focus_categories ORDER BY is_archived ASC, sort_order ASC',
      )
    : await db.getAllAsync<FocusCategoryRow>(
        'SELECT * FROM focus_categories WHERE is_archived = 0 ORDER BY sort_order ASC',
      );
  return rows.map(mapCategory);
}

export async function createFocusCategory(
  db: DatabaseClient,
  input: {
    name: string;
    colorHex?: string | null;
    iconName?: string | null;
  },
): Promise<FocusCategory> {
  const trimmed = input.name.trim();
  if (!trimmed) {
    throw new Error('Category name cannot be empty.');
  }
  const timestamp = nowIso();
  const id = createId('cat');
  const slug = `${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}-${Date.now().toString(36).slice(-4)}`;
  const maxOrderRow = await db.getFirstAsync<{ maxOrder: number | null }>(
    'SELECT MAX(sort_order) AS maxOrder FROM focus_categories',
  );
  const sortOrder = (maxOrderRow?.maxOrder ?? 5) + 1;

  await db.runAsync(
    `INSERT INTO focus_categories (
      id, slug, label_key, color_hex, icon_name, sort_order,
      is_default, is_archived, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, ?)`,
    id,
    slug,
    trimmed,
    input.colorHex ?? '#355E3B',
    input.iconName ?? 'leaf',
    sortOrder,
    timestamp,
    timestamp,
  );

  return {
    id,
    slug,
    labelKey: trimmed,
    colorHex: input.colorHex ?? '#355E3B',
    iconName: input.iconName ?? 'leaf',
    sortOrder,
    isDefault: false,
    isArchived: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export async function renameFocusCategory(
  db: DatabaseClient,
  categoryId: string,
  newName: string,
  colorHex?: string | null,
): Promise<FocusCategory> {
  const trimmed = newName.trim();
  if (!trimmed) {
    throw new Error('Category name cannot be empty.');
  }
  const existing = await db.getFirstAsync<FocusCategoryRow>(
    'SELECT * FROM focus_categories WHERE id = ?',
    categoryId,
  );
  if (!existing) {
    throw new Error(`Focus category "${categoryId}" not found.`);
  }
  if (existing.is_default === 1) {
    throw new Error('Default categories cannot be renamed.');
  }
  const timestamp = nowIso();
  const nextColor = colorHex !== undefined ? colorHex : existing.color_hex;
  await db.runAsync(
    'UPDATE focus_categories SET label_key = ?, color_hex = ?, updated_at = ? WHERE id = ?',
    trimmed,
    nextColor,
    timestamp,
    categoryId,
  );
  return mapCategory({
    ...existing,
    label_key: trimmed,
    color_hex: nextColor,
    updated_at: timestamp,
  });
}

export async function setFocusCategoryArchived(
  db: DatabaseClient,
  categoryId: string,
  archived: boolean,
): Promise<void> {
  const existing = await db.getFirstAsync<FocusCategoryRow>(
    'SELECT * FROM focus_categories WHERE id = ?',
    categoryId,
  );
  if (!existing) {
    throw new Error(`Focus category "${categoryId}" not found.`);
  }
  if (existing.is_default === 1 && archived) {
    throw new Error('Default categories cannot be archived.');
  }
  await db.runAsync(
    'UPDATE focus_categories SET is_archived = ?, updated_at = ? WHERE id = ?',
    archived ? 1 : 0,
    nowIso(),
    categoryId,
  );
}

export async function getFocusSessionById(
  db: DatabaseClient,
  sessionId: string,
): Promise<FocusSession | null> {
  const row = await db.getFirstAsync<FocusSessionRow>(
    'SELECT * FROM focus_sessions WHERE id = ?',
    sessionId,
  );
  return row ? mapSession(row) : null;
}

export async function getFocusSessions(
  db: DatabaseClient,
  limit: number = 50,
  userId: string = DEFAULT_USER_ID,
): Promise<FocusSession[]> {
  const rows = await db.getAllAsync<FocusSessionRow>(
    `SELECT * FROM focus_sessions
     WHERE user_id = ?
     ORDER BY started_at DESC, rowid DESC
     LIMIT ?`,
    userId,
    limit,
  );
  return rows.map(mapSession);
}

export async function getFocusSessionsPaginated(
  db: DatabaseClient,
  options: {
    limit?: number;
    offset?: number;
    categoryId?: string | null;
    status?: 'completed' | 'cancelled' | 'all';
    sinceIso?: string | null;
    userId?: string;
  } = {},
): Promise<FocusSession[]> {
  const userId = options.userId ?? DEFAULT_USER_ID;
  const limit = options.limit ?? 30;
  const offset = options.offset ?? 0;
  const conditions: string[] = ['user_id = ?'];
  const params: (string | number)[] = [userId];

  if (options.status && options.status !== 'all') {
    conditions.push('status = ?');
    params.push(options.status);
  }
  if (options.categoryId) {
    conditions.push('category_id = ?');
    params.push(options.categoryId);
  }
  if (options.sinceIso) {
    conditions.push('COALESCE(completed_at, started_at) >= ?');
    params.push(options.sinceIso);
  }

  params.push(limit, offset);
  const rows = await db.getAllAsync<FocusSessionRow>(
    `SELECT * FROM focus_sessions
     WHERE ${conditions.join(' AND ')}
     ORDER BY started_at DESC, rowid DESC
     LIMIT ? OFFSET ?`,
    ...params,
  );
  return rows.map(mapSession);
}

export async function getAllCompletedFocusSessions(
  db: DatabaseClient,
  userId: string = DEFAULT_USER_ID,
): Promise<FocusSession[]> {
  const rows = await db.getAllAsync<FocusSessionRow>(
    `SELECT * FROM focus_sessions
     WHERE user_id = ? AND status = 'completed'
     ORDER BY COALESCE(completed_at, started_at) DESC, rowid DESC`,
    userId,
  );
  return rows.map(mapSession);
}

export async function getPendingRewardCompletedSessions(
  db: DatabaseClient,
  userId: string = DEFAULT_USER_ID,
): Promise<FocusSession[]> {
  const rows = await db.getAllAsync<FocusSessionRow>(
    `SELECT * FROM focus_sessions
     WHERE user_id = ?
       AND status = 'completed'
       AND reward_status = 'pending'
     ORDER BY COALESCE(completed_at, started_at) ASC`,
    userId,
  );
  return rows.map(mapSession);
}

export async function getFocusSessionsSince(
  db: DatabaseClient,
  sinceIso: string,
  userId: string = DEFAULT_USER_ID,
): Promise<FocusSession[]> {
  const rows = await db.getAllAsync<FocusSessionRow>(
    `SELECT * FROM focus_sessions
     WHERE user_id = ?
       AND COALESCE(completed_at, started_at) >= ?
     ORDER BY started_at DESC, rowid DESC`,
    userId,
    sinceIso,
  );
  return rows.map(mapSession);
}

export interface CompletedFocusSummary {
  totalCompletedCount: number;
  totalCompletedSeconds: number;
  todayCompletedSeconds: number;
}

export async function getCompletedFocusSummary(
  db: DatabaseClient,
  todayStartIso: string,
  userId: string = DEFAULT_USER_ID,
  nowIsoCutoff?: string,
): Promise<CompletedFocusSummary> {
  const cutoff = nowIsoCutoff ?? new Date().toISOString();
  const totalRow = await db.getFirstAsync<{
    count: number;
    seconds: number | null;
  }>(
    `SELECT COUNT(*) AS count, SUM(actual_duration_seconds) AS seconds
     FROM focus_sessions
     WHERE user_id = ?
       AND status = 'completed'
       AND COALESCE(completed_at, started_at) <= ?`,
    userId,
    cutoff,
  );

  const todayRow = await db.getFirstAsync<{ seconds: number | null }>(
    `SELECT SUM(actual_duration_seconds) AS seconds
     FROM focus_sessions
     WHERE user_id = ?
       AND status = 'completed'
       AND COALESCE(completed_at, started_at) >= ?
       AND COALESCE(completed_at, started_at) <= ?`,
    userId,
    todayStartIso,
    cutoff,
  );

  return {
    totalCompletedCount: totalRow?.count ?? 0,
    totalCompletedSeconds: totalRow?.seconds ?? 0,
    todayCompletedSeconds: todayRow?.seconds ?? 0,
  };
}

export async function getFocusSessionCount(
  db: DatabaseClient,
  userId: string = DEFAULT_USER_ID,
): Promise<number> {
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM focus_sessions WHERE user_id = ?',
    userId,
  );
  return row?.count ?? 0;
}

export async function getActiveFocusSession(
  db: DatabaseClient,
): Promise<ActiveFocusSession | null> {
  const row = await db.getFirstAsync<ActiveFocusSessionRow>(
    "SELECT * FROM active_focus_session WHERE id = 'current'",
  );
  return row ? mapActiveSession(row) : null;
}

export async function updateActiveSessionNotificationId(
  db: DatabaseClient,
  sessionId: string,
  notificationId: string | null,
): Promise<void> {
  await db.runAsync(
    "UPDATE active_focus_session SET notification_id = ? WHERE id = 'current' AND session_id = ?",
    notificationId,
    sessionId,
  );
}

export interface CreateFocusSessionInput {
  id?: string;
  userId?: string;
  categoryId?: string | null;
  title?: string | null;
  focusMode?: FocusMode;
  sessionNote?: string | null;
  notificationId?: string | null;
  plannedDurationSeconds: number;
  actualDurationSeconds?: number;
  startedAt?: string;
  expectedEndAt?: string;
  status?: FocusSessionStatus;
  rewardStatus?: RewardStatus;
  plantCatalogId?: string | null;
  userPlantId?: string | null;
}

export async function createFocusSession(
  db: DatabaseClient,
  input: CreateFocusSessionInput,
): Promise<FocusSession> {
  if (
    !Number.isInteger(input.plannedDurationSeconds) ||
    input.plannedDurationSeconds <= 0
  ) {
    throw new Error('plannedDurationSeconds must be a positive integer.');
  }

  const timestamp = input.startedAt ?? nowIso();
  const startedAt = input.startedAt ?? timestamp;
  const expectedEndAt =
    input.expectedEndAt ??
    new Date(
      new Date(startedAt).getTime() + input.plannedDurationSeconds * 1000,
    ).toISOString();
  const status: FocusSessionStatus = input.status ?? 'running';
  const focusMode: FocusMode = input.focusMode ?? 'pomodoro';
  const rewardStatus: RewardStatus = input.rewardStatus ?? 'pending';
  const actualDurationSeconds = input.actualDurationSeconds ?? 0;
  const sessionId = input.id ?? createId('fs');
  const userId = input.userId ?? DEFAULT_USER_ID;

  const isActiveStatus =
    status === 'running' || status === 'paused' || status === 'idle';

  return runInTransaction(db, async () => {
    if (isActiveStatus) {
      const existingActive = await db.getFirstAsync<{ session_id: string }>(
        "SELECT session_id FROM active_focus_session WHERE id = 'current'",
      );
      if (existingActive) {
        throw new ActiveSessionExistsError(existingActive.session_id);
      }
    }

    await db.runAsync(
      `INSERT INTO focus_sessions (
        id, user_id, category_id, title, focus_mode, session_note,
        planned_duration_seconds, actual_duration_seconds, started_at,
        expected_end_at, completed_at, status, reward_status,
        plant_catalog_id, user_plant_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      sessionId,
      userId,
      input.categoryId ?? null,
      input.title ?? null,
      focusMode,
      input.sessionNote ?? null,
      input.plannedDurationSeconds,
      actualDurationSeconds,
      startedAt,
      expectedEndAt,
      status === 'completed' ? timestamp : null,
      status,
      rewardStatus,
      input.plantCatalogId ?? null,
      input.userPlantId ?? null,
      timestamp,
      timestamp,
    );

    if (isActiveStatus) {
      await db.runAsync(
        `INSERT INTO active_focus_session (
          id, session_id, user_id, category_id, title, focus_mode,
          session_note, notification_id, planned_duration_seconds,
          actual_duration_seconds, started_at, expected_end_at, paused_at,
          status, reward_status, plant_catalog_id, user_plant_id, updated_at
        ) VALUES ('current', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        sessionId,
        userId,
        input.categoryId ?? null,
        input.title ?? null,
        focusMode,
        input.sessionNote ?? null,
        input.notificationId ?? null,
        input.plannedDurationSeconds,
        actualDurationSeconds,
        startedAt,
        expectedEndAt,
        status === 'paused' ? timestamp : null,
        status,
        rewardStatus,
        input.plantCatalogId ?? null,
        input.userPlantId ?? null,
        timestamp,
      );
    }

    return {
      id: sessionId,
      userId,
      categoryId: input.categoryId ?? null,
      title: input.title ?? null,
      focusMode,
      sessionNote: input.sessionNote ?? null,
      plannedDurationSeconds: input.plannedDurationSeconds,
      actualDurationSeconds,
      startedAt,
      expectedEndAt,
      completedAt: status === 'completed' ? timestamp : null,
      status,
      rewardStatus,
      plantCatalogId: input.plantCatalogId ?? null,
      userPlantId: input.userPlantId ?? null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  });
}

export interface UpdateFocusSessionInput {
  status?: FocusSessionStatus;
  actualDurationSeconds?: number;
  expectedEndAt?: string;
  completedAt?: string | null;
  pausedAt?: string | null;
  rewardStatus?: RewardStatus;
  notificationId?: string | null;
  updatedAt?: string;
}

export async function updateFocusSessionState(
  db: DatabaseClient,
  sessionId: string,
  patch: UpdateFocusSessionInput,
): Promise<FocusSession> {
  return runInTransaction(db, async () => {
    const existingRow = await db.getFirstAsync<FocusSessionRow>(
      'SELECT * FROM focus_sessions WHERE id = ?',
      sessionId,
    );
    if (!existingRow) {
      throw new SessionNotFoundError(sessionId);
    }

    const existing = mapSession(existingRow);
    const nextStatus = patch.status ?? existing.status;

    if (existing.status === 'completed' || existing.status === 'cancelled') {
      throw new InvalidSessionTransitionError(existing.status, nextStatus);
    }

    if (
      patch.status !== undefined &&
      patch.status !== existing.status &&
      !ALLOWED_TRANSITIONS[existing.status].includes(patch.status)
    ) {
      throw new InvalidSessionTransitionError(existing.status, patch.status);
    }

    const activeRow = await db.getFirstAsync<{ session_id: string }>(
      "SELECT session_id FROM active_focus_session WHERE id = 'current'",
    );
    if (!activeRow || activeRow.session_id !== sessionId) {
      throw new StaleSessionError(sessionId, activeRow?.session_id ?? null);
    }

    const timestamp = patch.updatedAt ?? nowIso();
    const rawActual = Math.max(
      0,
      Math.floor(patch.actualDurationSeconds ?? existing.actualDurationSeconds),
    );
    // Stopwatch sessions can accumulate beyond initial placeholder planned duration.
    const clampedActual =
      existing.focusMode === 'stopwatch'
        ? rawActual
        : Math.min(existing.plannedDurationSeconds, rawActual);
    const nextExpectedEnd = patch.expectedEndAt ?? existing.expectedEndAt;
    const nextRewardStatus = patch.rewardStatus ?? existing.rewardStatus;
    const nextCompletedAt =
      patch.completedAt !== undefined
        ? patch.completedAt
        : nextStatus === 'completed'
          ? timestamp
          : existing.completedAt;

    await db.runAsync(
      `UPDATE focus_sessions
       SET status = ?, actual_duration_seconds = ?, expected_end_at = ?,
           completed_at = ?, reward_status = ?, updated_at = ?
       WHERE id = ?`,
      nextStatus,
      clampedActual,
      nextExpectedEnd,
      nextCompletedAt,
      nextRewardStatus,
      timestamp,
      sessionId,
    );

    if (nextStatus === 'completed' || nextStatus === 'cancelled') {
      await db.runAsync(
        "DELETE FROM active_focus_session WHERE id = 'current' AND session_id = ?",
        sessionId,
      );
    } else {
      const pausedAt =
        patch.pausedAt !== undefined
          ? patch.pausedAt
          : nextStatus === 'paused'
            ? timestamp
            : null;
      await db.runAsync(
        `UPDATE active_focus_session
         SET actual_duration_seconds = ?, expected_end_at = ?, paused_at = ?,
             status = ?, reward_status = ?, updated_at = ?
         WHERE id = 'current' AND session_id = ?`,
        clampedActual,
        nextExpectedEnd,
        pausedAt,
        nextStatus,
        nextRewardStatus,
        timestamp,
        sessionId,
      );
    }

    return {
      ...existing,
      status: nextStatus,
      actualDurationSeconds: clampedActual,
      expectedEndAt: nextExpectedEnd,
      completedAt: nextCompletedAt,
      rewardStatus: nextRewardStatus,
      updatedAt: timestamp,
    };
  });
}

export async function getDailyGoal(
  db: DatabaseClient,
  goalDate: string,
  userId: string = DEFAULT_USER_ID,
): Promise<DailyGoal | null> {
  const row = await db.getFirstAsync<DailyGoalRow>(
    'SELECT * FROM daily_goals WHERE user_id = ? AND goal_date = ?',
    userId,
    goalDate,
  );
  return row ? mapDailyGoal(row) : null;
}

export async function upsertDailyGoalProgress(
  db: DatabaseClient,
  goalDate: string,
  addSeconds: number,
  targetSeconds: number,
  userId: string = DEFAULT_USER_ID,
): Promise<DailyGoal> {
  if (!Number.isInteger(addSeconds) || addSeconds < 0) {
    throw new Error('addSeconds must be a non-negative integer.');
  }
  if (!Number.isInteger(targetSeconds) || targetSeconds <= 0) {
    throw new Error('targetSeconds must be a positive integer.');
  }

  return runInTransaction(db, async () => {
    const existing = await getDailyGoal(db, goalDate, userId);
    const timestamp = nowIso();

    if (!existing) {
      const id = createId('dg');
      const achievedAt = addSeconds >= targetSeconds ? timestamp : null;
      await db.runAsync(
        `INSERT INTO daily_goals (
          id, user_id, goal_date, target_seconds, completed_seconds,
          achieved_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        userId,
        goalDate,
        targetSeconds,
        addSeconds,
        achievedAt,
        timestamp,
        timestamp,
      );
      return {
        id,
        userId,
        goalDate,
        targetSeconds,
        completedSeconds: addSeconds,
        achievedAt,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
    }

    const nextCompleted = existing.completedSeconds + addSeconds;
    const nextAchievedAt =
      existing.achievedAt ??
      (nextCompleted >= existing.targetSeconds ? timestamp : null);

    await db.runAsync(
      `UPDATE daily_goals
       SET completed_seconds = ?, achieved_at = ?, updated_at = ?
       WHERE id = ?`,
      nextCompleted,
      nextAchievedAt,
      timestamp,
      existing.id,
    );

    return {
      ...existing,
      completedSeconds: nextCompleted,
      achievedAt: nextAchievedAt,
      updatedAt: timestamp,
    };
  });
}
