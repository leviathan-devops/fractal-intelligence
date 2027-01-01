/**
 * idle_watchdog.ts — Event-Driven IdleHeartbeatWatchdog & Process-Group Teardown.
 *
 * Replaces stacked wall-clock stream guillotines: resets the idle timer on every
 * advancing NDJSON/stream frame so healthy slow runs survive indefinitely, kills
 * silent stalls with STREAM_IDLE_STALL_DETECTED, and catches heartbeat floods whose
 * (stage, cursor) repeats > 12 consecutive beats with STREAM_PROGRESS_STALL.
 * Teardown sends SIGTERM -> 3s grace -> SIGKILL across the process group, awaiting
 * exit so 0 zombie or orphan PIDs survive.
 */

import {
  NdjsonFrameDecoder,
  NdjsonProtocolCorruptError,
  type FractalStreamEvent,
} from "./stream_protocol";

export const STREAM_IDLE_TIMEOUT_MS = 60_000;
export const HEARTBEAT_INTERVAL_MS = 5_000;
export const MAX_STALLED_CURSOR_REPEATS = 12;
export const DEFAULT_TERM_GRACE_MS = 3_000;

export type WatchdogState =
  | "STARTING"
  | "ACTIVE"
  | "STALLED"
  | "PROGRESS_STALL"
  | "CORRUPT"
  | "COMPLETE"
  | "ERROR";

export type WatchdogOutcome =
  | "COMPLETE"
  | "STREAM_IDLE_STALL_DETECTED"
  | "STREAM_PROGRESS_STALL"
  | "NDJSON_PROTOCOL_CORRUPT"
  | "CHILD_EXIT_ERROR";

export class StreamWatchdogError extends Error {
  readonly code:
    | "STREAM_IDLE_STALL_DETECTED"
    | "STREAM_PROGRESS_STALL"
    | "NDJSON_PROTOCOL_CORRUPT";
  readonly detail: Record<string, unknown>;

  constructor(
    code:
      | "STREAM_IDLE_STALL_DETECTED"
      | "STREAM_PROGRESS_STALL"
      | "NDJSON_PROTOCOL_CORRUPT",
    message: string,
    detail: Record<string, unknown> = {},
  ) {
    super(message.startsWith(`${code}:`) ? message : `${code}: ${message}`);
    this.name = "StreamWatchdogError";
    this.code = code;
    this.detail = detail;
  }
}

export interface WatchdogBumpInput {
  readonly type?: string;
  readonly stage?: string;
  readonly cursor?: number | string;
}

export interface IdleHeartbeatWatchdogOptions {
  readonly idleMs?: number;
  readonly maxRepeatedCursor?: number;
  readonly onIdleStall?: (err: StreamWatchdogError) => void;
  readonly onProgressStall?: (err: StreamWatchdogError) => void;
}

/**
 * Activity-reset idle watchdog with monotonic (stage, cursor) anti-flood guard.
 * Zero wall-clock deadline overriding active streams.
 */
export class IdleHeartbeatWatchdog {
  readonly idleMs: number;
  readonly maxRepeatedCursor: number;
  private readonly onIdleStall?: (err: StreamWatchdogError) => void;
  private readonly onProgressStall?: (err: StreamWatchdogError) => void;

  private timer: ReturnType<typeof setTimeout> | null = null;
  private currentState: WatchdogState = "STARTING";
  private lastActivityMs: number;
  private readonly startedAtMs: number;
  private lastProgressKey: string | null = null;
  private repeatedCursorCount = 0;
  private frameCount = 0;
  private terminalError: StreamWatchdogError | null = null;
  private disposed = false;

  constructor(opts: IdleHeartbeatWatchdogOptions = {}) {
    const idleMs = opts.idleMs ?? STREAM_IDLE_TIMEOUT_MS;
    if (!Number.isFinite(idleMs) || idleMs <= 0) {
      throw new Error(`Invalid idleMs=${String(idleMs)}; must be positive finite ms`);
    }
    const maxRepeatedCursor = opts.maxRepeatedCursor ?? MAX_STALLED_CURSOR_REPEATS;
    if (!Number.isInteger(maxRepeatedCursor) || maxRepeatedCursor < 1) {
      throw new Error(`Invalid maxRepeatedCursor=${String(maxRepeatedCursor)}; must be integer >= 1`);
    }
    this.idleMs = idleMs;
    this.maxRepeatedCursor = maxRepeatedCursor;
    this.onIdleStall = opts.onIdleStall;
    this.onProgressStall = opts.onProgressStall;
    this.startedAtMs = Date.now();
    this.lastActivityMs = this.startedAtMs;
  }

