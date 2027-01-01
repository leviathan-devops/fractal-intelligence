/**
 * fta_fia_bridge.ts — Zero-LLM deterministic bridges to jesl-v3-kernel and Python 3.12 fia-fta-core.
 * Strict FD-1 isolation & event-driven liveness: every child runs with stdout="pipe", stderr="pipe"
 * guarded by @fac/brain-core IdleHeartbeatWatchdog (zero fixed wall-clock guillotines, zero full-buffer wait).
 */

import {
  IdleHeartbeatWatchdog,
  terminateProcessGroupCleanly,
} from "@fac/brain-core";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import {
  FAST_TOOL_TIMEOUT_MS,
  FiMcpError,
  REAP_SIGKILL_GRACE_MS,
  type FiMcpPaths,
} from "./contracts";
import { assertSafePath } from "./tool_validator";

export interface PipedExecResult {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
  readonly timedOut: boolean;
  readonly errorCode: string | null;
  readonly stdoutTruncated?: boolean;
  readonly stderrTruncated?: boolean;
}

const DEFAULT_BRIDGE_TAIL_CHARS = 1_048_576;
const MAX_BRIDGE_SPOOL_BYTES = 1_048_576;

async function readStreamWithWatchdog(
  stream: ReadableStream<Uint8Array>,
  watchdog: IdleHeartbeatWatchdog,
  onChunk: (text: string, byteLength: number) => void,
  shouldStop: () => boolean,
  onLine?: (line: string) => void,
  onStreamError?: (err: unknown) => void,
): Promise<void> {
  const decoder = new TextDecoder("utf-8", { fatal: false });
  const reader = stream.getReader();
  let lineBuffer = "";
  try {
    while (!shouldStop()) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      watchdog.bump();
      const text = decoder.decode(value, { stream: true });
      onChunk(text, value.byteLength);
      if (onLine) {
        lineBuffer += text;
        let nl = lineBuffer.indexOf("\n");
        while (nl >= 0) {
          onLine(lineBuffer.slice(0, nl));
          lineBuffer = lineBuffer.slice(nl + 1);
          nl = lineBuffer.indexOf("\n");
        }
        const bufferedBytes = Buffer.byteLength(lineBuffer, "utf8");
        if (bufferedBytes > MAX_BRIDGE_SPOOL_BYTES) {
          throw new FiMcpError(
            "FTA_BRIDGE_STREAM_OVERFLOW",
            `Single NDJSON/stdout line exceeded ${MAX_BRIDGE_SPOOL_BYTES} bytes without newline`,
            { bufferedBytes, limit: MAX_BRIDGE_SPOOL_BYTES },
          );
        }
      }
    }
    const tail = decoder.decode();
    if (tail) {
      onChunk(tail, Buffer.byteLength(tail, "utf8"));
      if (onLine) lineBuffer += tail;
    }
    if (onLine && lineBuffer.length > 0) {
      onLine(lineBuffer);
    }
  } catch (streamErr) {
    if (!shouldStop()) {
      process.stderr.write(`[fta_fia_bridge] FTA_BRIDGE_STREAM_ERROR: ${String(streamErr)}\n`);
      onStreamError?.(streamErr);
    }
  } finally {
    try {
      reader.releaseLock();
    } catch (releaseErr) {
      process.stderr.write(`[fta_fia_bridge] reader releaseLock: ${String(releaseErr)}\n`);
    }
  }
}

function appendBoundedStream(
  buf: { text: string; truncated: boolean },
  chunk: string,
  maxBytes: number = DEFAULT_BRIDGE_TAIL_CHARS,
): void {
  if (!chunk || maxBytes <= 0) return;
  const combined = buf.text + chunk;
  const combinedBytes = Buffer.byteLength(combined, "utf8");
  if (combinedBytes <= maxBytes) {
    buf.text = combined;
    return;
  }
  buf.truncated = true;
  const encoded = Buffer.from(combined, "utf8");
  let start = encoded.byteLength - maxBytes;
  while (start < encoded.byteLength && (encoded[start]! & 0xc0) === 0x80) {
    start++;
  }
  buf.text = encoded.subarray(start).toString("utf8");
}

