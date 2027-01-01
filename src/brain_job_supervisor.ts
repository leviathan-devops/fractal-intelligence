/**
 * brain_job_supervisor.ts — Async detached FASB/FISB runner with fractal_jobs.sqlite WAL persistence (auto-migrating legacy runs.sqlite),
 * event-driven IdleHeartbeatWatchdog (zero fixed wall-clock stream guillotines, zero polling),
 * PGID teardown via @fac/brain-core, and strict JSON/NDJSON decoding (zero brace-scraping).
 */

import {
  IdleHeartbeatWatchdog,
  NdjsonFrameDecoder,
  parseStrictJsonObjectLine,
  terminateProcessGroupCleanly,
} from "@fac/brain-core";
import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import {
  FiMcpError,
  LONG_JOB_DEFAULT_WAIT_MS,
  MAX_CONCURRENT_AUDITS,
  REAP_SIGKILL_GRACE_MS,
  SEAL_CHECK_TOOL_TIMEOUT_MS,
  SOPK_RED_FLAG_FLOOR,
  TRIAGE_TOOL_TIMEOUT_MS,
  type FiMcpPaths,
} from "./contracts";
import {
  dispatchJobPush,
  type DispatchJobPushResult,
  type FinalBugCompact,
  type PushNotifyMode,
} from "./event_push_dispatcher";
import { runPipedCommand } from "./fta_fia_bridge";
import type { FiJobPushRow, FiJobRow, JobStore, LegacyMigrationWarning } from "./job_store";
import { toFileUri } from "./output_firewall";
import { assertNoYamlPath, assertProjectSlug, assertSafePath, getDefaultProtectedWriteRoots } from "./tool_validator";

export interface AuditLaunchParams {
  readonly tool: "fi_fasb_audit" | "fi_fisb_audit";
  readonly target: string;
  readonly spec?: string;
  readonly prompt?: string;
  readonly ship?: string;
  readonly transcript?: string;
  readonly project?: string;
  readonly out?: string;
  readonly runtime_proof?: string;
  readonly require_dogfood?: boolean;
  readonly dogfood_mode?: "auto" | "require" | "static-triage";
  readonly dogfood_proof_score?: number;
  readonly full?: boolean;
  readonly distill_fresh?: boolean;
  readonly ephemeral?: boolean;
  readonly notify_session?: string;
  readonly notify_mode?: PushNotifyMode;
  readonly wait_ms?: number;
  readonly timeout_sec?: number;
}

interface ActiveJobHandle {
  readonly runId: string;
  readonly pid: number;
  readonly proc: Bun.Subprocess<"ignore", "pipe", "pipe">;
  readonly watchdog: IdleHeartbeatWatchdog;
  readonly completion: Promise<FiJobRow>;
  readonly markAborted: () => void;
}

function isPidAlive(pid: number | null): boolean {
  if (!pid || !Number.isInteger(pid) || pid <= 1) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    return code === "EPERM";
  }
}

function formatNdjsonEventPayload(stage: string, payload: unknown): string {
  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    const obj = payload as Record<string, unknown>;
    if (stage === "done" || stage === "final_json" || typeof obj.status === "string") {
      const compact: Record<string, unknown> = {};
      for (const k of [
        "ok",
        "tool",
        "status",
        "exitCode",
        "atomicBugCount",
        "matrixScore",
        "coveredFiles",
        "totalProdFiles",
        "hardVetoes",
        "namedVetoes",
        "receiptPath",
        "errorCode",
        "error",
      ]) {
        if (obj[k] !== undefined) compact[k] = obj[k];
      }
      if (Object.keys(compact).length > 0) {
        const s = JSON.stringify(compact);
        if (s.length <= 512) return s;
        return JSON.stringify({
          status: compact.status ?? null,
          exitCode: compact.exitCode ?? null,
          atomicBugCount: compact.atomicBugCount ?? null,
          matrixScore: compact.matrixScore ?? null,
          hardVetoes: Array.isArray(compact.hardVetoes) ? compact.hardVetoes.slice(0, 6) : undefined,
        });
      }
    }
    const serialized = JSON.stringify(obj);
    if (serialized.length <= 512) return serialized;
    return JSON.stringify({
      stage,
      truncated: true,
      keys: Object.keys(obj).slice(0, 12),
    });
  }
  const serialized = JSON.stringify(payload ?? {});
  return serialized.length <= 512 ? serialized : JSON.stringify({ stage, truncated: true });
}

function resolveReportPath(outDir: string): string | null {
  for (const name of ["thanatos_report.md", "fisb_report.md"]) {
    const cand = Path.join(outDir, name);
    if (Fs.existsSync(cand) && Fs.statSync(cand).isFile()) {
      return cand;
    }
  }
  return null;
}

function readTail(filePath: string, maxChars = 1200): string {
  if (!Fs.existsSync(filePath)) return "";
  try {
    const content = Fs.readFileSync(filePath, "utf8");
    return content.length > maxChars ? content.slice(-maxChars) : content;
  } catch (err) {
    return `[log read error: ${String(err)}]`;
  }
}

/**
 * Strictly parse single-object RFC 8259 JSON or line-delimited FractalStreamEvent.v1 / JSON-object NDJSON.
 * ZERO brace-scraping (never calls indexOf("{")..lastIndexOf("}")).
 */
function parseStrictJsonOrNdjson(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>;
      if (
        obj.schema === "fractal.stream.v1" &&
        obj.payload &&
        typeof obj.payload === "object" &&
        !Array.isArray(obj.payload)
      ) {
        return obj.payload as Record<string, unknown>;
      }
      return obj;
    }
    return null;
  } catch (jsonErr) {
    if (!(jsonErr instanceof SyntaxError)) {
      process.stderr.write(`[brain_job_supervisor] unexpected JSON parse error: ${String(jsonErr)}\n`);
    }
  }

  const decoder = new NdjsonFrameDecoder();
  try {
    const events = decoder.pushText(`${trimmed}\n`).concat(decoder.flush());
    const resultEvent = [...events].reverse().find((ev) => ev.type === "result");
    if (resultEvent) return resultEvent.payload;
    const errorEvent = [...events].reverse().find((ev) => ev.type === "error");
    if (errorEvent) return errorEvent.payload;
    const lastEvent = events[events.length - 1];
    return lastEvent ? lastEvent.payload : null;
  } catch (ndjsonErr) {
    process.stderr.write(`[fractal-intel-mcp] non-stream NDJSON fallback parse: ${String(ndjsonErr)}\n`);
    // Also accept strict line-delimited JSON objects when not wrapped in fractal.stream.v1.
    const lines = trimmed
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    let lastObj: Record<string, unknown> | null = null;
    for (const line of lines) {
      try {
        lastObj = parseStrictJsonObjectLine(line);
      } catch (err) {
        process.stderr.write(`[fractal-intel-mcp] strict JSON/NDJSON rejected: ${String(err)}\n`);
        return null;
      }
    }
    return lastObj;
  }
}

