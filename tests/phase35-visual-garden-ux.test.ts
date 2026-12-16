import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  mapErrorToFriendlyMessage,
} from '../src/components/popup/error-mapper';
import {
  popupApi,
  usePopupStore,
} from '../src/components/popup/popup-store';
import {
  countActiveCollectionFilters,
  filterAndSortCollectionItems,
  normalizeAvailabilityForTab,
  type FilterableCollectionEntry,
} from '../src/features/collection/collection-filter-utils';
import {
  getGardenItemRenderMeta,
} from '../src/features/garden/garden-render-metadata';
import {
  computeCameraFit,
  gridToIso,
  ISO_SOIL_WALL_DEPTH,
  ISO_TILE_HEIGHT,
  ISO_TILE_WIDTH,
  isFootprintPlacementValid,
  screenPointToGrid,
} from '../src/features/garden/isometric-math';
import type { GardenItem } from '../src/types';

function makeGardenItem(
  id: string,
  gridX: number,
  gridY: number,
  footprintWidth: number = 1,
  footprintHeight: number = 1,
): GardenItem {
  return {
    id,
    userId: 'local-user',
    itemKind: 'item',
    referenceId: 'item-bench',
    userPlantId: null,
    itemCatalogId: 'item-bench',
    gridX,
    gridY,
    footprintWidth,
    footprintHeight,
    rotation: 0,
    isSymmetric: false,
    placedAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('Phase 3.5: Visual, Garden, Filter & Popup Systems', () => {
it('screenPointToGrid accurately inverts camera pan and zoom', () => {
  const viewport = { width: 360, height: 420 };
  const origin = { x: 180, y: 80 };
  const cameras = [
    { translateX: 0, translateY: 0, scale: 1 },
    { translateX: 42, translateY: -28, scale: 1.45 },
    { translateX: -35, translateY: 18, scale: 0.65 },
  ];

  for (const cam of cameras) {
    for (let gx = 0; gx < 6; gx += 1) {
      for (let gy = 0; gy < 6; gy += 1) {
        // Center of tile (gx, gy) is at (gx + 0.5, gy + 0.5) in isometric grid space.
        const iso = gridToIso(gx + 0.5, gy + 0.5);
        const localX = origin.x + iso.x;
        const localY = origin.y + iso.y;
        const cx = viewport.width / 2;
        const cy = viewport.height / 2;
        const screenX = cx + cam.translateX + (localX - cx) * cam.scale;
        const screenY = cy + cam.translateY + (localY - cy) * cam.scale;

        const recovered = screenPointToGrid(
          screenX,
          screenY,
          cam,
          viewport,
          origin,
        );
        assert.equal(recovered.gridX, gx);
        assert.equal(recovered.gridY, gy);
      }
    }
  }
});

it('computeCameraFit fits all garden sizes 6x6 through 16x16 inside phone viewport', () => {
  const viewportWidth = 340;
  const viewportHeight = 380;
  const sizes = [6, 8, 10, 12, 14, 16];

  for (const size of sizes) {
    const fit = computeCameraFit(size, size, viewportWidth, viewportHeight);
    const fullDiamondWidth = (size + size) * (ISO_TILE_WIDTH / 2);
    const fullDiamondHeight =
      (size + size) * (ISO_TILE_HEIGHT / 2) + ISO_SOIL_WALL_DEPTH;

    assert.ok(
      fullDiamondWidth * fit.scale <= viewportWidth,
      `Expected ${size}x${size} width to fit (${fullDiamondWidth * fit.scale} <= ${viewportWidth})`,
    );
    assert.ok(
      fullDiamondHeight * fit.scale <= viewportHeight,
      `Expected ${size}x${size} height to fit (${fullDiamondHeight * fit.scale} <= ${viewportHeight})`,
    );
    assert.ok(fit.scale >= fit.bounds.minScale);
    assert.ok(fit.scale <= fit.bounds.maxScale);
  }
});

it('multi-tile footprint validation detects overlaps, bounds, and self-move', () => {
  const existing = [
    makeGardenItem('cottage-1', 2, 2, 2, 2), // occupies (2,2), (3,2), (2,3), (3,3)
    makeGardenItem('bench-1', 0, 0, 1, 1),
  ];

  // Valid 2x2 placement at (0, 2)
  assert.equal(
    isFootprintPlacementValid(0, 2, 2, 2, 6, 6, existing),
    true,
  );
  // Overlapping 2x2 at (1, 1) touches (2, 2) -> invalid
  assert.equal(
    isFootprintPlacementValid(1, 1, 2, 2, 6, 6, existing),
    false,
  );
  // Out of bounds 2x2 at (5, 4) -> invalid
  assert.equal(
    isFootprintPlacementValid(5, 4, 2, 2, 6, 6, existing),
    false,
  );
  // Moving cottage-1 onto (2, 3) overlaps its old spot but ignores itself -> valid
  assert.equal(
    isFootprintPlacementValid(2, 3, 2, 2, 6, 6, existing, 'cottage-1'),
    true,
  );
  // Moving cottage-1 onto (0, 0) collides with bench-1 -> invalid
  assert.equal(
    isFootprintPlacementValid(0, 0, 2, 2, 6, 6, existing, 'cottage-1'),
    false,
  );
});

it('render metadata differentiates terrain overlays, plants, and multi-tile structures', () => {
  const pathMeta = getGardenItemRenderMeta('item', 'item-stone-path', 1, 1);
  const plantMeta = getGardenItemRenderMeta('plant', 'plant-clover', 1, 1);
  const windmillMeta = getGardenItemRenderMeta('item', 'item-windmill', 2, 2);

  assert.equal(pathMeta.renderLayer, 'terrain_overlay');
  assert.ok(pathMeta.layerDepthOffset < plantMeta.layerDepthOffset);
  assert.equal(windmillMeta.renderLayer, 'structure');
  assert.ok(windmillMeta.spriteWidth > plantMeta.spriteWidth);
  assert.ok(windmillMeta.spriteHeight > plantMeta.spriteHeight);
});

it('collection filter and sort utilities handle availability, botanical category, search, and tab reset', () => {
  const entries: FilterableCollectionEntry[] = [
    {
      id: 'clover',
      name: 'Clover',
      botanicalCategory: 'ornamental',
      ownedCount: 3,
      isUnlocked: true,
      defaultOrder: 0,
    },
    {
      id: 'lavender',
      name: 'Lavender',
      botanicalCategory: 'flowers',
      ownedCount: 0,
      isUnlocked: true,
      defaultOrder: 1,
    },
    {
      id: 'cherry',
      name: 'Cherry Blossom',
      botanicalCategory: 'trees',
      ownedCount: 1,
      isUnlocked: true,
      defaultOrder: 2,
    },
    {
      id: 'rose',
      name: 'Rose',
      botanicalCategory: 'flowers',
      ownedCount: 0,
      isUnlocked: false,
      defaultOrder: 3,
    },
  ];

  assert.equal(normalizeAvailabilityForTab('decorations', 'available'), 'all');
  assert.equal(normalizeAvailabilityForTab('plants', 'available'), 'available');

  assert.equal(countActiveCollectionFilters('all', 'default'), 0);
  assert.equal(countActiveCollectionFilters('flowers', 'default'), 1);
  assert.equal(countActiveCollectionFilters('flowers', 'name'), 2);

  const grownByOwned = filterAndSortCollectionItems(entries, {
    category: 'plants',
    availability: 'grown',
    botanicalCategory: 'all',
    sortBy: 'owned',
    searchQuery: '',
  });
  assert.deepEqual(
    grownByOwned.map((e) => e.id),
    ['clover', 'cherry'],
  );

  const availableOnly = filterAndSortCollectionItems(entries, {
    category: 'plants',
    availability: 'available',
    botanicalCategory: 'all',
    sortBy: 'default',
    searchQuery: '',
  });
  assert.deepEqual(
    availableOnly.map((e) => e.id),
    ['lavender'],
  );

  const lockedOnly = filterAndSortCollectionItems(entries, {
    category: 'plants',
    availability: 'locked',
    botanicalCategory: 'all',
    sortBy: 'default',
    searchQuery: '',
  });
  assert.deepEqual(
    lockedOnly.map((e) => e.id),
    ['rose'],
  );

  const flowersOnly = filterAndSortCollectionItems(entries, {
    category: 'plants',
    availability: 'all',
    botanicalCategory: 'flowers',
    sortBy: 'name',
    searchQuery: '',
  });
  assert.deepEqual(
    flowersOnly.map((e) => e.id),
    ['lavender', 'rose'],
  );
});

it('popup queue deduplicates spam, respects order, and masks raw SQLite errors', () => {
  usePopupStore.setState({
    activePopup: null,
    queue: [],
    confirmDialog: null,
    celebrationModal: null,
  });

  popupApi.success('Saved!');
  // Exact duplicate while active is ignored
  popupApi.success('Saved!');
  popupApi.info('Second message');
  popupApi.warning('Third message');

  assert.equal(usePopupStore.getState().activePopup?.message, 'Saved!');
  assert.equal(usePopupStore.getState().queue.length, 2);

  usePopupStore.getState().dismissPopup();
  assert.equal(usePopupStore.getState().activePopup?.message, 'Second message');

  usePopupStore.getState().dismissPopup();
  assert.equal(usePopupStore.getState().activePopup?.message, 'Third message');

  usePopupStore.getState().dismissPopup();
  assert.equal(usePopupStore.getState().activePopup, null);

  // Raw SQLite error must never leak internal tokens
  const sqliteErr = new Error(
    'SQLITE_CONSTRAINT: UNIQUE constraint failed: garden_items.user_plant_id',
  );
  const enMsg = mapErrorToFriendlyMessage(sqliteErr, 'en');
  const viMsg = mapErrorToFriendlyMessage(sqliteErr, 'vi');
  assert.ok(!enMsg.includes('SQLITE_CONSTRAINT'));
  assert.ok(!viMsg.includes('SQLITE_CONSTRAINT'));
  assert.ok(enMsg.length > 0 && viMsg.length > 0);

  // Known domain errors map to friendly localized text
  const balanceErr = new Error('Insufficient Leaf balance for purchase');
  assert.ok(/Leaf/i.test(mapErrorToFriendlyMessage(balanceErr, 'en')));
  assert.ok(/Lá/i.test(mapErrorToFriendlyMessage(balanceErr, 'vi')));
});
});
