import { spawn } from "node:child_process"
import * as NodeFs from "node:fs"
import * as Os from "node:os"
import * as Path from "node:path"
import { Effect, Layer } from "effect"
import { ToolClient, Subagent, Llm, Shell, Fs, Http, Journal, realHttpService } from "../core/caps"
import { JeslCapUnbound } from "../core/errors"
import { Bus } from "../core/bus"
import { CliLive } from "./cli-live"
import { Session, makeSessionLive } from "./session-live"
import { HostTransportTag, type HostTransport } from "./transport"

export { HostTransportTag }
export type { HostTransport }

export class ScriptedTransport implements HostTransport {
  private askAnswers: string[]
  private shouldThrow: boolean
  private invokeImpl?: (tool: string, args: unknown, causationId: string) => unknown
  private dispatchImpl?: (promptFile: string) => unknown
  private callModelImpl?: (req: unknown) => unknown
  constructor(opts: {
    answers?: string[]
    shouldThrow?: boolean
    invokeImpl?: (tool: string, args: unknown, causationId: string) => unknown
    dispatchImpl?: (promptFile: string) => unknown
    callModelImpl?: (req: unknown) => unknown
  } = {}) {
    this.askAnswers = [...(opts.answers ?? [])]
    this.shouldThrow = opts.shouldThrow ?? false
    this.invokeImpl = opts.invokeImpl
    this.dispatchImpl = opts.dispatchImpl
    this.callModelImpl = opts.callModelImpl
  }
  invokeTool(tool: string, args: unknown, causationId: string): Effect.Effect<unknown, unknown> {
    if (this.shouldThrow) return Effect.fail(new Error("transport failure: invokeTool"))
    if (this.invokeImpl) {
      try {
        const v = this.invokeImpl(tool, args, causationId)
        if (v && typeof (v as any).pipe === "function") return v as Effect.Effect<unknown, unknown>
        return Effect.succeed(v)
      } catch (e) { return Effect.fail(e) }
    }
    return Effect.succeed({ ok: true, tool, args, causationId })
  }
  dispatchSubagent(promptFile: string): Effect.Effect<unknown, unknown> {
    if (this.shouldThrow) return Effect.fail(new Error("transport failure: dispatchSubagent"))
    if (this.dispatchImpl) {
      try {
        const v = this.dispatchImpl(promptFile)
        if (v && typeof (v as any).pipe === "function") return v as Effect.Effect<unknown, unknown>
        return Effect.succeed(v)
      } catch (e) { return Effect.fail(e) }
    }
    return Effect.succeed({ ok: true, promptFile })
  }
  callModel(req: { system: string; prompt: string; maxTokens: number; thinking?: { budgetTokens: number } }): Effect.Effect<unknown, unknown> {
    if (this.shouldThrow) return Effect.fail(new Error("transport failure: callModel"))
    if (this.callModelImpl) {
      try {
        const v = this.callModelImpl(req)
        if (v && typeof (v as any).pipe === "function") return v as Effect.Effect<unknown, unknown>
        return Effect.succeed(v)
      } catch (e) { return Effect.fail(e) }
    }
    return Effect.succeed({ text: "scripted-model-output", req })
  }
  ask(question: string, _opts?: { timeoutMs?: number }): Effect.Effect<string, unknown> {
    if (this.shouldThrow) return Effect.fail(new Error("transport failure: ask"))
    const ans = this.askAnswers.shift()
    if (ans === undefined) return Effect.fail(new Error("no scripted answer for: " + question))
    return Effect.succeed(ans)
  }
  pushAnswer(a: string) { this.askAnswers.push(a) }
  get remaining() { return [...this.askAnswers] }
}

