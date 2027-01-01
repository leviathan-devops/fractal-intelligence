/**
 * acp_agent_registry.ts — Durable SQLite WAL + FTS5 Semantic Session Organizer.
 *
 * Indexes persistent embedded ACP agent sessions (`ses_*` in `opencode.db`) by
 * semantic key `<project>/<tool>/<repo_slug>/<role>`, human-readable title, tags,
 * rolling context summary, verdict, Merkle SHA, and lifecycle state so sessions
 * remain searchable, organized, and resumable weeks or months later.
 *
 * - Strictly read-only when inspecting `opencode.db` (`session_v2`).
 * - Uses `AsyncSqliteLock` (WAL + `PRAGMA busy_timeout = 15000` + async backoff).
 * - ZERO `Bun.sleepSync`, ZERO regex-as-intelligence, ZERO YAML.
 */

import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Database } from "bun:sqlite";
import { AsyncSqliteLock, SQLITE_BUSY_TIMEOUT_MS } from "./async_sqlite_lock";

export type PersistentAgentStatus =
  | "WARM_IDLE"
  | "WARM_BUSY"
  | "PARKED_RESUMABLE"
  | "REHYDRATED"
  | "ARCHIVED";

export const MAX_ROLLING_SUMMARY_CHARS = 8_192;

const TOOL_DISPLAY_MAP: Readonly<Record<string, string>> = {
  fasb: "FASB",
  fisb: "FISB",
  jesl: "JESL",
  fic: "FIC",
  afmc: "AFMC",
  mcp: "MCP",
  fia: "FIA",
};

const REGISTRY_DDL = `
CREATE TABLE IF NOT EXISTS acp_persistent_agents (
  agent_key TEXT PRIMARY KEY,
  project_slug TEXT NOT NULL,
  tool TEXT NOT NULL,
  repo_slug TEXT NOT NULL,
  canonical_repo_root TEXT NOT NULL,
  cwd TEXT NOT NULL,
  role TEXT NOT NULL,
  semantic_title TEXT NOT NULL,
  tags_json TEXT NOT NULL DEFAULT '[]',
  session_id TEXT NOT NULL,
  model TEXT NOT NULL,
  last_effort TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL,
  broker_pid INTEGER,
  socket_path TEXT,
  turn_count INTEGER NOT NULL DEFAULT 0,
  run_count INTEGER NOT NULL DEFAULT 0,
  last_merkle_sha TEXT NOT NULL DEFAULT '',
  rolling_context_summary TEXT NOT NULL DEFAULT '',
  last_verdict TEXT NOT NULL DEFAULT '',
  tdai_fact_ref TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  last_used_at TEXT NOT NULL,
  parked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_acp_agents_scope
  ON acp_persistent_agents(project_slug, tool, repo_slug);

CREATE INDEX IF NOT EXISTS idx_acp_agents_session_id
  ON acp_persistent_agents(session_id);

CREATE INDEX IF NOT EXISTS idx_acp_agents_status_used
  ON acp_persistent_agents(status, last_used_at DESC);

CREATE VIRTUAL TABLE IF NOT EXISTS acp_agents_fts USING fts5(
  agent_key,
  project_slug,
  tool,
  repo_slug,
  role,
  semantic_title,
  tags_json,
  rolling_context_summary,
  tokenize='unicode61'
);
`;

export interface PersistentAgentRecord {
  readonly agent_key: string;
  readonly project_slug: string;
  readonly tool: string;
  readonly repo_slug: string;
  readonly canonical_repo_root: string;
  readonly cwd: string;
  readonly role: string;
  readonly semantic_title: string;
  readonly tags_json: string;
  readonly session_id: string;
  readonly model: string;
  readonly last_effort: string;
  readonly status: PersistentAgentStatus;
  readonly broker_pid: number | null;
  readonly socket_path: string | null;
  readonly turn_count: number;
  readonly run_count: number;
  readonly last_merkle_sha: string;
  readonly rolling_context_summary: string;
  readonly last_verdict: string;
  readonly tdai_fact_ref: string;
  readonly created_at: string;
  readonly last_used_at: string;
  readonly parked_at: string | null;
}