function extractReceiptMeta(outDir: string, _stdoutText: string): {
  readonly receiptPath: string | null;
  readonly verdictStatus: string | null;
  readonly atomicBugCount: number | null;
  readonly matrixScore: string | null;
  readonly corruptReceipt: boolean;
  readonly corruptReason: string | null;
} {
  const receiptFile = Path.join(outDir, "audit_receipt.json");
  if (!Fs.existsSync(receiptFile)) {
    return {
      receiptPath: null,
      verdictStatus: null,
      atomicBugCount: null,
      matrixScore: null,
      corruptReceipt: true,
      corruptReason: `Missing required audit_receipt.json at ${receiptFile}`,
    };
  }
  try {
    const parsed: unknown = parseStrictJsonOrNdjson(Fs.readFileSync(receiptFile, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("audit_receipt.json root must be a strict JSON object");
    }
    const rec = parsed as {
      schema?: unknown;
      verdict?: { status?: unknown; atomicBugCount?: unknown; matrixScore?: unknown };
      atomicBugs?: ReadonlyArray<unknown>;
    };
    if (rec.schema !== "AuditRunReceipt.v1") {
      throw new Error(`audit_receipt.json schema must be 'AuditRunReceipt.v1' (got ${String(rec.schema)})`);
    }
    if (!rec.verdict || typeof rec.verdict !== "object" || Array.isArray(rec.verdict)) {
      throw new Error("audit_receipt.json missing required verdict object");
    }
    if (typeof rec.verdict.status !== "string" || rec.verdict.status.trim().length === 0) {
      throw new Error("audit_receipt.json missing required verdict.status string");
    }
    return {
      receiptPath: receiptFile,
      verdictStatus: rec.verdict.status,
      atomicBugCount:
        typeof rec.verdict.atomicBugCount === "number"
          ? rec.verdict.atomicBugCount
          : Array.isArray(rec.atomicBugs)
            ? rec.atomicBugs.length
            : null,
      matrixScore: rec.verdict.matrixScore !== undefined ? String(rec.verdict.matrixScore) : null,
      corruptReceipt: false,
      corruptReason: null,
    };
  } catch (err) {
    const reason = `Corrupt audit_receipt.json at ${receiptFile}: ${err instanceof Error ? err.message : String(err)}`;
    return {
      receiptPath: null,
      verdictStatus: null,
      atomicBugCount: null,
      matrixScore: null,
      corruptReceipt: true,
      corruptReason: reason,
    };
  }
}

function extractReceiptPushDetails(outDir: string): {
  readonly hardVetoes: ReadonlyArray<string>;
  readonly topBugs: ReadonlyArray<FinalBugCompact>;
  readonly stage0CacheStatus: string | null;
} {
  const receiptFile = Path.join(outDir, "audit_receipt.json");
  if (!Fs.existsSync(receiptFile)) {
    return { hardVetoes: [], topBugs: [], stage0CacheStatus: null };
  }
  try {
    const parsed: unknown = parseStrictJsonOrNdjson(Fs.readFileSync(receiptFile, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { hardVetoes: [], topBugs: [], stage0CacheStatus: null };
    }
    const rec = parsed as Record<string, unknown>;
    const verdict =
      rec.verdict && typeof rec.verdict === "object" && !Array.isArray(rec.verdict)
        ? (rec.verdict as Record<string, unknown>)
        : null;
    const hardVetoes = Array.isArray(verdict?.hardVetoes)
      ? verdict.hardVetoes.map((v) => String(v)).slice(0, 16)
      : [];
    const stage0Merkle =
      rec.stage0Merkle && typeof rec.stage0Merkle === "object" && !Array.isArray(rec.stage0Merkle)
        ? (rec.stage0Merkle as Record<string, unknown>)
        : null;
    const stage0CacheStatus =
      typeof stage0Merkle?.cacheStatus === "string" && stage0Merkle.cacheStatus.trim().length > 0
        ? stage0Merkle.cacheStatus.trim()
        : null;
    const topBugs: FinalBugCompact[] = [];
    if (Array.isArray(rec.atomicBugs)) {
      for (const item of rec.atomicBugs.slice(0, 8)) {
        if (!item || typeof item !== "object" || Array.isArray(item)) continue;
        const b = item as Record<string, unknown>;
        topBugs.push({
          filePath: typeof b.filePath === "string" ? b.filePath : "unknown",
          lineStart: typeof b.lineStart === "number" && Number.isFinite(b.lineStart) ? b.lineStart : null,
          category: typeof b.category === "string" ? b.category : "UNKNOWN",
          severity: typeof b.severity === "string" ? b.severity : "UNKNOWN",
          slug: typeof b.slug === "string" ? b.slug : typeof b.bugId === "string" ? b.bugId : "unnamed",
        });
      }
    }
    return { hardVetoes, topBugs, stage0CacheStatus };
  } catch (err) {
    process.stderr.write(
      `[brain_job_supervisor] receipt push detail read warning (${receiptFile}): ${String(err)}\n`,
    );
    return { hardVetoes: [], topBugs: [], stage0CacheStatus: null };
  }
}

const MAX_SUPERVISOR_TAIL_CHARS = 262_144;
const MAX_SUPERVISOR_LINE_BYTES = 1_048_576;

async function streamPipeToLogAndWatchdog(params: {
  readonly stream: ReadableStream<Uint8Array>;
  readonly logPath: string;
  readonly watchdog: IdleHeartbeatWatchdog;
  readonly shouldStop: () => boolean;
  readonly onNdjsonEvent?: (
    stage: string,
    cursor: number | string | undefined,
    message: string,
    meta?: { readonly type: string; readonly payload: Record<string, unknown> },
  ) => void;
  readonly onNdjsonCorrupt?: (err: Error, rawLine: string) => void;
}): Promise<string> {
  const textDecoder = new TextDecoder("utf-8", { fatal: false });
  const reader = params.stream.getReader();
  let tailBuf = "";
  let lineBuffer = "";
  const fd = Fs.openSync(params.logPath, "a");

  const appendTail = (text: string): void => {
    if (!text) return;
    if (tailBuf.length + text.length <= MAX_SUPERVISOR_TAIL_CHARS) {
      tailBuf += text;
    } else {
      const combined = tailBuf + text;
      tailBuf = combined.slice(combined.length - MAX_SUPERVISOR_TAIL_CHARS);
    }
  };

  let finalVerdictSeen = false;
  const inspectLine = (rawLine: string): void => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;
    const ndjson = new NdjsonFrameDecoder();
    try {
      const frames = ndjson.pushText(`${trimmed}\n`).concat(ndjson.flush());
      for (const frame of frames) {
        params.watchdog.bump({
          type: frame.type,
          stage: frame.stage,
          cursor: frame.cursor,
        });
        params.onNdjsonEvent?.(
          frame.stage,
          frame.cursor,
          formatNdjsonEventPayload(frame.stage, frame.payload),
          { type: frame.type, payload: frame.payload },
        );
      }
      return;
    } catch (parseErr) {
      // Allow ONLY strictly valid, schema-verified non-stream final CLI verdict envelopes
      // (AuditRunReceipt.v1 or known FASB/FISB final verdict JSON) while STILL failing closed on
      // any unparseable JSON, arbitrary status/verdict blobs, non-object JSON, arrays, or
      // malformed `fractal.stream.v1` frames.
      let parsedObj: Record<string, unknown> | null = null;
      try {
        const candidate: unknown = JSON.parse(trimmed);
        if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
          parsedObj = candidate as Record<string, unknown>;
        }
      } catch (fallbackParseErr) {
        process.stderr.write(`[fractal-intel-mcp] non-JSON stream line rejected: ${String(fallbackParseErr)}\n`);
        parsedObj = null;
      }
      const AUDIT_VERDICT_STATUSES = new Set([
        "FRACTAL_VERIFIED",
        "SHIP_BLOCKED",
        "REMEDIATION_REQUIRED",
        "FIC_ALIGNED",
        "COGNITIVE_WARNING",
        "COGNITIVE_VIOLATION",
      ]);
      const verdictField = parsedObj?.verdict;
      const verdictObj =
        verdictField !== null && typeof verdictField === "object" && !Array.isArray(verdictField)
          ? (verdictField as Record<string, unknown>)
          : null;
      const isAuditReceiptEnvelope =
        parsedObj !== null &&
        parsedObj.schema === "AuditRunReceipt.v1" &&
        verdictObj !== null &&
        typeof verdictObj.status === "string" &&
        AUDIT_VERDICT_STATUSES.has(verdictObj.status);
      const isCliSummaryEnvelope =
        parsedObj !== null &&
        parsedObj.schema !== "fractal.stream.v1" &&
        (parsedObj.tool === "fasb" || parsedObj.tool === "fisb") &&
        typeof parsedObj.receiptPath === "string" &&
        parsedObj.receiptPath.length > 0 &&
        typeof parsedObj.status === "string" &&
        AUDIT_VERDICT_STATUSES.has(parsedObj.status) &&
        typeof parsedObj.atomicBugCount === "number";
      const isFinalVerdictJson = isAuditReceiptEnvelope || isCliSummaryEnvelope;
      if (isFinalVerdictJson && !finalVerdictSeen && parsedObj) {
        finalVerdictSeen = true;
        params.watchdog.bump({
          type: "result",
          stage: "final_json",
        });
        params.onNdjsonEvent?.(
          "final_json",
          undefined,
          formatNdjsonEventPayload("final_json", parsedObj),
          { type: "result", payload: parsedObj },
        );
        return;
      }
      const err = parseErr instanceof Error ? parseErr : new Error(String(parseErr));
      const diag = `[brain_job_supervisor] NDJSON_PROTOCOL_CORRUPT: ${err.message} line=${trimmed.slice(0, 200)}\n`;
      process.stderr.write(diag);
      Fs.writeSync(fd, diag);
      // Fail closed: NEVER silently swallow corrupt NDJSON or convert it into a liveness bump.
      params.onNdjsonCorrupt?.(err, trimmed);
    }
  };

  try {
    while (!params.shouldStop()) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      const decoded = textDecoder.decode(value, { stream: true });
      Fs.writeSync(fd, decoded);
      appendTail(decoded);
      if (params.onNdjsonEvent) {
        lineBuffer += decoded;
        while (true) {
          const nl = lineBuffer.indexOf("\n");
          if (nl < 0) break;
          const line = lineBuffer.slice(0, nl);
          lineBuffer = lineBuffer.slice(nl + 1);
          inspectLine(line);
        }
        const bufferedBytes = Buffer.byteLength(lineBuffer, "utf8");
        if (bufferedBytes > MAX_SUPERVISOR_LINE_BYTES) {
          throw new FiMcpError(
            "FTA_BRIDGE_STREAM_OVERFLOW",
            `Single NDJSON/stdout line exceeded ${MAX_SUPERVISOR_LINE_BYTES} bytes without newline`,
            { bufferedBytes, limit: MAX_SUPERVISOR_LINE_BYTES },
          );
        }
      } else {
        params.watchdog.bump();
      }
    }
    const tail = textDecoder.decode();
    if (tail) {
      Fs.writeSync(fd, tail);
      appendTail(tail);
      lineBuffer += tail;
    }
    if (params.onNdjsonEvent && lineBuffer.trim()) {
      inspectLine(lineBuffer);
    }
  } catch (streamErr) {
    const errLine = `\n[stream-stop: ${String(streamErr)}]\n`;
    appendTail(errLine);
    if (!params.shouldStop()) {
      const msg = streamErr instanceof Error ? streamErr.message : String(streamErr);
      const token = streamErr instanceof FiMcpError ? streamErr.token : "MCP_SUPERVISOR_STREAM_ERROR";
      const diag = `[brain_job_supervisor] ${token}: ${msg}\n`;
      process.stderr.write(diag);
      Fs.writeSync(fd, diag);
      throw streamErr instanceof FiMcpError ? streamErr : new Error(`MCP_SUPERVISOR_STREAM_ERROR: ${msg}`);
    }
  } finally {
    Fs.closeSync(fd);
    try {
      reader.releaseLock();
    } catch (releaseErr) {
      process.stderr.write(`[brain_job_supervisor] reader releaseLock: ${String(releaseErr)}\n`);
    }
  }
  return tailBuf;
}

