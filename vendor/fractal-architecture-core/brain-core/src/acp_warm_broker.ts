/**
 * acp_warm_broker.ts — Two-Tier Persistent Warm ACP Broker & Global 12-Slot Semaphore.
 *
 * Tier 1: Hot warm `opencode acp` sockets held in memory for `WARM_BROKER_IDLE_TTL_MS`
 *         (default 30 min) for ~1 ms instant reuse across CLI invocations.
 * Tier 2: On idle sleep expiry or broker restart (weeks/months later), reads
 *         `acp_agent_registry.sqlite`, verifies `cwd` strictly, and calls
 *         `session/resume` (~10.8 ms) against durable `opencode.db` `session_v2`.
 *         If the session was externally pruned, logs
 *         `PERSISTENT_AGENT_SESSION_PRUNED_REHYDRATED`, rehydrates
 *         `rolling_context_summary` into a fresh `ses_*`, and updates the registry.
 *
 * Enforces a global `<= 12` concurrent ACP slot semaphore with adaptive `12 -> 8`
 * HTTP 429 backoff. ZERO `Bun.sleepSync`, ZERO wall-clock stream timeouts.
 */

import * as Fs from "node:fs";
import * as Net from "node:net";
import * as Os from "node:os";
import * as Path from "node:path";
import { dlopen, FFIType } from "bun:ffi";
import type { BrainToolName } from "./contracts";
import {
  AcpAgentRegistry,
  buildSemanticAgentKey,
  buildSemanticAgentTitle,
  resolveDefaultAgentRegistryDbPath,
  resolveDefaultOpenCodeDbPath,
  verifyOpenCodeSessionExists,
} from "./acp_agent_registry";
import {
  IdleHeartbeatWatchdog,
  STREAM_IDLE_TIMEOUT_MS,
  type StreamWatchdogError,
} from "./idle_watchdog";
import { parseStrictJsonObjectLine } from "./stream_protocol";
import type { AcpPersistentSession } from "./aether_acp_harness";

export const GLOBAL_MAX_ACP_SLOTS = 12;
export const DEFAULT_SOLO_ACP_SLOTS = 8;
export const CONCURRENT_AUDIT_MIN_SLOTS = 4;
export const WARM_BROKER_IDLE_TTL_MS = 30 * 60 * 1000;
export const PERSISTENT_AGENT_SESSION_PRUNED_REHYDRATED =
  "PERSISTENT_AGENT_SESSION_PRUNED_REHYDRATED";
export const PERSISTENT_AGENT_CWD_MISMATCH = "PERSISTENT_AGENT_CWD_MISMATCH";

const DEFAULT_BROKER_DAEMON_SCRIPT = Path.join(import.meta.dir, "acp_warm_broker_daemon.ts");
const ADAPTIVE_RECOVERY_SUCCESS_THRESHOLD = 12;

export type PersistentAgentLifecycle =
  | "WARM_SOCKET"
  | "RESUMED_FROM_DB"
  | "CREATED_NEW"
  | "REHYDRATED_AFTER_PRUNE"
  | "REJECTED_CWD_MISMATCH";

export interface BrokerAcquireAndPromptRequest {
  readonly agentKey?: string;
  readonly projectSlug: string;
  readonly tool: string;
  readonly repoRoot: string;
  readonly cwd?: string;
  readonly role: string;
  readonly semanticTitle?: string;
  readonly tags?: ReadonlyArray<string>;
  readonly model?: string;
  readonly effort?: string;
  readonly promptText?: string;
  readonly idleTimeoutMs?: number;
  readonly merkleSha?: string;
  readonly contextSummary?: string;
  readonly verdict?: string;
  readonly tdaiFactRef?: string;
  readonly auditRunId?: string;
  readonly streamChunks?: boolean;
}

export interface BrokerAcquireAndPromptResult {
  readonly ok: boolean;
  readonly agentKey: string;
  readonly semanticTitle: string;
  readonly sessionId: string;
  readonly cwd: string;
  readonly lifecycle: PersistentAgentLifecycle;
  readonly reattachLatencyMs: number;
  readonly durationMs: number;
  readonly turnIndex: number;
  readonly responseText: string;
  readonly protocolVersion: number;
  readonly agentInfo: string;
  readonly effort: string;
  readonly effectiveMaxSlots: number;
  readonly activeSlots: number;
  readonly recommendedSlotsPerAudit: number;
  readonly error?: string;
  readonly errorCode?: string;
  readonly rehydratedFromPrunedSessionId?: string;
  readonly prunedEventToken?: string;
}

export interface BrokerStatusSnapshot {
  readonly ok: boolean;
  readonly pid: number;
  readonly sockPath: string;
  readonly registryDbPath: string;
  readonly opencodeDbPath: string;
  readonly maxGlobalSlots: number;
  readonly effectiveMaxSlots: number;
  readonly activeSlots: number;
  readonly queuedWaiters: number;
  readonly activeAuditCount: number;
  readonly recommendedSlotsPerAudit: number;
  readonly warmSessionCount: number;
  readonly idleTtlMs: number;
  readonly backoffCount: number;
  readonly uptimeMs: number;
  readonly warmAgents: ReadonlyArray<{
    readonly agentKey: string;
    readonly sessionId: string;
    readonly cwd: string;
    readonly lastEffort: string;
    readonly busy: boolean;
    readonly idleMs: number;
  }>;
}

export interface WarmBrokerDaemonOptions {
  readonly sockPath?: string;
  readonly registryDbPath?: string;
  readonly opencodeDbPath?: string;
  readonly idleTtlMs?: number;
  readonly maxGlobalSlots?: number;
  readonly acpCmd?: ReadonlyArray<string>;
  readonly onShutdown?: () => void;
}

export interface WarmBrokerHandle {
  readonly pid: number;
  readonly sockPath: string;
  readonly registryDbPath: string;
  readonly opencodeDbPath: string;
  readonly getStatus: () => BrokerStatusSnapshot;
  readonly shutdown: () => Promise<void>;
}