  get state(): WatchdogState {
    return this.currentState;
  }

  get framesSeen(): number {
    return this.frameCount;
  }

  get elapsedMs(): number {
    return Date.now() - this.startedAtMs;
  }

  get idleElapsedMs(): number {
    return Date.now() - this.lastActivityMs;
  }

  get lastError(): StreamWatchdogError | null {
    return this.terminalError;
  }

  get repeatedCursorStreak(): number {
    return this.repeatedCursorCount;
  }

  /**
   * Arm the idle countdown timer (does NOT impose a fixed wall-clock ceiling).
   */
  start(): void {
    if (this.disposed) return;
    this.lastActivityMs = Date.now();
    this.scheduleIdleTimer();
  }

  /**
   * Reset the idle countdown on every advancing stream frame.
   * Tracks identical (stage, cursor) heartbeats and trips STREAM_PROGRESS_STALL
   * when repeated strictly more than `maxRepeatedCursor` consecutive times (default > 12).
   */
  bump(input?: WatchdogBumpInput): void {
    if (this.disposed) return;
    this.frameCount += 1;
    this.currentState = "ACTIVE";
    this.lastActivityMs = Date.now();

    if (input && input.stage !== undefined && (input.cursor !== undefined || input.type === "heartbeat")) {
      const cursorToken = input.cursor !== undefined ? String(input.cursor) : "__NO_CURSOR__";
      const key = `${input.stage}::${cursorToken}`;
      if (key === this.lastProgressKey) {
        this.repeatedCursorCount += 1;
        if (this.repeatedCursorCount > this.maxRepeatedCursor) {
          this.clearTimer();
          this.disposed = true;
          this.currentState = "PROGRESS_STALL";
          const err = new StreamWatchdogError(
            "STREAM_PROGRESS_STALL",
            `(stage='${input.stage}', cursor='${cursorToken}') repeated ${this.repeatedCursorCount} consecutive beats (> ${this.maxRepeatedCursor})`,
            {
              stage: input.stage,
              cursor: input.cursor ?? "__NO_CURSOR__",
              repeats: this.repeatedCursorCount,
              maxRepeatedCursor: this.maxRepeatedCursor,
            },
          );
          this.terminalError = err;
          this.onProgressStall?.(err);
          return;
        }
      } else {
        this.lastProgressKey = key;
        this.repeatedCursorCount = 1;
      }
    } else if (input?.type !== "stderr" && input?.stage !== "stderr") {
      this.lastProgressKey = null;
      this.repeatedCursorCount = 0;
    }

    this.scheduleIdleTimer();
  }

  complete(): void {
    if (this.disposed) return;
    this.clearTimer();
    this.disposed = true;
    this.currentState = "COMPLETE";
  }

  markCorrupt(err: StreamWatchdogError): void {
    if (this.disposed) return;
    this.clearTimer();
    this.disposed = true;
    this.currentState = "CORRUPT";
    this.terminalError = err;
  }

  fail(): void {
    if (this.disposed) return;
    this.clearTimer();
    this.disposed = true;
    this.currentState = "ERROR";
  }

  dispose(): void {
    this.clearTimer();
    this.disposed = true;
  }

