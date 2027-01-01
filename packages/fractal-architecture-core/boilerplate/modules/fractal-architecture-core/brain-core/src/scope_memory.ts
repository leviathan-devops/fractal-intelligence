/**
 * scope_memory.ts — Consolidated Async SQLite WAL Run & Finding Ledger.
 *
 * Replaces duplicate `fasb-cli`/`fisb-cli` scope stores and eliminates all
 * `Bun.sleepSync` busy-wait retries via `AsyncSqliteLock` (WAL + busy_timeout
 * + async setTimeout exponential backoff).
 */

import * as fs from "node:fs";
import * as path from "node:path";
import * as crypto from "node:crypto";
import type { Database } from "bun:sqlite";
import type { AuditRunReceipt } from "./contracts";
import { AsyncSqliteLock } from "./async_sqlite_lock";

const SCOPE_MEMORY_DDL = `
CREATE TABLE IF NOT EXISTS aether_runs (
  run_id TEXT PRIMARY KEY,
  tool TEXT NOT NULL,
  target_path TEXT NOT NULL,
  spec_path TEXT,
  transcript_path TEXT,
  project_slug TEXT,
  git_branch TEXT NOT NULL DEFAULT '',
  git_commit TEXT NOT NULL DEFAULT '',
  verdict_status TEXT NOT NULL,
  matrix_score TEXT NOT NULL,
  exit_code INTEGER NOT NULL,
  atomic_bug_count INTEGER NOT NULL,
  timestamp_iso TEXT NOT NULL,
  receipt_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_aether_runs_timestamp ON aether_runs(timestamp_iso DESC);

CREATE TABLE IF NOT EXISTS scope_findings (
  finding_id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL,
  tool TEXT NOT NULL,
  bug_id TEXT NOT NULL,
  severity TEXT NOT NULL,
  category TEXT NOT NULL,
  file_path TEXT NOT NULL,
  line_start INTEGER NOT NULL,
  line_end INTEGER NOT NULL,
  quote_sha256 TEXT NOT NULL,
  cot_impulse_root TEXT NOT NULL,
  mpse_violation_eq TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  jesl_verify_card_json TEXT NOT NULL DEFAULT '',
  pass2_fac_archetype TEXT,
  pass2_risk_prob REAL,
  git_branch TEXT NOT NULL DEFAULT '',
  git_commit TEXT NOT NULL DEFAULT '',
  resolution_status TEXT NOT NULL DEFAULT 'OPEN',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_scope_findings_run ON scope_findings(run_id);
CREATE INDEX IF NOT EXISTS idx_scope_findings_status ON scope_findings(resolution_status);
`;

const CORE_AETHER_RUNS_COLS = [
  "run_id",
  "tool",
  "target_path",
  "verdict_status",
  "matrix_score",
  "exit_code",
  "atomic_bug_count",
  "timestamp_iso",
  "receipt_json",
  "created_at",
] as const;

const REQUIRED_AETHER_RUNS_COLS = [
  ...CORE_AETHER_RUNS_COLS,
  "spec_path",
  "transcript_path",
  "project_slug",
  "git_branch",
  "git_commit",
] as const;

const CORE_SCOPE_FINDINGS_COLS = [
  "finding_id",
  "run_id",
  "tool",
  "bug_id",
  "severity",
  "category",
  "file_path",
  "line_start",
  "line_end",
  "quote_sha256",
  "cot_impulse_root",
  "mpse_violation_eq",
  "created_at",
] as const;

const REQUIRED_SCOPE_FINDINGS_COLS = [
  ...CORE_SCOPE_FINDINGS_COLS,
  "notes",
  "jesl_verify_card_json",
  "pass2_fac_archetype",
  "pass2_risk_prob",
  "git_branch",
  "git_commit",
  "resolution_status",
] as const;