export const makeOpenCodeLive = (transport: HostTransport): Layer.Layer<ToolClient | Subagent | Llm | Session | Shell | Fs | Http | Journal | Bus> => {
  const ToolClientLive = Layer.succeed(ToolClient, {
    invoke: (tool: string, args: unknown, causationId: string) => transport.invokeTool(tool, args, causationId)
  })
  const SubagentLive = Layer.succeed(Subagent, {
    dispatch: (promptFile: string) => transport.dispatchSubagent(promptFile)
  })
  const LlmLive2 = Layer.succeed(Llm, {
    callModel: (req: { system: string; prompt: string; maxTokens: number; thinking?: { budgetTokens: number } }) => transport.callModel(req)
  })
  const SessionLiveLayer = makeSessionLive(transport)
  const BusLiveInner = Layer.effect(Bus, Effect.gen(function* () {
    const { makeBus } = yield* Effect.promise(() => import("../core/bus"))
    return yield* makeBus
  }))
  return Layer.mergeAll(CliLive as Layer.Layer<any>, ToolClientLive, SubagentLive, LlmLive2, SessionLiveLayer, BusLiveInner) as Layer.Layer<any>
}

export const OpenCodeLive = (transport: HostTransport) => makeOpenCodeLive(transport)

const SLIM_JESL_ACP_MCP_CONFIG = JSON.stringify({ mcp: {}, permission: { "*": "deny" } })

const ACP_REGISTRY_BUSY_TIMEOUT_MS = 15_000
const ACP_MAX_SUMMARY_CHARS = 8_192

const ACP_REGISTRY_DDL = `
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
`

export type AcpAgentLifecycle =
  | "RESUMED_FROM_DB"
  | "CREATED_NEW"
  | "REHYDRATED_AFTER_PRUNE"
  | "EPHEMERAL"

export interface LiveAcpLlmOptions {
  readonly cwd?: string
  readonly systemOneUrl?: string
  readonly opencodeBin?: string
  readonly agentKey?: string
  readonly projectSlug?: string
  readonly role?: string
  readonly semanticTitle?: string
  readonly tags?: ReadonlyArray<string>
  readonly ephemeral?: boolean
  readonly registryDbPath?: string
}

interface RegistryRow {
  readonly agent_key: string
  readonly cwd: string
  readonly session_id: string
  readonly model: string
  readonly turn_count: number
  readonly run_count: number
  readonly rolling_context_summary: string
  readonly created_at: string
  readonly tags_json: string
}

interface BunSqliteStatementLike {
  get(...params: unknown[]): unknown
  run(...params: unknown[]): unknown
}

interface BunSqliteDbLike {
  exec(sql: string): unknown
  query(sql: string): BunSqliteStatementLike
  transaction<T extends (...args: any[]) => any>(fn: T): T
  close(): void
}

function resolveAgentRegistryDbPath(explicitPath?: string): string {
  const fromArg = (explicitPath ?? "").trim()
  if (fromArg) return Path.resolve(fromArg)
  const fromEnv = (process.env["FRACTAL_AGENT_REGISTRY_DB"] ?? "").trim()
  if (fromEnv) return Path.resolve(fromEnv)
  const agyState = (process.env["AGY_STATE_DIR"] ?? "").trim()
  if (agyState) return Path.join(Path.resolve(agyState), "fractal-intel", "acp_agent_registry.sqlite")
  return Path.join(Os.homedir(), ".local", "state", "fractal-intel", "acp_agent_registry.sqlite")
}

function sanitizeSlug(raw: string, fallback: string): string {
  const trimmed = raw.trim().toLowerCase()
  if (!trimmed) return fallback
  let out = ""
  let prevDash = false
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed.charCodeAt(i)
    const keep = (ch >= 97 && ch <= 122) || (ch >= 48 && ch <= 57) || ch === 95 || ch === 46
    if (keep) {
      out += trimmed[i]!
      prevDash = false
    } else if (!prevDash && out.length > 0) {
      out += "-"
      prevDash = true
    }
  }
  while (out.endsWith("-")) out = out.slice(0, -1)
  return out || fallback
}

