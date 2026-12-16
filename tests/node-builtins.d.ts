declare module 'node:sqlite' {
  export type SQLInputValue = null | number | bigint | string | Uint8Array;
  export interface StatementSync {
    run(...params: SQLInputValue[]): { changes: number | bigint; lastInsertRowid: number | bigint };
    get(...params: SQLInputValue[]): unknown;
    all(...params: SQLInputValue[]): unknown[];
  }
  export class DatabaseSync {
    constructor(location: string);
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
    close(): void;
  }
}

declare module 'node:test' {
  export function describe(name: string, fn: () => void): void;
  export function it(name: string, fn: () => void | Promise<void>): void;
  export function afterEach(fn: () => void | Promise<void>): void;
}

declare module 'node:assert/strict' {
  interface AssertStrict {
    equal<T>(actual: unknown, expected: T, message?: string): asserts actual is T;
    deepEqual(actual: unknown, expected: unknown, message?: string): void;
    ok(value: unknown, message?: string): asserts value;
    rejects(
      block: (() => Promise<unknown>) | Promise<unknown>,
      error?: unknown,
      message?: string,
    ): Promise<void>;
  }
  const assertStrict: AssertStrict;
  export default assertStrict;
}

declare module 'node:fs' {
  export function existsSync(path: string): boolean;
  export function readFileSync(path: string, encoding: 'utf8'): string;
  export function mkdtempSync(prefix: string): string;
  export function rmSync(
    path: string,
    options?: { recursive?: boolean; force?: boolean },
  ): void;
  const fsModule: {
    existsSync: typeof existsSync;
    readFileSync: typeof readFileSync;
    mkdtempSync: typeof mkdtempSync;
    rmSync: typeof rmSync;
  };
  export default fsModule;
}

declare module 'node:os' {
  export function tmpdir(): string;
  const osModule: { tmpdir: typeof tmpdir };
  export default osModule;
}

declare module 'node:path' {
  export function join(...paths: string[]): string;
  const pathModule: { join: typeof join };
  export default pathModule;
}
