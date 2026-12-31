/**
 * aether_acp_harness.ts — Consolidated Event-Driven `opencode acp` JSON-RPC 2.0 Harness.
 *
 * Shared single source of truth for both `fasb-cli` and `fisb-cli`.
 * - ZERO fixed wall-clock `deadlineMs` overriding active streaming turns.
 * - Uses `IdleHeartbeatWatchdog` reset on every incoming NDJSON / `session/update` frame.
 * - Strict line-delimited JSON parsing via `parseStrictJsonObjectLine` (zero brace-scraping).
 * - Clean `SIGTERM -> 3s -> SIGKILL` process-group teardown leaving 0 zombie/orphan PIDs.
 */

import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import type { BrainToolName } from "./contracts";
import {
  IdleHeartbeatWatchdog,
  STREAM_IDLE_TIMEOUT_MS,
  StreamWatchdogError,
  terminateProcessGroupCleanly,
} from "./idle_watchdog";
import { parseStrictJsonObjectLine } from "./stream_protocol";

function resolveSafeAcpCwd(requested?: string): string {
  const candidate = Path.resolve(requested || process.cwd());
  const home = Path.resolve(Os.homedir());
  if (candidate === home || candidate === "/") {
    return Os.tmpdir();
  }
  return candidate;
}

export const MAX_SHARD_TOKENS = 250_000;
export const MAX_PERSISTENT_ACP_AGENTS = 4;
const cachedResolvedAetherModels = new Map<
  string,
  { readonly mtimeMs: number; readonly size: number; readonly model: string }
>();

export function resolveDefaultAetherModel(): string {
  const cfgPath =
    (process.env.OPENCODE_CONFIG_PATH ?? "").trim() ||
    Path.join(Os.homedir(), ".config", "opencode", "opencode.json");
  let stat: Fs.Stats;
  try {
    stat = Fs.statSync(cfgPath);
  } catch (err) {
    cachedResolvedAetherModels.delete(cfgPath);
    throw new Error(
      `OPENCODE_MODEL_CONFIG_UNRESOLVED: failed to stat ${cfgPath} (${err instanceof Error ? err.message : String(err)})`,
    );
  }
  const cached = cachedResolvedAetherModels.get(cfgPath);
  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
    return cached.model;
  }
  let raw: string;
  try {
    raw = Fs.readFileSync(cfgPath, "utf-8");
  } catch (err) {
    cachedResolvedAetherModels.delete(cfgPath);
    throw new Error(
      `OPENCODE_MODEL_CONFIG_UNRESOLVED: failed to read ${cfgPath} (${err instanceof Error ? err.message : String(err)})`,
    );
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    cachedResolvedAetherModels.delete(cfgPath);
    throw new Error(
      `OPENCODE_MODEL_CONFIG_UNRESOLVED: invalid JSON in ${cfgPath} (${err instanceof Error ? err.message : String(err)})`,
    );
  }
  const rec =
    parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  const resolved = typeof rec?.model === "string" ? rec.model.trim() : "";
  if (!resolved) {
    cachedResolvedAetherModels.delete(cfgPath);
    throw new Error(
      `OPENCODE_MODEL_CONFIG_UNRESOLVED: missing non-empty string "model" in ${cfgPath}`,
    );
  }
  cachedResolvedAetherModels.set(cfgPath, {
    mtimeMs: stat.mtimeMs,
    size: stat.size,
    model: resolved,
  });
  return resolved;
}

function prefixForTool(tool?: BrainToolName): "FASB" | "FISB" {
  return tool === "fisb" ? "FISB" : "FASB";
}

