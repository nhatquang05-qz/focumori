import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  computeNineSliceRects,
  GAME_UI_SKIN_MANIFEST,
} from '../src/components/game-ui/ui-skin-manifest';
import { FULL_PLANT_CATALOG_SPECS } from '../src/constants/balancing';
import {
  BOTANICAL_CATEGORIES,
  getBotanicalCategoryForPlant,
  PLANT_BOTANICAL_CATEGORY_BY_SLUG,
} from '../src/constants/botanical-categories';

describe('Phase 3.6: Asset-Driven Game UI & Botanical Categories', () => {
  it('assigns every one of the 20 catalog species to a valid natural botanical category while preserving legacy rarity fields', () => {
    const validSet = new Set<string>(BOTANICAL_CATEGORIES);
    assert.equal(FULL_PLANT_CATALOG_SPECS.length, 20);

    for (const plant of FULL_PLANT_CATALOG_SPECS) {
      const category = getBotanicalCategoryForPlant(plant.slug);
      assert.ok(
        validSet.has(category),
        `Invalid botanical category "${category}" for ${plant.slug}`,
      );
      assert.ok(
        plant.slug in PLANT_BOTANICAL_CATEGORY_BY_SLUG,
        `Missing explicit botanical category entry for ${plant.slug}`,
      );
      // Legacy rarity remains populated for DB backward compatibility
      assert.ok(typeof plant.rarity === 'string' && plant.rarity.length > 0);
      // ID lookup also resolves cleanly
      assert.equal(getBotanicalCategoryForPlant(plant.id), category);
    }
  });

  it('computes responsive nine-slice layout rects without overlapping or stretching corners', () => {
    const insets = { top: 24, right: 24, bottom: 24, left: 24 };

    const normal = computeNineSliceRects(300, 120, insets);
    assert.equal(normal.cornerTopLeft.width, 24);
    assert.equal(normal.cornerTopLeft.height, 24);
    assert.equal(normal.center.width, 252);
    assert.equal(normal.center.height, 72);

    // Compact container smaller than left + right clamps proportionally without negative center
    const compact = computeNineSliceRects(30, 20, insets);
    assert.ok(compact.center.width >= 0);
    assert.ok(compact.center.height >= 0);
    assert.ok(
      compact.cornerTopLeft.width + compact.cornerTopRight.width <= 30,
    );
    assert.ok(
      compact.cornerTopLeft.height + compact.cornerBottomLeft.height <= 20,
    );
  });

  it('maintains valid unique entries in GAME_UI_SKIN_MANIFEST under assets/focumori/ui-skin/', () => {
    const seen = new Set<string>();
    assert.ok(GAME_UI_SKIN_MANIFEST.length >= 12);

    for (const spec of GAME_UI_SKIN_MANIFEST) {
      assert.ok(!seen.has(spec.id), `Duplicate UI skin asset id: ${spec.id}`);
      seen.add(spec.id);
      assert.ok(
        spec.targetPath.startsWith('assets/focumori/ui-skin/'),
        `Unexpected UI skin path: ${spec.targetPath}`,
      );
      assert.ok(spec.intendedDimensions.width > 0);
      assert.ok(spec.intendedDimensions.height > 0);
      assert.equal(spec.status, 'provisional-svg');
    }
  });
});
