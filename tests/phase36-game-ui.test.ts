import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';

import {
  computeNineSliceRects,
  GAME_UI_SKIN_MANIFEST,
} from '../src/components/game-ui/ui-skin-manifest';
import {
  FULL_PLANT_CATALOG_SPECS,
  GARDEN_ITEM_CATALOG_SPECS,
} from '../src/constants/balancing';
import {
  BOTANICAL_CATEGORIES,
  getBotanicalCategoryForPlant,
  PLANT_BOTANICAL_CATEGORY_BY_SLUG,
} from '../src/constants/botanical-categories';
import {
  closeDatabase,
  createFocusSession,
  getDatabase,
  getUserPlants,
  getWallet,
  initializeDatabase,
  setDatabaseClientFactory,
  updateFocusSessionState,
} from '../src/database';
import { finalizeCompletedSessionReward } from '../src/features/economy/reward-service';
import {
  computeCameraFit,
  computePinchFocalCamera,
  gridToScreen,
  screenPointToGrid,
  validateFootprintPlacement,
} from '../src/features/garden/isometric-math';
import type { GardenItem } from '../src/types';
import { createNodeSqliteClient } from './node-sqlite-adapter';

afterEach(async () => {
  await closeDatabase();
  setDatabaseClientFactory(null);
});