export async function runPipedCommand(
  argv: ReadonlyArray<string>,
  opts: {
    readonly cwd?: string;
    readonly env?: Record<string, string | undefined>;
    /** Activity-reset idle timeout window (never a fixed wall-clock guillotine). */
    readonly timeoutMs?: number;
    readonly idleMs?: number;
    readonly maxOutputChars?: number;
    readonly stdinText?: string;
    readonly onStdoutChunk?: (text: string) => void;
    readonly onStderrChunk?: (text: string) => void;
    readonly onStdoutLine?: (line: string) => void;
    readonly onStderrLine?: (line: string) => void;
  } = {},
): Promise<PipedExecResult> {
  const idleMs = opts.idleMs ?? opts.timeoutMs ?? FAST_TOOL_TIMEOUT_MS;
  const maxOutputChars = Math.min(
    opts.maxOutputChars ?? DEFAULT_BRIDGE_TAIL_CHARS,
    MAX_BRIDGE_SPOOL_BYTES,
  );
  let watchdog: IdleHeartbeatWatchdog | null = null;

  try {
    const proc = Bun.spawn([...argv], {
      cwd: opts.cwd,
      env: opts.env ? { ...process.env, ...opts.env } : process.env,
      stdin: opts.stdinText !== undefined ? "pipe" : "ignore",
      stdout: "pipe",
      stderr: "pipe",
      detached: true,
    });

    if (opts.stdinText !== undefined && proc.stdin) {
      proc.stdin.write(opts.stdinText);
      proc.stdin.end();
    }

    let timedOut = false;
    let streamFailed = false;
    let errorCode: string | null = null;
    let terminatePromise: Promise<number | null> | null = null;

    const triggerBridgeTeardown = (code: string, isTimeout: boolean): void => {
      if (isTimeout) timedOut = true;
      else streamFailed = true;
      if (!errorCode) errorCode = code;
      if (!terminatePromise) {
        terminatePromise = terminateProcessGroupCleanly(proc, REAP_SIGKILL_GRACE_MS, true);
      }
    };

    watchdog = new IdleHeartbeatWatchdog({
      idleMs,
      onIdleStall: () => {
        triggerBridgeTeardown("FTA_BRIDGE_IDLE_STALL", true);
      },
      onProgressStall: (err) => {
        triggerBridgeTeardown(err.code, true);
      },
    });

    const stdoutBuf = { text: "", truncated: false };
    const stderrBuf = { text: "", truncated: false };
    let cumulativeStdoutBytes = 0;
    watchdog.start();

    const [, , exitCode] = await Promise.all([
      readStreamWithWatchdog(
        proc.stdout,
        watchdog,
        (chunk, byteLength) => {
          cumulativeStdoutBytes += byteLength;
          appendBoundedStream(stdoutBuf, chunk, maxOutputChars);
          if (stdoutBuf.truncated || cumulativeStdoutBytes > MAX_BRIDGE_SPOOL_BYTES) {
            stdoutBuf.truncated = true;
            triggerBridgeTeardown("FTA_BRIDGE_STREAM_OVERFLOW", false);
          }
          opts.onStdoutChunk?.(chunk);
        },
        () => timedOut || streamFailed,
        opts.onStdoutLine,
        (err) =>
          triggerBridgeTeardown(
            err instanceof FiMcpError ? err.token : "FTA_BRIDGE_STREAM_ERROR",
            false,
          ),
      ),
      readStreamWithWatchdog(
        proc.stderr,
        watchdog,
        (chunk) => {
          appendBoundedStream(stderrBuf, chunk, maxOutputChars);
          opts.onStderrChunk?.(chunk);
        },
        () => timedOut || streamFailed,
        opts.onStderrLine,
        (err) =>
          triggerBridgeTeardown(
            err instanceof FiMcpError ? err.token : "FTA_BRIDGE_STREAM_ERROR",
            false,
          ),
      ),
      proc.exited,
    ]);
    if (terminatePromise) {
      await terminatePromise;
    }
    return {
      exitCode: streamFailed ? -1 : exitCode,
      stdout: stdoutBuf.text,
      stderr: stderrBuf.text,
      timedOut,
      errorCode,
      stdoutTruncated: stdoutBuf.truncated,
      stderrTruncated: stderrBuf.truncated,
    };
  } finally {
    watchdog?.dispose();
  }
}

