import type { DatabaseClient, Migration } from '../types';

export const migration001InitialSchema: Migration = {
  version: 1,
  name: '001_initial_schema',
  up: async (db: DatabaseClient) => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS user_profile (
        id TEXT PRIMARY KEY NOT NULL,
        display_name TEXT NOT NULL,
        level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
        experience INTEGER NOT NULL DEFAULT 0 CHECK (experience >= 0),
        garden_width INTEGER NOT NULL DEFAULT 6 CHECK (garden_width >= 1),
        garden_height INTEGER NOT NULL DEFAULT 6 CHECK (garden_height >= 1),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS user_settings (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL UNIQUE REFERENCES user_profile(id) ON DELETE CASCADE,
        daily_focus_goal_seconds INTEGER NOT NULL DEFAULT 3600 CHECK (daily_focus_goal_seconds > 0),
        focus_duration_seconds INTEGER NOT NULL DEFAULT 1500 CHECK (focus_duration_seconds > 0),
        short_break_seconds INTEGER NOT NULL DEFAULT 300 CHECK (short_break_seconds > 0),
        long_break_seconds INTEGER NOT NULL DEFAULT 900 CHECK (long_break_seconds > 0),
        language TEXT NOT NULL DEFAULT 'en',
        theme TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('system', 'light', 'dark')),
        sound_enabled INTEGER NOT NULL DEFAULT 1 CHECK (sound_enabled IN (0, 1)),
        haptics_enabled INTEGER NOT NULL DEFAULT 1 CHECK (haptics_enabled IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS wallet (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL UNIQUE REFERENCES user_profile(id) ON DELETE CASCADE,
        leaf_balance INTEGER NOT NULL DEFAULT 0 CHECK (leaf_balance >= 0),
        dew_balance INTEGER NOT NULL DEFAULT 0 CHECK (dew_balance >= 0),
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS wallet_transactions (
        id TEXT PRIMARY KEY NOT NULL,
        wallet_id TEXT NOT NULL REFERENCES wallet(id) ON DELETE CASCADE,
        currency TEXT NOT NULL CHECK (currency IN ('leaf', 'dew')),
        direction TEXT NOT NULL CHECK (direction IN ('credit', 'debit')),
        amount INTEGER NOT NULL CHECK (amount > 0),
        balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
        reason TEXT NOT NULL,
        reference_type TEXT,
        reference_id TEXT,
        idempotency_key TEXT UNIQUE,
        metadata_json TEXT,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_wallet_transactions_wallet_created
        ON wallet_transactions (wallet_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS focus_categories (
        id TEXT PRIMARY KEY NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        label_key TEXT NOT NULL,
        color_hex TEXT,
        icon_name TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
        is_archived INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_focus_categories_sort
        ON focus_categories (is_archived, sort_order ASC);

      CREATE TABLE IF NOT EXISTS plant_catalog (
        id TEXT PRIMARY KEY NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        name_key TEXT NOT NULL,
        description_key TEXT NOT NULL,
        rarity TEXT NOT NULL CHECK (rarity IN ('common', 'uncommon', 'rare', 'epic', 'legendary')),
        max_growth_stage INTEGER NOT NULL CHECK (max_growth_stage >= 1),
        base_growth_seconds INTEGER NOT NULL CHECK (base_growth_seconds > 0),
        seed_cost_leaf INTEGER NOT NULL DEFAULT 0 CHECK (seed_cost_leaf >= 0),
        seed_cost_dew INTEGER NOT NULL DEFAULT 0 CHECK (seed_cost_dew >= 0),
        is_starter INTEGER NOT NULL DEFAULT 0 CHECK (is_starter IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS user_plants (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
        plant_catalog_id TEXT NOT NULL REFERENCES plant_catalog(id) ON DELETE RESTRICT,
        nickname TEXT,
        growth_stage INTEGER NOT NULL DEFAULT 0 CHECK (growth_stage >= 0),
        total_focused_seconds INTEGER NOT NULL DEFAULT 0 CHECK (total_focused_seconds >= 0),
        is_mature INTEGER NOT NULL DEFAULT 0 CHECK (is_mature IN (0, 1)),
        acquired_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_user_plants_user_catalog
        ON user_plants (user_id, plant_catalog_id);

      CREATE TABLE IF NOT EXISTS focus_sessions (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
        category_id TEXT REFERENCES focus_categories(id) ON DELETE SET NULL,
        title TEXT,
        planned_duration_seconds INTEGER NOT NULL CHECK (planned_duration_seconds > 0),
        actual_duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (actual_duration_seconds >= 0),
        started_at TEXT NOT NULL,
        expected_end_at TEXT NOT NULL,
        completed_at TEXT,
        status TEXT NOT NULL CHECK (status IN ('idle', 'running', 'paused', 'completed', 'cancelled')),
        reward_status TEXT NOT NULL DEFAULT 'pending' CHECK (reward_status IN ('pending', 'granted', 'forfeited', 'not_applicable')),
        plant_catalog_id TEXT REFERENCES plant_catalog(id) ON DELETE SET NULL,
        user_plant_id TEXT REFERENCES user_plants(id) ON DELETE SET NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_focus_sessions_user_started
        ON focus_sessions (user_id, started_at DESC);

      CREATE INDEX IF NOT EXISTS idx_focus_sessions_status
        ON focus_sessions (status);

      CREATE INDEX IF NOT EXISTS idx_focus_sessions_category
        ON focus_sessions (category_id);

      CREATE TABLE IF NOT EXISTS active_focus_session (
        id TEXT PRIMARY KEY NOT NULL CHECK (id = 'current'),
        session_id TEXT NOT NULL UNIQUE REFERENCES focus_sessions(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
        category_id TEXT REFERENCES focus_categories(id) ON DELETE SET NULL,
        title TEXT,
        planned_duration_seconds INTEGER NOT NULL CHECK (planned_duration_seconds > 0),
        actual_duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (actual_duration_seconds >= 0),
        started_at TEXT NOT NULL,
        expected_end_at TEXT NOT NULL,
        paused_at TEXT,
        status TEXT NOT NULL CHECK (status IN ('idle', 'running', 'paused', 'completed', 'cancelled')),
        reward_status TEXT NOT NULL DEFAULT 'pending' CHECK (reward_status IN ('pending', 'granted', 'forfeited', 'not_applicable')),
        plant_catalog_id TEXT REFERENCES plant_catalog(id) ON DELETE SET NULL,
        user_plant_id TEXT REFERENCES user_plants(id) ON DELETE SET NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS daily_goals (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
        goal_date TEXT NOT NULL,
        target_seconds INTEGER NOT NULL CHECK (target_seconds > 0),
        completed_seconds INTEGER NOT NULL DEFAULT 0 CHECK (completed_seconds >= 0),
        achieved_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (user_id, goal_date)
      );

      CREATE INDEX IF NOT EXISTS idx_daily_goals_user_date
        ON daily_goals (user_id, goal_date DESC);

      CREATE TABLE IF NOT EXISTS item_catalog (
        id TEXT PRIMARY KEY NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        name_key TEXT NOT NULL,
        description_key TEXT NOT NULL,
        item_type TEXT NOT NULL CHECK (item_type IN ('plant', 'decoration', 'path', 'tile')),
        rarity TEXT NOT NULL CHECK (rarity IN ('common', 'uncommon', 'rare', 'epic', 'legendary')),
        grid_width INTEGER NOT NULL DEFAULT 1 CHECK (grid_width >= 1),
        grid_height INTEGER NOT NULL DEFAULT 1 CHECK (grid_height >= 1),
        cost_leaf INTEGER NOT NULL DEFAULT 0 CHECK (cost_leaf >= 0),
        cost_dew INTEGER NOT NULL DEFAULT 0 CHECK (cost_dew >= 0),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS inventory (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
        item_kind TEXT NOT NULL CHECK (item_kind IN ('plant', 'item')),
        reference_id TEXT NOT NULL,
        quantity INTEGER NOT NULL CHECK (quantity >= 0),
        updated_at TEXT NOT NULL,
        UNIQUE (user_id, item_kind, reference_id)
      );

      CREATE INDEX IF NOT EXISTS idx_inventory_user_kind
        ON inventory (user_id, item_kind);

      CREATE TABLE IF NOT EXISTS garden_items (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
        item_kind TEXT NOT NULL CHECK (item_kind IN ('plant', 'item')),
        reference_id TEXT NOT NULL,
        user_plant_id TEXT REFERENCES user_plants(id) ON DELETE SET NULL,
        item_catalog_id TEXT REFERENCES item_catalog(id) ON DELETE SET NULL,
        grid_x INTEGER NOT NULL CHECK (grid_x >= 0),
        grid_y INTEGER NOT NULL CHECK (grid_y >= 0),
        rotation INTEGER NOT NULL DEFAULT 0 CHECK (rotation IN (0, 90, 180, 270)),
        placed_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (user_id, grid_x, grid_y)
      );

      CREATE INDEX IF NOT EXISTS idx_garden_items_user_coords
        ON garden_items (user_id, grid_x, grid_y);
    `);
  },
};
