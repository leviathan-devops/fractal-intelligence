/**
 * async_sqlite_lock.ts — Non-Blocking SQLite WAL Lock & Async Exponential Backoff.
 *
 * Uses WAL + PRAGMA busy_timeout + async setTimeout exponential backoff
 * (ZERO Bun.sleepSync, ZERO synchronous busy-wait loops).
 * Exhausting retries fails closed with SQLITE_LOCK_CONTENTION_EXCEEDED.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { Database } from "bun:sqlite";

export const SQLITE_ASYNC_MAX_RETRIES = 12;
export const SQLITE_BUSY_TIMEOUT_MS = 15_000;
export const SQLITE_BASE_BACKOFF_MS = 25;
export const SQLITE_MAX_BACKOFF_MS = 400;

export class SqliteLockContentionError extends Error {
  readonly code = "SQLITE_LOCK_CONTENTION_EXCEEDED" as const;
  readonly attempts: number;
  readonly dbPath: string;

  constructor(message: string, attempts: number, dbPath: string) {
    super(`SQLITE_LOCK_CONTENTION_EXCEEDED: ${message}`);
    this.name = "SqliteLockContentionError";
    this.attempts = attempts;
    this.dbPath = dbPath;
  }
}

export function isSqliteBusyError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /SQLITE_BUSY|SQLITE_LOCKED|database is locked|database table is locked/i.test(msg);
}

function asyncBackoffSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface AsyncSqliteRetryOptions {
  readonly maxAttempts?: number;
  readonly baseDelayMs?: number;
  readonly maxDelayMs?: number;
  readonly dbPath?: string;
}

/**
 * Execute an operation with non-blocking exponential setTimeout backoff on SQLITE_BUSY/LOCKED.
 */
export async function withAsyncSqliteRetry<T>(
  fn: () => T | Promise<T>,
  opts: AsyncSqliteRetryOptions = {},
): Promise<T> {
  const maxAttempts = opts.maxAttempts ?? SQLITE_ASYNC_MAX_RETRIES;
  const baseDelayMs = opts.baseDelayMs ?? SQLITE_BASE_BACKOFF_MS;
  const maxDelayMs = opts.maxDelayMs ?? SQLITE_MAX_BACKOFF_MS;
  const dbPath = opts.dbPath ?? "<sqlite>";

  let lastErr: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (!isSqliteBusyError(err)) {
        throw err;
      }
      lastErr = err;
      if (attempt === maxAttempts - 1) {
        break;
      }
      const rawDelay = Math.round(baseDelayMs * Math.pow(1.6, attempt) + Math.random() * 20);
      await asyncBackoffSleep(Math.min(maxDelayMs, rawDelay));
    }
  }
  const detail = lastErr instanceof Error ? lastErr.message : String(lastErr);
  throw new SqliteLockContentionError(
    `failed after ${maxAttempts} async attempts on ${dbPath}: ${detail}`,
    maxAttempts,
    dbPath,
  );
}

export interface OpenWalDatabaseOptions {
  readonly busyTimeoutMs?: number;
  readonly maxAttempts?: number;
  readonly errorPrefix?: string;
  readonly quickCheck?: boolean;
}

/**
 * Open a SQLite database configured with WAL + busy_timeout FIRST, retrying asynchronously
 * on cross-process lock contention.
 */
