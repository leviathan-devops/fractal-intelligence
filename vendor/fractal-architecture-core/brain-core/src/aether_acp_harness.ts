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
  buildSemanticAgentKey,
  buildSemanticAgentTitle,
  canonicalizeRepoSlug,
} from "./acp_agent_registry";
import {
  WarmBrokerClient,
  type PersistentAgentLifecycle,
} from "./acp_warm_broker";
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
export const MAX_PERSISTENT_ACP_AGENTS = 12;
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
  readonly lifecycles: Readonly<Record<string, PersistentAgentLifecycle>>;
  readonly agentKeys: ReadonlyArray<string>;
  readonly parkedOnExit: boolean;
  readonly warmHits: number;
  readonly dbResumes: number;
  readonly rehydratedAfterPrune: number;
}

export interface AcpPoolTurnOptions {
  readonly effort?: string;
  readonly merkleSha?: string;
  readonly contextSummary?: string;
  readonly verdict?: string;
  readonly tdaiFactRef?: string;
  readonly tags?: ReadonlyArray<string>;
  readonly semanticTitle?: string;
  readonly role?: string;
  readonly onChunk?: (text: string) => void;
}

export interface AcpSessionHandle {
  readonly shardId: string;
  readonly sessionId: string;
  readonly protocolVersion: number;
  readonly agentInfo: string;
  readonly currentTurnCount: number;
  readonly currentEffort: string;
  readonly isClosed: boolean;
  readonly lifecycle?: PersistentAgentLifecycle;
  readonly agentKey?: string;
  prompt(
    promptText: string,
    opts?: {
      idleTimeoutMs?: number;
      timeoutMs?: number;
      signal?: AbortSignal;
      onChunk?: (text: string) => void;
      effort?: string;
    },
  ): Promise<AcpTurnResult>;
  setEffort(effort: string, opts?: AcpRequestOptions): Promise<string>;
  close(): Promise<void>;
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
 * <= maxTokensPerShard (default 250,000), and merge smallest shards when count > maxShards.
 */
export function partitionInto250kShards(
  files: ReadonlyArray<AcpShardInput>,
  maxTokensPerShard: number = MAX_SHARD_TOKENS,
  tool?: BrainToolName,
  maxShards: number = MAX_PERSISTENT_ACP_AGENTS,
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

  const shardCap = Math.max(1, Math.floor(maxShards));
  while (rawShards.length > shardCap) {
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

export interface AppliedModelConfig {
  readonly configOptions: ReadonlyArray<unknown>;
  readonly chosenModel: string;
  readonly appliedEffort: string;
}

export async function applyModelConfigIfSupported(
  client: AcpConfigClient,
  sessionId: string,
  sessionResult: Record<string, unknown>,
  requestedModel: string,
  opts: AcpRequestOptions = {},
  tool?: BrainToolName,
  effortOverride?: string,
): Promise<AppliedModelConfig> {
  const pfx = prefixForTool(tool);
  const configOptions = Array.isArray(sessionResult.configOptions)
    ? sessionResult.configOptions
    : [];
  const modelOpt = configOptions
    .map(asRecord)
    .find((opt) => opt !== null && opt.id === "model");
  if (!modelOpt || !Array.isArray(modelOpt.options)) {
    throw new Error(
      `${pfx}_ACP_MODEL_PIN_FAIL: ACP session did not expose selectable model configOptions for ${requestedModel}`,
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
  const explicitEffort = (effortOverride ?? "").trim();
  const requestedEffort = explicitEffort || envEffort || derivedEffort;

  const effortOpt = latestConfigOptions
    .map(asRecord)
    .find(
      (opt) =>
        opt !== null &&
        (opt.id === "effort" ||
          opt.id === "reasoning_effort" ||
          opt.category === "thought_level"),
    );

  if (!requestedEffort) {
    return {
      configOptions: latestConfigOptions,
      chosenModel: chosen,
      appliedEffort: typeof effortOpt?.currentValue === "string" ? effortOpt.currentValue : "",
    };
  }

  if (!effortOpt || !Array.isArray(effortOpt.options)) {
    if (chosen === requestedModel && !envEffort && !explicitEffort) {
      return {
        configOptions: latestConfigOptions,
        chosenModel: chosen,
        appliedEffort: "",
      };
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
    if (chosen === requestedModel && !envEffort && !explicitEffort) {
      return {
        configOptions: latestConfigOptions,
        chosenModel: chosen,
        appliedEffort: typeof effortOpt.currentValue === "string" ? effortOpt.currentValue : "",
      };
    }
    throw new Error(
      `${pfx}_ACP_EFFORT_PIN_FAIL: requested effort "${requestedEffort}" is not supported by ACP option "${String(effortOpt.id)}" (supported=${[...effortValues].join(",") || "none"})`,
    );
  }

  let appliedEffort = typeof effortOpt.currentValue === "string" ? effortOpt.currentValue : "";
  if (effortOpt.currentValue !== requestedEffort) {
    const effortConfigId = typeof effortOpt.id === "string" ? effortOpt.id : "effort";
    const setEffortRes = await client.request(
      99,
      "session/set_config_option",
      { sessionId, configId: effortConfigId, value: requestedEffort },
      opts,
    );
    if (Array.isArray(setEffortRes.configOptions)) {
      latestConfigOptions = setEffortRes.configOptions;
    }
    appliedEffort = requestedEffort;
  }

  return {
    configOptions: latestConfigOptions,
    chosenModel: chosen,
    appliedEffort,
  };
}

function isRpcMethodNotFound(errMsg: string): boolean {
  const lower = errMsg.toLowerCase();
  return lower.includes("-32601") || lower.includes("method not found");
}

/**
 * Long-lived persistent ACP session governed by activity-reset IdleHeartbeatWatchdog.
 */
export class AcpPersistentSession implements AcpSessionHandle {
  readonly shardId: string;
  readonly sessionId: string;
  readonly cwd: string;
  readonly protocolVersion: number;
  readonly agentInfo: string;
  readonly tool?: BrainToolName;
  private readonly client: AcpLineClient;
  private latestConfigOptions: ReadonlyArray<unknown>;
  private appliedModel: string;
  private appliedEffort: string;
  private turnCount = 0;
  private nextRpcId = 3;
  private closed = false;

  private constructor(params: {
    shardId: string;
    sessionId: string;
    cwd: string;
    protocolVersion: number;
    agentInfo: string;
    tool?: BrainToolName;
    client: AcpLineClient;
    configOptions: ReadonlyArray<unknown>;
    appliedModel: string;
    appliedEffort: string;
  }) {
    this.shardId = params.shardId;
    this.sessionId = params.sessionId;
    this.cwd = params.cwd;
    this.protocolVersion = params.protocolVersion;
    this.agentInfo = params.agentInfo;
    this.tool = params.tool;
    this.client = params.client;
    this.latestConfigOptions = params.configOptions;
    this.appliedModel = params.appliedModel;
    this.appliedEffort = params.appliedEffort;
  }

  get currentTurnCount(): number {
    return this.turnCount;
  }

  get currentModel(): string {
    return this.appliedModel;
  }

  get currentEffort(): string {
    return this.appliedEffort;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  static async open(opts: {
    shardId: string;
    model?: string;
    effort?: string;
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

        const applied = await applyModelConfigIfSupported(
          client,
          sessionId,
          sessionResult,
          resolveAetherModel(opts.model, opts.tool),
          reqOpts,
          opts.tool,
          opts.effort,
        );

        return new AcpPersistentSession({
          shardId: opts.shardId,
          sessionId,
          cwd,
          protocolVersion,
          agentInfo,
          tool: opts.tool,
          client,
          configOptions: applied.configOptions,
          appliedModel: applied.chosenModel,
          appliedEffort: applied.appliedEffort,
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

  /**
   * Reattach an existing durable `ses_*` record in `opencode.db` via JSON-RPC `session/resume`
   * (with `session/load` fallback strictly if an older ACP server reports -32601 Method not found).
   */
  static async resume(opts: {
    shardId: string;
    sessionId: string;
    cwd: string;
    model?: string;
    effort?: string;
    tool?: BrainToolName;
    initIdleMs?: number;
    initTimeoutMs?: number;
    acpCmd?: ReadonlyArray<string>;
  }): Promise<AcpPersistentSession> {
    if (!opts.sessionId.trim()) {
      throw new Error("ACP_RESUME_INVALID: sessionId must be non-empty");
    }
    const cwd = Path.resolve(opts.cwd);
    const reqOpts: AcpRequestOptions = {
      idleTimeoutMs: opts.initIdleMs ?? opts.initTimeoutMs ?? STREAM_IDLE_TIMEOUT_MS,
    };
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

      let sessionResult: Record<string, unknown>;
      try {
        sessionResult = await client.request(
          2,
          "session/resume",
          { sessionId: opts.sessionId, cwd, mcpServers: [] },
          reqOpts,
        );
      } catch (resumeErr) {
        const msg = resumeErr instanceof Error ? resumeErr.message : String(resumeErr);
        if (!isRpcMethodNotFound(msg)) {
          throw resumeErr;
        }
        sessionResult = await client.request(
          2,
          "session/load",
          { sessionId: opts.sessionId, cwd, mcpServers: [] },
          reqOpts,
        );
      }

      const applied = await applyModelConfigIfSupported(
        client,
        opts.sessionId,
        sessionResult,
        resolveAetherModel(opts.model, opts.tool),
        reqOpts,
        opts.tool,
        opts.effort,
      );

      return new AcpPersistentSession({
        shardId: opts.shardId,
        sessionId: opts.sessionId,
        cwd,
        protocolVersion,
        agentInfo,
        tool: opts.tool,
        client,
        configOptions: applied.configOptions,
        appliedModel: applied.chosenModel,
        appliedEffort: applied.appliedEffort,
      });
    } catch (err) {
      await client.close();
      throw err;
    }
  }

  /**
   * Switch reasoning effort live via `session/set_config_option` without respawning.
   */
  async setEffort(effort: string, opts: AcpRequestOptions = {}): Promise<string> {
    if (this.closed) {
      throw new Error("ACP_SESSION_CLOSED: cannot change effort on a closed AcpPersistentSession");
    }
    const requestedEffort = effort.trim();
    const pfx = prefixForTool(this.tool);
    if (!requestedEffort) {
      throw new Error(`${pfx}_ACP_EFFORT_PIN_FAIL: requested effort must be non-empty`);
    }
    const effortOpt = this.latestConfigOptions
      .map(asRecord)
      .find(
        (opt) =>
          opt !== null &&
          (opt.id === "effort" ||
            opt.id === "reasoning_effort" ||
            opt.category === "thought_level"),
      );
    if (!effortOpt || !Array.isArray(effortOpt.options)) {
      throw new Error(
        `${pfx}_ACP_EFFORT_PIN_FAIL: ACP session does not expose an effort configOption for "${requestedEffort}"`,
      );
    }
    const supported = new Set(
      effortOpt.options
        .map(asRecord)
        .map((o) => (typeof o?.value === "string" ? o.value : ""))
        .filter(Boolean),
    );
    if (!supported.has(requestedEffort)) {
      throw new Error(
        `${pfx}_ACP_EFFORT_PIN_FAIL: requested effort "${requestedEffort}" is not supported by ACP option "${String(effortOpt.id)}" (supported=${[...supported].join(",") || "none"})`,
      );
    }
    if (this.appliedEffort === requestedEffort && effortOpt.currentValue === requestedEffort) {
      return requestedEffort;
    }
    const configId = typeof effortOpt.id === "string" ? effortOpt.id : "effort";
    const res = await this.client.request(
      99,
      "session/set_config_option",
      { sessionId: this.sessionId, configId, value: requestedEffort },
      opts,
    );
    if (Array.isArray(res.configOptions)) {
      this.latestConfigOptions = res.configOptions;
    }
    this.appliedEffort = requestedEffort;
    return requestedEffort;
  }

  async prompt(
    promptText: string,
    opts?: {
      idleTimeoutMs?: number;
      timeoutMs?: number;
      signal?: AbortSignal;
      onChunk?: (text: string) => void;
      effort?: string;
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

    if (opts?.effort && opts.effort.trim()) {
      try {
        await this.setEffort(opts.effort.trim(), {
          idleTimeoutMs: opts.idleTimeoutMs ?? opts.timeoutMs ?? STREAM_IDLE_TIMEOUT_MS,
          signal: opts.signal,
        });
      } catch (err) {
        return {
          ok: false,
          shardId: this.shardId,
          sessionId: this.sessionId,
          turnIndex,
          responseText: "",
          protocolVersion: this.protocolVersion,
          agentInfo: this.agentInfo,
          durationMs: Math.round(performance.now() - start),
          error: err instanceof Error ? err.message : String(err),
        };
      }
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
 * Broker-backed persistent session handle returned by `AcpShardSessionPool.getOrOpen`
 * when operating in default persistent mode (`ephemeral: false`).
 */
class BrokerBackedAcpSession implements AcpSessionHandle {
  readonly shardId: string;
  readonly agentKey: string;
  readonly sessionId: string;
  readonly protocolVersion: number;
  readonly agentInfo: string;
  readonly lifecycle: PersistentAgentLifecycle;
  private readonly pool: AcpShardSessionPool;
  private readonly broker: WarmBrokerClient;
  private readonly role: string;
  private turnCount: number;
  private effort: string;
  private parked = false;

  constructor(params: {
    shardId: string;
    agentKey: string;
    sessionId: string;
    protocolVersion: number;
    agentInfo: string;
    lifecycle: PersistentAgentLifecycle;
    turnCount: number;
    effort: string;
    pool: AcpShardSessionPool;
    broker: WarmBrokerClient;
    role: string;
  }) {
    this.shardId = params.shardId;
    this.agentKey = params.agentKey;
    this.sessionId = params.sessionId;
    this.protocolVersion = params.protocolVersion;
    this.agentInfo = params.agentInfo;
    this.lifecycle = params.lifecycle;
    this.turnCount = params.turnCount;
    this.effort = params.effort;
    this.pool = params.pool;
    this.broker = params.broker;
    this.role = params.role;
  }

  get currentTurnCount(): number {
    return this.turnCount;
  }

  get currentEffort(): string {
    return this.effort;
  }

  get isClosed(): boolean {
    return this.parked;
  }

  async setEffort(effort: string): Promise<string> {
    const res = await this.broker.setEffort({ agentKey: this.agentKey, effort });
    this.effort = res.effort;
    return res.effort;
  }

  async prompt(
    promptText: string,
    opts?: {
      idleTimeoutMs?: number;
      timeoutMs?: number;
      signal?: AbortSignal;
      onChunk?: (text: string) => void;
      effort?: string;
    },
  ): Promise<AcpTurnResult> {
    const res = await this.broker.acquireAndPrompt(
      {
        agentKey: this.agentKey,
        projectSlug: this.pool.projectSlug,
        tool: this.pool.tool ?? "acp",
        repoRoot: this.pool.repoRoot,
        cwd: this.pool.cwd,
        role: this.role,
        tags: this.pool.tags,
        model: this.pool.model,
        effort: opts?.effort,
        promptText,
        idleTimeoutMs: opts?.idleTimeoutMs ?? opts?.timeoutMs ?? STREAM_IDLE_TIMEOUT_MS,
        auditRunId: this.pool.auditRunId,
      },
      opts?.onChunk,
    );
    if (res.ok) {
      this.turnCount = res.turnIndex;
      this.effort = res.effort;
    }
    this.pool.recordBrokerOutcome(res);
    return {
      ok: res.ok,
      shardId: this.shardId,
      sessionId: res.sessionId,
      turnIndex: res.turnIndex,
      responseText: res.responseText,
      protocolVersion: res.protocolVersion,
      agentInfo: res.agentInfo,
      durationMs: res.durationMs,
      error: res.error,
    };
  }

  async close(): Promise<void> {
    if (this.parked) return;
    this.parked = true;
    await this.broker.parkAgent({ agentKey: this.agentKey });
  }
}

/**
 * Shared pool of 1..MAX_PERSISTENT_ACP_AGENTS (12) persistent ACP sessions reused across
 * Stage 0 distillation, Stage 2 shard reviews, Stage 3 escalations, AND across CLI runs!
 *
 * Persistent by default (`ephemeral: false`): delegates to `WarmBrokerClient` +
 * `acp_agent_registry.sqlite` (`WARM_SOCKET` ~1 ms or `RESUMED_FROM_DB` ~10.8 ms).
 */
export class AcpShardSessionPool {
  readonly cwd: string;
  readonly repoRoot: string;
  readonly projectSlug: string;
  readonly model: string;
  readonly tool?: BrainToolName;
  readonly initIdleMs: number;
  readonly acpCmd?: ReadonlyArray<string>;
  readonly ephemeral: boolean;
  readonly maxConcurrency: number;
  readonly tags: ReadonlyArray<string>;
  readonly auditRunId: string;
  readonly brokerClient: WarmBrokerClient | null;
  private readonly sessions = new Map<string, AcpPersistentSession>();
  private readonly brokerHandles = new Map<string, BrokerBackedAcpSession>();
  private readonly openingPromises = new Map<string, Promise<AcpSessionHandle>>();
  private readonly reservedKeys = new Set<string>();
  private readonly turnQueues = new Map<string, Promise<unknown>>();
  private acpStage0DistillTurns = 0;
  private acpStage2ShardReviewTurns = 0;
  private acpEscalationTurns = 0;
  private acpPersistentSessionReuses = 0;
  private stage0SessionId: string | null = null;
  private readonly stage2SessionIds: string[] = [];
  private readonly acpSessionIds: string[] = [];
  private readonly lifecycles: Record<string, PersistentAgentLifecycle> = {};
  private readonly agentKeySet = new Set<string>();
  private parkedOnExit = false;
  private warmHits = 0;
  private dbResumes = 0;
  private rehydratedAfterPrune = 0;
  private agentInfo = "";
  private readonly closeErrors: string[] = [];

  constructor(opts?: {
    cwd?: string;
    repoRoot?: string;
    projectSlug?: string;
    model?: string;
    tool?: BrainToolName;
    initIdleMs?: number;
    initTimeoutMs?: number;
    acpCmd?: ReadonlyArray<string>;
    ephemeral?: boolean;
    registryDbPath?: string;
    brokerSockPath?: string;
    opencodeDbPath?: string;
    maxConcurrency?: number;
    tags?: ReadonlyArray<string>;
    auditRunId?: string;
    brokerDisable?: boolean;
  }) {
    this.cwd = resolveSafeAcpCwd(opts?.cwd);
    this.repoRoot = Path.resolve(opts?.repoRoot || this.cwd);
    this.projectSlug =
      (opts?.projectSlug ?? "").trim() || canonicalizeRepoSlug(this.repoRoot);
    this.tool = opts?.tool;
    this.model = resolveAetherModel(opts?.model, opts?.tool);
    this.initIdleMs = opts?.initIdleMs ?? opts?.initTimeoutMs ?? STREAM_IDLE_TIMEOUT_MS;
    this.acpCmd = opts?.acpCmd;
    this.ephemeral = opts?.ephemeral === true;
    this.maxConcurrency = Math.max(
      1,
      Math.min(MAX_PERSISTENT_ACP_AGENTS, Math.floor(opts?.maxConcurrency ?? MAX_PERSISTENT_ACP_AGENTS)),
    );
    this.tags = opts?.tags ? [...opts.tags] : [];
    this.auditRunId =
      (opts?.auditRunId ?? "").trim() ||
      `audit-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    this.brokerClient = this.ephemeral
      ? null
      : new WarmBrokerClient({
          sockPath: opts?.brokerSockPath,
          registryDbPath: opts?.registryDbPath,
          opencodeDbPath: opts?.opencodeDbPath,
          maxGlobalSlots: MAX_PERSISTENT_ACP_AGENTS,
          disableBroker: opts?.brokerDisable,
          acpCmd: opts?.acpCmd,
        });
  }

  private mapShardKey(requestedShardId: string): string {
    if (
      this.sessions.has(requestedShardId) ||
      this.brokerHandles.has(requestedShardId) ||
      this.openingPromises.has(requestedShardId) ||
      this.reservedKeys.has(requestedShardId)
    ) {
      return requestedShardId;
    }
    const activeKeys = [
      ...new Set([
        ...this.sessions.keys(),
        ...this.brokerHandles.keys(),
        ...this.openingPromises.keys(),
        ...this.reservedKeys,
      ]),
    ];
    if (activeKeys.length < this.maxConcurrency) {
      this.reservedKeys.add(requestedShardId);
      return requestedShardId;
    }
    const match = requestedShardId.match(/(\d+)$/);
    const idx = match?.[1] ? (Number.parseInt(match[1], 10) - 1) % activeKeys.length : 0;
    return activeKeys[Math.max(0, idx)]!;
  }

  private roleForShard(shardKey: string, overrideRole?: string): string {
    if (overrideRole && overrideRole.trim()) return overrideRole.trim();
    return shardKey;
  }

  private agentKeyForShard(shardKey: string, overrideRole?: string): string {
    return buildSemanticAgentKey({
      projectSlug: this.projectSlug,
      tool: this.tool ?? "acp",
      repoRoot: this.repoRoot,
      role: this.roleForShard(shardKey, overrideRole),
    });
  }

  recordBrokerOutcome(res: {
    readonly ok: boolean;
    readonly agentKey: string;
    readonly sessionId: string;
    readonly lifecycle: PersistentAgentLifecycle;
    readonly agentInfo: string;
  }): void {
    this.agentKeySet.add(res.agentKey);
    if (!this.lifecycles[res.agentKey]) {
      this.lifecycles[res.agentKey] = res.lifecycle;
      if (res.lifecycle === "WARM_SOCKET") {
        this.warmHits += 1;
      } else if (res.lifecycle === "RESUMED_FROM_DB") {
        this.dbResumes += 1;
      } else if (res.lifecycle === "REHYDRATED_AFTER_PRUNE") {
        this.rehydratedAfterPrune += 1;
      }
    } else if (res.lifecycle === "WARM_SOCKET") {
      this.warmHits += 1;
    } else if (res.lifecycle === "REHYDRATED_AFTER_PRUNE") {
      this.lifecycles[res.agentKey] = res.lifecycle;
      this.rehydratedAfterPrune += 1;
    }
    if (res.sessionId && !this.acpSessionIds.includes(res.sessionId)) {
      this.acpSessionIds.push(res.sessionId);
    }
    if (!this.agentInfo && res.agentInfo) {
      this.agentInfo = res.agentInfo;
    }
  }

  async getOrOpen(requestedShardId: string, roleOverride?: string): Promise<AcpSessionHandle> {
    const key = this.mapShardKey(requestedShardId);
    if (!this.ephemeral && this.brokerClient) {
      const existingHandle = this.brokerHandles.get(key);
      if (existingHandle && !existingHandle.isClosed) {
        return existingHandle;
      }
      const inflight = this.openingPromises.get(key);
      if (inflight) return inflight;
      const role = this.roleForShard(key, roleOverride);
      const agentKey = this.agentKeyForShard(key, roleOverride);
      const semanticTitle = buildSemanticAgentTitle({
        projectSlug: this.projectSlug,
        tool: this.tool ?? "acp",
        repoRoot: this.repoRoot,
        role,
        tags: this.tags,
      });
      const openPromise = this.brokerClient
        .acquireAndPrompt({
          agentKey,
          projectSlug: this.projectSlug,
          tool: this.tool ?? "acp",
          repoRoot: this.repoRoot,
          cwd: this.cwd,
          role,
          semanticTitle,
          tags: this.tags,
          model: this.model,
          auditRunId: this.auditRunId,
          idleTimeoutMs: this.initIdleMs,
        })
        .then((res) => {
          if (!res.ok) {
            throw new Error(res.error || `ACP_BROKER_ACQUIRE_FAILED: ${agentKey}`);
          }
          this.recordBrokerOutcome(res);
          const handle = new BrokerBackedAcpSession({
            shardId: key,
            agentKey: res.agentKey,
            sessionId: res.sessionId,
            protocolVersion: res.protocolVersion,
            agentInfo: res.agentInfo,
            lifecycle: res.lifecycle,
            turnCount: res.turnIndex,
            effort: res.effort,
            pool: this,
            broker: this.brokerClient!,
            role,
          });
          this.brokerHandles.set(key, handle);
          return handle;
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
        this.lifecycles[key] = "CREATED_NEW";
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
    fn: (session: AcpSessionHandle) => Promise<AcpTurnResult>,
    turnOpts?: AcpPoolTurnOptions,
    promptText?: string,
    idleTimeoutMs?: number,
  ): Promise<AcpTurnResult> {
    const prev = this.turnQueues.get(key) ?? Promise.resolve();
    const next = prev
      .catch(() => undefined)
      .then(async () => {
        if (!this.ephemeral && this.brokerClient && promptText !== undefined) {
          const role = this.roleForShard(key, turnOpts?.role);
          const agentKey = this.agentKeyForShard(key, turnOpts?.role);
          const mergedTags = turnOpts?.tags
            ? [...new Set([...this.tags, ...turnOpts.tags])]
            : this.tags;
          const semanticTitle =
            turnOpts?.semanticTitle ||
            buildSemanticAgentTitle({
              projectSlug: this.projectSlug,
              tool: this.tool ?? "acp",
              repoRoot: this.repoRoot,
              role,
              tags: mergedTags,
            });
          const res = await this.brokerClient.acquireAndPrompt(
            {
              agentKey,
              projectSlug: this.projectSlug,
              tool: this.tool ?? "acp",
              repoRoot: this.repoRoot,
              cwd: this.cwd,
              role,
              semanticTitle,
              tags: mergedTags,
              model: this.model,
              effort: turnOpts?.effort,
              promptText,
              idleTimeoutMs: idleTimeoutMs ?? STREAM_IDLE_TIMEOUT_MS,
              merkleSha: turnOpts?.merkleSha,
              contextSummary: turnOpts?.contextSummary,
              verdict: turnOpts?.verdict,
              tdaiFactRef: turnOpts?.tdaiFactRef,
              auditRunId: this.auditRunId,
            },
            turnOpts?.onChunk,
          );
          this.recordBrokerOutcome(res);
          return {
            ok: res.ok,
            shardId: key,
            sessionId: res.sessionId,
            turnIndex: res.turnIndex,
            responseText: res.responseText,
            protocolVersion: res.protocolVersion,
            agentInfo: res.agentInfo,
            durationMs: res.durationMs,
            error: res.error,
          };
        }
        const session = await this.getOrOpen(key, turnOpts?.role);
        return fn(session);
      });
    this.turnQueues.set(key, next);
    return next;
  }

  async promptStage0(
    shardId: string,
    promptText: string,
    idleTimeoutMs = STREAM_IDLE_TIMEOUT_MS,
    turnOpts?: AcpPoolTurnOptions,
  ): Promise<AcpTurnResult> {
    const key = this.mapShardKey(shardId);
    const res = await this.enqueueOnShard(
      key,
      (session) =>
        session.prompt(promptText, {
          idleTimeoutMs,
          effort: turnOpts?.effort,
          onChunk: turnOpts?.onChunk,
        }),
      turnOpts,
      promptText,
      idleTimeoutMs,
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
    turnOpts?: AcpPoolTurnOptions,
  ): Promise<AcpTurnResult> {
    const key = this.mapShardKey(shardId);
    const res = await this.enqueueOnShard(
      key,
      (session) =>
        session.prompt(promptText, {
          idleTimeoutMs,
          effort: turnOpts?.effort,
          onChunk: turnOpts?.onChunk,
        }),
      turnOpts,
      promptText,
      idleTimeoutMs,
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
    turnOpts?: AcpPoolTurnOptions,
  ): Promise<AcpTurnResult> {
    const key = this.mapShardKey(shardId);
    const res = await this.enqueueOnShard(
      key,
      (session) =>
        session.prompt(promptText, {
          idleTimeoutMs,
          effort: turnOpts?.effort,
          onChunk: turnOpts?.onChunk,
        }),
      turnOpts,
      promptText,
      idleTimeoutMs,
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
      lifecycles: { ...this.lifecycles },
      agentKeys: [...this.agentKeySet],
      parkedOnExit: this.parkedOnExit,
      warmHits: this.warmHits,
      dbResumes: this.dbResumes,
      rehydratedAfterPrune: this.rehydratedAfterPrune,
    };
  }

  /**
   * Park all acquired persistent sessions in the warm broker + SQLite registry WITHOUT
   * SIGKILLing them so subsequent runs reuse warm sockets (~1 ms) or resume from DB (~11 ms).
   * In `ephemeral: true` mode, delegates to `closeAll()`.
   */
  async parkAll(summaryUpdate?: string): Promise<void> {
    if (this.ephemeral || !this.brokerClient) {
      await this.closeAll();
      return;
    }
    const inflight = [...this.openingPromises.values()];
    if (inflight.length > 0) {
      await Promise.allSettled(inflight);
    }
    const keys = [...this.agentKeySet];
    const results = await Promise.allSettled(
      keys.map((agentKey) =>
        this.brokerClient!.parkAgent({
          agentKey,
          summaryUpdate,
          closeProcess: false,
        }),
      ),
    );
    for (const r of results) {
      if (r.status === "rejected") {
        this.closeErrors.push(r.reason instanceof Error ? r.reason.message : String(r.reason));
      }
    }
    this.brokerHandles.clear();
    this.reservedKeys.clear();
    this.turnQueues.clear();
    this.parkedOnExit = true;
  }

  async releaseAll(summaryUpdate?: string): Promise<void> {
    await this.parkAll(summaryUpdate);
  }

  /**
   * Hard teardown strictly for `ephemeral: true` pools or locally owned `AcpPersistentSession` handles.
   * On persistent pools (`ephemeral: false`), parks broker-backed agents safely instead of killing
   * the shared warm daemon.
   */
  async closeAll(): Promise<void> {
    const inflight = [...this.openingPromises.values()];
    if (inflight.length > 0) {
      await Promise.allSettled(inflight);
    }
    if (!this.ephemeral && this.brokerClient && this.agentKeySet.size > 0) {
      await this.parkAll();
    }
    const sessionsToClose = [...this.sessions.values()];
    this.sessions.clear();
    this.brokerHandles.clear();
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