export class BrainJobSupervisor {
  private readonly active = new Map<string, ActiveJobHandle>();
  private readonly pendingRunIds = new Set<string>();
  private readonly pendingEvents = new Set<Promise<void>>();

  private queueEvent(runId: string, stage: string, message: string): void {
    const p = this.store.appendEventAsync(runId, stage, message).catch((err) => {
      process.stderr.write(
        `[brain_job_supervisor] FI_MCP_EVENT_PERSIST_FAILED (${runId}/${stage}): ${String(err)}\n`,
      );
    }).finally(() => {
      this.pendingEvents.delete(p);
    });
    this.pendingEvents.add(p);
  }

  constructor(
    private readonly paths: FiMcpPaths,
    private readonly store: JobStore,
  ) {}

  activeCount(): number {
    return this.active.size + this.pendingRunIds.size;
  }

  private assertBinary(tool: "fasb" | "fisb"): string {
    const bin = tool === "fasb" ? this.paths.fasbBin : this.paths.fisbBin;
    if (!Fs.existsSync(bin)) {
      throw new FiMcpError(
        tool === "fasb" ? "FI_MCP_FASB_UNAVAILABLE" : "FI_MCP_FISB_UNAVAILABLE",
        `Sealed ${tool} binary not found: ${bin}`,
      );
    }
    return bin;
  }

