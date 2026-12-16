import {
  FULL_PLANT_CATALOG_SPECS,
  GARDEN_ITEM_CATALOG_SPECS,
  STARTER_DECORATION_INVENTORY,
} from '../constants/balancing';
import { getDefaultLanguageCode } from '../locales/device-locale';
import { nowIso } from '../utils/id';
import type { DatabaseClient } from './types';

export const DEFAULT_USER_ID = 'default-user';
export const DEFAULT_SETTINGS_ID = 'default-settings';
export const DEFAULT_WALLET_ID = 'default-wallet';

export const DEFAULT_USER_DEFAULTS = {
  displayName: 'Gardener',
  level: 1,
  experience: 0,
  leafBalance: 100,
  dewBalance: 0,
  dailyFocusGoalSeconds: 60 * 60,
  focusDurationSeconds: 25 * 60,
  shortBreakSeconds: 5 * 60,
  longBreakSeconds: 15 * 60,
  gardenWidth: 6,
  gardenHeight: 6,
  theme: 'system' as const,
};

export const DEFAULT_FOCUS_CATEGORIES = [
  {
    id: 'cat-study',
    slug: 'study',
    labelKey: 'categories.study',
    colorHex: '#355E3B',
    iconName: 'book',
    sortOrder: 1,
  },
  {
    id: 'cat-work',
    slug: 'work',
    labelKey: 'categories.work',
    colorHex: '#967259',
    iconName: 'briefcase',
    sortOrder: 2,
  },
  {
    id: 'cat-reading',
    slug: 'reading',
    labelKey: 'categories.reading',
    colorHex: '#243D2B',
    iconName: 'book-open',
    sortOrder: 3,
  },
  {
    id: 'cat-personal',
    slug: 'personal',
    labelKey: 'categories.personal',
    colorHex: '#A8C3A0',
    iconName: 'leaf',
    sortOrder: 4,
  },
  {
    id: 'cat-other',
    slug: 'other',
    labelKey: 'categories.other',
    colorHex: '#192C3D',
    iconName: 'sparkles',
    sortOrder: 5,
  },
] as const;

/**
 * Seeds default user profile, settings, wallet, categories, all 20 plant
 * definitions, starter unlocked species, garden/shop item catalog, and starter
 * decoration inventory idempotently. Never duplicates or overwrites user edits.
 */
