import type { DatabaseClient, Migration } from '../types';

async function addColumnIfMissing(
  db: DatabaseClient,
  table: string,
  column: string,
  definition: string,
): Promise<void> {
  const columns = await db.getAllAsync<{ name: string }>(
    `PRAGMA table_info(${table});`,
  );
  if (columns.some((col) => col.name === column)) {
    return;
  }
  await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
}

export const migration002MegaPhaseSchema: Migration = {
  version: 2,
  name: '002_mega_phase_schema',
  up: async (db: DatabaseClient) => {
    // 1. Focus session extensions (modes, notes, notification ID)
    await addColumnIfMissing(
      db,
      'focus_sessions',
      'focus_mode',
      "TEXT NOT NULL DEFAULT 'pomodoro'",
    );
    await addColumnIfMissing(db, 'focus_sessions', 'session_note', 'TEXT');
    await addColumnIfMissing(
      db,
      'active_focus_session',
      'focus_mode',
      "TEXT NOT NULL DEFAULT 'pomodoro'",
    );
    await addColumnIfMissing(db, 'active_focus_session', 'session_note', 'TEXT');
    await addColumnIfMissing(
      db,
      'active_focus_session',
      'notification_id',
      'TEXT',
    );

    // 2. Settings extensions (ambient audio, keep-awake, notifications, reminder, reduced motion)
    await addColumnIfMissing(db, 'user_settings', 'ambient_sound_id', 'TEXT');
    await addColumnIfMissing(
      db,
      'user_settings',
      'ambient_volume',
      'REAL NOT NULL DEFAULT 0.5',
    );
    await addColumnIfMissing(
      db,
      'user_settings',
      'keep_awake_enabled',
      'INTEGER NOT NULL DEFAULT 0',
    );
    await addColumnIfMissing(
      db,
      'user_settings',
      'notifications_enabled',
      'INTEGER NOT NULL DEFAULT 1',
    );
    await addColumnIfMissing(
      db,
      'user_settings',
      'daily_reminder_time',
      'TEXT',
    );
    await addColumnIfMissing(
      db,
      'user_settings',
      'reduce_motion_enabled',
      'INTEGER NOT NULL DEFAULT 0',
    );

    // 3. Plant catalog extensions & Clover max_growth_stage fix (3 -> 4)
    await addColumnIfMissing(
      db,
      'plant_catalog',
      'required_level',
      'INTEGER NOT NULL DEFAULT 1',
    );
    await addColumnIfMissing(
      db,
      'plant_catalog',
      'min_focus_seconds',
      'INTEGER NOT NULL DEFAULT 300',
    );
    await addColumnIfMissing(
      db,
      'plant_catalog',
      'unlock_cost_leaf',
      'INTEGER NOT NULL DEFAULT 0',
    );
    await addColumnIfMissing(
      db,
      'plant_catalog',
      'unlock_cost_dew',
      'INTEGER NOT NULL DEFAULT 0',
    );
    await db.runAsync(
      "UPDATE plant_catalog SET max_growth_stage = 4 WHERE id = 'plant-clover' AND max_growth_stage < 4",
    );

    // 4. User plants ownership provenance
    await addColumnIfMissing(
      db,
      'user_plants',
      'focus_session_id',
      'TEXT REFERENCES focus_sessions(id) ON DELETE SET NULL',
    );
    await addColumnIfMissing(
      db,
      'user_plants',
      'focus_duration_seconds',
      'INTEGER NOT NULL DEFAULT 0',
    );

    // 5. Item catalog & Garden item multi-tile footprint extensions
    await addColumnIfMissing(
      db,
      'item_catalog',
      'required_level',
      'INTEGER NOT NULL DEFAULT 1',
    );
    await addColumnIfMissing(db, 'item_catalog', 'asset_key', 'TEXT');
    await addColumnIfMissing(
      db,
      'garden_items',
      'footprint_width',
      'INTEGER NOT NULL DEFAULT 1',
    );
    await addColumnIfMissing(
      db,
      'garden_items',
      'footprint_height',
      'INTEGER NOT NULL DEFAULT 1',
    );
    await addColumnIfMissing(
      db,
      'garden_items',
      'is_symmetric',
      'INTEGER NOT NULL DEFAULT 1',
    );

    // 6. New tables for atomic reward receipts, permanent species unlocks,
    // idempotent reward claims, daily login cycle, and achievements.
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS reward_receipts (
        id TEXT PRIMARY KEY NOT NULL,
        session_id TEXT NOT NULL UNIQUE REFERENCES focus_sessions(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
        leaf_earned INTEGER NOT NULL DEFAULT 0 CHECK (leaf_earned >= 0),
        dew_earned INTEGER NOT NULL DEFAULT 0 CHECK (dew_earned >= 0),
        exp_earned INTEGER NOT NULL DEFAULT 0 CHECK (exp_earned >= 0),
        user_plant_id TEXT REFERENCES user_plants(id) ON DELETE SET NULL,
        plant_catalog_id TEXT REFERENCES plant_catalog(id) ON DELETE SET NULL,
        level_before INTEGER NOT NULL DEFAULT 1,
        level_after INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_reward_receipts_user_created
        ON reward_receipts (user_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS unlocked_species (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
        plant_catalog_id TEXT NOT NULL REFERENCES plant_catalog(id) ON DELETE CASCADE,
        unlocked_at TEXT NOT NULL,
        UNIQUE (user_id, plant_catalog_id)
      );

      CREATE INDEX IF NOT EXISTS idx_unlocked_species_user
        ON unlocked_species (user_id);

      CREATE TABLE IF NOT EXISTS reward_claims (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
        claim_type TEXT NOT NULL CHECK (claim_type IN ('daily_mission', 'daily_login', 'streak_milestone', 'achievement')),
        claim_key TEXT NOT NULL UNIQUE,
        leaf_awarded INTEGER NOT NULL DEFAULT 0 CHECK (leaf_awarded >= 0),
        dew_awarded INTEGER NOT NULL DEFAULT 0 CHECK (dew_awarded >= 0),
        claimed_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_reward_claims_user_type
        ON reward_claims (user_id, claim_type, claimed_at DESC);

      CREATE TABLE IF NOT EXISTS daily_login_state (
        id TEXT PRIMARY KEY NOT NULL CHECK (id = 'current'),
        user_id TEXT NOT NULL UNIQUE REFERENCES user_profile(id) ON DELETE CASCADE,
        current_day INTEGER NOT NULL DEFAULT 0 CHECK (current_day >= 0 AND current_day <= 7),
        last_claim_date TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS achievements_state (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
        achievement_id TEXT NOT NULL,
        unlocked_at TEXT NOT NULL,
        claimed_at TEXT,
        UNIQUE (user_id, achievement_id)
      );

      CREATE INDEX IF NOT EXISTS idx_focus_sessions_user_status_completed
        ON focus_sessions (user_id, status, completed_at DESC);

      CREATE INDEX IF NOT EXISTS idx_user_plants_user_session
        ON user_plants (user_id, focus_session_id);
    `);
  },
};
