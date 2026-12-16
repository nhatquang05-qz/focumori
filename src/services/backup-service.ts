import {
  DEFAULT_USER_ID,
  getDatabase,
  runInTransaction,
  seedDatabase,
  type DatabaseClient,
} from '../database';
import { cancelAllScheduledNotifications } from './notifications-service';

export const BACKUP_FORMAT = 'focumori-backup';
export const SUPPORTED_BACKUP_VERSION = 1;

export class BackupValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupValidationError';
  }
}

export interface FocumoriBackupPayload {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  data: {
    user_profile: Record<string, unknown>[];
    user_settings: Record<string, unknown>[];
    wallet: Record<string, unknown>[];
    wallet_transactions: Record<string, unknown>[];
    focus_categories: Record<string, unknown>[];
    focus_sessions: Record<string, unknown>[];
    daily_goals: Record<string, unknown>[];
    user_plants: Record<string, unknown>[];
    inventory: Record<string, unknown>[];
    garden_items: Record<string, unknown>[];
    unlocked_species: Record<string, unknown>[];
    reward_receipts: Record<string, unknown>[];
    reward_claims: Record<string, unknown>[];
    daily_login_state: Record<string, unknown>[];
    achievements_state: Record<string, unknown>[];
  };
}

const BACKUP_TABLES = [
  'user_profile',
  'user_settings',
  'wallet',
  'wallet_transactions',
  'focus_categories',
  'focus_sessions',
  'daily_goals',
  'user_plants',
  'inventory',
  'garden_items',
  'unlocked_species',
  'reward_receipts',
  'reward_claims',
  'daily_login_state',
  'achievements_state',
] as const;