  async launchAudit(params: AuditLaunchParams): Promise<{
    readonly job: FiJobRow;
    readonly waitedMs: number;
    readonly reportPath: string | null;
    readonly artifactUris: ReadonlyArray<string>;
    readonly notify_session: string | null;
    readonly notify_mode: PushNotifyMode | null;
    readonly event_push_armed: boolean;
  }> {
    const kind = params.tool === "fi_fasb_audit" ? "fasb" : "fisb";
    const bin = this.assertBinary(kind);

    if (params.notify_session !== undefined) {
      if (params.notify_session.includes("\0") || params.notify_session.trim().length > 256) {
        throw new FiMcpError("FI_MCP_INVALID_INPUT", "Invalid notify_session (NUL byte or length > 256)");
      }
    }
    const notifySession = typeof params.notify_session === "string" ? params.notify_session.trim() : "";
    const notifyMode: PushNotifyMode = params.notify_mode === "macro_phase" ? "macro_phase" : "final";
    const eventPushArmed = notifySession.length > 0;

    if (this.active.size + this.pendingRunIds.size >= MAX_CONCURRENT_AUDITS) {
      throw new FiMcpError(
        "FI_MCP_AUDIT_CAPACITY_REACHED",
        `Max concurrent audits (${MAX_CONCURRENT_AUDITS}) active; poll fi_job_status and retry after a job finishes`,
        { active_count: this.active.size + this.pendingRunIds.size },
      );
    }

    const safeTarget = assertSafePath(params.target, "target", { mustExist: true });
    const runId = `fi-${kind}-${Date.now()}-${Crypto.randomBytes(3).toString("hex")}`;
    // Reserve concurrency slot synchronously BEFORE any await to eliminate TOCTOU race.
    this.pendingRunIds.add(runId);

    const protectedWritePrefixes = [
      ...new Set([
        this.paths.auKnowledgeGraphsDir,
        this.paths.semanticaDir,
        this.paths.facRoot,
        ...getDefaultProtectedWriteRoots(),
      ]),
    ];
    const outDir = (() => {
      try {
        return params.out
          ? assertSafePath(params.out, "out", {
              mustExist: false,
              forbidYaml: true,
              forbidWriteToProtectedRoots: true,
              protectedWritePrefixes,
            })
          : Path.join(this.paths.artifactsDir, runId);
      } catch (err) {
        this.pendingRunIds.delete(runId);
        throw err;
      }
    })();
    let registered = false;
    try {
    assertNoYamlPath(outDir, "out");
    Fs.mkdirSync(outDir, { recursive: true });

    const argv: string[] = [bin, "audit", safeTarget, "--out", outDir, "--ndjson"];
    if (params.spec) argv.push("--spec", assertSafePath(params.spec, "spec", { mustExist: true }));
    if (params.prompt) argv.push("--prompt", assertSafePath(params.prompt, "prompt", { mustExist: true }));
    if (params.ship) argv.push("--ship", assertSafePath(params.ship, "ship", { mustExist: true }));
    if (params.transcript) argv.push("--transcript", assertSafePath(params.transcript, "transcript", { mustExist: true }));
    if (params.project) argv.push("--project", assertProjectSlug(params.project));
    if (kind === "fasb" && params.runtime_proof) {
      argv.push("--runtime-proof", assertSafePath(params.runtime_proof, "runtime_proof", { mustExist: true }));
    }
    if (kind === "fasb" && params.dogfood_mode) {
      if (!["auto", "require", "static-triage"].includes(params.dogfood_mode)) {
        throw new FiMcpError("FI_MCP_INVALID_INPUT", `Invalid dogfood_mode '${params.dogfood_mode}' (expected auto|require|static-triage)`);
      }
      argv.push("--dogfood-mode", params.dogfood_mode);
    } else if (kind === "fasb" && params.require_dogfood) {
      argv.push("--require-dogfood");
    }
    if (kind === "fisb" && typeof params.dogfood_proof_score === "number" && Number.isFinite(params.dogfood_proof_score)) {
      argv.push("--dogfood-proof-score", String(params.dogfood_proof_score));
    }
    if (params.full) argv.push("--full");
    if (params.distill_fresh) argv.push("--distill-fresh");
    if (params.ephemeral) argv.push("--ephemeral");
    if (kind === "fasb") argv.push("--db", Path.join(outDir, "aether_runs.sqlite"));

    await this.store.createJobAsync({
      run_id: runId,
      tool_name: params.tool,
      target_path: safeTarget,
      out_dir: outDir,
      status: "QUEUED",
    });
    await this.store.appendEventAsync(runId, "LAUNCH", `argv=${JSON.stringify(argv)}`);

    const stdoutPath = Path.join(outDir, "mcp_job_stdout.log");
    const stderrPath = Path.join(outDir, "mcp_job_stderr.log");
    Fs.writeFileSync(stdoutPath, "", "utf8");
    Fs.writeFileSync(stderrPath, "", "utf8");

    const idleMs = Math.max(15, Math.min(1800, params.timeout_sec ?? 600)) * 1000;
    const waitMs = Math.max(0, Math.min(30000, params.wait_ms ?? LONG_JOB_DEFAULT_WAIT_MS));

    // Strict FD-1 Isolation: child stdout & stderr are piped incrementally into log files.
    const childEnv = this.buildBrainChildEnv();
    let proc: Bun.Subprocess<"ignore", "pipe", "pipe">;
    try {
      proc = Bun.spawn(argv, {
        cwd: Fs.statSync(safeTarget).isDirectory() ? safeTarget : Path.dirname(safeTarget),
        env: childEnv,
        stdin: "ignore",
        stdout: "pipe",
        stderr: "pipe",
        detached: true,
      });
    } catch (spawnErr) {
      const msg = spawnErr instanceof Error ? spawnErr.message : String(spawnErr);
      await this.store.appendEventAsync(runId, "FAILED", `FI_MCP_SPAWN_FAILED: ${msg}`);
      await this.store.updateJobAsync(runId, { status: "FAILED", error_token: "FI_MCP_SPAWN_FAILED" });
      throw new FiMcpError("FI_MCP_SPAWN_FAILED", `Failed to spawn ${bin}: ${msg}`);
    }

    try {
      await this.store.updateJobAsync(runId, { pid: proc.pid, status: "RUNNING" });
      await this.store.appendEventAsync(runId, "RUNNING", `Spawned detached PGID=${proc.pid}`);
    } catch (postSpawnErr) {
      await terminateProcessGroupCleanly(proc, REAP_SIGKILL_GRACE_MS, true);
      throw postSpawnErr;
    }

    let stalled = false;
    let ndjsonCorrupt = false;
    let stallCode: string | null = null;
    let aborted = false;
    let terminatePromise: Promise<number | null> | null = null;
    let watchdogRef: IdleHeartbeatWatchdog | null = null;

    const triggerTeardown = (code: string, reason: string): void => {
      stalled = true;
      if (code === "NDJSON_PROTOCOL_CORRUPT") {
        ndjsonCorrupt = true;
        stallCode = "NDJSON_PROTOCOL_CORRUPT";
        watchdogRef?.dispose();
      } else if (!ndjsonCorrupt && !stallCode) {
        stallCode = code;
      }
      const eventStage = code === "NDJSON_PROTOCOL_CORRUPT" ? "FAILED" : "TIMEOUT";
      this.queueEvent(runId, eventStage, `${code}: ${reason} (reaping PGID=${proc.pid})`);
      if (!terminatePromise) {
        terminatePromise = terminateProcessGroupCleanly(proc, REAP_SIGKILL_GRACE_MS, true);
      }
    };

    const watchdog = new IdleHeartbeatWatchdog({
      idleMs,
      onIdleStall: (err) => triggerTeardown(err.code, err.message),
      onProgressStall: (err) => triggerTeardown(err.code, err.message),
    });
    watchdogRef = watchdog;
    watchdog.start();

    const phaseState: {
      coveredFiles: number | null;
      totalProdFiles: number | null;
      astCandidates: number | null;
      cardsCount: number | null;
      redFlagCount: number | null;
      warningCount: number | null;
      cleanCount: number | null;
      stage0CacheStatus: string | null;
      macroPushFired: boolean;
      macroPushPromise: Promise<DispatchJobPushResult> | null;
    } = {
      coveredFiles: null,
      totalProdFiles: null,
      astCandidates: null,
      cardsCount: null,
      redFlagCount: null,
      warningCount: null,
      cleanCount: null,
      stage0CacheStatus: null,
      macroPushFired: false,
      macroPushPromise: null,
    };

    const readNum = (obj: Record<string, unknown>, ...keys: ReadonlyArray<string>): number | null => {
      for (const k of keys) {
        const v = obj[k];
        if (typeof v === "number" && Number.isFinite(v)) return v;
      }
      return null;
    };

    const updatePhaseState = (payload: Record<string, unknown>): void => {
      const cf = readNum(payload, "coveredFiles", "covered_files");
      if (cf !== null) phaseState.coveredFiles = cf;
      const tp = readNum(payload, "totalProdFiles", "total_prod_files", "filesScanned");
      if (tp !== null) phaseState.totalProdFiles = tp;
      const ac = readNum(payload, "astCandidates", "ast_candidates");
      if (ac !== null) phaseState.astCandidates = ac;
      const cc = readNum(payload, "cards", "triagedCards", "cardsCount");
      if (cc !== null) phaseState.cardsCount = cc;
      const rf = readNum(payload, "redFlagCount", "redFlags", "red_flag_count");
      if (rf !== null) phaseState.redFlagCount = rf;
      const wc = readNum(payload, "warningCount", "warnings", "warning_count");
      if (wc !== null) phaseState.warningCount = wc;
      const cl = readNum(payload, "cleanCount", "clean", "clean_count");
      if (cl !== null) phaseState.cleanCount = cl;
      const s0m = payload.stage0Merkle;
      if (s0m && typeof s0m === "object" && !Array.isArray(s0m)) {
        const cs = (s0m as Record<string, unknown>).cacheStatus;
        if (typeof cs === "string" && cs.trim()) phaseState.stage0CacheStatus = cs.trim();
      } else if (typeof payload.stage0CacheStatus === "string" && payload.stage0CacheStatus.trim()) {
        phaseState.stage0CacheStatus = payload.stage0CacheStatus.trim();
      } else if (typeof payload.cacheStatus === "string" && payload.cacheStatus.trim()) {
        phaseState.stage0CacheStatus = payload.cacheStatus.trim();
      }
      if (Array.isArray(payload.cards)) {
        let rCount = 0;
        let wCount = 0;
        let cCount = 0;
        let sawLane = false;
        for (const entry of payload.cards) {
          if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
          const lane = String((entry as Record<string, unknown>).triageLane ?? "").toUpperCase();
          if (lane === "RED_FLAG") {
            rCount += 1;
            sawLane = true;
          } else if (lane === "WARNING") {
            wCount += 1;
            sawLane = true;
          } else if (lane === "CLEAN") {
            cCount += 1;
            sawLane = true;
          }
        }
        if (sawLane) {
          phaseState.redFlagCount = rCount;
          phaseState.warningCount = wCount;
          phaseState.cleanCount = cCount;
          phaseState.cardsCount = payload.cards.length;
        }
      }
    };

    const completionPromise = (async (): Promise<FiJobRow> => {
      try {
        const [stdoutText, stderrText, exitCode] = await Promise.all([
          streamPipeToLogAndWatchdog({
            stream: proc.stdout,
            logPath: stdoutPath,
            watchdog,
            shouldStop: () => stalled || aborted,
            onNdjsonEvent: (stage, cursor, message, meta) => {
              const suffix = cursor !== undefined ? ` cursor=${String(cursor)}` : "";
              this.queueEvent(runId, stage, `${message}${suffix}`);
              if (meta?.payload) {
                updatePhaseState(meta.payload);
              }
              if (
                eventPushArmed &&
                notifyMode === "macro_phase" &&
                meta?.type === "progress" &&
                stage === "stage2_thanatos" &&
                !phaseState.macroPushFired
              ) {
                phaseState.macroPushFired = true;
                phaseState.macroPushPromise = dispatchJobPush({
                  store: this.store,
                  intercomCliPath: this.paths.intercomCliPath,
                  pythonBin: this.paths.pythonBin,
                  runId,
                  notifySession,
                  notifyMode,
                  batchKind: "MACRO_TRIAGE_S0_S1",
                  macroSummary: {
                    runId,
                    tool: params.tool,
                    target: safeTarget,
                    coveredFiles: phaseState.coveredFiles,
                    totalProdFiles: phaseState.totalProdFiles,
                    astCandidates: phaseState.astCandidates,
                    cardsCount: phaseState.cardsCount,
                    redFlagCount: phaseState.redFlagCount,
                    warningCount: phaseState.warningCount,
                    cleanCount: phaseState.cleanCount,
                    stage0CacheStatus: phaseState.stage0CacheStatus,
                  },
                });
              }
            },
            onNdjsonCorrupt: (err, rawLine) => {
              triggerTeardown(
                "NDJSON_PROTOCOL_CORRUPT",
                `${err.message} (${rawLine.slice(0, 120)})`,
              );
            },
          }),
          streamPipeToLogAndWatchdog({
            stream: proc.stderr,
            logPath: stderrPath,
            watchdog,
            shouldStop: () => stalled || aborted,
          }),
          proc.exited,
        ]);
        if (terminatePromise) {
          await terminatePromise;
        }

        const meta = extractReceiptMeta(outDir, stdoutText);
        const parsedOut = parseStrictJsonOrNdjson(stdoutText);
        const structuredCode = String(
          parsedOut?.errorCode ?? parsedOut?.code ?? parsedOut?.error_token ?? "",
        );
        const killedBySignal = exitCode === null || exitCode > 128;
        const isCompletedBlockingVerdict =
          exitCode === 2 &&
          meta.receiptPath !== null &&
          (meta.verdictStatus === "SHIP_BLOCKED" ||
            meta.verdictStatus === "COGNITIVE_WARNING" ||
            meta.verdictStatus === "COGNITIVE_VIOLATION" ||
            meta.verdictStatus === "REMEDIATION_REQUIRED");
        const isProtocolCorrupt = ndjsonCorrupt || (stalled && stallCode === "NDJSON_PROTOCOL_CORRUPT");
        const isReceiptCorrupt = meta.corruptReceipt;
        const isTimedOut = !isProtocolCorrupt && (stalled || aborted);
        const status =
          isProtocolCorrupt
            ? "FAILED"
            : isTimedOut
              ? "TIMEOUT"
              : isReceiptCorrupt
                ? "FAILED"
                : exitCode === 0 || isCompletedBlockingVerdict
                  ? "DONE"
                  : "FAILED";
        const errorToken =
          isProtocolCorrupt
            ? "NDJSON_PROTOCOL_CORRUPT"
            : isTimedOut
              ? stalled
                ? stallCode ?? "STREAM_IDLE_STALL_DETECTED"
                : "FI_MCP_TIMEOUT_EXCEEDED"
              : isReceiptCorrupt
                ? "FI_MCP_ARTIFACT_CORRUPT"
                : exitCode === 0
                  ? null
              : killedBySignal
                ? `${kind}_SIGNAL_EXIT_${exitCode === null ? "NULL" : String(exitCode)}`
              : meta.verdictStatus === "SHIP_BLOCKED"
                ? "SHIP_BLOCKED"
                : meta.verdictStatus === "COGNITIVE_WARNING"
                  ? "COGNITIVE_WARNING"
                  : meta.verdictStatus === "COGNITIVE_VIOLATION"
                    ? "COGNITIVE_VIOLATION"
                  : meta.verdictStatus === "REMEDIATION_REQUIRED"
                    ? "REMEDIATION_REQUIRED"
                    : structuredCode.includes("AU_SUBSTRATE_ZERO") ||
                        stderrText.includes("AU_SUBSTRATE_ZERO") ||
                        stdoutText.includes("AU_SUBSTRATE_ZERO")
                      ? "FI_MCP_AU_ZERO_RESULTS"
                      : structuredCode.includes("SYSTEMONE") ||
                          stderrText.includes("SYSTEMONE") ||
                          stdoutText.includes("SYSTEMONE_UNAVAILABLE")
                        ? "FI_MCP_SYSTEMONE_UNAVAILABLE"
                        : structuredCode.length > 0
                          ? structuredCode
                          : `${kind.toUpperCase()}_EXIT_${exitCode}`;

        const existing = this.store.getJob(runId);
        if (existing?.status === "TIMEOUT") {
          return existing;
        }
        if (!isTimedOut && !isProtocolCorrupt && isReceiptCorrupt && meta.corruptReason) {
          process.stderr.write(`[fractal-intel-mcp] FI_MCP_ARTIFACT_CORRUPT: ${meta.corruptReason}\n`);
        }
        await this.store.appendEventAsync(
          runId,
          status,
          `exit=${exitCode} verdict=${meta.verdictStatus ?? "unknown"} detail=${stallCode ?? errorToken ?? "ok"}`,
        );
        const finalRow = await this.store.updateJobAsync(runId, {
          status,
          exit_code: exitCode,
          verdict_status: meta.verdictStatus,
          atomic_bug_count: meta.atomicBugCount,
          matrix_score: meta.matrixScore,
          receipt_path: meta.corruptReceipt ? null : meta.receiptPath,
          error_token: errorToken,
        });
        if (eventPushArmed) {
          if (phaseState.macroPushPromise) {
            await phaseState.macroPushPromise.catch((pushErr) => {
              process.stderr.write(`[brain_job_supervisor] macro push settle warning: ${String(pushErr)}\n`);
            });
          }
          const details = extractReceiptPushDetails(outDir);
          await dispatchJobPush({
            store: this.store,
            intercomCliPath: this.paths.intercomCliPath,
            pythonBin: this.paths.pythonBin,
            runId,
            notifySession,
            notifyMode,
            batchKind: "FINAL_VERDICT_S2_S3",
            finalSummary: {
              runId,
              tool: params.tool,
              target: safeTarget,
              status: finalRow.status,
              verdictStatus: finalRow.verdict_status,
              exitCode: finalRow.exit_code,
              matrixScore: finalRow.matrix_score,
              atomicBugCount: finalRow.atomic_bug_count,
              hardVetoes: details.hardVetoes,
              topBugs: details.topBugs,
              stage0CacheStatus: details.stage0CacheStatus ?? phaseState.stage0CacheStatus,
              reportPath: resolveReportPath(outDir),
              receiptPath: finalRow.receipt_path,
              errorToken: finalRow.error_token,
            },
          });
        }
        return finalRow;
      } catch (err) {
        aborted = true;
        if (!terminatePromise) {
          terminatePromise = terminateProcessGroupCleanly(proc, REAP_SIGKILL_GRACE_MS, true);
        }
        await terminatePromise;
        await this.store.appendEventAsync(runId, "FAILED", `supervisor error: ${String(err)}`);
        const failedRow = await this.store.updateJobAsync(runId, {
          status: "FAILED",
          error_token: err instanceof FiMcpError ? err.token : "MCP_SUPERVISOR_STREAM_ERROR",
        });
        if (eventPushArmed) {
          if (phaseState.macroPushPromise) {
            await phaseState.macroPushPromise.catch((pushErr) => {
              process.stderr.write(`[brain_job_supervisor] macro push settle warning: ${String(pushErr)}\n`);
            });
          }
          await dispatchJobPush({
            store: this.store,
            intercomCliPath: this.paths.intercomCliPath,
            pythonBin: this.paths.pythonBin,
            runId,
            notifySession,
            notifyMode,
            batchKind: "FINAL_VERDICT_S2_S3",
            finalSummary: {
              runId,
              tool: params.tool,
              target: safeTarget,
              status: failedRow.status,
              verdictStatus: failedRow.verdict_status,
              exitCode: failedRow.exit_code,
              matrixScore: failedRow.matrix_score,
              atomicBugCount: failedRow.atomic_bug_count,
              hardVetoes: [],
              topBugs: [],
              stage0CacheStatus: phaseState.stage0CacheStatus,
              reportPath: resolveReportPath(outDir),
              receiptPath: failedRow.receipt_path,
              errorToken: failedRow.error_token,
            },
          });
        }
        return failedRow;
      } finally {
        if (phaseState.macroPushPromise) {
          await phaseState.macroPushPromise.catch((pushErr) => {
            process.stderr.write(`[brain_job_supervisor] macro push cleanup warning: ${String(pushErr)}\n`);
          });
        }
        watchdog.dispose();
        this.active.delete(runId);
      }
    })();

    const handle: ActiveJobHandle = {
      runId,
      pid: proc.pid,
      proc,
      watchdog,
      completion: completionPromise,
      markAborted: () => {
        aborted = true;
      },
    };
    this.active.set(runId, handle);
    this.pendingRunIds.delete(runId);
    registered = true;

    const t0 = Date.now();
    if (waitMs > 0) {
      await Promise.race([
        completionPromise,
        new Promise<void>((resolve) => {
          const wt = setTimeout(resolve, waitMs);
          if (typeof wt.unref === "function") wt.unref();
        }),
      ]);
    }
    const waitedMs = Date.now() - t0;
    const latest = this.store.getJob(runId)!;
    const uris = [toFileUri(outDir)];
    const reportPath = resolveReportPath(outDir);
    if (reportPath) {
      uris.unshift(toFileUri(reportPath));
    }
    if (latest.receipt_path && Fs.existsSync(latest.receipt_path)) {
      uris.unshift(toFileUri(latest.receipt_path));
    }
    return {
      job: latest,
      waitedMs,
      reportPath,
      artifactUris: uris,
      notify_session: eventPushArmed ? notifySession : null,
      notify_mode: eventPushArmed ? notifyMode : null,
      event_push_armed: eventPushArmed,
    };
    } finally {
      if (!registered) {
        this.pendingRunIds.delete(runId);
      }
    }
  }

