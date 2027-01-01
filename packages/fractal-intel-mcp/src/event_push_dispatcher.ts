/**
 * event_push_dispatcher.ts — Coalesced Event-Driven Wake Push Dispatcher (D4.2).
 *
 * Dispatches batch notification messages through the configured wake CLI path
 * (`params.intercomCliPath` via async `runPipedCommand`, piped stdio, 15s idle
 * watchdog, strict FD-1 isolation, zero Bun.sleepSync, zero silent swallows).
 *
 * Cadence:
 *   - "final" (default): 1 push (`FINAL_VERDICT_S2_S3`) on audit completion.
 *   - "macro_phase": up to 2 coalesced pushes (`MACRO_TRIAGE_S0_S1`, `FINAL_VERDICT_S2_S3`).
 *   - Zero heartbeat frames ever dispatched.
 */

import * as Fs from "node:fs";
import { runPipedCommand } from "./fta_fia_bridge";
import type {
  FiJobPushBatchKind,
  FiJobPushNotifyMode,
  FiJobPushRow,
  FiJobPushStatus,
  JobStore,
} from "./job_store";

export type PushBatchKind = FiJobPushBatchKind;
export type PushNotifyMode = FiJobPushNotifyMode;

export const EVENT_PUSH_TIMEOUT_MS = 15_000;
export const MAX_PUSH_BODY_CHARS = 6_000;
export const FI_MCP_EVENT_PUSH_FAILED = "FI_MCP_EVENT_PUSH_FAILED" as const;

export interface MacroTriagePushSummary {
  readonly runId: string;
  readonly tool: string;
  readonly target: string;
  readonly coveredFiles: number | null;
  readonly totalProdFiles: number | null;
  readonly astCandidates: number | null;
  readonly cardsCount: number | null;
  readonly redFlagCount: number | null;
  readonly warningCount: number | null;
  readonly cleanCount: number | null;
  readonly stage0CacheStatus: string | null;
}

export interface FinalBugCompact {
  readonly filePath: string;
  readonly lineStart: number | null;
  readonly category: string;
  readonly severity: string;
  readonly slug: string;
}

export interface FinalVerdictPushSummary {
  readonly runId: string;
  readonly tool: string;
  readonly target: string;
  readonly status: string;
  readonly verdictStatus: string | null;
  readonly exitCode: number | null;
  readonly matrixScore: string | null;
  readonly atomicBugCount: number | null;
  readonly hardVetoes: ReadonlyArray<string>;
  readonly topBugs: ReadonlyArray<FinalBugCompact>;
  readonly stage0CacheStatus: string | null;
  readonly reportPath: string | null;
  readonly receiptPath: string | null;
  readonly errorToken: string | null;
}

export interface DispatchJobPushParams {
  readonly store: JobStore;
  readonly intercomCliPath: string;
  readonly pythonBin: string;
  readonly runId: string;
  readonly notifySession: string;
  readonly notifyMode: PushNotifyMode;
  readonly batchKind: PushBatchKind;
  readonly macroSummary?: MacroTriagePushSummary;
  readonly finalSummary?: FinalVerdictPushSummary;
}

export interface DispatchJobPushResult {
  readonly ok: boolean;
  readonly skipped: boolean;
  readonly status: FiJobPushStatus;
  readonly msgId: string;
  readonly wakeOk: boolean;
  readonly wakeLatencyMs: number;
  readonly errorToken: string | null;
  readonly errorDetail: string | null;
  readonly record: FiJobPushRow | null;
}

const inFlightPushes = new Map<string, Promise<DispatchJobPushResult>>();

function truncateBody(raw: string, cap = MAX_PUSH_BODY_CHARS): string {
  if (raw.length <= cap) return raw;
  const suffix = "\n...(truncated to 6000 chars; inspect audit_receipt.json for full details)";
  return `${raw.slice(0, Math.max(0, cap - suffix.length))}${suffix}`;
}

function fmtNumOrNa(v: number | null): string {
  return typeof v === "number" && Number.isFinite(v) ? String(v) : "n/a";
}

function formatMacroTriageBody(s: MacroTriagePushSummary): string {
  const lines: string[] = [
    "### Fractal Intel Macro Phase Complete — `S0+S1 Triage`",
    `- **run_id:** \`${s.runId}\``,
    `- **tool:** \`${s.tool}\``,
    `- **target:** \`${s.target}\``,
    `- **AST coverage:** \`${fmtNumOrNa(s.coveredFiles)}/${fmtNumOrNa(s.totalProdFiles)}\` (candidates: \`${fmtNumOrNa(s.astCandidates)}\`)`,
    `- **Stage-1 cards:** total=\`${fmtNumOrNa(s.cardsCount)}\` | RED_FLAG=\`${fmtNumOrNa(s.redFlagCount)}\` | WARNING=\`${fmtNumOrNa(s.warningCount)}\` | CLEAN=\`${fmtNumOrNa(s.cleanCount)}\``,
  ];
  if (s.stage0CacheStatus) {
    lines.push(`- **Stage-0 Merkle cache:** \`${s.stage0CacheStatus}\``);
  }
  lines.push(
    "",
    "Stage-2 Thanatos and Stage-3 FCP are running; one `FINAL_VERDICT_S2_S3` notification will follow on completion.",
  );
  return truncateBody(lines.join("\n"));
}

