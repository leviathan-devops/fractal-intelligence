/**
 * job_store.ts — Persistent SQLite WAL registry for async FASB/FISB audit jobs (`fractal_jobs.sqlite`).
 * Enforces PRAGMA busy_timeout = 15000 BEFORE journal_mode = WAL + quick_check (H2 Law).
 */

import { AsyncSqliteLock, withAsyncSqliteRetry } from "@fac/brain-core";
import { Database } from "bun:sqlite";
import * as Fs from "node:fs";
import * as Path from "node:path";
import {
  CANONICAL_JOBS_DB_NAME,
  FiMcpError,
  LEGACY_JOBS_DB_ALIAS,
  SQLITE_BUSY_TIMEOUT_MS,
} from "./contracts";

export type FiJobStatus = "QUEUED" | "RUNNING" | "DONE" | "FAILED" | "TIMEOUT";
export type FiJobPushBatchKind = "MACRO_TRIAGE_S0_S1" | "FINAL_VERDICT_S2_S3";
export type FiJobPushNotifyMode = "final" | "macro_phase";
export type FiJobPushStatus = "DELIVERED" | "FAILED";

export interface FiJobPushRow {
  readonly run_id: string;
  readonly batch_kind: FiJobPushBatchKind;
  readonly notify_session: string;
  readonly notify_mode: FiJobPushNotifyMode;
  readonly msg_id: string;
  readonly status: FiJobPushStatus;
  readonly wake_ok: number;
  readonly wake_latency_ms: number;
  readonly error_token: string | null;
  readonly error_detail: string | null;
  readonly created_at: string;
}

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
CREATE TABLE IF NOT EXISTS fi_job_pushes (
  run_id TEXT NOT NULL,
  batch_kind TEXT NOT NULL CHECK(batch_kind IN ('MACRO_TRIAGE_S0_S1','FINAL_VERDICT_S2_S3')),
  notify_session TEXT NOT NULL,
  notify_mode TEXT NOT NULL CHECK(notify_mode IN ('final','macro_phase')),
  msg_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('DELIVERED','FAILED')),
  wake_ok INTEGER NOT NULL DEFAULT 0,
  wake_latency_ms INTEGER NOT NULL DEFAULT 0,
  error_token TEXT,
  error_detail TEXT,
  created_at TEXT NOT NULL,
  PRIMARY KEY (run_id, batch_kind),
  FOREIGN KEY(run_id) REFERENCES fi_jobs(run_id)
);
CREATE INDEX IF NOT EXISTS idx_fi_jobs_status ON fi_jobs(status);
CREATE INDEX IF NOT EXISTS idx_fi_job_events_run ON fi_job_events(run_id, event_id);
CREATE INDEX IF NOT EXISTS idx_fi_job_pushes_run ON fi_job_pushes(run_id, created_at);
`;

export interface LegacyMigrationWarning {
  readonly code: "FI_MCP_LEGACY_MIGRATION_QUARANTINED";
  readonly legacyPath: string;
  readonly quarantinedPath: string | null;
  readonly detail: string;
}

export class JobStore {
  readonly dbPath: string;
  readonly asyncLock: AsyncSqliteLock;
  private readonly db: Database;
  private _legacyMigrationWarning: LegacyMigrationWarning | null = null;

  constructor(dbPath: string) {
    this.dbPath = Path.resolve(dbPath);
    this.asyncLock = new AsyncSqliteLock(this.dbPath, {
      busyTimeoutMs: SQLITE_BUSY_TIMEOUT_MS,
      maxAttempts: 12,
    });
    Fs.mkdirSync(Path.dirname(this.dbPath), { recursive: true });
    this.db = new Database(this.dbPath, { create: true, readwrite: true });

    try {
      // H2 Law: busy_timeout MUST execute BEFORE journal_mode = WAL & quick_check.
      this.db.exec(`PRAGMA busy_timeout = ${SQLITE_BUSY_TIMEOUT_MS};`);
      this.db.exec("PRAGMA journal_mode = WAL;");
      this.db.exec("PRAGMA synchronous = NORMAL;");
      this.db.exec("PRAGMA foreign_keys = ON;");

      const qc = this.db.query("PRAGMA quick_check;").get() as { quick_check?: string } | null;
      if (qc?.quick_check !== "ok") {
        throw new FiMcpError(
          "FI_MCP_SQLITE_CORRUPT",
          `${Path.basename(this.dbPath)} failed PRAGMA quick_check: ${JSON.stringify(qc)}`,
          { dbPath: this.dbPath },
        );
      }
      this.db.exec(SCHEMA_SQL);
    } catch (err) {
      this.db.close();
      if (err instanceof FiMcpError) throw err;
      throw new FiMcpError(
        "FI_MCP_SQLITE_CORRUPT",
        `Failed to initialize canonical ${Path.basename(this.dbPath)}: ${err instanceof Error ? err.message : String(err)}`,
        { dbPath: this.dbPath },
      );
    }
    this.migrateLegacyRunsDbIfNeeded();
  }

  getLegacyMigrationWarning(): LegacyMigrationWarning | null {
    return this._legacyMigrationWarning;
  }

  /**
   * Preserves persisted async job history across the runs.sqlite -> fractal_jobs.sqlite
   * rename by migrating legacy fi_jobs and fi_job_events rows on first canonical boot.
   * Corrupt or unreadable legacy runs.sqlite is safely quarantined with a loud structured
   * diagnostic instead of bricking canonical fractal_jobs.sqlite startup or leaking handles.
   */
  private migrateLegacyRunsDbIfNeeded(): void {
    if (Path.basename(this.dbPath) !== CANONICAL_JOBS_DB_NAME) return;
    const legacyPath = Path.join(Path.dirname(this.dbPath), LEGACY_JOBS_DB_ALIAS);
    if (legacyPath === this.dbPath || !Fs.existsSync(legacyPath)) return;
    const existing = this.db.query("SELECT COUNT(*) AS cnt FROM fi_jobs").get() as { cnt?: number } | null;
    if ((existing?.cnt ?? 0) > 0) return;

    let legacyDb: Database | null = null;
    let jobs: FiJobRow[] = [];
    let events: Array<{ run_id: string; stage: string; message: string; created_at: string }> = [];
    let legacyReadFailed = false;
    let closeFailed = false;
    let legacyErrDetail = "";
    let legacyErrCode = "";

    // Phase 1: Read-only legacy inspection & extraction. ONLY legacy read/integrity errors trigger quarantine.
    try {
      legacyDb = new Database(legacyPath, { readonly: true });
      legacyDb.exec(`PRAGMA busy_timeout = ${SQLITE_BUSY_TIMEOUT_MS};`);
      const legacyQc = legacyDb.query("PRAGMA quick_check;").get() as { quick_check?: string } | null;
      if (legacyQc?.quick_check !== "ok") {
        throw new Error(`legacy PRAGMA quick_check failed: ${JSON.stringify(legacyQc)}`);
      }
      const tables = new Set(
        (
          legacyDb
            .query("SELECT name FROM sqlite_master WHERE type='table'")
            .all() as Array<{ name: string }>
        ).map((r) => r.name),
      );
      if (!tables.has("fi_jobs")) return;

      jobs = legacyDb
        .query(
          `SELECT run_id, tool_name, target_path, out_dir, pid, status, exit_code,
                  verdict_status, atomic_bug_count, matrix_score, receipt_path,
                  error_token, started_at, updated_at
           FROM fi_jobs`,
        )
        .all() as FiJobRow[];
      const validRunIds = new Set(jobs.map((j) => j.run_id));
      const rawEvents = tables.has("fi_job_events")
        ? (legacyDb
            .query("SELECT run_id, stage, message, created_at FROM fi_job_events ORDER BY event_id ASC")
            .all() as Array<{ run_id: string; stage: string; message: string; created_at: string }>)
        : [];
      // Filter orphan event rows so legacy FK anomalies cannot trigger canonical write failures.
      events = rawEvents.filter((ev) => validRunIds.has(ev.run_id));
    } catch (err) {
      legacyReadFailed = true;
      legacyErrDetail = err instanceof Error ? err.message : String(err);
      const rawCode = err && typeof err === "object" && "code" in err ? (err as { code?: unknown }).code : undefined;
      legacyErrCode = typeof rawCode === "string" ? rawCode : "";
    } finally {
      if (legacyDb) {
        try {
          legacyDb.close();
        } catch (closeErr) {
          closeFailed = true;
          const closeMsg = closeErr instanceof Error ? closeErr.message : String(closeErr);
          process.stderr.write(`[fractal-intel-mcp] legacy DB close warning: ${closeMsg}\n`);
          if (!legacyReadFailed) {
            legacyReadFailed = true;
            legacyErrDetail = `legacy close failed: ${closeMsg}`;
          }
        }
        legacyDb = null;
      }
    }

    if (legacyReadFailed) {
      const lowerDetail = legacyErrDetail.toLowerCase();
      const isGenuineCorruption =
        legacyErrCode === "SQLITE_CORRUPT" ||
        legacyErrCode === "SQLITE_NOTADB" ||
        lowerDetail.includes("sqlite_corrupt") ||
        lowerDetail.includes("sqlite_notadb") ||
        lowerDetail.includes("file is not a database") ||
        lowerDetail.includes("database disk image is malformed") ||
        lowerDetail.includes("legacy pragma quick_check failed");
      if (!isGenuineCorruption) {
        this.db.close();
        throw new FiMcpError(
          "FI_MCP_LEGACY_MIGRATION_FAILED",
          `Non-corruption error reading legacy ${LEGACY_JOBS_DB_ALIAS}: ${legacyErrDetail} (refusing destructive quarantine)`,
          { legacyPath, dbPath: this.dbPath, errCode: legacyErrCode || null },
        );
      }
      let quarantinedPath: string | null = null;
      if (!closeFailed) {
        const candidateQuarantine = `${legacyPath}.corrupt.${Date.now()}`;
        try {
          Fs.renameSync(legacyPath, candidateQuarantine);
          quarantinedPath = candidateQuarantine;
          for (const sidecar of ["-wal", "-shm"]) {
            const scPath = `${legacyPath}${sidecar}`;
            if (Fs.existsSync(scPath)) {
              Fs.renameSync(scPath, `${candidateQuarantine}${sidecar}`);
            }
          }
        } catch (renameErr) {
          process.stderr.write(
            `[fractal-intel-mcp] FI_MCP_LEGACY_QUARANTINE_RENAME_WARN: could not rename ${legacyPath}: ${String(renameErr)}\n`,
          );
        }
      }
      this._legacyMigrationWarning = {
        code: "FI_MCP_LEGACY_MIGRATION_QUARANTINED",
        legacyPath,
        quarantinedPath,
        detail: legacyErrDetail,
      };
      process.stderr.write(
        `[fractal-intel-mcp] FI_MCP_LEGACY_MIGRATION_QUARANTINED: skipped corrupt legacy ${LEGACY_JOBS_DB_ALIAS} (${legacyErrDetail}); canonical ${CANONICAL_JOBS_DB_NAME} booted cleanly${quarantinedPath ? ` (quarantined=${quarantinedPath})` : ""}\n`,
      );
      return;
    }

    if (jobs.length === 0) return;

    // Phase 2: Canonical write strictly outside legacy quarantine catch.
    // Canonical write failures MUST fail closed with FI_MCP_SQLITE_CORRUPT and NEVER rename healthy runs.sqlite.
    try {
      const insJob = this.db.query(
        `INSERT OR IGNORE INTO fi_jobs (
          run_id, tool_name, target_path, out_dir, pid, status, exit_code,
          verdict_status, atomic_bug_count, matrix_score, receipt_path,
          error_token, started_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      const insEv = this.db.query(
        "INSERT INTO fi_job_events (run_id, stage, message, created_at) VALUES (?, ?, ?, ?)",
      );
      const tx = this.db.transaction(() => {
        for (const j of jobs) {
          insJob.run(
            j.run_id,
            j.tool_name,
            j.target_path,
            j.out_dir,
            j.pid,
            j.status,
            j.exit_code,
            j.verdict_status,
            j.atomic_bug_count,
            j.matrix_score,
            j.receipt_path,
            j.error_token,
            j.started_at,
            j.updated_at,
          );
        }
        for (const ev of events) {
          insEv.run(ev.run_id, ev.stage, ev.message, ev.created_at);
        }
      });
      tx();
    } catch (err) {
      this.db.close();
      throw new FiMcpError(
        "FI_MCP_SQLITE_CORRUPT",
        `Failed to write migrated legacy ${LEGACY_JOBS_DB_ALIAS} rows into canonical ${CANONICAL_JOBS_DB_NAME}: ${err instanceof Error ? err.message : String(err)}`,
        { legacyPath, dbPath: this.dbPath },
      );
    }
  }

  /**
   * Non-blocking async retry wrapper backed by @fac/brain-core AsyncSqliteLock
   * (zero Bun.sleepSync, zero event-loop blocking).
   */
  async withLock<T>(fn: () => T | Promise<T>): Promise<T> {
    return this.asyncLock.runExclusive(fn);
  }

  async withAsyncRetry<T>(fn: () => T | Promise<T>): Promise<T> {
    return withAsyncSqliteRetry(fn, { dbPath: this.dbPath, maxAttempts: 12 });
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
    this.db
      .query(
        `INSERT INTO fi_jobs (run_id, tool_name, target_path, out_dir, status, started_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
      )
      .run(params.run_id, params.tool_name, params.target_path, params.out_dir, status, now, now);
    const row = this.getJob(params.run_id);
    if (!row) {
      throw new FiMcpError("FI_MCP_SQLITE_WRITE_FAIL", `Failed to read back inserted job ${params.run_id}`);
    }
    return row;
  }

  createJobAsync(params: {
    readonly run_id: string;
    readonly tool_name: string;
    readonly target_path: string;
    readonly out_dir: string;
    readonly status?: FiJobStatus;
  }): Promise<FiJobRow> {
    return this.asyncLock.runExclusive(() => this.createJob(params));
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

    this.db
      .query(`UPDATE fi_jobs SET ${fields.join(", ")} WHERE run_id = ?${idx}`)
      .run(...values);
    const row = this.getJob(runId);
    if (!row) {
      throw new FiMcpError("FI_MCP_RUN_NOT_FOUND", `Job not found after update: ${runId}`);
    }
    return row;
  }

  updateJobAsync(runId: string, patch: FiJobUpdate): Promise<FiJobRow> {
    return this.asyncLock.runExclusive(() => this.updateJob(runId, patch));
  }

  appendEvent(runId: string, stage: string, message: string): void {
    const now = new Date().toISOString();
    this.db
      .query(
        `INSERT INTO fi_job_events (run_id, stage, message, created_at)
         VALUES (?1, ?2, ?3, ?4)`,
      )
      .run(runId, stage, message.slice(0, 2048), now);
  }

  appendEventAsync(runId: string, stage: string, message: string): Promise<void> {
    return this.asyncLock.runExclusive(() => this.appendEvent(runId, stage, message));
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

  hasJobPush(runId: string, batchKind: FiJobPushBatchKind): boolean {
    const row = this.db
      .query("SELECT 1 AS ok FROM fi_job_pushes WHERE run_id = ?1 AND batch_kind = ?2 LIMIT 1")
      .get(runId, batchKind) as { ok?: number } | null;
    return row?.ok === 1;
  }

  getJobPush(runId: string, batchKind: FiJobPushBatchKind): FiJobPushRow | null {
    const row = this.db
      .query("SELECT * FROM fi_job_pushes WHERE run_id = ?1 AND batch_kind = ?2 LIMIT 1")
      .get(runId, batchKind) as FiJobPushRow | null;
    return row ?? null;
  }

  recordJobPush(params: {
    readonly run_id: string;
    readonly batch_kind: FiJobPushBatchKind;
    readonly notify_session: string;
    readonly notify_mode: FiJobPushNotifyMode;
    readonly msg_id: string;
    readonly status: FiJobPushStatus;
    readonly wake_ok: number;
    readonly wake_latency_ms: number;
    readonly error_token?: string | null;
    readonly error_detail?: string | null;
  }): { readonly inserted: boolean; readonly row: FiJobPushRow } {
    const now = new Date().toISOString();
    const res = this.db
      .query(
        `INSERT OR IGNORE INTO fi_job_pushes (
          run_id, batch_kind, notify_session, notify_mode, msg_id,
          status, wake_ok, wake_latency_ms, error_token, error_detail, created_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`,
      )
      .run(
        params.run_id,
        params.batch_kind,
        params.notify_session,
        params.notify_mode,
        params.msg_id,
        params.status,
        params.wake_ok ? 1 : 0,
        Math.max(0, Math.round(params.wake_latency_ms)),
        params.error_token ?? null,
        params.error_detail ?? null,
        now,
      );
    const row = this.getJobPush(params.run_id, params.batch_kind);
    if (!row) {
      throw new FiMcpError(
        "FI_MCP_SQLITE_WRITE_FAIL",
        `Failed to read back fi_job_pushes row for ${params.run_id}/${params.batch_kind}`,
      );
    }
    return { inserted: res.changes > 0, row };
  }

  recordJobPushAsync(params: {
    readonly run_id: string;
    readonly batch_kind: FiJobPushBatchKind;
    readonly notify_session: string;
    readonly notify_mode: FiJobPushNotifyMode;
    readonly msg_id: string;
    readonly status: FiJobPushStatus;
    readonly wake_ok: number;
    readonly wake_latency_ms: number;
    readonly error_token?: string | null;
    readonly error_detail?: string | null;
  }): Promise<{ readonly inserted: boolean; readonly row: FiJobPushRow }> {
    return this.asyncLock.runExclusive(() => this.recordJobPush(params));
  }

  listJobPushes(runId: string): ReadonlyArray<FiJobPushRow> {
    return this.db
      .query("SELECT * FROM fi_job_pushes WHERE run_id = ?1 ORDER BY created_at ASC, batch_kind ASC")
      .all(runId) as FiJobPushRow[];
  }

  close(): void {
    this.db.close();
  }
}
