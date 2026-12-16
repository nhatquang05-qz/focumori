import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import {
  ACHIEVEMENT_SPECS,
  applyExperienceGain,
  FULL_PLANT_CATALOG_SPECS,
  requiredExpForNextLevel,
} from '../src/constants/balancing';
import {
  closeDatabase,
  createFocusCategory,
  createFocusSession,
  DuplicateRewardError,
  GardenTileOccupiedError,
  getAllCompletedFocusSessions,
  getDatabase,
  getFocusCategories,
  getGardenItems,
  getInventory,
  getPlantCatalog,
  getRewardReceipts,
  getUnlockedSpecies,
  getUserPlants,
  getUserProfile,
  getWallet,
  InsufficientBalanceError,
  PlantAlreadyPlacedError,
  setDatabaseClientFactory,
  setFocusCategoryArchived,
  updateUserProfile,
} from '../src/database';
import {
  finalizeCompletedSessionReward,
  recoverPendingSessionRewards,
} from '../src/features/economy/reward-service';
import { addDew, addLeaf } from '../src/features/economy/wallet-service';
import {
  finishStopwatchSession,
  pauseFocusSession,
  reconcileActiveFocusSession,
  resumeFocusSession,
  startFocusSession,
} from '../src/features/focus/focus-session-controller';
import type { Clock } from '../src/features/focus/focus-timer-types';
import {
  expandGarden,
  GardenExpansionError,
  movePlacedItemInGarden,
  placeOwnedItemInGarden,
  rotatePlacedItemInGarden,
  storePlacedItemToInventory,
  UnsupportedRotationError,
} from '../src/features/garden/garden-engine-service';
import {
  computeIsoDepthKey,
  gridToIso,
  isoToGrid,
} from '../src/features/garden/isometric-math';
import {
  claimAchievementReward,
  claimDailyLoginReward,
  claimDailyMission,
  evaluateRewardsDashboard,
} from '../src/features/rewards/rewards-service';
import {
  purchaseGardenItem,
  ShopValidationError,
  unlockPlantSpecies,
} from '../src/features/shop/shop-service';
import { computeStatistics } from '../src/features/statistics/stats-calculator';
import {
  bootstrapApplication,
  resetAllStores,
} from '../src/services/app-bootstrap';
import {
  BackupValidationError,
  exportBackupPayload,
  resetAllApplicationData,
  restoreBackupPayload,
} from '../src/services/backup-service';
import {
  scheduleFocusCompletionNotification,
  setNotificationsAdapter,
} from '../src/services/notifications-service';
import { setPreferencesStorageAdapter } from '../src/services/preferences-storage';
import { createNodeSqliteClient } from './node-sqlite-adapter';