  private scheduleIdleTimer(): void {
    this.clearTimer();
    this.timer = setTimeout(() => {
      if (this.disposed) return;
      this.disposed = true;
      this.currentState = "STALLED";
      const idleDuration = Date.now() - this.lastActivityMs;
      const err = new StreamWatchdogError(
        "STREAM_IDLE_STALL_DETECTED",
        `no advancing stream frame received for ${idleDuration}ms (idleMs=${this.idleMs})`,
        {
          idleMs: this.idleMs,
          idleDurationMs: idleDuration,
          framesSeen: this.frameCount,
          elapsedMs: Date.now() - this.startedAtMs,
        },
      );
      this.terminalError = err;
      this.onIdleStall?.(err);
    }, this.idleMs);
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}

function asyncWait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function signalTarget(pid: number, signal: NodeJS.Signals, useProcessGroup: boolean): void {
  if (useProcessGroup) {
    try {
      process.kill(-pid, signal);
      return;
    } catch (pgErr) {
      const code = (pgErr as NodeJS.ErrnoException)?.code;
      if (code !== "ESRCH" && code !== "EPERM") {
        process.stderr.write(`[idle_watchdog] signal group -${pid} ${signal}: ${String(pgErr)}\n`);
      }
    }
  }
  try {
    process.kill(pid, signal);
  } catch (pidErr) {
    const code = (pidErr as NodeJS.ErrnoException)?.code;
    if (code !== "ESRCH") {
      process.stderr.write(`[idle_watchdog] signal pid ${pid} ${signal}: ${String(pidErr)}\n`);
    }
  }
}

/**
 * Clean SIGTERM -> graceMs (default 3000ms) -> SIGKILL process-group teardown.
 * Awaits child exit so 0 zombie/orphan PIDs remain in /proc.
 */
export async function terminateProcessGroupCleanly(
  proc: Bun.Subprocess<any, any, any>,
  graceMs: number = DEFAULT_TERM_GRACE_MS,
  useProcessGroup = true,
): Promise<number | null> {
  const pid = proc.pid;
  let exited = false;
  const exitPromise = proc.exited.then((code) => {
    exited = true;
    return code;
  });

  if (proc.exitCode === null && pid > 0) {
    signalTarget(pid, "SIGTERM", useProcessGroup);
    let graceTimer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      exitPromise,
      new Promise<void>((resolve) => {
        graceTimer = setTimeout(resolve, graceMs);
      }),
    ]).finally(() => {
      if (graceTimer !== undefined) clearTimeout(graceTimer);
    });
  }

  if (!exited && proc.exitCode === null && pid > 0) {
    signalTarget(pid, "SIGKILL", useProcessGroup);
    // Bounded final reap wait prevents deadlock on uninterruptible kernel states.
    await Promise.race([exitPromise, asyncWait(2_000)]);
  }

  return proc.exitCode;
}

export interface WatchedNdjsonSubprocessOptions {
  readonly cmd: ReadonlyArray<string>;
  readonly cwd?: string;
  readonly env?: Record<string, string | undefined>;
  readonly stdinData?: string | Uint8Array;
  readonly idleMs?: number;
  readonly maxRepeatedCursor?: number;
  readonly termGraceMs?: number;
  readonly onEvent?: (event: FractalStreamEvent) => void;
  readonly onStderrChunk?: (text: string) => void;
  /** Default false so stderr log chatter cannot mask a hung stdout/IPC stream. */
  readonly bumpOnStderr?: boolean;
}

export interface WatchedSubprocessResult {
  readonly outcome: WatchdogOutcome;
  readonly exitCode: number | null;
  readonly pid: number;
  readonly elapsedMs: number;
  readonly events: ReadonlyArray<FractalStreamEvent>;
  readonly resultEvent: FractalStreamEvent | null;
  readonly stderrTail: string;
  readonly errorCode:
    | "STREAM_IDLE_STALL_DETECTED"
    | "STREAM_PROGRESS_STALL"
    | "NDJSON_PROTOCOL_CORRUPT"
    | null;
  readonly errorMessage: string | null;
}

/**
 * Spawn a child process emitting FractalStreamEvent.v1 NDJSON lines on stdout,
 * guarded solely by IdleHeartbeatWatchdog (zero fixed wall-clock guillotine).
 */