async function openRegistryDb(dbPath: string): Promise<BunSqliteDbLike> {
  NodeFs.mkdirSync(Path.dirname(dbPath), { recursive: true })
  const modSpec = "bun:sqlite"
  const mod = (await import(modSpec)) as { Database: new (path: string, opts?: { create?: boolean }) => BunSqliteDbLike }
  const db = new mod.Database(dbPath, { create: true })
  db.exec(`PRAGMA busy_timeout = ${ACP_REGISTRY_BUSY_TIMEOUT_MS};`)
  db.exec("PRAGMA journal_mode = WAL;")
  db.exec(ACP_REGISTRY_DDL)
  return db
}

async function readPersistentAgentRow(dbPath: string, agentKey: string): Promise<RegistryRow | null> {
  const db = await openRegistryDb(dbPath)
  try {
    const row = db
      .query(
        `SELECT agent_key, cwd, session_id, model, turn_count, run_count, rolling_context_summary, created_at, tags_json
         FROM acp_persistent_agents WHERE agent_key = ?`,
      )
      .get(agentKey)
    return (row as RegistryRow | null | undefined) ?? null
  } finally {
    db.close()
  }
}

async function parkPersistentAgentRow(params: {
  readonly dbPath: string
  readonly agentKey: string
  readonly projectSlug: string
  readonly repoSlug: string
  readonly canonicalRepoRoot: string
  readonly cwd: string
  readonly role: string
  readonly semanticTitle: string
  readonly tags: ReadonlyArray<string>
  readonly sessionId: string
  readonly model: string
  readonly rollingContextSummary: string
  readonly verdict: string
  readonly status: "PARKED_RESUMABLE" | "REHYDRATED"
}): Promise<void> {
  const db = await openRegistryDb(params.dbPath)
  try {
    const nowIso = new Date().toISOString()
    const boundedSummary = params.rollingContextSummary.slice(0, ACP_MAX_SUMMARY_CHARS)
    const tx = db.transaction(() => {
      const existing = db
        .query("SELECT created_at, turn_count, run_count, tags_json FROM acp_persistent_agents WHERE agent_key = ?")
        .get(params.agentKey) as { created_at: string; turn_count: number; run_count: number; tags_json: string } | null
      const tagsJson =
        params.tags.length > 0
          ? JSON.stringify(params.tags)
          : (existing?.tags_json ?? JSON.stringify(["jesl", params.role]))
      const createdAt = existing?.created_at ?? nowIso
      const turnCount = (existing?.turn_count ?? 0) + 1
      const runCount = (existing?.run_count ?? 0) + 1

      db.query(
        `INSERT INTO acp_persistent_agents (
          agent_key, project_slug, tool, repo_slug, canonical_repo_root,
          cwd, role, semantic_title, tags_json, session_id, model, last_effort,
          status, broker_pid, socket_path, turn_count, run_count, last_merkle_sha,
          rolling_context_summary, last_verdict, tdai_fact_ref,
          created_at, last_used_at, parked_at
        ) VALUES (?, ?, 'jesl', ?, ?, ?, ?, ?, ?, ?, ?, '', ?, NULL, NULL, ?, ?, '', ?, ?, '', ?, ?, ?)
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
          status = excluded.status,
          broker_pid = NULL,
          socket_path = NULL,
          turn_count = excluded.turn_count,
          run_count = excluded.run_count,
          rolling_context_summary = excluded.rolling_context_summary,
          last_verdict = excluded.last_verdict,
          last_used_at = excluded.last_used_at,
          parked_at = excluded.parked_at`,
      ).run(
        params.agentKey,
        params.projectSlug,
        params.repoSlug,
        params.canonicalRepoRoot,
        params.cwd,
        params.role,
        params.semanticTitle,
        tagsJson,
        params.sessionId,
        params.model,
        params.status,
        turnCount,
        runCount,
        boundedSummary,
        params.verdict,
        createdAt,
        nowIso,
        nowIso,
      )

      db.query("DELETE FROM acp_agents_fts WHERE agent_key = ?").run(params.agentKey)
      db.query(
        `INSERT INTO acp_agents_fts (
          agent_key, project_slug, tool, repo_slug, role, semantic_title, tags_json, rolling_context_summary
        ) VALUES (?, ?, 'jesl', ?, ?, ?, ?, ?)`,
      ).run(
        params.agentKey,
        params.projectSlug,
        params.repoSlug,
        params.role,
        params.semanticTitle,
        tagsJson,
        boundedSummary,
      )
    })
    tx()
  } finally {
    db.close()
  }
}

