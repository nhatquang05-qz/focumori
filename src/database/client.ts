import { getCurrentSchemaVersion, runMigrations } from './migrations';
import { seedDatabase } from './seed';
import type { DatabaseClient, DatabaseInitResult } from './types';

export const DATABASE_NAME = 'focumori.db';

export type DatabaseClientFactory = (
  databaseName: string,
) => Promise<DatabaseClient>;

let databaseInstance: DatabaseClient | null = null;
let initializationPromise: Promise<DatabaseInitResult> | null = null;
let currentSchemaVersion = 0;

async function defaultDatabaseFactory(
  databaseName: string,
): Promise<DatabaseClient> {
  const SQLite = await import('expo-sqlite');
  const db = await SQLite.openDatabaseAsync(databaseName);
  return db as unknown as DatabaseClient;
}

let clientFactory: DatabaseClientFactory = defaultDatabaseFactory;

/**
 * Allows injecting an alternative DatabaseClient factory in automated tests.
 */
export function setDatabaseClientFactory(
  factory: DatabaseClientFactory | null,
): void {
  clientFactory = factory ?? defaultDatabaseFactory;
}

export function isDatabaseInitialized(): boolean {
  return databaseInstance !== null;
}

export function getLoadedSchemaVersion(): number {
  return currentSchemaVersion;
}

export function getDatabase(): DatabaseClient {
  if (!databaseInstance) {
    throw new Error(
      'Database has not been initialized. Call initializeDatabase() first.',
    );
  }
  return databaseInstance;
}

export async function runInTransaction<T>(
  db: DatabaseClient,
  task: () => Promise<T>,
): Promise<T> {
  let result!: T;
  await db.withTransactionAsync(async () => {
    result = await task();
  });
  return result;
}

/**
 * Initializes the SQLite connection, enforces foreign keys, runs pending
 * versioned migrations, and seeds missing default data idempotently.
 */
export async function initializeDatabase(): Promise<DatabaseInitResult> {
  if (databaseInstance) {
    const version = await getCurrentSchemaVersion(databaseInstance);
    currentSchemaVersion = version;
    return { status: 'ready', schemaVersion: version };
  }

  if (initializationPromise) {
    return initializationPromise;
  }

  initializationPromise = (async () => {
    let openedDb: DatabaseClient | null = null;
    try {
      openedDb = await clientFactory(DATABASE_NAME);
      await openedDb.execAsync('PRAGMA foreign_keys = ON;');
      try {
        await openedDb.execAsync('PRAGMA journal_mode = WAL;');
      } catch {
        // WAL mode may not be available on all SQLite environments (e.g., web).
      }

      const schemaVersion = await runMigrations(openedDb);
      await seedDatabase(openedDb);

      databaseInstance = openedDb;
      currentSchemaVersion = schemaVersion;

      return {
        status: 'ready' as const,
        schemaVersion,
      };
    } catch (error) {
      if (openedDb) {
        try {
          await openedDb.closeAsync();
        } catch {
          // Ignore close errors after a failed initialization attempt.
        }
      }
      databaseInstance = null;
      currentSchemaVersion = 0;
      throw error;
    } finally {
      initializationPromise = null;
    }
  })();

  return initializationPromise;
}

/**
 * Closes and clears the active database handle. Intended for tests or
 * controlled shutdown only — never call during normal app startup.
 */
export async function closeDatabase(): Promise<void> {
  const existing = databaseInstance;
  databaseInstance = null;
  initializationPromise = null;
  currentSchemaVersion = 0;

  if (existing) {
    await existing.closeAsync();
  }
}