export interface UpsertPersistentAgentInput {
  readonly agentKey?: string;
  readonly projectSlug: string;
  readonly tool: string;
  readonly repoRoot: string;
  readonly cwd?: string;
  readonly role: string;
  readonly semanticTitle?: string;
  readonly tags?: ReadonlyArray<string>;
  readonly sessionId: string;
  readonly model: string;
  readonly lastEffort?: string;
  readonly status?: PersistentAgentStatus;
  readonly brokerPid?: number | null;
  readonly socketPath?: string | null;
  readonly turnCount?: number;
  readonly runCount?: number;
  readonly incrementRunCount?: boolean;
  readonly lastMerkleSha?: string;
  readonly rollingContextSummary?: string;
  readonly lastVerdict?: string;
  readonly tdaiFactRef?: string;
  readonly parkedAt?: string | null;
}

export interface ListPersistentAgentsFilters {
  readonly projectSlug?: string;
  readonly tool?: string;
  readonly repoSlug?: string;
  readonly status?: PersistentAgentStatus;
  readonly includeArchived?: boolean;
  readonly limit?: number;
}

export interface RecordAgentTurnInput {
  readonly verdict?: string;
  readonly merkleSha?: string;
  readonly contextSummary?: string;
  readonly effort?: string;
  readonly turnDelta?: number;
  readonly status?: PersistentAgentStatus;
  readonly tdaiFactRef?: string;
  readonly model?: string;
}

export interface OpenCodeSessionCheck {
  readonly exists: boolean;
  readonly dbAvailable: boolean;
  readonly directory: string;
  readonly title: string;
  readonly timeUpdated: number;
}

export function resolveDefaultAgentRegistryDbPath(): string {
  const explicit = (process.env.FRACTAL_AGENT_REGISTRY_DB ?? "").trim();
  if (explicit) return Path.resolve(explicit);
  const agyState = (process.env.AGY_STATE_DIR ?? "").trim();
  if (agyState) {
    return Path.join(Path.resolve(agyState), "fractal-intel", "acp_agent_registry.sqlite");
  }
  return Path.join(Os.homedir(), ".local", "state", "fractal-intel", "acp_agent_registry.sqlite");
}

export function resolveDefaultOpenCodeDbPath(): string {
  const explicit = (process.env.FRACTAL_OPENCODE_DB ?? "").trim();
  if (explicit) return Path.resolve(explicit);
  return Path.join(Os.homedir(), ".local", "share", "opencode", "opencode.db");
}

/**
 * Deterministic wire-format slug sanitizer (ASCII lowercase alnum, `-`, `_`).
 */
export function sanitizeSemanticSegment(raw: string, fallback: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return fallback;
  let out = "";
  let prevDash = false;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed.charCodeAt(i);
    const isAlnum = (ch >= 97 && ch <= 122) || (ch >= 48 && ch <= 57);
    const isKeep = isAlnum || ch === 95 || ch === 46;
    if (isKeep) {
      out += trimmed[i]!;
      prevDash = false;
    } else if (!prevDash && out.length > 0) {
      out += "-";
      prevDash = true;
    }
  }
  while (out.endsWith("-")) {
    out = out.slice(0, -1);
  }
  return out || fallback;
}

export function canonicalizeRepoSlug(repoRoot: string): string {
  const resolved = Path.resolve(repoRoot || process.cwd());
  const base = Path.basename(resolved);
  return sanitizeSemanticSegment(base || "repo", "repo");
}

export function buildSemanticAgentKey(params: {
  readonly projectSlug: string;
  readonly tool: string;
  readonly repoRoot: string;
  readonly role: string;
}): string {
  const project = sanitizeSemanticSegment(params.projectSlug, "fractal-stack");
  const tool = sanitizeSemanticSegment(params.tool, "acp");
  const repoSlug = canonicalizeRepoSlug(params.repoRoot);
  const role = sanitizeSemanticSegment(params.role, "worker");
  return `${project}/${tool}/${repoSlug}/${role}`;
}

