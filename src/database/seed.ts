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

export const PRELIMINARY_PLANT_CATALOG = [
  {
    id: 'plant-clover',
    slug: 'clover',
    nameKey: 'plants.clover.name',
    descriptionKey: 'plants.clover.description',
    rarity: 'common',
    maxGrowthStage: 3,
    baseGrowthSeconds: 1500,
    seedCostLeaf: 0,
    seedCostDew: 0,
    isStarter: 1,
  },
  {
    id: 'plant-sunflower',
    slug: 'sunflower',
    nameKey: 'plants.sunflower.name',
    descriptionKey: 'plants.sunflower.description',
    rarity: 'common',
    maxGrowthStage: 4,
    baseGrowthSeconds: 1500,
    seedCostLeaf: 40,
    seedCostDew: 0,
    isStarter: 1,
  },
  {
    id: 'plant-daisy',
    slug: 'daisy',
    nameKey: 'plants.daisy.name',
    descriptionKey: 'plants.daisy.description',
    rarity: 'uncommon',
    maxGrowthStage: 4,
    baseGrowthSeconds: 1800,
    seedCostLeaf: 60,
    seedCostDew: 0,
    isStarter: 1,
  },
] as const;

/**
 * Seeds default user profile, settings, wallet, categories, and preliminary
 * plant catalog entries idempotently. Never duplicates or overwrites user edits.
 */
export async function seedDatabase(db: DatabaseClient): Promise<void> {
  const timestamp = nowIso();
  const defaultLanguage = getDefaultLanguageCode();

  await db.withTransactionAsync(async () => {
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

    for (const plant of PRELIMINARY_PLANT_CATALOG) {
      await db.runAsync(
        `INSERT OR IGNORE INTO plant_catalog (
          id, slug, name_key, description_key, rarity, max_growth_stage,
          base_growth_seconds, seed_cost_leaf, seed_cost_dew, is_starter,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        plant.id,
        plant.slug,
        plant.nameKey,
        plant.descriptionKey,
        plant.rarity,
        plant.maxGrowthStage,
        plant.baseGrowthSeconds,
        plant.seedCostLeaf,
        plant.seedCostDew,
        plant.isStarter,
        timestamp,
        timestamp,
      );
    }
  });
}