function firstNonEmptyEnv(candidates: ReadonlyArray<string | undefined>): string {
  for (const val of candidates) {
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return "";
}

export function resolveAetherModel(override?: string, tool?: BrainToolName): string {
  const explicit = (override ?? "").trim();
  if (explicit) return explicit;
  if (tool === "fisb") {
    const fisbEnv = firstNonEmptyEnv([
      process.env.FISB_AETHER_MODEL,
      process.env.FAC_AETHER_MODEL,
      process.env.AETHER_MODEL,
    ]);
    if (fisbEnv) return fisbEnv;
  } else if (tool === "fasb") {
    const fasbEnv = firstNonEmptyEnv([
      process.env.FASB_AETHER_MODEL,
      process.env.FAC_AETHER_MODEL,
      process.env.AETHER_MODEL,
    ]);
    if (fasbEnv) return fasbEnv;
  } else {
    const anyEnv = firstNonEmptyEnv([
      process.env.FAC_AETHER_MODEL,
      process.env.AETHER_MODEL,
      process.env.FASB_AETHER_MODEL,
      process.env.FISB_AETHER_MODEL,
    ]);
    if (anyEnv) return anyEnv;
  }
  return resolveDefaultAetherModel();
}

export interface AcpShardInput {
  readonly path: string;
  readonly bytes: number;
  readonly community?: string;
}

export interface AcpShardTask {
  readonly shardId: string;
  readonly community: string;
  readonly files: ReadonlyArray<string>;
  readonly estimatedTokens: number;
}

export interface AcpTurnResult {
  readonly ok: boolean;
  readonly shardId: string;
  readonly sessionId: string;
  readonly turnIndex: number;
  readonly responseText: string;
  readonly protocolVersion: number;
  readonly agentInfo: string;
  readonly durationMs: number;
  readonly error?: string;
}

export interface AcpPoolTelemetrySnapshot {
  readonly acpSessionsOpened: number;
  readonly acpStage0DistillTurns: number;
  readonly acpStage2ShardReviewTurns: number;
  readonly acpEscalationTurns: number;
  readonly acpPersistentSessionReuses: number;
  readonly acpSessionIds: ReadonlyArray<string>;
  readonly stage0SessionId: string | null;
  readonly stage2SessionIds: ReadonlyArray<string>;
  readonly agentInfo: string;
  readonly closeErrors: ReadonlyArray<string>;
}

export interface AcpShardResult {
  readonly shardId: string;
  readonly ok: boolean;
  readonly sessionId: string;
  readonly responseText: string;
  readonly protocolVersion: number;
  readonly agentInfo: string;
  readonly durationMs: number;
  readonly error?: string;
}

interface MutableShard {
  community: string;
  files: string[];
  estimatedTokens: number;
}

function estimateTokens(bytes: number): number {
  if (!Number.isFinite(bytes) || bytes <= 0) return 0;
  return Math.ceil(bytes / 4);
}

/**
 * Group files by community, estimate tokens as ceil(bytes / 4), pack into shards
 * <= maxTokensPerShard (default 250,000), and merge smallest shards when count > 4.
 */
export function partitionInto250kShards(
  files: ReadonlyArray<AcpShardInput>,
  maxTokensPerShard: number = MAX_SHARD_TOKENS,
  tool?: BrainToolName,
): AcpShardTask[] {
  if (files.length === 0) return [];
  const limit = Math.max(1, Math.floor(maxTokensPerShard));
  const pfx = prefixForTool(tool);

  const byCommunity = new Map<string, AcpShardInput[]>();
  for (const file of files) {
    const community = (file.community && file.community.trim()) || "root";
    const list = byCommunity.get(community);
    if (list) {
      list.push(file);
    } else {
      byCommunity.set(community, [file]);
    }
  }

  const rawShards: MutableShard[] = [];
  const communities = [...byCommunity.keys()].sort();
  for (const community of communities) {
    const entries = [...(byCommunity.get(community) ?? [])].sort((a, b) =>
      a.path.localeCompare(b.path),
    );
    let current: MutableShard = { community, files: [], estimatedTokens: 0 };
    for (const entry of entries) {
      const tokens = estimateTokens(entry.bytes);
      if (tokens > limit) {
        throw new Error(
          `${pfx}_SHARD_OVERFLOW: single file '${entry.path}' (${tokens} est. tokens) exceeds maxTokensPerShard=${limit}`,
        );
      }
      if (current.files.length > 0 && current.estimatedTokens + tokens > limit) {
        rawShards.push(current);
        current = { community, files: [], estimatedTokens: 0 };
      }
      current.files.push(entry.path);
      current.estimatedTokens += tokens;
    }
    if (current.files.length > 0) {
      rawShards.push(current);
    }
  }

  while (rawShards.length > MAX_PERSISTENT_ACP_AGENTS) {
    rawShards.sort((a, b) => a.estimatedTokens - b.estimatedTokens);
    let merged = false;
    for (let i = 0; i < rawShards.length && !merged; i++) {
      const a = rawShards[i]!;
      for (let j = i + 1; j < rawShards.length; j++) {
        const b = rawShards[j]!;
        if (a.estimatedTokens + b.estimatedTokens <= limit) {
          const combinedCommunity =
            a.community === b.community ? a.community : `${a.community}+${b.community}`;
          a.community = combinedCommunity;
          a.files.push(...b.files);
          a.estimatedTokens += b.estimatedTokens;
          rawShards.splice(j, 1);
          merged = true;
          break;
        }
      }
    }
    if (!merged) break;
  }

  return rawShards.map((shard, index) => ({
    shardId: `shard-${index + 1}`,
    community: shard.community,
    files: shard.files,
    estimatedTokens: shard.estimatedTokens,
  }));
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

const DISABLED_LOCAL_MCP = { type: "local", command: ["true"], enabled: false } as const;
const SLIM_ACP_MCP_CONFIG = JSON.stringify({
  mcp: {
    servers: {
      orca: { type: "remote", url: "http://127.0.0.1:1", enabled: false },
      jevgrep: DISABLED_LOCAL_MCP,
      "agent-computer": DISABLED_LOCAL_MCP,
      pinebox: DISABLED_LOCAL_MCP,
      "agent-browser": DISABLED_LOCAL_MCP,
      opengrok: DISABLED_LOCAL_MCP,
      "jarvis-agent-manager": DISABLED_LOCAL_MCP,
      "agy-container-test": DISABLED_LOCAL_MCP,
      psychoscript: DISABLED_LOCAL_MCP,
      "tdai-memory": DISABLED_LOCAL_MCP,
      "threads-manager": DISABLED_LOCAL_MCP,
      ripwire: DISABLED_LOCAL_MCP,
      graphify: DISABLED_LOCAL_MCP,
      arsumbris: DISABLED_LOCAL_MCP,
      "semantica-context": DISABLED_LOCAL_MCP,
    },
  },
});

export interface AcpRequestOptions {
  readonly idleTimeoutMs?: number;
  readonly maxRepeatedCursor?: number;
  readonly signal?: AbortSignal;
}

class AcpLineClient {
  private readonly proc: Bun.Subprocess<"pipe", "pipe", "pipe">;
  private readonly reader: ReadableStreamDefaultReader<Uint8Array>;
  private readonly stdoutDecoder = new TextDecoder("utf-8", { fatal: false });
  private readonly stderrDecoder = new TextDecoder("utf-8", { fatal: false });
  private buffer = "";
  private stderrText = "";
  private readonly stderrDone: Promise<void>;
  private readonly cmd: ReadonlyArray<string>;

  constructor(cwd?: string, cmd: ReadonlyArray<string> = ["opencode", "acp"]) {
    this.cmd = cmd;
    this.proc = Bun.spawn([...cmd], {
      stdin: "pipe",
      stdout: "pipe",
      stderr: "pipe",
      cwd: cwd || process.cwd(),
      detached: true,
      env: {
        ...process.env,
        OPENCODE_CONFIG_CONTENT: SLIM_ACP_MCP_CONFIG,
      },
    } as Bun.SpawnOptions.OptionsObject<"pipe", "pipe", "pipe">);
    this.reader = this.proc.stdout.getReader();
    this.stderrDone = this.drainStderr();
  }

  private async drainStderr(): Promise<void> {
    const stderrReader = this.proc.stderr.getReader();
    try {
      while (true) {
        const { done, value } = await stderrReader.read();
        if (done) break;
        if (value) {
          this.stderrText += this.stderrDecoder.decode(value, { stream: true });
          if (this.stderrText.length > 4096) {
            this.stderrText = this.stderrText.slice(-4096);
          }
        }
      }
    } catch (err) {
      this.stderrText += `\n[stderr-read-error: ${String(err)}]`;
    } finally {
      try {
        stderrReader.releaseLock();
      } catch (releaseErr) {
        this.stderrText += `\n[stderr-release: ${String(releaseErr)}]`;
      }
    }
  }

  send(payload: Record<string, unknown>): void {
    this.proc.stdin.write(`${JSON.stringify(payload)}\n`);
    this.proc.stdin.flush();
  }

  /**
   * Read the next strict line-delimited JSON-RPC message guarded strictly by
   * IdleHeartbeatWatchdog (resets on every incoming stdout chunk; zero wall-clock kill).
   */
  async readJsonMessage(
    watchdog: IdleHeartbeatWatchdog,
    signal?: AbortSignal,
  ): Promise<Record<string, unknown>> {
    while (true) {
      const nl = this.buffer.indexOf("\n");
      if (nl >= 0) {
        const line = this.buffer.slice(0, nl).trim();
        this.buffer = this.buffer.slice(nl + 1);
        if (!line) continue;
        return parseStrictJsonObjectLine(line);
      }

      if (signal?.aborted) {
        throw new Error("ACP_ABORTED: caller aborted active ACP request");
      }
      if (watchdog.lastError) {
        throw new Error(`ACP_STREAM_IDLE_STALL: ${watchdog.lastError.message}`);
      }

      let rejectStall!: (err: Error) => void;
      const stallPromise = new Promise<never>((_, reject) => {
        rejectStall = reject;
      });
      const onAbort = (): void => {
        rejectStall(new Error("ACP_ABORTED: caller aborted active ACP request"));
      };
      signal?.addEventListener("abort", onAbort, { once: true });

      const chunk = await Promise.race([
        this.reader.read(),
        stallPromise,
      ]).finally(() => {
        signal?.removeEventListener("abort", onAbort);
      });

      if (chunk.done) {
        const errTail = this.stderrText.trim();
        throw new Error(
          `ACP_EOF: ${this.cmd.join(" ")} closed stdout unexpectedly${errTail ? ` (${errTail})` : ""}`,
        );
      }
      watchdog.bump();
      this.buffer += this.stdoutDecoder.decode(chunk.value, { stream: true });
    }
  }

  /**
   * Issue a JSON-RPC 2.0 request governed strictly by an activity-reset IdleHeartbeatWatchdog.
   * Every incoming `session/update` frame resets the idle clock; active streams never hit a wall-clock kill.
   */
  async request(
    id: number,
    method: string,
    params: Record<string, unknown>,
    opts: AcpRequestOptions = {},
    onNotification?: (msg: Record<string, unknown>) => void,
  ): Promise<Record<string, unknown>> {
    const idleMs = opts.idleTimeoutMs ?? STREAM_IDLE_TIMEOUT_MS;
    let stallReject: ((err: Error) => void) | null = null;
    const stallErrPromise = new Promise<never>((_, reject) => {
      stallReject = reject;
    });

    const watchdog = new IdleHeartbeatWatchdog({
      idleMs,
      maxRepeatedCursor: opts.maxRepeatedCursor,
      onIdleStall: (err: StreamWatchdogError) => {
        stallReject?.(new Error(`ACP_STREAM_IDLE_STALL: ${err.message}`));
      },
      onProgressStall: (err: StreamWatchdogError) => {
        stallReject?.(new Error(`ACP_STREAM_IDLE_STALL: ${err.message}`));
      },
    });
    watchdog.start();

    try {
      this.send({ jsonrpc: "2.0", id, method, params });
      let updateCursor = 0;

      while (true) {
        const msg = await Promise.race([
          this.readJsonMessage(watchdog, opts.signal),
          stallErrPromise,
        ]);

        // Reset idle clock on every decoded JSON-RPC frame / session/update event.
        if (msg.method === "session/update") {
          updateCursor += 1;
          watchdog.bump({
            type: "progress",
            stage: method,
            cursor: updateCursor,
          });
        } else {
          watchdog.bump();
        }

        // Handle server-initiated JSON-RPC requests FIRST.
        if (msg.id !== undefined && typeof msg.method === "string") {
          if (msg.method === "session/request_permission") {
            const pRec = asRecord(msg.params);
            const optsArr = Array.isArray(pRec?.options) ? pRec.options : [];
            let rejectOptId = "";
            for (const rawOpt of optsArr) {
              const o = asRecord(rawOpt);
              const kind = typeof o?.kind === "string" ? o.kind : "";
              const optId = typeof o?.optionId === "string" ? o.optionId : "";
              if (optId && kind.includes("reject")) {
                rejectOptId = optId;
                break;
              }
            }
            this.send({
              jsonrpc: "2.0",
              id: msg.id,
              result: {
                outcome: rejectOptId
                  ? { outcome: "selected", optionId: rejectOptId }
                  : { outcome: "cancelled" },
              },
            });
            continue;
          }
          this.send({
            jsonrpc: "2.0",
            id: msg.id,
            error: { code: -32601, message: `Unsupported server request: ${msg.method}` },
          });
          continue;
        }
        if (msg.id === id && typeof msg.method !== "string") {
          const errObj = asRecord(msg.error);
          if (errObj) {
            const message =
              typeof errObj.message === "string" ? errObj.message : JSON.stringify(errObj);
            throw new Error(`ACP_RPC_ERROR(${method}): ${message}`);
          }
          watchdog.complete();
          return asRecord(msg.result) ?? {};
        }
        if (onNotification) {
          onNotification(msg);
        }
      }
    } finally {
      watchdog.dispose();
    }
  }

  async close(): Promise<void> {
    try {
      this.proc.stdin.end();
    } catch (err) {
      this.stderrText += `\n[stdin-end-error: ${String(err)}]`;
    }
    try {
      this.reader.releaseLock();
    } catch (err) {
      this.stderrText += `\n[reader-release-error: ${String(err)}]`;
    }
    await terminateProcessGroupCleanly(this.proc, 3_000, true);
    await Promise.race([
      this.stderrDone,
      new Promise<void>((resolve) => setTimeout(resolve, 500)),
    ]);
  }
}

function formatAgentInfo(initResult: Record<string, unknown>): string {
  const info = asRecord(initResult.agentInfo);
  if (!info) return "unknown";
  const name = typeof info.name === "string" ? info.name : "unknown";
  const version = typeof info.version === "string" ? info.version : "";
  return version ? `${name} ${version}` : name;
}

export interface AcpConfigClient {
  request(
    id: number,
    method: string,
    params: Record<string, unknown>,
    opts?: AcpRequestOptions,
  ): Promise<Record<string, unknown>>;
}

export async function applyModelConfigIfSupported(
  client: AcpConfigClient,
  sessionId: string,
  sessionResult: Record<string, unknown>,
  requestedModel: string,
  opts: AcpRequestOptions = {},
  tool?: BrainToolName,
): Promise<void> {
  const pfx = prefixForTool(tool);
  const configOptions = Array.isArray(sessionResult.configOptions)
    ? sessionResult.configOptions
    : [];
  const modelOpt = configOptions
    .map(asRecord)
    .find((opt) => opt !== null && opt.id === "model");
  if (!modelOpt || !Array.isArray(modelOpt.options)) {
    throw new Error(
      `${pfx}_ACP_MODEL_PIN_FAIL: ACP session/new did not expose selectable model configOptions for ${requestedModel}`,
    );
  }

  const hashIdx = requestedModel.indexOf("#");
  const baseModel = (hashIdx >= 0 ? requestedModel.slice(0, hashIdx) : requestedModel).trim();
  const derivedEffort = hashIdx >= 0 ? requestedModel.slice(hashIdx + 1).trim() : "";
  const optionValues = modelOpt.options
    .map(asRecord)
    .map((o) => (typeof o?.value === "string" ? o.value : ""))
    .filter(Boolean);
  const currentVal = typeof modelOpt.currentValue === "string" ? modelOpt.currentValue.trim() : "";
  const chosen =
    optionValues.find((v) => v === requestedModel || v === baseModel) ??
    (currentVal === requestedModel || currentVal === baseModel ? currentVal : undefined);
  if (typeof chosen !== "string" || !chosen) {
    throw new Error(
      `${pfx}_ACP_MODEL_PIN_FAIL: mandated model ${requestedModel} (base=${baseModel}) is not supported by ACP session (available=${optionValues.length} current=${currentVal || "none"} sample=[${optionValues.slice(0, 8).join(", ")}])`,
    );
  }

  let latestConfigOptions = configOptions;
  if (modelOpt.currentValue !== chosen) {
    const setModelRes = await client.request(
      98,
      "session/set_config_option",
      { sessionId, configId: "model", value: chosen },
      opts,
    );
    if (Array.isArray(setModelRes.configOptions)) {
      latestConfigOptions = setModelRes.configOptions;
    }
  }

  const envEffort = (
    tool === "fisb"
      ? process.env.FISB_ACP_EFFORT
      : tool === "fasb"
        ? process.env.FASB_ACP_EFFORT
        : process.env.AETHER_ACP_EFFORT ?? process.env.FASB_ACP_EFFORT ?? process.env.FISB_ACP_EFFORT
  )?.trim() || "";
  const requestedEffort = envEffort || derivedEffort;
  if (!requestedEffort) {
    return;
  }

  const effortOpt = latestConfigOptions
    .map(asRecord)
    .find(
      (opt) =>
        opt !== null &&
        (opt.id === "effort" ||
          opt.id === "reasoning_effort" ||
          opt.category === "thought_level"),
    );

  if (!effortOpt || !Array.isArray(effortOpt.options)) {
    if (chosen === requestedModel && !envEffort) {
      return;
    }
    throw new Error(
      `${pfx}_ACP_EFFORT_PIN_FAIL: ACP session does not expose an effort configOption for requested effort "${requestedEffort}" (${requestedModel})`,
    );
  }

  const effortValues = new Set(
    effortOpt.options
      .map(asRecord)
      .map((o) => (typeof o?.value === "string" ? o.value : ""))
      .filter(Boolean),
  );
  if (!effortValues.has(requestedEffort)) {
    if (chosen === requestedModel && !envEffort) {
      return;
    }
    throw new Error(
      `${pfx}_ACP_EFFORT_PIN_FAIL: requested effort "${requestedEffort}" is not supported by ACP option "${String(effortOpt.id)}" (supported=${[...effortValues].join(",") || "none"})`,
    );
  }

  if (effortOpt.currentValue !== requestedEffort) {
    const effortConfigId = typeof effortOpt.id === "string" ? effortOpt.id : "effort";
    await client.request(
      99,
      "session/set_config_option",
      { sessionId, configId: effortConfigId, value: requestedEffort },
      opts,
    );
  }
}

/**
 * Long-lived persistent ACP session governed by activity-reset IdleHeartbeatWatchdog.
 */
export class AcpPersistentSession {
  readonly shardId: string;
  readonly sessionId: string;
  readonly protocolVersion: number;
  readonly agentInfo: string;
  private readonly client: AcpLineClient;
  private turnCount = 0;
  private nextRpcId = 3;
  private closed = false;

  private constructor(params: {
    shardId: string;
    sessionId: string;
    protocolVersion: number;
    agentInfo: string;
    client: AcpLineClient;
  }) {
    this.shardId = params.shardId;
    this.sessionId = params.sessionId;
    this.protocolVersion = params.protocolVersion;
    this.agentInfo = params.agentInfo;
    this.client = params.client;
  }

  get currentTurnCount(): number {
    return this.turnCount;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  static async open(opts: {
    shardId: string;
    model?: string;
    tool?: BrainToolName;
    initIdleMs?: number;
    initTimeoutMs?: number;
    cwd?: string;
    acpCmd?: ReadonlyArray<string>;
  }): Promise<AcpPersistentSession> {
    const cwd = resolveSafeAcpCwd(opts.cwd);
    const reqOpts: AcpRequestOptions = {
      idleTimeoutMs: opts.initIdleMs ?? opts.initTimeoutMs ?? STREAM_IDLE_TIMEOUT_MS,
    };
    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const client = new AcpLineClient(cwd, opts.acpCmd);
      try {
        const initResult = await client.request(
          1,
          "initialize",
          { protocolVersion: 1, clientCapabilities: {} },
          reqOpts,
        );
        const protocolVersion =
          typeof initResult.protocolVersion === "number" ? initResult.protocolVersion : 0;
        const agentInfo = formatAgentInfo(initResult);

        const sessionResult = await client.request(
          2,
          "session/new",
          { cwd, mcpServers: [] },
          reqOpts,
        );
        const sessionId =
          typeof sessionResult.sessionId === "string" ? sessionResult.sessionId : "";
        if (!sessionId) {
          throw new Error("ACP_SESSION_MISSING: session/new returned empty sessionId");
        }

        await applyModelConfigIfSupported(
          client,
          sessionId,
          sessionResult,
          resolveAetherModel(opts.model, opts.tool),
          reqOpts,
          opts.tool,
        );

        return new AcpPersistentSession({
          shardId: opts.shardId,
          sessionId,
          protocolVersion,
          agentInfo,
          client,
        });
      } catch (err) {
        await client.close();
        const msg = err instanceof Error ? err.message : String(err);
        if (attempt < maxAttempts && msg.includes("_ACP_MODEL_PIN_FAIL:")) {
          process.stderr.write(
            `[aether_acp_harness] transient cold ACP provider model hydration retry (${attempt}/${maxAttempts}): ${msg}\n`,
          );
          await new Promise<void>((resolve) => setTimeout(resolve, 350));
          continue;
        }
        throw err;
      }
    }
    throw new Error("ACP_OPEN_EXHAUSTED: unreachable retry termination");
  }

  async prompt(
    promptText: string,
    opts?: {
      idleTimeoutMs?: number;
      timeoutMs?: number;
      signal?: AbortSignal;
      onChunk?: (text: string) => void;
    },
  ): Promise<AcpTurnResult> {
    const start = performance.now();
    const turnIndex = this.turnCount + 1;
    if (this.closed) {
      return {
        ok: false,
        shardId: this.shardId,
        sessionId: this.sessionId,
        turnIndex,
        responseText: "",
        protocolVersion: this.protocolVersion,
        agentInfo: this.agentInfo,
        durationMs: Math.round(performance.now() - start),
        error: "ACP_SESSION_CLOSED: cannot prompt a closed AcpPersistentSession",
      };
    }

    while (this.nextRpcId === 98 || this.nextRpcId === 99) {
      this.nextRpcId += 1;
    }
    const rpcId = this.nextRpcId++;
    // Treat any legacy timeoutMs strictly as an idle reset window (never a wall-clock guillotine).
    const idleTimeoutMs = opts?.idleTimeoutMs ?? opts?.timeoutMs ?? STREAM_IDLE_TIMEOUT_MS;
    const chunks: string[] = [];

    try {
      await this.client.request(
        rpcId,
        "session/prompt",
        {
          sessionId: this.sessionId,
          prompt: [{ type: "text", text: promptText }],
        },
        { idleTimeoutMs, signal: opts?.signal },
        (msg) => {
          if (msg.method !== "session/update") return;
          const params = asRecord(msg.params);
          const update = asRecord(params?.update);
          if (update?.sessionUpdate !== "agent_message_chunk") return;
          const content = asRecord(update.content);
          if (content?.type === "text" && typeof content.text === "string") {
            chunks.push(content.text);
            opts?.onChunk?.(content.text);
          }
        },
      );

      this.turnCount = turnIndex;
      return {
        ok: true,
        shardId: this.shardId,
        sessionId: this.sessionId,
        turnIndex,
        responseText: chunks.join(""),
        protocolVersion: this.protocolVersion,
        agentInfo: this.agentInfo,
        durationMs: Math.round(performance.now() - start),
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes("ACP_EOF") ||
        msg.includes("ACP_STREAM_IDLE_STALL") ||
        msg.includes("STREAM_IDLE_STALL_DETECTED") ||
        msg.includes("STREAM_PROGRESS_STALL") ||
        msg.includes("NDJSON_PROTOCOL_CORRUPT")
      ) {
        await this.close();
      }
      return {
        ok: false,
        shardId: this.shardId,
        sessionId: this.sessionId,
        turnIndex,
        responseText: "",
        protocolVersion: this.protocolVersion,
        agentInfo: this.agentInfo,
        durationMs: Math.round(performance.now() - start),
        error: msg,
      };
    }
  }

  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    await this.client.close();
  }
}

/**
 * Shared pool of 1..MAX_PERSISTENT_ACP_AGENTS (4) long-lived event-driven ACP sessions
 * reused across Stage 0 distillation, Stage 2 shard reviews, and Stage 3 escalations.
 */
export class AcpShardSessionPool {
  readonly cwd: string;
  readonly model: string;
  readonly tool?: BrainToolName;
  readonly initIdleMs: number;
  readonly acpCmd?: ReadonlyArray<string>;
  private readonly sessions = new Map<string, AcpPersistentSession>();
  private readonly openingPromises = new Map<string, Promise<AcpPersistentSession>>();
  private readonly reservedKeys = new Set<string>();
  private readonly turnQueues = new Map<string, Promise<unknown>>();
  private acpStage0DistillTurns = 0;
  private acpStage2ShardReviewTurns = 0;
  private acpEscalationTurns = 0;
  private acpPersistentSessionReuses = 0;
  private stage0SessionId: string | null = null;
  private readonly stage2SessionIds: string[] = [];
  private readonly acpSessionIds: string[] = [];
  private agentInfo = "";
  private readonly closeErrors: string[] = [];

  constructor(opts?: {
    cwd?: string;
    model?: string;
    tool?: BrainToolName;
    initIdleMs?: number;
    initTimeoutMs?: number;
    acpCmd?: ReadonlyArray<string>;
  }) {
    this.cwd = resolveSafeAcpCwd(opts?.cwd);
    this.tool = opts?.tool;
    this.model = resolveAetherModel(opts?.model, opts?.tool);
    this.initIdleMs = opts?.initIdleMs ?? opts?.initTimeoutMs ?? STREAM_IDLE_TIMEOUT_MS;
    this.acpCmd = opts?.acpCmd;
  }

  private mapShardKey(requestedShardId: string): string {
    if (
      this.sessions.has(requestedShardId) ||
      this.openingPromises.has(requestedShardId) ||
      this.reservedKeys.has(requestedShardId)
    ) {
      return requestedShardId;
    }
    const activeKeys = [
      ...new Set([...this.sessions.keys(), ...this.openingPromises.keys(), ...this.reservedKeys]),
    ];
    if (activeKeys.length < MAX_PERSISTENT_ACP_AGENTS) {
      this.reservedKeys.add(requestedShardId);
      return requestedShardId;
    }
    const match = requestedShardId.match(/(\d+)$/);
    const idx = match?.[1] ? (Number.parseInt(match[1], 10) - 1) % activeKeys.length : 0;
    return activeKeys[Math.max(0, idx)]!;
  }

  async getOrOpen(requestedShardId: string): Promise<AcpPersistentSession> {
    const key = this.mapShardKey(requestedShardId);
    const existing = this.sessions.get(key);
    if (existing && !existing.isClosed) {
      return existing;
    }
    if (existing && existing.isClosed) {
      this.sessions.delete(key);
      this.reservedKeys.delete(key);
    }

    const inflight = this.openingPromises.get(key);
    if (inflight) {
      return inflight;
    }

    const openPromise = AcpPersistentSession.open({
      shardId: key,
      model: this.model,
      tool: this.tool,
      initIdleMs: this.initIdleMs,
      cwd: this.cwd,
      acpCmd: this.acpCmd,
    })
      .then((session) => {
        this.sessions.set(key, session);
        if (!this.acpSessionIds.includes(session.sessionId)) {
          this.acpSessionIds.push(session.sessionId);
        }
        if (!this.agentInfo && session.agentInfo) {
          this.agentInfo = session.agentInfo;
        }
        return session;
      })
      .catch((err) => {
        this.reservedKeys.delete(key);
        throw err;
      })
      .finally(() => {
        this.openingPromises.delete(key);
      });

    this.openingPromises.set(key, openPromise);
    return openPromise;
  }

  private enqueueOnShard(
    key: string,
    fn: (session: AcpPersistentSession) => Promise<AcpTurnResult>,
  ): Promise<AcpTurnResult> {
    const prev = this.turnQueues.get(key) ?? Promise.resolve();
    const next = prev
      .catch(() => undefined)
      .then(async () => {
        const session = await this.getOrOpen(key);
        return fn(session);
      });
    this.turnQueues.set(key, next);
    return next;
  }

  async promptStage0(
    shardId: string,
    promptText: string,
    idleTimeoutMs = STREAM_IDLE_TIMEOUT_MS,
  ): Promise<AcpTurnResult> {
    const key = this.mapShardKey(shardId);
    const res = await this.enqueueOnShard(key, (session) =>
      session.prompt(promptText, { idleTimeoutMs }),
    );
    if (res.ok) {
      this.acpStage0DistillTurns += 1;
      if (!this.stage0SessionId) {
        this.stage0SessionId = res.sessionId;
      }
      if (res.turnIndex >= 2) {
        this.acpPersistentSessionReuses += 1;
      }
    }
    return res;
  }

  async promptStage2(
    shardId: string,
    promptText: string,
    idleTimeoutMs = STREAM_IDLE_TIMEOUT_MS,
  ): Promise<AcpTurnResult> {
    const key = this.mapShardKey(shardId);
    const res = await this.enqueueOnShard(key, (session) =>
      session.prompt(promptText, { idleTimeoutMs }),
    );
    if (res.ok) {
      this.acpStage2ShardReviewTurns += 1;
      if (!this.stage2SessionIds.includes(res.sessionId)) {
        this.stage2SessionIds.push(res.sessionId);
      }
      if (res.turnIndex >= 2) {
        this.acpPersistentSessionReuses += 1;
      }
    }
    return res;
  }

  async promptEscalation(
    shardId: string,
    promptText: string,
    idleTimeoutMs = STREAM_IDLE_TIMEOUT_MS,
  ): Promise<AcpTurnResult> {
    const key = this.mapShardKey(shardId);
    const res = await this.enqueueOnShard(key, (session) =>
      session.prompt(promptText, { idleTimeoutMs }),
    );
    if (res.ok) {
      this.acpEscalationTurns += 1;
      if (res.turnIndex >= 2) {
        this.acpPersistentSessionReuses += 1;
      }
    }
    return res;
  }

  getTelemetrySnapshot(): AcpPoolTelemetrySnapshot {
    const orderedStage2Ids =
      this.stage0SessionId && this.stage2SessionIds.includes(this.stage0SessionId)
        ? [
            this.stage0SessionId,
            ...this.stage2SessionIds.filter((id) => id !== this.stage0SessionId),
          ]
        : [...this.stage2SessionIds];
    return {
      acpSessionsOpened: this.acpSessionIds.length,
      acpStage0DistillTurns: this.acpStage0DistillTurns,
      acpStage2ShardReviewTurns: this.acpStage2ShardReviewTurns,
      acpEscalationTurns: this.acpEscalationTurns,
      acpPersistentSessionReuses: this.acpPersistentSessionReuses,
      acpSessionIds: [...this.acpSessionIds],
      stage0SessionId: this.stage0SessionId,
      stage2SessionIds: orderedStage2Ids,
      agentInfo: this.agentInfo,
      closeErrors: [...this.closeErrors],
    };
  }

  async closeAll(): Promise<void> {
    const inflight = [...this.openingPromises.values()];
    if (inflight.length > 0) {
      await Promise.allSettled(inflight);
    }
    const sessionsToClose = [...this.sessions.values()];
    this.sessions.clear();
    this.reservedKeys.clear();
    this.turnQueues.clear();
    const results = await Promise.allSettled(sessionsToClose.map((s) => s.close()));
    for (const r of results) {
      if (r.status === "rejected") {
        this.closeErrors.push(r.reason instanceof Error ? r.reason.message : String(r.reason));
      }
    }
  }
}