export async function seedDatabase(db: DatabaseClient): Promise<void> {
  const timestamp = nowIso();
  const defaultLanguage = getDefaultLanguageCode();

  await db.withTransactionAsync(async () => {
    const existingProfile = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM user_profile WHERE id = ?',
      DEFAULT_USER_ID,
    );
    const isFreshInstall = !existingProfile;

    await db.runAsync(
      `INSERT OR IGNORE INTO user_profile (
        id, display_name, level, experience, garden_width, garden_height, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      DEFAULT_USER_ID,
      DEFAULT_USER_DEFAULTS.displayName,
      DEFAULT_USER_DEFAULTS.level,
      DEFAULT_USER_DEFAULTS.experience,
      DEFAULT_USER_DEFAULTS.gardenWidth,
      DEFAULT_USER_DEFAULTS.gardenHeight,
      timestamp,
      timestamp,
    );

    await db.runAsync(
      `INSERT OR IGNORE INTO user_settings (
        id, user_id, daily_focus_goal_seconds, focus_duration_seconds,
        short_break_seconds, long_break_seconds, language, theme,
        sound_enabled, haptics_enabled, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      DEFAULT_SETTINGS_ID,
      DEFAULT_USER_ID,
      DEFAULT_USER_DEFAULTS.dailyFocusGoalSeconds,
      DEFAULT_USER_DEFAULTS.focusDurationSeconds,
      DEFAULT_USER_DEFAULTS.shortBreakSeconds,
      DEFAULT_USER_DEFAULTS.longBreakSeconds,
      defaultLanguage,
      DEFAULT_USER_DEFAULTS.theme,
      1,
      1,
      timestamp,
      timestamp,
    );

    await db.runAsync(
      `INSERT OR IGNORE INTO wallet (
        id, user_id, leaf_balance, dew_balance, updated_at
      ) VALUES (?, ?, ?, ?, ?)`,
      DEFAULT_WALLET_ID,
      DEFAULT_USER_ID,
      DEFAULT_USER_DEFAULTS.leafBalance,
      DEFAULT_USER_DEFAULTS.dewBalance,
      timestamp,
    );

    await db.runAsync(
      `INSERT OR IGNORE INTO daily_login_state (
        id, user_id, current_day, last_claim_date, updated_at
      ) VALUES ('current', ?, 0, NULL, ?)`,
      DEFAULT_USER_ID,
      timestamp,
    );

    for (const category of DEFAULT_FOCUS_CATEGORIES) {
      await db.runAsync(
        `INSERT OR IGNORE INTO focus_categories (
          id, slug, label_key, color_hex, icon_name, sort_order,
          is_default, is_archived, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        category.id,
        category.slug,
        category.labelKey,
        category.colorHex,
        category.iconName,
        category.sortOrder,
        1,
        0,
        timestamp,
        timestamp,
      );
    }

    for (const plant of FULL_PLANT_CATALOG_SPECS) {
      const nameKey = `plants.${plant.slug}.name`;
      const descKey = `plants.${plant.slug}.description`;
      await db.runAsync(
        `INSERT OR IGNORE INTO plant_catalog (
          id, slug, name_key, description_key, rarity, max_growth_stage,
          base_growth_seconds, seed_cost_leaf, seed_cost_dew,
          required_level, min_focus_seconds, unlock_cost_leaf, unlock_cost_dew,
          is_starter, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 4, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        plant.id,
        plant.slug,
        nameKey,
        descKey,
        plant.rarity,
        plant.baseGrowthSeconds,
        plant.unlockCostLeaf,
        plant.unlockCostDew,
        plant.requiredLevel,
        plant.minFocusSeconds,
        plant.unlockCostLeaf,
        plant.unlockCostDew,
        plant.isStarter ? 1 : 0,
        timestamp,
        timestamp,
      );

      // Keep starter metadata consistent for upgraded Phase 0.2 databases.
      await db.runAsync(
        `UPDATE plant_catalog
         SET max_growth_stage = 4,
             required_level = ?,
             min_focus_seconds = ?,
             unlock_cost_leaf = ?,
             unlock_cost_dew = ?,
             rarity = ?,
             is_starter = ?
         WHERE id = ?`,
        plant.requiredLevel,
        plant.minFocusSeconds,
        plant.unlockCostLeaf,
        plant.unlockCostDew,
        plant.rarity,
        plant.isStarter ? 1 : 0,
        plant.id,
      );

      if (plant.isStarter) {
        await db.runAsync(
          `INSERT OR IGNORE INTO unlocked_species (
            id, user_id, plant_catalog_id, unlocked_at
          ) VALUES (?, ?, ?, ?)`,
          `unlock-${plant.slug}`,
          DEFAULT_USER_ID,
          plant.id,
          timestamp,
        );
      }
    }

    for (const item of GARDEN_ITEM_CATALOG_SPECS) {
      await db.runAsync(
        `INSERT OR IGNORE INTO item_catalog (
          id, slug, name_key, description_key, item_type, rarity,
          grid_width, grid_height, cost_leaf, cost_dew, required_level,
          asset_key, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        item.id,
        item.slug,
        `items.${item.slug}.name`,
        `items.${item.slug}.description`,
        item.itemType,
        item.rarity,
        item.gridWidth,
        item.gridHeight,
        item.costLeaf,
        item.costDew,
        item.requiredLevel,
        item.assetKey,
        timestamp,
        timestamp,
      );
    }

    // Grant small explicit starter decoration set only on a fresh installation.
    if (isFreshInstall) {
      for (const starter of STARTER_DECORATION_INVENTORY) {
        await db.runAsync(
          `INSERT OR IGNORE INTO inventory (
            id, user_id, item_kind, reference_id, quantity, updated_at
          ) VALUES (?, ?, 'item', ?, ?, ?)`,
          `starter-inv-${starter.referenceId}`,
          DEFAULT_USER_ID,
          starter.referenceId,
          starter.quantity,
          timestamp,
        );
      }
    }
  });
}