function formatFinalVerdictBody(s: FinalVerdictPushSummary): string {
  const lines: string[] = [
    `### Fractal Intel Audit Complete — \`${s.verdictStatus ?? s.status}\``,
    `- **run_id:** \`${s.runId}\``,
    `- **tool:** \`${s.tool}\``,
    `- **target:** \`${s.target}\``,
    `- **status:** \`${s.status}\` | **verdict_status:** \`${s.verdictStatus ?? "n/a"}\` | **exit_code:** \`${fmtNumOrNa(s.exitCode)}\``,
    `- **matrix_score:** \`${s.matrixScore ?? "n/a"}\` | **atomic_bug_count:** \`${fmtNumOrNa(s.atomicBugCount)}\``,
    `- **hardVetoes:** ${s.hardVetoes.length > 0 ? s.hardVetoes.map((v) => `\`${v}\``).join(", ") : "`[]`"}`,
  ];
  if (s.errorToken) {
    lines.push(`- **error_token:** \`${s.errorToken}\``);
  }
  if (s.stage0CacheStatus) {
    lines.push(`- **stage0Merkle.cacheStatus:** \`${s.stage0CacheStatus}\``);
  }
  if (s.reportPath) {
    lines.push(`- **report_path:** \`${s.reportPath}\``);
  }
  if (s.receiptPath) {
    lines.push(`- **receipt_path:** \`${s.receiptPath}\``);
  }
  if (s.topBugs.length > 0) {
    lines.push("", "**Top Atomic Bugs (up to 8):**");
    for (const bug of s.topBugs.slice(0, 8)) {
      const loc = bug.lineStart !== null ? `${bug.filePath}:${bug.lineStart}` : bug.filePath;
      lines.push(`- [${bug.severity}] \`${loc}\` — \`${bug.category}\` (${bug.slug})`);
    }
  }
  return truncateBody(lines.join("\n"));
}

function buildSubject(batchKind: PushBatchKind, tool: string, runId: string, verdict?: string | null): string {
  if (batchKind === "MACRO_TRIAGE_S0_S1") {
    return `[${tool}] S0+S1 Triage Ready (${runId})`;
  }
  return `[${tool}] Final Verdict: ${verdict ?? "DONE"} (${runId})`;
}

async function persistPushOutcome(params: {
  readonly store: JobStore;
  readonly runId: string;
  readonly batchKind: PushBatchKind;
  readonly notifySession: string;
  readonly notifyMode: PushNotifyMode;
  readonly msgId: string;
  readonly status: FiJobPushStatus;
  readonly wakeOk: boolean;
  readonly wakeLatencyMs: number;
  readonly errorToken: string | null;
  readonly errorDetail: string | null;
}): Promise<DispatchJobPushResult> {
  const safeDetail = params.errorDetail ? params.errorDetail.slice(0, 1024) : null;
  let storedRow: FiJobPushRow | null = null;
  let inserted = false;
  try {
    const res = await params.store.recordJobPushAsync({
      run_id: params.runId,
      batch_kind: params.batchKind,
      notify_session: params.notifySession,
      notify_mode: params.notifyMode,
      msg_id: params.msgId,
      status: params.status,
      wake_ok: params.wakeOk ? 1 : 0,
      wake_latency_ms: params.wakeLatencyMs,
      error_token: params.errorToken,
      error_detail: safeDetail,
    });
    storedRow = res.row;
    inserted = res.inserted;
    if (inserted) {
      const evStage = params.status === "DELIVERED" ? "PUSH_DELIVERED" : "PUSH_FAILED";
      const evMsg =
        params.status === "DELIVERED"
          ? `batch=${params.batchKind} msg_id=${params.msgId} to=${params.notifySession} latency_ms=${params.wakeLatencyMs}`
          : `${FI_MCP_EVENT_PUSH_FAILED}: batch=${params.batchKind} msg_id=${params.msgId} to=${params.notifySession} detail=${safeDetail ?? "unknown"}`;
      await params.store.appendEventAsync(params.runId, evStage, evMsg);
    }
  } catch (dbErr) {
    process.stderr.write(
      `[event_push_dispatcher] ${FI_MCP_EVENT_PUSH_FAILED} DB persist error (${params.runId}/${params.batchKind}): ${String(dbErr)}\n`,
    );
  }
  return {
    ok: params.status === "DELIVERED",
    skipped: !inserted && storedRow !== null,
    status: storedRow?.status ?? params.status,
    msgId: params.msgId,
    wakeOk: storedRow ? storedRow.wake_ok === 1 : params.wakeOk,
    wakeLatencyMs: storedRow?.wake_latency_ms ?? params.wakeLatencyMs,
    errorToken: storedRow ? storedRow.error_token : params.errorToken,
    errorDetail: storedRow ? storedRow.error_detail : safeDetail,
    record: storedRow,
  };
}