  getJobStatus(runId: string, includeBugs = false): {
    readonly job: FiJobRow;
    readonly pid_alive: boolean;
    readonly report_path: string | null;
    readonly events: ReadonlyArray<{ stage: string; message: string; created_at: string }>;
    readonly pushes: ReadonlyArray<FiJobPushRow>;
    readonly receipt_summary: Record<string, unknown> | null;
    readonly bugs: ReadonlyArray<Record<string, unknown>>;
    readonly log_tail: string;
    readonly legacy_migration_warning: LegacyMigrationWarning | null;
    readonly artifact_uris: ReadonlyArray<string>;
  } {
    const job = this.store.getJob(runId);
    if (!job) {
      throw new FiMcpError("FI_MCP_RUN_NOT_FOUND", `No job found with run_id='${runId}'`);
    }
    const pidAlive = isPidAlive(job.pid);
    const events = this.store.getRecentEvents(runId, 25);
    const pushes = this.store.listJobPushes(runId);
    const uris = [toFileUri(job.out_dir)];
    const reportPath = resolveReportPath(job.out_dir);
    if (reportPath) {
      uris.unshift(toFileUri(reportPath));
    }
    let receiptSummary: Record<string, unknown> | null = null;
    const bugs: Array<Record<string, unknown>> = [];

    if (job.receipt_path && Fs.existsSync(job.receipt_path)) {
      uris.unshift(toFileUri(job.receipt_path));
      let parsedRec: unknown;
      try {
        parsedRec = JSON.parse(Fs.readFileSync(job.receipt_path, "utf8"));
      } catch (err) {
        throw new FiMcpError(
          "FI_MCP_ARTIFACT_CORRUPT",
          `Corrupt audit_receipt.json at ${job.receipt_path}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
      if (!parsedRec || typeof parsedRec !== "object" || Array.isArray(parsedRec)) {
        throw new FiMcpError(
          "FI_MCP_ARTIFACT_CORRUPT",
          `Corrupt audit_receipt.json at ${job.receipt_path}: root must be a JSON object`,
        );
      }
      const rec = parsedRec as {
        verdict?: Record<string, unknown>;
        atomicBugs?: ReadonlyArray<Record<string, unknown>>;
      };
      receiptSummary = rec.verdict ?? null;
      if (includeBugs && Array.isArray(rec.atomicBugs)) {
        for (const b of rec.atomicBugs.slice(0, 50)) {
          bugs.push({
            bugId: b.bugId,
            slug: b.slug,
            severity: b.severity,
            category: b.category,
            filePath: b.filePath,
            lineStart: b.lineStart,
            jeslCardPath: b.jeslCardPath,
            companionMdPath: b.companionMdPath,
          });
        }
      }
    }

    const logTail = [
      readTail(Path.join(job.out_dir, "mcp_job_stderr.log"), 600),
      readTail(Path.join(job.out_dir, "mcp_job_stdout.log"), 600),
    ]
      .filter(Boolean)
      .join("\n---\n");

    return {
      job,
      pid_alive: pidAlive,
      report_path: reportPath,
      events,
      pushes,
      receipt_summary: receiptSummary,
      bugs,
      log_tail: logTail,
      legacy_migration_warning: this.store.getLegacyMigrationWarning(),
      artifact_uris: uris,
    };
  }

  async shutdownAll(): Promise<void> {
    const handles = [...this.active.values()];
    this.active.clear();
    if (handles.length > 0) {
      await Promise.all(
        handles.map(async (handle) => {
          handle.markAborted();
          handle.watchdog.dispose();
          await this.store.appendEventAsync(
            handle.runId,
            "TIMEOUT",
            `Server shutdown terminating PGID=${handle.pid} (grace=${REAP_SIGKILL_GRACE_MS}ms)`,
          );
          try {
            await this.store.updateJobAsync(handle.runId, {
              status: "TIMEOUT",
              error_token: "FI_MCP_TIMEOUT_EXCEEDED",
            });
          } catch (err) {
            process.stderr.write(`[fractal-intel-mcp] shutdown DB update warning: ${String(err)}\n`);
          }
          await terminateProcessGroupCleanly(handle.proc, REAP_SIGKILL_GRACE_MS, true);
          await handle.completion.catch((err) => {
            process.stderr.write(`[fractal-intel-mcp] shutdown completion warning (${handle.runId}): ${String(err)}\n`);
          });
        }),
      );
    }
    if (this.pendingEvents.size > 0) {
      await Promise.allSettled([...this.pendingEvents]);
    }
  }

  private buildBrainChildEnv(): Record<string, string | undefined> {
    const extraPathDirs = [Path.dirname(this.paths.acpBin), Path.dirname(this.paths.ripwireBin)].filter(
      (dir) => dir && dir !== "." && Fs.existsSync(dir),
    );
    const existingPath = process.env.PATH ?? "";
    const mergedPath = [...new Set([...extraPathDirs, ...existingPath.split(":").filter(Boolean)])].join(":");
    return {
      ...process.env,
      PATH: mergedPath,
      FASB_RIPWIRE_BIN: this.paths.ripwireBin,
      FASB_AU_JESL_DIR: Path.join(this.paths.auKnowledgeGraphsDir, "JESL", "graph", "cards"),
      FASB_AU_MPSE_DIR: Path.join(this.paths.auKnowledgeGraphsDir, "MPSE"),
      FISB_RIPWIRE_BIN: this.paths.ripwireBin,
      FISB_AU_DIR: this.paths.auKnowledgeGraphsDir,
      FISB_AU_GRAPH_DIR: Path.join(this.paths.auKnowledgeGraphsDir, "Fractal_Intelligence_Core"),
      FISB_AU_JESL_DIR: Path.join(this.paths.auKnowledgeGraphsDir, "JESL", "graph", "cards"),
      FISB_AU_MPSE_DIR: Path.join(this.paths.auKnowledgeGraphsDir, "MPSE"),
      FISB_SEMANTICA_DIR: this.paths.semanticaDir,
      FISB_SEMANTICA_ROOT: this.paths.semanticaDir,
    };
  }

  async runFasbTriage(params: {
    readonly target: string;
    readonly spec?: string;
    readonly prompt?: string;
    readonly ship?: string;
    readonly out?: string;
    readonly distill_fresh?: boolean;
    readonly ephemeral?: boolean;
    readonly timeout_sec?: number;
  }): Promise<{ ok: boolean; errorToken: string | null; data: Record<string, unknown>; artifactUris: string[] }> {
    const bin = this.assertBinary("fasb");
    const safeTarget = assertSafePath(params.target, "target", { mustExist: true });
    const outDir = params.out
      ? assertSafePath(params.out, "out", {
          mustExist: false,
          forbidYaml: true,
          forbidWriteToProtectedRoots: true,
          protectedWritePrefixes: [
            ...new Set([
              this.paths.auKnowledgeGraphsDir,
              this.paths.semanticaDir,
              this.paths.facRoot,
              ...getDefaultProtectedWriteRoots(),
            ]),
          ],
        })
      : Path.join(this.paths.artifactsDir, `triage-fasb-${Date.now()}-${Crypto.randomBytes(2).toString("hex")}`);
    Fs.mkdirSync(outDir, { recursive: true });
    const argv = [bin, "triage", safeTarget, "--out", outDir, "--ndjson"];
    if (params.spec) argv.push("--spec", assertSafePath(params.spec, "spec", { mustExist: true }));
    if (params.prompt) argv.push("--prompt", assertSafePath(params.prompt, "prompt", { mustExist: true }));
    if (params.ship) argv.push("--ship", assertSafePath(params.ship, "ship", { mustExist: true }));
    if (params.distill_fresh) argv.push("--distill-fresh");
    if (params.ephemeral) argv.push("--ephemeral");
    const idleMs = params.timeout_sec ? Math.max(10, Math.min(600, params.timeout_sec)) * 1000 : TRIAGE_TOOL_TIMEOUT_MS;
    const res = await runPipedCommand(argv, {
      idleMs,
      env: this.buildBrainChildEnv(),
    });
    if (res.timedOut) {
      throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `${res.errorCode ?? "STREAM_IDLE_STALL_DETECTED"}: fasb triage idle > ${idleMs}ms`);
    }
    if (res.stdoutTruncated || res.errorCode === "FTA_BRIDGE_STREAM_OVERFLOW") {
      throw new FiMcpError("FTA_BRIDGE_STREAM_OVERFLOW", "fasb triage stdout exceeded 1 MiB cumulative cap");
    }
    if (res.errorCode === "FTA_BRIDGE_STREAM_ERROR") {
      throw new FiMcpError("FTA_BRIDGE_STREAM_ERROR", "fasb triage stream read failed");
    }
    const parsed = parseStrictJsonOrNdjson(res.stdout);
    const cards = Array.isArray(parsed?.cards)
      ? (parsed.cards as Array<Record<string, unknown>>)
      : Array.isArray(parsed?.triaged)
        ? (parsed.triaged as Array<Record<string, unknown>>)
        : [];
    const floorBreach = cards.find(
      (c) =>
        typeof c.sopkProbViolation === "number" &&
        c.sopkProbViolation >= SOPK_RED_FLAG_FLOOR &&
        String(c.triageLane ?? "").toUpperCase() === "CLEAN",
    );
    if (floorBreach) {
      throw new FiMcpError(
        "FI_MCP_SOPK_FLOOR_VIOLATION",
        `Triage card ${String(floorBreach.cardId ?? "?")} has probViolation=${String(floorBreach.sopkProbViolation)} >= SOPK_RED_FLAG_FLOOR (${SOPK_RED_FLAG_FLOOR}) but lane=CLEAN`,
      );
    }
    const structuredErr = String(parsed?.errorCode ?? parsed?.code ?? "");
    const ok = res.exitCode === 0 && parsed !== null && parsed.ok === true;
    const errorToken = ok
      ? null
      : structuredErr.includes("SYSTEMONE") || res.stderr.includes("SYSTEMONE")
        ? "FI_MCP_SYSTEMONE_UNAVAILABLE"
        : structuredErr.length > 0
          ? structuredErr
          : "FASB_TRIAGE_FAILED";
    return {
      ok,
      errorToken,
      data: parsed ?? { raw_stdout: res.stdout.slice(0, 1200), raw_stderr: res.stderr.slice(0, 1200), exit_code: res.exitCode },
      artifactUris: [toFileUri(outDir)],
    };
  }

  async runFasbBlast(params: {
    readonly audit_dir: string;
    readonly mode?: "blast" | "inspect";
  }): Promise<{ ok: boolean; errorToken: string | null; data: Record<string, unknown>; artifactUris: string[] }> {
    const bin = this.assertBinary("fasb");
    const safeDir = assertSafePath(params.audit_dir, "audit_dir", { mustExist: true });
    const mode = params.mode ?? "blast";
    const receiptFile = Path.join(safeDir, "audit_receipt.json");
    if (!Fs.existsSync(receiptFile)) {
      throw new FiMcpError("FI_MCP_ARTIFACT_CORRUPT", `Missing required audit_receipt.json at ${receiptFile}`);
    }
    try {
      const parsedReceipt = JSON.parse(Fs.readFileSync(receiptFile, "utf8")) as unknown;
      if (!parsedReceipt || typeof parsedReceipt !== "object" || Array.isArray(parsedReceipt)) {
        throw new Error("audit_receipt.json root must be a JSON object");
      }
    } catch (err) {
      throw new FiMcpError(
        "FI_MCP_ARTIFACT_CORRUPT",
        `Corrupt audit_receipt.json at ${receiptFile}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
    const expectedFile = mode === "inspect" ? receiptFile : Path.join(safeDir, "graphify_bugs.json");
    if (!Fs.existsSync(expectedFile)) {
      throw new FiMcpError("FI_MCP_ARTIFACT_CORRUPT", `Missing required artifact ${expectedFile}`);
    }
    const res = await runPipedCommand([bin, mode, safeDir], {
      idleMs: 15_000,
      env: this.buildBrainChildEnv(),
    });
    if (res.timedOut) {
      throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `${res.errorCode ?? "STREAM_IDLE_STALL_DETECTED"}: fasb ${mode} stalled`);
    }
    if (res.stdoutTruncated || res.errorCode === "FTA_BRIDGE_STREAM_OVERFLOW") {
      throw new FiMcpError("FTA_BRIDGE_STREAM_OVERFLOW", `fasb ${mode} stdout exceeded 1 MiB cumulative cap`);
    }
    if (res.errorCode === "FTA_BRIDGE_STREAM_ERROR") {
      throw new FiMcpError("FTA_BRIDGE_STREAM_ERROR", `fasb ${mode} stream read failed`);
    }
    const parsed = parseStrictJsonOrNdjson(res.stdout);
    if (!parsed) {
      throw new FiMcpError("FI_MCP_ARTIFACT_CORRUPT", `fasb ${mode} produced non-JSON: ${res.stderr.trim() || res.stdout.slice(0, 200)}`);
    }
    const hasValidBlockedVerdict =
      res.exitCode === 2 &&
      parsed.verdict !== null &&
      typeof parsed.verdict === "object" &&
      typeof (parsed.verdict as Record<string, unknown>).status === "string";
    let ok = res.exitCode === 0 || hasValidBlockedVerdict;
    let errorToken: string | null = ok ? null : String(parsed.errorCode ?? "FASB_INSPECT_BLOCKED");
    const enrichedData: Record<string, unknown> = { ...parsed };
    if (mode === "blast") {
      const seedCount = typeof parsed.seedCount === "number" ? parsed.seedCount : 0;
      const agg =
        parsed.aggregate && typeof parsed.aggregate === "object" && !Array.isArray(parsed.aggregate)
          ? (parsed.aggregate as Record<string, unknown>)
          : null;
      const totalImpacted = typeof agg?.totalImpacted === "number" ? agg.totalImpacted : 0;
      enrichedData.exercised_graph_propagation = seedCount > 0 && totalImpacted > 0;
      if (seedCount === 0 || totalImpacted === 0) {
        enrichedData.empty_seed_theater = true;
        enrichedData.empty_seed_warning =
          `FI_MCP_EMPTY_SEED_BLAST: seedCount=${seedCount}, totalImpacted=${totalImpacted} (BFS did not exercise real graph propagation)`;
        ok = false;
        errorToken = "FI_MCP_EMPTY_SEED_BLAST";
      }
    }
    return {
      ok,
      errorToken,
      data: enrichedData,
      artifactUris: [toFileUri(expectedFile)],
    };
  }

  async runFisbTriage(params: {
    readonly target: string;
    readonly spec?: string;
    readonly prompt?: string;
    readonly ship?: string;
    readonly transcript?: string;
    readonly project?: string;
    readonly distill_fresh?: boolean;
    readonly ephemeral?: boolean;
    readonly timeout_sec?: number;
  }): Promise<{ ok: boolean; errorToken: string | null; data: Record<string, unknown> }> {
    const bin = this.assertBinary("fisb");
    const safeTarget = assertSafePath(params.target, "target", { mustExist: true });
    const argv = [bin, "triage", safeTarget, "--ndjson"];
    if (params.spec) argv.push("--spec", assertSafePath(params.spec, "spec", { mustExist: true }));
    if (params.prompt) argv.push("--prompt", assertSafePath(params.prompt, "prompt", { mustExist: true }));
    if (params.ship) argv.push("--ship", assertSafePath(params.ship, "ship", { mustExist: true }));
    if (params.transcript) argv.push("--transcript", assertSafePath(params.transcript, "transcript", { mustExist: true }));
    if (params.project) argv.push("--project", assertProjectSlug(params.project));
    if (params.distill_fresh) argv.push("--distill-fresh");
    if (params.ephemeral) argv.push("--ephemeral");
    const idleMs = params.timeout_sec ? Math.max(10, Math.min(600, params.timeout_sec)) * 1000 : TRIAGE_TOOL_TIMEOUT_MS;
    const res = await runPipedCommand(argv, {
      idleMs,
      env: this.buildBrainChildEnv(),
    });
    if (res.timedOut) {
      throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `${res.errorCode ?? "STREAM_IDLE_STALL_DETECTED"}: fisb triage idle > ${idleMs}ms`);
    }
    if (res.stdoutTruncated || res.errorCode === "FTA_BRIDGE_STREAM_OVERFLOW") {
      throw new FiMcpError("FTA_BRIDGE_STREAM_OVERFLOW", "fisb triage stdout exceeded 1 MiB cumulative cap");
    }
    if (res.errorCode === "FTA_BRIDGE_STREAM_ERROR") {
      throw new FiMcpError("FTA_BRIDGE_STREAM_ERROR", "fisb triage stream read failed");
    }
    const parsed = parseStrictJsonOrNdjson(res.stdout);
    const cards = Array.isArray(parsed?.cards)
      ? (parsed.cards as Array<Record<string, unknown>>)
      : Array.isArray(parsed?.triaged)
        ? (parsed.triaged as Array<Record<string, unknown>>)
        : [];
    const floorBreach = cards.find(
      (c) =>
        typeof c.sopkProbViolation === "number" &&
        c.sopkProbViolation >= SOPK_RED_FLAG_FLOOR &&
        String(c.triageLane ?? "").toUpperCase() === "CLEAN",
    );
    if (floorBreach) {
      throw new FiMcpError(
        "FI_MCP_SOPK_FLOOR_VIOLATION",
        `FISB triage card ${String(floorBreach.cardId ?? "?")} has probViolation=${String(floorBreach.sopkProbViolation)} >= SOPK_RED_FLAG_FLOOR (${SOPK_RED_FLAG_FLOOR}) but lane=CLEAN`,
      );
    }
    const structuredErr = String(parsed?.errorCode ?? parsed?.code ?? "");
    const ok = res.exitCode === 0 && parsed !== null && parsed.ok !== false;
    const errText = res.stderr.trim();
    const errorToken = ok
      ? null
      : structuredErr.includes("AU_SUBSTRATE_ZERO") || errText.includes("AU_SUBSTRATE_ZERO")
        ? "FI_MCP_AU_ZERO_RESULTS"
        : structuredErr.includes("SYSTEMONE") || errText.includes("SYSTEMONE")
          ? "FI_MCP_SYSTEMONE_UNAVAILABLE"
          : structuredErr.length > 0
            ? structuredErr
            : "FISB_TRIAGE_FAILED";
    return {
      ok,
      errorToken,
      data: parsed ?? { raw_stdout: res.stdout.slice(0, 1200), raw_stderr: errText.slice(0, 1200), exit_code: res.exitCode },
    };
  }

  async runFisbDrift(params: {
    readonly project: string;
    readonly timeout_sec?: number;
  }): Promise<{ ok: boolean; errorToken: string | null; data: Record<string, unknown> }> {
    const bin = this.assertBinary("fisb");
    const slug = assertProjectSlug(params.project);
    const projDir = Path.join(this.paths.semanticaDir, slug);
    if (!Fs.existsSync(projDir)) {
      throw new FiMcpError("FI_MCP_PROJECT_NOT_FOUND", `Semantica project '${slug}' not found under ${this.paths.semanticaDir}`);
    }
    const idleMs = params.timeout_sec ? Math.max(10, Math.min(600, params.timeout_sec)) * 1000 : TRIAGE_TOOL_TIMEOUT_MS;
    const res = await runPipedCommand([bin, "drift", "--project", slug, "--json"], {
      idleMs,
      env: this.buildBrainChildEnv(),
    });
    if (res.timedOut) {
      throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `${res.errorCode ?? "STREAM_IDLE_STALL_DETECTED"}: fisb drift idle > ${idleMs}ms`);
    }
    if (res.stdoutTruncated || res.errorCode === "FTA_BRIDGE_STREAM_OVERFLOW") {
      throw new FiMcpError("FTA_BRIDGE_STREAM_OVERFLOW", "fisb drift stdout exceeded 1 MiB cumulative cap");
    }
    if (res.errorCode === "FTA_BRIDGE_STREAM_ERROR") {
      throw new FiMcpError("FTA_BRIDGE_STREAM_ERROR", "fisb drift stream read failed");
    }
    const parsed = parseStrictJsonOrNdjson(res.stdout);
    const ok = res.exitCode === 0 && parsed !== null && parsed.ok !== false;
    const driftErr = String(parsed?.errorCode ?? parsed?.code ?? "");
    const driftErrText = `${driftErr}\n${res.stderr}`;
    const driftToken = ok
      ? null
      : driftErrText.includes("AU_SUBSTRATE_ZERO")
        ? "FI_MCP_AU_ZERO_RESULTS"
        : driftErrText.includes("SYSTEMONE")
          ? "FI_MCP_SYSTEMONE_UNAVAILABLE"
          : res.stderr.includes("SEMANTICA_UNAVAILABLE")
            ? "FI_MCP_PROJECT_NOT_FOUND"
            : "FISB_DRIFT_DETECTED";
    return {
      ok,
      errorToken: driftToken,
      data: parsed ?? { raw_stdout: res.stdout.slice(0, 1200), raw_stderr: res.stderr.slice(0, 1200), exit_code: res.exitCode },
    };
  }

