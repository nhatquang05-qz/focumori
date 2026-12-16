import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';

import {
  closeDatabase,
  getCurrentSchemaVersion,
  getDatabase,
  getFocusCategories,
  getPlantCatalog,
  getUserProfile,
  getUserSettings,
  getWallet,
  getWalletTransactions,
  initializeDatabase,
  MIGRATIONS,
  runMigrations,
  seedDatabase,
  setDatabaseClientFactory,
  updateUserProfile,
  type Migration,
} from '../src/database';
import {
  addDew,
  addLeaf,
  DuplicateRewardError,
  grantReward,
  InsufficientBalanceError,
  spendDew,
  spendLeaf,
} from '../src/features/economy/wallet-service';
import {
  readActiveFocusSession,
  readFocusSessionCount,
  startOrRecordFocusSession,
  transitionFocusSession,
} from '../src/features/focus/focus-service';
import {
  acquirePlant,
  GardenTileOccupiedError,
  InvalidGardenCoordinateError,
  InvalidGardenRotationError,
  InvalidInventoryQuantityError,
  moveItemInGarden,
  placeItemInGarden,
  readGardenItems,
  recordPlantGrowth,
  updateInventoryQuantity,
} from '../src/features/garden/garden-service';
import {
  bootstrapApplication,
  reloadPersistedData,
  resetAllStores,
} from '../src/services/app-bootstrap';
import {
  useAppStore,
  useFocusStore,
  useGardenStore,
  useInventoryStore,
  useSettingsStore,
  useUserStore,
  useWalletStore,
} from '../src/stores';
import { createNodeSqliteClient } from './node-sqlite-adapter';

afterEach(async () => {
  await closeDatabase();
  setDatabaseClientFactory(null);
  resetAllStores();
});