async function dispatchJobPushInner(params: DispatchJobPushParams): Promise<DispatchJobPushResult> {
  const notifySession = params.notifySession.trim();
  const msgId = `fi-push:${params.runId}:${params.batchKind}`;

  if (!notifySession) {
    return {
      ok: false,
      skipped: true,
      status: "FAILED",
      msgId,
      wakeOk: false,
      wakeLatencyMs: 0,
      errorToken: FI_MCP_EVENT_PUSH_FAILED,
      errorDetail: "notify_session must be non-empty",
      record: null,
    };
  }

  // Idempotency guard backed by SQLite PRIMARY KEY (run_id, batch_kind).
  const existing = params.store.getJobPush(params.runId, params.batchKind);
  if (existing) {
    return {
      ok: existing.status === "DELIVERED",
      skipped: true,
      status: existing.status,
      msgId: existing.msg_id,
      wakeOk: existing.wake_ok === 1,
      wakeLatencyMs: existing.wake_latency_ms,
      errorToken: existing.error_token,
      errorDetail: existing.error_detail,
      record: existing,
    };
  }

  const cliPath = params.intercomCliPath.trim();
  if (!cliPath || !Fs.existsSync(cliPath)) {
    const detail = `Notification CLI not found at '${cliPath || "(empty)"}'`;
    process.stderr.write(`[event_push_dispatcher] ${FI_MCP_EVENT_PUSH_FAILED}: ${detail}\n`);
    return persistPushOutcome({
      store: params.store,
      runId: params.runId,
      batchKind: params.batchKind,
      notifySession,
      notifyMode: params.notifyMode,
      msgId,
      status: "FAILED",
      wakeOk: false,
      wakeLatencyMs: 0,
      errorToken: FI_MCP_EVENT_PUSH_FAILED,
      errorDetail: detail,
    });
  }

  let subject: string;
  let body: string;
  if (params.batchKind === "MACRO_TRIAGE_S0_S1") {
    const s = params.macroSummary ?? {
      runId: params.runId,
      tool: "fractal-intel-mcp",
      target: "unknown",
      coveredFiles: null,
      totalProdFiles: null,
      astCandidates: null,
      cardsCount: null,
      redFlagCount: null,
      warningCount: null,
      cleanCount: null,
      stage0CacheStatus: null,
    };
    subject = buildSubject(params.batchKind, s.tool, s.runId);
    body = formatMacroTriageBody(s);
  } else {
    const s = params.finalSummary ?? {
      runId: params.runId,
      tool: "fractal-intel-mcp",
      target: "unknown",
      status: "DONE",
      verdictStatus: null,
      exitCode: null,
      matrixScore: null,
      atomicBugCount: null,
      hardVetoes: [],
      topBugs: [],
      stage0CacheStatus: null,
      reportPath: null,
      receiptPath: null,
      errorToken: null,
    };
    subject = buildSubject(params.batchKind, s.tool, s.runId, s.verdictStatus ?? s.status);
    body = formatFinalVerdictBody(s);
  }

  const pythonBin = params.pythonBin.trim() || "/usr/bin/python3";
  const argv: ReadonlyArray<string> = [
    pythonBin,
    cliPath,
    "send",
    "--from",
    "fractal-intel-mcp",
    "--to",
    notifySession,
    "--subject",
    subject,
    "--body",
    body,
    "--msg-id",
    msgId,
    "--sender-role",
    "tool_daemon",
    "--recipient-role",
    "peer_recipient",
  ];

  const t0 = performance.now();
  let execResult: Awaited<ReturnType<typeof runPipedCommand>>;
  try {
    execResult = await runPipedCommand(argv, {
      idleMs: EVENT_PUSH_TIMEOUT_MS,
      maxOutputChars: 65_536,
    });
  } catch (spawnErr) {
    const latencyMs = Math.max(0, Math.round(performance.now() - t0));
    const detail = `Notification CLI spawn error: ${spawnErr instanceof Error ? spawnErr.message : String(spawnErr)}`;
    process.stderr.write(`[event_push_dispatcher] ${FI_MCP_EVENT_PUSH_FAILED}: ${detail}\n`);
    return persistPushOutcome({
      store: params.store,
      runId: params.runId,
      batchKind: params.batchKind,
      notifySession,
      notifyMode: params.notifyMode,
      msgId,
      status: "FAILED",
      wakeOk: false,
      wakeLatencyMs: latencyMs,
      errorToken: FI_MCP_EVENT_PUSH_FAILED,
      errorDetail: detail,
    });
  }
  const latencyMs = Math.max(0, Math.round(performance.now() - t0));

  if (execResult.timedOut) {
    const detail = `${execResult.errorCode ?? "IDLE_STALL"}: Notification CLI idle > ${EVENT_PUSH_TIMEOUT_MS}ms`;
    process.stderr.write(`[event_push_dispatcher] ${FI_MCP_EVENT_PUSH_FAILED}: ${detail}\n`);
    return persistPushOutcome({
      store: params.store,
      runId: params.runId,
      batchKind: params.batchKind,
      notifySession,
      notifyMode: params.notifyMode,
      msgId,
      status: "FAILED",
      wakeOk: false,
      wakeLatencyMs: latencyMs,
      errorToken: FI_MCP_EVENT_PUSH_FAILED,
      errorDetail: detail,
    });
  }

  if (execResult.exitCode !== 0) {
    const stderrSnippet = execResult.stderr.trim().slice(0, 400);
    const stdoutSnippet = execResult.stdout.trim().slice(0, 400);
    const detail = `exit=${execResult.exitCode} stderr=${stderrSnippet || "(empty)"} stdout=${stdoutSnippet || "(empty)"}`;
    process.stderr.write(`[event_push_dispatcher] ${FI_MCP_EVENT_PUSH_FAILED}: ${detail}\n`);
    return persistPushOutcome({
      store: params.store,
      runId: params.runId,
      batchKind: params.batchKind,
      notifySession,
      notifyMode: params.notifyMode,
      msgId,
      status: "FAILED",
      wakeOk: false,
      wakeLatencyMs: latencyMs,
      errorToken: FI_MCP_EVENT_PUSH_FAILED,
      errorDetail: detail,
    });
  }

  let parsed: Record<string, unknown> | null = null;
  try {
    const raw: unknown = JSON.parse(execResult.stdout.trim());
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      parsed = raw as Record<string, unknown>;
    }
  } catch (parseErr) {
    const detail = `Invalid JSON from notification CLI: ${parseErr instanceof Error ? parseErr.message : String(parseErr)} stdout=${execResult.stdout.trim().slice(0, 240)}`;
    process.stderr.write(`[event_push_dispatcher] ${FI_MCP_EVENT_PUSH_FAILED}: ${detail}\n`);
    return persistPushOutcome({
      store: params.store,
      runId: params.runId,
      batchKind: params.batchKind,
      notifySession,
      notifyMode: params.notifyMode,
      msgId,
      status: "FAILED",
      wakeOk: false,
      wakeLatencyMs: latencyMs,
      errorToken: FI_MCP_EVENT_PUSH_FAILED,
      errorDetail: detail,
    });
  }

  if (!parsed || parsed.ok !== true) {
    const detail = `Notification CLI returned ok!==true: ${execResult.stdout.trim().slice(0, 400)}`;
    process.stderr.write(`[event_push_dispatcher] ${FI_MCP_EVENT_PUSH_FAILED}: ${detail}\n`);
    return persistPushOutcome({
      store: params.store,
      runId: params.runId,
      batchKind: params.batchKind,
      notifySession,
      notifyMode: params.notifyMode,
      msgId,
      status: "FAILED",
      wakeOk: false,
      wakeLatencyMs: latencyMs,
      errorToken: FI_MCP_EVENT_PUSH_FAILED,
      errorDetail: detail,
    });
  }

  return persistPushOutcome({
    store: params.store,
    runId: params.runId,
    batchKind: params.batchKind,
    notifySession,
    notifyMode: params.notifyMode,
    msgId,
    status: "DELIVERED",
    wakeOk: true,
    wakeLatencyMs: latencyMs,
    errorToken: null,
    errorDetail: null,
  });
}

export async function dispatchJobPush(params: DispatchJobPushParams): Promise<DispatchJobPushResult> {
  const flightKey = `${params.store.dbPath}::${params.runId}::${params.batchKind}`;
  const inFlight = inFlightPushes.get(flightKey);
  if (inFlight) {
    const first = await inFlight;
    return { ...first, skipped: true };
  }
  const p = dispatchJobPushInner(params).finally(() => {
    inFlightPushes.delete(flightKey);
  });
  inFlightPushes.set(flightKey, p);
  return p;
}