  async runFisbSealCheck(params: {
    readonly project: string;
    readonly candidate_json: string;
    readonly timeout_sec?: number;
  }): Promise<{ ok: boolean; errorToken: string | null; data: Record<string, unknown> }> {
    const bin = this.assertBinary("fisb");
    const slug = assertProjectSlug(params.project);
    const trimmed = params.candidate_json.trim();
    const isInline = trimmed.startsWith("{") || trimmed.startsWith("[");
    const candidateArg = isInline
      ? trimmed
      : assertSafePath(trimmed, "candidate_json", { mustExist: true });
    const idleMs = params.timeout_sec
      ? Math.max(10, Math.min(300, params.timeout_sec)) * 1000
      : SEAL_CHECK_TOOL_TIMEOUT_MS;
    const res = await runPipedCommand([bin, "seal-check", "--project", slug, "--candidate", candidateArg, "--json"], {
      idleMs,
      env: this.buildBrainChildEnv(),
    });
    if (res.timedOut) {
      throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `${res.errorCode ?? "STREAM_IDLE_STALL_DETECTED"}: fisb seal-check idle > ${idleMs}ms`);
    }
    if (res.stdoutTruncated || res.errorCode === "FTA_BRIDGE_STREAM_OVERFLOW") {
      throw new FiMcpError("FTA_BRIDGE_STREAM_OVERFLOW", "fisb seal-check stdout exceeded 1 MiB cumulative cap");
    }
    if (res.errorCode === "FTA_BRIDGE_STREAM_ERROR") {
      throw new FiMcpError("FTA_BRIDGE_STREAM_ERROR", "fisb seal-check stream read failed");
    }
    const parsed = parseStrictJsonOrNdjson(res.stdout);
    const ok = res.exitCode === 0 && parsed?.status === "SEAL_GROUNDING_PASS";
    const sealErr = String(parsed?.errorCode ?? parsed?.code ?? "");
    const sealErrText = `${sealErr}\n${res.stderr}`;
    const sealToken = ok
      ? null
      : sealErrText.includes("AU_SUBSTRATE_ZERO")
        ? "FI_MCP_AU_ZERO_RESULTS"
        : sealErrText.includes("SYSTEMONE")
          ? "FI_MCP_SYSTEMONE_UNAVAILABLE"
          : String(parsed?.status ?? "FISB_SLOP_SEAL_BLOCKED");
    return {
      ok,
      errorToken: sealToken,
      data: parsed ?? { raw_stdout: res.stdout.slice(0, 1200), raw_stderr: res.stderr.slice(0, 1200), exit_code: res.exitCode },
    };
  }
}