function titleCaseRole(role: string): string {
  const parts = role.trim().split(/[-_\s/]+/).filter(Boolean);
  return parts
    .map((part) => {
      if (part.length === 0) return part;
      const lower = part.toLowerCase();
      if (lower.startsWith("stage") && part.length > 5) {
        return `Stage-${part.slice(5)}`;
      }
      return lower[0]!.toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

export function buildSemanticAgentTitle(params: {
  readonly projectSlug: string;
  readonly tool: string;
  readonly repoRoot: string;
  readonly role: string;
  readonly tags?: ReadonlyArray<string>;
}): string {
  const toolKey = params.tool.trim().toLowerCase();
  const toolLabel = TOOL_DISPLAY_MAP[toolKey] ?? params.tool.trim().toUpperCase();
  const roleLabel = titleCaseRole(params.role) || "Worker";
  const repoSlug = canonicalizeRepoSlug(params.repoRoot);
  const tagSuffix =
    params.tags && params.tags.length > 0
      ? ` [${params.tags.slice(0, 3).map((t) => t.trim()).filter(Boolean).join(", ")}]`
      : "";
  const projectNote =
    params.projectSlug.trim() && params.projectSlug.trim() !== repoSlug
      ? params.projectSlug.trim()
      : repoSlug;
  return `${toolLabel} ${roleLabel} · ${projectNote}${tagSuffix}`;
}

function normalizeTagsJson(tags?: ReadonlyArray<string>): string {
  if (!tags || tags.length === 0) return "[]";
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of tags) {
    const clean = t.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return JSON.stringify(out);
}

function boundSummary(summary: string): string {
  const trimmed = summary.trim();
  if (trimmed.length <= MAX_ROLLING_SUMMARY_CHARS) return trimmed;
  return trimmed.slice(trimmed.length - MAX_ROLLING_SUMMARY_CHARS);
}

function ensureRegistrySchema(db: Database): void {
  db.exec(REGISTRY_DDL);
}

function syncFtsRow(db: Database, row: PersistentAgentRecord): void {
  db.query("DELETE FROM acp_agents_fts WHERE agent_key = ?").run(row.agent_key);
  db.query(
    `INSERT INTO acp_agents_fts (
      agent_key, project_slug, tool, repo_slug, role, semantic_title, tags_json, rolling_context_summary
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    row.agent_key,
    row.project_slug,
    row.tool,
    row.repo_slug,
    row.role,
    row.semantic_title,
    row.tags_json,
    row.rolling_context_summary,
  );
}

function buildSafeFtsMatchQuery(rawQuery: string): string {
  const tokens = rawQuery
    .trim()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (tokens.length === 0) return "";
  return tokens
    .map((tok) => `"${tok.replaceAll('"', '""')}"`)
    .join(" AND ");
}

function readAgentByKey(db: Database, agentKey: string): PersistentAgentRecord | null {
  const row = db
    .query("SELECT * FROM acp_persistent_agents WHERE agent_key = ?")
    .get(agentKey) as PersistentAgentRecord | null;
  return row ?? null;
}

/**
 * Strictly read-only existence check against OpenCode's `session_v2` table.
 * Never mutates `opencode.db`; handles missing or unreadable DB files gracefully.
 */
export function verifyOpenCodeSessionExists(
  sessionId: string,
  opencodeDbPath?: string,
): OpenCodeSessionCheck {
  const dbPath = opencodeDbPath ? Path.resolve(opencodeDbPath) : resolveDefaultOpenCodeDbPath();
  if (!sessionId.trim()) {
    return { exists: false, dbAvailable: false, directory: "", title: "", timeUpdated: 0 };
  }
  if (!Fs.existsSync(dbPath)) {
    return { exists: false, dbAvailable: false, directory: "", title: "", timeUpdated: 0 };
  }
  let db: Database | null = null;
  try {
    db = new Database(dbPath, { readonly: true });
    db.exec(`PRAGMA busy_timeout = ${SQLITE_BUSY_TIMEOUT_MS};`);
    const row = db
      .query("SELECT directory, title, time_updated FROM session_v2 WHERE id = ? LIMIT 1")
      .get(sessionId) as { directory?: string | null; title?: string | null; time_updated?: number | null } | null;
    if (!row) {
      return { exists: false, dbAvailable: true, directory: "", title: "", timeUpdated: 0 };
    }
    return {
      exists: true,
      dbAvailable: true,
      directory: typeof row.directory === "string" ? row.directory : "",
      title: typeof row.title === "string" ? row.title : "",
      timeUpdated: typeof row.time_updated === "number" ? row.time_updated : 0,
    };
  } catch (err) {
    process.stderr.write(
      `[acp_agent_registry] read-only session_v2 probe failed (${dbPath}): ${err instanceof Error ? err.message : String(err)}\n`,
    );
    return { exists: false, dbAvailable: false, directory: "", title: "", timeUpdated: 0 };
  } finally {
    try {
      db?.close();
    } catch (closeErr) {
      process.stderr.write(
        `[acp_agent_registry] read-only session_v2 db.close warning: ${closeErr instanceof Error ? closeErr.message : String(closeErr)}\n`,
      );
    }
  }
}

export class AcpAgentRegistry {
  readonly dbPath: string;
  private readonly lock: AsyncSqliteLock;

  constructor(dbPath?: string) {
    this.dbPath = dbPath ? Path.resolve(dbPath) : resolveDefaultAgentRegistryDbPath();
    this.lock = new AsyncSqliteLock(this.dbPath, { busyTimeoutMs: SQLITE_BUSY_TIMEOUT_MS });
  }

  async ensureInitialized(): Promise<void> {
    await this.lock.withDatabase(
      (db) => {
        ensureRegistrySchema(db);
      },
      { errorPrefix: "PERSISTENT_AGENT_REGISTRY_CORRUPT" },
    );
  }

  async upsertAgent(input: UpsertPersistentAgentInput): Promise<PersistentAgentRecord> {
    const canonicalRepoRoot = Path.resolve(input.repoRoot || process.cwd());
    const cwd = Path.resolve(input.cwd || canonicalRepoRoot);
    const repoSlug = canonicalizeRepoSlug(canonicalRepoRoot);
    const projectSlug = sanitizeSemanticSegment(input.projectSlug, repoSlug);
    const tool = sanitizeSemanticSegment(input.tool, "acp");
    const role = sanitizeSemanticSegment(input.role, "worker");
    const agentKey =
      (input.agentKey ?? "").trim() ||
      buildSemanticAgentKey({ projectSlug, tool, repoRoot: canonicalRepoRoot, role });
    const semanticTitle =
      (input.semanticTitle ?? "").trim() ||
      buildSemanticAgentTitle({ projectSlug, tool, repoRoot: canonicalRepoRoot, role, tags: input.tags });
    const nowIso = new Date().toISOString();

    return this.lock.withDatabase(
      (db) => {
        ensureRegistrySchema(db);
        const existing = readAgentByKey(db, agentKey);
        const tx = db.transaction(() => {
          const tagsJson =
            input.tags !== undefined
              ? normalizeTagsJson(input.tags)
              : (existing?.tags_json ?? "[]");
          const createdAt = existing?.created_at ?? nowIso;
          const runCount =
            input.runCount !== undefined
              ? input.runCount
              : existing
                ? existing.run_count + (input.incrementRunCount ? 1 : 0)
                : 1;
          const turnCount =
            input.turnCount !== undefined ? input.turnCount : (existing?.turn_count ?? 0);
          const summary =
            input.rollingContextSummary !== undefined
              ? boundSummary(input.rollingContextSummary)
              : (existing?.rolling_context_summary ?? "");
          const record: PersistentAgentRecord = {
            agent_key: agentKey,
            project_slug: projectSlug,
            tool,
            repo_slug: repoSlug,
            canonical_repo_root: canonicalRepoRoot,
            cwd,
            role,
            semantic_title: semanticTitle,
            tags_json: tagsJson,
            session_id: input.sessionId,
            model: input.model,
            last_effort: input.lastEffort ?? existing?.last_effort ?? "",
            status: input.status ?? existing?.status ?? "WARM_IDLE",
            broker_pid: input.brokerPid !== undefined ? input.brokerPid : (existing?.broker_pid ?? null),
            socket_path: input.socketPath !== undefined ? input.socketPath : (existing?.socket_path ?? null),
            turn_count: turnCount,
            run_count: runCount,
            last_merkle_sha: input.lastMerkleSha ?? existing?.last_merkle_sha ?? "",
            rolling_context_summary: summary,
            last_verdict: input.lastVerdict ?? existing?.last_verdict ?? "",
            tdai_fact_ref: input.tdaiFactRef ?? existing?.tdai_fact_ref ?? "",
            created_at: createdAt,
            last_used_at: nowIso,
            parked_at: input.parkedAt !== undefined ? input.parkedAt : (existing?.parked_at ?? null),
          };

          db.query(
            `INSERT INTO acp_persistent_agents (
              agent_key, project_slug, tool, repo_slug, canonical_repo_root,
              cwd, role, semantic_title, tags_json, session_id, model, last_effort,
              status, broker_pid, socket_path, turn_count, run_count, last_merkle_sha,
              rolling_context_summary, last_verdict, tdai_fact_ref,
              created_at, last_used_at, parked_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(agent_key) DO UPDATE SET
              project_slug = excluded.project_slug,
              tool = excluded.tool,
              repo_slug = excluded.repo_slug,
              canonical_repo_root = excluded.canonical_repo_root,
              cwd = excluded.cwd,
              role = excluded.role,
              semantic_title = excluded.semantic_title,
              tags_json = excluded.tags_json,
              session_id = excluded.session_id,
              model = excluded.model,
              last_effort = excluded.last_effort,
              status = excluded.status,
              broker_pid = excluded.broker_pid,
              socket_path = excluded.socket_path,
              turn_count = excluded.turn_count,
              run_count = excluded.run_count,
              last_merkle_sha = excluded.last_merkle_sha,
              rolling_context_summary = excluded.rolling_context_summary,
              last_verdict = excluded.last_verdict,
              tdai_fact_ref = excluded.tdai_fact_ref,
              last_used_at = excluded.last_used_at,
              parked_at = excluded.parked_at`,
          ).run(
            record.agent_key,
            record.project_slug,
            record.tool,
            record.repo_slug,
            record.canonical_repo_root,
            record.cwd,
            record.role,
            record.semantic_title,
            record.tags_json,
            record.session_id,
            record.model,
            record.last_effort,
            record.status,
            record.broker_pid,
            record.socket_path,
            record.turn_count,
            record.run_count,
            record.last_merkle_sha,
            record.rolling_context_summary,
            record.last_verdict,
            record.tdai_fact_ref,
            record.created_at,
            record.last_used_at,
            record.parked_at,
          );
          syncFtsRow(db, record);
          return record;
        });
        return tx();
      },
      { errorPrefix: "PERSISTENT_AGENT_REGISTRY_CORRUPT" },
    );
  }

  async getAgent(agentKeyOrSessionId: string): Promise<PersistentAgentRecord | null> {
    const needle = agentKeyOrSessionId.trim();
    if (!needle) return null;
    return this.lock.withDatabase(
      (db) => {
        ensureRegistrySchema(db);
        const byKey = readAgentByKey(db, needle);
        if (byKey) return byKey;
        const bySession = db
          .query(
            "SELECT * FROM acp_persistent_agents WHERE session_id = ? ORDER BY last_used_at DESC LIMIT 1",
          )
          .get(needle) as PersistentAgentRecord | null;
        return bySession ?? null;
      },
      { errorPrefix: "PERSISTENT_AGENT_REGISTRY_CORRUPT" },
    );
  }

  async listAgents(filters: ListPersistentAgentsFilters = {}): Promise<PersistentAgentRecord[]> {
    return this.lock.withDatabase(
      (db) => {
        ensureRegistrySchema(db);
        const clauses: string[] = [];
        const params: (string | number)[] = [];
        if (filters.projectSlug) {
          clauses.push("project_slug = ?");
          params.push(sanitizeSemanticSegment(filters.projectSlug, filters.projectSlug));
        }
        if (filters.tool) {
          clauses.push("tool = ?");
          params.push(sanitizeSemanticSegment(filters.tool, filters.tool));
        }
        if (filters.repoSlug) {
          clauses.push("repo_slug = ?");
          params.push(sanitizeSemanticSegment(filters.repoSlug, filters.repoSlug));
        }
        if (filters.status) {
          clauses.push("status = ?");
          params.push(filters.status);
        } else if (!filters.includeArchived) {
          clauses.push("status != 'ARCHIVED'");
        }
        const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
        const limit = Math.max(1, Math.min(500, Math.floor(filters.limit ?? 100)));
        params.push(limit);
        return db
          .query(`SELECT * FROM acp_persistent_agents ${whereSql} ORDER BY last_used_at DESC LIMIT ?`)
          .all(...params) as PersistentAgentRecord[];
      },
      { errorPrefix: "PERSISTENT_AGENT_REGISTRY_CORRUPT" },
    );
  }

  async searchAgents(
    query: string,
    filters: ListPersistentAgentsFilters = {},
  ): Promise<PersistentAgentRecord[]> {
    const trimmed = query.trim();
    if (!trimmed) {
      return this.listAgents(filters);
    }
    return this.lock.withDatabase(
      (db) => {
        ensureRegistrySchema(db);
        const clauses: string[] = [];
        const params: (string | number)[] = [];
        if (filters.projectSlug) {
          clauses.push("a.project_slug = ?");
          params.push(sanitizeSemanticSegment(filters.projectSlug, filters.projectSlug));
        }
        if (filters.tool) {
          clauses.push("a.tool = ?");
          params.push(sanitizeSemanticSegment(filters.tool, filters.tool));
        }
        if (filters.repoSlug) {
          clauses.push("a.repo_slug = ?");
          params.push(sanitizeSemanticSegment(filters.repoSlug, filters.repoSlug));
        }
        if (filters.status) {
          clauses.push("a.status = ?");
          params.push(filters.status);
        } else if (!filters.includeArchived) {
          clauses.push("a.status != 'ARCHIVED'");
        }
        const limit = Math.max(1, Math.min(500, Math.floor(filters.limit ?? 100)));
        const ftsExpr = buildSafeFtsMatchQuery(trimmed);

        if (ftsExpr) {
          try {
            const whereFts = clauses.length > 0 ? `AND ${clauses.join(" AND ")}` : "";
            const rows = db
              .query(
                `SELECT a.* FROM acp_agents_fts f
                 INNER JOIN acp_persistent_agents a ON a.agent_key = f.agent_key
                 WHERE acp_agents_fts MATCH ? ${whereFts}
                 ORDER BY bm25(acp_agents_fts), a.last_used_at DESC
                 LIMIT ?`,
              )
              .all(ftsExpr, ...params, limit) as PersistentAgentRecord[];
            return rows;
          } catch (ftsErr) {
            process.stderr.write(
              `[acp_agent_registry] FTS5 match fallback to LIKE (${trimmed.slice(0, 64)}): ${ftsErr instanceof Error ? ftsErr.message : String(ftsErr)}\n`,
            );
          }
        }

        const likePattern = `%${trimmed.replaceAll("%", "\\%").replaceAll("_", "\\_")}%`;
        const likeClauses = [
          "(a.agent_key LIKE ? ESCAPE '\\'",
          "OR a.project_slug LIKE ? ESCAPE '\\'",
          "OR a.tool LIKE ? ESCAPE '\\'",
          "OR a.repo_slug LIKE ? ESCAPE '\\'",
          "OR a.role LIKE ? ESCAPE '\\'",
          "OR a.semantic_title LIKE ? ESCAPE '\\'",
          "OR a.tags_json LIKE ? ESCAPE '\\'",
          "OR a.rolling_context_summary LIKE ? ESCAPE '\\')",
        ].join(" ");
        const allClauses = [likeClauses, ...clauses].join(" AND ");
        return db
          .query(
            `SELECT a.* FROM acp_persistent_agents a
             WHERE ${allClauses}
             ORDER BY a.last_used_at DESC
             LIMIT ?`,
          )
          .all(
            likePattern,
            likePattern,
            likePattern,
            likePattern,
            likePattern,
            likePattern,
            likePattern,
            likePattern,
            ...params,
            limit,
          ) as PersistentAgentRecord[];
      },
      { errorPrefix: "PERSISTENT_AGENT_REGISTRY_CORRUPT" },
    );
  }

  async markAgentWarm(
    agentKey: string,
    opts: {
      readonly status: "WARM_IDLE" | "WARM_BUSY";
      readonly brokerPid?: number | null;
      readonly socketPath?: string | null;
    },
  ): Promise<PersistentAgentRecord | null> {
    return this.lock.withDatabase(
      (db) => {
        ensureRegistrySchema(db);
        const existing = readAgentByKey(db, agentKey);
        if (!existing) return null;
        const nowIso = new Date().toISOString();
        const tx = db.transaction(() => {
          const updated: PersistentAgentRecord = {
            ...existing,
            status: opts.status,
            broker_pid: opts.brokerPid !== undefined ? opts.brokerPid : existing.broker_pid,
            socket_path: opts.socketPath !== undefined ? opts.socketPath : existing.socket_path,
            last_used_at: nowIso,
            parked_at: null,
          };
          db.query(
            `UPDATE acp_persistent_agents
             SET status = ?, broker_pid = ?, socket_path = ?, last_used_at = ?, parked_at = NULL
             WHERE agent_key = ?`,
          ).run(updated.status, updated.broker_pid, updated.socket_path, updated.last_used_at, agentKey);
          syncFtsRow(db, updated);
          return updated;
        });
        return tx();
      },
      { errorPrefix: "PERSISTENT_AGENT_REGISTRY_CORRUPT" },
    );
  }

  async markAgentParked(
    agentKey: string,
    summaryUpdate?: string,
    opts?: { readonly keepWarmSocket?: boolean; readonly brokerPid?: number | null; readonly socketPath?: string | null },
  ): Promise<PersistentAgentRecord | null> {
    return this.lock.withDatabase(
      (db) => {
        ensureRegistrySchema(db);
        const existing = readAgentByKey(db, agentKey);
        if (!existing) return null;
        const nowIso = new Date().toISOString();
        const tx = db.transaction(() => {
          const nextSummary =
            summaryUpdate && summaryUpdate.trim().length > 0
              ? boundSummary(summaryUpdate)
              : existing.rolling_context_summary;
          const nextStatus: PersistentAgentStatus =
            existing.status === "ARCHIVED"
              ? "ARCHIVED"
              : opts?.keepWarmSocket
                ? "WARM_IDLE"
                : "PARKED_RESUMABLE";
          const nextBrokerPid = opts?.keepWarmSocket
            ? (opts.brokerPid !== undefined ? opts.brokerPid : existing.broker_pid)
            : null;
          const nextSocketPath = opts?.keepWarmSocket
            ? (opts.socketPath !== undefined ? opts.socketPath : existing.socket_path)
            : null;
          const updated: PersistentAgentRecord = {
            ...existing,
            status: nextStatus,
            broker_pid: nextBrokerPid,
            socket_path: nextSocketPath,
            rolling_context_summary: nextSummary,
            last_used_at: nowIso,
            parked_at: nowIso,
          };
          db.query(
            `UPDATE acp_persistent_agents
             SET status = ?, broker_pid = ?, socket_path = ?, rolling_context_summary = ?,
                 last_used_at = ?, parked_at = ?
             WHERE agent_key = ?`,
          ).run(
            updated.status,
            updated.broker_pid,
            updated.socket_path,
            updated.rolling_context_summary,
            updated.last_used_at,
            updated.parked_at,
            agentKey,
          );
          syncFtsRow(db, updated);
          return updated;
        });
        return tx();
      },
      { errorPrefix: "PERSISTENT_AGENT_REGISTRY_CORRUPT" },
    );
  }

  async recordAgentTurn(
    agentKey: string,
    update: RecordAgentTurnInput,
  ): Promise<PersistentAgentRecord | null> {
    return this.lock.withDatabase(
      (db) => {
        ensureRegistrySchema(db);
        const existing = readAgentByKey(db, agentKey);
        if (!existing) return null;
        const nowIso = new Date().toISOString();
        const tx = db.transaction(() => {
          const delta = update.turnDelta ?? 1;
          const nextSummary =
            update.contextSummary !== undefined && update.contextSummary.trim().length > 0
              ? boundSummary(update.contextSummary)
              : existing.rolling_context_summary;
          const updated: PersistentAgentRecord = {
            ...existing,
            model: update.model ?? existing.model,
            last_effort: update.effort ?? existing.last_effort,
            status: update.status ?? (existing.status === "ARCHIVED" ? "ARCHIVED" : "WARM_IDLE"),
            turn_count: Math.max(0, existing.turn_count + delta),
            last_merkle_sha: update.merkleSha ?? existing.last_merkle_sha,
            rolling_context_summary: nextSummary,
            last_verdict: update.verdict ?? existing.last_verdict,
            tdai_fact_ref: update.tdaiFactRef ?? existing.tdai_fact_ref,
            last_used_at: nowIso,
          };
          db.query(
            `UPDATE acp_persistent_agents
             SET model = ?, last_effort = ?, status = ?, turn_count = ?,
                 last_merkle_sha = ?, rolling_context_summary = ?,
                 last_verdict = ?, tdai_fact_ref = ?, last_used_at = ?
             WHERE agent_key = ?`,
          ).run(
            updated.model,
            updated.last_effort,
            updated.status,
            updated.turn_count,
            updated.last_merkle_sha,
            updated.rolling_context_summary,
            updated.last_verdict,
            updated.tdai_fact_ref,
            updated.last_used_at,
            agentKey,
          );
          syncFtsRow(db, updated);
          return updated;
        });
        return tx();
      },
      { errorPrefix: "PERSISTENT_AGENT_REGISTRY_CORRUPT" },
    );
  }

  async archiveAgent(agentKey: string): Promise<PersistentAgentRecord | null> {
    return this.lock.withDatabase(
      (db) => {
        ensureRegistrySchema(db);
        const existing = readAgentByKey(db, agentKey);
        if (!existing) return null;
        const nowIso = new Date().toISOString();
        const tx = db.transaction(() => {
          const updated: PersistentAgentRecord = {
            ...existing,
            status: "ARCHIVED",
            broker_pid: null,
            socket_path: null,
            last_used_at: nowIso,
            parked_at: nowIso,
          };
          db.query(
            `UPDATE acp_persistent_agents
             SET status = 'ARCHIVED', broker_pid = NULL, socket_path = NULL,
                 last_used_at = ?, parked_at = ?
             WHERE agent_key = ?`,
          ).run(updated.last_used_at, updated.parked_at, agentKey);
          syncFtsRow(db, updated);
          return updated;
        });
        return tx();
      },
      { errorPrefix: "PERSISTENT_AGENT_REGISTRY_CORRUPT" },
    );
  }

  async deleteAgent(agentKey: string): Promise<boolean> {
    return this.lock.withDatabase(
      (db) => {
        ensureRegistrySchema(db);
        const tx = db.transaction(() => {
          db.query("DELETE FROM acp_agents_fts WHERE agent_key = ?").run(agentKey);
          const res = db.query("DELETE FROM acp_persistent_agents WHERE agent_key = ?").run(agentKey);
          return res.changes > 0;
        });
        return tx();
      },
      { errorPrefix: "PERSISTENT_AGENT_REGISTRY_CORRUPT" },
    );
  }

  async countAgents(filters: ListPersistentAgentsFilters = {}): Promise<number> {
    const rows = await this.listAgents({ ...filters, limit: 500 });
    return rows.length;
  }
}

export async function listPersistentAgents(
  filters?: ListPersistentAgentsFilters,
  dbPath?: string,
): Promise<PersistentAgentRecord[]> {
  return new AcpAgentRegistry(dbPath).listAgents(filters);
}

export async function searchPersistentAgents(
  query: string,
  filters?: ListPersistentAgentsFilters,
  dbPath?: string,
): Promise<PersistentAgentRecord[]> {
  return new AcpAgentRegistry(dbPath).searchAgents(query, filters);
}

export async function getPersistentAgent(
  agentKeyOrSessionId: string,
  dbPath?: string,
): Promise<PersistentAgentRecord | null> {
  return new AcpAgentRegistry(dbPath).getAgent(agentKeyOrSessionId);
}
