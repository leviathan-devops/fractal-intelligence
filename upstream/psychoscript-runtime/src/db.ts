import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";

export const DEFAULT_DB_PATH =
  process.env.PSYCHOSCRIPT_DB_PATH ||
  join(homedir(), "JARVIS_WORKSPACE", "Antigravity", "psychoscript", "store.sqlite");

export type RunStatus = "running" | "suspended" | "completed" | "failed" | "cancelled";
export type GateStatus = "pending" | "resolved" | "rejected" | "cancelled";

export interface RunRow {
  run_id: string;
  label: string | null;
  status: RunStatus;
  code: string;
  snapshot_bytes: Uint8Array | null;
  snapshot_size: number;
  pending_gate_id: string | null;
  result_json: string | null;
  error_json: string | null;
  logs_json: string | null;
  created_at: string;
  updated_at: string;
}

export interface GateRow {
  gate_id: string;
  run_id: string;
  call_key: string;
  kind: string;
  title: string;
  payload_json: string | null;
  status: GateStatus;
  resolution_json: string | null;
  reject_reason: string | null;
  created_at: string;
  updated_at: string;
}

export class PsychoStore {
  readonly db: Database;
  readonly dbPath: string;

  constructor(dbPath = DEFAULT_DB_PATH) {
    this.dbPath = dbPath;
    mkdirSync(dirname(dbPath), { recursive: true });
    this.db = new Database(dbPath, { create: true });
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.db.exec("PRAGMA busy_timeout = 5000;");
    this.db.exec("PRAGMA foreign_keys = ON;");
    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS runs (
        run_id TEXT PRIMARY KEY,
        label TEXT,
        status TEXT NOT NULL,
        code TEXT NOT NULL,
        snapshot_bytes BLOB,
        snapshot_size INTEGER NOT NULL DEFAULT 0,
        pending_gate_id TEXT,
        result_json TEXT,
        error_json TEXT,
        logs_json TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS gates (
        gate_id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL,
        call_key TEXT NOT NULL UNIQUE,
        kind TEXT NOT NULL,
        title TEXT NOT NULL,
        payload_json TEXT,
        status TEXT NOT NULL,
        resolution_json TEXT,
        reject_reason TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_runs_status_updated ON runs(status, updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_gates_run_status ON gates(run_id, status);

      CREATE TABLE IF NOT EXISTS kv (
        k TEXT PRIMARY KEY,
        v_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS repl_sessions (
        session_key TEXT PRIMARY KEY,
        snapshot_bytes BLOB NOT NULL,
        snapshot_size INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );
    `);
  }

  now(): string {
    return new Date().toISOString();
  }

  createRun(runId: string, code: string, label?: string): void {
    const t = this.now();
    this.db
      .query(
        `INSERT INTO runs (run_id, label, status, code, snapshot_bytes, snapshot_size, pending_gate_id, created_at, updated_at)
         VALUES (?, ?, 'running', ?, NULL, 0, NULL, ?, ?)
         ON CONFLICT(run_id) DO UPDATE SET status='running', updated_at=excluded.updated_at`
      )
      .run(runId, label ?? null, code, t, t);
  }

  markSuspended(runId: string, bytes: Uint8Array, pendingGateId: string | null, logs?: ReadonlyArray<string>): void {
    const t = this.now();
    this.db
      .query(
        `UPDATE runs
         SET status='suspended', snapshot_bytes=?, snapshot_size=?, pending_gate_id=?, logs_json=?, updated_at=?
         WHERE run_id=?`
      )
      .run(bytes, bytes.byteLength, pendingGateId, logs ? JSON.stringify(logs) : null, t, runId);
  }

  markCompleted(runId: string, value: unknown, logs?: ReadonlyArray<string>): void {
    const t = this.now();
    this.db
      .query(
        `UPDATE runs
         SET status='completed', snapshot_bytes=NULL, snapshot_size=0, pending_gate_id=NULL,
             result_json=?, error_json=NULL, logs_json=?, updated_at=?
         WHERE run_id=?`
      )
      .run(JSON.stringify(value ?? null), logs ? JSON.stringify(logs) : null, t, runId);
  }

  markFailed(runId: string, error: unknown, logs?: ReadonlyArray<string>): void {
    const t = this.now();
    this.db
      .query(
        `UPDATE runs
         SET status='failed', snapshot_bytes=NULL, snapshot_size=0, pending_gate_id=NULL,
             error_json=?, logs_json=?, updated_at=?
         WHERE run_id=?`
      )
      .run(JSON.stringify(error ?? null), logs ? JSON.stringify(logs) : null, t, runId);
  }

  markCancelled(runId: string): boolean {
    const row = this.getRun(runId);
    if (!row) return false;
    const t = this.now();
    this.db
      .query(
        `UPDATE runs SET status='cancelled', snapshot_bytes=NULL, snapshot_size=0, pending_gate_id=NULL, updated_at=? WHERE run_id=?`
      )
      .run(t, runId);
    this.db
      .query(`UPDATE gates SET status='cancelled', updated_at=? WHERE run_id=? AND status='pending'`)
      .run(t, runId);
    return true;
  }

  getRun(runId: string): RunRow | null {
    return (this.db.query(`SELECT * FROM runs WHERE run_id=?`).get(runId) as RunRow | null) ?? null;
  }

  listRuns(status?: string, limit = 25): Array<Omit<RunRow, "snapshot_bytes" | "code"> & { code_preview: string }> {
    const lim = Math.max(1, Math.min(100, Number(limit) || 25));
    const rows = status
      ? (this.db
          .query(
            `SELECT run_id, label, status, substr(code, 1, 140) AS code_preview, snapshot_size, pending_gate_id,
                    result_json, error_json, logs_json, created_at, updated_at
             FROM runs WHERE status=? ORDER BY updated_at DESC LIMIT ?`
          )
          .all(status, lim) as any[])
      : (this.db
          .query(
            `SELECT run_id, label, status, substr(code, 1, 140) AS code_preview, snapshot_size, pending_gate_id,
                    result_json, error_json, logs_json, created_at, updated_at
             FROM runs ORDER BY updated_at DESC LIMIT ?`
          )
          .all(lim) as any[]);
    return rows;
  }

  upsertGate(gateId: string, runId: string, callKey: string, kind: string, title: string, payload: unknown): GateRow {
    const existing = this.db.query(`SELECT * FROM gates WHERE call_key=?`).get(callKey) as GateRow | null;
    if (existing) return existing;
    const t = this.now();
    this.db
      .query(
        `INSERT INTO gates (gate_id, run_id, call_key, kind, title, payload_json, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
      )
      .run(gateId, runId, callKey, kind, title, payload === undefined ? null : JSON.stringify(payload), t, t);
    return this.getGate(gateId)!;
  }

  getGate(gateId: string): GateRow | null {
    return (this.db.query(`SELECT * FROM gates WHERE gate_id=?`).get(gateId) as GateRow | null) ?? null;
  }

  getPendingGateForRun(runId: string): GateRow | null {
    return (
      (this.db
        .query(`SELECT * FROM gates WHERE run_id=? AND status='pending' ORDER BY created_at DESC LIMIT 1`)
        .get(runId) as GateRow | null) ?? null
    );
  }

  resolveGate(gateId: string, resolution: unknown): void {
    const t = this.now();
    this.db
      .query(`UPDATE gates SET status='resolved', resolution_json=?, reject_reason=NULL, updated_at=? WHERE gate_id=?`)
      .run(JSON.stringify(resolution ?? true), t, gateId);
  }

  rejectGate(gateId: string, reason: string): void {
    const t = this.now();
    this.db
      .query(`UPDATE gates SET status='rejected', reject_reason=?, updated_at=? WHERE gate_id=?`)
      .run(reason, t, gateId);
  }

  cancelGate(gateId: string): void {
    const t = this.now();
    this.db
      .query(`UPDATE gates SET status='cancelled', updated_at=? WHERE gate_id=? AND status='pending'`)
      .run(t, gateId);
  }

  kvGet(key: string): unknown {
    const row = this.db.query(`SELECT v_json FROM kv WHERE k=?`).get(key) as { v_json: string } | null;
    return row ? JSON.parse(row.v_json) : null;
  }

  kvSet(key: string, value: unknown): void {
    this.db
      .query(
        `INSERT INTO kv (k, v_json, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(k) DO UPDATE SET v_json=excluded.v_json, updated_at=excluded.updated_at`
      )
      .run(key, JSON.stringify(value ?? null), this.now());
  }

  kvDelete(key: string): boolean {
    const res = this.db.query(`DELETE FROM kv WHERE k=?`).run(key);
    return res.changes > 0;
  }

  kvList(prefix = ""): string[] {
    const rows = this.db
      .query(`SELECT k FROM kv WHERE k LIKE ? ORDER BY k ASC LIMIT 200`)
      .all(`${prefix}%`) as Array<{ k: string }>;
    return rows.map((r) => r.k);
  }

  getReplSnapshot(sessionKey: string): Uint8Array | null {
    const row = this.db
      .query(`SELECT snapshot_bytes FROM repl_sessions WHERE session_key=?`)
      .get(sessionKey) as { snapshot_bytes: Uint8Array } | null;
    return row?.snapshot_bytes ? new Uint8Array(row.snapshot_bytes) : null;
  }

  saveReplSnapshot(sessionKey: string, bytes: Uint8Array): void {
    this.db
      .query(
        `INSERT INTO repl_sessions (session_key, snapshot_bytes, snapshot_size, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(session_key) DO UPDATE SET
           snapshot_bytes=excluded.snapshot_bytes,
           snapshot_size=excluded.snapshot_size,
           updated_at=excluded.updated_at`
      )
      .run(sessionKey, bytes, bytes.byteLength, this.now());
  }

  deleteReplSnapshot(sessionKey: string): boolean {
    const res = this.db.query(`DELETE FROM repl_sessions WHERE session_key=?`).run(sessionKey);
    return res.changes > 0;
  }

  close(): void {
    this.db.close();
  }
}