export function resolveDefaultBrokerSockPath(): string {
  const explicit = (process.env.FRACTAL_ACP_BROKER_SOCK ?? "").trim();
  if (explicit) return Path.resolve(explicit);
  const agyState = (process.env.AGY_STATE_DIR ?? "").trim();
  if (agyState) {
    return Path.join(Path.resolve(agyState), "fractal-intel", "acp_warm_broker.sock");
  }
  return Path.join(Os.homedir(), ".local", "state", "fractal-intel", "acp_warm_broker.sock");
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === "object" && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function isRateLimitError(msg: string): boolean {
  const lower = msg.toLowerCase();
  return (
    lower.includes("429") ||
    lower.includes("rate limit") ||
    lower.includes("rate_limit") ||
    lower.includes("too many requests")
  );
}

function isPrunedSessionError(msg: string): boolean {
  const lower = msg.toLowerCase();
  return (
    lower.includes("session not found") ||
    lower.includes("unknown session") ||
    lower.includes("no such session")
  );
}

function isCwdMismatchError(msg: string): boolean {
  const lower = msg.toLowerCase();
  return lower.includes("does not belong to cwd") || lower.includes(PERSISTENT_AGENT_CWD_MISMATCH.toLowerCase());
}

function asyncSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildRehydratedPrompt(
  promptText: string,
  rollingSummary: string,
  prunedSessionId: string,
): string {
  const trimmedSummary = rollingSummary.trim();
  if (!trimmedSummary) return promptText;
  return [
    `[REHYDRATED CONTEXT SUMMARY — prior session ${prunedSessionId} was pruned from opencode.db; continuity restored from acp_agent_registry.sqlite]`,
    trimmedSummary,
    "[/REHYDRATED CONTEXT SUMMARY]",
    "",
    promptText,
  ].join("\n");
}

function toolToBrainTool(tool: string): BrainToolName | undefined {
  const t = tool.trim().toLowerCase();
  if (t === "fasb") return "fasb";
  if (t === "fisb") return "fisb";
  return undefined;
}

async function loadHarnessModule(): Promise<typeof import("./aether_acp_harness")> {
  return import("./aether_acp_harness");
}

interface WarmEntry {
  readonly agentKey: string;
  readonly session: AcpPersistentSession;
  readonly cwd: string;
  readonly semanticTitle: string;
  lastEffort: string;
  lastUsedAtMs: number;
  busy: boolean;
  idleTimer: ReturnType<typeof setTimeout> | null;
}

interface SemaphoreWaiter {
  readonly resolve: () => void;
}

/**
 * Shared in-process broker engine backing BOTH the Unix domain socket daemon
 * and direct fallback (when `FRACTAL_ACP_BROKER_DISABLE === "1"`).
 */
export class AcpWarmBrokerEngine {
  readonly sockPath: string;
  readonly registry: AcpAgentRegistry;
  readonly opencodeDbPath: string;
  readonly idleTtlMs: number;
  readonly maxGlobalSlots: number;
  readonly acpCmd?: ReadonlyArray<string>;
  private readonly startedAtMs = Date.now();
  private readonly warmSessions = new Map<string, WarmEntry>();
  private readonly agentQueues = new Map<string, Promise<unknown>>();
  private readonly activeAuditRefs = new Map<string, number>();
  private readonly waiters: SemaphoreWaiter[] = [];
  private activeSlots = 0;
  private effectiveMaxSlots: number;
  private consecutiveCleanTurns = 0;
  private backoffCount = 0;
  private shuttingDown = false;

  constructor(opts: WarmBrokerDaemonOptions = {}) {
    this.sockPath = opts.sockPath ? Path.resolve(opts.sockPath) : resolveDefaultBrokerSockPath();
    this.registry = new AcpAgentRegistry(
      opts.registryDbPath ? Path.resolve(opts.registryDbPath) : resolveDefaultAgentRegistryDbPath(),
    );
    this.opencodeDbPath = opts.opencodeDbPath
      ? Path.resolve(opts.opencodeDbPath)
      : resolveDefaultOpenCodeDbPath();
    this.idleTtlMs = Math.max(1_000, opts.idleTtlMs ?? WARM_BROKER_IDLE_TTL_MS);
    this.maxGlobalSlots = Math.max(
      1,
      Math.min(GLOBAL_MAX_ACP_SLOTS, Math.floor(opts.maxGlobalSlots ?? GLOBAL_MAX_ACP_SLOTS)),
    );
    this.effectiveMaxSlots = this.maxGlobalSlots;
    this.acpCmd = opts.acpCmd;
  }

  getRecommendedSlotsPerAudit(): number {
    const activeAudits = this.activeAuditRefs.size;
    if (activeAudits <= 1) {
      return Math.min(this.effectiveMaxSlots, Math.max(DEFAULT_SOLO_ACP_SLOTS, this.effectiveMaxSlots));
    }
    return Math.max(
      CONCURRENT_AUDIT_MIN_SLOTS,
      Math.floor(this.effectiveMaxSlots / activeAudits),
    );
  }

  private async acquireSlot(auditRunId?: string): Promise<void> {
    if (auditRunId) {
      this.activeAuditRefs.set(auditRunId, (this.activeAuditRefs.get(auditRunId) ?? 0) + 1);
    }
    if (this.activeSlots < this.effectiveMaxSlots) {
      this.activeSlots += 1;
      return;
    }
    await new Promise<void>((resolve) => {
      this.waiters.push({ resolve });
    });
  }

  private releaseSlot(auditRunId?: string): void {
    if (auditRunId) {
      const next = (this.activeAuditRefs.get(auditRunId) ?? 1) - 1;
      if (next <= 0) {
        this.activeAuditRefs.delete(auditRunId);
      } else {
        this.activeAuditRefs.set(auditRunId, next);
      }
    }
    if (this.waiters.length > 0 && this.activeSlots <= this.effectiveMaxSlots) {
      // Transfer slot ownership directly to the woken waiter to prevent overshoot races.
      const waiter = this.waiters.shift()!;
      waiter.resolve();
      return;
    }
    this.activeSlots = Math.max(0, this.activeSlots - 1);
  }

  private noteTurnOutcome(ok: boolean, errorMsg?: string): void {
    if (!ok && errorMsg && isRateLimitError(errorMsg)) {
      const backed = Math.max(
        DEFAULT_SOLO_ACP_SLOTS,
        Math.min(this.effectiveMaxSlots, 8),
      );
      if (backed < this.effectiveMaxSlots) {
        this.effectiveMaxSlots = backed;
        this.backoffCount += 1;
        this.consecutiveCleanTurns = 0;
        process.stderr.write(
          `[acp_warm_broker] adaptive 429 backoff: effectiveMaxSlots -> ${this.effectiveMaxSlots} (count=${this.backoffCount})\n`,
        );
      }
      return;
    }
    if (ok) {
      this.consecutiveCleanTurns += 1;
      if (
        this.effectiveMaxSlots < this.maxGlobalSlots &&
        this.consecutiveCleanTurns >= ADAPTIVE_RECOVERY_SUCCESS_THRESHOLD
      ) {
        this.effectiveMaxSlots = Math.min(this.maxGlobalSlots, this.effectiveMaxSlots + 1);
        this.consecutiveCleanTurns = 0;
        while (this.waiters.length > 0 && this.activeSlots < this.effectiveMaxSlots) {
          this.activeSlots += 1;
          const waiter = this.waiters.shift()!;
          waiter.resolve();
        }
      }
    }
  }

  private resetIdleTimer(entry: WarmEntry): void {
    if (entry.idleTimer) {
      clearTimeout(entry.idleTimer);
      entry.idleTimer = null;
    }
    entry.lastUsedAtMs = Date.now();
    entry.idleTimer = setTimeout(() => {
      void this.sleepIdleEntry(entry.agentKey);
    }, this.idleTtlMs);
    entry.idleTimer.unref?.();
  }

  private async sleepIdleEntry(agentKey: string): Promise<void> {
    const entry = this.warmSessions.get(agentKey);
    if (!entry || entry.busy) return;
    if (Date.now() - entry.lastUsedAtMs < this.idleTtlMs - 250) {
      this.resetIdleTimer(entry);
      return;
    }
    await this.evictEntry(agentKey, undefined, true);
  }

  private async evictEntry(
    agentKey: string,
    summaryUpdate?: string,
    markParked = true,
  ): Promise<void> {
    const entry = this.warmSessions.get(agentKey);
    if (entry) {
      if (entry.idleTimer) {
        clearTimeout(entry.idleTimer);
        entry.idleTimer = null;
      }
      this.warmSessions.delete(agentKey);
      await entry.session.close();
    }
    if (markParked) {
      await this.registry.markAgentParked(agentKey, summaryUpdate, { keepWarmSocket: false });
    }
  }

  private enqueueOnAgent<T>(agentKey: string, fn: () => Promise<T>): Promise<T> {
    const prev = this.agentQueues.get(agentKey) ?? Promise.resolve();
    const next = prev.catch(() => undefined).then(fn);
    this.agentQueues.set(agentKey, next);
    const cleanup = (): void => {
      if (this.agentQueues.get(agentKey) === next) {
        this.agentQueues.delete(agentKey);
      }
    };
    next.then(cleanup, cleanup);
    return next;
  }

  async acquireAndPrompt(
    req: BrokerAcquireAndPromptRequest,
    onChunk?: (text: string) => void,
  ): Promise<BrokerAcquireAndPromptResult> {
    if (this.shuttingDown) {
      throw new Error("ACP_BROKER_SHUTTING_DOWN: broker is shutting down");
    }
    const repoRoot = Path.resolve(req.repoRoot || req.cwd || process.cwd());
    const cwd = Path.resolve(req.cwd || repoRoot);
    const agentKey =
      (req.agentKey ?? "").trim() ||
      buildSemanticAgentKey({
        projectSlug: req.projectSlug,
        tool: req.tool,
        repoRoot,
        role: req.role,
      });
    const semanticTitle =
      (req.semanticTitle ?? "").trim() ||
      buildSemanticAgentTitle({
        projectSlug: req.projectSlug,
        tool: req.tool,
        repoRoot,
        role: req.role,
        tags: req.tags,
      });

    return this.enqueueOnAgent(agentKey, async () => {
      await this.acquireSlot(req.auditRunId);
      const startTotal = performance.now();
      let warmEntry: WarmEntry | null = null;
      try {
        const harness = await loadHarnessModule();
        const model = harness.resolveAetherModel(req.model, toolToBrainTool(req.tool));
        const existing = await this.registry.getAgent(agentKey);

        // HARD CWD SAFETY GUARD: never resume or reuse a ses_* with a mismatched cwd.
        if (existing && Path.resolve(existing.cwd) !== cwd) {
          return {
            ok: false,
            agentKey,
            semanticTitle: existing.semantic_title || semanticTitle,
            sessionId: existing.session_id,
            cwd,
            lifecycle: "REJECTED_CWD_MISMATCH",
            reattachLatencyMs: 0,
            durationMs: Math.round(performance.now() - startTotal),
            turnIndex: existing.turn_count,
            responseText: "",
            protocolVersion: 0,
            agentInfo: "",
            effort: existing.last_effort,
            effectiveMaxSlots: this.effectiveMaxSlots,
            activeSlots: this.activeSlots,
            recommendedSlotsPerAudit: this.getRecommendedSlotsPerAudit(),
            error: `${PERSISTENT_AGENT_CWD_MISMATCH}: agentKey='${agentKey}' is bound to cwd='${existing.cwd}', refusing request for cwd='${cwd}'`,
            errorCode: PERSISTENT_AGENT_CWD_MISMATCH,
          };
        }

        const reattachStart = performance.now();
        let lifecycle: PersistentAgentLifecycle;
        let session: AcpPersistentSession;
        let rehydratedFromPrunedSessionId: string | undefined;
        let prunedEventToken: string | undefined;
        let effectivePrompt = req.promptText;
        let effectiveEffort = req.effort?.trim() || "";

        // Check if registry was externally repointed (e.g. session pruned/replaced out-of-band).
        const cached = this.warmSessions.get(agentKey);
        if (cached && existing && cached.session.sessionId !== existing.session_id) {
          await this.evictEntry(agentKey, undefined, false);
        }

        const live = this.warmSessions.get(agentKey);
        if (live && !live.session.isClosed && live.cwd === cwd) {
          // Tier 1: Warm hot socket hit in RAM.
          session = live.session;
          warmEntry = live;
          lifecycle = "WARM_SOCKET";
          if (effectiveEffort && effectiveEffort !== live.lastEffort) {
            await session.setEffort(effectiveEffort);
            live.lastEffort = effectiveEffort;
          } else {
            effectiveEffort = live.lastEffort || session.currentEffort;
          }
          await this.registry.markAgentWarm(agentKey, {
            status: req.promptText !== undefined ? "WARM_BUSY" : "WARM_IDLE",
            brokerPid: process.pid,
            socketPath: this.sockPath,
          });
        } else if (existing && existing.session_id && existing.status !== "ARCHIVED") {
          // Tier 2: Multi-month DB resume via `session/resume`.
          const check = verifyOpenCodeSessionExists(existing.session_id, this.opencodeDbPath);
          let needsRehydrate = check.dbAvailable && !check.exists;
          let resumeFailedErr: string | null = null;
          let resumed: AcpPersistentSession | null = null;

          if (!needsRehydrate) {
            try {
              resumed = await harness.AcpPersistentSession.resume({
                shardId: req.role,
                sessionId: existing.session_id,
                cwd,
                model,
                effort: effectiveEffort || undefined,
                tool: toolToBrainTool(req.tool),
                acpCmd: this.acpCmd,
              });
            } catch (err) {
              const msg = err instanceof Error ? err.message : String(err);
              if (isCwdMismatchError(msg)) {
                return {
                  ok: false,
                  agentKey,
                  semanticTitle: existing.semantic_title || semanticTitle,
                  sessionId: existing.session_id,
                  cwd,
                  lifecycle: "REJECTED_CWD_MISMATCH",
                  reattachLatencyMs: 0,
                  durationMs: Math.round(performance.now() - startTotal),
                  turnIndex: existing.turn_count,
                  responseText: "",
                  protocolVersion: 0,
                  agentInfo: "",
                  effort: existing.last_effort,
                  effectiveMaxSlots: this.effectiveMaxSlots,
                  activeSlots: this.activeSlots,
                  recommendedSlotsPerAudit: this.getRecommendedSlotsPerAudit(),
                  error: `${PERSISTENT_AGENT_CWD_MISMATCH}: ${msg}`,
                  errorCode: PERSISTENT_AGENT_CWD_MISMATCH,
                };
              }
              if (isPrunedSessionError(msg)) {
                needsRehydrate = true;
                resumeFailedErr = msg;
              } else {
                throw err;
              }
            }
          }

          if (needsRehydrate || !resumed) {
            rehydratedFromPrunedSessionId = existing.session_id;
            prunedEventToken = PERSISTENT_AGENT_SESSION_PRUNED_REHYDRATED;
            process.stderr.write(
              `[acp_warm_broker] ${PERSISTENT_AGENT_SESSION_PRUNED_REHYDRATED} agentKey=${agentKey} prunedSessionId=${existing.session_id}${resumeFailedErr ? ` reason="${resumeFailedErr}"` : ""}\n`,
            );
            session = await harness.AcpPersistentSession.open({
              shardId: req.role,
              cwd,
              model,
              effort: effectiveEffort || undefined,
              tool: toolToBrainTool(req.tool),
              acpCmd: this.acpCmd,
            });
            lifecycle = "REHYDRATED_AFTER_PRUNE";
            if (effectivePrompt !== undefined) {
              effectivePrompt = buildRehydratedPrompt(
                effectivePrompt,
                existing.rolling_context_summary,
                existing.session_id,
              );
            }
            effectiveEffort = effectiveEffort || session.currentEffort;
            await this.registry.upsertAgent({
              agentKey,
              projectSlug: req.projectSlug,
              tool: req.tool,
              repoRoot,
              cwd,
              role: req.role,
              semanticTitle: existing.semantic_title || semanticTitle,
              tags: req.tags,
              sessionId: session.sessionId,
              model,
              lastEffort: effectiveEffort,
              status: req.promptText !== undefined ? "WARM_BUSY" : "REHYDRATED",
              brokerPid: process.pid,
              socketPath: this.sockPath,
              incrementRunCount: true,
              lastMerkleSha: req.merkleSha,
              rollingContextSummary: req.contextSummary ?? existing.rolling_context_summary,
              lastVerdict: req.verdict ?? existing.last_verdict,
              tdaiFactRef: req.tdaiFactRef ?? existing.tdai_fact_ref,
            });
          } else {
            session = resumed;
            lifecycle = "RESUMED_FROM_DB";
            effectiveEffort = effectiveEffort || session.currentEffort;
            await this.registry.upsertAgent({
              agentKey,
              projectSlug: req.projectSlug,
              tool: req.tool,
              repoRoot,
              cwd,
              role: req.role,
              semanticTitle: existing.semantic_title || semanticTitle,
              tags: req.tags,
              sessionId: session.sessionId,
              model,
              lastEffort: effectiveEffort,
              status: req.promptText !== undefined ? "WARM_BUSY" : "WARM_IDLE",
              brokerPid: process.pid,
              socketPath: this.sockPath,
              incrementRunCount: true,
              lastMerkleSha: req.merkleSha,
              rollingContextSummary: req.contextSummary,
              lastVerdict: req.verdict,
              tdaiFactRef: req.tdaiFactRef,
            });
          }

          warmEntry = {
            agentKey,
            session,
            cwd,
            semanticTitle: existing.semantic_title || semanticTitle,
            lastEffort: effectiveEffort,
            lastUsedAtMs: Date.now(),
            busy: false,
            idleTimer: null,
          };
          this.warmSessions.set(agentKey, warmEntry);
        } else {
          // Tier 3: Fresh persistent session persisted immediately into SQLite registry.
          session = await harness.AcpPersistentSession.open({
            shardId: req.role,
            cwd,
            model,
            effort: effectiveEffort || undefined,
            tool: toolToBrainTool(req.tool),
            acpCmd: this.acpCmd,
          });
          lifecycle = "CREATED_NEW";
          effectiveEffort = effectiveEffort || session.currentEffort;
          await this.registry.upsertAgent({
            agentKey,
            projectSlug: req.projectSlug,
            tool: req.tool,
            repoRoot,
            cwd,
            role: req.role,
            semanticTitle,
            tags: req.tags,
            sessionId: session.sessionId,
            model,
            lastEffort: effectiveEffort,
            status: req.promptText !== undefined ? "WARM_BUSY" : "WARM_IDLE",
            brokerPid: process.pid,
            socketPath: this.sockPath,
            turnCount: 0,
            runCount: 1,
            lastMerkleSha: req.merkleSha ?? "",
            rollingContextSummary: req.contextSummary ?? "",
            lastVerdict: req.verdict ?? "",
            tdaiFactRef: req.tdaiFactRef ?? "",
          });
          warmEntry = {
            agentKey,
            session,
            cwd,
            semanticTitle,
            lastEffort: effectiveEffort,
            lastUsedAtMs: Date.now(),
            busy: false,
            idleTimer: null,
          };
          this.warmSessions.set(agentKey, warmEntry);
        }

        const reattachLatencyMs = Math.round((performance.now() - reattachStart) * 100) / 100;
        if (warmEntry.idleTimer) {
          clearTimeout(warmEntry.idleTimer);
          warmEntry.idleTimer = null;
        }
        warmEntry.busy = true;

        // Warm/resume-only acquire without prompt turn.
        if (effectivePrompt === undefined) {
          warmEntry.busy = false;
          this.resetIdleTimer(warmEntry);
          const regNow = await this.registry.getAgent(agentKey);
          return {
            ok: true,
            agentKey,
            semanticTitle: warmEntry.semanticTitle,
            sessionId: session.sessionId,
            cwd,
            lifecycle,
            reattachLatencyMs,
            durationMs: Math.round((performance.now() - startTotal) * 100) / 100,
            turnIndex: regNow?.turn_count ?? session.currentTurnCount,
            responseText: "",
            protocolVersion: session.protocolVersion,
            agentInfo: session.agentInfo,
            effort: effectiveEffort,
            effectiveMaxSlots: this.effectiveMaxSlots,
            activeSlots: this.activeSlots,
            recommendedSlotsPerAudit: this.getRecommendedSlotsPerAudit(),
            rehydratedFromPrunedSessionId,
            prunedEventToken,
          };
        }

        // Execute live turn governed solely by IdleHeartbeatWatchdog.
        const turnRes = await session.prompt(effectivePrompt, {
          idleTimeoutMs: req.idleTimeoutMs ?? STREAM_IDLE_TIMEOUT_MS,
          onChunk,
        });
        this.noteTurnOutcome(turnRes.ok, turnRes.error);

        if (turnRes.ok) {
          const updatedRec = await this.registry.recordAgentTurn(agentKey, {
            verdict: req.verdict,
            merkleSha: req.merkleSha,
            contextSummary: req.contextSummary,
            effort: effectiveEffort,
            turnDelta: 1,
            status: "WARM_IDLE",
            tdaiFactRef: req.tdaiFactRef,
            model,
          });
          warmEntry.busy = false;
          this.resetIdleTimer(warmEntry);
          return {
            ok: true,
            agentKey,
            semanticTitle: warmEntry.semanticTitle,
            sessionId: session.sessionId,
            cwd,
            lifecycle,
            reattachLatencyMs,
            durationMs: turnRes.durationMs,
            turnIndex: updatedRec?.turn_count ?? turnRes.turnIndex,
            responseText: turnRes.responseText,
            protocolVersion: turnRes.protocolVersion,
            agentInfo: turnRes.agentInfo,
            effort: effectiveEffort,
            effectiveMaxSlots: this.effectiveMaxSlots,
            activeSlots: this.activeSlots,
            recommendedSlotsPerAudit: this.getRecommendedSlotsPerAudit(),
            rehydratedFromPrunedSessionId,
            prunedEventToken,
          };
        }

        if (session.isClosed) {
          await this.evictEntry(agentKey, req.contextSummary, true);
          warmEntry = null;
        } else {
          warmEntry.busy = false;
          this.resetIdleTimer(warmEntry);
          await this.registry.markAgentWarm(agentKey, {
            status: "WARM_IDLE",
            brokerPid: process.pid,
            socketPath: this.sockPath,
          });
        }
        return {
          ok: false,
          agentKey,
          semanticTitle,
          sessionId: session.sessionId,
          cwd,
          lifecycle,
          reattachLatencyMs,
          durationMs: turnRes.durationMs,
          turnIndex: turnRes.turnIndex,
          responseText: "",
          protocolVersion: turnRes.protocolVersion,
          agentInfo: turnRes.agentInfo,
          effort: effectiveEffort,
          effectiveMaxSlots: this.effectiveMaxSlots,
          activeSlots: this.activeSlots,
          recommendedSlotsPerAudit: this.getRecommendedSlotsPerAudit(),
          error: turnRes.error,
          rehydratedFromPrunedSessionId,
          prunedEventToken,
        };
      } finally {
        if (warmEntry && warmEntry.busy) {
          warmEntry.busy = false;
          this.resetIdleTimer(warmEntry);
        }
        this.releaseSlot(req.auditRunId);
      }
    });
  }

  async parkAgent(params: {
    readonly agentKey: string;
    readonly summaryUpdate?: string;
    readonly closeProcess?: boolean;
  }): Promise<{ readonly ok: boolean; readonly agentKey: string; readonly status: string }> {
    return this.enqueueOnAgent(params.agentKey, async () => {
      if (params.closeProcess) {
        const hadLive = this.warmSessions.has(params.agentKey);
        await this.evictEntry(params.agentKey, params.summaryUpdate, true);
        const rec = await this.registry.getAgent(params.agentKey);
        return {
          ok: hadLive || rec !== null,
          agentKey: params.agentKey,
          status: rec?.status ?? (hadLive ? "PARKED_RESUMABLE" : "NOT_FOUND"),
        };
      }
      const live = this.warmSessions.get(params.agentKey);
      if (live && !live.session.isClosed) {
        this.resetIdleTimer(live);
        const rec = await this.registry.markAgentParked(params.agentKey, params.summaryUpdate, {
          keepWarmSocket: true,
          brokerPid: process.pid,
          socketPath: this.sockPath,
        });
        return { ok: rec !== null, agentKey: params.agentKey, status: rec?.status ?? "WARM_IDLE" };
      }
      const rec = await this.registry.markAgentParked(params.agentKey, params.summaryUpdate, {
        keepWarmSocket: false,
      });
      return { ok: rec !== null, agentKey: params.agentKey, status: rec?.status ?? "NOT_FOUND" };
    });
  }

  async setEffort(params: {
    readonly agentKey: string;
    readonly effort: string;
  }): Promise<{ readonly ok: boolean; readonly agentKey: string; readonly effort: string }> {
    return this.enqueueOnAgent(params.agentKey, async () => {
      const live = this.warmSessions.get(params.agentKey);
      if (!live || live.session.isClosed) {
        throw new Error(
          `ACP_BROKER_AGENT_NOT_WARM: cannot set live effort on '${params.agentKey}' (not warm in memory)`,
        );
      }
      const applied = await live.session.setEffort(params.effort);
      live.lastEffort = applied;
      this.resetIdleTimer(live);
      await this.registry.recordAgentTurn(params.agentKey, {
        effort: applied,
        turnDelta: 0,
        status: live.busy ? "WARM_BUSY" : "WARM_IDLE",
      });
      return { ok: true, agentKey: params.agentKey, effort: applied };
    });
  }

  getStatus(): BrokerStatusSnapshot {
    const now = Date.now();
    const warmAgents = [...this.warmSessions.values()].map((e) => ({
      agentKey: e.agentKey,
      sessionId: e.session.sessionId,
      cwd: e.cwd,
      lastEffort: e.lastEffort,
      busy: e.busy,
      idleMs: Math.max(0, now - e.lastUsedAtMs),
    }));
    return {
      ok: true,
      pid: process.pid,
      sockPath: this.sockPath,
      registryDbPath: this.registry.dbPath,
      opencodeDbPath: this.opencodeDbPath,
      maxGlobalSlots: this.maxGlobalSlots,
      effectiveMaxSlots: this.effectiveMaxSlots,
      activeSlots: this.activeSlots,
      queuedWaiters: this.waiters.length,
      activeAuditCount: this.activeAuditRefs.size,
      recommendedSlotsPerAudit: this.getRecommendedSlotsPerAudit(),
      warmSessionCount: this.warmSessions.size,
      idleTtlMs: this.idleTtlMs,
      backoffCount: this.backoffCount,
      uptimeMs: Math.max(0, now - this.startedAtMs),
      warmAgents,
    };
  }

  async shutdownAllSessions(): Promise<void> {
    this.shuttingDown = true;
    const keys = [...this.warmSessions.keys()];
    await Promise.allSettled(keys.map((k) => this.evictEntry(k, undefined, true)));
  }
}

function tryUnlink(filePath: string): void {
  try {
    if (Fs.existsSync(filePath)) Fs.unlinkSync(filePath);
  } catch (unlinkErr) {
    const code = (unlinkErr as NodeJS.ErrnoException)?.code;
    if (code !== "ENOENT") {
      process.stderr.write(
        `[acp_warm_broker] tryUnlink(${filePath}) warning: ${unlinkErr instanceof Error ? unlinkErr.message : String(unlinkErr)}\n`,
      );
    }
  }
}

async function probeSocketAlive(sockPath: string, timeoutMs = 500): Promise<boolean> {
  if (!Fs.existsSync(sockPath)) return false;
  return new Promise<boolean>((resolve) => {
    const socket = Net.createConnection(sockPath);
    let settled = false;
    const finish = (ok: boolean): void => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    socket.once("connect", () => {
      clearTimeout(timer);
      finish(true);
    });
    socket.once("error", () => {
      clearTimeout(timer);
      finish(false);
    });
  });
}

function writeSocketLine(socket: Net.Socket, payload: Record<string, unknown>): void {
  if (socket.destroyed || !socket.writable) return;
  socket.write(`${JSON.stringify(payload)}\n`);
}

const FLOCK_LOCK_EX = 2;
const FLOCK_LOCK_NB = 4;
const FLOCK_LOCK_UN = 8;

type LibcFlockSymbol = {
  readonly symbols: {
    readonly flock: (fd: number, op: number) => number;
  };
};

let cachedLibcFlock: LibcFlockSymbol | null | undefined;

function getLibcFlock(): LibcFlockSymbol | null {
  if (cachedLibcFlock !== undefined) return cachedLibcFlock;
  try {
    const libName = process.platform === "darwin" ? "libSystem.B.dylib" : "libc.so.6";
    cachedLibcFlock = dlopen(libName, {
      flock: { args: [FFIType.i32, FFIType.i32], returns: FFIType.i32 },
    }) as LibcFlockSymbol;
  } catch (loadErr) {
    process.stderr.write(
      `[acp_warm_broker] flock libc load unavailable: ${loadErr instanceof Error ? loadErr.message : String(loadErr)}\n`,
    );
    cachedLibcFlock = null;
  }
  return cachedLibcFlock;
}

interface InstanceFlockHandle {
  readonly lockPath: string;
  readonly fd: number;
  readonly release: () => void;
}

function acquireInstanceFlock(sockPath: string): InstanceFlockHandle {
  const lockPath = `${sockPath}.instance.lock`;
  Fs.mkdirSync(Path.dirname(lockPath), { recursive: true });
  const fd = Fs.openSync(lockPath, "a+");
  const libc = getLibcFlock();
  if (libc) {
    const rc = libc.symbols.flock(fd, FLOCK_LOCK_EX | FLOCK_LOCK_NB);
    if (rc !== 0) {
      let ownerPid = "";
      try {
        ownerPid = Fs.readFileSync(lockPath, "utf-8").trim();
      } catch (readErr) {
        process.stderr.write(
          `[acp_warm_broker] failed reading flock owner pid (${lockPath}): ${readErr instanceof Error ? readErr.message : String(readErr)}\n`,
        );
      }
      try {
        Fs.closeSync(fd);
      } catch (closeErr) {
        process.stderr.write(
          `[acp_warm_broker] failed closing contested flock fd (${lockPath}): ${closeErr instanceof Error ? closeErr.message : String(closeErr)}\n`,
        );
      }
      throw new Error(
        `ACP_BROKER_ALREADY_RUNNING: exclusive kernel flock held on ${lockPath}${ownerPid ? ` (owner_pid=${ownerPid})` : ""}`,
      );
    }
  }
  try {
    Fs.ftruncateSync(fd, 0);
    Fs.writeSync(fd, `${process.pid}\n`, 0, "utf-8");
  } catch (writeErr) {
    process.stderr.write(
      `[acp_warm_broker] failed writing pid to ${lockPath}: ${writeErr instanceof Error ? writeErr.message : String(writeErr)}\n`,
    );
  }
  let released = false;
  return {
    lockPath,
    fd,
    release: () => {
      if (released) return;
      released = true;
      try {
        if (libc) libc.symbols.flock(fd, FLOCK_LOCK_UN);
      } catch (unlockErr) {
        process.stderr.write(
          `[acp_warm_broker] flock unlock warning (${lockPath}): ${unlockErr instanceof Error ? unlockErr.message : String(unlockErr)}\n`,
        );
      }
      try {
        Fs.closeSync(fd);
      } catch (closeErr) {
        process.stderr.write(
          `[acp_warm_broker] flock close warning (${lockPath}): ${closeErr instanceof Error ? closeErr.message : String(closeErr)}\n`,
        );
      }
    },
  };
}

/**
 * Start the persistent NDJSON Unix domain socket warm ACP broker daemon.
 */
export async function startWarmBrokerDaemon(
  opts: WarmBrokerDaemonOptions = {},
): Promise<WarmBrokerHandle> {
  const engine = new AcpWarmBrokerEngine(opts);
  await engine.registry.ensureInitialized();
  Fs.mkdirSync(Path.dirname(engine.sockPath), { recursive: true });

  // Kernel-level single-instance flock prevents two daemons from racing to unlink/rebind
  // the same Unix socket (`SESSION_OWNED_BY_ANOTHER_CLIENT`). Auto-released by OS on SIGKILL.
  const instanceLock = acquireInstanceFlock(engine.sockPath);

  if (Fs.existsSync(engine.sockPath)) {
    const alive = await probeSocketAlive(engine.sockPath, 400);
    if (alive) {
      instanceLock.release();
      throw new Error(`ACP_BROKER_ALREADY_RUNNING: socket already active at ${engine.sockPath}`);
    }
    tryUnlink(engine.sockPath);
  }

  let closed = false;
  let server!: Net.Server;
  const activeSockets = new Set<Net.Socket>();

  const shutdown = async (): Promise<void> => {
    if (closed) return;
    closed = true;
    await engine.shutdownAllSessions();
    for (const sock of activeSockets) {
      if (!sock.destroyed) sock.destroy();
    }
    activeSockets.clear();
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    tryUnlink(engine.sockPath);
    instanceLock.release();
    opts.onShutdown?.();
  };

  server = Net.createServer((socket) => {
    activeSockets.add(socket);
    socket.once("close", () => {
      activeSockets.delete(socket);
    });
    let buffer = "";
    const decoder = new TextDecoder("utf-8", { fatal: false });
    socket.on("data", (chunk: Buffer) => {
      buffer += decoder.decode(chunk, { stream: true });
      while (true) {
        const nl = buffer.indexOf("\n");
        if (nl < 0) break;
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line) continue;
        void handleClientLine(socket, line);
      }
    });
  });

  const handleClientLine = async (socket: Net.Socket, line: string): Promise<void> => {
    let msg: Record<string, unknown>;
    try {
      msg = parseStrictJsonObjectLine(line);
    } catch (err) {
      writeSocketLine(socket, {
        id: null,
        ok: false,
        error: `ACP_BROKER_PROTOCOL_ERROR: ${err instanceof Error ? err.message : String(err)}`,
      });
      return;
    }
    const id = msg.id ?? null;
    const op = typeof msg.op === "string" ? msg.op : "";
    try {
      if (op === "status") {
        writeSocketLine(socket, { id, ok: true, result: engine.getStatus() });
        return;
      }
      if (op === "acquire_and_prompt") {
        const streamChunks = msg.streamChunks === true;
        const req: BrokerAcquireAndPromptRequest = {
          agentKey: typeof msg.agentKey === "string" ? msg.agentKey : undefined,
          projectSlug: typeof msg.projectSlug === "string" ? msg.projectSlug : "fractal-stack",
          tool: typeof msg.tool === "string" ? msg.tool : "acp",
          repoRoot: typeof msg.repoRoot === "string" ? msg.repoRoot : process.cwd(),
          cwd: typeof msg.cwd === "string" ? msg.cwd : undefined,
          role: typeof msg.role === "string" ? msg.role : "worker",
          semanticTitle: typeof msg.semanticTitle === "string" ? msg.semanticTitle : undefined,
          tags: Array.isArray(msg.tags) ? msg.tags.map(String) : undefined,
          model: typeof msg.model === "string" ? msg.model : undefined,
          effort: typeof msg.effort === "string" ? msg.effort : undefined,
          promptText: typeof msg.promptText === "string" ? msg.promptText : undefined,
          idleTimeoutMs: typeof msg.idleTimeoutMs === "number" ? msg.idleTimeoutMs : undefined,
          merkleSha: typeof msg.merkleSha === "string" ? msg.merkleSha : undefined,
          contextSummary: typeof msg.contextSummary === "string" ? msg.contextSummary : undefined,
          verdict: typeof msg.verdict === "string" ? msg.verdict : undefined,
          tdaiFactRef: typeof msg.tdaiFactRef === "string" ? msg.tdaiFactRef : undefined,
          auditRunId: typeof msg.auditRunId === "string" ? msg.auditRunId : undefined,
          streamChunks,
        };
        const result = await engine.acquireAndPrompt(
          req,
          streamChunks
            ? (text) => writeSocketLine(socket, { id, event: "chunk", text })
            : undefined,
        );
        writeSocketLine(socket, { id, ok: true, result });
        return;
      }
      if (op === "park_agent") {
        const agentKey = typeof msg.agentKey === "string" ? msg.agentKey : "";
        if (!agentKey) throw new Error("ACP_BROKER_INVALID_ARGS: park_agent requires agentKey");
        const result = await engine.parkAgent({
          agentKey,
          summaryUpdate: typeof msg.summaryUpdate === "string" ? msg.summaryUpdate : undefined,
          closeProcess: msg.closeProcess === true,
        });
        writeSocketLine(socket, { id, ok: true, result });
        return;
      }
      if (op === "set_effort") {
        const agentKey = typeof msg.agentKey === "string" ? msg.agentKey : "";
        const effort = typeof msg.effort === "string" ? msg.effort : "";
        if (!agentKey || !effort) {
          throw new Error("ACP_BROKER_INVALID_ARGS: set_effort requires agentKey and effort");
        }
        const result = await engine.setEffort({ agentKey, effort });
        writeSocketLine(socket, { id, ok: true, result });
        return;
      }
      if (op === "shutdown") {
        writeSocketLine(socket, { id, ok: true, result: { ok: true, shuttingDown: true } });
        socket.end();
        setImmediate(() => {
          void shutdown();
        });
        return;
      }
      writeSocketLine(socket, { id, ok: false, error: `ACP_BROKER_UNKNOWN_OP: '${op}'` });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      const errCode = errMsg.includes(PERSISTENT_AGENT_CWD_MISMATCH)
        ? PERSISTENT_AGENT_CWD_MISMATCH
        : undefined;
      writeSocketLine(socket, { id, ok: false, error: errMsg, errorCode: errCode });
    }
  };

  try {
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(engine.sockPath, () => {
        server.removeListener("error", reject);
        try {
          Fs.chmodSync(engine.sockPath, 0o600);
        } catch (chmodErr) {
          process.stderr.write(
            `[acp_warm_broker] chmod(0600, ${engine.sockPath}) warning: ${chmodErr instanceof Error ? chmodErr.message : String(chmodErr)}\n`,
          );
        }
        resolve();
      });
    });
  } catch (listenErr) {
    instanceLock.release();
    throw listenErr;
  }

  return {
    pid: process.pid,
    sockPath: engine.sockPath,
    registryDbPath: engine.registry.dbPath,
    opencodeDbPath: engine.opencodeDbPath,
    getStatus: () => engine.getStatus(),
    shutdown,
  };
}