function extractModelFromSessionResult(result: Record<string, any> | undefined, fallback: string): string {
  if (typeof result?.models?.currentModelId === "string" && result.models.currentModelId.trim()) {
    return result.models.currentModelId.trim()
  }
  const configOpts = result?.configOptions
  if (Array.isArray(configOpts)) {
    for (const item of configOpts) {
      if (
        item &&
        typeof item === "object" &&
        item.id === "model" &&
        typeof item.currentValue === "string" &&
        item.currentValue.trim()
      ) {
        return item.currentValue.trim()
      }
    }
  }
  return fallback
}

function extractJsonBody(rawText: string): string {
  const trimmed = rawText.trim()
  const fence = trimmed.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/i)
  const candidate = (fence?.[1] ?? trimmed).trim()
  try {
    return JSON.stringify(JSON.parse(candidate))
  } catch {
    return candidate
  }
}

export interface LiveOpenCodeAcpResult {
  readonly text: string
  readonly model: string
  readonly sessionId: string
  readonly agentKey: string
  readonly lifecycle: AcpAgentLifecycle
}

export async function runLiveOpenCodeAcpPrompt(opts: LiveAcpLlmOptions & {
  readonly system: string
  readonly prompt: string
  readonly idleMs?: number
}): Promise<LiveOpenCodeAcpResult> {
  const acpBin = (opts.opencodeBin ?? process.env["JESL_ACP_BIN"] ?? "opencode").trim() || "opencode"
  const idleMs = opts.idleMs ?? 60_000
  const cwd = Path.resolve(opts.cwd || process.cwd() || Os.tmpdir())
  const repoSlug = sanitizeSlug(Path.basename(cwd) || "repo", "repo")
  const projectSlug = sanitizeSlug(opts.projectSlug ?? repoSlug, repoSlug)
  const role = sanitizeSlug(opts.role ?? "llm-tier2", "llm-tier2")
  const agentKey = (opts.agentKey ?? "").trim() || `${projectSlug}/jesl/${repoSlug}/${role}`
  const semanticTitle = (opts.semanticTitle ?? "").trim() || `JESL ${role} · ${repoSlug}`
  const tags = opts.tags ?? ["jesl", role, repoSlug]
  const ephemeral = opts.ephemeral === true
  const registryDbPath = resolveAgentRegistryDbPath(opts.registryDbPath)

  let candidateSessionId = ""
  let rehydrateSummary = ""
  if (!ephemeral) {
    const existing = await readPersistentAgentRow(registryDbPath, agentKey)
    if (existing && existing.session_id) {
      const existingCwd = Path.resolve(existing.cwd)
      if (existingCwd === cwd) {
        candidateSessionId = existing.session_id
        rehydrateSummary = existing.rolling_context_summary
      } else {
        throw new Error(
          `PERSISTENT_AGENT_CWD_MISMATCH: agentKey='${agentKey}' is bound to cwd='${existingCwd}', refusing request for cwd='${cwd}'`,
        )
      }
    }
  }

  const proc = spawn(acpBin, ["acp"], {
    cwd,
    detached: true,
    stdio: ["pipe", "pipe", "pipe"],
    env: {
      ...process.env,
      OPENCODE_CONFIG_CONTENT: SLIM_JESL_ACP_MCP_CONFIG
    }
  })

  const signalGroup = (sig: NodeJS.Signals): void => {
    const pid = proc.pid
    if (!pid || pid <= 1) return
    try {
      process.kill(-pid, sig)
    } catch (groupErr) {
      const groupCode = (groupErr as NodeJS.ErrnoException | undefined)?.code
      if (groupCode !== "ESRCH") {
        try {
          process.kill(pid, sig)
        } catch (pidErr) {
          const pidCode = (pidErr as NodeJS.ErrnoException | undefined)?.code
          if (pidCode !== "ESRCH") {
            process.stderr.write(`[jesl:acp] kill(${pid}, ${sig}) failed: ${String(pidErr)}\n`)
          }
        }
      }
    }
  }

  const killGroup = (): void => {
    signalGroup("SIGTERM")
    const g = setTimeout(() => {
      signalGroup("SIGKILL")
    }, 1500)
    if (typeof g.unref === "function") g.unref()
  }

  const outcome = await new Promise<{ readonly text: string; readonly model: string; readonly sessionId: string; readonly lifecycle: AcpAgentLifecycle }>((resolve, reject) => {
    let settled = false
    let buf = ""
    let stderrTail = ""
    let sessionId = ""
    let modelName = "opencode-acp"
    let attemptingResume = Boolean(candidateSessionId)
    let lifecycle: AcpAgentLifecycle = ephemeral ? "EPHEMERAL" : "CREATED_NEW"
    const chunks: string[] = []
    let idleTimer: ReturnType<typeof setTimeout> | null = null

    const finish = (
      err: Error | null,
      value?: { readonly text: string; readonly model: string; readonly sessionId: string; readonly lifecycle: AcpAgentLifecycle },
    ): void => {
      if (settled) return
      settled = true
      if (idleTimer !== null) clearTimeout(idleTimer)
      killGroup()
      if (err) reject(err)
      else resolve(value!)
    }

    const sendPrompt = (injectRehydrate: boolean): void => {
      const rehydrateBlock =
        injectRehydrate && rehydrateSummary.trim()
          ? `Prior context summary (rehydrated after session prune):\n${rehydrateSummary.trim().slice(0, 1200)}`
          : ""
      const combined = [
        "Do NOT invoke any tools or inspect external files; respond directly with the requested output only.",
        rehydrateBlock,
        opts.system.trim(),
        opts.prompt.trim(),
      ].filter(Boolean).join("\n\n")
      sendRpc({
        jsonrpc: "2.0",
        id: 3,
        method: "session/prompt",
        params: { sessionId, prompt: [{ type: "text", text: combined }] },
      })
    }

    const resetIdle = (): void => {
      if (settled) return
      if (idleTimer !== null) clearTimeout(idleTimer)
      idleTimer = setTimeout(() => {
        finish(new Error(`JESL_ACP_IDLE_STALL: no frame for ${idleMs}ms (stderr=${stderrTail.slice(-240)})`))
      }, idleMs)
      if (typeof idleTimer.unref === "function") idleTimer.unref()
    }

    const sendRpc = (payload: Record<string, unknown>): void => {
      if (!proc.stdin || settled) return
      proc.stdin.write(`${JSON.stringify(payload)}\n`)
    }

    resetIdle()
    proc.on("error", (err) => finish(new Error(`JESL_ACP_SPAWN_ERROR: ${err.message}`)))
    proc.on("exit", (code, sig) => {
      if (!settled) {
        finish(new Error(`JESL_ACP_EOF: exited code=${String(code)} sig=${String(sig)} stderr=${stderrTail.slice(-300)}`))
      }
    })
    proc.stderr?.on("data", (d: Buffer) => {
      stderrTail = (stderrTail + d.toString("utf-8")).slice(-2048)
    })
    proc.stdout?.on("data", (d: Buffer) => {
      resetIdle()
      buf += d.toString("utf-8")
      while (true) {
        const nl = buf.indexOf("\n")
        if (nl < 0) break
        const line = buf.slice(0, nl).trim()
        buf = buf.slice(nl + 1)
        if (!line) continue
        let msg: Record<string, any>
        try {
          msg = JSON.parse(line) as Record<string, any>
        } catch (parseErr) {
          finish(new Error(`JESL_ACP_PROTOCOL_CORRUPT: invalid JSON-RPC stdout (${String(parseErr)}): ${line.slice(0, 120)}`))
          return
        }
        if (msg.id === 1 && msg.result) {
          if (attemptingResume) {
            sendRpc({
              jsonrpc: "2.0",
              id: 2,
              method: "session/resume",
              params: { sessionId: candidateSessionId, cwd, mcpServers: [] },
            })
          } else {
            sendRpc({ jsonrpc: "2.0", id: 2, method: "session/new", params: { cwd, mcpServers: [] } })
          }
        } else if (msg.id === 2 && attemptingResume) {
          if (msg.error || !msg.result) {
            process.stderr.write(
              `[jesl:acp] PERSISTENT_AGENT_SESSION_PRUNED_REHYDRATED agentKey=${agentKey} oldSession=${candidateSessionId} err=${JSON.stringify(msg.error ?? "missing_result")}\n`,
            )
            attemptingResume = false
            lifecycle = "REHYDRATED_AFTER_PRUNE"
            sendRpc({ jsonrpc: "2.0", id: 4, method: "session/new", params: { cwd, mcpServers: [] } })
          } else {
            sessionId =
              typeof msg.result.sessionId === "string" && msg.result.sessionId.trim()
                ? msg.result.sessionId.trim()
                : candidateSessionId
            modelName = extractModelFromSessionResult(msg.result, modelName)
            lifecycle = "RESUMED_FROM_DB"
            sendPrompt(false)
          }
        } else if (msg.id === 2 && !attemptingResume && msg.result?.sessionId) {
          sessionId = String(msg.result.sessionId)
          modelName = extractModelFromSessionResult(msg.result, modelName)
          lifecycle = ephemeral ? "EPHEMERAL" : "CREATED_NEW"
          sendPrompt(false)
        } else if (msg.id === 4 && msg.result?.sessionId) {
          sessionId = String(msg.result.sessionId)
          modelName = extractModelFromSessionResult(msg.result, modelName)
          lifecycle = "REHYDRATED_AFTER_PRUNE"
          sendPrompt(true)
        } else if (msg.method === "session/update") {
          const upd = msg.params?.update
          if (upd?.sessionUpdate === "agent_message_chunk" && typeof upd?.content?.text === "string") {
            chunks.push(upd.content.text)
          }
        } else if (msg.id === 3) {
          if (msg.error) {
            finish(new Error(`JESL_ACP_PROMPT_ERROR: ${JSON.stringify(msg.error)}`))
          } else {
            const raw = chunks.join("")
            if (!raw.trim()) {
              finish(new Error("JESL_ACP_EMPTY_RESPONSE: model returned empty output"))
            } else {
              finish(null, { text: extractJsonBody(raw), model: modelName, sessionId, lifecycle })
            }
          }
        } else if (msg.error && (msg.id === 1 || msg.id === 4 || (msg.id === 2 && !attemptingResume))) {
          finish(new Error(`JESL_ACP_INIT_ERROR: ${JSON.stringify(msg.error)}`))
        }
      }
    })

    sendRpc({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: 1, clientCapabilities: {} }
    })
  })

  if (!ephemeral && outcome.sessionId) {
    await parkPersistentAgentRow({
      dbPath: registryDbPath,
      agentKey,
      projectSlug,
      repoSlug,
      canonicalRepoRoot: cwd,
      cwd,
      role,
      semanticTitle,
      tags,
      sessionId: outcome.sessionId,
      model: outcome.model,
      rollingContextSummary: outcome.text.slice(0, 800),
      verdict: "OK",
      status: outcome.lifecycle === "REHYDRATED_AFTER_PRUNE" ? "REHYDRATED" : "PARKED_RESUMABLE",
    })
  }

  return {
    ...outcome,
    agentKey: ephemeral ? "" : agentKey,
  }
}

