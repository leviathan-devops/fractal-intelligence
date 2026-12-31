/**
 * job_store.ts — Persistent SQLite WAL registry for async FASB/FISB audit jobs (`runs.sqlite`).
 * Enforces PRAGMA busy_timeout = 15000 BEFORE journal_mode = WAL + quick_check (H2 Law).
 */

import { Database } from "bun:sqlite";
import * as Fs from "node:fs";
import * as Path from "node:path";
import { FiMcpError, SQLITE_BUSY_TIMEOUT_MS } from "./contracts";

export type FiJobStatus = "QUEUED" | "RUNNING" | "DONE" | "FAILED" | "TIMEOUT";

export interface FiJobRow {
  readonly run_id: string;
  readonly tool_name: string;
  readonly target_path: string;
  readonly out_dir: string;
  readonly pid: number | null;
  readonly status: FiJobStatus;
  readonly exit_code: number | null;
  readonly verdict_status: string | null;
  readonly atomic_bug_count: number | null;
  readonly matrix_score: string | null;
  readonly receipt_path: string | null;
  readonly error_token: string | null;
  readonly started_at: string;
  readonly updated_at: string;
}

export interface FiJobUpdate {
  readonly pid?: number | null;
  readonly status?: FiJobStatus;
  readonly exit_code?: number | null;
  readonly verdict_status?: string | null;
  readonly atomic_bug_count?: number | null;
  readonly matrix_score?: string | null;
  readonly receipt_path?: string | null;
  readonly error_token?: string | null;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS fi_jobs (
  run_id TEXT PRIMARY KEY,
  tool_name TEXT NOT NULL,
  target_path TEXT NOT NULL,
  out_dir TEXT NOT NULL,
  pid INTEGER,
  status TEXT NOT NULL CHECK(status IN ('QUEUED','RUNNING','DONE','FAILED','TIMEOUT')),
  exit_code INTEGER,
  verdict_status TEXT,
  atomic_bug_count INTEGER,
  matrix_score TEXT,
  receipt_path TEXT,
  error_token TEXT,
  started_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS fi_job_events (
  event_id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL,
  stage TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY(run_id) REFERENCES fi_jobs(run_id)
);
CREATE INDEX IF NOT EXISTS idx_fi_jobs_status ON fi_jobs(status);
CREATE INDEX IF NOT EXISTS idx_fi_job_events_run ON fi_job_events(run_id, event_id);
`;

function withBusyRetry<T>(fn: () => T, retries = 8): T {
  let attempt = 0;
  for (;;) {
    try {
      return fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isBusy = msg.includes("SQLITE_BUSY") || msg.includes("database is locked");
      if (!isBusy || attempt >= retries) {
        throw err;
      }
      attempt++;
      const sleepMs = Math.min(250, 15 * 2 ** attempt);
      Bun.sleepSync(sleepMs);
    }
  }
}

export class JobStore {
  readonly dbPath: string;
  private readonly db: Database;

  constructor(dbPath: string) {
    this.dbPath = Path.resolve(dbPath);
    Fs.mkdirSync(Path.dirname(this.dbPath), { recursive: true });
    this.db = new Database(this.dbPath, { create: true, readwrite: true });

    // H2 Law: busy_timeout MUST execute BEFORE journal_mode = WAL & quick_check.
    this.db.exec(`PRAGMA busy_timeout = ${SQLITE_BUSY_TIMEOUT_MS};`);
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.db.exec("PRAGMA synchronous = NORMAL;");
    this.db.exec("PRAGMA foreign_keys = ON;");

    const qc = this.db.query("PRAGMA quick_check;").get() as { quick_check?: string } | null;
    if (qc?.quick_check !== "ok") {
      this.db.close();
      throw new FiMcpError(
        "FI_MCP_SQLITE_CORRUPT",
        `runs.sqlite failed PRAGMA quick_check: ${JSON.stringify(qc)}`,
        { dbPath: this.dbPath },
      );
    }
    withBusyRetry(() => this.db.exec(SCHEMA_SQL));
  }

  getBusyTimeoutMs(): number {
    const row = this.db.query("PRAGMA busy_timeout;").get() as { timeout?: number } | null;
    if (row === null || typeof row.timeout !== "number" || !Number.isFinite(row.timeout)) {
      throw new FiMcpError("FI_MCP_SQLITE_READ_FAIL", "PRAGMA busy_timeout returned missing or non-finite value", {
        dbPath: this.dbPath,
      });
    }
    return row.timeout;
  }

  getJournalMode(): string {
    const row = this.db.query("PRAGMA journal_mode;").get() as { journal_mode?: string } | null;
    if (row === null || typeof row.journal_mode !== "string" || !row.journal_mode.trim()) {
      throw new FiMcpError("FI_MCP_SQLITE_READ_FAIL", "PRAGMA journal_mode returned missing value", {
        dbPath: this.dbPath,
      });
    }
    return row.journal_mode.toLowerCase();
  }

  createJob(params: {
    readonly run_id: string;
    readonly tool_name: string;
    readonly target_path: string;
    readonly out_dir: string;
    readonly status?: FiJobStatus;
  }): FiJobRow {
    const now = new Date().toISOString();
    const status: FiJobStatus = params.status ?? "QUEUED";
    withBusyRetry(() => {
      this.db
        .query(
          `INSERT INTO fi_jobs (run_id, tool_name, target_path, out_dir, status, started_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
        )
        .run(params.run_id, params.tool_name, params.target_path, params.out_dir, status, now, now);
    });
    const row = this.getJob(params.run_id);
    if (!row) {
      throw new FiMcpError("FI_MCP_SQLITE_WRITE_FAIL", `Failed to read back inserted job ${params.run_id}`);
    }
    return row;
  }

  updateJob(runId: string, patch: FiJobUpdate): FiJobRow {
    const fields: string[] = [];
    const values: Array<string | number | null> = [];
    let idx = 1;
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined) continue;
      fields.push(`${k} = ?${idx++}`);
      values.push(v as string | number | null);
    }
    const now = new Date().toISOString();
    fields.push(`updated_at = ?${idx++}`);
    values.push(now);
    values.push(runId);

    withBusyRetry(() => {
      this.db
        .query(`UPDATE fi_jobs SET ${fields.join(", ")} WHERE run_id = ?${idx}`)
        .run(...values);
    });
    const row = this.getJob(runId);
    if (!row) {
      throw new FiMcpError("FI_MCP_RUN_NOT_FOUND", `Job not found after update: ${runId}`);
    }
    return row;
  }

  appendEvent(runId: string, stage: string, message: string): void {
    const now = new Date().toISOString();
    withBusyRetry(() => {
      this.db
        .query(
          `INSERT INTO fi_job_events (run_id, stage, message, created_at)
           VALUES (?1, ?2, ?3, ?4)`,
        )
        .run(runId, stage, message.slice(0, 2048), now);
    });
  }

  getJob(runId: string): FiJobRow | null {
    const row = this.db.query("SELECT * FROM fi_jobs WHERE run_id = ?1").get(runId) as FiJobRow | null;
    return row ?? null;
  }

  listJobs(limit = 20): ReadonlyArray<FiJobRow> {
    const safeLimit = Math.max(1, Math.min(200, Math.trunc(limit)));
    return this.db
      .query("SELECT * FROM fi_jobs ORDER BY started_at DESC LIMIT ?1")
      .all(safeLimit) as FiJobRow[];
  }

  getRecentEvents(runId: string, limit = 20): ReadonlyArray<{ stage: string; message: string; created_at: string }> {
    const safeLimit = Math.max(1, Math.min(200, Math.trunc(limit)));
    const rows = this.db
      .query(
        `SELECT stage, message, created_at FROM fi_job_events
         WHERE run_id = ?1 ORDER BY event_id DESC LIMIT ?2`,
      )
      .all(runId, safeLimit) as Array<{ stage: string; message: string; created_at: string }>;
    return rows.reverse();
  }

  close(): void {
    this.db.close();
  }
}