export function reapProcessGroup(pid: number, signal: NodeJS.Signals): void {
  if (!Number.isInteger(pid) || pid <= 1) return;
  try {
    process.kill(-pid, signal);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code !== "ESRCH") {
      try {
        process.kill(pid, signal);
      } catch (innerErr) {
        const innerCode = (innerErr as NodeJS.ErrnoException | undefined)?.code;
        if (innerCode !== "ESRCH") {
          process.stderr.write(`[fractal-intel-mcp] reap pid=${pid} sig=${signal} error: ${String(innerErr)}\n`);
        }
      }
    }
  }
}

function writeTempJson(prefix: string, payload: unknown): { dir: string; file: string } {
  const dir = Fs.mkdtempSync(Path.join(Os.tmpdir(), `${prefix}-`));
  const file = Path.join(dir, "input.json");
  Fs.writeFileSync(file, JSON.stringify(payload, null, 2), "utf8");
  return { dir, file };
}

function cleanupTempDir(dir: string): void {
  try {
    Fs.rmSync(dir, { recursive: true, force: true });
  } catch (err) {
    process.stderr.write(`[fractal-intel-mcp] temp cleanup warning for ${dir}: ${String(err)}\n`);
  }
}

export type FtaOp = "validate" | "fta-eval" | "diagnose" | "replay";