function scoreOutputWithSystemOne(opts: {
  readonly prompt: string
  readonly modelOutput: string
  readonly systemOneUrl: string
}): Effect.Effect<number, Error> {
  return Effect.gen(function* () {
    const resp = (yield* realHttpService.request({
      method: "POST",
      url: opts.systemOneUrl,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        state: `Prompt:\n${opts.prompt.slice(0, 8000)}\n\nModel JSON Output:\n${opts.modelOutput.slice(0, 8000)}`,
        questions: {
          q_valid: {
            type: "choice",
            question: "Is the Model JSON Output a valid, substantive JSON response answering the Prompt without placeholder [FILL] markers?",
            choices: ["VALID", "INVALID"]
          }
        }
      }),
      timeoutMs: 15_000,
      idleTimeoutMs: 15_000,
      maxRedirects: 0
    }).pipe(Effect.mapError((err) => new Error(`SYSTEMONE_HTTP_ERROR: ${String(err)}`)))) as {
      readonly status: number
      readonly body: string
    }
    if (resp.status < 200 || resp.status >= 300) {
      return yield* Effect.fail(new Error(`SYSTEMONE_HTTP_${resp.status}`))
    }
    let body: Record<string, any>
    try {
      body = JSON.parse(resp.body) as Record<string, any>
    } catch (parseErr) {
      return yield* Effect.fail(new Error(`SYSTEMONE_INVALID_JSON: ${String(parseErr)}`))
    }
    const q = body?.answers?.q_valid
    const pValid = Number(q?.probabilities?.VALID)
    if (!Number.isFinite(pValid) || pValid < 0 || pValid > 1) {
      return yield* Effect.fail(new Error(`SYSTEMONE_INVALID_PROBABILITY: ${String(pValid)}`))
    }
    return pValid
  })
}

