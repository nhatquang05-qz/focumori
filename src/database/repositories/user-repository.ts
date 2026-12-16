import type { ThemePreference, UserProfile, UserSettings } from '../../types';
import { nowIso } from '../../utils/id';
import { DEFAULT_USER_ID } from '../seed';
import type { DatabaseClient } from '../types';

interface UserProfileRow {
  id: string;
  display_name: string;
  level: number;
  experience: number;
  garden_width: number;
  garden_height: number;
  created_at: string;
  updated_at: string;
}

interface UserSettingsRow {
  id: string;
  user_id: string;
  daily_focus_goal_seconds: number;
  focus_duration_seconds: number;
  short_break_seconds: number;
  long_break_seconds: number;
  language: string;
  theme: ThemePreference;
  sound_enabled: number;
  haptics_enabled: number;
  ambient_sound_id: string | null;
  ambient_volume: number | null;
  keep_awake_enabled: number | null;
  notifications_enabled: number | null;
  daily_reminder_time: string | null;
  reduce_motion_enabled: number | null;
  created_at: string;
  updated_at: string;
}

function mapUserProfile(row: UserProfileRow): UserProfile {
  return {
    id: row.id,
    displayName: row.display_name,
    level: row.level,
    experience: row.experience,
    gardenWidth: row.garden_width,
    gardenHeight: row.garden_height,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapUserSettings(row: UserSettingsRow): UserSettings {
  return {
    id: row.id,
    userId: row.user_id,
    dailyFocusGoalSeconds: row.daily_focus_goal_seconds,
    focusDurationSeconds: row.focus_duration_seconds,
    shortBreakSeconds: row.short_break_seconds,
    longBreakSeconds: row.long_break_seconds,
    language: row.language,
    theme: row.theme,
    soundEnabled: row.sound_enabled === 1,
    hapticsEnabled: row.haptics_enabled === 1,
    ambientSoundId: row.ambient_sound_id ?? null,
    ambientVolume:
      typeof row.ambient_volume === 'number'
        ? Math.max(0, Math.min(1, row.ambient_volume))
        : 0.5,
    keepAwakeEnabled: (row.keep_awake_enabled ?? 0) === 1,
    notificationsEnabled: (row.notifications_enabled ?? 1) === 1,
    dailyReminderTime: row.daily_reminder_time ?? null,
    reduceMotionEnabled: (row.reduce_motion_enabled ?? 0) === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getUserProfile(
  db: DatabaseClient,
  userId: string = DEFAULT_USER_ID,
): Promise<UserProfile> {
  const row = await db.getFirstAsync<UserProfileRow>(
    'SELECT * FROM user_profile WHERE id = ?',
    userId,
  );
  if (!row) {
    throw new Error(`User profile not found for id "${userId}".`);
  }
  return mapUserProfile(row);
}

export interface UpdateUserProfileInput {
  displayName?: string;
  level?: number;
  experience?: number;
  gardenWidth?: number;
  gardenHeight?: number;
}

export async function updateUserProfile(
  db: DatabaseClient,
  patch: UpdateUserProfileInput,
  userId: string = DEFAULT_USER_ID,
): Promise<UserProfile> {
  const current = await getUserProfile(db, userId);
  const next: UserProfile = {
    ...current,
    displayName: patch.displayName ?? current.displayName,
    level: patch.level ?? current.level,
    experience: patch.experience ?? current.experience,
    gardenWidth: patch.gardenWidth ?? current.gardenWidth,
    gardenHeight: patch.gardenHeight ?? current.gardenHeight,
    updatedAt: nowIso(),
  };

  if (!Number.isInteger(next.level) || next.level < 1) {
    throw new Error('User level must be an integer >= 1.');
  }
  if (!Number.isInteger(next.experience) || next.experience < 0) {
    throw new Error('User experience must be a non-negative integer.');
  }

  await db.runAsync(
    `UPDATE user_profile
     SET display_name = ?, level = ?, experience = ?, garden_width = ?, garden_height = ?, updated_at = ?
     WHERE id = ?`,
    next.displayName,
    next.level,
    next.experience,
    next.gardenWidth,
    next.gardenHeight,
    next.updatedAt,
    userId,
  );

  return next;
}

export async function getUserSettings(
  db: DatabaseClient,
  userId: string = DEFAULT_USER_ID,
): Promise<UserSettings> {
  const row = await db.getFirstAsync<UserSettingsRow>(
    'SELECT * FROM user_settings WHERE user_id = ?',
    userId,
  );
  if (!row) {
    throw new Error(`User settings not found for userId "${userId}".`);
  }
  return mapUserSettings(row);
}

export interface UpdateUserSettingsInput {
  dailyFocusGoalSeconds?: number;
  focusDurationSeconds?: number;
  shortBreakSeconds?: number;
  longBreakSeconds?: number;
  language?: string;
  theme?: ThemePreference;
  soundEnabled?: boolean;
  hapticsEnabled?: boolean;
  ambientSoundId?: string | null;
  ambientVolume?: number;
  keepAwakeEnabled?: boolean;
  notificationsEnabled?: boolean;
  dailyReminderTime?: string | null;
  reduceMotionEnabled?: boolean;
}

export async function updateUserSettings(
  db: DatabaseClient,
  patch: UpdateUserSettingsInput,
  userId: string = DEFAULT_USER_ID,
): Promise<UserSettings> {
  const current = await getUserSettings(db, userId);
  const next: UserSettings = {
    ...current,
    dailyFocusGoalSeconds:
      patch.dailyFocusGoalSeconds ?? current.dailyFocusGoalSeconds,
    focusDurationSeconds:
      patch.focusDurationSeconds ?? current.focusDurationSeconds,
    shortBreakSeconds: patch.shortBreakSeconds ?? current.shortBreakSeconds,
    longBreakSeconds: patch.longBreakSeconds ?? current.longBreakSeconds,
    language: patch.language ?? current.language,
    theme: patch.theme ?? current.theme,
    soundEnabled: patch.soundEnabled ?? current.soundEnabled,
    hapticsEnabled: patch.hapticsEnabled ?? current.hapticsEnabled,
    ambientSoundId:
      patch.ambientSoundId !== undefined
        ? patch.ambientSoundId
        : current.ambientSoundId,
    ambientVolume:
      patch.ambientVolume !== undefined
        ? Math.max(0, Math.min(1, patch.ambientVolume))
        : current.ambientVolume,
    keepAwakeEnabled: patch.keepAwakeEnabled ?? current.keepAwakeEnabled,
    notificationsEnabled:
      patch.notificationsEnabled ?? current.notificationsEnabled,
    dailyReminderTime:
      patch.dailyReminderTime !== undefined
        ? patch.dailyReminderTime
        : current.dailyReminderTime,
    reduceMotionEnabled:
      patch.reduceMotionEnabled ?? current.reduceMotionEnabled,
    updatedAt: nowIso(),
  };

  await db.runAsync(
    `UPDATE user_settings
     SET daily_focus_goal_seconds = ?, focus_duration_seconds = ?,
         short_break_seconds = ?, long_break_seconds = ?,
         language = ?, theme = ?, sound_enabled = ?, haptics_enabled = ?,
         ambient_sound_id = ?, ambient_volume = ?, keep_awake_enabled = ?,
         notifications_enabled = ?, daily_reminder_time = ?, reduce_motion_enabled = ?,
         updated_at = ?
     WHERE user_id = ?`,
    next.dailyFocusGoalSeconds,
    next.focusDurationSeconds,
    next.shortBreakSeconds,
    next.longBreakSeconds,
    next.language,
    next.theme,
    next.soundEnabled ? 1 : 0,
    next.hapticsEnabled ? 1 : 0,
    next.ambientSoundId,
    next.ambientVolume,
    next.keepAwakeEnabled ? 1 : 0,
    next.notificationsEnabled ? 1 : 0,
    next.dailyReminderTime,
    next.reduceMotionEnabled ? 1 : 0,
    next.updatedAt,
    userId,
  );

  return next;
}