export interface WarmBrokerClientOptions {
  readonly sockPath?: string;
  readonly registryDbPath?: string;
  readonly opencodeDbPath?: string;
  readonly idleTtlMs?: number;
  readonly maxGlobalSlots?: number;
  readonly disableBroker?: boolean;
  readonly acpCmd?: ReadonlyArray<string>;
}

/**
 * Auto-connecting, auto-spawning client for the out-of-process Warm ACP Broker.
 * Falls back transparently to an in-process `AcpWarmBrokerEngine` (direct
 * `session/resume` + `AcpAgentRegistry`) ONLY when `FRACTAL_ACP_BROKER_DISABLE === "1"`
 * or `disableBroker: true`.
 */
export class WarmBrokerClient {
  readonly sockPath: string;
  readonly registryDbPath: string;
  readonly opencodeDbPath: string;
  readonly idleTtlMs: number;
  readonly maxGlobalSlots: number;
  readonly disableBroker: boolean;
  readonly acpCmd?: ReadonlyArray<string>;
  private directEngine: AcpWarmBrokerEngine | null = null;
  private rpcSeq = 1;

  constructor(opts: WarmBrokerClientOptions = {}) {
    this.sockPath = opts.sockPath ? Path.resolve(opts.sockPath) : resolveDefaultBrokerSockPath();
    this.registryDbPath = opts.registryDbPath
      ? Path.resolve(opts.registryDbPath)
      : resolveDefaultAgentRegistryDbPath();
    this.opencodeDbPath = opts.opencodeDbPath
      ? Path.resolve(opts.opencodeDbPath)
      : resolveDefaultOpenCodeDbPath();
    this.idleTtlMs = opts.idleTtlMs ?? WARM_BROKER_IDLE_TTL_MS;
    this.maxGlobalSlots = opts.maxGlobalSlots ?? GLOBAL_MAX_ACP_SLOTS;
    this.disableBroker = opts.disableBroker ?? process.env.FRACTAL_ACP_BROKER_DISABLE === "1";
    this.acpCmd = opts.acpCmd;
  }

