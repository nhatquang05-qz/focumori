import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import {
  closeDatabase,
  getDatabase,
  getPlantCatalog,
  getUserProfile,
  getUserSettings,
  setDatabaseClientFactory,
} from '../src/database';
import { resolvePlantDetailById } from '../src/features/collection/plant-assets';
import {
  formatTimerSeconds,
  validateCustomFocusMinutes,
} from '../src/features/focus/duration-utils';
import { computeStatistics } from '../src/features/statistics/stats-calculator';
import {
  bootstrapApplication,
  completeOnboarding,
  resetAllStores,
  resolveInitialRoute,
} from '../src/services/app-bootstrap';
import {
  getOnboardingCompleted,
  setPreferencesStorageAdapter,
} from '../src/services/preferences-storage';
import { useAppStore, useSettingsStore, useUserStore } from '../src/stores';
import type { FocusSession } from '../src/types';
import { createNodeSqliteClient } from './node-sqlite-adapter';

function createMemoryPrefsAdapter() {
  const store = new Map<string, string>();
  return {
    async getItem(key: string): Promise<string | null> {
      return store.get(key) ?? null;
    },
    async setItem(key: string, value: string): Promise<void> {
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

describe('Focumori Phase 1.4 — Navigation, Onboarding, Settings & Domain Views', () => {
  it('persists onboarding preference and resolves startup route without redirect loops', async () => {
    const prefs = createMemoryPrefsAdapter();
    setPreferencesStorageAdapter(prefs);
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));

    // Before ready -> null (stays on loading/error screen)
    assert.equal(resolveInitialRoute('idle', false), null);
    assert.equal(resolveInitialRoute('initializing', false), null);
    assert.equal(resolveInitialRoute('error', false), null);

    // First launch: onboarding not completed
    assert.equal(await bootstrapApplication(), true);
    assert.equal(useAppStore.getState().onboardingCompleted, false);
    assert.equal(
      resolveInitialRoute(
        useAppStore.getState().status,
        useAppStore.getState().onboardingCompleted,
      ),
      '/onboarding',
    );

    // Complete onboarding -> persisted in preference storage
    await completeOnboarding();
    assert.equal(await getOnboardingCompleted(), true);
    assert.equal(useAppStore.getState().onboardingCompleted, true);
    assert.equal(
      resolveInitialRoute(
        useAppStore.getState().status,
        useAppStore.getState().onboardingCompleted,
      ),
      '/(tabs)/focus',
    );
  });

  it('validates custom focus durations and formats timer strings cleanly', () => {
    assert.deepEqual(validateCustomFocusMinutes('25'), {
      valid: true,
      minutes: 25,
    });
    assert.deepEqual(validateCustomFocusMinutes(5), { valid: true, minutes: 5 });
    assert.deepEqual(validateCustomFocusMinutes(180), {
      valid: true,
      minutes: 180,
    });
    assert.equal(validateCustomFocusMinutes('4').valid, false);
    assert.equal(validateCustomFocusMinutes('181').valid, false);
    assert.equal(validateCustomFocusMinutes('12.5').valid, false);
    assert.equal(validateCustomFocusMinutes('abc').valid, false);

    assert.equal(formatTimerSeconds(1500), '25:00');
    assert.equal(formatTimerSeconds(5400), '90:00');
    assert.equal(formatTimerSeconds(65), '01:05');
    assert.equal(formatTimerSeconds(-10), '00:00');
  });

  it('persists language, theme, display name, and timer settings through existing stores and SQLite', async () => {
    setPreferencesStorageAdapter(createMemoryPrefsAdapter());
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));

    assert.equal(await bootstrapApplication(), true);

    await useUserStore.getState().updateProfile({ displayName: 'Linh' });
    await useSettingsStore.getState().updateSettings({
      language: 'vi',
      theme: 'dark',
      focusDurationSeconds: 50 * 60,
      shortBreakSeconds: 10 * 60,
      longBreakSeconds: 20 * 60,
      dailyFocusGoalSeconds: 120 * 60,
    });

    const db = getDatabase();
    const persistedProfile = await getUserProfile(db);
    const persistedSettings = await getUserSettings(db);

    assert.equal(persistedProfile.displayName, 'Linh');
    assert.equal(persistedSettings.language, 'vi');
    assert.equal(persistedSettings.theme, 'dark');
    assert.equal(persistedSettings.focusDurationSeconds, 3000);
    assert.equal(persistedSettings.shortBreakSeconds, 600);
    assert.equal(persistedSettings.longBreakSeconds, 1200);
    assert.equal(persistedSettings.dailyFocusGoalSeconds, 7200);
  });

  it('handles valid catalog/preview plant IDs and returns null for invalid plant IDs', async () => {
    setPreferencesStorageAdapter(createMemoryPrefsAdapter());
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    assert.equal(await bootstrapApplication(), true);

    const catalog = await getPlantCatalog(getDatabase());

    const clover = resolvePlantDetailById('plant-clover', catalog, []);
    assert.ok(clover);
    assert.equal(clover?.isStarter, true);
    assert.equal(clover?.ownedCount, 0);
    assert.equal(clover?.stages.length, 4);

    const lavender = resolvePlantDetailById('plant-lavender', catalog, []);
    assert.ok(lavender);
    assert.equal(lavender?.isStarter, false);

    assert.equal(resolvePlantDetailById('does-not-exist', catalog, []), null);
    assert.equal(resolvePlantDetailById('', catalog, []), null);
    assert.equal(resolvePlantDetailById(undefined, catalog, []), null);
  });

  it('computes honest empty statistics and aggregates real completed sessions accurately', () => {
    const referenceNow = new Date('2026-12-16T15:00:00.000Z');

    // Empty state
    const emptyToday = computeStatistics([], 'today', 3600, referenceNow);
    assert.equal(emptyToday.totalFocusedSeconds, 0);
    assert.equal(emptyToday.completedSessionCount, 0);
    assert.equal(emptyToday.dailyGoalProgress, 0);
    assert.equal(emptyToday.streakDays, 0);
    assert.equal(emptyToday.buckets.length, 4);

    // Real completed vs cancelled sessions
    const sessions: FocusSession[] = [
      {
        id: 'fs_1',
        userId: 'default-user',
        categoryId: 'cat-study',
        title: 'Reading',
        focusMode: 'pomodoro',
        sessionNote: null,
        plannedDurationSeconds: 1800,
        actualDurationSeconds: 1800,
        startedAt: '2026-12-16T09:00:00.000Z',
        expectedEndAt: '2026-12-16T09:30:00.000Z',
        completedAt: '2026-12-16T09:30:00.000Z',
        status: 'completed',
        rewardStatus: 'granted',
        plantCatalogId: 'plant-clover',
        userPlantId: null,
        createdAt: '2026-12-16T09:00:00.000Z',
        updatedAt: '2026-12-16T09:30:00.000Z',
      },
      {
        id: 'fs_2',
        userId: 'default-user',
        categoryId: 'cat-work',
        title: 'Cancelled draft',
        focusMode: 'pomodoro',
        sessionNote: null,
        plannedDurationSeconds: 1500,
        actualDurationSeconds: 300,
        startedAt: '2026-12-16T10:00:00.000Z',
        expectedEndAt: '2026-12-16T10:25:00.000Z',
        completedAt: null,
        status: 'cancelled',
        rewardStatus: 'forfeited',
        plantCatalogId: 'plant-clover',
        userPlantId: null,
        createdAt: '2026-12-16T10:00:00.000Z',
        updatedAt: '2026-12-16T10:05:00.000Z',
      },
    ];

    const todayWithData = computeStatistics(
      sessions,
      'today',
      3600,
      referenceNow,
    );
    assert.equal(todayWithData.completedSessionCount, 1);
    assert.equal(todayWithData.totalFocusedSeconds, 1800);
    assert.equal(todayWithData.dailyGoalProgress, 0.5);
    assert.equal(todayWithData.streakDays, 1);
  });
});