export async function runFtaEval(
  paths: FiMcpPaths,
  op: FtaOp,
  inputJson: Record<string, unknown>,
): Promise<{
  readonly ok: boolean;
  readonly errorToken: string | null;
  readonly data: Record<string, unknown>;
}> {
  if (!Fs.existsSync(paths.jeslCliPath)) {
    throw new FiMcpError("FI_MCP_FTA_UNAVAILABLE", `jesl-v3-kernel CLI missing: ${paths.jeslCliPath}`);
  }
  const tmp = writeTempJson("fi-fta", inputJson);
  try {
    const res = await runPipedCommand([paths.bunBin, "run", paths.jeslCliPath, op, tmp.file], {
      cwd: Path.dirname(Path.dirname(paths.jeslCliPath)),
      timeoutMs: FAST_TOOL_TIMEOUT_MS,
    });
    if (res.timedOut) {
      throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `jesl-v3-kernel ${op} exceeded ${FAST_TOOL_TIMEOUT_MS}ms`);
    }
    if (res.stdoutTruncated || res.errorCode === "FTA_BRIDGE_STREAM_OVERFLOW") {
      throw new FiMcpError("FTA_BRIDGE_STREAM_OVERFLOW", `jesl-v3-kernel ${op} stdout exceeded ${DEFAULT_BRIDGE_TAIL_CHARS} chars`);
    }
    if (res.errorCode === "FTA_BRIDGE_STREAM_ERROR") {
      throw new FiMcpError(res.errorCode, `jesl-v3-kernel ${op} stream read failed (${res.errorCode})`);
    }

    if (op === "fta-eval") {
      const trimmed = res.stdout.trim();
      let parsed: Record<string, unknown> | null = null;
      if (trimmed.startsWith("{")) {
        try {
          const decoded: unknown = JSON.parse(trimmed);
          if (decoded && typeof decoded === "object" && !Array.isArray(decoded)) {
            parsed = decoded as Record<string, unknown>;
          }
        } catch (parseErr) {
          process.stderr.write(`[fractal-intel-mcp] fta-eval malformed JSON stdout: ${String(parseErr)}\n`);
          parsed = null;
        }
      }
      if (!parsed) {
        return {
          ok: false,
          errorToken: "FI_MCP_FTA_INVALID_SPEC",
          data: {
            ok: false,
            action: "HARD_DENY",
            score: "-Infinity",
            exit_code: res.exitCode,
            diagnostics: [res.stderr.trim() || res.stdout.trim() || "FTA eval emitted non-JSON output"],
          },
        };
      }
      const action = String(parsed.action ?? "HARD_DENY");
      const score = action === "HARD_DENY" ? "-Infinity" : (parsed.score ?? null);
      const isHardVeto = action === "HARD_DENY" || score === "-Infinity";
      const ok = !isHardVeto && Boolean(parsed.ok) && action === "ALLOW" && res.exitCode === 0;
      return {
        ok,
        errorToken: ok ? null : isHardVeto ? "FI_MCP_FTA_HARD_VETO" : "FI_MCP_FTA_REJECTED",
        data: {
          ok,
          action,
          score,
          proof_class: parsed.proofClass ?? parsed.proof_class ?? null,
          hard_vetoes: parsed.hardVetoes ?? parsed.hard_vetoes ?? [],
          reason: parsed.reason ?? null,
          diagnostics: Array.isArray(parsed.diagnostics) ? parsed.diagnostics : [],
          exit_code: res.exitCode,
        },
      };
    }

    if (op === "validate") {
      const ok = res.exitCode === 0;
      return {
        ok,
        errorToken: ok ? null : "FI_MCP_FTA_VALIDATE_FAILED",
        data: {
          ok,
          action: ok ? "ALLOW" : "HARD_DENY",
          score: ok ? 1 : "-Infinity",
          proof_class: ok ? "STATIC_VERIFIED" : "BROKEN",
          hard_vetoes: ok ? [] : ["SCHEMA_MISMATCH"],
          diagnostics: res.stderr.trim() ? res.stderr.trim().split(/\r?\n/) : [],
          stdout: res.stdout.trim(),
          exit_code: res.exitCode,
        },
      };
    }

    if (op === "diagnose") {
      const lines = res.stdout.trim().split(/\r?\n/).filter(Boolean);
      const diagRows = lines.slice(2).filter((ln) => !ln.includes("0 diagnostics"));
      const ok = res.exitCode === 0;
      return {
        ok,
        errorToken: ok ? null : "FI_MCP_FTA_DIAGNOSTICS_ERROR",
        data: {
          ok,
          action: ok ? "ALLOW" : "HARD_DENY",
          score: ok ? 1 : "-Infinity",
          proof_class: ok ? "STATIC_VERIFIED" : "BROKEN",
          hard_vetoes: [],
          diagnostics: diagRows,
          table: res.stdout.trim(),
          exit_code: res.exitCode,
        },
      };
    }

    // replay
    let parsedReplay: Record<string, unknown> | null = null;
    const replayTrimmed = res.stdout.trim();
    if (replayTrimmed.startsWith("{")) {
      try {
        const candidate: unknown = JSON.parse(replayTrimmed);
        if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
          throw new Error("replay root must be a JSON object");
        }
        parsedReplay = candidate as Record<string, unknown>;
      } catch (err) {
        throw new FiMcpError(
          "FI_MCP_FTA_REPLAY_INVALID",
          `jesl-v3 replay emitted malformed JSON: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
    const ok = res.exitCode === 0 && Boolean(parsedReplay?.verified);
    return {
      ok,
      errorToken: ok ? null : "FI_MCP_FTA_REPLAY_INVALID",
      data: {
        ok,
        action: ok ? "ALLOW" : "HARD_DENY",
        score: ok ? 1 : "-Infinity",
        proof_class: ok ? "RUNTIME_PROVEN" : "BROKEN",
        hard_vetoes: ok ? [] : ["REPLAY_CHAIN_INVALID"],
        diagnostics: res.stderr.trim() ? [res.stderr.trim()] : [],
        replay: parsedReplay,
        exit_code: res.exitCode,
      },
    };
  } finally {
    cleanupTempDir(tmp.dir);
  }
}

export type FiaOp = "tensor-check" | "matrix-eval" | "viterbi-solve" | "cauchy-solve" | "anti-lobotomy";

export async function runFiaSolve(
  paths: FiMcpPaths,
  op: FiaOp,
  payload: Record<string, unknown>,
): Promise<{
  readonly ok: boolean;
  readonly errorToken: string | null;
  readonly data: Record<string, unknown>;
}> {
  if (!Fs.existsSync(Path.join(paths.fiaCoreSrcDir, "fia_fta_core"))) {
    throw new FiMcpError("FI_MCP_FIA_UNAVAILABLE", `fia-fta-core source missing: ${paths.fiaCoreSrcDir}`);
  }
  const pyPath = [paths.fiaCoreSrcDir, paths.facPySrcDir, process.env.PYTHONPATH || ""]
    .filter(Boolean)
    .join(":");

  let argv: string[];
  let tmp: { dir: string; file: string } | null = null;
  let stdinText: string | undefined;

  if (op === "anti-lobotomy") {
    if (typeof payload.diff === "string") {
      argv = [paths.pythonBin, "-m", "fia_fta_core", "anti-lobotomy", "-", "--diff"];
      stdinText = payload.diff;
    } else if (typeof payload.path === "string") {
      const targetPath = assertSafePath(payload.path, "payload.path", { mustExist: true });
      argv = [paths.pythonBin, "-m", "fia_fta_core", "anti-lobotomy", targetPath];
    } else {
      throw new FiMcpError(
        "FI_MCP_INVALID_INPUT",
        "anti-lobotomy payload requires either 'path' (file) or 'diff' (unified diff string)",
      );
    }
  } else {
    tmp = writeTempJson("fi-fia", payload);
    argv = [paths.pythonBin, "-m", "fia_fta_core", op, tmp.file];
  }

  try {
    const res = await runPipedCommand(argv, {
      env: { PYTHONPATH: pyPath, PYTHONDONTWRITEBYTECODE: "1" },
      stdinText,
      timeoutMs: FAST_TOOL_TIMEOUT_MS,
    });
    if (res.timedOut) {
      throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `fia-fta-core ${op} exceeded ${FAST_TOOL_TIMEOUT_MS}ms`);
    }
    if (res.stdoutTruncated || res.errorCode === "FTA_BRIDGE_STREAM_OVERFLOW") {
      throw new FiMcpError("FTA_BRIDGE_STREAM_OVERFLOW", `fia-fta-core ${op} stdout exceeded ${DEFAULT_BRIDGE_TAIL_CHARS} chars`);
    }
    if (res.errorCode === "FTA_BRIDGE_STREAM_ERROR") {
      throw new FiMcpError(res.errorCode, `fia-fta-core ${op} stream read failed (${res.errorCode})`);
    }

    const trimmed = res.stdout.trim();
    let parsed: Record<string, unknown>;
    try {
      const candidate: unknown = JSON.parse(trimmed);
      if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
        throw new Error("solver JSON root must be a non-null, non-array object");
      }
      parsed = candidate as Record<string, unknown>;
    } catch (err) {
      throw new FiMcpError(
        "FI_MCP_FIA_SOLVER_REJECT",
        `fia-fta-core ${op} emitted non-JSON output (exit=${res.exitCode}): ${res.stderr.trim() || trimmed.slice(0, 300)} (${String(err)})`,
      );
    }

    const ok = res.exitCode === 0 && parsed.ok !== false;
    const diagnostics = Array.isArray(parsed.findings)
      ? parsed.findings
      : res.stderr.trim()
        ? [res.stderr.trim()]
        : [];
    return {
      ok,
      errorToken: ok ? null : "FI_MCP_FIA_SOLVER_REJECT",
      data: {
        ok,
        op,
        exit_code: res.exitCode,
        result: parsed,
        diagnostics,
      },
    };
  } finally {
    if (tmp) cleanupTempDir(tmp.dir);
  }
}