export async function runWatchedNdjsonSubprocess(
  opts: WatchedNdjsonSubprocessOptions,
): Promise<WatchedSubprocessResult> {
  const startedAt = Date.now();
  const events: FractalStreamEvent[] = [];
  let resultEvent: FractalStreamEvent | null = null;
  let stderrTail = "";
  let fatalError: StreamWatchdogError | null = null;
  let terminatingPromise: Promise<void> | null = null;

  const proc = Bun.spawn([...opts.cmd], {
    cwd: opts.cwd,
    env: opts.env,
    stdin: opts.stdinData !== undefined ? "pipe" : "ignore",
    stdout: "pipe",
    stderr: "pipe",
    // Bun supports detached on POSIX to place child in its own process group.
    detached: true,
  } as Bun.SpawnOptions.OptionsObject<"pipe" | "ignore", "pipe", "pipe">);

  const stderrDecoder = new TextDecoder("utf-8", { fatal: false });
  const stdoutReader = proc.stdout.getReader();
  const stderrReader = proc.stderr.getReader();

  const triggerKill = (err: StreamWatchdogError): void => {
    if (!fatalError) {
      fatalError = err;
    }
    if (!terminatingPromise) {
      terminatingPromise = (async () => {
        try {
          await stdoutReader.cancel();
        } catch (cancelErr) {
          stderrTail += `\n[watchdog-cancel: ${String(cancelErr)}]`;
        }
        await terminateProcessGroupCleanly(
          proc,
          opts.termGraceMs ?? DEFAULT_TERM_GRACE_MS,
          true,
        );
      })();
    }
  };

  const watchdog = new IdleHeartbeatWatchdog({
    idleMs: opts.idleMs ?? STREAM_IDLE_TIMEOUT_MS,
    maxRepeatedCursor: opts.maxRepeatedCursor ?? MAX_STALLED_CURSOR_REPEATS,
    onIdleStall: triggerKill,
    onProgressStall: triggerKill,
  });

  if (opts.stdinData !== undefined && proc.stdin) {
    try {
      proc.stdin.write(opts.stdinData);
      proc.stdin.flush();
      proc.stdin.end();
    } catch (stdinErr) {
      stderrTail += `\n[watchdog-stdin: ${String(stdinErr)}]`;
    }
  }

  watchdog.start();

  const stderrTask = (async () => {
    try {
      while (true) {
        const { done, value } = await stderrReader.read();
        if (done) break;
        if (!value) continue;
        const txt = stderrDecoder.decode(value, { stream: true });
        if (txt.length > 0 && opts.bumpOnStderr === true) {
          watchdog.bump({ stage: "stderr", type: "stderr" });
        }
        stderrTail += txt;
        if (stderrTail.length > 16_384) {
          stderrTail = stderrTail.slice(-16_384);
        }
        opts.onStderrChunk?.(txt);
      }
    } catch (stderrErr) {
      stderrTail += `\n[watchdog-stderr-stop: ${String(stderrErr)}]`;
    } finally {
      try {
        stderrReader.releaseLock();
      } catch (releaseErr) {
        stderrTail += `\n[watchdog-stderr-release: ${String(releaseErr)}]`;
      }
    }
  })();

  const decoder = new NdjsonFrameDecoder();

  const handleFrame = (frame: FractalStreamEvent): void => {
    events.push(frame);
    if (frame.type === "result") {
      resultEvent = frame;
    }
    const payloadCursor =
      frame.cursor !== undefined
        ? frame.cursor
        : typeof frame.payload["cursor"] === "number" || typeof frame.payload["cursor"] === "string"
          ? (frame.payload["cursor"] as number | string)
          : undefined;
    watchdog.bump({
      type: frame.type,
      stage: frame.stage,
      cursor: payloadCursor,
    });
    opts.onEvent?.(frame);
  };

  const stdoutTask = (async () => {
    try {
      while (true) {
        const { done, value } = await stdoutReader.read();
        if (done) break;
        if (!value) continue;
        const frames = decoder.pushChunk(value);
        for (const frame of frames) {
          handleFrame(frame);
          if (fatalError) return;
        }
      }
      if (!fatalError) {
        for (const frame of decoder.flush()) {
          handleFrame(frame);
          if (fatalError) return;
        }
      }
    } catch (err) {
      if (err instanceof NdjsonProtocolCorruptError) {
        const wErr = new StreamWatchdogError(
          "NDJSON_PROTOCOL_CORRUPT",
          err.message,
          { rawLine: err.rawLine },
        );
        watchdog.markCorrupt(wErr);
        triggerKill(wErr);
      }
      // Reader cancellation during watchdog kill falls through cleanly.
    } finally {
      try {
        stdoutReader.releaseLock();
      } catch (releaseErr) {
        stderrTail += `\n[watchdog-stdout-release: ${String(releaseErr)}]`;
      }
    }
  })();

  await stdoutTask;
  if (terminatingPromise) {
    await terminatingPromise;
  }
  const exitCode = await proc.exited;
  await Promise.race([stderrTask, asyncWait(1_000)]);
  watchdog.dispose();

  const errNow = fatalError as StreamWatchdogError | null;
  if (errNow !== null) {
    return {
      outcome: errNow.code,
      exitCode,
      pid: proc.pid,
      elapsedMs: Date.now() - startedAt,
      events,
      resultEvent,
      stderrTail,
      errorCode: errNow.code,
      errorMessage: errNow.message,
    };
  }

  if (exitCode !== 0) {
    return {
      outcome: "CHILD_EXIT_ERROR",
      exitCode,
      pid: proc.pid,
      elapsedMs: Date.now() - startedAt,
      events,
      resultEvent,
      stderrTail,
      errorCode: null,
      errorMessage: `Child exited with code ${String(exitCode)}`,
    };
  }

  return {
    outcome: "COMPLETE",
    exitCode: 0,
    pid: proc.pid,
    elapsedMs: Date.now() - startedAt,
    events,
    resultEvent,
    stderrTail,
    errorCode: null,
    errorMessage: null,
  };
}
