import { nowIso } from '../../utils/id';
import type { DatabaseClient, Migration } from '../types';
import { migration001InitialSchema } from './001_initial_schema';
import { migration002MegaPhaseSchema } from './002_mega_phase_schema';

export const MIGRATIONS: readonly Migration[] = [
  migration001InitialSchema,
  migration002MegaPhaseSchema,
];

interface SchemaMigrationRow {
  version: number;
}

export async function getCurrentSchemaVersion(
  db: DatabaseClient,
): Promise<number> {
  const row = await db.getFirstAsync<{ maxVersion: number | null }>(
    'SELECT MAX(version) AS maxVersion FROM schema_migrations',
  );
  return row?.maxVersion ?? 0;
}

export async function runMigrations(
  db: DatabaseClient,
  migrations: readonly Migration[] = MIGRATIONS,
): Promise<number> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = await db.getAllAsync<SchemaMigrationRow>(
    'SELECT version FROM schema_migrations ORDER BY version ASC',
  );
  const appliedVersions = new Set(appliedRows.map((row) => row.version));

  const sortedMigrations = [...migrations].sort(
    (a, b) => a.version - b.version,
  );

  for (const migration of sortedMigrations) {
    if (appliedVersions.has(migration.version)) {
      continue;
    }

    await db.withTransactionAsync(async () => {
      await migration.up(db);
      await db.runAsync(
        'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
        migration.version,
        migration.name,
        nowIso(),
      );
    });
  }

  return getCurrentSchemaVersion(db);
}