  private getDirectEngine(): AcpWarmBrokerEngine {
    if (!this.directEngine) {
      this.directEngine = new AcpWarmBrokerEngine({
        sockPath: this.sockPath,
        registryDbPath: this.registryDbPath,
        opencodeDbPath: this.opencodeDbPath,
        idleTtlMs: this.idleTtlMs,
        maxGlobalSlots: this.maxGlobalSlots,
        acpCmd: this.acpCmd,
      });
    }
    return this.directEngine;
  }

  private sendRpc(
    op: string,
    params: Record<string, unknown>,
    opts?: {
      readonly idleTimeoutMs?: number;
      readonly connectTimeoutMs?: number;
      readonly onChunk?: (text: string) => void;
    },
  ): Promise<Record<string, unknown>> {
    const id = this.rpcSeq++;
    const connectTimeoutMs = opts?.connectTimeoutMs ?? 800;
    const isLongStream = op === "acquire_and_prompt";
    const idleTimeoutMs = opts?.idleTimeoutMs ?? STREAM_IDLE_TIMEOUT_MS;

    return new Promise<Record<string, unknown>>((resolve, reject) => {
      const socket = Net.createConnection(this.sockPath);
      const decoder = new TextDecoder("utf-8", { fatal: false });
      let buf = "";
      let settled = false;
      let connected = false;
      let connectTimer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
        if (!connected) {
          finishErr(new Error(`ACP_BROKER_CONNECT_TIMEOUT: ${this.sockPath}`));
        }
      }, connectTimeoutMs);

      const watchdog = isLongStream
        ? new IdleHeartbeatWatchdog({
            idleMs: idleTimeoutMs,
            onIdleStall: (err: StreamWatchdogError) => {
              finishErr(new Error(`ACP_BROKER_IDLE_STALL: ${err.message}`));
            },
            onProgressStall: (err: StreamWatchdogError) => {
              finishErr(new Error(`ACP_BROKER_IDLE_STALL: ${err.message}`));
            },
          })
        : null;

      let shortOpTimer: ReturnType<typeof setTimeout> | null = null;
      const cleanup = (): void => {
        if (connectTimer) {
          clearTimeout(connectTimer);
          connectTimer = null;
        }
        if (shortOpTimer) {
          clearTimeout(shortOpTimer);
          shortOpTimer = null;
        }
        watchdog?.dispose();
      };
      const finishOk = (val: Record<string, unknown>): void => {
        if (settled) return;
        settled = true;
        cleanup();
        socket.end();
        resolve(val);
      };
      const finishErr = (err: Error): void => {
        if (settled) return;
        settled = true;
        cleanup();
        socket.destroy();
        reject(err);
      };

      socket.once("connect", () => {
        connected = true;
        if (connectTimer) {
          clearTimeout(connectTimer);
          connectTimer = null;
        }
        if (watchdog) {
          watchdog.start();
        } else {
          shortOpTimer = setTimeout(() => {
            finishErr(new Error(`ACP_BROKER_RPC_TIMEOUT: op='${op}' timed out`));
          }, Math.max(connectTimeoutMs, 5_000));
        }
        writeSocketLine(socket, { id, op, ...params });
      });

      let chunkCursor = 0;
      socket.on("data", (chunk: Buffer) => {
        buf += decoder.decode(chunk, { stream: true });
        while (true) {
          const nl = buf.indexOf("\n");
          if (nl < 0) break;
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          let msg: Record<string, unknown>;
          try {
            msg = parseStrictJsonObjectLine(line);
          } catch (err) {
            finishErr(err instanceof Error ? err : new Error(String(err)));
            return;
          }
          if (msg.id !== id) continue;
          if (msg.event === "chunk" && typeof msg.text === "string") {
            chunkCursor += 1;
            watchdog?.bump({ type: "progress", stage: "broker_prompt", cursor: chunkCursor });
            opts?.onChunk?.(msg.text);
            continue;
          }
          if (msg.ok === true) {
            watchdog?.complete();
            finishOk(asRecord(msg.result) ?? {});
            return;
          }
          const errStr = typeof msg.error === "string" ? msg.error : JSON.stringify(msg);
          finishErr(new Error(errStr));
          return;
        }
      });

      socket.once("error", (err) => {
        finishErr(err);
      });

      socket.once("close", () => {
        if (!settled) {
          finishErr(new Error(`ACP_BROKER_EOF: broker closed socket before replying to '${op}'`));
        }
      });
    });
  }

  async ping(): Promise<BrokerStatusSnapshot | null> {
    if (this.disableBroker) return null;
    try {
      const res = await this.sendRpc("status", {}, { connectTimeoutMs: 1000 });
      return res as unknown as BrokerStatusSnapshot;
    } catch (pingErr) {
      const msg = pingErr instanceof Error ? pingErr.message : String(pingErr);
      if (!msg.includes("ENOENT") && !msg.includes("ECONNREFUSED") && !msg.includes("ACP_BROKER_CONNECT_ERROR")) {
        process.stderr.write(`[acp_warm_broker] ping(${this.sockPath}) failed: ${msg}\n`);
      }
      return null;
    }
  }

  async ensureBrokerRunning(): Promise<boolean> {
    if (this.disableBroker) return false;
    const alive = await this.ping();
    if (alive) return true;

    const lockPath = `${this.sockPath}.spawn.lock`;
    Fs.mkdirSync(Path.dirname(this.sockPath), { recursive: true });

    let acquiredLock = false;
    try {
      const fd = Fs.openSync(lockPath, "wx");
      Fs.writeSync(fd, String(process.pid));
      Fs.closeSync(fd);
      acquiredLock = true;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === "EEXIST") {
        // Check if existing lock is stale (> 10 s old).
        try {
          const st = Fs.statSync(lockPath);
          if (Date.now() - st.mtimeMs > 10_000) {
            tryUnlink(lockPath);
          }
        } catch (statErr) {
          const sCode = (statErr as NodeJS.ErrnoException)?.code;
          if (sCode !== "ENOENT") {
            process.stderr.write(
              `[acp_warm_broker] spawn lock stat(${lockPath}) warning: ${statErr instanceof Error ? statErr.message : String(statErr)}\n`,
            );
          }
        }
      }
    }

    try {
      if (acquiredLock) {
        const logPath = `${this.sockPath}.stderr.log`;
        const stderrFd = Fs.openSync(logPath, "a");
        try {
          const child = Bun.spawn(
            [
              "bun",
              "run",
              DEFAULT_BROKER_DAEMON_SCRIPT,
              "--sock",
              this.sockPath,
              "--registry",
              this.registryDbPath,
              "--opencode-db",
              this.opencodeDbPath,
              "--idle-ttl-ms",
              String(this.idleTtlMs),
              "--max-slots",
              String(this.maxGlobalSlots),
            ],
            {
              cwd: Os.tmpdir(),
              stdin: "ignore",
              stdout: "ignore",
              stderr: stderrFd,
              detached: true,
              env: {
                ...process.env,
                FRACTAL_ACP_BROKER_SOCK: this.sockPath,
                FRACTAL_AGENT_REGISTRY_DB: this.registryDbPath,
                FRACTAL_OPENCODE_DB: this.opencodeDbPath,
              },
            },
          );
          child.unref();
        } finally {
          Fs.closeSync(stderrFd);
        }
      }

      // Async poll for daemon readiness (up to 6 s with gentle backoff; zero Bun.sleepSync).
      for (let i = 0; i < 60; i++) {
        const status = await this.ping();
        if (status) return true;
        await asyncSleep(i < 10 ? 30 : 100);
      }
      throw new Error(
        `ACP_BROKER_START_FAILED: warm broker daemon did not respond on ${this.sockPath} within 6s`,
      );
    } finally {
      if (acquiredLock) {
        tryUnlink(lockPath);
      }
    }
  }

  async acquireAndPrompt(
    req: BrokerAcquireAndPromptRequest,
    onChunk?: (text: string) => void,
  ): Promise<BrokerAcquireAndPromptResult> {
    if (this.disableBroker || !(await this.ensureBrokerRunning())) {
      return this.getDirectEngine().acquireAndPrompt(req, onChunk);
    }
    const res = await this.sendRpc(
      "acquire_and_prompt",
      { ...req, streamChunks: true },
      {
        idleTimeoutMs: req.idleTimeoutMs ?? STREAM_IDLE_TIMEOUT_MS,
        onChunk,
      },
    );
    return res as unknown as BrokerAcquireAndPromptResult;
  }

  async parkAgent(params: {
    readonly agentKey: string;
    readonly summaryUpdate?: string;
    readonly closeProcess?: boolean;
  }): Promise<{ readonly ok: boolean; readonly agentKey: string; readonly status: string }> {
    if (this.disableBroker) {
      return this.getDirectEngine().parkAgent(params);
    }
    const alive = await this.ping();
    if (!alive) {
      return this.getDirectEngine().parkAgent(params);
    }
    const res = await this.sendRpc("park_agent", {
      agentKey: params.agentKey,
      summaryUpdate: params.summaryUpdate,
      closeProcess: params.closeProcess === true,
    });
    return res as unknown as { ok: boolean; agentKey: string; status: string };
  }

  async setEffort(params: {
    readonly agentKey: string;
    readonly effort: string;
  }): Promise<{ readonly ok: boolean; readonly agentKey: string; readonly effort: string }> {
    if (this.disableBroker) {
      return this.getDirectEngine().setEffort(params);
    }
    const alive = await this.ping();
    if (!alive) {
      throw new Error(`ACP_BROKER_OFFLINE: broker not running on ${this.sockPath}`);
    }
    const res = await this.sendRpc("set_effort", {
      agentKey: params.agentKey,
      effort: params.effort,
    });
    return res as unknown as { ok: boolean; agentKey: string; effort: string };
  }

  async status(): Promise<BrokerStatusSnapshot> {
    if (this.disableBroker) {
      return this.getDirectEngine().getStatus();
    }
    const alive = await this.ping();
    if (!alive) {
      throw new Error(`ACP_BROKER_OFFLINE: broker not running on ${this.sockPath}`);
    }
    return alive;
  }

  async shutdown(): Promise<void> {
    if (this.directEngine) {
      await this.directEngine.shutdownAllSessions();
      this.directEngine = null;
    }
    if (this.disableBroker) return;
    const alive = await this.ping();
    if (!alive) return;
    try {
      await this.sendRpc("shutdown", {}, { connectTimeoutMs: 500 });
    } catch (shutdownErr) {
      const msg = shutdownErr instanceof Error ? shutdownErr.message : String(shutdownErr);
      if (!msg.includes("ACP_BROKER_EOF") && !msg.includes("ECONNRESET") && !msg.includes("ECONNREFUSED")) {
        process.stderr.write(`[acp_warm_broker] shutdown(${this.sockPath}) warning: ${msg}\n`);
      }
    }
    for (let i = 0; i < 40; i++) {
      if (!(await probeSocketAlive(this.sockPath, 150))) return;
      await asyncSleep(50);
    }
  }
}