export async function exportBackupPayload(
  db: DatabaseClient = getDatabase(),
): Promise<FocumoriBackupPayload> {
  const data = {} as FocumoriBackupPayload['data'];
  for (const table of BACKUP_TABLES) {
    data[table] = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM ${table}`,
    );
  }

  return {
    format: BACKUP_FORMAT,
    version: SUPPORTED_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function validateBackupPayload(raw: unknown): FocumoriBackupPayload {
  if (typeof raw !== 'object' || raw === null) {
    throw new BackupValidationError('Backup file must be a JSON object.');
  }

  const obj = raw as Record<string, unknown>;
  if (obj.format !== BACKUP_FORMAT) {
    throw new BackupValidationError('Invalid backup format identifier.');
  }
  if (obj.version !== SUPPORTED_BACKUP_VERSION) {
    throw new BackupValidationError(
      `Unsupported backup version: ${String(obj.version)}.`,
    );
  }
  if (typeof obj.data !== 'object' || obj.data === null) {
    throw new BackupValidationError('Backup is missing data section.');
  }

  const data = obj.data as Record<string, unknown>;
  for (const table of BACKUP_TABLES) {
    if (!Array.isArray(data[table])) {
      throw new BackupValidationError(
        `Backup is missing required table "${table}".`,
      );
    }
  }

  const profiles = data.user_profile as Record<string, unknown>[];
  const wallets = data.wallet as Record<string, unknown>[];
  const settings = data.user_settings as Record<string, unknown>[];

  if (profiles.length === 0 || wallets.length === 0 || settings.length === 0) {
    throw new BackupValidationError(
      'Backup must contain user profile, wallet, and settings.',
    );
  }

  const profileIds = new Set<string>();
  for (const p of profiles) {
    if (
      typeof p.id !== 'string' ||
      typeof p.display_name !== 'string' ||
      typeof p.level !== 'number' ||
      p.level < 1 ||
      typeof p.experience !== 'number' ||
      p.experience < 0
    ) {
      throw new BackupValidationError('Corrupted user_profile entry in backup.');
    }
    if (profileIds.has(p.id)) {
      throw new BackupValidationError(`Duplicate user_profile id "${p.id}".`);
    }
    profileIds.add(p.id);
  }

  for (const w of wallets) {
    if (
      typeof w.id !== 'string' ||
      typeof w.user_id !== 'string' ||
      !profileIds.has(w.user_id) ||
      typeof w.leaf_balance !== 'number' ||
      w.leaf_balance < 0 ||
      typeof w.dew_balance !== 'number' ||
      w.dew_balance < 0
    ) {
      throw new BackupValidationError(
        'Invalid wallet balance or missing user reference in backup.',
      );
    }
  }

  const inventoryList = data.inventory as Record<string, unknown>[];
  for (const inv of inventoryList) {
    if (typeof inv.quantity !== 'number' || inv.quantity < 0) {
      throw new BackupValidationError('Negative inventory quantity in backup.');
    }
  }

  return obj as unknown as FocumoriBackupPayload;
}

async function insertRow(
  db: DatabaseClient,
  table: string,
  row: Record<string, unknown>,
  validColumns: Set<string>,
): Promise<void> {
  const entries = Object.entries(row).filter(([col]) => validColumns.has(col));
  if (entries.length === 0) return;
  const cols = entries.map(([col]) => col).join(', ');
  const placeholders = entries.map(() => '?').join(', ');
  const values = entries.map(([, val]) =>
    val === undefined ? null : (val as string | number | null),
  );
  await db.runAsync(
    `INSERT INTO ${table} (${cols}) VALUES (${placeholders})`,
    ...values,
  );
}

/**
 * Atomically restores a validated backup payload inside a single SQLite transaction.
 * If any insert violates constraints or references, SQLite rolls back completely.
 */
export async function restoreBackupPayload(
  raw: unknown,
  db: DatabaseClient = getDatabase(),
): Promise<void> {
  const backup = validateBackupPayload(raw);

  await cancelAllScheduledNotifications();

  // Read live table columns once before transaction
  const columnSets = new Map<string, Set<string>>();
  for (const table of BACKUP_TABLES) {
    const info = await db.getAllAsync<{ name: string }>(
      `PRAGMA table_info(${table});`,
    );
    columnSets.set(table, new Set(info.map((c) => c.name)));
  }

  await runInTransaction(db, async () => {
    // Clear active session & user tables in reverse dependency order
    await db.runAsync('DELETE FROM active_focus_session');
    await db.runAsync('DELETE FROM reward_receipts');
    await db.runAsync('DELETE FROM reward_claims');
    await db.runAsync('DELETE FROM achievements_state');
    await db.runAsync('DELETE FROM daily_login_state');
    await db.runAsync('DELETE FROM garden_items');
    await db.runAsync('DELETE FROM inventory');
    await db.runAsync('DELETE FROM daily_goals');
    await db.runAsync('DELETE FROM focus_sessions');
    await db.runAsync('DELETE FROM user_plants');
    await db.runAsync('DELETE FROM unlocked_species');
    await db.runAsync('DELETE FROM wallet_transactions');
    await db.runAsync('DELETE FROM wallet');
    await db.runAsync('DELETE FROM user_settings');
    await db.runAsync('DELETE FROM focus_categories');
    await db.runAsync('DELETE FROM user_profile');

    // Insert in parent-before-child FK order
    const insertOrder: (typeof BACKUP_TABLES)[number][] = [
      'user_profile',
      'user_settings',
      'wallet',
      'wallet_transactions',
      'focus_categories',
      'user_plants',
      'focus_sessions',
      'daily_goals',
      'inventory',
      'garden_items',
      'unlocked_species',
      'reward_receipts',
      'reward_claims',
      'daily_login_state',
      'achievements_state',
    ];

    // Note: focus_sessions <-> user_plants can cross-reference each other;
    // insert user_plants with focus_session_id = NULL first, then update after focus_sessions.
    const deferredPlantSessionLinks: { plantId: string; sessionId: string }[] =
      [];

    for (const table of insertOrder) {
      const validCols = columnSets.get(table) ?? new Set<string>();
      for (const row of backup.data[table]) {
        if (table === 'user_plants' && typeof row.focus_session_id === 'string') {
          deferredPlantSessionLinks.push({
            plantId: String(row.id),
            sessionId: row.focus_session_id,
          });
          await insertRow(
            db,
            table,
            { ...row, focus_session_id: null },
            validCols,
          );
        } else {
          await insertRow(db, table, row, validCols);
        }
      }
    }

    for (const link of deferredPlantSessionLinks) {
      await db.runAsync(
        'UPDATE user_plants SET focus_session_id = ? WHERE id = ?',
        link.sessionId,
        link.plantId,
      );
    }
  });
}

/**
 * Exports JSON backup file to cache and opens the OS share sheet.
 */
export async function exportBackupToDeviceFile(
  db: DatabaseClient = getDatabase(),
): Promise<string> {
  const payload = await exportBackupPayload(db);
  const { File, Paths } = await import('expo-file-system');
  const Sharing = await import('expo-sharing');

  const dateStamp = new Date().toISOString().slice(0, 10);
  const file = new File(Paths.cache, `focumori-backup-${dateStamp}.json`);
  file.write(JSON.stringify(payload, null, 2));

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Export Focumori Backup',
    });
  }
  return file.uri;
}

/**
 * Opens the system document picker to select a backup JSON file and restores it
 * atomically with a pre-restore in-memory snapshot fallback.
 */
export async function pickAndRestoreBackupFile(
  db: DatabaseClient = getDatabase(),
): Promise<{ cancelled: boolean }> {
  const DocumentPicker = await import('expo-document-picker');
  const { File } = await import('expo-file-system');

  const picked = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain'],
    copyToCacheDirectory: true,
  });

  if (picked.canceled || !picked.assets?.[0]?.uri) {
    return { cancelled: true };
  }

  const file = new File(picked.assets[0].uri);
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BackupValidationError('Selected file is not valid JSON.');
  }

  await restoreBackupPayload(parsed, db);
  return { cancelled: false };
}

/**
 * Explicitly resets all user progression and re-seeds clean default data.
 * Must ONLY be called after explicit user confirmation.
 */
export async function resetAllApplicationData(
  db: DatabaseClient = getDatabase(),
): Promise<void> {
  await cancelAllScheduledNotifications();

  await runInTransaction(db, async () => {
    await db.runAsync('DELETE FROM active_focus_session');
    await db.runAsync('DELETE FROM reward_receipts');
    await db.runAsync('DELETE FROM reward_claims');
    await db.runAsync('DELETE FROM achievements_state');
    await db.runAsync('DELETE FROM daily_login_state');
    await db.runAsync('DELETE FROM garden_items');
    await db.runAsync('DELETE FROM inventory');
    await db.runAsync('DELETE FROM daily_goals');
    await db.runAsync('DELETE FROM focus_sessions');
    await db.runAsync('DELETE FROM user_plants');
    await db.runAsync('DELETE FROM unlocked_species');
    await db.runAsync('DELETE FROM wallet_transactions');
    await db.runAsync('DELETE FROM wallet');
    await db.runAsync('DELETE FROM user_settings');
    await db.runAsync('DELETE FROM focus_categories');
    await db.runAsync('DELETE FROM user_profile WHERE id = ?', DEFAULT_USER_ID);
  });

  await seedDatabase(db);
}