describe('Phase 3.6 & Artboard Integration — Game UI, 80 Plants, 14 Items, Camera & Rewards', () => {
  it('verifies all 80 plant stage PNGs (20 species × 4 stages) and 14 garden item PNGs exist and are wired in artboard', () => {
    const artboardIndex = fs.readFileSync(
      path.join(process.cwd(), 'assets', 'focumori', 'artboard', 'index.ts'),
      'utf8',
    );
    const rootIndex = fs.readFileSync(
      path.join(process.cwd(), 'assets', 'focumori', 'index.ts'),
      'utf8',
    );

    assert.equal(FULL_PLANT_CATALOG_SPECS.length, 20);
    const stageFiles = ['1-seedling.png', '2-sprout.png', '3-young.png', '4-mature.png'];

    let plantCount = 0;
    for (const plant of FULL_PLANT_CATALOG_SPECS) {
      const slugKey = plant.slug.replace(/-/g, '_');
      for (const stageFile of stageFiles) {
        const pngPath = path.join(
          process.cwd(),
          'assets',
          'focumori',
          'artboard',
          'plants',
          plant.slug,
          stageFile,
        );
        assert.ok(fs.existsSync(pngPath), `Missing artboard plant PNG: ${pngPath}`);

        const stageKey = `plants_${slugKey}_${stageFile.replace('.png', '').replace(/-/g, '_')}`;
        assert.ok(
          artboardIndex.includes(`${stageKey}:`),
          `Missing ${stageKey} in artboard/index.ts`,
        );
        assert.ok(
          rootIndex.includes(`${stageKey}: gardenArt.${stageKey}`),
          `Missing gardenArt wiring for ${stageKey} in assets/focumori/index.ts`,
        );
        plantCount += 1;
      }
    }
    assert.equal(plantCount, 80);

    assert.equal(GARDEN_ITEM_CATALOG_SPECS.length, 14);
    for (const item of GARDEN_ITEM_CATALOG_SPECS) {
      assert.ok(
        artboardIndex.includes(`${item.assetKey}:`),
        `Missing garden item ${item.assetKey} in artboard/index.ts`,
      );
      assert.ok(
        rootIndex.includes(`${item.assetKey}: gardenArt.${item.assetKey}`),
        `Missing gardenArt wiring for ${item.assetKey} in assets/focumori/index.ts`,
      );
    }

    // Verify all 168 static requires in assets/focumori/artboard/index.ts resolve to existing files
    const matches = [...artboardIndex.matchAll(/require\("([^"]+)"\)/g)];
    assert.equal(matches.length, 168);
    for (const m of matches) {
      const target = path.join(
        process.cwd(),
        'assets',
        'focumori',
        'artboard',
        m[1],
      );
      assert.ok(fs.existsSync(target), `Missing artboard file: ${m[1]}`);
    }
  });

  it('assigns every one of the 20 catalog species to a valid natural botanical category while preserving legacy rarity fields', () => {
    const validSet = new Set<string>(BOTANICAL_CATEGORIES);
    for (const plant of FULL_PLANT_CATALOG_SPECS) {
      const category = getBotanicalCategoryForPlant(plant.slug);
      assert.ok(validSet.has(category));
      assert.ok(plant.slug in PLANT_BOTANICAL_CATEGORY_BY_SLUG);
      assert.ok(typeof plant.rarity === 'string' && plant.rarity.length > 0);
      assert.equal(getBotanicalCategoryForPlant(plant.id), category);
    }
  });

  it('round-trips gridToScreen <-> screenPointToGrid across pan/zoom and keeps pinch focal point fixed', () => {
    const viewport = { width: 360, height: 440 };
    const origin = { x: 180, y: 90 };
    const fit = computeCameraFit(8, 8, viewport.width, viewport.height);

    const startCam = { translateX: 25, translateY: -18, scale: 1.0 };
    const focalX = 240;
    const focalY = 260;

    // World grid point under the pinch focal point BEFORE zoom
    const gridBefore = screenPointToGrid(
      focalX,
      focalY,
      startCam,
      viewport,
      origin,
    );

    // Zoom in 1.5x around (focalX, focalY)
    const afterPinch = computePinchFocalCamera(
      focalX,
      focalY,
      startCam,
      1.5,
      viewport,
      fit.bounds,
    );

    // World grid point under (focalX, focalY) AFTER zoom must remain identical
    const gridAfter = screenPointToGrid(
      focalX,
      focalY,
      afterPinch,
      viewport,
      origin,
    );
    assert.deepEqual(gridAfter, gridBefore);

    // Round-trip all 4 corners of an 8x8 garden under the zoomed/panned camera
    const corners = [
      [0, 0],
      [7, 0],
      [0, 7],
      [7, 7],
    ];
    for (const [gx, gy] of corners) {
      const pt = gridToScreen(gx + 0.5, gy + 0.5, afterPinch, viewport, origin);
      const back = screenPointToGrid(pt.x, pt.y, afterPinch, viewport, origin);
      assert.equal(back.gridX, gx);
      assert.equal(back.gridY, gy);
    }
  });

  it('validates multi-tile collision block reasons and ignores self-footprint during move', () => {
    const cottage: GardenItem = {
      id: 'cottage-1',
      userId: 'local-user',
      itemKind: 'item',
      referenceId: 'item-cottage',
      userPlantId: null,
      itemCatalogId: 'item-cottage',
      gridX: 2,
      gridY: 2,
      footprintWidth: 2,
      footprintHeight: 2,
      rotation: 0,
      isSymmetric: false,
      placedAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };

    assert.deepEqual(
      validateFootprintPlacement(5, 5, 2, 2, 6, 6, [cottage]),
      { valid: false, reason: 'out_of_bounds' },
    );
    assert.deepEqual(
      validateFootprintPlacement(1, 1, 2, 2, 6, 6, [cottage]),
      { valid: false, reason: 'occupied' },
    );
    assert.deepEqual(
      validateFootprintPlacement(2, 3, 2, 2, 6, 6, [cottage], 'cottage-1'),
      { valid: true, reason: 'ok' },
    );
  });

  it('prevents duplicate rewards when finalizeCompletedSessionReward is called twice for the same session', async () => {
    setDatabaseClientFactory(async () => createNodeSqliteClient(':memory:'));
    await initializeDatabase();
    const db = getDatabase();

    const walletBefore = await getWallet(db);
    const plantsBefore = await getUserPlants(db);

    const sessionId = 'session-idempotent-test-1';
    const startIso = '2026-05-01T08:00:00.000Z';
    const endIso = '2026-05-01T08:25:00.000Z';

    await createFocusSession(db, {
      id: sessionId,
      categoryId: 'cat-study',
      plantCatalogId: 'plant-clover',
      title: 'Deep Study',
      plannedDurationSeconds: 1500,
      startedAt: startIso,
      expectedEndAt: endIso,
      status: 'running',
      focusMode: 'pomodoro',
    });

    await updateFocusSessionState(db, sessionId, {
      status: 'completed',
      actualDurationSeconds: 1500,
      completedAt: endIso,
      rewardStatus: 'pending',
    });

    const first = await finalizeCompletedSessionReward(sessionId);
    const second = await finalizeCompletedSessionReward(sessionId);

    assert.ok(first !== null);
    assert.ok(second !== null);
    assert.equal(second.alreadyGranted, true);

    const walletAfter = await getWallet(db);
    const plantsAfter = await getUserPlants(db);
    assert.equal(walletAfter.leafBalance, walletBefore.leafBalance + 25);
    assert.equal(plantsAfter.length, plantsBefore.length + 1);
  });

  it('computes responsive nine-slice layout rects and validates GAME_UI_SKIN_MANIFEST', () => {
    const insets = { top: 24, right: 24, bottom: 24, left: 24 };
    const normal = computeNineSliceRects(300, 120, insets);
    assert.equal(normal.center.width, 252);
    assert.equal(normal.center.height, 72);

    const compact = computeNineSliceRects(30, 20, insets);
    assert.ok(compact.center.width >= 0 && compact.center.height >= 0);

    const seen = new Set<string>();
    for (const spec of GAME_UI_SKIN_MANIFEST) {
      assert.ok(!seen.has(spec.id));
      seen.add(spec.id);
      assert.ok(spec.targetPath.startsWith('assets/focumori/ui-skin/'));
    }
  });
});