/**
 * Real Tier-2 Llm Layer backed by live `opencode acp` synthesis + calibrated `:8090` confidence scoring
 * routed through `realHttpService` (`Http` capability boundary).
 * Fails closed with `[JESL CAP-UNBOUND]` if `opencode acp` or `:8090` is unavailable.
 */
export function makeLiveAcpLlmLayer(opts: LiveAcpLlmOptions = {}): Layer.Layer<Llm> {
  const systemOneUrl = opts.systemOneUrl ?? process.env["AGY_SYSTEMONE_URL"] ?? "http://127.0.0.1:8090/v1/systemone"
  return Layer.succeed(Llm, {
    callModel: (req) =>
      Effect.gen(function* () {
        const gen = yield* Effect.tryPromise({
          try: () =>
            runLiveOpenCodeAcpPrompt({
              ...opts,
              system: req.system ?? "",
              prompt: req.prompt ?? "",
            }),
          catch: (err) => new Error(String(err))
        })
        const confidence = yield* scoreOutputWithSystemOne({
          prompt: `${req.system ?? ""}\n${req.prompt ?? ""}`,
          modelOutput: gen.text,
          systemOneUrl
        })
        return {
          text: gen.text,
          output: gen.text,
          confidence,
          model: gen.model,
          sessionId: gen.sessionId,
          agentKey: gen.agentKey,
          lifecycle: gen.lifecycle,
        }
      }).pipe(
        Effect.mapError((err) =>
          new JeslCapUnbound({
            code: "[JESL CAP-UNBOUND]",
            node: "llm",
            field: "Llm",
            expected: "live opencode acp synthesis + reachable System One :8090",
            actual: String(err),
            remedy: "ensure opencode acp and :8090 are reachable or bind a HostTransport"
          })
        )
      )
  })
}

/**
 * Adversarial fault-injection Llm Layer strictly for negative-control testing of Tier-2 `verify` gates
 * (emits an un-repaired `[FILL]` payload so downstream gate assertions must deterministically fail).
 */
export function makeFaultInjectionFillLlmLayer(): Layer.Layer<Llm> {
  const faultPayload = JSON.stringify({
    answer: "[FILL] fault-injected unresolved placeholder",
    xrefs: ["fault:injected-fill"],
    open: ["unresolved-fill"]
  })
  return Layer.succeed(Llm, {
    callModel: () => Effect.succeed({ text: faultPayload, output: faultPayload, confidence: 0.99, model: "fault-injection:fill" })
  })
}
