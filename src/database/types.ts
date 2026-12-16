export type SQLiteBindValue = string | number | null | Uint8Array | boolean;

export interface SQLiteRunResult {
  changes: number;
  lastInsertRowId: number;
}

export interface DatabaseClient {
  execAsync(source: string): Promise<void>;
  runAsync(
    source: string,
    ...params: SQLiteBindValue[]
  ): Promise<SQLiteRunResult>;
  getFirstAsync<T>(
    source: string,
    ...params: SQLiteBindValue[]
  ): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: SQLiteBindValue[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
  closeAsync(): Promise<void>;
}

export interface DatabaseInitResult {
  status: 'ready';
  schemaVersion: number;
}

export interface Migration {
  version: number;
  name: string;
  up: (db: DatabaseClient) => Promise<void>;
}