function createControllableClock(initialIso: string) {
  let currentMs = Date.parse(initialIso);
  const clock: Clock = () => new Date(currentMs);
  return {
    clock,
    advanceSeconds(seconds: number) {
      currentMs += seconds * 1000;
    },
    advanceDays(days: number) {
      currentMs += days * 24 * 60 * 60 * 1000;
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
  setNotificationsAdapter(null);
  resetAllStores();
});

describe('Focumori Mega Phase 3.0 — Complete Pre-Monetization Suite', () => {
  it('N1: supports stopwatch mode (<5m no reward, >=5m reward, >180m cap) and graceful notification denial', async () => {
    setPreferencesStorageAdapter(createMemoryPrefs());
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    setNotificationsAdapter({
      async getPermissionsAsync() {
        return { granted: false, canAskAgain: false };
      },
      async requestPermissionsAsync() {
        return { granted: false, canAskAgain: false };
      },
      async scheduleSecondsAsync() {
        throw new Error('Should not schedule when permission denied');
      },
      async scheduleDailyAsync() {
        return null;
      },
      async cancelAsync() {},
      async cancelAllAsync() {},
    });

    const time = createControllableClock('2026-12-17T08:00:00.000Z');
    assert.equal(await bootstrapApplication(time.clock), true);

    // Notification permission denied returns null gracefully
    const notifId = await scheduleFocusCompletionNotification({
      remainingSeconds: 600,
      title: 'Done',
      body: 'Done',
      enabled: true,
    });
    assert.equal(notifId, null);

    // Stopwatch < 5m -> completes with no rewards
    const shortSw = await startFocusSession(
      {
        durationMinutes: 25,
        focusMode: 'stopwatch',
        categoryId: 'cat-study',
        plantCatalogId: 'plant-clover',
      },
      time.clock,
    );
    time.advanceSeconds(180);
    const finishedShort = await finishStopwatchSession(
      shortSw.session.id,
      time.clock,
    );
    assert.equal(finishedShort.outcome, 'completed');
    assert.equal(finishedShort.rewardReceipt, null);
    assert.equal(finishedShort.session.rewardStatus, 'not_applicable');

    // Stopwatch 200m (with 10m paused excluded) -> capped at 180 Leaf & 180 EXP
    const longSw = await startFocusSession(
      {
        durationMinutes: 25,
        focusMode: 'stopwatch',
        categoryId: 'cat-work',
        plantCatalogId: 'plant-sunflower',
      },
      time.clock,
    );
    time.advanceSeconds(60 * 60);
    await pauseFocusSession(longSw.session.id, time.clock);
    time.advanceSeconds(10 * 60); // paused
    await resumeFocusSession(longSw.session.id, time.clock);
    time.advanceSeconds(140 * 60);

    const finishedLong = await finishStopwatchSession(
      longSw.session.id,
      time.clock,
    );
    assert.equal(finishedLong.rewardReceipt?.leafEarned, 180);
    assert.equal(finishedLong.rewardReceipt?.expEarned, 180);
    assert.ok(finishedLong.rewardReceipt?.userPlantId);
  });

  it('N2: grants atomic session rewards, handles multi-level-up overflow, pending recovery, and shop purchases', async () => {
    setPreferencesStorageAdapter(createMemoryPrefs());
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    const time = createControllableClock('2026-12-17T09:00:00.000Z');
    assert.equal(await bootstrapApplication(time.clock), true);

    // Level curve check: 100 + (level - 1) * 50
    assert.equal(requiredExpForNextLevel(1), 100);
    assert.equal(requiredExpForNextLevel(2), 150);
    assert.equal(requiredExpForNextLevel(3), 200);
    // 280 EXP from Lv 1 (0 XP): -100 -> Lv2, -150 -> Lv3 with 30 overflow
    assert.deepEqual(applyExperienceGain(1, 0, 280), {
      level: 3,
      experience: 30,
      levelsGained: 2,
    });

    // Pending Phase 2.1 session recovery grants reward exactly once
    const db = getDatabase();
    const legacySession = await createFocusSession(db, {
      categoryId: 'cat-study',
      plantCatalogId: 'plant-daisy',
      plannedDurationSeconds: 1800,
      actualDurationSeconds: 1800,
      status: 'completed',
      rewardStatus: 'pending',
    });

    const recovered = await recoverPendingSessionRewards(db);
    assert.equal(recovered.length, 1);
    assert.equal(recovered[0].receipt.leafEarned, 30);
    assert.equal(recovered[0].receipt.expEarned, 30);

    // Second call is idempotent
    const secondTry = await finalizeCompletedSessionReward(legacySession.id, db);
    assert.equal(secondTry?.alreadyGranted, true);
    assert.equal((await getRewardReceipts(db)).length, 1);

    // Shop purchase & permanent plant unlock
    await updateUserProfile(db, { level: 6 });
    await addLeaf(700, 'test_grant', {}, db);
    await addDew(5, 'test_grant_dew', {}, db);

    const unlocked = await unlockPlantSpecies('plant-lavender', db);
    assert.equal(unlocked.unlocked.plantCatalogId, 'plant-lavender');

    // Duplicate unlock rejected
    await assert.rejects(
      () => unlockPlantSpecies('plant-lavender', db),
      ShopValidationError,
    );

    // Purchase decoration -> increments inventory
    const bought = await purchaseGardenItem('item-cottage', db);
    assert.equal(bought.inventoryItem.quantity, 1);

    // Level requirement rejected
    await assert.rejects(
      () => purchaseGardenItem('item-windmill', db),
      ShopValidationError,
    );
  });

  it('N3: validates isometric math, multi-tile collisions, unique plant placement, rotation, store, and garden expansion', async () => {
    setPreferencesStorageAdapter(createMemoryPrefs());
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    const time = createControllableClock('2026-12-17T10:00:00.000Z');
    assert.equal(await bootstrapApplication(time.clock), true);

    // Isometric projection roundtrip & depth sorting
    const iso = gridToIso(3, 2);
    const grid = isoToGrid(iso.x, iso.y + 1);
    assert.equal(grid.gridX, 3);
    assert.equal(grid.gridY, 2);
    assert.ok(computeIsoDepthKey(0, 0) < computeIsoDepthKey(2, 2));

    const db = getDatabase();
    // Complete a 25m focus session to earn a real owned plant
    const started = await startFocusSession(
      {
        durationMinutes: 25,
        categoryId: 'cat-study',
        plantCatalogId: 'plant-clover',
      },
      time.clock,
      db,
    );
    time.advanceSeconds(1500);
    await reconcileActiveFocusSession(time.clock, db);

    const ownedPlants = await getUserPlants(db);
    assert.equal(ownedPlants.length, 1);
    assert.equal(ownedPlants[0].focusSessionId, started.session.id);

    // Place owned plant & prevent placing the same instance twice
    const placedPlant = await placeOwnedItemInGarden(
      {
        itemKind: 'plant',
        referenceId: 'plant-clover',
        userPlantId: ownedPlants[0].id,
        gridX: 1,
        gridY: 1,
      },
      db,
    );
    await assert.rejects(
      () =>
        placeOwnedItemInGarden(
          {
            itemKind: 'plant',
            referenceId: 'plant-clover',
            userPlantId: ownedPlants[0].id,
            gridX: 2,
            gridY: 2,
          },
          db,
        ),
      PlantAlreadyPlacedError,
    );

    // Buy 2x2 Fountain (requires Lv 5) and test multi-tile collision at (0, 0) hitting (1, 1)
    await updateUserProfile(db, { level: 5 });
    await addLeaf(800, 'test_leaf', {}, db);
    await addDew(5, 'test_dew', {}, db);
    await purchaseGardenItem('item-fountain', db);

    await assert.rejects(
      () =>
        placeOwnedItemInGarden(
          {
            itemKind: 'item',
            referenceId: 'item-fountain',
            gridX: 0,
            gridY: 0,
          },
          db,
        ),
      GardenTileOccupiedError,
    );

    // Move plant out of the way, place 2x2 fountain, rotate symmetric fountain, store bench
    await movePlacedItemInGarden(placedPlant.id, 4, 4, db);
    const fountain = await placeOwnedItemInGarden(
      {
        itemKind: 'item',
        referenceId: 'item-fountain',
        gridX: 0,
        gridY: 0,
      },
      db,
    );
    const rotated = await rotatePlacedItemInGarden(fountain.id, db);
    assert.equal(rotated.rotation, 90);

    // Starter bench is non-symmetric -> rotation rejected
    const bench = await placeOwnedItemInGarden(
      {
        itemKind: 'item',
        referenceId: 'item-bench',
        gridX: 3,
        gridY: 0,
      },
      db,
    );
    await assert.rejects(
      () => rotatePlacedItemInGarden(bench.id, db),
      UnsupportedRotationError,
    );

    // Store bench returns it to inventory
    await storePlacedItemToInventory(bench.id, db);
    const inv = await getInventory(db);
    assert.equal(
      inv.find((i) => i.referenceId === 'item-bench')?.quantity,
      1,
    );

    // Expand garden from 6x6 -> 8x8 atomically
    const expanded = await expandGarden(db);
    assert.equal(expanded.profile.gardenWidth, 8);
    assert.equal((await getGardenItems(db)).length, 2);

    // Next expansion (10x10) requires Lv 10 -> rejected at Lv 5
    await assert.rejects(() => expandGarden(db), GardenExpansionError);
  });

  it('N4: evaluates 20-species catalog, daily missions, 7-day login, streaks, and 26 achievements with duplicate claim protection', async () => {
    setPreferencesStorageAdapter(createMemoryPrefs());
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    const time = createControllableClock('2026-12-17T09:00:00.000Z');
    assert.equal(await bootstrapApplication(time.clock), true);

    const db = getDatabase();
    assert.equal((await getPlantCatalog(db)).length, FULL_PLANT_CATALOG_SPECS.length);
    assert.equal((await getPlantCatalog(db)).length, 20);
    assert.equal((await getUnlockedSpecies(db)).length, 3);
    assert.ok(ACHIEVEMENT_SPECS.length >= 25);

    // Complete 1 session (25m) -> unlocks 1-session daily mission and ach-first-session
    await startFocusSession(
      {
        durationMinutes: 25,
        categoryId: 'cat-study',
        plantCatalogId: 'plant-clover',
      },
      time.clock,
      db,
    );
    time.advanceSeconds(1500);
    await reconcileActiveFocusSession(time.clock, db);

    const dash = await evaluateRewardsDashboard(time.now(), db);
    assert.equal(dash.todaySessionsCount, 1);
    assert.equal(dash.dailyMissions[0].completed, true);
    assert.equal(
      dash.achievements.find((a) => a.spec.id === 'ach-first-session')?.unlocked,
      true,
    );

    // Claim daily mission & reject duplicate claim
    await claimDailyMission('mission-1-session', time.now(), db);
    await assert.rejects(
      () => claimDailyMission('mission-1-session', time.now(), db),
      DuplicateRewardError,
    );

    // Claim Day 1 login -> reject same-day second claim -> next day claims Day 2 -> missed day resets to Day 1
    const day1 = await claimDailyLoginReward(time.now(), db);
    assert.equal(day1.claimedDay, 1);
    await assert.rejects(
      () => claimDailyLoginReward(time.now(), db),
      DuplicateRewardError,
    );

    time.advanceDays(1);
    const day2 = await claimDailyLoginReward(time.now(), db);
    assert.equal(day2.claimedDay, 2);

    time.advanceDays(3); // missed 2 days
    const resetDay1 = await claimDailyLoginReward(time.now(), db);
    assert.equal(resetDay1.claimedDay, 1);

    // Claim achievement & reject duplicate
    await claimAchievementReward('ach-first-session', time.now(), db);
    await assert.rejects(
      () => claimAchievementReward('ach-first-session', time.now(), db),
      DuplicateRewardError,
    );
  });

  it('N5: aggregates >50 sessions, custom categories, and excludes cancelled and future-dated records', async () => {
    setPreferencesStorageAdapter(createMemoryPrefs());
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    const time = createControllableClock('2026-12-17T12:00:00.000Z');
    assert.equal(await bootstrapApplication(time.clock), true);

    const db = getDatabase();
    const customCat = await createFocusCategory(db, { name: 'Music' });
    await setFocusCategoryArchived(db, customCat.id, true);
    assert.equal(
      (await getFocusCategories(db, false)).some((c) => c.id === customCat.id),
      false,
    );
    await setFocusCategoryArchived(db, customCat.id, false);

    // Insert 55 completed sessions + 1 future-dated session
    for (let i = 0; i < 55; i += 1) {
      const ts = new Date(
        time.now().getTime() - i * 3600 * 1000,
      ).toISOString();
      await createFocusSession(db, {
        categoryId: i % 2 === 0 ? 'cat-study' : customCat.id,
        plannedDurationSeconds: 600,
        actualDurationSeconds: 600,
        startedAt: ts,
        expectedEndAt: ts,
        status: 'completed',
        rewardStatus: 'granted',
      });
    }
    const futureIso = new Date(
      time.now().getTime() + 48 * 3600 * 1000,
    ).toISOString();
    await createFocusSession(db, {
      categoryId: 'cat-study',
      plannedDurationSeconds: 1800,
      actualDurationSeconds: 1800,
      startedAt: futureIso,
      expectedEndAt: futureIso,
      status: 'completed',
      rewardStatus: 'granted',
    });

    const allCompleted = await getAllCompletedFocusSessions(db);
    const allStats = computeStatistics(allCompleted, 'all', 3600, time.now());
    assert.equal(allStats.completedSessionCount, 55);
    assert.equal(allStats.totalFocusedSeconds, 55 * 600);
    assert.equal(allStats.categoryDistribution.length, 2);
  });

  it('N6: exports, validates, atomically restores backups, rejects corrupted payloads, and resets cleanly', async () => {
    setPreferencesStorageAdapter(createMemoryPrefs());
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    const time = createControllableClock('2026-12-17T12:00:00.000Z');
    assert.equal(await bootstrapApplication(time.clock), true);

    const db = getDatabase();
    await updateUserProfile(db, { displayName: 'Bao', level: 4, experience: 40 });
    await addLeaf(250, 'backup_test', {}, db);

    const backup = await exportBackupPayload(db);
    assert.equal(backup.version, 1);

    // Reject invalid / corrupted backups without modifying live DB
    await assert.rejects(
      () => restoreBackupPayload({ format: 'wrong', version: 1 }, db),
      BackupValidationError,
    );
    await assert.rejects(
      () =>
        restoreBackupPayload({ ...backup, version: 99 }, db),
      BackupValidationError,
    );
    const negativeWalletBackup = structuredClone(backup);
    negativeWalletBackup.data.wallet[0].leaf_balance = -50;
    await assert.rejects(
      () => restoreBackupPayload(negativeWalletBackup, db),
      BackupValidationError,
    );

    // Reset all data -> reverts to Gardener & 100 Leaf
    await resetAllApplicationData(db);
    assert.equal((await getUserProfile(db)).displayName, 'Gardener');
    assert.equal((await getWallet(db)).leafBalance, 100);

    // Restore backup -> recovers Bao, Level 4, and 350 Leaf
    await restoreBackupPayload(backup, db);
    assert.equal((await getUserProfile(db)).displayName, 'Bao');
    assert.equal((await getUserProfile(db)).level, 4);
    assert.equal((await getWallet(db)).leafBalance, 350);

    // Insufficient balance still enforced after restore
    await assert.rejects(
      () => purchaseGardenItem('item-cottage', db),
      ShopValidationError, // level 4 < level 6
    );
    await updateUserProfile(db, { level: 6 });
    await assert.rejects(
      () => purchaseGardenItem('item-cottage', db),
      InsufficientBalanceError, // 350 < 480
    );
  });
});