export async function openAsyncWalDatabase(
  dbPath: string,
  opts: OpenWalDatabaseOptions = {},
): Promise<Database> {
  const busyTimeoutMs = opts.busyTimeoutMs ?? SQLITE_BUSY_TIMEOUT_MS;
  const errorPrefix = opts.errorPrefix ?? "FAC_SCOPE_CORRUPT";

  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });
  }

  return withAsyncSqliteRetry(
    () => {
      let db: Database;
      try {
        db = new Database(dbPath);
      } catch (err) {
        if (isSqliteBusyError(err)) throw err;
        throw new Error(
          `${errorPrefix}: unable to open SQLite ledger ${dbPath}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
      try {
        // Set busy_timeout FIRST before ANY pragma/read/DDL.
        db.exec(`PRAGMA busy_timeout = ${Math.floor(busyTimeoutMs)};`);
        const jmRow = db.query("PRAGMA journal_mode;").get() as Record<string, unknown> | null;
        const currentJm = jmRow ? String(Object.values(jmRow)[0] ?? "").toLowerCase() : "";
        if (dbPath !== ":memory:" && currentJm !== "wal") {
          db.exec("PRAGMA journal_mode = WAL;");
        }
        if (opts.quickCheck !== false) {
          const qc = db.query("PRAGMA quick_check;").get() as Record<string, unknown> | null;
          const qcVal = qc ? Object.values(qc)[0] : null;
          if (qcVal !== "ok") {
            throw new Error(`${errorPrefix}: PRAGMA quick_check failed (${String(qcVal)})`);
          }
        }
        return db;
      } catch (err) {
        db.close();
        if (isSqliteBusyError(err)) throw err;
        if (err instanceof Error && err.message.startsWith(errorPrefix)) {
          throw err;
        }
        throw new Error(
          `${errorPrefix}: database init failed on ${dbPath}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    },
    { maxAttempts: opts.maxAttempts ?? SQLITE_ASYNC_MAX_RETRIES, dbPath },
  );
}

/**
 * Coordinates both in-process FIFO async mutual exclusion AND cross-process
 * WAL + async exponential backoff retry on a SQLite file path.
 */
export class AsyncSqliteLock {
  private static readonly queues = new Map<string, Promise<unknown>>();
  readonly dbPath: string;
  readonly resolvedKey: string;
  readonly maxAttempts: number;
  readonly busyTimeoutMs: number;

  constructor(
    dbPath: string,
    opts: {
      readonly maxAttempts?: number;
      readonly busyTimeoutMs?: number;
    } = {},
  ) {
    this.dbPath = dbPath;
    this.resolvedKey = dbPath === ":memory:" ? `:memory:${Math.random()}` : path.resolve(dbPath);
    this.maxAttempts = opts.maxAttempts ?? SQLITE_ASYNC_MAX_RETRIES;
    this.busyTimeoutMs = opts.busyTimeoutMs ?? SQLITE_BUSY_TIMEOUT_MS;
  }

  /**
   * Run an exclusive async operation against `this.dbPath`, serializing same-process
   * callers via a FIFO promise chain and retrying cross-process SQLITE_BUSY asynchronously.
   */
  async runExclusive<T>(fn: () => T | Promise<T>): Promise<T> {
    const prev = AsyncSqliteLock.queues.get(this.resolvedKey) ?? Promise.resolve();
    const task = prev
      .catch(() => undefined)
      .then(() =>
        withAsyncSqliteRetry(fn, {
          maxAttempts: this.maxAttempts,
          dbPath: this.dbPath,
        }),
      );
    AsyncSqliteLock.queues.set(this.resolvedKey, task);
    try {
      return await task;
    } finally {
      if (AsyncSqliteLock.queues.get(this.resolvedKey) === task) {
        AsyncSqliteLock.queues.delete(this.resolvedKey);
      }
    }
  }

  /**
   * Open a WAL database under the lock, run `fn(db)`, and always close cleanly.
   */
  async withDatabase<T>(
    fn: (db: Database) => T | Promise<T>,
    opts: Omit<OpenWalDatabaseOptions, "busyTimeoutMs" | "maxAttempts"> = {},
  ): Promise<T> {
    return this.runExclusive(async () => {
      const db = await openAsyncWalDatabase(this.dbPath, {
        ...opts,
        busyTimeoutMs: this.busyTimeoutMs,
        maxAttempts: this.maxAttempts,
      });
      try {
        return await withAsyncSqliteRetry(() => fn(db), {
          maxAttempts: this.maxAttempts,
          dbPath: this.dbPath,
        });
      } finally {
        db.close();
      }
    });
  }
}