describe('Focumori Phase 0.2 — Database & State Foundation', () => {
  it('creates schema and seeds default user, settings, wallet, categories, and plants on first launch', async () => {
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));

    const init = await initializeDatabase();
    assert.equal(init.status, 'ready');
    assert.equal(init.schemaVersion, 2);

    const db = getDatabase();
    const profile = await getUserProfile(db);
    assert.equal(profile.displayName, 'Gardener');
    assert.equal(profile.level, 1);
    assert.equal(profile.experience, 0);
    assert.equal(profile.gardenWidth, 6);
    assert.equal(profile.gardenHeight, 6);

    const settings = await getUserSettings(db);
    assert.equal(settings.dailyFocusGoalSeconds, 3600);
    assert.equal(settings.focusDurationSeconds, 1500);
    assert.equal(settings.shortBreakSeconds, 300);
    assert.equal(settings.longBreakSeconds, 900);
    assert.equal(settings.theme, 'system');
    assert.ok(settings.language.length >= 2);

    const wallet = await getWallet(db);
    assert.equal(wallet.leafBalance, 100);
    assert.equal(wallet.dewBalance, 0);

    const categories = await getFocusCategories(db);
    assert.equal(categories.length, 5);
    assert.deepEqual(
      categories.map((c) => c.labelKey),
      [
        'categories.study',
        'categories.work',
        'categories.reading',
        'categories.personal',
        'categories.other',
      ],
    );

    const plants = await getPlantCatalog(db);
    assert.equal(plants.length, 20);
    assert.deepEqual(
      plants
        .filter((p) => p.isStarter)
        .map((p) => p.slug)
        .sort(),
      ['clover', 'daisy', 'sunflower'],
    );
  });

  it('keeps repeated initialization and seeding idempotent without overwriting user edits', async () => {
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));

    await initializeDatabase();
    const db = getDatabase();
    await updateUserProfile(db, { displayName: 'Mori', level: 2, experience: 120 });

    // Re-run seed & repeated initialization
    await seedDatabase(db);
    const secondInit = await initializeDatabase();
    assert.equal(secondInit.status, 'ready');

    const profile = await getUserProfile(db);
    assert.equal(profile.displayName, 'Mori');
    assert.equal(profile.level, 2);
    assert.equal(profile.experience, 120);

    const categories = await getFocusCategories(db);
    const plants = await getPlantCatalog(db);
    assert.equal(categories.length, 5);
    assert.equal(plants.length, 20);
  });

  it('persists wallet mutations atomically, rejects insufficient balances, and prevents duplicate rewards', async () => {
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    await initializeDatabase();
    const db = getDatabase();

    await addLeaf(25, 'test_add_leaf', {}, db);
    await addDew(10, 'test_add_dew', {}, db);
    await spendLeaf(40, 'test_spend_leaf', {}, db);
    await spendDew(4, 'test_spend_dew', {}, db);

    const walletAfterOps = await getWallet(db);
    assert.equal(walletAfterOps.leafBalance, 85);
    assert.equal(walletAfterOps.dewBalance, 6);

    // Insufficient balance rejection
    await assert.rejects(
      () => spendLeaf(500, 'test_overspend_leaf', {}, db),
      InsufficientBalanceError,
    );
    await assert.rejects(
      () => spendDew(100, 'test_overspend_dew', {}, db),
      InsufficientBalanceError,
    );

    const walletAfterRejected = await getWallet(db);
    assert.equal(walletAfterRejected.leafBalance, 85);
    assert.equal(walletAfterRejected.dewBalance, 6);

    // Duplicate reward prevention
    await grantReward(
      {
        currency: 'leaf',
        amount: 30,
        reason: 'focus_session_reward',
        idempotencyKey: 'session-reward-001',
        referenceId: 'fs_001',
      },
      db,
    );

    await assert.rejects(
      () =>
        grantReward(
          {
            currency: 'leaf',
            amount: 30,
            reason: 'focus_session_reward',
            idempotencyKey: 'session-reward-001',
            referenceId: 'fs_001',
          },
          db,
        ),
      DuplicateRewardError,
    );

    const finalWallet = await getWallet(db);
    assert.equal(finalWallet.leafBalance, 115);

    const txns = await getWalletTransactions(db, 20);
    assert.equal(txns.length, 5);
  });

  it('preserves existing data when applying subsequent schema migrations', async () => {
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    await initializeDatabase();
    const db = getDatabase();

    await addLeaf(50, 'pre_migration_bonus', {}, db);

    const migration003: Migration = {
      version: 3,
      name: '003_add_profile_bio_test',
      up: async (client) => {
        await client.execAsync(
          'ALTER TABLE user_profile ADD COLUMN bio TEXT DEFAULT NULL;',
        );
      },
    };

    const nextVersion = await runMigrations(db, [...MIGRATIONS, migration003]);
    assert.equal(nextVersion, 3);
    assert.equal(await getCurrentSchemaVersion(db), 3);

    const wallet = await getWallet(db);
    assert.equal(wallet.leafBalance, 150);
    const profile = await getUserProfile(db);
    assert.equal(profile.displayName, 'Gardener');
  });

  it('persists focus session lifecycle states and active session recovery data', async () => {
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    await initializeDatabase();
    const db = getDatabase();

    const created = await startOrRecordFocusSession(
      {
        categoryId: 'cat-study',
        title: 'Algorithms review',
        plannedDurationSeconds: 1500,
        plantCatalogId: 'plant-clover',
        status: 'running',
      },
      db,
    );

    const activeRunning = await readActiveFocusSession(db);
    assert.ok(activeRunning);
    if (!activeRunning) {
      throw new Error('Expected activeRunning to be defined');
    }
    assert.equal(activeRunning.sessionId, created.id);
    assert.equal(activeRunning.status, 'running');

    await transitionFocusSession(
      created.id,
      { status: 'paused', actualDurationSeconds: 600 },
      db,
    );
    const activePaused = await readActiveFocusSession(db);
    assert.ok(activePaused);
    if (!activePaused) {
      throw new Error('Expected activePaused to be defined');
    }
    assert.equal(activePaused.status, 'paused');
    assert.equal(activePaused.actualDurationSeconds, 600);
    assert.ok(activePaused.pausedAt);

    await transitionFocusSession(
      created.id,
      { status: 'running', actualDurationSeconds: 600 },
      db,
    );

    await transitionFocusSession(
      created.id,
      {
        status: 'completed',
        actualDurationSeconds: 1500,
        rewardStatus: 'granted',
      },
      db,
    );

    assert.equal(await readActiveFocusSession(db), null);
    assert.equal(await readFocusSessionCount(db), 1);
  });

  it('validates garden grid bounds, overlaps, rotations, plant growth, and inventory quantities', async () => {
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    await initializeDatabase();
    const db = getDatabase();

    const plant = await acquirePlant('plant-clover', 'Lucky', db);
    const grown = await recordPlantGrowth(plant.id, 3, 1500, true, db);
    assert.equal(grown.isMature, true);
    assert.equal(grown.growthStage, 3);

    const invAdded = await updateInventoryQuantity('plant', 'plant-clover', 2, db);
    assert.equal(invAdded.quantity, 2);
    await assert.rejects(
      () => updateInventoryQuantity('plant', 'plant-clover', -5, db),
      InvalidInventoryQuantityError,
    );

    const placed = await placeItemInGarden(
      {
        itemKind: 'plant',
        referenceId: 'plant-clover',
        userPlantId: plant.id,
        gridX: 2,
        gridY: 3,
        rotation: 90,
      },
      db,
    );
    assert.equal(placed.rotation, 90);

    await assert.rejects(
      () =>
        placeItemInGarden(
          {
            itemKind: 'plant',
            referenceId: 'plant-sunflower',
            gridX: 2,
            gridY: 3,
          },
          db,
        ),
      GardenTileOccupiedError,
    );

    await assert.rejects(
      () =>
        placeItemInGarden(
          {
            itemKind: 'plant',
            referenceId: 'plant-sunflower',
            gridX: 6,
            gridY: 0,
          },
          db,
        ),
      InvalidGardenCoordinateError,
    );

    await assert.rejects(
      () =>
        placeItemInGarden(
          {
            itemKind: 'plant',
            referenceId: 'plant-sunflower',
            gridX: 1,
            gridY: 1,
            rotation: 45 as unknown as 0,
          },
          db,
        ),
      InvalidGardenRotationError,
    );

    const moved = await moveItemInGarden(placed.id, 4, 5, 180, db);
    assert.equal(moved.gridX, 4);
    assert.equal(moved.gridY, 5);
    assert.equal(moved.rotation, 180);

    const gardenItems = await readGardenItems(db);
    assert.equal(gardenItems.length, 1);
  });

  it('hydrates all Zustand stores and recovers cleanly from initialization failure on retry', async () => {
    let shouldFail = true;
    setDatabaseClientFactory(async () => {
      if (shouldFail) {
        throw new Error('Simulated storage unavailable');
      }
      return createNodeSqliteClient(':memory:');
    });

    const firstAttempt = await bootstrapApplication();
    assert.equal(firstAttempt, false);
    assert.equal(useAppStore.getState().status, 'error');
    assert.equal(
      useAppStore.getState().errorMessage,
      'Simulated storage unavailable',
    );

    // Retry after transient failure resolves
    shouldFail = false;
    const retryAttempt = await bootstrapApplication();
    assert.equal(retryAttempt, true);

    assert.equal(useAppStore.getState().status, 'ready');
    assert.equal(useAppStore.getState().dbInitialized, true);
    assert.equal(useAppStore.getState().schemaVersion, 2);
    assert.equal(useUserStore.getState().profile?.displayName, 'Gardener');
    assert.equal(useSettingsStore.getState().settings?.theme, 'system');
    assert.equal(useWalletStore.getState().wallet?.leafBalance, 100);
    assert.equal(useFocusStore.getState().categories.length, 5);
    assert.equal(useGardenStore.getState().plantCatalog.length, 20);
    assert.equal(useInventoryStore.getState().items.length, 3);
  });

  it('retains persisted wallet, profile, and session data across simulated app restarts', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'focumori-test-'));
    const dbFile = path.join(tempDir, 'focumori.db');

    try {
      setDatabaseClientFactory(async () => createNodeSqliteClient(dbFile));

      // First launch
      assert.equal(await bootstrapApplication(), true);
      await useWalletStore.getState().addLeaf(10, 'dev_add');
      await useWalletStore.getState().spendLeaf(5, 'dev_spend');
      await startOrRecordFocusSession({
        categoryId: 'cat-reading',
        title: 'Deep Reading',
        plannedDurationSeconds: 1800,
        status: 'running',
      });
      await reloadPersistedData();
      assert.equal(useWalletStore.getState().wallet?.leafBalance, 105);
      assert.equal(useFocusStore.getState().sessionCount, 1);

      // Simulate full app termination & restart
      await closeDatabase();
      resetAllStores();
      assert.equal(useWalletStore.getState().wallet, null);

      setDatabaseClientFactory(async () => createNodeSqliteClient(dbFile));
      assert.equal(await bootstrapApplication(), true);

      assert.equal(useWalletStore.getState().wallet?.leafBalance, 105);
      assert.equal(useFocusStore.getState().sessionCount, 1);
      assert.equal(
        useFocusStore.getState().activeSession?.title,
        'Deep Reading',
      );
    } finally {
      await closeDatabase();
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
