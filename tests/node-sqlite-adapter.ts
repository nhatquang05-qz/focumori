import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import type {
  DatabaseClient,
  SQLiteBindValue,
  SQLiteRunResult,
} from '../src/database/types';

function toNodeParams(params: SQLiteBindValue[]): SQLInputValue[] {
  return params.map((value) => {
    if (typeof value === 'boolean') {
      return value ? 1 : 0;
    }
    return value;
  });
}

/**
 * Wraps Node's built-in SQLite3 engine in the async DatabaseClient contract
 * so automated tests run against real SQLite foreign keys, constraints, and
 * transactions with zero external test dependencies.
 */
export function createNodeSqliteClient(
  filename: string = ':memory:',
): DatabaseClient {
  const nativeDb = new DatabaseSync(filename);
  let transactionDepth = 0;

  return {
    async execAsync(source: string): Promise<void> {
      nativeDb.exec(source);
    },
    async runAsync(
      source: string,
      ...params: SQLiteBindValue[]
    ): Promise<SQLiteRunResult> {
      const stmt = nativeDb.prepare(source);
      const result = stmt.run(...toNodeParams(params));
      return {
        changes: Number(result.changes),
        lastInsertRowId: Number(result.lastInsertRowid),
      };
    },
    async getFirstAsync<T>(
      source: string,
      ...params: SQLiteBindValue[]
    ): Promise<T | null> {
      const stmt = nativeDb.prepare(source);
      const row = stmt.get(...toNodeParams(params));
      return (row as T | undefined) ?? null;
    },
    async getAllAsync<T>(
      source: string,
      ...params: SQLiteBindValue[]
    ): Promise<T[]> {
      const stmt = nativeDb.prepare(source);
      return stmt.all(...toNodeParams(params)) as T[];
    },
    async withTransactionAsync(task: () => Promise<void>): Promise<void> {
      const isNested = transactionDepth > 0;
      const savepoint = `sp_${transactionDepth + 1}`;
      transactionDepth += 1;

      if (isNested) {
        nativeDb.exec(`SAVEPOINT ${savepoint}`);
      } else {
        nativeDb.exec('BEGIN IMMEDIATE');
      }

      try {
        await task();
        if (isNested) {
          nativeDb.exec(`RELEASE SAVEPOINT ${savepoint}`);
        } else {
          nativeDb.exec('COMMIT');
        }
      } catch (error) {
        if (isNested) {
          nativeDb.exec(`ROLLBACK TO SAVEPOINT ${savepoint}`);
          nativeDb.exec(`RELEASE SAVEPOINT ${savepoint}`);
        } else {
          nativeDb.exec('ROLLBACK');
        }
        throw error;
      } finally {
        transactionDepth -= 1;
      }
    },
    async closeAsync(): Promise<void> {
      nativeDb.close();
    },
  };
}