function readTableColumns(db: Database, tableName: string): Set<string> | null {
  const exists = db
    .query("SELECT name FROM sqlite_master WHERE type='table' AND name=?")
    .get(tableName) as { name?: string } | null;
  if (!exists?.name) return null;
  const rows = db.query(`PRAGMA table_info(${tableName})`).all() as Array<{ name: string }>;
  return new Set(rows.map((r) => r.name));
}

function ensureAndMigrateTable(
  db: Database,
  tableName: string,
  coreCols: ReadonlyArray<string>,
  migrations: ReadonlyArray<{ readonly col: string; readonly defSql: string }>,
  errorPrefix: string,
): void {
  const cols = readTableColumns(db, tableName);
  if (!cols) return;
  for (const coreCol of coreCols) {
    if (!cols.has(coreCol)) {
      throw new Error(
        `${errorPrefix}: table '${tableName}' missing required core column '${coreCol}'`,
      );
    }
  }
  for (const m of migrations) {
    if (!cols.has(m.col)) {
      db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${m.col} ${m.defSql};`);
    }
  }
}

function verifySchemaColumns(
  db: Database,
  tableName: string,
  requiredCols: ReadonlyArray<string>,
  errorPrefix: string,
): void {
  const cols = readTableColumns(db, tableName);
  if (!cols) {
    throw new Error(`${errorPrefix}: missing required table '${tableName}'`);
  }
  for (const reqCol of requiredCols) {
    if (!cols.has(reqCol)) {
      throw new Error(
        `${errorPrefix}: table '${tableName}' failed integrity check for column '${reqCol}'`,
      );
    }
  }
}

function ensureScopeSchema(db: Database, errorPrefix: string): void {
  ensureAndMigrateTable(
    db,
    "aether_runs",
    CORE_AETHER_RUNS_COLS,
    [
      { col: "spec_path", defSql: "TEXT" },
      { col: "transcript_path", defSql: "TEXT" },
      { col: "project_slug", defSql: "TEXT" },
      { col: "git_branch", defSql: "TEXT NOT NULL DEFAULT ''" },
      { col: "git_commit", defSql: "TEXT NOT NULL DEFAULT ''" },
    ],
    errorPrefix,
  );
  ensureAndMigrateTable(
    db,
    "scope_findings",
    CORE_SCOPE_FINDINGS_COLS,
    [
      { col: "notes", defSql: "TEXT NOT NULL DEFAULT ''" },
      { col: "jesl_verify_card_json", defSql: "TEXT NOT NULL DEFAULT ''" },
      { col: "pass2_fac_archetype", defSql: "TEXT" },
      { col: "pass2_risk_prob", defSql: "REAL" },
      { col: "git_branch", defSql: "TEXT NOT NULL DEFAULT ''" },
      { col: "git_commit", defSql: "TEXT NOT NULL DEFAULT ''" },
      { col: "resolution_status", defSql: "TEXT NOT NULL DEFAULT 'OPEN'" },
    ],
    errorPrefix,
  );
  db.exec(SCOPE_MEMORY_DDL);
  verifySchemaColumns(db, "aether_runs", REQUIRED_AETHER_RUNS_COLS, errorPrefix);
  verifySchemaColumns(db, "scope_findings", REQUIRED_SCOPE_FINDINGS_COLS, errorPrefix);
}

async function readGitOutput(args: ReadonlyArray<string>): Promise<string> {
  try {
    const proc = Bun.spawn(["git", ...args], {
      stdout: "pipe",
      stderr: "ignore",
    });
    const [text, code] = await Promise.all([
      new Response(proc.stdout).text(),
      proc.exited,
    ]);
    return code === 0 ? text.trim() : "";
  } catch (gitErr) {
    process.stderr.write(`[scope_memory] git probe unavailable: ${String(gitErr)}\n`);
    return "";
  }
}

export async function resolveGitContext(targetPath: string): Promise<{
  readonly gitBranch: string;
  readonly gitCommit: string;
}> {
  try {
    const abs = path.resolve(targetPath);
    if (!fs.existsSync(abs)) {
      return { gitBranch: "", gitCommit: "" };
    }
    const dir = fs.statSync(abs).isFile() ? path.dirname(abs) : abs;
    const [gitBranch, gitCommit] = await Promise.all([
      readGitOutput(["-C", dir, "rev-parse", "--abbrev-ref", "HEAD"]),
      readGitOutput(["-C", dir, "rev-parse", "HEAD"]),
    ]);
    return { gitBranch, gitCommit };
  } catch (ctxErr) {
    process.stderr.write(`[scope_memory] resolveGitContext warning for ${targetPath}: ${String(ctxErr)}\n`);
    return { gitBranch: "", gitCommit: "" };
  }
}

function errorPrefixFor(tool?: string): string {
  return tool === "fisb" ? "FISB_SCOPE_CORRUPT" : "FASB_SCOPE_CORRUPT";
}

/**
 * Record an `AuditRunReceipt` and all of its atomic bugs in a single async-locked WAL transaction.
 */
export async function recordAetherRun(
  dbPath: string,
  receipt: AuditRunReceipt,
): Promise<{ readonly runId: string; readonly rowCount: number }> {
  const errorPrefix = errorPrefixFor(receipt.tool);
  const { gitBranch, gitCommit } = await resolveGitContext(receipt.targetPath);
  const lock = new AsyncSqliteLock(dbPath);

  return lock.withDatabase(
    (db) => {
      ensureScopeSchema(db, errorPrefix);
      const runId = `${receipt.tool}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
      const createdAt = new Date().toISOString();
      const matrixScoreText = String(receipt.verdict.matrixScore);
      const receiptJson = JSON.stringify(receipt);

      const insertRun = db.prepare(`
        INSERT INTO aether_runs (
          run_id, tool, target_path, spec_path, transcript_path, project_slug,
          git_branch, git_commit, verdict_status, matrix_score, exit_code,
          atomic_bug_count, timestamp_iso, receipt_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const insertFinding = db.prepare(`
        INSERT INTO scope_findings (
          finding_id, run_id, tool, bug_id, severity, category, file_path,
          line_start, line_end, quote_sha256, cot_impulse_root, mpse_violation_eq,
          notes, jesl_verify_card_json,
          pass2_fac_archetype, pass2_risk_prob, git_branch, git_commit,
          resolution_status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const checkResolvedStmt = db.prepare(`
        SELECT 1
        FROM scope_findings sf
        JOIN aether_runs ar ON ar.run_id = sf.run_id
        WHERE ar.target_path = ?
          AND sf.tool = ?
          AND sf.git_branch = ?
          AND sf.file_path = ?
          AND sf.category = ?
          AND sf.quote_sha256 = ?
          AND sf.resolution_status = 'RESOLVED'
        LIMIT 1
      `);

      const writeTx = db.transaction(() => {
        insertRun.run(
          runId,
          receipt.tool,
          receipt.targetPath,
          receipt.specPath ?? null,
          receipt.transcriptPath ?? null,
          receipt.projectSlug ?? null,
          gitBranch,
          gitCommit,
          receipt.verdict.status,
          matrixScoreText,
          receipt.exitCode,
          receipt.atomicBugs.length,
          receipt.timestampIso,
          receiptJson,
          createdAt,
        );

        for (const bug of receipt.atomicBugs) {
          const alreadyResolved = Boolean(
            checkResolvedStmt.get(
              receipt.targetPath,
              receipt.tool,
              gitBranch,
              bug.filePath,
              bug.category,
              bug.quoteSha256,
            ),
          );
          insertFinding.run(
            `${runId}:${bug.bugId}`,
            runId,
            receipt.tool,
            bug.bugId,
            bug.severity,
            bug.category,
            bug.filePath,
            bug.lineStart,
            bug.lineEnd,
            bug.quoteSha256,
            bug.cotImpulseRoot,
            bug.mpseViolationEq,
            bug.notes ?? bug.aetherNotes ?? "",
            bug.jeslVerifyCard ? JSON.stringify(bug.jeslVerifyCard) : "",
            bug.pass2FacArchetype,
            bug.pass2RiskProb,
            gitBranch,
            gitCommit,
            alreadyResolved ? "RESOLVED" : "OPEN",
            createdAt,
          );
        }
        return 1 + receipt.atomicBugs.length;
      });

      const rowCount = writeTx.immediate();
      return { runId, rowCount };
    },
    { errorPrefix },
  );
}

/**
 * Mark a recorded finding as `RESOLVED` under `AsyncSqliteLock`.
 */
export async function resolveScopeFinding(
  dbPath: string,
  findingId: string,
  tool?: "fasb" | "fisb",
): Promise<boolean> {
  const errorPrefix = errorPrefixFor(tool);
  const lock = new AsyncSqliteLock(dbPath);
  return lock.withDatabase(
    (db) => {
      ensureScopeSchema(db, errorPrefix);
      const res = db
        .prepare("UPDATE scope_findings SET resolution_status = 'RESOLVED' WHERE finding_id = ?")
        .run(findingId);
      return res.changes > 0;
    },
    { errorPrefix },
  );
}

/**
 * List currently `OPEN` findings from `scope_findings`.
 */
export async function listOpenFindings(
  dbPath: string,
  opts: {
    readonly targetPath?: string;
    readonly gitBranch?: string;
    readonly limit?: number;
    readonly tool?: "fasb" | "fisb";
  } = {},
): Promise<ReadonlyArray<Record<string, unknown>>> {
  const errorPrefix = errorPrefixFor(opts.tool);
  const cappedLimit = Math.max(1, Math.min(500, Math.floor(opts.limit ?? 100)));
  const lock = new AsyncSqliteLock(dbPath);
  return lock.withDatabase(
    (db) => {
      ensureScopeSchema(db, errorPrefix);
      const clauses: string[] = ["sf.resolution_status = 'OPEN'"];
      const params: Array<string | number> = [];
      if (opts.targetPath !== undefined) {
        clauses.push("ar.target_path = ?");
        params.push(opts.targetPath);
      }
      if (opts.gitBranch !== undefined) {
        clauses.push("sf.git_branch = ?");
        params.push(opts.gitBranch);
      }
      params.push(cappedLimit);
      const stmt = db.prepare(`
        SELECT
          sf.finding_id,
          sf.run_id,
          sf.tool,
          sf.bug_id,
          sf.severity,
          sf.category,
          sf.file_path,
          sf.line_start,
          sf.line_end,
          sf.quote_sha256,
          sf.git_branch,
          sf.git_commit,
          sf.resolution_status,
          sf.created_at,
          ar.target_path
        FROM scope_findings sf
        JOIN aether_runs ar ON ar.run_id = sf.run_id
        WHERE ${clauses.join(" AND ")}
        ORDER BY sf.rowid DESC
        LIMIT ?
      `);
      return stmt.all(...params) as Array<Record<string, unknown>>;
    },
    { errorPrefix },
  );
}

/**
 * List recent recorded `aether_runs` rows in reverse chronological insertion order.
 */
export async function listAetherRuns(
  dbPath: string,
  limit: number = 20,
  tool?: "fasb" | "fisb",
): Promise<ReadonlyArray<Record<string, unknown>>> {
  const errorPrefix = errorPrefixFor(tool);
  const cappedLimit = Math.max(1, Math.min(500, Math.floor(limit)));
  const lock = new AsyncSqliteLock(dbPath);
  return lock.withDatabase(
    (db) => {
      ensureScopeSchema(db, errorPrefix);
      const stmt = db.prepare(`
        SELECT
          run_id,
          tool,
          target_path,
          spec_path,
          transcript_path,
          project_slug,
          git_branch,
          git_commit,
          verdict_status,
          matrix_score,
          exit_code,
          atomic_bug_count,
          timestamp_iso,
          created_at
        FROM aether_runs
        ORDER BY rowid DESC
        LIMIT ?
      `);
      return stmt.all(cappedLimit) as Array<Record<string, unknown>>;
    },
    { errorPrefix },
  );
}
