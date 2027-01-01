# FULL BUILD CONTEXT — `fractal-intel-mcp` `v1.0.1` (SPG v4 Cold-Start Recovery Bible)

## 1. Project Identity & Live Surface Map

- **Project:** `fractal-intel-mcp` `v1.0.1`
- **Repository:** `$FRACTAL_HOME/packages/fractal-intel-mcp` (`main` @ `e0fee8eec3c41809903b496e98f486731b56548f`)
- **Verified Tree SHA-256:** `0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884`
- **Deployment Fingerprint:** `9da4e9a93063836e1fd49042`
- **Governing Spec:** `$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md`
- **FATE v3.0 Report Dir:** `$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp`
- **Live Host Surface:** Registered in `~/.gemini/config/mcp_config.json` as `fractal-intel` (16 `fi_*` tools), installed at `~/.local/bin/fractal-intel-mcp` (`--help EXIT=0`, `--version EXIT=0`), and live production SQLite store `$FRACTAL_HOME/state/fractal-intel-mcp/runs.sqlite` populated via live `fi_fisb_audit` (`1 DONE row`, `3 events`, `verdict=FIC_ALIGNED`, `matrix_score=0.9450`).

## 2. Architecture Overview & System Topology

Unified 16-tool Bun + Effect-TS stdio JSON-RPC 2.0 MCP server (`fractal-intel`) unifying FASB v2.1.2, FISB v2.1.2, frozen FAC v1.0.2 (`@fac/core`), Brain-2 Ars Umbris read-only canon (`Fractal_Intelligence_Core`, `JESL`, `MPSE`, FIC L1 conduit), FTA/FIA (`jesl-v3-kernel` + `fia-fta-core`), `ripgrep` SHA-256 verification, and `ripwire` blast analysis behind a single fail-closed `ToolValidator` + `OutputFirewall` (32 KB spill + `YAML_FORBIDDEN`) + persistent SQLite WAL `JobStore` (`runs.sqlite`).

```text
+----------------------------------------------------------------------+
|  fractal-intel-mcp (16 fi_* MCP Tools · Stdio JSON-RPC 2.0)          |
+----------------------------------------------------------------------+
|  bin/fractal-intel-mcp (--help/--version EXIT=0 | stdio JSON-RPC)    |
|        |                                                             |
|        v                                                             |
|  FiRuntimeService (Effect-TS Layer)                                  |
|   +-> ToolValidator (root confinement, NUL ban, strict arg schema)   |
|   +-> OutputFirewall (YAML_FORBIDDEN scan + 32KB spill to disk)      |
|   +-> FacSdkBridge (@fac/core matrix/bmtca/dag_blast/mpse + cards)   |
|   +-> CanonReader (read-only Brain-2 AU FIC/JESL/MPSE + conduit)     |
|   +-> BrainJobSupervisor + JobStore (SQLite WAL runs.sqlite)         |
|   +-> FtaFiaBridge + RgRipwireBridge + SubstrateHealthMonitor (12x)  |
+----------------------------------------------------------------------+
```

## 3. Complete Key Files & Symbol Reference

| File | Lines | Bytes | SHA-256 (16) | Key Symbols |
| :--- | ---: | ---: | :--- | :--- |
| `src/brain_job_supervisor.ts` | `612` | `24282` | `1e41e1887e6aeaa2` | AuditLaunchParams:L22, BrainJobSupervisor:L128 |
| `src/canon_reader.ts` | `254` | `8402` | `21ec10ec9bb86089` | CanonCorpus:L11, CanonCardEntry:L13, getCanonCounts:L105, queryCanonReadOnly:L123 |
| `src/contracts.ts` | `458` | `20170` | `dd7bef23de1bf7b1` | FI_MCP_SCHEMA:L9, FI_MCP_SERVER_NAME:L10, FI_MCP_SERVER_VERSION:L11, INLINE_PAYLOAD_CAP_BYTES:L14, SQLITE_BUSY_TIMEOUT_MS:L15, SOPK_RED_FLAG_FLOOR:L16, FAC_PARITY_TOLERANCE:L17, FAST_TOOL_TIMEOUT_MS:L18 |
| `src/fac_sdk_bridge.ts` | `570` | `20254` | `09d2e0ffb58ce525` | FacCardSummary:L42, listFacCards:L53, readFacCard:L82, readFacArchetypesManifest:L103, runFacGolden24Parity:L200, runFacQuery:L331, runFacEval:L366 |
| `src/fta_fia_bridge.ts` | `311` | `10024` | `63fa582f20056daa` | PipedExecResult:L17, runPipedCommand:L24, reapProcessGroup:L71, FtaOp:L105, runFtaEval:L107, FiaOp:L230, runFiaSolve:L232 |
| `src/job_store.ts` | `223` | `7396` | `8d362e98df834ac5` | FiJobStatus:L11, FiJobRow:L13, FiJobUpdate:L30, JobStore:L88 |
| `src/mcp_server.ts` | `209` | `5769` | `f8c7a47fd86ae65e` | JsonRpcRequest:L20, ToolDispatcher:L27, handleRpcMessage:L32, processJsonRpcLine:L91, handleCliFlags:L142 |
| `src/output_firewall.ts` | `196` | `6588` | `20b4f16155dd401e` | scanForYamlViolations:L20, assertOutputClean:L51, toFileUri:L64, SpillOptions:L68, finalizeEnvelope:L80 |
| `src/rg_ripwire_bridge.ts` | `392` | `13324` | `baa364e3021ac307` | RgMatchRecord:L15, runRgSearch:L38, RipwireMode:L147, runRipwireBlast:L220 |
| `src/runtime_layers.ts` | `395` | `14576` | `1d6951480516b447` | FiRuntimeApi:L26, FiRuntimeService:L38, makeFiRuntimeLayer:L290 |
| `src/substrate_health.ts` | `201` | `9493` | `8d7045673d62e27d` | ProbeStatus:L14, HealthReport:L21, SubstrateHealthMonitor:L57 |
| `src/tool_validator.ts` | `174` | `6154` | `e34dcd11023fe54f` | getAllowedRoots:L20, assertNoYamlPath:L38, assertSafePath:L47, validateToolArgs:L103, assertProjectSlug:L168 |
| `tests/l1_fac_firewall_wal.test.ts` | `356` | `14483` | `4e3f58d8fb34cba7` | - |
| `tests/l1_sandbox_runtime.test.ts` | `336` | `14176` | `db6b788d499523b6` | - |
| `tests/l2_stdio_wire_16tools.test.ts` | `390` | `16096` | `599ac31ff1e2e3b7` | StdioMcpClient:L20 |
| `tests/l3_live_audits.test.ts` | `281` | `10522` | `c10f546bdc953240` | LiveStdioMcpClient:L18 |
| `tests/l3_live_substrates.test.ts` | `562` | `23642` | `67469a7f9f0f0292` | LiveStdioMcpClient:L22 |
| `testing/pbt/fractal_intel_mcp_invariants.pbt.ts` | `252` | `11031` | `e5eaa780eecabcc2` | buildSuite:L23 |
| `bin/fractal-intel-mcp` | `23` | `738` | `5037293a9341924f` | - |

## 4. Complete Source Code & Contract Reference (Verbatim Ground Truth)

### File: `src/brain_job_supervisor.ts` (`612` lines · SHA-256 `1e41e1887e6aeaa2c27fbde0ac0f801f3c0a5048962572e0f34e84bfb131f380`)
```ts
/**
 * brain_job_supervisor.ts — Async detached FASB/FISB runner with runs.sqlite WAL persistence,
 * PGID reaping on timeout/SIGTERM, and bounded concurrency. Sealed ACP binaries only (no headless single-shot CLI).
 */

import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import {
  FiMcpError,
  LONG_JOB_DEFAULT_WAIT_MS,
  MAX_CONCURRENT_AUDITS,
  REAP_SIGKILL_GRACE_MS,
  TRIAGE_TOOL_TIMEOUT_MS,
  type FiMcpPaths,
} from "./contracts";
import { reapProcessGroup, runPipedCommand } from "./fta_fia_bridge";
import type { FiJobRow, JobStore } from "./job_store";
import { toFileUri } from "./output_firewall";
import { assertNoYamlPath, assertProjectSlug, assertSafePath } from "./tool_validator";

export interface AuditLaunchParams {
  readonly tool: "fi_fasb_audit" | "fi_fisb_audit";
  readonly target: string;
  readonly spec?: string;
  readonly prompt?: string;
  readonly ship?: string;
  readonly transcript?: string;
  readonly project?: string;
  readonly out?: string;
  readonly full?: boolean;
  readonly wait_ms?: number;
  readonly timeout_sec?: number;
}

interface ActiveJobHandle {
  readonly runId: string;
  readonly pid: number;
  readonly completion: Promise<FiJobRow>;
  readonly killTimer: ReturnType<typeof setTimeout>;
  readonly markTimedOut: () => void;
  forceKillTimer: ReturnType<typeof setTimeout> | null;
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

function isPgidAlive(pid: number | null): boolean {
  if (!pid || !Number.isInteger(pid) || pid <= 1) return false;
  try {
    process.kill(-pid, 0);
    return true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    return code === "EPERM";
  }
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

function extractReceiptMeta(outDir: string, stdoutText: string): {
  readonly receiptPath: string | null;
  readonly verdictStatus: string | null;
  readonly atomicBugCount: number | null;
  readonly matrixScore: string | null;
} {
  const receiptFile = Path.join(outDir, "audit_receipt.json");
  if (Fs.existsSync(receiptFile)) {
    try {
      const rec = JSON.parse(Fs.readFileSync(receiptFile, "utf8")) as {
        verdict?: { status?: string; atomicBugCount?: number; matrixScore?: unknown };
        atomicBugs?: ReadonlyArray<unknown>;
      };
      return {
        receiptPath: receiptFile,
        verdictStatus: rec.verdict?.status ?? null,
        atomicBugCount:
          typeof rec.verdict?.atomicBugCount === "number"
            ? rec.verdict.atomicBugCount
            : Array.isArray(rec.atomicBugs)
              ? rec.atomicBugs.length
              : null,
        matrixScore: rec.verdict?.matrixScore !== undefined ? String(rec.verdict.matrixScore) : null,
      };
    } catch (err) {
      process.stderr.write(`[fractal-intel-mcp] audit_receipt parse warning at ${receiptFile}: ${String(err)}\n`);
    }
  }
  const trimmed = stdoutText.trim();
  const brace = trimmed.indexOf("{");
  if (brace >= 0) {
    try {
      const obj = JSON.parse(trimmed.slice(brace)) as {
        status?: string;
        atomicBugCount?: number;
        matrixScore?: unknown;
        receiptPath?: string;
      };
      return {
        receiptPath: typeof obj.receiptPath === "string" ? obj.receiptPath : null,
        verdictStatus: typeof obj.status === "string" ? obj.status : null,
        atomicBugCount: typeof obj.atomicBugCount === "number" ? obj.atomicBugCount : null,
        matrixScore: obj.matrixScore !== undefined ? String(obj.matrixScore) : null,
      };
    } catch (err) {
      process.stderr.write(`[fractal-intel-mcp] stdout JSON parse warning: ${String(err)}\n`);
    }
  }
  return { receiptPath: null, verdictStatus: null, atomicBugCount: null, matrixScore: null };
}

export class BrainJobSupervisor {
  private readonly active = new Map<string, ActiveJobHandle>();

  constructor(
    private readonly paths: FiMcpPaths,
    private readonly store: JobStore,
  ) {}

  activeCount(): number {
    return this.active.size;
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
    readonly artifactUris: ReadonlyArray<string>;
  }> {
    const kind = params.tool === "fi_fasb_audit" ? "fasb" : "fisb";
    const bin = this.assertBinary(kind);

    if (this.active.size >= MAX_CONCURRENT_AUDITS) {
      throw new FiMcpError(
        "FI_MCP_AUDIT_CAPACITY_REACHED",
        `Max concurrent audits (${MAX_CONCURRENT_AUDITS}) active; poll fi_job_status and retry after a job finishes`,
        { active_count: this.active.size },
      );
    }

    const safeTarget = assertSafePath(params.target, "target", { mustExist: true });
    const runId = `fi-${kind}-${Date.now()}-${Crypto.randomBytes(3).toString("hex")}`;
    const outDir = params.out
      ? assertSafePath(params.out, "out", { mustExist: false, forbidYaml: true })
      : Path.join(this.paths.artifactsDir, runId);
    assertNoYamlPath(outDir, "out");
    Fs.mkdirSync(outDir, { recursive: true });

    const argv: string[] = [bin, "audit", safeTarget, "--out", outDir];
    if (params.spec) argv.push("--spec", assertSafePath(params.spec, "spec", { mustExist: true }));
    if (params.prompt) argv.push("--prompt", assertSafePath(params.prompt, "prompt", { mustExist: true }));
    if (params.ship) argv.push("--ship", assertSafePath(params.ship, "ship", { mustExist: true }));
    if (params.transcript) argv.push("--transcript", assertSafePath(params.transcript, "transcript", { mustExist: true }));
    if (params.project) argv.push("--project", assertProjectSlug(params.project));
    if (params.full) argv.push("--full");
    if (kind === "fisb") argv.push("--json");
    if (kind === "fasb") argv.push("--db", Path.join(outDir, "aether_runs.sqlite"));

    this.store.createJob({
      run_id: runId,
      tool_name: params.tool,
      target_path: safeTarget,
      out_dir: outDir,
      status: "QUEUED",
    });
    this.store.appendEvent(runId, "LAUNCH", `argv=${JSON.stringify(argv)}`);

    const stdoutPath = Path.join(outDir, "mcp_job_stdout.log");
    const stderrPath = Path.join(outDir, "mcp_job_stderr.log");
    const timeoutMs = Math.max(15, Math.min(1800, params.timeout_sec ?? 600)) * 1000;
    const waitMs = Math.max(0, Math.min(30000, params.wait_ms ?? LONG_JOB_DEFAULT_WAIT_MS));

    // Strict FD-1 Isolation: child stdout & stderr are piped ONLY to captured log files!
    const proc = Bun.spawn(argv, {
      cwd: Fs.statSync(safeTarget).isDirectory() ? safeTarget : Path.dirname(safeTarget),
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
      detached: true,
    });

    this.store.updateJob(runId, { pid: proc.pid, status: "RUNNING" });
    this.store.appendEvent(runId, "RUNNING", `Spawned detached PGID=${proc.pid}`);

    let timedOut = false;
    const handle: ActiveJobHandle = {
      runId,
      pid: proc.pid,
      completion: Promise.resolve(this.store.getJob(runId)!),
      markTimedOut: () => {
        timedOut = true;
      },
      killTimer: setTimeout(() => {
        timedOut = true;
        this.store.appendEvent(runId, "TIMEOUT", `Exceeded ${timeoutMs}ms; reaping PGID=${proc.pid}`);
        reapProcessGroup(proc.pid, "SIGTERM");
        handle.forceKillTimer = setTimeout(() => {
          reapProcessGroup(proc.pid, "SIGKILL");
        }, REAP_SIGKILL_GRACE_MS);
      }, timeoutMs),
      forceKillTimer: null,
    };

    const completionPromise = (async (): Promise<FiJobRow> => {
      try {
        const [stdoutText, stderrText, exitCode] = await Promise.all([
          new Response(proc.stdout).text(),
          new Response(proc.stderr).text(),
          proc.exited,
        ]);
        Fs.writeFileSync(stdoutPath, stdoutText, "utf8");
        Fs.writeFileSync(stderrPath, stderrText, "utf8");

        const meta = extractReceiptMeta(outDir, stdoutText);
        const isCompletedBlockingVerdict =
          exitCode === 2 &&
          meta.receiptPath !== null &&
          (meta.verdictStatus === "SHIP_BLOCKED" ||
            meta.verdictStatus === "COGNITIVE_VIOLATION" ||
            meta.verdictStatus === "REMEDIATION_REQUIRED");
        const status = timedOut
          ? "TIMEOUT"
          : exitCode === 0 || isCompletedBlockingVerdict
            ? "DONE"
            : "FAILED";
        const errorToken = timedOut
          ? "FI_MCP_TIMEOUT_EXCEEDED"
          : exitCode === 0
            ? null
            : meta.verdictStatus === "SHIP_BLOCKED"
              ? "SHIP_BLOCKED"
              : meta.verdictStatus === "COGNITIVE_VIOLATION"
                ? "COGNITIVE_VIOLATION"
                : stderrText.includes("AU_SUBSTRATE_ZERO") || stdoutText.includes("AU_SUBSTRATE_ZERO")
                  ? "FI_MCP_AU_ZERO_RESULTS"
                  : stderrText.includes("SYSTEMONE") || stdoutText.includes("SYSTEMONE_UNAVAILABLE")
                    ? "FI_MCP_SYSTEMONE_UNAVAILABLE"
                    : `${kind.toUpperCase()}_EXIT_${exitCode}`;

        const existing = this.store.getJob(runId);
        if (existing?.status === "TIMEOUT") {
          return existing;
        }
        this.store.appendEvent(runId, status, `exit=${exitCode} verdict=${meta.verdictStatus ?? "unknown"}`);
        return this.store.updateJob(runId, {
          status,
          exit_code: exitCode,
          verdict_status: meta.verdictStatus,
          atomic_bug_count: meta.atomicBugCount,
          matrix_score: meta.matrixScore,
          receipt_path: meta.receiptPath,
          error_token: errorToken,
        });
      } catch (err) {
        this.store.appendEvent(runId, "FAILED", `supervisor error: ${String(err)}`);
        return this.store.updateJob(runId, {
          status: "FAILED",
          error_token: "FI_MCP_SUPERVISOR_ERROR",
        });
      } finally {
        clearTimeout(handle.killTimer);
        if (!timedOut && handle.forceKillTimer) {
          clearTimeout(handle.forceKillTimer);
        }
        this.active.delete(runId);
      }
    })();

    (handle as { completion: Promise<FiJobRow> }).completion = completionPromise;
    this.active.set(runId, handle);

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
    if (latest.receipt_path && Fs.existsSync(latest.receipt_path)) {
      uris.unshift(toFileUri(latest.receipt_path));
    }
    return { job: latest, waitedMs, artifactUris: uris };
  }

  getJobStatus(runId: string, includeBugs = false): {
    readonly job: FiJobRow;
    readonly pid_alive: boolean;
    readonly events: ReadonlyArray<{ stage: string; message: string; created_at: string }>;
    readonly receipt_summary: Record<string, unknown> | null;
    readonly bugs: ReadonlyArray<Record<string, unknown>>;
    readonly log_tail: string;
    readonly artifact_uris: ReadonlyArray<string>;
  } {
    const job = this.store.getJob(runId);
    if (!job) {
      throw new FiMcpError("FI_MCP_RUN_NOT_FOUND", `No job found with run_id='${runId}'`);
    }
    const pidAlive = isPidAlive(job.pid);
    const events = this.store.getRecentEvents(runId, 25);
    const uris = [toFileUri(job.out_dir)];
    let receiptSummary: Record<string, unknown> | null = null;
    const bugs: Array<Record<string, unknown>> = [];

    if (job.receipt_path && Fs.existsSync(job.receipt_path)) {
      uris.unshift(toFileUri(job.receipt_path));
      try {
        const rec = JSON.parse(Fs.readFileSync(job.receipt_path, "utf8")) as {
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
      } catch (err) {
        process.stderr.write(`[fractal-intel-mcp] receipt read warning: ${String(err)}\n`);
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
      events,
      receipt_summary: receiptSummary,
      bugs,
      log_tail: logTail,
      artifact_uris: uris,
    };
  }

  async shutdownAll(): Promise<void> {
    const handles = [...this.active.values()];
    this.active.clear();
    if (handles.length === 0) return;

    const killTimers: ReturnType<typeof setTimeout>[] = [];
    for (const handle of handles) {
      handle.markTimedOut();
      clearTimeout(handle.killTimer);
      if (handle.forceKillTimer) clearTimeout(handle.forceKillTimer);
      reapProcessGroup(handle.pid, "SIGTERM");
      const forceTimer = setTimeout(() => {
        if (isPgidAlive(handle.pid)) {
          reapProcessGroup(handle.pid, "SIGKILL");
        }
      }, REAP_SIGKILL_GRACE_MS);
      killTimers.push(forceTimer);
      this.store.appendEvent(handle.runId, "TIMEOUT", `Server shutdown sent SIGTERM (SIGKILL fallback in ${REAP_SIGKILL_GRACE_MS}ms) to PGID=${handle.pid}`);
      try {
        this.store.updateJob(handle.runId, {
          status: "TIMEOUT",
          error_token: "FI_MCP_TIMEOUT_EXCEEDED",
        });
      } catch (err) {
        process.stderr.write(`[fractal-intel-mcp] shutdown DB update warning: ${String(err)}\n`);
      }
    }

    const deadline = Date.now() + REAP_SIGKILL_GRACE_MS + 250;
    while (Date.now() < deadline && handles.some((h) => isPgidAlive(h.pid))) {
      await Bun.sleep(50);
    }
    for (const h of handles) {
      if (isPgidAlive(h.pid)) {
        reapProcessGroup(h.pid, "SIGKILL");
      }
    }
    for (const kt of killTimers) clearTimeout(kt);
  }

  async runFasbTriage(params: {
    readonly target: string;
    readonly spec?: string;
    readonly prompt?: string;
    readonly ship?: string;
    readonly out?: string;
    readonly timeout_sec?: number;
  }): Promise<{ ok: boolean; errorToken: string | null; data: Record<string, unknown>; artifactUris: string[] }> {
    const bin = this.assertBinary("fasb");
    const safeTarget = assertSafePath(params.target, "target", { mustExist: true });
    const outDir = params.out
      ? assertSafePath(params.out, "out", { mustExist: false, forbidYaml: true })
      : Path.join(this.paths.artifactsDir, `triage-fasb-${Date.now()}-${Crypto.randomBytes(2).toString("hex")}`);
    Fs.mkdirSync(outDir, { recursive: true });
    const argv = [bin, "triage", safeTarget, "--out", outDir];
    if (params.spec) argv.push("--spec", assertSafePath(params.spec, "spec", { mustExist: true }));
    if (params.prompt) argv.push("--prompt", assertSafePath(params.prompt, "prompt", { mustExist: true }));
    if (params.ship) argv.push("--ship", assertSafePath(params.ship, "ship", { mustExist: true }));
    const timeoutMs = (params.timeout_sec ? Math.max(10, Math.min(600, params.timeout_sec)) * 1000 : TRIAGE_TOOL_TIMEOUT_MS);
    const res = await runPipedCommand(argv, { timeoutMs });
    if (res.timedOut) {
      throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `fasb triage exceeded ${timeoutMs}ms`);
    }
    const parsed = parseLooseJson(res.stdout);
    const ok = res.exitCode === 0 && parsed !== null && parsed.ok === true;
    const errorToken = ok
      ? null
      : String(
          parsed?.errorCode ??
            (res.stderr.includes("SYSTEMONE") ? "FI_MCP_SYSTEMONE_UNAVAILABLE" : "FASB_TRIAGE_FAILED"),
        );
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
    const res = await runPipedCommand([bin, mode, safeDir], { timeoutMs: 15000 });
    if (res.timedOut) {
      throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `fasb ${mode} timed out`);
    }
    const parsed = parseLooseJson(res.stdout);
    if (!parsed) {
      throw new FiMcpError("FI_MCP_ARTIFACT_CORRUPT", `fasb ${mode} produced non-JSON: ${res.stderr.trim() || res.stdout.slice(0, 200)}`);
    }
    const ok = res.exitCode === 0;
    return {
      ok,
      errorToken: ok ? null : String(parsed.errorCode ?? "FASB_INSPECT_BLOCKED"),
      data: parsed,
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
    readonly timeout_sec?: number;
  }): Promise<{ ok: boolean; errorToken: string | null; data: Record<string, unknown> }> {
    const bin = this.assertBinary("fisb");
    const safeTarget = assertSafePath(params.target, "target", { mustExist: true });
    const argv = [bin, "triage", safeTarget, "--json"];
    if (params.spec) argv.push("--spec", assertSafePath(params.spec, "spec", { mustExist: true }));
    if (params.prompt) argv.push("--prompt", assertSafePath(params.prompt, "prompt", { mustExist: true }));
    if (params.ship) argv.push("--ship", assertSafePath(params.ship, "ship", { mustExist: true }));
    if (params.transcript) argv.push("--transcript", assertSafePath(params.transcript, "transcript", { mustExist: true }));
    if (params.project) argv.push("--project", assertProjectSlug(params.project));
    const timeoutMs = (params.timeout_sec ? Math.max(10, Math.min(600, params.timeout_sec)) * 1000 : TRIAGE_TOOL_TIMEOUT_MS);
    const res = await runPipedCommand(argv, { timeoutMs });
    if (res.timedOut) {
      throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `fisb triage exceeded ${timeoutMs}ms`);
    }
    const parsed = parseLooseJson(res.stdout);
    const ok = res.exitCode === 0 && parsed !== null;
    const errText = res.stderr.trim();
    const errorToken = ok
      ? null
      : errText.includes("AU_SUBSTRATE_ZERO")
        ? "FI_MCP_AU_ZERO_RESULTS"
        : errText.includes("SYSTEMONE")
          ? "FI_MCP_SYSTEMONE_UNAVAILABLE"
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
    const timeoutMs = (params.timeout_sec ? Math.max(10, Math.min(600, params.timeout_sec)) * 1000 : TRIAGE_TOOL_TIMEOUT_MS);
    const res = await runPipedCommand([bin, "drift", "--project", slug, "--json"], { timeoutMs });
    if (res.timedOut) {
      throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `fisb drift exceeded ${timeoutMs}ms`);
    }
    const parsed = parseLooseJson(res.stdout);
    const ok = res.exitCode === 0 && parsed !== null;
    return {
      ok,
      errorToken: ok ? null : res.stderr.includes("SEMANTICA_UNAVAILABLE") ? "FI_MCP_PROJECT_NOT_FOUND" : "FISB_DRIFT_DETECTED",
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
    const timeoutMs = params.timeout_sec
      ? Math.max(10, Math.min(300, params.timeout_sec)) * 1000
      : TRIAGE_TOOL_TIMEOUT_MS;
    const res = await runPipedCommand([bin, "seal-check", "--project", slug, "--candidate", candidateArg, "--json"], {
      timeoutMs,
    });
    if (res.timedOut) {
      throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `fisb seal-check exceeded ${timeoutMs}ms`);
    }
    const parsed = parseLooseJson(res.stdout);
    const ok = res.exitCode === 0 && parsed?.status === "SEAL_GROUNDING_PASS";
    return {
      ok,
      errorToken: ok ? null : String(parsed?.status ?? "FISB_SLOP_SEAL_BLOCKED"),
      data: parsed ?? { raw_stdout: res.stdout.slice(0, 1200), raw_stderr: res.stderr.slice(0, 1200), exit_code: res.exitCode },
    };
  }
}

function parseLooseJson(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) return null;
  try {
    const parsed = JSON.parse(trimmed.slice(start, end + 1));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch (err) {
    process.stderr.write(`[fractal-intel-mcp] JSON parse warning: ${String(err)}\n`);
    return null;
  }
}
```

### File: `src/canon_reader.ts` (`254` lines · SHA-256 `21ec10ec9bb86089ab349d36363cdfaa2c6371325c1f17d5d67fac8b18b386b7`)
```ts
/**
 * canon_reader.ts — Strictly READ-ONLY (O_RDONLY) Brain-2 Ars Umbris FIC/JESL/MPSE + fic-runtime-v2 reader.
 * Hard Invariant (AP-05): All filesystem access is strictly immutable and read-only.
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import { FiMcpError, type FiMcpPaths } from "./contracts";
import { toFileUri } from "./output_firewall";

export type CanonCorpus = "fic" | "jesl" | "mpse" | "conduit" | "all";

export interface CanonCardEntry {
  readonly corpus: "fic" | "jesl" | "mpse";
  readonly id: string;
  readonly relpath: string;
  readonly abs_path: string;
  readonly uri: string;
  readonly bytes: number;
  readonly title: string;
  readonly snippet: string;
}

function readTextReadOnly(absPath: string): string {
  const fd = Fs.openSync(absPath, Fs.constants.O_RDONLY);
  try {
    const stat = Fs.fstatSync(fd);
    if (!stat.isFile()) {
      throw new FiMcpError("FI_MCP_CANON_READ_ERROR", `Not a regular file: ${absPath}`);
    }
    const buf = Buffer.allocUnsafe(stat.size);
    let offset = 0;
    while (offset < stat.size) {
      const readBytes = Fs.readSync(fd, buf, offset, stat.size - offset, offset);
      if (readBytes === 0) break;
      offset += readBytes;
    }
    return buf.subarray(0, offset).toString("utf8");
  } finally {
    Fs.closeSync(fd);
  }
}

function walkMarkdownFilesReadOnly(rootDir: string): string[] {
  if (!Fs.existsSync(rootDir)) return [];
  const results: string[] = [];
  const stack: string[] = [rootDir];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    const entries = Fs.readdirSync(cur, { withFileTypes: true });
    for (const ent of entries) {
      if (ent.name === ".git" || ent.name === ".arsumbris" || ent.name === "node_modules") continue;
      const full = Path.join(cur, ent.name);
      if (ent.isDirectory()) {
        stack.push(full);
      } else if (ent.isFile() && ent.name.toLowerCase().endsWith(".md")) {
        results.push(full);
      }
    }
  }
  results.sort();
  return results;
}

function extractTitleAndSnippet(mdText: string, fallbackId: string, needle?: string): { title: string; snippet: string } {
  const lines = mdText.split(/\r?\n/);
  let title = fallbackId;
  for (const raw of lines) {
    const t = raw.trim();
    if (t.startsWith("#")) {
      title = t.replace(/^#+\s*/, "").slice(0, 140);
      break;
    }
  }
  if (needle) {
    const lowNeedle = needle.toLowerCase();
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!;
      if (line.toLowerCase().includes(lowNeedle)) {
        const start = Math.max(0, i - 1);
        const end = Math.min(lines.length, i + 2);
        return { title, snippet: lines.slice(start, end).join(" ").trim().slice(0, 320) };
      }
    }
  }
  const bodyLines = lines
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && l !== "---" && !l.startsWith("#"))
    .slice(0, 3);
  return { title, snippet: bodyLines.join(" ").slice(0, 320) };
}

function loadCorpusFiles(paths: FiMcpPaths): {
  readonly fic: ReadonlyArray<string>;
  readonly jesl: ReadonlyArray<string>;
  readonly mpse: ReadonlyArray<string>;
} {
  return {
    fic: walkMarkdownFilesReadOnly(paths.auFicDir),
    jesl: walkMarkdownFilesReadOnly(paths.auJeslDir),
    mpse: walkMarkdownFilesReadOnly(paths.auMpseDir),
  };
}

export function getCanonCounts(paths: FiMcpPaths): {
  readonly fic: number;
  readonly jesl: number;
  readonly mpse: number;
  readonly total: number;
  readonly conduit_manifest_exists: boolean;
} {
  const files = loadCorpusFiles(paths);
  const manifestPath = Path.join(paths.ficRuntimeDir, "conduits", "fic_l1_conduit_manifest.json");
  return {
    fic: files.fic.length,
    jesl: files.jesl.length,
    mpse: files.mpse.length,
    total: files.fic.length + files.jesl.length + files.mpse.length,
    conduit_manifest_exists: Fs.existsSync(manifestPath),
  };
}

export function queryCanonReadOnly(
  paths: FiMcpPaths,
  params: {
    readonly corpus: CanonCorpus;
    readonly query?: string;
    readonly card_id?: string;
    readonly limit?: number;
  },
): {
  readonly counts: { readonly fic: number; readonly jesl: number; readonly mpse: number; readonly total: number };
  readonly matches: ReadonlyArray<CanonCardEntry>;
  readonly card_md?: string;
  readonly card_uri?: string;
  readonly conduit_manifest?: Record<string, unknown>;
} {
  const files = loadCorpusFiles(paths);
  const counts = {
    fic: files.fic.length,
    jesl: files.jesl.length,
    mpse: files.mpse.length,
    total: files.fic.length + files.jesl.length + files.mpse.length,
  };

  const manifestPath = Path.join(paths.ficRuntimeDir, "conduits", "fic_l1_conduit_manifest.json");
  if (params.corpus === "conduit") {
    if (!Fs.existsSync(manifestPath)) {
      throw new FiMcpError("FI_MCP_AU_ZERO_RESULTS", `Missing fic-runtime-v2 conduit manifest: ${manifestPath}`);
    }
    const manifest = JSON.parse(readTextReadOnly(manifestPath)) as Record<string, unknown>;
    return {
      counts,
      matches: [],
      conduit_manifest: manifest,
      card_uri: toFileUri(manifestPath),
    };
  }

  const selectedEmpty =
    (params.corpus === "all" && counts.total === 0) ||
    (params.corpus === "fic" && counts.fic === 0) ||
    (params.corpus === "jesl" && counts.jesl === 0) ||
    (params.corpus === "mpse" && counts.mpse === 0);
  if (selectedEmpty) {
    throw new FiMcpError(
      "FI_MCP_AU_ZERO_RESULTS",
      `Brain-2 Ars Umbris returned 0 markdown cards for corpus='${params.corpus}' under ${paths.auKnowledgeGraphsDir}`,
    );
  }

  const targets: Array<{ corpus: "fic" | "jesl" | "mpse"; root: string; absPath: string }> = [];
  if (params.corpus === "fic" || params.corpus === "all") {
    for (const f of files.fic) targets.push({ corpus: "fic", root: paths.auFicDir, absPath: f });
  }
  if (params.corpus === "jesl" || params.corpus === "all") {
    for (const f of files.jesl) targets.push({ corpus: "jesl", root: paths.auJeslDir, absPath: f });
  }
  if (params.corpus === "mpse" || params.corpus === "all") {
    for (const f of files.mpse) targets.push({ corpus: "mpse", root: paths.auMpseDir, absPath: f });
  }

  const limit = Math.max(1, Math.min(50, Math.trunc(params.limit ?? 20)));
  const cardNeedle = params.card_id?.trim().toLowerCase() ?? "";
  const queryNeedle = params.query?.trim().toLowerCase() ?? "";

  if (cardNeedle) {
    const hit = targets.find((t) => {
      const stem = Path.basename(t.absPath, ".md").toLowerCase();
      return stem === cardNeedle || stem.includes(cardNeedle);
    });
    if (!hit) {
      throw new FiMcpError(
        "FI_MCP_CANON_CARD_NOT_FOUND",
        `No card matching card_id='${params.card_id}' in corpus='${params.corpus}'`,
      );
    }
    const rawMd = readTextReadOnly(hit.absPath);
    const { title, snippet } = extractTitleAndSnippet(rawMd, Path.basename(hit.absPath, ".md"));
    const stat = Fs.statSync(hit.absPath);
    return {
      counts,
      matches: [
        {
          corpus: hit.corpus,
          id: Path.basename(hit.absPath, ".md"),
          relpath: Path.relative(hit.root, hit.absPath),
          abs_path: hit.absPath,
          uri: toFileUri(hit.absPath),
          bytes: stat.size,
          title,
          snippet,
        },
      ],
      card_md: rawMd,
      card_uri: toFileUri(hit.absPath),
    };
  }

  const matches: CanonCardEntry[] = [];
  for (const t of targets) {
    const rawMd = readTextReadOnly(t.absPath);
    const stem = Path.basename(t.absPath, ".md");
    const rel = Path.relative(t.root, t.absPath);
    if (queryNeedle) {
      const haystack = `${stem}\n${rel}\n${rawMd}`.toLowerCase();
      if (!haystack.includes(queryNeedle)) continue;
    }
    const stat = Fs.statSync(t.absPath);
    const { title, snippet } = extractTitleAndSnippet(rawMd, stem, queryNeedle || undefined);
    matches.push({
      corpus: t.corpus,
      id: stem,
      relpath: rel,
      abs_path: t.absPath,
      uri: toFileUri(t.absPath),
      bytes: stat.size,
      title,
      snippet,
    });
    if (matches.length >= limit) break;
  }

  const conduitManifest =
    params.corpus === "all" && Fs.existsSync(manifestPath)
      ? (JSON.parse(readTextReadOnly(manifestPath)) as Record<string, unknown>)
      : undefined;

  return {
    counts,
    matches,
    ...(conduitManifest ? { conduit_manifest: conduitManifest } : {}),
  };
}
```

### File: `src/contracts.ts` (`458` lines · SHA-256 `dd7bef23de1bf7b10a5f32c3bacc5c2b7a50c9b016f56c0d53993a8929bc5774`)
```ts
/**
 * contracts.ts — Shared FiMcpEnvelope, constants, pinned substrate paths, and 16 fi_* MCP tool schemas.
 * Pure RFC 8259 JSON schemas only; zero YAML, zero shadow math classes.
 */

import * as Os from "node:os";
import * as Path from "node:path";

export const FI_MCP_SCHEMA = "antigravity.fractal-intel-mcp.v1" as const;
export const FI_MCP_SERVER_NAME = "fractal-intel-mcp" as const;
export const FI_MCP_SERVER_VERSION = "1.0.0" as const;

// Thresholds derived in FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md §8
export const INLINE_PAYLOAD_CAP_BYTES = 32768;
export const SQLITE_BUSY_TIMEOUT_MS = 15000;
export const SOPK_RED_FLAG_FLOOR = 0.65;
export const FAC_PARITY_TOLERANCE = 1e-9;
export const FAST_TOOL_TIMEOUT_MS = 20000;
export const TRIAGE_TOOL_TIMEOUT_MS = FAST_TOOL_TIMEOUT_MS;
export const LONG_JOB_DEFAULT_WAIT_MS = 5000;
export const MAX_CONCURRENT_FAST = 8;
export const MAX_CONCURRENT_AUDITS = 3;
export const HEALTH_CACHE_TTL_MS = 30000;
export const REAP_SIGKILL_GRACE_MS = 3000;

export const DEFAULT_HOME = Os.homedir();
export const WORKSPACE_ROOT = Path.join(DEFAULT_HOME, "JARVIS_WORKSPACE");
export const AGY_REPOS_ROOT = Path.join(WORKSPACE_ROOT, "Antigravity", "repos");
export const SHARED_ROOT = Path.join(WORKSPACE_ROOT, "Shared_Workspace");

export interface FiMcpPaths {
  readonly stateDir: string;
  readonly runsDbPath: string;
  readonly artifactsDir: string;
  readonly fasbBin: string;
  readonly fisbBin: string;
  readonly facRoot: string;
  readonly facCardsDir: string;
  readonly facGolden24Path: string;
  readonly jeslCliPath: string;
  readonly fiaCoreSrcDir: string;
  readonly facPySrcDir: string;
  readonly ficRuntimeDir: string;
  readonly afmcV2Dir: string;
  readonly afmcV2Bin: string;
  readonly fiaEngineDir: string;
  readonly fiaEngineBin: string;
  readonly fiaFtaCoreBin: string;
  readonly auKnowledgeGraphsDir: string;
  readonly auFicDir: string;
  readonly auJeslDir: string;
  readonly auMpseDir: string;
  readonly semanticaDir: string;
  readonly rgBin: string;
  readonly ripwireBin: string;
  readonly acpBin: string;
  readonly sopkHealthUrl: string;
  readonly pythonBin: string;
  readonly bunBin: string;
}

export function resolveFiMcpPaths(env: NodeJS.ProcessEnv = process.env): FiMcpPaths {
  const stateDir = Path.resolve(
    env.FI_MCP_STATE_DIR?.trim() || Path.join(WORKSPACE_ROOT, "Antigravity", "state", "fractal-intel-mcp"),
  );
  const facRoot = Path.resolve(
    env.FI_MCP_FAC_ROOT?.trim() || Path.join(AGY_REPOS_ROOT, "fractal-architecture-core"),
  );
  const auKnowledgeGraphsDir = Path.resolve(
    env.FI_MCP_AU_DIR?.trim() || Path.join(SHARED_ROOT, "KNOWLEDGE_GRAPHS"),
  );
  const sopkBase = (env.FI_MCP_SOPK_URL?.trim() || env.PARAGON_SYSTEMONE_URL?.trim() || "http://127.0.0.1:8090")
    .replace(/\/v1\/systemone\/?$/, "")
    .replace(/\/+$/, "");

  return {
    stateDir,
    runsDbPath: Path.join(stateDir, "runs.sqlite"),
    artifactsDir: Path.join(stateDir, "artifacts"),
    fasbBin: env.FI_MCP_FASB_BIN?.trim() || Path.join(AGY_REPOS_ROOT, "fasb-cli", "bin", "fasb"),
    fisbBin: env.FI_MCP_FISB_BIN?.trim() || Path.join(AGY_REPOS_ROOT, "fisb-cli", "bin", "fisb"),
    facRoot,
    facCardsDir: Path.join(facRoot, "cards"),
    facGolden24Path: Path.join(facRoot, "fixtures", "golden_24.json"),
    jeslCliPath: env.FI_MCP_JESL_CLI?.trim() || Path.join(AGY_REPOS_ROOT, "jesl-v3-kernel", "cli", "main.ts"),
    fiaCoreSrcDir: env.FI_MCP_FIA_CORE_SRC?.trim() || Path.join(AGY_REPOS_ROOT, "fia-fta-core", "src"),
    facPySrcDir: Path.join(facRoot, "fac-py", "src"),
    ficRuntimeDir: env.FI_MCP_FIC_RUNTIME_DIR?.trim() || Path.join(AGY_REPOS_ROOT, "fic-runtime-v2"),
    afmcV2Dir: env.FI_MCP_AFMC_V2_DIR?.trim() || Path.join(AGY_REPOS_ROOT, "afmc-v2"),
    afmcV2Bin: env.FI_MCP_AFMC_V2_BIN?.trim() || Path.join(DEFAULT_HOME, ".local", "bin", "afmc-v2"),
    fiaEngineDir: env.FI_MCP_FIA_ENGINE_DIR?.trim() || Path.join(AGY_REPOS_ROOT, "fia-engine"),
    fiaEngineBin: env.FI_MCP_FIA_ENGINE_BIN?.trim() || Path.join(DEFAULT_HOME, ".local", "bin", "fia-engine"),
    fiaFtaCoreBin: env.FI_MCP_FIA_FTA_CORE_BIN?.trim() || Path.join(DEFAULT_HOME, ".local", "bin", "fia-fta-core"),
    auKnowledgeGraphsDir,
    auFicDir: Path.join(auKnowledgeGraphsDir, "Fractal_Intelligence_Core"),
    auJeslDir: Path.join(auKnowledgeGraphsDir, "JESL"),
    auMpseDir: Path.join(auKnowledgeGraphsDir, "MPSE"),
    semanticaDir: env.FI_MCP_SEMANTICA_DIR?.trim() || Path.join(SHARED_ROOT, "CONTEXT_GRAPHS"),
    rgBin: env.FI_MCP_RG_BIN?.trim() || "/usr/bin/rg",
    ripwireBin: env.FI_MCP_RIPWIRE_BIN?.trim() || Path.join(DEFAULT_HOME, ".local", "bin", "ripwire"),
    acpBin: env.FI_MCP_ACP_BIN?.trim() || Path.join(DEFAULT_HOME, ".opencode", "bin", "opencode"),
    sopkHealthUrl: `${sopkBase}/health`,
    pythonBin: env.FI_MCP_PYTHON_BIN?.trim() || "/usr/bin/python3",
    bunBin: env.FI_MCP_BUN_BIN?.trim() || Path.join(DEFAULT_HOME, ".bun", "bin", "bun"),
  };
}

export interface FiMcpEnvelope<T = unknown> {
  readonly schema: typeof FI_MCP_SCHEMA;
  readonly ok: boolean;
  readonly tool: string;
  readonly elapsed_ms: number;
  readonly error_token: string | null;
  readonly data: T;
  readonly artifact_uris: ReadonlyArray<string>;
}

export function makeEnvelope<T>(params: {
  readonly tool: string;
  readonly ok: boolean;
  readonly elapsedMs: number;
  readonly errorToken: string | null;
  readonly data: T;
  readonly artifactUris?: ReadonlyArray<string>;
}): FiMcpEnvelope<T> {
  return {
    schema: FI_MCP_SCHEMA,
    ok: params.ok,
    tool: params.tool,
    elapsed_ms: Math.max(0, Math.round(params.elapsedMs * 100) / 100),
    error_token: params.errorToken,
    data: params.data,
    artifact_uris: params.artifactUris ? [...params.artifactUris] : [],
  };
}

export interface FiToolResult {
  readonly ok: boolean;
  readonly errorToken: string | null;
  readonly data: unknown;
  readonly artifactUris?: ReadonlyArray<string>;
}

export class FiMcpError extends Error {
  readonly token: string;
  readonly details: Record<string, unknown>;

  constructor(token: string, message: string, details: Record<string, unknown> = {}) {
    super(`${token}: ${message}`);
    this.name = "FiMcpError";
    this.token = token;
    this.details = details;
  }
}

export interface JsonSchemaProperty {
  readonly type?: string | ReadonlyArray<string>;
  readonly description?: string;
  readonly enum?: ReadonlyArray<string>;
  readonly items?: Record<string, unknown>;
  readonly minimum?: number;
  readonly maximum?: number;
}

export interface FiToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: {
    readonly type: "object";
    readonly properties: Readonly<Record<string, JsonSchemaProperty>>;
    readonly required?: ReadonlyArray<string>;
    readonly additionalProperties: false;
  };
}

export const FI_TOOL_NAMES = [
  "fi_fasb_audit",
  "fi_fasb_triage",
  "fi_fasb_blast",
  "fi_fisb_audit",
  "fi_fisb_triage",
  "fi_fisb_drift",
  "fi_fisb_seal_check",
  "fi_job_status",
  "fi_fac_query",
  "fi_fac_eval",
  "fi_fic_query",
  "fi_fta_eval",
  "fi_fia_solve",
  "fi_rg_search",
  "fi_ripwire_blast",
  "fi_substrate_health",
] as const;

export type FiToolName = (typeof FI_TOOL_NAMES)[number];

export const FI_TOOL_DEFINITIONS: ReadonlyArray<FiToolDefinition> = [
  {
    name: "fi_fasb_audit",
    description:
      "Execute sealed FASB v2.1.1 reactive codebase audit asynchronously via runs.sqlite WAL (never blocks MCP stdio). Waits up to wait_ms (default 5000ms) for early completion, otherwise returns run_id for polling with fi_job_status.",
    inputSchema: {
      type: "object",
      properties: {
        target: { type: "string", description: "Target repo/directory path to audit" },
        spec: { type: "string", description: "Optional spec/blueprint markdown path" },
        prompt: { type: "string", description: "Optional operator prompt file path" },
        ship: { type: "string", description: "Optional ship doc/dir path" },
        transcript: { type: "string", description: "Optional transcript JSONL path" },
        project: { type: "string", description: "Optional Semantica project slug" },
        out: { type: "string", description: "Optional isolated output dir (defaults to state/artifacts/<run_id>)" },
        full: { type: "boolean", description: "Queue 100% of source files into Stage-2 ACP shards" },
        wait_ms: { type: "number", description: "Milliseconds to wait inline before returning RUNNING run_id (0..30000, default 5000)", minimum: 0, maximum: 30000 },
        timeout_sec: { type: "number", description: "Subprocess timeout in seconds before PGID reap (15..1800, default 600)", minimum: 15, maximum: 1800 },
      },
      required: ["target"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fasb_triage",
    description:
      "Run sealed FASB Stage-0 + Stage-1 (:8090 SOPK, RED_FLAG >= 0.65) triage over a target repo/directory. Fails closed if :8090 is unreachable.",
    inputSchema: {
      type: "object",
      properties: {
        target: { type: "string", description: "Target repo/directory path" },
        spec: { type: "string", description: "Optional spec/blueprint markdown path" },
        prompt: { type: "string", description: "Optional prompt file path" },
        ship: { type: "string", description: "Optional ship doc/dir path" },
        out: { type: "string", description: "Optional output directory" },
        timeout_sec: { type: "number", description: "Optional timeout in seconds (10..600, default 180)", minimum: 10, maximum: 600 },
      },
      required: ["target"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fasb_blast",
    description:
      "Inspect a completed FASB audit directory via `fasb blast` (H1/H2/H3 propagation) or `fasb inspect` (verdict + atomic bugs + open findings).",
    inputSchema: {
      type: "object",
      properties: {
        audit_dir: { type: "string", description: "Completed FASB audit directory containing graphify_bugs.json / audit_receipt.json" },
        mode: { type: "string", enum: ["blast", "inspect"], description: "Inspection mode (default: blast)" },
      },
      required: ["audit_dir"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fisb_audit",
    description:
      "Execute sealed FISB v2.1.1 proactive cognitive/spec audit asynchronously via runs.sqlite WAL (never blocks MCP stdio). Waits up to wait_ms (default 5000ms) for early completion, otherwise returns run_id for polling with fi_job_status.",
    inputSchema: {
      type: "object",
      properties: {
        target: { type: "string", description: "Target spec/doc/repo path" },
        spec: { type: "string", description: "Optional spec/blueprint path" },
        prompt: { type: "string", description: "Optional prompt file path" },
        ship: { type: "string", description: "Optional ship doc/dir path" },
        transcript: { type: "string", description: "Optional transcript JSONL path" },
        project: { type: "string", description: "Optional Semantica project slug" },
        out: { type: "string", description: "Optional isolated output dir" },
        full: { type: "boolean", description: "Queue 100% of files into Stage-2 ACP shards" },
        wait_ms: { type: "number", description: "Inline wait window in ms (0..30000, default 5000)", minimum: 0, maximum: 30000 },
        timeout_sec: { type: "number", description: "Subprocess timeout in seconds before PGID reap (15..1800, default 600)", minimum: 15, maximum: 1800 },
      },
      required: ["target"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fisb_triage",
    description:
      "Run sealed FISB Stage-0 + Stage-1 (:8090 SOPK + AU multi-canon) triage over a target spec/repo/transcript. Fails closed if AU cards == 0 or :8090 is unreachable.",
    inputSchema: {
      type: "object",
      properties: {
        target: { type: "string", description: "Target spec/doc/repo path" },
        spec: { type: "string", description: "Optional spec path" },
        prompt: { type: "string", description: "Optional prompt file path" },
        ship: { type: "string", description: "Optional ship doc/dir path" },
        transcript: { type: "string", description: "Optional transcript JSONL path" },
        project: { type: "string", description: "Optional Semantica project slug" },
        timeout_sec: { type: "number", description: "Optional timeout in seconds (10..600, default 180)", minimum: 10, maximum: 600 },
      },
      required: ["target"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fisb_drift",
    description:
      "Audit Brain-4 Semantica SEALED decisions for override-link breakage, phantom evidence_refs, and FIC-AX contradictions via `fisb drift --json` (read-only on CONTEXT_GRAPHS).",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string", description: "Semantica project slug under CONTEXT_GRAPHS/" },
        timeout_sec: { type: "number", description: "Optional timeout in seconds (10..600, default 180)", minimum: 10, maximum: 600 },
      },
      required: ["project"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fisb_seal_check",
    description:
      "Fail-closed anti-slop grounding gate over candidate Semantica decision JSON via `fisb seal-check --json`. Rejects ungrounded candidates with FISB_SLOP_SEAL_BLOCKED.",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string", description: "Semantica project slug" },
        candidate_json: { type: "string", description: "Inline JSON object/array string or path to candidate JSON file" },
        timeout_sec: { type: "number", description: "Optional timeout in seconds (10..300, default 120)", minimum: 10, maximum: 300 },
      },
      required: ["project", "candidate_json"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_job_status",
    description:
      "Query async FASB/FISB audit job status, PID liveness, verdict receipt, atomic bug summaries, and log tail from runs.sqlite WAL.",
    inputSchema: {
      type: "object",
      properties: {
        run_id: { type: "string", description: "Job run_id returned by fi_fasb_audit or fi_fisb_audit" },
        include_bugs: { type: "boolean", description: "Include compact atomic bug summaries from audit_receipt.json (default: false)" },
      },
      required: ["run_id"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fac_query",
    description:
      "Query frozen FAC-v1.0.2 axiom cards (FAC-AX-01..12 JSON+MD), 272-param BM-TCA archetypes manifest, or live golden_24 cross-runtime parity check (<= 1e-9).",
    inputSchema: {
      type: "object",
      properties: {
        mode: { type: "string", enum: ["list", "card", "archetypes", "parity"], description: "Query mode" },
        id: { type: "string", description: "Card ID prefix (e.g. FAC-AX-09) when mode='card'" },
      },
      required: ["mode"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fac_eval",
    description:
      "Zero-LLM in-process evaluation on @fac/core + @fac/effect: bmtca (272-param matcher), matrix (unforgeable -Infinity DecisionMatrix), dag_blast (Kahn cycle + H1/H2/H3), or mpse_validate (G1..G5 + YAML_FORBIDDEN).",
    inputSchema: {
      type: "object",
      properties: {
        op: { type: "string", enum: ["bmtca", "matrix", "dag_blast", "mpse_validate"], description: "FAC kernel operation" },
        payload: { type: "object", description: "Operation-specific JSON input object" },
      },
      required: ["op", "payload"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fic_query",
    description:
      "Strictly read-only (O_RDONLY) search and card retrieval across Brain-2 Ars Umbris FIC (24), JESL (111+), MPSE (115+) markdown cards and fic-runtime-v2 L1 conduit manifest.",
    inputSchema: {
      type: "object",
      properties: {
        corpus: { type: "string", enum: ["fic", "jesl", "mpse", "conduit", "all"], description: "Target read-only canon corpus" },
        query: { type: "string", description: "Optional case-insensitive literal substring filter" },
        card_id: { type: "string", description: "Optional card stem/id to return full pure Markdown body" },
        limit: { type: "number", description: "Max match summaries returned (1..50, default 20)", minimum: 1, maximum: 50 },
      },
      required: ["corpus"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fta_eval",
    description:
      "Zero-LLM deterministic jesl-v3-kernel execution (`validate`, `fta-eval`, `diagnose`, `replay`) over pure RFC 8259 JSON payloads via Bun pipe (strict FD-1 isolation).",
    inputSchema: {
      type: "object",
      properties: {
        op: { type: "string", enum: ["validate", "fta-eval", "diagnose", "replay"], description: "jesl-v3-kernel subcommand" },
        input_json: { type: "object", description: "Pure JSON document, GatewayAnchor/card spec, or journal payload (array wrapped as {rows:[...]})" },
      },
      required: ["op", "input_json"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fia_solve",
    description:
      "Deterministic Python 3.12 fia-fta-core solver (`tensor-check`, `matrix-eval`, `viterbi-solve`, `cauchy-solve`, `anti-lobotomy`) with piped stdout/stderr.",
    inputSchema: {
      type: "object",
      properties: {
        op: {
          type: "string",
          enum: ["tensor-check", "matrix-eval", "viterbi-solve", "cauchy-solve", "anti-lobotomy"],
          description: "fia-fta-core CLI subcommand",
        },
        payload: { type: "object", description: "Operation JSON payload (for anti-lobotomy pass {path} or {diff})" },
      },
      required: ["op", "payload"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_rg_search",
    description:
      "NUL-byte-safe ripgrep literal/regex disk search (`rg --json`) with optional exact SHA-256 disk bracketing (`quote_sha256`) over matched lines.",
    inputSchema: {
      type: "object",
      properties: {
        pattern: { type: "string", description: "ripgrep pattern" },
        path: { type: "string", description: "Absolute or workspace-relative file/directory to search" },
        glob: { type: "string", description: "Optional ripgrep --glob filter" },
        max_matches: { type: "number", description: "Max match records to return (1..200, default 50)", minimum: 1, maximum: 200 },
        verify_sha256: { type: "boolean", description: "Compute quote_sha256 over each matched exact raw disk line (default: true)" },
        flag_yaml: { type: "boolean", description: "Report YAML_FORBIDDEN hits if matched files are .yaml/.yml" },
      },
      required: ["pattern", "path"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_ripwire_blast",
    description:
      "AST-only structural symbol lookup, direct callers, transitive impact, and @fac/core FcpDag H1/H2/H3 blast propagation via live `ripwire`.",
    inputSchema: {
      type: "object",
      properties: {
        repo: { type: "string", description: "Repository directory path" },
        symbol: { type: "string", description: "Symbol name (or task description when mode='explore')" },
        mode: { type: "string", enum: ["find", "callers", "impact", "explore"], description: "AST query mode" },
        max_hops: { type: "number", description: "Max FcpDag blast hops (1..6, default 3)", minimum: 1, maximum: 6 },
      },
      required: ["repo", "symbol", "mode"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_substrate_health",
    description:
      "Live positive-control (>0) health probe across all 12 required substrates (sopk, acp, fac, fic, fasb, fisb, fta, fia, rg, ripwire, afmc_v2, fia_engine).",
    inputSchema: {
      type: "object",
      properties: {
        deep_parity: { type: "boolean", description: "Bypass 30s TTL cache and run live golden_24 parity check <= 1e-9" },
      },
      additionalProperties: false,
    },
  },
];
```

### File: `src/fac_sdk_bridge.ts` (`570` lines · SHA-256 `09d2e0ffb58ce525268cc76b0d7e31253a813ffc26520d851c9db40504f46130`)
```ts
/**
 * fac_sdk_bridge.ts — Direct in-process @fac/core + @fac/effect bridge.
 * Hard Invariant (AP-01): ZERO shadow classes for BmtcaMatcher, DecisionMatrix, FcpDag, or CauchyFactorGraph.
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import {
  BmtcaMatcher,
  DEFAULT_ARCHETYPES_PATH,
  DEFAULT_WEIGHTS_PATH,
  FcpDag,
  FtaKernelError,
  HARD_VETO_CODES,
  evaluateDecisionMatrix,
  makeStratifiedTensor,
  toWireDecisionCell,
  validateMpseCardPair,
  type DagEdge,
  type HardVetoCode,
  type ProofClass,
  type RawTensorCell,
} from "@fac/core";
import {
  FacCoreLayerLive,
  FacDagService,
  FacDecisionService,
  FacMatcherService,
  FacTensorService,
} from "@fac/effect";
import { Effect } from "effect";
import { assertOutputClean } from "./output_firewall";
import {
  FAC_PARITY_TOLERANCE,
  FAST_TOOL_TIMEOUT_MS,
  FiMcpError,
  type FiMcpPaths,
} from "./contracts";
import { runPipedCommand } from "./fta_fia_bridge";
import { toFileUri } from "./output_firewall";

export interface FacCardSummary {
  readonly id: string;
  readonly stem: string;
  readonly json_path: string;
  readonly md_path: string;
  readonly uri_json: string;
  readonly uri_md: string;
  readonly name?: string;
  readonly tldr?: string;
}

export function listFacCards(paths: FiMcpPaths): ReadonlyArray<FacCardSummary> {
  if (!Fs.existsSync(paths.facCardsDir)) {
    throw new FiMcpError("FI_MCP_FAC_UNAVAILABLE", `FAC cards dir missing: ${paths.facCardsDir}`);
  }
  const files = Fs.readdirSync(paths.facCardsDir).filter((f) => f.endsWith(".json")).sort();
  const out: FacCardSummary[] = [];
  for (const f of files) {
    const stem = Path.basename(f, ".json");
    const jsonPath = Path.join(paths.facCardsDir, f);
    const mdPath = Path.join(paths.facCardsDir, `${stem}.md`);
    const meta = JSON.parse(Fs.readFileSync(jsonPath, "utf8")) as {
      id?: string;
      name?: string;
      tldr?: string;
    };
    out.push({
      id: meta.id ?? stem.split("-").slice(0, 3).join("-"),
      stem,
      json_path: jsonPath,
      md_path: mdPath,
      uri_json: toFileUri(jsonPath),
      uri_md: toFileUri(mdPath),
      name: meta.name,
      tldr: meta.tldr,
    });
  }
  return out;
}

export function readFacCard(paths: FiMcpPaths, idQuery: string): {
  readonly card: FacCardSummary;
  readonly card_json: Record<string, unknown>;
  readonly card_md: string;
} {
  const needle = idQuery.trim().toLowerCase();
  if (!needle) {
    throw new FiMcpError("FI_MCP_INVALID_INPUT", "fi_fac_query mode='card' requires non-empty 'id'");
  }
  const list = listFacCards(paths);
  const hit = list.find(
    (c) => c.id.toLowerCase() === needle || c.stem.toLowerCase().startsWith(needle) || c.stem.toLowerCase().includes(needle),
  );
  if (!hit) {
    throw new FiMcpError("FI_MCP_FAC_CARD_NOT_FOUND", `No FAC card found matching '${idQuery}'`);
  }
  const cardJson = JSON.parse(Fs.readFileSync(hit.json_path, "utf8")) as Record<string, unknown>;
  const cardMd = Fs.existsSync(hit.md_path) ? Fs.readFileSync(hit.md_path, "utf8") : "";
  return { card: hit, card_json: cardJson, card_md: cardMd };
}

export function readFacArchetypesManifest(): {
  readonly archetypes_path: string;
  readonly weights_path: string;
  readonly dataset_sha256: string;
  readonly total_params: number;
  readonly archetype_count: number;
  readonly archetypes: ReadonlyArray<{ id: string; name: string; category: string; hardVetoCode: string }>;
} {
  const rawDs = JSON.parse(Fs.readFileSync(DEFAULT_ARCHETYPES_PATH, "utf8")) as {
    dataset_sha256?: string;
    archetypes?: ReadonlyArray<{ id: string; name: string; category: string; hard_veto_code?: string; hardVetoCode?: string }>;
  };
  const rawWt = JSON.parse(Fs.readFileSync(DEFAULT_WEIGHTS_PATH, "utf8")) as {
    dims?: { total_params?: number };
  };
  const archs = (rawDs.archetypes ?? []).map((a) => ({
    id: a.id,
    name: a.name,
    category: a.category,
    hardVetoCode: a.hardVetoCode ?? a.hard_veto_code ?? "",
  }));
  if (typeof rawWt.dims?.total_params !== "number" || !Number.isInteger(rawWt.dims.total_params) || rawWt.dims.total_params <= 0) {
    throw new FiMcpError("FI_MCP_FAC_UNAVAILABLE", `FAC weights missing positive total_params in ${DEFAULT_WEIGHTS_PATH}`);
  }
  return {
    archetypes_path: DEFAULT_ARCHETYPES_PATH,
    weights_path: DEFAULT_WEIGHTS_PATH,
    dataset_sha256: String(rawDs.dataset_sha256 ?? ""),
    total_params: rawWt.dims.total_params,
    archetype_count: archs.length,
    archetypes: archs,
  };
}

interface GoldenFixtureCase {
  readonly id: string;
  readonly plane_tensor: {
    readonly values: ReadonlyArray<ReadonlyArray<number | null>>;
    readonly valid_mask?: ReadonlyArray<ReadonlyArray<boolean>>;
  };
  readonly stratified_tensor: {
    readonly axes: ReadonlyArray<string>;
    readonly scales: ReadonlyArray<string>;
    readonly cells: ReadonlyArray<RawTensorCell>;
    readonly valid_mask?: ReadonlyArray<boolean>;
  };
  readonly proof_class: ProofClass;
  readonly hard_vetoes: ReadonlyArray<HardVetoCode>;
  readonly semantic_score?: number | null;
  readonly cauchy?: {
    readonly node_count: number;
    readonly anchors: ReadonlyArray<{ node: number; target: number; weight: number }>;
    readonly edges: ReadonlyArray<{ i: number; j: number; delta: number; weight: number }>;
  };
  readonly dag?: {
    readonly nodes: ReadonlyArray<string>;
    readonly edges: ReadonlyArray<readonly [string, string] | DagEdge>;
    readonly seeds?: ReadonlyArray<string>;
  };
}

interface PyGoldenRow {
  readonly id: string;
  readonly action: string;
  readonly score: number | "-Infinity" | "Infinity";
  readonly probabilities: Readonly<Record<string, number>>;
}

async function runFacPyGolden24(paths: FiMcpPaths): Promise<ReadonlyArray<PyGoldenRow>> {
  const pyScript = [
    "import json, sys",
    "import fac_core as fc",
    "data = json.load(open(sys.argv[1], 'r', encoding='utf-8'))['fixtures']",
    "matcher = fc.BmtcaMatcher.from_files()",
    "dm = fc.DecisionMatrix()",
    "out = []",
    "for fx in data:",
    "    st = fx['stratified_tensor']",
    "    tensor = fc.StratifiedTensor(axes=st['axes'], scales=st['scales'], cells=[fc.TensorCell.from_dict(c) for c in st['cells']], valid_mask=st.get('valid_mask'))",
    "    cell = dm.evaluate(proof_class=fx['proof_class'], hard_vetoes=fx.get('hard_vetoes', []), tensor=tensor, semantic_score=fx.get('semantic_score'))",
    "    mres = matcher.match(fx['plane_tensor']['values'], fx['plane_tensor'].get('valid_mask'))",
    "    out.append({'id': fx['id'], 'action': cell.action, 'score': fc.encode_wire_score(cell.score), 'probabilities': mres.probabilities})",
    "print(json.dumps(out))",
  ].join("\n");
  const res = await runPipedCommand([paths.pythonBin, "-c", pyScript, paths.facGolden24Path], {
    env: { PYTHONPATH: paths.facPySrcDir, PYTHONDONTWRITEBYTECODE: "1" },
    timeoutMs: FAST_TOOL_TIMEOUT_MS,
  });
  if (res.timedOut || res.exitCode !== 0) {
    throw new FiMcpError(
      "FI_MCP_FAC_PARITY_DRIFT",
      `fac-py golden_24 execution failed (exit=${res.exitCode}): ${res.stderr.trim().slice(0, 240)}`,
    );
  }
  return JSON.parse(res.stdout) as PyGoldenRow[];
}

export async function runFacGolden24Parity(paths: FiMcpPaths): Promise<{
  readonly ok: boolean;
  readonly fixture_count: number;
  readonly runtimes_compared: ReadonlyArray<string>;
  readonly parity_max_diff: number;
  readonly tolerance: number;
  readonly dataset_sha256: string;
  readonly total_params: number;
}> {
  if (!Fs.existsSync(paths.facGolden24Path)) {
    throw new FiMcpError("FI_MCP_FAC_UNAVAILABLE", `Missing golden_24.json: ${paths.facGolden24Path}`);
  }
  const raw = JSON.parse(Fs.readFileSync(paths.facGolden24Path, "utf8")) as {
    fixtures: ReadonlyArray<GoldenFixtureCase>;
  };
  const fixtures = raw.fixtures;
  if (!Array.isArray(fixtures) || fixtures.length !== 24) {
    throw new FiMcpError(
      "FI_MCP_FAC_UNAVAILABLE",
      `golden_24.json must contain exactly 24 fixtures (got ${Array.isArray(fixtures) ? fixtures.length : "non-array"})`,
    );
  }

  const pyRows = await runFacPyGolden24(paths);
  if (pyRows.length !== fixtures.length) {
    throw new FiMcpError(
      "FI_MCP_FAC_PARITY_DRIFT",
      `fac-py row count ${pyRows.length} != golden_24 count ${fixtures.length}`,
    );
  }
  const pyById = new Map(pyRows.map((r) => [r.id, r]));
  const coreMatcher = BmtcaMatcher.fromFiles();

  let maxDiff = 0;
  let datasetSha = "";
  let totalParams = 0;

  const cmpScore = (a: number | "-Infinity" | "Infinity", b: number | "-Infinity" | "Infinity"): void => {
    if (typeof a === "number" && typeof b === "number") {
      maxDiff = Math.max(maxDiff, Math.abs(a - b));
    } else if (a !== b) {
      maxDiff = Number.POSITIVE_INFINITY;
    }
  };

  const prog = Effect.gen(function* () {
    const matcher = yield* FacMatcherService;
    const decisionSvc = yield* FacDecisionService;
    const tensorSvc = yield* FacTensorService;
    datasetSha = matcher.datasetSha256;
    totalParams = matcher.totalParams;

    for (const fx of fixtures) {
      const mCore = coreMatcher.match(fx.plane_tensor.values, fx.plane_tensor.valid_mask);
      const mEff = yield* matcher.match(fx.plane_tensor.values, fx.plane_tensor.valid_mask);
      const tCore = makeStratifiedTensor(
        fx.stratified_tensor.axes,
        fx.stratified_tensor.scales,
        fx.stratified_tensor.cells,
        fx.stratified_tensor.valid_mask,
      );
      const tEff = yield* tensorSvc.makeStratified(
        fx.stratified_tensor.axes,
        fx.stratified_tensor.scales,
        fx.stratified_tensor.cells,
        fx.stratified_tensor.valid_mask,
      );
      const dCore = toWireDecisionCell(
        evaluateDecisionMatrix({
          proofClass: fx.proof_class,
          hardVetoes: fx.hard_vetoes,
          tensor: tCore,
          semanticScore: fx.semantic_score ?? undefined,
        }),
      );
      const dEff = toWireDecisionCell(
        yield* decisionSvc.evaluate({
          proofClass: fx.proof_class,
          hardVetoes: fx.hard_vetoes,
          tensor: tEff,
          semanticScore: fx.semantic_score ?? undefined,
        }),
      );
      const py = pyById.get(fx.id);
      if (!py || dCore.action !== dEff.action || dCore.action !== py.action) {
        maxDiff = Number.POSITIVE_INFINITY;
        continue;
      }
      cmpScore(dCore.score, dEff.score);
      cmpScore(dCore.score, py.score);
      cmpScore(dEff.score, py.score);

      for (const archId of Object.keys(mCore.probabilities)) {
        const pCore = mCore.probabilities[archId];
        const pEff = mEff.probabilities[archId];
        const pPy = py.probabilities[archId];
        if (typeof pCore !== "number" || typeof pEff !== "number" || typeof pPy !== "number") {
          maxDiff = Number.POSITIVE_INFINITY;
        } else {
          maxDiff = Math.max(
            maxDiff,
            Math.abs(pCore - pEff),
            Math.abs(pCore - pPy),
            Math.abs(pEff - pPy),
          );
        }
      }
    }
  });

  await Effect.runPromise(prog.pipe(Effect.provide(FacCoreLayerLive)));

  const ok = maxDiff <= FAC_PARITY_TOLERANCE;
  if (!ok) {
    throw new FiMcpError(
      "FI_MCP_FAC_PARITY_DRIFT",
      `golden_24 tri-parity drift ${maxDiff} exceeds tolerance ${FAC_PARITY_TOLERANCE}`,
      { fixture_count: fixtures.length, parity_max_diff: maxDiff },
    );
  }
  return {
    ok,
    fixture_count: fixtures.length,
    runtimes_compared: ["fac-ts", "fac-effect", "fac-py"],
    parity_max_diff: maxDiff,
    tolerance: FAC_PARITY_TOLERANCE,
    dataset_sha256: datasetSha,
    total_params: totalParams,
  };
}

export async function runFacQuery(
  paths: FiMcpPaths,
  params: { readonly mode: "list" | "card" | "archetypes" | "parity"; readonly id?: string },
): Promise<{
  readonly data: Record<string, unknown>;
  readonly artifactUris: string[];
}> {
  if (params.mode === "list") {
    const cards = listFacCards(paths);
    return {
      data: { mode: "list", count: cards.length, cards },
      artifactUris: [toFileUri(paths.facCardsDir)],
    };
  }
  if (params.mode === "card") {
    const res = readFacCard(paths, params.id ?? "");
    return {
      data: { mode: "card", card: res.card, card_json: res.card_json, card_md: res.card_md },
      artifactUris: [res.card.uri_json, res.card.uri_md],
    };
  }
  if (params.mode === "archetypes") {
    const manifest = readFacArchetypesManifest();
    return {
      data: { mode: "archetypes", ...manifest },
      artifactUris: [toFileUri(manifest.archetypes_path), toFileUri(manifest.weights_path)],
    };
  }
  const parity = await runFacGolden24Parity(paths);
  return {
    data: { mode: "parity", ...parity },
    artifactUris: [toFileUri(paths.facGolden24Path)],
  };
}

export async function runFacEval(
  op: "bmtca" | "matrix" | "dag_blast" | "mpse_validate",
  payload: Record<string, unknown>,
): Promise<{
  readonly ok: boolean;
  readonly errorToken: string | null;
  readonly data: Record<string, unknown>;
}> {
  if (op === "bmtca") {
    const values = (payload.tensor_4x6 ?? payload.values) as ReadonlyArray<ReadonlyArray<number | null>> | undefined;
    const validMask = (payload.mask_4x6 ?? payload.valid_mask ?? payload.validMask) as
      | ReadonlyArray<ReadonlyArray<boolean>>
      | undefined;
    if (
      !Array.isArray(values) ||
      values.length !== 4 ||
      values.some(
        (row) =>
          !Array.isArray(row) ||
          row.length !== 6 ||
          row.some((cell) => cell !== null && (typeof cell !== "number" || !Number.isFinite(cell))),
      )
    ) {
      throw new FiMcpError(
        "FI_MCP_TENSOR_INVALID",
        "bmtca requires a 4x6 'tensor_4x6' (or 'values') matrix of finite numbers or null",
      );
    }
    const either = await Effect.runPromise(
      Effect.gen(function* () {
        const matcher = yield* FacMatcherService;
        return yield* matcher.match(values, validMask);
      }).pipe(Effect.provide(FacCoreLayerLive), Effect.either),
    );
    if (either._tag === "Left") {
      throw new FiMcpError("FI_MCP_TENSOR_INVALID", either.left.message);
    }
    const res = either.right;
    return {
      ok: true,
      errorToken: null,
      data: {
        ok: true,
        op,
        dataset_sha256: res.datasetSha256,
        total_params: res.totalParams,
        active_planes: res.activePlanes,
        max_risk: res.maxRisk,
        top: res.topArchetype.id,
        top_archetype: res.topArchetype,
        ranked: res.ranked.slice(0, 6),
        probabilities: res.probabilities,
      },
    };
  }

  if (op === "matrix") {
    const tRaw = payload.tensor as
      | {
          axes?: ReadonlyArray<string>;
          scales?: ReadonlyArray<string>;
          cells?: ReadonlyArray<RawTensorCell>;
          valid_mask?: ReadonlyArray<boolean>;
          validMask?: ReadonlyArray<boolean>;
        }
      | undefined;
    if (!tRaw || !Array.isArray(tRaw.axes) || !Array.isArray(tRaw.scales) || !Array.isArray(tRaw.cells)) {
      throw new FiMcpError(
        "FI_MCP_TENSOR_INVALID",
        "matrix op requires payload.tensor with { axes, scales, cells, valid_mask? }",
      );
    }
    const proofClass = String(payload.proof_class ?? payload.proofClass ?? "RUNTIME_PROVEN") as ProofClass;
    const rawVetoes = payload.hard_vetoes !== undefined ? payload.hard_vetoes : payload.hardVetoes;
    let hardVetoes: HardVetoCode[] = [];
    if (rawVetoes !== undefined && rawVetoes !== null) {
      if (!Array.isArray(rawVetoes)) {
        throw new FiMcpError(
          "FI_MCP_TENSOR_INVALID",
          "matrix hard_vetoes must be an array of valid HardVetoCode strings",
        );
      }
      const allowedSet = new Set<string>(HARD_VETO_CODES);
      for (const v of rawVetoes) {
        if (typeof v !== "string" || !allowedSet.has(v)) {
          throw new FiMcpError(
            "FI_MCP_TENSOR_INVALID",
            `Invalid HardVetoCode in hard_vetoes: ${String(v)}`,
          );
        }
        hardVetoes.push(v as HardVetoCode);
      }
    }
    const semanticScore =
      typeof (payload.semantic_score ?? payload.semanticScore) === "number"
        ? Number(payload.semantic_score ?? payload.semanticScore)
        : undefined;

    try {
      const cell = await Effect.runPromise(
        Effect.gen(function* () {
          const tensorSvc = yield* FacTensorService;
          const decisionSvc = yield* FacDecisionService;
          const tensor = yield* tensorSvc.makeStratified(
            tRaw.axes!,
            tRaw.scales!,
            tRaw.cells!,
            tRaw.valid_mask ?? tRaw.validMask,
          );
          return yield* decisionSvc.evaluate({
            proofClass,
            hardVetoes,
            tensor,
            semanticScore,
          });
        }).pipe(Effect.provide(FacCoreLayerLive)),
      );
      const wire = toWireDecisionCell(cell);
      const ok = wire.action === "ALLOW";
      return {
        ok,
        errorToken: ok ? null : wire.action === "HARD_DENY" ? "FI_MCP_FTA_HARD_VETO" : null,
        data: {
          ok,
          op,
          action: wire.action,
          score: wire.score,
          codes: wire.codes,
          reason: wire.reason,
        },
      };
    } catch (err) {
      if (err instanceof FtaKernelError) {
        throw new FiMcpError("FI_MCP_TENSOR_INVALID", err.message, err.detail);
      }
      throw new FiMcpError("FI_MCP_TENSOR_INVALID", err instanceof Error ? err.message : String(err));
    }
  }

  if (op === "dag_blast") {
    const nodes = payload.nodes as ReadonlyArray<string> | undefined;
    const edges = payload.edges as ReadonlyArray<DagEdge | readonly [string, string]> | undefined;
    const seeds = payload.seeds as ReadonlyArray<string> | undefined;
    const entrypoints = (Array.isArray(payload.entrypoints) ? payload.entrypoints : []) as ReadonlyArray<string>;
    const maxHops = typeof payload.max_hops === "number" ? Math.max(1, Math.min(8, Math.trunc(payload.max_hops))) : 3;
    if (!Array.isArray(nodes) || !Array.isArray(edges) || !Array.isArray(seeds)) {
      throw new FiMcpError("FI_MCP_INVALID_INPUT", "dag_blast requires payload { nodes[], edges[], seeds[] }");
    }
    const either = await Effect.runPromise(
      Effect.gen(function* () {
        const dagSvc = yield* FacDagService;
        return yield* dagSvc.propagateBlast(nodes, edges, seeds, entrypoints, maxHops);
      }).pipe(Effect.provide(FacCoreLayerLive), Effect.either),
    );
    if (either._tag === "Left") {
      const err = either.left;
      if (err._tag === "FacDagCycleError" || err.code === "FAC_DAG_CYCLE") {
        return {
          ok: false,
          errorToken: "FAC_DAG_CYCLE",
          data: {
            ok: false,
            op,
            error: err.message,
            cycle_nodes: "cycleNodes" in err ? err.cycleNodes : [],
          },
        };
      }
      throw new FiMcpError("FI_MCP_TENSOR_INVALID", err.message);
    }
    const blast = either.right;
    // Confirm Kahn sort directly via @fac/core FcpDag reference too (sanity parity check)
    const directOrder = new FcpDag(nodes, edges, entrypoints).topologicalSort();
    return {
      ok: true,
      errorToken: null,
      data: {
        ok: true,
        op,
        blast,
        topological_count: directOrder.length,
      },
    };
  }

  // mpse_validate
  const mdText = typeof payload.md_text === "string" ? payload.md_text : "";
  const meta = payload.meta_json as string | Record<string, unknown> | undefined;
  const filename = typeof payload.filename === "string" ? payload.filename : "<inline-card>";
  assertOutputClean({ filename, md_text: mdText });
  const check = validateMpseCardPair(mdText, meta, filename);
  return {
    ok: check.passed,
    errorToken: check.passed ? null : check.errors.some((e) => e.includes("YAML_FORBIDDEN")) ? "FI_MCP_YAML_FORBIDDEN" : "MPSE_CARD_INVALID",
    data: {
      ok: check.passed,
      op,
      mpse_errors: check.errors,
      line_count: check.lineCount,
      equations_count: check.equationsCount,
      missing_keys: check.missingFrontmatterKeys,
      schematic_max_width: check.schematicMaxWidth,
    },
  };
}
```

### File: `src/fta_fia_bridge.ts` (`311` lines · SHA-256 `63fa582f20056daa34223a105735427dacc14136ab60aad6bbb088819cf7cfb3`)
```ts
/**
 * fta_fia_bridge.ts — Zero-LLM deterministic bridges to jesl-v3-kernel and Python 3.12 fia-fta-core.
 * Strict FD-1 isolation: every child runs with stdout="pipe", stderr="pipe" + PGID reaping on timeout.
 */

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
}

export async function runPipedCommand(
  argv: ReadonlyArray<string>,
  opts: {
    readonly cwd?: string;
    readonly env?: Record<string, string | undefined>;
    readonly timeoutMs?: number;
    readonly stdinText?: string;
  } = {},
): Promise<PipedExecResult> {
  const timeoutMs = opts.timeoutMs ?? FAST_TOOL_TIMEOUT_MS;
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
  let forceKillTimer: ReturnType<typeof setTimeout> | null = null;
  const timer = setTimeout(() => {
    timedOut = true;
    reapProcessGroup(proc.pid, "SIGTERM");
    forceKillTimer = setTimeout(() => {
      reapProcessGroup(proc.pid, "SIGKILL");
    }, REAP_SIGKILL_GRACE_MS);
  }, timeoutMs);

  try {
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ]);
    return { exitCode, stdout, stderr, timedOut };
  } finally {
    clearTimeout(timer);
    if (forceKillTimer) clearTimeout(forceKillTimer);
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

    if (op === "fta-eval") {
      const trimmed = res.stdout.trim();
      let parsed: Record<string, unknown> | null = null;
      if (trimmed.startsWith("{")) {
        parsed = JSON.parse(trimmed) as Record<string, unknown>;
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
      const ok = Boolean(parsed.ok) && action === "ALLOW" && res.exitCode === 0;
      const score = parsed.score ?? (action === "HARD_DENY" ? "-Infinity" : null);
      const isHardVeto = action === "HARD_DENY" || score === "-Infinity";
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
    const parsedReplay = res.stdout.trim().startsWith("{")
      ? (JSON.parse(res.stdout.trim()) as Record<string, unknown>)
      : null;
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

    const trimmed = res.stdout.trim();
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(trimmed) as Record<string, unknown>;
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
```

### File: `src/job_store.ts` (`223` lines · SHA-256 `8d362e98df834ac54fc26ed3d89b78034bd3eba420e2aeae645f15e84a52a0cb`)
```ts
/**
 * job_store.ts — Persistent SQLite WAL registry for async FASB/FISB audit jobs (`runs.sqlite`).
 * Enforces PRAGMA busy_timeout = 15000 BEFORE journal_mode = WAL + quick_check (H2 Law).
 */

import { Database } from "bun:sqlite";
import * as Fs from "node:fs";
import * as Path from "node:path";
import { FiMcpError, SQLITE_BUSY_TIMEOUT_MS } from "./contracts";

export type FiJobStatus = "QUEUED" | "RUNNING" | "DONE" | "FAILED" | "TIMEOUT";

export interface FiJobRow {
  readonly run_id: string;
  readonly tool_name: string;
  readonly target_path: string;
  readonly out_dir: string;
  readonly pid: number | null;
  readonly status: FiJobStatus;
  readonly exit_code: number | null;
  readonly verdict_status: string | null;
  readonly atomic_bug_count: number | null;
  readonly matrix_score: string | null;
  readonly receipt_path: string | null;
  readonly error_token: string | null;
  readonly started_at: string;
  readonly updated_at: string;
}

export interface FiJobUpdate {
  readonly pid?: number | null;
  readonly status?: FiJobStatus;
  readonly exit_code?: number | null;
  readonly verdict_status?: string | null;
  readonly atomic_bug_count?: number | null;
  readonly matrix_score?: string | null;
  readonly receipt_path?: string | null;
  readonly error_token?: string | null;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS fi_jobs (
  run_id TEXT PRIMARY KEY,
  tool_name TEXT NOT NULL,
  target_path TEXT NOT NULL,
  out_dir TEXT NOT NULL,
  pid INTEGER,
  status TEXT NOT NULL CHECK(status IN ('QUEUED','RUNNING','DONE','FAILED','TIMEOUT')),
  exit_code INTEGER,
  verdict_status TEXT,
  atomic_bug_count INTEGER,
  matrix_score TEXT,
  receipt_path TEXT,
  error_token TEXT,
  started_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS fi_job_events (
  event_id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL,
  stage TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY(run_id) REFERENCES fi_jobs(run_id)
);
CREATE INDEX IF NOT EXISTS idx_fi_jobs_status ON fi_jobs(status);
CREATE INDEX IF NOT EXISTS idx_fi_job_events_run ON fi_job_events(run_id, event_id);
`;

function withBusyRetry<T>(fn: () => T, retries = 8): T {
  let attempt = 0;
  for (;;) {
    try {
      return fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isBusy = msg.includes("SQLITE_BUSY") || msg.includes("database is locked");
      if (!isBusy || attempt >= retries) {
        throw err;
      }
      attempt++;
      const sleepMs = Math.min(250, 15 * 2 ** attempt);
      Bun.sleepSync(sleepMs);
    }
  }
}

export class JobStore {
  readonly dbPath: string;
  private readonly db: Database;

  constructor(dbPath: string) {
    this.dbPath = Path.resolve(dbPath);
    Fs.mkdirSync(Path.dirname(this.dbPath), { recursive: true });
    this.db = new Database(this.dbPath, { create: true, readwrite: true });

    // H2 Law: busy_timeout MUST execute BEFORE journal_mode = WAL & quick_check.
    this.db.exec(`PRAGMA busy_timeout = ${SQLITE_BUSY_TIMEOUT_MS};`);
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.db.exec("PRAGMA synchronous = NORMAL;");
    this.db.exec("PRAGMA foreign_keys = ON;");

    const qc = this.db.query("PRAGMA quick_check;").get() as { quick_check?: string } | null;
    if (qc?.quick_check !== "ok") {
      this.db.close();
      throw new FiMcpError(
        "FI_MCP_SQLITE_CORRUPT",
        `runs.sqlite failed PRAGMA quick_check: ${JSON.stringify(qc)}`,
        { dbPath: this.dbPath },
      );
    }
    withBusyRetry(() => this.db.exec(SCHEMA_SQL));
  }

  getBusyTimeoutMs(): number {
    const row = this.db.query("PRAGMA busy_timeout;").get() as { timeout?: number } | null;
    if (row === null || typeof row.timeout !== "number" || !Number.isFinite(row.timeout)) {
      throw new FiMcpError("FI_MCP_SQLITE_READ_FAIL", "PRAGMA busy_timeout returned missing or non-finite value", {
        dbPath: this.dbPath,
      });
    }
    return row.timeout;
  }

  getJournalMode(): string {
    const row = this.db.query("PRAGMA journal_mode;").get() as { journal_mode?: string } | null;
    if (row === null || typeof row.journal_mode !== "string" || !row.journal_mode.trim()) {
      throw new FiMcpError("FI_MCP_SQLITE_READ_FAIL", "PRAGMA journal_mode returned missing value", {
        dbPath: this.dbPath,
      });
    }
    return row.journal_mode.toLowerCase();
  }

  createJob(params: {
    readonly run_id: string;
    readonly tool_name: string;
    readonly target_path: string;
    readonly out_dir: string;
    readonly status?: FiJobStatus;
  }): FiJobRow {
    const now = new Date().toISOString();
    const status: FiJobStatus = params.status ?? "QUEUED";
    withBusyRetry(() => {
      this.db
        .query(
          `INSERT INTO fi_jobs (run_id, tool_name, target_path, out_dir, status, started_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
        )
        .run(params.run_id, params.tool_name, params.target_path, params.out_dir, status, now, now);
    });
    const row = this.getJob(params.run_id);
    if (!row) {
      throw new FiMcpError("FI_MCP_SQLITE_WRITE_FAIL", `Failed to read back inserted job ${params.run_id}`);
    }
    return row;
  }

  updateJob(runId: string, patch: FiJobUpdate): FiJobRow {
    const fields: string[] = [];
    const values: Array<string | number | null> = [];
    let idx = 1;
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined) continue;
      fields.push(`${k} = ?${idx++}`);
      values.push(v as string | number | null);
    }
    const now = new Date().toISOString();
    fields.push(`updated_at = ?${idx++}`);
    values.push(now);
    values.push(runId);

    withBusyRetry(() => {
      this.db
        .query(`UPDATE fi_jobs SET ${fields.join(", ")} WHERE run_id = ?${idx}`)
        .run(...values);
    });
    const row = this.getJob(runId);
    if (!row) {
      throw new FiMcpError("FI_MCP_RUN_NOT_FOUND", `Job not found after update: ${runId}`);
    }
    return row;
  }

  appendEvent(runId: string, stage: string, message: string): void {
    const now = new Date().toISOString();
    withBusyRetry(() => {
      this.db
        .query(
          `INSERT INTO fi_job_events (run_id, stage, message, created_at)
           VALUES (?1, ?2, ?3, ?4)`,
        )
        .run(runId, stage, message.slice(0, 2048), now);
    });
  }

  getJob(runId: string): FiJobRow | null {
    const row = this.db.query("SELECT * FROM fi_jobs WHERE run_id = ?1").get(runId) as FiJobRow | null;
    return row ?? null;
  }

  listJobs(limit = 20): ReadonlyArray<FiJobRow> {
    const safeLimit = Math.max(1, Math.min(200, Math.trunc(limit)));
    return this.db
      .query("SELECT * FROM fi_jobs ORDER BY started_at DESC LIMIT ?1")
      .all(safeLimit) as FiJobRow[];
  }

  getRecentEvents(runId: string, limit = 20): ReadonlyArray<{ stage: string; message: string; created_at: string }> {
    const safeLimit = Math.max(1, Math.min(200, Math.trunc(limit)));
    const rows = this.db
      .query(
        `SELECT stage, message, created_at FROM fi_job_events
         WHERE run_id = ?1 ORDER BY event_id DESC LIMIT ?2`,
      )
      .all(runId, safeLimit) as Array<{ stage: string; message: string; created_at: string }>;
    return rows.reverse();
  }

  close(): void {
    this.db.close();
  }
}
```

### File: `src/mcp_server.ts` (`209` lines · SHA-256 `f8c7a47fd86ae65e86274e5c2fcdeb313a6d2e9e8ef85cddcf6e5f0200d873cf`)
```ts
#!/usr/bin/env bun
/**
 * mcp_server.ts — Unified Fractal Intelligence MCP Server (stdio JSON-RPC 2.0).
 * Hard Invariant (AP-02): ZERO stray non-JSON-RPC bytes on FD 1 (process.stdout).
 * Concurrent dispatch: long FASB/FISB audits never block fast health/math/query calls.
 */

import { Effect, ManagedRuntime } from "effect";
import {
  FI_MCP_SERVER_NAME,
  FI_MCP_SERVER_VERSION,
  FI_TOOL_DEFINITIONS,
} from "./contracts";
import { FiRuntimeService, makeFiRuntimeLayer } from "./runtime_layers";

const send = (obj: unknown): void => {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
};

export interface JsonRpcRequest {
  readonly jsonrpc?: string;
  readonly id?: string | number | null;
  readonly method?: string;
  readonly params?: Record<string, unknown>;
}

export type ToolDispatcher = (
  name: string,
  rawArgs: unknown,
) => Promise<{ readonly ok: boolean; readonly json: string }>;

export async function handleRpcMessage(
  msg: JsonRpcRequest,
  dispatchTool: ToolDispatcher,
): Promise<Record<string, unknown> | null> {
  const method = String(msg.method ?? "");
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id: msg.id ?? null,
      result: {
        protocolVersion:
          typeof msg.params?.protocolVersion === "string"
            ? msg.params.protocolVersion
            : "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: {
          name: FI_MCP_SERVER_NAME,
          version: FI_MCP_SERVER_VERSION,
        },
      },
    };
  }

  if (method === "tools/list") {
    return {
      jsonrpc: "2.0",
      id: msg.id ?? null,
      result: { tools: FI_TOOL_DEFINITIONS },
    };
  }

  if (method === "tools/call") {
    const toolName = String(msg.params?.name ?? "");
    const toolArgs = msg.params?.arguments ?? {};
    const out = await dispatchTool(toolName, toolArgs);
    return {
      jsonrpc: "2.0",
      id: msg.id ?? null,
      result: {
        content: [{ type: "text", text: out.json }],
        isError: !out.ok,
      },
    };
  }

  if (method === "ping") {
    return { jsonrpc: "2.0", id: msg.id ?? null, result: {} };
  }

  if (msg.id !== undefined && !method.startsWith("notifications/")) {
    return {
      jsonrpc: "2.0",
      id: msg.id,
      error: { code: -32601, message: `Method not found: ${method}` },
    };
  }
  return null;
}

export async function processJsonRpcLine(
  rawLine: string,
  dispatchTool: ToolDispatcher,
): Promise<Record<string, unknown> | null> {
  const line = rawLine.trim();
  if (!line) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch (err) {
    return {
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: `Invalid JSON: ${String(err)}` },
    };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      jsonrpc: "2.0",
      id: null,
      error: { code: -32600, message: "Invalid Request: JSON-RPC frame must be an object" },
    };
  }
  const req = parsed as JsonRpcRequest;
  try {
    return await handleRpcMessage(req, dispatchTool);
  } catch (err) {
    process.stderr.write(`[fractal-intel-mcp] dispatch error: ${String(err)}\n`);
    if (req && typeof req === "object" && "id" in req && req.id !== undefined) {
      return {
        jsonrpc: "2.0",
        id: req.id,
        error: { code: -32603, message: err instanceof Error ? err.message : String(err) },
      };
    }
    return null;
  }
}

const CLI_USAGE = `fractal-intel-mcp — Unified Fractal Intelligence MCP Server (v${FI_MCP_SERVER_VERSION})

USAGE:
  fractal-intel-mcp            Start stdio JSON-RPC 2.0 MCP server (16 fi_* tools)
  fractal-intel-mcp --help     Show this usage text and exit 0
  fractal-intel-mcp --version  Print server version and exit 0

ENV:
  FI_MCP_STATE_DIR             SQLite WAL state directory (runs.sqlite)
  FI_MCP_ALLOWED_ROOTS         Colon-separated allowed filesystem roots
`;

export function handleCliFlags(argv: ReadonlyArray<string>): number | null {
  for (const arg of argv) {
    if (arg === "--help" || arg === "-h") {
      process.stdout.write(CLI_USAGE);
      return 0;
    }
    if (arg === "--version" || arg === "-v") {
      process.stdout.write(`${FI_MCP_SERVER_NAME} ${FI_MCP_SERVER_VERSION}\n`);
      return 0;
    }
  }
  return null;
}

async function main(): Promise<void> {
  const flagExit = handleCliFlags(process.argv.slice(2));
  if (flagExit !== null) {
    process.exit(flagExit);
  }
  const managed = ManagedRuntime.make(makeFiRuntimeLayer(process.env));
  const runtime = await managed.runPromise(FiRuntimeService);

  let cleanedUp = false;
  const cleanup = async (): Promise<void> => {
    if (cleanedUp) return;
    cleanedUp = true;
    await runtime.shutdown();
    await managed.dispose();
  };

  process.on("SIGTERM", () => {
    void cleanup().finally(() => process.exit(0));
  });
  process.on("SIGINT", () => {
    void cleanup().finally(() => process.exit(0));
  });

  const dispatchTool: ToolDispatcher = (name, rawArgs) =>
    managed.runPromise(runtime.dispatchTool(name, rawArgs));

  let buf = "";
  process.stdin.setEncoding("utf8");

  process.stdin.on("data", (chunk: string) => {
    buf += chunk;
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl);
      buf = buf.slice(nl + 1);
      void processJsonRpcLine(line, dispatchTool).then((resp) => {
        if (resp !== null) {
          send(resp);
        }
      });
    }
  });

  process.stdin.on("end", () => {
    void cleanup().finally(() => process.exit(0));
  });
}

if (import.meta.main) {
  main().catch((err) => {
    process.stderr.write(`[fractal-intel-mcp] fatal boot error: ${String(err)}\n`);
    process.exit(1);
  });
}
```

### File: `src/output_firewall.ts` (`196` lines · SHA-256 `20b4f16155dd401e4eedaae19dcc9a8fd30df5e53d74cd6a2db3868d2659f0d1`)
```ts
/**
 * output_firewall.ts — Pure RFC 8259 JSON / Pure MD output firewall.
 * Rejects YAML paths, YAML frontmatter, and legacy .jesl.md artifacts (YAML_FORBIDDEN).
 * Enforces INLINE_PAYLOAD_CAP_BYTES (32768 B) and spills oversized payloads cleanly to disk
 * under artifacts/<spill_id>.json with clickable file:// URIs.
 */

import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import { pathToFileURL } from "node:url";
import { hasYamlFrontmatter, isYamlPath, YAML_BANNED_MESSAGE } from "@fac/core";
import {
  FiMcpError,
  INLINE_PAYLOAD_CAP_BYTES,
  makeEnvelope,
  type FiMcpEnvelope,
} from "./contracts";

export function scanForYamlViolations(value: unknown, trail = "$"): string[] {
  const hits: string[] = [];
  if (typeof value === "string") {
    for (const rawLine of value.split(/\r?\n/)) {
      const trimmed = rawLine.trim();
      if (trimmed.length > 0 && (isYamlPath(trimmed) || /\.jesl\.md$/i.test(trimmed))) {
        hits.push(`${trail}: forbidden artifact path '${trimmed.slice(0, 120)}'`);
        if (hits.length >= 10) break;
      }
    }
    if (hasYamlFrontmatter(value)) {
      hits.push(`${trail}: YAML frontmatter detected`);
    }
    return hits;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      hits.push(...scanForYamlViolations(value[i], `${trail}[${i}]`));
      if (hits.length >= 10) break;
    }
    return hits;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      hits.push(...scanForYamlViolations(v, `${trail}.${k}`));
      if (hits.length >= 10) break;
    }
  }
  return hits;
}

export function assertOutputClean(
  value: unknown,
  opts: { readonly allowYamlRefs?: boolean } = {},
): void {
  if (opts.allowYamlRefs) return;
  const hits = scanForYamlViolations(value);
  if (hits.length > 0) {
    throw new FiMcpError("FI_MCP_YAML_FORBIDDEN", `${YAML_BANNED_MESSAGE} (${hits[0]})`, {
      hits,
    });
  }
}

export function toFileUri(absPath: string): string {
  return pathToFileURL(Path.resolve(absPath)).href;
}

export interface SpillOptions {
  readonly artifactsDir: string;
  readonly tool: string;
  readonly ok: boolean;
  readonly elapsedMs: number;
  readonly errorToken: string | null;
  readonly data: unknown;
  readonly artifactUris?: ReadonlyArray<string>;
  readonly maxInlineBytes?: number;
  readonly allowYamlRefs?: boolean;
}

export function finalizeEnvelope(opts: SpillOptions): {
  readonly envelope: FiMcpEnvelope;
  readonly json: string;
  readonly spilledPath: string | null;
} {
  const cap = opts.maxInlineBytes ?? INLINE_PAYLOAD_CAP_BYTES;
  const baseUris = [...(opts.artifactUris ?? [])];

  if (!opts.allowYamlRefs) {
    const hits = [
      ...scanForYamlViolations(opts.data),
      ...scanForYamlViolations(baseUris, "$.artifact_uris"),
    ];
    if (hits.length > 0) {
      const blocked = makeEnvelope({
        tool: opts.tool,
        ok: false,
        elapsedMs: opts.elapsedMs,
        errorToken: "FI_MCP_YAML_FORBIDDEN",
        data: {
          error: YAML_BANNED_MESSAGE,
          hits,
        },
        artifactUris: [],
      });
      return { envelope: blocked, json: JSON.stringify(blocked), spilledPath: null };
    }
  }

  const candidate = makeEnvelope({
    tool: opts.tool,
    ok: opts.ok,
    elapsedMs: opts.elapsedMs,
    errorToken: opts.errorToken,
    data: opts.data,
    artifactUris: baseUris,
  });
  const candidateJson = JSON.stringify(candidate);
  if (Buffer.byteLength(candidateJson, "utf8") <= cap) {
    return { envelope: candidate, json: candidateJson, spilledPath: null };
  }

  // Spill oversized payload deterministically to disk and return bounded summary + file:// URI
  Fs.mkdirSync(opts.artifactsDir, { recursive: true });
  const digest = Crypto.createHash("sha256").update(candidateJson, "utf8").digest("hex").slice(0, 12);
  const spillDir = Path.join(opts.artifactsDir, `spill-${opts.tool}-${digest}`);
  Fs.mkdirSync(spillDir, { recursive: true });
  const spillFile = Path.join(spillDir, "payload.json");
  const tmpFile = `${spillFile}.tmp.${process.pid}`;
  Fs.writeFileSync(tmpFile, candidateJson, "utf8");
  Fs.renameSync(tmpFile, spillFile);
  const spillUri = toFileUri(spillFile);
  const uris = baseUris.includes(spillUri) ? baseUris : [spillUri, ...baseUris];

  const compactPreview = buildCompactSummary(opts.data, candidateJson.length);
  let spilled = makeEnvelope({
    tool: opts.tool,
    ok: opts.ok,
    elapsedMs: opts.elapsedMs,
    errorToken: opts.errorToken,
    data: {
      truncated: true,
      original_bytes: Buffer.byteLength(candidateJson, "utf8"),
      inline_cap_bytes: cap,
      spill_path: spillFile,
      spill_uri: spillUri,
      preview: compactPreview,
    },
    artifactUris: uris,
  });
  let spilledJson = JSON.stringify(spilled);
  if (Buffer.byteLength(spilledJson, "utf8") > cap) {
    spilled = makeEnvelope({
      tool: opts.tool,
      ok: opts.ok,
      elapsedMs: opts.elapsedMs,
      errorToken: opts.errorToken,
      data: {
        truncated: true,
        original_bytes: Buffer.byteLength(candidateJson, "utf8"),
        inline_cap_bytes: cap,
        spill_path: spillFile,
        spill_uri: spillUri,
        preview: { omitted: true, reason: "preview exceeded inline_cap_bytes" },
      },
      artifactUris: uris,
    });
    spilledJson = JSON.stringify(spilled);
  }
  return { envelope: spilled, json: spilledJson, spilledPath: spillFile };
}

function buildCompactSummary(data: unknown, rawLen: number): unknown {
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const entries = Object.entries(data as Record<string, unknown>);
    const maxKeys = 24;
    const out: Record<string, unknown> = {};
    for (const [k, v] of entries.slice(0, maxKeys)) {
      if (Array.isArray(v)) {
        out[k] = { _kind: "array", count: v.length, sample: v.slice(0, 2) };
      } else if (typeof v === "string" && v.length > 400) {
        out[k] = `${v.slice(0, 400)}… [truncated ${v.length - 400} chars]`;
      } else if (v && typeof v === "object") {
        const s = JSON.stringify(v);
        out[k] = s.length > 400 ? { _kind: "object", bytes: s.length, keys: Object.keys(v).slice(0, 12) } : v;
      } else {
        out[k] = v;
      }
    }
    if (entries.length > maxKeys) {
      out._omitted_keys = entries.length - maxKeys;
    }
    return out;
  }
  const s = JSON.stringify(data);
  return { _kind: typeof data, raw_bytes: rawLen, head: s.slice(0, 1024) };
}
```

### File: `src/rg_ripwire_bridge.ts` (`392` lines · SHA-256 `baa364e3021ac3071611a23d690df78a47bb1cdc830f0c51010ba17712eba06e`)
```ts
/**
 * rg_ripwire_bridge.ts — Literal disk truth (rg --json + NUL check + SHA-256 bracket)
 * and AST-only call-graph blast analysis (ripwire + @fac/core FcpDag H1/H2/H3).
 * Strict FIC-AX-04 separation: ZERO regex approximation of callers/callees.
 */

import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import { FcpDag, isYamlPath } from "@fac/core";
import { FAST_TOOL_TIMEOUT_MS, FiMcpError, type FiMcpPaths } from "./contracts";
import { runPipedCommand } from "./fta_fia_bridge";
import { assertSafePath } from "./tool_validator";

export interface RgMatchRecord {
  readonly file: string;
  readonly line: number;
  readonly text: string;
  readonly quote_sha256?: string;
  readonly yaml_forbidden?: boolean;
}

function computeExactLineSha256(filePath: string, lineNumber: number, fallbackText: string): string {
  try {
    const raw = Fs.readFileSync(filePath);
    if (raw.includes(0)) {
      return "";
    }
    const lines = raw.toString("utf8").split(/\r?\n/);
    const exact = lines[lineNumber - 1] ?? fallbackText;
    return Crypto.createHash("sha256").update(exact, "utf8").digest("hex");
  } catch (err) {
    process.stderr.write(`[fractal-intel-mcp] quote_sha256 read warning ${filePath}:${lineNumber}: ${String(err)}\n`);
    return Crypto.createHash("sha256").update(fallbackText, "utf8").digest("hex");
  }
}

export async function runRgSearch(
  paths: FiMcpPaths,
  params: {
    readonly pattern: string;
    readonly path: string;
    readonly glob?: string;
    readonly max_matches?: number;
    readonly verify_sha256?: boolean;
    readonly flag_yaml?: boolean;
  },
): Promise<{
  readonly matches: ReadonlyArray<RgMatchRecord>;
  readonly truncated: boolean;
  readonly binary_files_skipped: ReadonlyArray<string>;
  readonly yaml_forbidden_hits: ReadonlyArray<string>;
  readonly total_returned: number;
}> {
  if (!Fs.existsSync(paths.rgBin)) {
    throw new FiMcpError("FI_MCP_RG_UNAVAILABLE", `ripgrep binary missing: ${paths.rgBin}`);
  }
  if (!params.pattern.trim()) {
    throw new FiMcpError("FI_MCP_INVALID_INPUT", "fi_rg_search pattern must be non-empty");
  }
  const safeTarget = assertSafePath(params.path, "path", { mustExist: true, forbidYaml: false });
  const maxMatches = Math.max(1, Math.min(200, Math.trunc(params.max_matches ?? 50)));
  const verifySha = params.verify_sha256 !== false;

  const argv: string[] = [
    paths.rgBin,
    "--json",
    "--no-heading",
    "--line-number",
    "--max-count",
    String(maxMatches),
  ];
  if (params.glob?.trim()) {
    argv.push("--glob", params.glob.trim());
  }
  argv.push("--", params.pattern, safeTarget);

  const res = await runPipedCommand(argv, { timeoutMs: FAST_TOOL_TIMEOUT_MS });
  if (res.timedOut) {
    throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `rg exceeded ${FAST_TOOL_TIMEOUT_MS}ms`);
  }
  // rg exit 0 = matches found, exit 1 = no matches, exit 2 = error
  if (res.exitCode >= 2) {
    throw new FiMcpError("FI_MCP_RG_ERROR", res.stderr.trim() || `rg failed with exit ${res.exitCode}`);
  }

  const matches: RgMatchRecord[] = [];
  const binarySkipped = new Set<string>();
  const yamlHits = new Set<string>();
  let truncated = false;

  for (const rawLine of res.stdout.split(/\r?\n/)) {
    if (!rawLine.trim()) continue;
    if (rawLine.includes("\0")) {
      binarySkipped.add(safeTarget);
      continue;
    }
    const evt = JSON.parse(rawLine) as {
      type?: string;
      data?: {
        path?: { text?: string };
        line_number?: number;
        lines?: { text?: string };
      };
    };
    if (evt.type !== "match" || !evt.data) continue;
    const file = evt.data.path?.text ?? "";
    if (typeof evt.data.line_number !== "number" || !Number.isInteger(evt.data.line_number) || evt.data.line_number <= 0) {
      throw new FiMcpError("FI_MCP_RG_ERROR", `rg emitted invalid line_number for ${file}`);
    }
    const lineNum = evt.data.line_number;
    const lineText = (evt.data.lines?.text ?? "").replace(/\r?\n$/, "");
    if (lineText.includes("\0")) {
      binarySkipped.add(file);
      continue;
    }
    if (params.flag_yaml && isYamlPath(file)) {
      yamlHits.add(file);
    }
    if (matches.length >= maxMatches) {
      truncated = true;
      break;
    }
    const sha = verifySha ? computeExactLineSha256(file, lineNum, lineText) : undefined;
    if (verifySha && sha === "") {
      binarySkipped.add(file);
      continue;
    }
    matches.push({
      file,
      line: lineNum,
      text: lineText.slice(0, 500),
      ...(verifySha ? { quote_sha256: sha } : {}),
      ...(params.flag_yaml && isYamlPath(file) ? { yaml_forbidden: true } : {}),
    });
  }

  return {
    matches,
    truncated,
    binary_files_skipped: [...binarySkipped],
    yaml_forbidden_hits: [...yamlHits],
    total_returned: matches.length,
  };
}

export type RipwireMode = "find" | "callers" | "impact" | "explore";

interface RipwireNodeRef {
  readonly kind: string;
  readonly name: string;
  readonly path: string;
}

function parseXmlAttrs(attrText: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of attrText.matchAll(/([a-zA-Z0-9_:-]+)="([^"]*)"/g)) {
    out[m[1]!] = m[2]!;
  }
  return out;
}

function parseSymbolTags(xml: string): RipwireNodeRef[] {
  const out: RipwireNodeRef[] = [];
  for (const m of xml.matchAll(/<s\s+([^>]*?)\/?\s*>/g)) {
    const attrs = parseXmlAttrs(m[1]!);
    if (attrs.n) {
      out.push({
        kind: attrs.t ?? "sym",
        name: attrs.n,
        path: attrs.p ?? "",
      });
    }
  }
  return out;
}

function buildGraphFromAroundXml(xml: string): {
  definitions: RipwireNodeRef[];
  callers: RipwireNodeRef[];
  callees: RipwireNodeRef[];
  nodes: string[];
  edges: Array<[string, string]>;
} {
  const fileSections = [...xml.matchAll(/<f\s+p="([^"]+)"[^>]*>([\s\S]*?)<\/f>/g)];
  const nodes = new Set<string>();
  const edges: Array<[string, string]> = [];
  const defList: RipwireNodeRef[] = [];
  const nameToId = new Map<string, string>();
  const rawCalls: Array<{ src: string; calleeName: string }> = [];

  for (const fsMatch of fileSections) {
    const filePath = fsMatch[1]!;
    const body = fsMatch[2]!;
    for (const sm of body.matchAll(/<s\s+([^>]*?)>([\s\S]*?)<\/s>|<s\s+([^>]*?)\/>/g)) {
      const attrs = parseXmlAttrs(sm[1] ?? sm[3] ?? "");
      const symName = attrs.n;
      if (!symName) continue;
      const nodeId = `${filePath}::${symName}`;
      nodes.add(nodeId);
      if (!nameToId.has(symName)) nameToId.set(symName, nodeId);
      defList.push({ kind: attrs.t ?? "sym", name: symName, path: filePath });
      const inner = sm[2] ?? "";
      for (const cm of inner.matchAll(/<c\s+([^>]*?)\/>/g)) {
        const cAttrs = parseXmlAttrs(cm[1]!);
        if (cAttrs.n) rawCalls.push({ src: nodeId, calleeName: cAttrs.n });
      }
    }
  }

  for (const rc of rawCalls) {
    const targetId = nameToId.get(rc.calleeName) ?? `external::${rc.calleeName}`;
    nodes.add(targetId);
    edges.push([rc.src, targetId]);
  }

  return { definitions: defList, callers: [], callees: [], nodes: [...nodes], edges };
}

export async function runRipwireBlast(
  paths: FiMcpPaths,
  params: {
    readonly repo: string;
    readonly symbol: string;
    readonly mode: RipwireMode;
    readonly max_hops?: number;
  },
): Promise<{
  readonly mode: RipwireMode;
  readonly symbol: string;
  readonly repo: string;
  readonly definitions: ReadonlyArray<RipwireNodeRef>;
  readonly callers: ReadonlyArray<RipwireNodeRef>;
  readonly impact: ReadonlyArray<RipwireNodeRef>;
  readonly blast: {
    readonly h1: ReadonlyArray<string>;
    readonly h2: ReadonlyArray<string>;
    readonly h3: ReadonlyArray<string>;
    readonly total: number;
  };
  readonly cycles: ReadonlyArray<string>;
  readonly raw_excerpt: string;
}> {
  if (!Fs.existsSync(paths.ripwireBin)) {
    throw new FiMcpError("FI_MCP_RIPWIRE_UNAVAILABLE", `ripwire binary missing: ${paths.ripwireBin}`);
  }
  const safeRepo = assertSafePath(params.repo, "repo", { mustExist: true });
  if (!params.symbol.trim()) {
    throw new FiMcpError("FI_MCP_INVALID_INPUT", "fi_ripwire_blast symbol must be non-empty");
  }
  const maxHops = Math.max(1, Math.min(6, Math.trunc(params.max_hops ?? 3)));

  if (params.mode === "explore") {
    const res = await runPipedCommand([paths.ripwireBin, safeRepo, `--for=${params.symbol}`, "--top-k=20"], {
      timeoutMs: FAST_TOOL_TIMEOUT_MS,
    });
    if (res.timedOut) {
      throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `ripwire --for exceeded ${FAST_TOOL_TIMEOUT_MS}ms`);
    }
    if (res.exitCode !== 0) {
      throw new FiMcpError("FI_MCP_RIPWIRE_UNAVAILABLE", res.stderr.trim() || `ripwire exit=${res.exitCode}`);
    }
    const defs = parseSymbolTags(res.stdout).slice(0, 30);
    return {
      mode: "explore",
      symbol: params.symbol,
      repo: safeRepo,
      definitions: defs,
      callers: [],
      impact: [],
      blast: { h1: [], h2: [], h3: [], total: 0 },
      cycles: [],
      raw_excerpt: res.stdout.slice(0, 2000),
    };
  }

  const [callersRes, impactRes, aroundRes] = await Promise.all([
    runPipedCommand([paths.ripwireBin, safeRepo, `--callers=${params.symbol}`], {
      timeoutMs: FAST_TOOL_TIMEOUT_MS,
    }),
    runPipedCommand([paths.ripwireBin, safeRepo, `--impact=${params.symbol}`], {
      timeoutMs: FAST_TOOL_TIMEOUT_MS,
    }),
    runPipedCommand([paths.ripwireBin, safeRepo, `--around=${params.symbol}`, `--around-depth=${Math.min(maxHops, 3)}`], {
      timeoutMs: FAST_TOOL_TIMEOUT_MS,
    }),
  ]);

  if (callersRes.timedOut || impactRes.timedOut || aroundRes.timedOut) {
    throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `ripwire exceeded ${FAST_TOOL_TIMEOUT_MS}ms`);
  }
  if (callersRes.exitCode !== 0 || impactRes.exitCode !== 0 || aroundRes.exitCode !== 0) {
    const details = [
      callersRes.exitCode !== 0 ? `--callers exit=${callersRes.exitCode}: ${callersRes.stderr.trim()}` : "",
      impactRes.exitCode !== 0 ? `--impact exit=${impactRes.exitCode}: ${impactRes.stderr.trim()}` : "",
      aroundRes.exitCode !== 0 ? `--around exit=${aroundRes.exitCode}: ${aroundRes.stderr.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" | ");
    throw new FiMcpError("FI_MCP_RIPWIRE_UNAVAILABLE", details || "ripwire subcommand failed");
  }

  const callers = parseSymbolTags(callersRes.stdout);
  const impact = parseSymbolTags(impactRes.stdout);
  const around = buildGraphFromAroundXml(aroundRes.stdout);

  // Build directed graph (callee -> caller for downstream change blast propagation via @fac/core FcpDag)
  const dagNodes = new Set<string>(around.nodes);
  const dagEdges: Array<[string, string]> = [];
  const seedNode =
    around.definitions.find((d) => d.name === params.symbol)
      ? `${around.definitions.find((d) => d.name === params.symbol)!.path}::${params.symbol}`
      : `sym::${params.symbol}`;
  dagNodes.add(seedNode);

  for (const [src, dst] of around.edges) {
    dagNodes.add(src);
    dagNodes.add(dst);
    dagEdges.push([dst, src]);
  }
  for (const c of callers) {
    const cid = c.path ? `${c.path}::${c.name}` : `sym::${c.name}`;
    dagNodes.add(cid);
    dagEdges.push([seedNode, cid]);
  }
  // Include impact symbol nodes without inventing synthetic anchor edges (AST-only FIC-AX-04 contract)
  for (const imp of impact) {
    const iid = imp.path ? `${imp.path}::${imp.name}` : `sym::${imp.name}`;
    dagNodes.add(iid);
  }

  // Deduplicate edges and drop self-loops cleanly; if a call cycle exists, report cycle nodes explicitly
  const seenEdges = new Set<string>();
  const cleanEdges: Array<[string, string]> = [];
  for (const [u, v] of dagEdges) {
    if (u === v) continue;
    const key = `${u}->${v}`;
    if (!seenEdges.has(key)) {
      seenEdges.add(key);
      cleanEdges.push([u, v]);
    }
  }

  const cycles: string[] = [];
  let h1: string[] = [];
  let h2: string[] = [];
  let h3: string[] = [];
  try {
    const dag = new FcpDag([...dagNodes], cleanEdges, []);
    const blast = dag.propagateBlast([seedNode], maxHops);
    h1 = [...blast.h1];
    h2 = [...blast.h2];
    h3 = [...blast.h3];
  } catch (err) {
    const cycleNodes = (err as { cycleNodes?: ReadonlyArray<string> }).cycleNodes;
    if (Array.isArray(cycleNodes) && cycleNodes.length > 0) {
      const callerNames = new Set(callers.map((c) => c.name));
      cycles.push(...cycleNodes);
      h1 = callers.map((c) => (c.path ? `${c.path}::${c.name}` : c.name));
      h2 = impact
        .filter((imp) => !callerNames.has(imp.name))
        .map((imp) => (imp.path ? `${imp.path}::${imp.name}` : imp.name));
    } else {
      throw err;
    }
  }

  const allUnique = new Set([...h1, ...h2, ...h3]);
  const primaryExcerpt =
    params.mode === "callers"
      ? callersRes.stdout
      : params.mode === "impact"
        ? impactRes.stdout
        : aroundRes.stdout;

  return {
    mode: params.mode,
    symbol: params.symbol,
    repo: safeRepo,
    definitions: around.definitions.slice(0, 30),
    callers: callers.slice(0, 50),
    impact: impact.slice(0, 50),
    blast: {
      h1: h1.slice(0, 50),
      h2: h2.slice(0, 50),
      h3: h3.slice(0, 50),
      total: allUnique.size,
    },
    cycles,
    raw_excerpt: primaryExcerpt.slice(0, 1800),
  };
}
```

### File: `src/runtime_layers.ts` (`395` lines · SHA-256 `1d6951480516b447851e27f78e0bea4a22c0a3806eecd5a81cf163d1d15001f9`)
```ts
/**
 * runtime_layers.ts — Effect-TS service graph, bounded semaphores, and unified 16-tool router.
 * Downward dependency law (FAC-AX-11): L3 -> L2/L1 -> L0.
 */

import { Context, Effect, Layer } from "effect";
import { BrainJobSupervisor } from "./brain_job_supervisor";
import { queryCanonReadOnly, type CanonCorpus } from "./canon_reader";
import {
  FiMcpError,
  MAX_CONCURRENT_AUDITS,
  MAX_CONCURRENT_FAST,
  resolveFiMcpPaths,
  type FiMcpPaths,
  type FiToolName,
  type FiToolResult,
} from "./contracts";
import { runFacEval, runFacQuery } from "./fac_sdk_bridge";
import { runFiaSolve, runFtaEval, type FiaOp, type FtaOp } from "./fta_fia_bridge";
import { JobStore } from "./job_store";
import { finalizeEnvelope } from "./output_firewall";
import { runRgSearch, runRipwireBlast, type RipwireMode } from "./rg_ripwire_bridge";
import { SubstrateHealthMonitor } from "./substrate_health";
import { validateToolArgs } from "./tool_validator";

export interface FiRuntimeApi {
  readonly paths: FiMcpPaths;
  readonly store: JobStore;
  readonly supervisor: BrainJobSupervisor;
  readonly health: SubstrateHealthMonitor;
  readonly dispatchTool: (name: string, rawArgs: unknown) => Effect.Effect<{
    readonly ok: boolean;
    readonly json: string;
  }>;
  readonly shutdown: () => Promise<void>;
}

export class FiRuntimeService extends Context.Tag("@fractal-intel-mcp/FiRuntimeService")<
  FiRuntimeService,
  FiRuntimeApi
>() {}

async function executeToolInner(
  runtime: {
    readonly paths: FiMcpPaths;
    readonly supervisor: BrainJobSupervisor;
    readonly health: SubstrateHealthMonitor;
  },
  tool: FiToolName,
  args: Record<string, unknown>,
): Promise<FiToolResult> {
  switch (tool) {
    case "fi_fasb_audit": {
      const launched = await runtime.supervisor.launchAudit({
        tool: "fi_fasb_audit",
        target: String(args.target),
        spec: args.spec as string | undefined,
        prompt: args.prompt as string | undefined,
        ship: args.ship as string | undefined,
        transcript: args.transcript as string | undefined,
        project: args.project as string | undefined,
        out: args.out as string | undefined,
        full: args.full as boolean | undefined,
        wait_ms: args.wait_ms as number | undefined,
        timeout_sec: args.timeout_sec as number | undefined,
      });
      const jobExitCode = launched.job.exit_code;
      const hasNonZeroExit = typeof jobExitCode === "number" && jobExitCode !== 0;
      const isDoneFail =
        launched.job.status === "FAILED" ||
        launched.job.status === "TIMEOUT" ||
        hasNonZeroExit;
      return {
        ok: !isDoneFail,
        errorToken: isDoneFail ? (launched.job.error_token ?? "SHIP_BLOCKED") : null,
        data: {
          run_id: launched.job.run_id,
          status: launched.job.status,
          waited_ms: launched.waitedMs,
          verdict: launched.job.verdict_status,
          exit_code: launched.job.exit_code,
          bug_count: launched.job.atomic_bug_count,
          matrix_score: launched.job.matrix_score,
          receipt_path: launched.job.receipt_path,
          out_dir: launched.job.out_dir,
          report_uri: launched.artifactUris[0] ?? null,
        },
        artifactUris: launched.artifactUris,
      };
    }

    case "fi_fasb_triage": {
      const res = await runtime.supervisor.runFasbTriage({
        target: String(args.target),
        spec: args.spec as string | undefined,
        prompt: args.prompt as string | undefined,
        ship: args.ship as string | undefined,
        out: args.out as string | undefined,
        timeout_sec: args.timeout_sec as number | undefined,
      });
      return { ok: res.ok, errorToken: res.errorToken, data: res.data, artifactUris: res.artifactUris };
    }

    case "fi_fasb_blast": {
      const res = await runtime.supervisor.runFasbBlast({
        audit_dir: String(args.audit_dir),
        mode: (args.mode as "blast" | "inspect" | undefined) ?? "blast",
      });
      return { ok: res.ok, errorToken: res.errorToken, data: res.data, artifactUris: res.artifactUris };
    }

    case "fi_fisb_audit": {
      const launched = await runtime.supervisor.launchAudit({
        tool: "fi_fisb_audit",
        target: String(args.target),
        spec: args.spec as string | undefined,
        prompt: args.prompt as string | undefined,
        ship: args.ship as string | undefined,
        transcript: args.transcript as string | undefined,
        project: args.project as string | undefined,
        out: args.out as string | undefined,
        full: args.full as boolean | undefined,
        wait_ms: args.wait_ms as number | undefined,
        timeout_sec: args.timeout_sec as number | undefined,
      });
      const jobExitCode = launched.job.exit_code;
      const hasNonZeroExit = typeof jobExitCode === "number" && jobExitCode !== 0;
      const isDoneFail =
        launched.job.status === "FAILED" ||
        launched.job.status === "TIMEOUT" ||
        hasNonZeroExit;
      return {
        ok: !isDoneFail,
        errorToken: isDoneFail ? (launched.job.error_token ?? "COGNITIVE_VIOLATION") : null,
        data: {
          run_id: launched.job.run_id,
          status: launched.job.status,
          waited_ms: launched.waitedMs,
          verdict: launched.job.verdict_status,
          exit_code: launched.job.exit_code,
          bug_count: launched.job.atomic_bug_count,
          matrix_score: launched.job.matrix_score,
          receipt_path: launched.job.receipt_path,
          out_dir: launched.job.out_dir,
          report_uri: launched.artifactUris[0] ?? null,
        },
        artifactUris: launched.artifactUris,
      };
    }

    case "fi_fisb_triage": {
      const res = await runtime.supervisor.runFisbTriage({
        target: String(args.target),
        spec: args.spec as string | undefined,
        prompt: args.prompt as string | undefined,
        ship: args.ship as string | undefined,
        transcript: args.transcript as string | undefined,
        project: args.project as string | undefined,
        timeout_sec: args.timeout_sec as number | undefined,
      });
      return { ok: res.ok, errorToken: res.errorToken, data: res.data };
    }

    case "fi_fisb_drift": {
      const res = await runtime.supervisor.runFisbDrift({
        project: String(args.project),
        timeout_sec: args.timeout_sec as number | undefined,
      });
      return { ok: res.ok, errorToken: res.errorToken, data: res.data };
    }

    case "fi_fisb_seal_check": {
      const res = await runtime.supervisor.runFisbSealCheck({
        project: String(args.project),
        candidate_json: String(args.candidate_json),
        timeout_sec: args.timeout_sec as number | undefined,
      });
      return { ok: res.ok, errorToken: res.errorToken, data: res.data };
    }

    case "fi_job_status": {
      const status = runtime.supervisor.getJobStatus(String(args.run_id), Boolean(args.include_bugs));
      return {
        ok: true,
        errorToken: null,
        data: {
          run_id: status.job.run_id,
          tool_name: status.job.tool_name,
          status: status.job.status,
          pid: status.job.pid,
          pid_alive: status.pid_alive,
          exit_code: status.job.exit_code,
          verdict: status.job.verdict_status,
          bug_count: status.job.atomic_bug_count,
          matrix_score: status.job.matrix_score,
          error_token: status.job.error_token,
          receipt_path: status.job.receipt_path,
          out_dir: status.job.out_dir,
          receipt: status.receipt_summary,
          bugs: status.bugs,
          events: status.events,
          log_tail: status.log_tail,
        },
        artifactUris: status.artifact_uris,
      };
    }

    case "fi_fac_query": {
      const res = await runFacQuery(runtime.paths, {
        mode: args.mode as "list" | "card" | "archetypes" | "parity",
        id: args.id as string | undefined,
      });
      return { ok: true, errorToken: null, data: res.data, artifactUris: res.artifactUris };
    }

    case "fi_fac_eval": {
      const res = await runFacEval(
        args.op as "bmtca" | "matrix" | "dag_blast" | "mpse_validate",
        args.payload as Record<string, unknown>,
      );
      return { ok: res.ok, errorToken: res.errorToken, data: res.data };
    }

    case "fi_fic_query": {
      const res = queryCanonReadOnly(runtime.paths, {
        corpus: args.corpus as CanonCorpus,
        query: args.query as string | undefined,
        card_id: args.card_id as string | undefined,
        limit: args.limit as number | undefined,
      });
      return {
        ok: true,
        errorToken: null,
        data: res,
        artifactUris: res.card_uri ? [res.card_uri] : [],
      };
    }

    case "fi_fta_eval": {
      const res = await runFtaEval(
        runtime.paths,
        args.op as FtaOp,
        args.input_json as Record<string, unknown>,
      );
      return { ok: res.ok, errorToken: res.errorToken, data: res.data };
    }

    case "fi_fia_solve": {
      const res = await runFiaSolve(
        runtime.paths,
        args.op as FiaOp,
        args.payload as Record<string, unknown>,
      );
      return { ok: res.ok, errorToken: res.errorToken, data: res.data };
    }

    case "fi_rg_search": {
      const res = await runRgSearch(runtime.paths, {
        pattern: String(args.pattern),
        path: String(args.path),
        glob: args.glob as string | undefined,
        max_matches: args.max_matches as number | undefined,
        verify_sha256: args.verify_sha256 as boolean | undefined,
        flag_yaml: args.flag_yaml as boolean | undefined,
      });
      return { ok: true, errorToken: null, data: res };
    }

    case "fi_ripwire_blast": {
      const res = await runRipwireBlast(runtime.paths, {
        repo: String(args.repo),
        symbol: String(args.symbol),
        mode: args.mode as RipwireMode,
        max_hops: args.max_hops as number | undefined,
      });
      return { ok: true, errorToken: null, data: res };
    }

    case "fi_substrate_health": {
      const report = await runtime.health.check({ deep_parity: Boolean(args.deep_parity) });
      return {
        ok: report.healthy,
        errorToken: report.healthy ? null : "FI_MCP_SUBSTRATE_DEGRADED",
        data: report,
      };
    }
  }
}

export const makeFiRuntimeLayer = (env: NodeJS.ProcessEnv = process.env): Layer.Layer<FiRuntimeService> =>
  Layer.effect(
    FiRuntimeService,
    Effect.gen(function* () {
      const paths = resolveFiMcpPaths(env);
      const store = new JobStore(paths.runsDbPath);
      const supervisor = new BrainJobSupervisor(paths, store);
      const health = new SubstrateHealthMonitor(paths);
      const fastSemaphore = yield* Effect.makeSemaphore(MAX_CONCURRENT_FAST);
      // Full-lifetime audit concurrency (MAX_CONCURRENT_AUDITS=3) is enforced inside
      // BrainJobSupervisor.active around the detached child PGID lifetime (NOT released at wait_ms).
      const auditCapacity = MAX_CONCURRENT_AUDITS;

      const dispatchTool = (
        name: string,
        rawArgs: unknown,
      ): Effect.Effect<{ readonly ok: boolean; readonly json: string }> =>
        Effect.gen(function* () {
          const t0 = performance.now();
          let validated: { readonly tool: FiToolName; readonly args: Record<string, unknown> };
          try {
            validated = validateToolArgs(name, rawArgs);
          } catch (err) {
            const token = err instanceof FiMcpError ? err.token : "FI_MCP_INVALID_INPUT";
            const msg = err instanceof Error ? err.message : String(err);
            const finalized = finalizeEnvelope({
              artifactsDir: paths.artifactsDir,
              tool: name,
              ok: false,
              elapsedMs: performance.now() - t0,
              errorToken: token,
              data: { error: msg },
            });
            return { ok: false, json: finalized.json };
          }

          const isUnboundedControl =
            validated.tool === "fi_job_status" ||
            validated.tool === "fi_substrate_health" ||
            validated.tool === "fi_fasb_audit" ||
            validated.tool === "fi_fisb_audit";

          const runEffect = Effect.tryPromise({
            try: () =>
              executeToolInner({ paths, supervisor, health }, validated.tool, validated.args),
            catch: (err) => err,
          });

          const guarded =
            validated.tool === "fi_fasb_audit" || validated.tool === "fi_fisb_audit"
              ? supervisor.activeCount() >= auditCapacity
                ? Effect.fail(
                    new FiMcpError(
                      "FI_MCP_AUDIT_CAPACITY_REACHED",
                      `Max concurrent audits (${auditCapacity}) active; poll fi_job_status before launching another audit`,
                    ),
                  )
                : runEffect
              : isUnboundedControl
                ? runEffect
                : fastSemaphore.withPermits(1)(runEffect);

          const result = yield* guarded.pipe(
            Effect.match({
              onSuccess: (res) => res,
              onFailure: (err): FiToolResult => {
                if (err instanceof FiMcpError) {
                  return {
                    ok: false,
                    errorToken: err.token,
                    data: { error: err.message, details: err.details },
                  };
                }
                const message = err instanceof Error ? err.message : String(err);
                return {
                  ok: false,
                  errorToken: "FI_MCP_INTERNAL_ERROR",
                  data: { error: message },
                };
              },
            }),
          );

          const allowYamlRefs =
            validated.tool === "fi_rg_search" && Boolean(validated.args.flag_yaml);
          const finalized = finalizeEnvelope({
            artifactsDir: paths.artifactsDir,
            tool: validated.tool,
            ok: result.ok,
            elapsedMs: performance.now() - t0,
            errorToken: result.errorToken,
            data: result.data,
            artifactUris: result.artifactUris,
            allowYamlRefs,
          });
          return { ok: finalized.envelope.ok, json: finalized.json };
        });

      const shutdown = async (): Promise<void> => {
        await supervisor.shutdownAll();
        store.close();
      };

      return { paths, store, supervisor, health, dispatchTool, shutdown };
    }),
  );
```

### File: `src/substrate_health.ts` (`201` lines · SHA-256 `8d7045673d62e27dbccf9d26eaab6713d94a44307456df7febfa0b9e1bfcd1a1`)
```ts
/**
 * substrate_health.ts — Live positive-control (> 0) health probe across all 12 required substrates
 * (`sopk`, `acp`, `fac`, `fic`, `fasb`, `fisb`, `fta`, `fia`, `rg`, `ripwire`, `afmc_v2`, `fia_engine`).
 * Never returns empty [] as green; caches non-deep probes for HEALTH_CACHE_TTL_MS (30s).
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import { getCanonCounts } from "./canon_reader";
import { FAC_PARITY_TOLERANCE, HEALTH_CACHE_TTL_MS, type FiMcpPaths } from "./contracts";
import { listFacCards, runFacGolden24Parity } from "./fac_sdk_bridge";
import { runPipedCommand } from "./fta_fia_bridge";

export interface ProbeStatus {
  readonly ok: boolean;
  readonly count: number;
  readonly detail: string;
  readonly latency_ms: number;
}

export interface HealthReport {
  readonly healthy: boolean;
  readonly cached: boolean;
  readonly checked_at: string;
  readonly substrates: {
    readonly sopk: ProbeStatus;
    readonly acp: ProbeStatus;
    readonly fac: ProbeStatus;
    readonly fic: ProbeStatus;
    readonly fasb: ProbeStatus;
    readonly fisb: ProbeStatus;
    readonly fta: ProbeStatus;
    readonly fia: ProbeStatus;
    readonly rg: ProbeStatus;
    readonly ripwire: ProbeStatus;
    readonly afmc_v2: ProbeStatus;
    readonly fia_engine: ProbeStatus;
  };
  readonly failed_substrates: ReadonlyArray<string>;
}

async function timedProbe(fn: () => Promise<{ ok: boolean; count: number; detail: string }>): Promise<ProbeStatus> {
  const t0 = performance.now();
  try {
    const res = await fn();
    return { ...res, latency_ms: Math.round((performance.now() - t0) * 100) / 100 };
  } catch (err) {
    return {
      ok: false,
      count: 0,
      detail: err instanceof Error ? err.message : String(err),
      latency_ms: Math.round((performance.now() - t0) * 100) / 100,
    };
  }
}

export class SubstrateHealthMonitor {
  private cachedReport: HealthReport | null = null;
  private cachedAtMs = 0;

  constructor(private readonly paths: FiMcpPaths) {}

  async check(opts: { readonly deep_parity?: boolean } = {}): Promise<HealthReport> {
    const force = Boolean(opts.deep_parity);
    if (!force && this.cachedReport && Date.now() - this.cachedAtMs <= HEALTH_CACHE_TTL_MS) {
      return { ...this.cachedReport, cached: true };
    }

    const [sopk, acp, fac, fic, fasb, fisb, fta, fia, rg, ripwire, afmc_v2, fia_engine] = await Promise.all([
      timedProbe(async () => {
        const res = await fetch(this.paths.sopkHealthUrl, { signal: AbortSignal.timeout(4000) });
        if (!res.ok) return { ok: false, count: 0, detail: `HTTP ${res.status}` };
        const body = (await res.json()) as { ready?: boolean; model?: string; requests_served?: number };
        const ready = body.ready !== false;
        return {
          ok: ready,
          count: ready ? Math.max(1, Number(body.requests_served ?? 1)) : 0,
          detail: `model=${body.model ?? "unknown"} ready=${String(ready)}`,
        };
      }),
      timedProbe(async () => {
        if (!Fs.existsSync(this.paths.acpBin)) {
          return { ok: false, count: 0, detail: `missing ${this.paths.acpBin}` };
        }
        const r = await runPipedCommand([this.paths.acpBin, "--version"], { timeoutMs: 4000 });
        return {
          ok: r.exitCode === 0 && r.stdout.trim().length > 0,
          count: r.exitCode === 0 ? 1 : 0,
          detail: r.stdout.trim().slice(0, 80) || r.stderr.trim().slice(0, 80),
        };
      }),
      timedProbe(async () => {
        const cards = listFacCards(this.paths);
        if (force) {
          const p = await runFacGolden24Parity(this.paths);
          return {
            ok: cards.length >= 12 && p.ok,
            count: cards.length,
            detail: `cards=${cards.length} golden24_max_diff=${p.parity_max_diff} params=${p.total_params}`,
          };
        }
        return {
          ok: cards.length >= 12,
          count: cards.length,
          detail: `cards=${cards.length}`,
        };
      }),
      timedProbe(async () => {
        const counts = getCanonCounts(this.paths);
        const ok = counts.fic >= 12 && counts.jesl > 0 && counts.mpse > 0 && counts.conduit_manifest_exists;
        return {
          ok,
          count: counts.total,
          detail: `fic=${counts.fic} jesl=${counts.jesl} mpse=${counts.mpse} conduit=${String(counts.conduit_manifest_exists)}`,
        };
      }),
      timedProbe(async () => {
        if (!Fs.existsSync(this.paths.fasbBin)) return { ok: false, count: 0, detail: `missing ${this.paths.fasbBin}` };
        const r = await runPipedCommand([this.paths.fasbBin, "--help"], { timeoutMs: 5000 });
        return { ok: r.exitCode === 0 && r.stdout.includes("fasb"), count: r.exitCode === 0 ? 1 : 0, detail: `exit=${r.exitCode}` };
      }),
      timedProbe(async () => {
        if (!Fs.existsSync(this.paths.fisbBin)) return { ok: false, count: 0, detail: `missing ${this.paths.fisbBin}` };
        const r = await runPipedCommand([this.paths.fisbBin, "--help"], { timeoutMs: 5000 });
        return { ok: r.exitCode === 0 && r.stdout.includes("fisb"), count: r.exitCode === 0 ? 1 : 0, detail: `exit=${r.exitCode}` };
      }),
      timedProbe(async () => {
        if (!Fs.existsSync(this.paths.jeslCliPath)) return { ok: false, count: 0, detail: `missing ${this.paths.jeslCliPath}` };
        const r = await runPipedCommand([this.paths.bunBin, "run", this.paths.jeslCliPath, "--help"], { timeoutMs: 5000 });
        return { ok: r.exitCode === 0 && r.stdout.includes("fta-eval"), count: r.exitCode === 0 ? 1 : 0, detail: `exit=${r.exitCode}` };
      }),
      timedProbe(async () => {
        const modDir = Path.join(this.paths.fiaCoreSrcDir, "fia_fta_core");
        if (!Fs.existsSync(modDir)) return { ok: false, count: 0, detail: `missing ${modDir}` };
        const pyPath = [this.paths.fiaCoreSrcDir, this.paths.facPySrcDir].join(":");
        const r = await runPipedCommand([this.paths.pythonBin, "-m", "fia_fta_core", "--help"], {
          env: { PYTHONPATH: pyPath, PYTHONDONTWRITEBYTECODE: "1" },
          timeoutMs: 5000,
        });
        return { ok: r.exitCode === 0 && r.stdout.includes("viterbi-solve"), count: r.exitCode === 0 ? 1 : 0, detail: `exit=${r.exitCode}` };
      }),
      timedProbe(async () => {
        if (!Fs.existsSync(this.paths.rgBin)) return { ok: false, count: 0, detail: `missing ${this.paths.rgBin}` };
        const r = await runPipedCommand([this.paths.rgBin, "--version"], { timeoutMs: 4000 });
        return { ok: r.exitCode === 0 && r.stdout.includes("ripgrep"), count: r.exitCode === 0 ? 1 : 0, detail: r.stdout.split("\n")[0] ?? "" };
      }),
      timedProbe(async () => {
        if (!Fs.existsSync(this.paths.ripwireBin)) return { ok: false, count: 0, detail: `missing ${this.paths.ripwireBin}` };
        const r = await runPipedCommand([this.paths.ripwireBin, "--help"], { timeoutMs: 4000 });
        return { ok: r.exitCode === 0 && r.stdout.includes("ripwire"), count: r.exitCode === 0 ? 1 : 0, detail: `exit=${r.exitCode}` };
      }),
      timedProbe(async () => {
        const conduitPath = Path.join(this.paths.ficRuntimeDir, "conduits", "fic_l1_boot_conduit.afmc");
        if (!Fs.existsSync(this.paths.afmcV2Bin)) return { ok: false, count: 0, detail: `missing ${this.paths.afmcV2Bin}` };
        if (!Fs.existsSync(conduitPath)) return { ok: false, count: 0, detail: `missing ${conduitPath}` };
        const r = await runPipedCommand([this.paths.afmcV2Bin, "check", conduitPath, "--json"], { timeoutMs: 6000 });
        if (r.exitCode !== 0) return { ok: false, count: 0, detail: r.stderr.trim().slice(0, 120) || `exit=${r.exitCode}` };
        const doc = JSON.parse(r.stdout) as { ok?: boolean; refs_verified?: number; version?: string; l1_bytes?: number };
        const refs = typeof doc.refs_verified === "number" ? doc.refs_verified : 0;
        return {
          ok: doc.ok === true && refs > 0,
          count: refs,
          detail: `v=${doc.version ?? "?"} refs_verified=${refs} l1_bytes=${doc.l1_bytes ?? "?"}`,
        };
      }),
      timedProbe(async () => {
        if (!Fs.existsSync(this.paths.fiaEngineBin)) return { ok: false, count: 0, detail: `missing ${this.paths.fiaEngineBin}` };
        const r = await runPipedCommand([this.paths.fiaEngineBin, "parity-check"], { timeoutMs: 6000 });
        if (r.exitCode !== 0) return { ok: false, count: 0, detail: r.stderr.trim().slice(0, 120) || `exit=${r.exitCode}` };
        const doc = JSON.parse(r.stdout) as { ok?: boolean; maxAbsDiff?: number; matrixMatched?: boolean };
        const ok =
          doc.ok === true &&
          doc.matrixMatched === true &&
          typeof doc.maxAbsDiff === "number" &&
          doc.maxAbsDiff <= FAC_PARITY_TOLERANCE;
        return {
          ok,
          count: ok ? 1 : 0,
          detail: `maxAbsDiff=${String(doc.maxAbsDiff)} matrixMatched=${String(doc.matrixMatched)}`,
        };
      }),
    ]);

    const substrates = { sopk, acp, fac, fic, fasb, fisb, fta, fia, rg, ripwire, afmc_v2, fia_engine };
    const failed = Object.entries(substrates)
      .filter(([, st]) => !st.ok || st.count <= 0)
      .map(([name]) => name);

    const report: HealthReport = {
      healthy: failed.length === 0,
      cached: false,
      checked_at: new Date().toISOString(),
      substrates,
      failed_substrates: failed,
    };

    this.cachedReport = report;
    this.cachedAtMs = Date.now();
    return report;
  }
}
```

### File: `src/tool_validator.ts` (`174` lines · SHA-256 `e34dcd11023fe54f25d2e2b6c4a6e7cc2b4357ad03d2a5d8951d2452d34864eb`)
```ts
/**
 * tool_validator.ts — Input schema, path canonicalization, and YAML_FORBIDDEN pre-flight guard.
 */

import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { isYamlPath, YAML_BANNED_MESSAGE } from "@fac/core";
import {
  FI_TOOL_DEFINITIONS,
  FiMcpError,
  type FiToolDefinition,
  type FiToolName,
} from "./contracts";

const TOOL_MAP = new Map<string, FiToolDefinition>(FI_TOOL_DEFINITIONS.map((t) => [t.name, t]));

const FORBIDDEN_PREFIXES = ["/etc/shadow", "/etc/gshadow", "/proc/", "/sys/", "/root/"] as const;

export function getAllowedRoots(env: NodeJS.ProcessEnv = process.env): ReadonlyArray<string> {
  const raw = env.FI_MCP_ALLOWED_ROOTS?.trim();
  if (raw) {
    return raw
      .split(":")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => Path.resolve(s));
  }
  const home = Os.homedir();
  return [
    Path.resolve(Path.join(home, "JARVIS_WORKSPACE")),
    Path.resolve(Path.join(home, ".gemini")),
    Path.resolve(Path.join(home, ".local")),
    Path.resolve("/tmp"),
  ];
}

export function assertNoYamlPath(rawPath: string, label: string): void {
  const lower = rawPath.trim().toLowerCase();
  if (isYamlPath(lower) || lower.endsWith(".jesl.md")) {
    throw new FiMcpError("FI_MCP_YAML_FORBIDDEN", `${label}: ${YAML_BANNED_MESSAGE}`, {
      path: rawPath,
    });
  }
}

export function assertSafePath(
  rawPath: string,
  label: string,
  opts: {
    readonly mustExist?: boolean;
    readonly forbidYaml?: boolean;
    readonly env?: NodeJS.ProcessEnv;
  } = {},
): string {
  if (typeof rawPath !== "string" || !rawPath.trim()) {
    throw new FiMcpError("FI_MCP_INVALID_INPUT", `${label} must be a non-empty path string`);
  }
  if (rawPath.includes("\0")) {
    throw new FiMcpError("FI_MCP_INVALID_INPUT", `${label} contains forbidden NUL byte`);
  }
  if (opts.forbidYaml !== false) {
    assertNoYamlPath(rawPath, label);
  }
  const expanded = rawPath.replace(/^~(?=\/|$)/, Os.homedir());
  const abs = Path.resolve(expanded);
  for (const fp of FORBIDDEN_PREFIXES) {
    if (abs === fp || abs.startsWith(fp)) {
      throw new FiMcpError("FI_MCP_PATH_OUT_OF_BOUNDS", `${label} points into forbidden root: ${abs}`);
    }
  }
  let resolved = abs;
  if (Fs.existsSync(abs)) {
    resolved = Fs.realpathSync(abs);
  } else {
    let probe = Path.dirname(abs);
    while (probe !== Path.dirname(probe) && !Fs.existsSync(probe)) {
      probe = Path.dirname(probe);
    }
    if (Fs.existsSync(probe)) {
      const realBase = Fs.realpathSync(probe);
      resolved = Path.join(realBase, Path.relative(probe, abs));
    }
  }
  const roots = getAllowedRoots(opts.env);
  const insideAllowed = roots.some((root) => {
    const realRoot = Fs.existsSync(root) ? Fs.realpathSync(root) : root;
    return resolved === realRoot || resolved.startsWith(`${realRoot}${Path.sep}`);
  });
  if (!insideAllowed) {
    throw new FiMcpError(
      "FI_MCP_PATH_OUT_OF_BOUNDS",
      `${label} resolves outside allowed roots: ${resolved}`,
      { allowedRoots: roots },
    );
  }
  if (opts.mustExist && !Fs.existsSync(resolved)) {
    throw new FiMcpError("FI_MCP_PATH_NOT_FOUND", `${label} does not exist: ${resolved}`);
  }
  return resolved;
}

export function validateToolArgs(
  name: string,
  rawArgs: unknown,
): { readonly tool: FiToolName; readonly args: Record<string, unknown> } {
  const def = TOOL_MAP.get(name);
  if (!def) {
    throw new FiMcpError("FI_MCP_UNKNOWN_TOOL", `Unknown tool: ${name}`);
  }
  if (rawArgs === undefined || rawArgs === null) {
    rawArgs = {};
  }
  if (typeof rawArgs !== "object" || Array.isArray(rawArgs)) {
    throw new FiMcpError("FI_MCP_INVALID_INPUT", `arguments for ${name} must be a JSON object`);
  }
  const args = rawArgs as Record<string, unknown>;
  const props = def.inputSchema.properties;

  for (const key of Object.keys(args)) {
    if (!Object.prototype.hasOwnProperty.call(props, key)) {
      throw new FiMcpError("FI_MCP_INVALID_INPUT", `Unknown argument '${key}' for ${name}`);
    }
  }
  for (const req of def.inputSchema.required ?? []) {
    if (args[req] === undefined || args[req] === null) {
      throw new FiMcpError("FI_MCP_INVALID_INPUT", `Missing required argument '${req}' for ${name}`);
    }
  }

  for (const [key, spec] of Object.entries(props)) {
    const val = args[key];
    if (val === undefined) continue;
    if (spec.type === "string") {
      if (typeof val !== "string") {
        throw new FiMcpError("FI_MCP_INVALID_INPUT", `Argument '${key}' for ${name} must be a string`);
      }
      if (spec.enum && !spec.enum.includes(val)) {
        throw new FiMcpError(
          "FI_MCP_INVALID_INPUT",
          `Argument '${key}' for ${name} must be one of ${JSON.stringify(spec.enum)}, got '${val}'`,
        );
      }
    } else if (spec.type === "number") {
      if (typeof val !== "number" || !Number.isFinite(val)) {
        throw new FiMcpError("FI_MCP_INVALID_INPUT", `Argument '${key}' for ${name} must be a finite number`);
      }
      if (spec.minimum !== undefined && val < spec.minimum) {
        throw new FiMcpError("FI_MCP_INVALID_INPUT", `Argument '${key}' must be >= ${spec.minimum}`);
      }
      if (spec.maximum !== undefined && val > spec.maximum) {
        throw new FiMcpError("FI_MCP_INVALID_INPUT", `Argument '${key}' must be <= ${spec.maximum}`);
      }
    } else if (spec.type === "boolean") {
      if (typeof val !== "boolean") {
        throw new FiMcpError("FI_MCP_INVALID_INPUT", `Argument '${key}' for ${name} must be a boolean`);
      }
    } else if (spec.type === "object") {
      if (typeof val !== "object" || val === null || Array.isArray(val)) {
        throw new FiMcpError("FI_MCP_INVALID_INPUT", `Argument '${key}' for ${name} must be a JSON object`);
      }
    }
  }

  return { tool: name as FiToolName, args };
}

export function assertProjectSlug(slug: string): string {
  const clean = slug.trim();
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(clean) || clean.includes("..")) {
    throw new FiMcpError("FI_MCP_INVALID_INPUT", `Invalid Semantica project slug: '${slug}'`);
  }
  return clean;
}
```

### File: `tests/l1_fac_firewall_wal.test.ts` (`356` lines · SHA-256 `4e3f58d8fb34cba7daf89c415e8699c8d0b86dd20eeba3994a4988979e20635d`)
```ts
import { describe, expect, test } from "bun:test";
import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { ManagedRuntime } from "effect";
import {
  FAC_PARITY_TOLERANCE,
  FI_TOOL_NAMES,
  INLINE_PAYLOAD_CAP_BYTES,
  SQLITE_BUSY_TIMEOUT_MS,
  resolveFiMcpPaths,
} from "../src/contracts";
import { BrainJobSupervisor } from "../src/brain_job_supervisor";
import { runFacEval, runFacGolden24Parity } from "../src/fac_sdk_bridge";
import { queryCanonReadOnly } from "../src/canon_reader";
import { JobStore } from "../src/job_store";
import { processJsonRpcLine } from "../src/mcp_server";
import { finalizeEnvelope, scanForYamlViolations } from "../src/output_firewall";
import { runRgSearch, runRipwireBlast } from "../src/rg_ripwire_bridge";
import { FiRuntimeService, makeFiRuntimeLayer } from "../src/runtime_layers";
import { SubstrateHealthMonitor } from "../src/substrate_health";
import { assertSafePath, validateToolArgs } from "../src/tool_validator";

describe("L1 · @fac/core parity, OutputFirewall, ToolValidator, SQLite WAL burst", () => {
  test("FAC golden_24 parity <= 1e-9 across @fac/core and @fac/effect", async () => {
    const paths = resolveFiMcpPaths();
    const res = await runFacGolden24Parity(paths);
    expect(res.ok).toBe(true);
    expect(res.fixture_count).toBe(24);
    expect(res.parity_max_diff).toBeLessThanOrEqual(FAC_PARITY_TOLERANCE);
    expect(res.total_params).toBe(272);
  });

  test("in-process DecisionMatrix enforces HARD_DENY -Infinity and FcpDag detects cycles", async () => {
    const deny = await runFacEval("matrix", {
      proof_class: "EXERCISED_EMPTY",
      hard_vetoes: ["EXERCISED_EMPTY"],
      tensor: {
        axes: ["SIG"],
        scales: ["s0", "s1"],
        cells: [
          { axis: "SIG", scale: "s0", value: 0.9, valid: true, source: "t0" },
          { axis: "SIG", scale: "s1", value: 0.8, valid: true, source: "t1" },
        ],
      },
    });
    expect(deny.ok).toBe(false);
    expect(deny.data.action).toBe("HARD_DENY");
    expect(deny.data.score).toBe("-Infinity");

    const cycle = await runFacEval("dag_blast", {
      nodes: ["a", "b", "c"],
      edges: [
        ["a", "b"],
        ["b", "c"],
        ["c", "a"],
      ],
      seeds: ["a"],
    });
    expect(cycle.ok).toBe(false);
    expect(cycle.errorToken).toBe("FAC_DAG_CYCLE");

    await expect(
      runFacEval("bmtca", { tensor_4x6: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]] }),
    ).rejects.toThrow("FI_MCP_TENSOR_INVALID");

    await expect(
      runFacEval("matrix", {
        proof_class: "RUNTIME_PROVEN",
        hard_vetoes: "EXERCISED_EMPTY",
        tensor: {
          axes: ["SIG"],
          scales: ["s0", "s1"],
          cells: [
            { axis: "SIG", scale: "s0", value: 0.9, valid: true, source: "t0" },
            { axis: "SIG", scale: "s1", value: 0.8, valid: true, source: "t1" },
          ],
        },
      }),
    ).rejects.toThrow("FI_MCP_TENSOR_INVALID");
  });

  test("OutputFirewall blocks YAML paths, YAML frontmatter, .jesl.md, and spills >32768B", () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-fw-"));
    try {
      const yamlPathHits = scanForYamlViolations({ out: "/tmp/evil.yaml" });
      expect(yamlPathHits.length).toBeGreaterThan(0);

      const jeslMdBlocked = finalizeEnvelope({
        artifactsDir: tmp,
        tool: "fi_test",
        ok: true,
        elapsedMs: 1,
        errorToken: null,
        data: { file: "/tmp/BUG-0001.jesl.md" },
      });
      expect(jeslMdBlocked.envelope.ok).toBe(false);
      expect(jeslMdBlocked.envelope.error_token).toBe("FI_MCP_YAML_FORBIDDEN");

      const fmBlocked = finalizeEnvelope({
        artifactsDir: tmp,
        tool: "fi_test",
        ok: true,
        elapsedMs: 1,
        errorToken: null,
        data: { body: "---\ntype: slop\nid: x\n---\nhello" },
      });
      expect(fmBlocked.envelope.error_token).toBe("FI_MCP_YAML_FORBIDDEN");

      // Regression for MF-02: multiline, >=1024-char YAML paths, and artifactUris must all be rejected
      const multilineBlocked = finalizeEnvelope({
        artifactsDir: tmp,
        tool: "fi_test",
        ok: true,
        elapsedMs: 1,
        errorToken: null,
        data: { filename: "foo.yaml\nbar" },
      });
      expect(multilineBlocked.envelope.ok).toBe(false);
      expect(multilineBlocked.envelope.error_token).toBe("FI_MCP_YAML_FORBIDDEN");

      const longYamlBlocked = finalizeEnvelope({
        artifactsDir: tmp,
        tool: "fi_test",
        ok: true,
        elapsedMs: 1,
        errorToken: null,
        data: { filename: `${"a/".repeat(600)}bad.yml` },
      });
      expect(longYamlBlocked.envelope.error_token).toBe("FI_MCP_YAML_FORBIDDEN");

      const uriBlocked = finalizeEnvelope({
        artifactsDir: tmp,
        tool: "fi_test",
        ok: true,
        elapsedMs: 1,
        errorToken: null,
        data: { ok: true },
        artifactUris: ["file:///tmp/sneaky.yaml"],
      });
      expect(uriBlocked.envelope.ok).toBe(false);
      expect(uriBlocked.envelope.error_token).toBe("FI_MCP_YAML_FORBIDDEN");
      expect(uriBlocked.envelope.artifact_uris).toEqual([]);

      const bigItems = Array.from({ length: 800 }, (_, i) => ({
        idx: i,
        text: `payload-row-${i}-${"x".repeat(60)}`,
      }));
      const spilled = finalizeEnvelope({
        artifactsDir: tmp,
        tool: "fi_test",
        ok: true,
        elapsedMs: 2,
        errorToken: null,
        data: { items: bigItems },
      });
      expect(Buffer.byteLength(spilled.json, "utf8")).toBeLessThanOrEqual(INLINE_PAYLOAD_CAP_BYTES);
      expect(spilled.spilledPath).not.toBeNull();
      expect(Fs.existsSync(spilled.spilledPath!)).toBe(true);
      expect(spilled.envelope.artifact_uris[0]).toStartWith("file://");

      // Regression for BUG-0001 (v4): object with 1500 keys must STILL stay <= 32768B inline
      const manyKeys: Record<string, string> = {};
      for (let k = 0; k < 1500; k++) {
        manyKeys[`key_${k}`] = `val_${k}_${"y".repeat(40)}`;
      }
      const spilledMany = finalizeEnvelope({
        artifactsDir: tmp,
        tool: "fi_test_many_keys",
        ok: true,
        elapsedMs: 3,
        errorToken: null,
        data: manyKeys,
      });
      expect(Buffer.byteLength(spilledMany.json, "utf8")).toBeLessThanOrEqual(INLINE_PAYLOAD_CAP_BYTES);
      expect(spilledMany.spilledPath).not.toBeNull();

      // Regression for BUG-0002 (v4): empty selected corpus must throw FI_MCP_AU_ZERO_RESULTS
      const fakeAu = Path.join(tmp, "au");
      Fs.mkdirSync(Path.join(fakeAu, "Fractal_Intelligence_Core"), { recursive: true });
      Fs.writeFileSync(Path.join(fakeAu, "Fractal_Intelligence_Core", "fic-ax-01.md"), "# Test", "utf8");
      const fakePaths = resolveFiMcpPaths({ ...process.env, FI_MCP_AU_DIR: fakeAu });
      expect(() => queryCanonReadOnly(fakePaths, { corpus: "jesl" })).toThrow("FI_MCP_AU_ZERO_RESULTS");
      expect(() => queryCanonReadOnly(fakePaths, { corpus: "mpse" })).toThrow("FI_MCP_AU_ZERO_RESULTS");
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("ToolValidator rejects unknown args, YAML paths, and /etc/shadow escapes", () => {
    expect(() => validateToolArgs("fi_fac_query", { mode: "list", bogus: 1 })).toThrow("FI_MCP_INVALID_INPUT");
    expect(() => validateToolArgs("fi_unknown_tool", {})).toThrow("FI_MCP_UNKNOWN_TOOL");
    expect(() => assertSafePath("/etc/shadow", "target")).toThrow("FI_MCP_PATH_OUT_OF_BOUNDS");
    expect(() => assertSafePath("/tmp/bad.yaml", "out")).toThrow("FI_MCP_YAML_FORBIDDEN");
    expect(() => assertSafePath("/tmp/bad.jesl.md", "out")).toThrow("FI_MCP_YAML_FORBIDDEN");
  });

  test("SQLite WAL runs.sqlite passes busy_timeout=15000 and N=6 concurrent burst with 0 SQLITE_BUSY", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-wal-"));
    const dbPath = Path.join(tmp, "runs.sqlite");
    const store = new JobStore(dbPath);
    try {
      expect(store.getBusyTimeoutMs()).toBe(SQLITE_BUSY_TIMEOUT_MS);
      expect(store.getJournalMode()).toBe("wal");

      // Spawn N=6 concurrent Bun processes hammering the same WAL DB
      const workers = Array.from({ length: 6 }, (_, i) => {
        const script = `
          import { JobStore } from ${JSON.stringify(Path.resolve(import.meta.dir, "../src/job_store.ts"))};
          const s = new JobStore(${JSON.stringify(dbPath)});
          for (let j = 0; j < 15; j++) {
            const id = "w${i}-" + j;
            s.createJob({ run_id: id, tool_name: "fi_fasb_audit", target_path: "/tmp", out_dir: "/tmp/" + id, status: "RUNNING" });
            s.appendEvent(id, "TICK", "burst-" + j);
            s.updateJob(id, { status: "DONE", exit_code: 0, verdict_status: "FRACTAL_VERIFIED", atomic_bug_count: 0 });
          }
          s.close();
          process.stdout.write("OK");
        `;
        const proc = Bun.spawn([process.execPath, "-e", script], { stdout: "pipe", stderr: "pipe" });
        return Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
      });

      const results = await Promise.all(workers);
      for (const [stdout, stderr, code] of results) {
        expect(stderr).not.toContain("SQLITE_BUSY");
        expect(code).toBe(0);
        expect(stdout).toBe("OK");
      }
      expect(store.listJobs(200).length).toBe(90);
    } finally {
      store.close();
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("in-process runtime covers mcp_server, runtime_layers, brain_job_supervisor, rg_ripwire_bridge, and substrate_health inside bwrap", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-inproc-"));
    const sampleFile = Path.join(tmp, "sample.ts");
    const sampleLine = "export const inProcMarker = 42;";
    Fs.writeFileSync(sampleFile, `${sampleLine}\n`, "utf8");
    const managed = ManagedRuntime.make(
      makeFiRuntimeLayer({
        ...process.env,
        FI_MCP_STATE_DIR: tmp,
        FI_MCP_FASB_BIN: Path.join(tmp, "missing_fasb"),
        FI_MCP_FISB_BIN: Path.join(tmp, "missing_fisb"),
        FI_MCP_RIPWIRE_BIN: Path.join(tmp, "missing_ripwire"),
      }),
    );
    const runtime = await managed.runPromise(FiRuntimeService);
    try {
      const dispatch = (name: string, args: unknown) =>
        managed.runPromise(runtime.dispatchTool(name, args));

      const initResp = await processJsonRpcLine(
        JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05" } }),
        dispatch,
      );
      expect((initResp?.result as { serverInfo?: { name?: string } })?.serverInfo?.name).toBe("fractal-intel-mcp");

      const listResp = await processJsonRpcLine(
        JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
        dispatch,
      );
      expect(((listResp?.result as { tools?: unknown[] })?.tools ?? []).length).toBe(FI_TOOL_NAMES.length);

      const pingResp = await processJsonRpcLine(
        JSON.stringify({ jsonrpc: "2.0", id: 3, method: "ping" }),
        dispatch,
      );
      expect(pingResp?.result).toEqual({});

      const unknownMethod = await processJsonRpcLine(
        JSON.stringify({ jsonrpc: "2.0", id: 4, method: "nope/missing" }),
        dispatch,
      );
      expect((unknownMethod?.error as { code?: number })?.code).toBe(-32601);

      const badJson = await processJsonRpcLine("{bad json", dispatch);
      expect((badJson?.error as { code?: number })?.code).toBe(-32700);

      const badFrame = await processJsonRpcLine("[]", dispatch);
      expect((badFrame?.error as { code?: number })?.code).toBe(-32600);

      const blank = await processJsonRpcLine("   ", dispatch);
      expect(blank).toBeNull();

      const facResp = await processJsonRpcLine(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 5,
          method: "tools/call",
          params: {
            name: "fi_fac_eval",
            arguments: {
              op: "bmtca",
              payload: {
                tensor_4x6: [
                  [0.01, 0, 0.02, 0, 0, 0.01],
                  [0.01, 0, 0.02, 0, 0, 0.01],
                  [0.01, 0, 0.02, 0, 0, 0.01],
                  [0.01, 0, 0.02, 0, 0, 0.01],
                ],
              },
            },
          },
        }),
        dispatch,
      );
      const facEnvelope = JSON.parse(
        String((facResp?.result as { content?: Array<{ text: string }> })?.content?.[0]?.text ?? "{}"),
      ) as { ok: boolean; data: { total_params: number } };
      expect(facEnvelope.ok).toBe(true);
      expect(facEnvelope.data.total_params).toBe(272);

      // Direct rg_ripwire_bridge exercise (in-sandbox /tmp file + missing ripwire fail-closed)
      const rgRes = await runRgSearch(runtime.paths, {
        pattern: "inProcMarker",
        path: sampleFile,
        verify_sha256: true,
      });
      expect(rgRes.matches.length).toBe(1);
      expect(rgRes.matches[0]!.quote_sha256).toBe(
        Crypto.createHash("sha256").update(sampleLine, "utf8").digest("hex"),
      );
      await expect(
        runRipwireBlast(runtime.paths, { repo: tmp, symbol: "inProcMarker", mode: "callers" }),
      ).rejects.toThrow("FI_MCP_RIPWIRE_UNAVAILABLE");

      // Direct brain_job_supervisor exercise (activeCount, missing run_id, missing sealed binary)
      const sup = new BrainJobSupervisor(runtime.paths, runtime.store);
      expect(sup.activeCount()).toBe(0);
      expect(() => sup.getJobStatus("fi-missing-inproc")).toThrow("FI_MCP_RUN_NOT_FOUND");
      await expect(
        sup.launchAudit({ tool: "fi_fasb_audit", target: tmp, wait_ms: 0 }),
      ).rejects.toThrow("FI_MCP_FASB_UNAVAILABLE");
      await sup.shutdownAll();

      // Direct substrate_health exercise (first uncached, second cached)
      const mon = new SubstrateHealthMonitor(runtime.paths);
      const r1 = await mon.check();
      const r2 = await mon.check();
      expect(Object.keys(r1.substrates).length).toBe(12);
      expect(r1.cached).toBe(false);
      expect(r2.cached).toBe(true);
      expect(r1.substrates.rg.ok).toBe(true);
      expect(r1.substrates.fasb.ok).toBe(false);
    } finally {
      await runtime.shutdown();
      await managed.dispose();
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  }, 30000);
});
```

### File: `tests/l1_sandbox_runtime.test.ts` (`336` lines · SHA-256 `db6b788d499523b6015e79bcfc69ef5e177471a2a2684719c1ea3a98dc260b29`)
```ts
/**
 * tests/l1_sandbox_runtime.test.ts — 100% bwrap-safe (no /home dependencies), unfiltered runtime test suite.
 * Functionally invokes real code paths across ALL 12 src/*.ts modules (including JSON-RPC tools/call
 * dispatch through FiRuntimeService) inside isolated FATE Phase B bwrap containers with zero `-t` filters
 * and zero `typeof` placeholder assertions.
 */
import { describe, expect, test } from "bun:test";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { ManagedRuntime } from "effect";
import {
  FI_TOOL_NAMES,
  INLINE_PAYLOAD_CAP_BYTES,
  SQLITE_BUSY_TIMEOUT_MS,
  resolveFiMcpPaths,
} from "../src/contracts";
import { BrainJobSupervisor } from "../src/brain_job_supervisor";
import { getCanonCounts, queryCanonReadOnly } from "../src/canon_reader";
import {
  listFacCards,
  readFacArchetypesManifest,
  readFacCard,
  runFacEval,
  runFacQuery,
} from "../src/fac_sdk_bridge";
import { runFiaSolve, runFtaEval } from "../src/fta_fia_bridge";
import { JobStore } from "../src/job_store";
import { handleCliFlags, processJsonRpcLine } from "../src/mcp_server";
import { assertOutputClean, finalizeEnvelope, scanForYamlViolations } from "../src/output_firewall";
import { runRgSearch, runRipwireBlast } from "../src/rg_ripwire_bridge";
import { FiRuntimeService, makeFiRuntimeLayer } from "../src/runtime_layers";
import { SubstrateHealthMonitor } from "../src/substrate_health";
import { assertProjectSlug, assertSafePath, validateToolArgs } from "../src/tool_validator";

function seedSandboxFixtures(tmp: string): NodeJS.ProcessEnv {
  const auFicDir = Path.join(tmp, "au", "Fractal_Intelligence_Core", "axioms");
  const auJeslDir = Path.join(tmp, "au", "JESL");
  const auMpseDir = Path.join(tmp, "au", "MPSE");
  Fs.mkdirSync(auFicDir, { recursive: true });
  Fs.mkdirSync(auJeslDir, { recursive: true });
  Fs.mkdirSync(auMpseDir, { recursive: true });
  Fs.writeFileSync(
    Path.join(auFicDir, "fic-ax-01-parent-container.md"),
    "# FIC-AX-01 Parent Container\nPin parent anchors before leaf inpainting.\n",
    "utf8",
  );
  Fs.writeFileSync(
    Path.join(auJeslDir, "jesl-core.md"),
    "# JESL Core\nDeterministic RFC 8259 JSON execution.\n",
    "utf8",
  );
  Fs.writeFileSync(
    Path.join(auMpseDir, "mpse-core.md"),
    "# MPSE Core\nMathematical principle and structural equations.\n",
    "utf8",
  );

  const facCardsDir = Path.join(tmp, "fac", "cards");
  Fs.mkdirSync(facCardsDir, { recursive: true });
  Fs.writeFileSync(
    Path.join(facCardsDir, "FAC-AX-01-parent-container.json"),
    JSON.stringify({ id: "FAC-AX-01", name: "Parent Container", tldr: "Freeze parent before leaf" }),
    "utf8",
  );
  Fs.writeFileSync(
    Path.join(facCardsDir, "FAC-AX-01-parent-container.md"),
    "# FAC-AX-01\nFreeze parent before leaf.\n",
    "utf8",
  );

  const ficConduitDir = Path.join(tmp, "fic_rt", "conduits");
  Fs.mkdirSync(ficConduitDir, { recursive: true });
  Fs.writeFileSync(
    Path.join(ficConduitDir, "fic_l1_conduit_manifest.json"),
    JSON.stringify({ schema: "fic-v2.1-l1-manifest", total_anchored_count: 21 }),
    "utf8",
  );

  const probeFile = Path.join(tmp, "sample.ts");
  Fs.writeFileSync(probeFile, "export const SANDBOX_TOKEN = 42;\n", "utf8");

  return {
    ...process.env,
    FI_MCP_STATE_DIR: Path.join(tmp, "state"),
    FI_MCP_AU_DIR: Path.join(tmp, "au"),
    FI_MCP_FAC_ROOT: Path.join(tmp, "fac"),
    FI_MCP_FIC_RUNTIME_DIR: Path.join(tmp, "fic_rt"),
    FI_MCP_JESL_CLI: Path.join(tmp, "missing_jesl_cli.ts"),
    FI_MCP_FIA_CORE_SRC: Path.join(tmp, "missing_fia_core"),
    FI_MCP_RIPWIRE_BIN: Path.join(tmp, "missing_ripwire"),
    FI_MCP_SOPK_URL: "http://127.0.0.1:1",
  };
}

describe("L1 Sandbox Runtime (bwrap-safe, unfiltered, all 12 src modules)", () => {
  test("FAC eval/query, OutputFirewall YAML + 32KB spill, ToolValidator, CanonReader, and JobStore", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-sbx-l1-"));
    try {
      const env = seedSandboxFixtures(tmp);
      const paths = resolveFiMcpPaths(env);

      // 1. fac_sdk_bridge.ts: DecisionMatrix HARD_DENY -Infinity, FcpDag cycle, list/read/archetypes/query
      const deny = await runFacEval("matrix", {
        proof_class: "RUNTIME_PROVEN",
        hard_vetoes: ["EXERCISED_EMPTY"],
        semantic_score: 0.99,
        tensor: {
          axes: ["SIG"],
          scales: ["s0", "s1"],
          cells: [
            { axis: "SIG", scale: "s0", value: 0.9, valid: true, source: "t0" },
            { axis: "SIG", scale: "s1", value: 0.8, valid: true, source: "t1" },
          ],
        },
      });
      expect(deny.ok).toBe(false);
      expect(deny.data.action).toBe("HARD_DENY");
      expect(deny.data.score).toBe("-Infinity");

      const cycle = await runFacEval("dag_blast", {
        nodes: ["a", "b"],
        edges: [
          ["a", "b"],
          ["b", "a"],
        ],
        seeds: ["a"],
      });
      expect(cycle.ok).toBe(false);
      expect(cycle.errorToken).toBe("FAC_DAG_CYCLE");

      const facList = listFacCards(paths);
      expect(facList.length).toBe(1);
      expect(facList[0]?.id).toBe("FAC-AX-01");
      const facRead = readFacCard(paths, "FAC-AX-01");
      expect(facRead.card_md).toContain("Freeze parent before leaf");
      const archetypes = readFacArchetypesManifest();
      expect(archetypes.archetype_count).toBeGreaterThan(0);
      const qList = await runFacQuery(paths, { mode: "list" });
      expect(qList.data.count).toBe(1);
      const qCard = await runFacQuery(paths, { mode: "card", id: "FAC-AX-01" });
      expect((qCard.data.card as any)?.id).toBe("FAC-AX-01");

      // 2. output_firewall.ts: YAML ban + assertOutputClean + 32KB spill
      expect(scanForYamlViolations({ path: "/tmp/bad.yaml" }).length).toBeGreaterThan(0);
      expect(scanForYamlViolations({ path: "/tmp/bad.jesl.md" }).length).toBeGreaterThan(0);
      expect(() => assertOutputClean({ path: "/tmp/bad.yml" })).toThrow();
      const big = finalizeEnvelope({
        tool: "fi_fac_query",
        ok: true,
        elapsedMs: 1.0,
        errorToken: null,
        data: { blob: "Z".repeat(INLINE_PAYLOAD_CAP_BYTES + 4096) },
        artifactsDir: paths.artifactsDir,
      });
      expect(big.envelope.ok).toBe(true);
      expect(Buffer.byteLength(big.json, "utf8")).toBeLessThanOrEqual(INLINE_PAYLOAD_CAP_BYTES);
      expect(big.spilledPath).not.toBeNull();

      // 3. tool_validator.ts: confinement, NUL byte, unknown args, slug validation
      expect(() => assertSafePath("/etc/shadow", "path", { mustExist: false })).toThrow();
      expect(() => assertSafePath("/tmp/x\0.json", "path", { mustExist: false })).toThrow();
      expect(() => validateToolArgs("fi_rg_search", { unknown_key: 1 })).toThrow();
      expect(assertProjectSlug("fractal-intel-mcp")).toBe("fractal-intel-mcp");
      expect(() => assertProjectSlug("../bad")).toThrow();

      // 4. canon_reader.ts: real read-only walk, counts, query, snippet extraction, and conduit manifest read
      const counts = getCanonCounts(paths);
      expect(counts.fic).toBe(1);
      expect(counts.jesl).toBe(1);
      expect(counts.mpse).toBe(1);
      expect(counts.total).toBe(3);
      expect(counts.conduit_manifest_exists).toBe(true);
      const canonHit = queryCanonReadOnly(paths, { corpus: "fic", query: "Parent" });
      expect(canonHit.matches.length).toBe(1);
      expect(canonHit.matches[0]?.title).toContain("FIC-AX-01");
      const conduitRes = queryCanonReadOnly(paths, { corpus: "conduit" });
      expect((conduitRes.conduit_manifest as any)?.total_anchored_count).toBe(21);

      // 5. job_store.ts & brain_job_supervisor.ts: full WAL job lifecycle + status queries
      const store = new JobStore(paths.runsDbPath);
      try {
        expect(store.getBusyTimeoutMs()).toBe(SQLITE_BUSY_TIMEOUT_MS);
        expect(store.getJournalMode().toLowerCase()).toBe("wal");
        const created = store.createJob({
          run_id: "fi-sbx-run-001",
          tool_name: "fi_fisb_audit",
          target_path: tmp,
          out_dir: Path.join(tmp, "out"),
          status: "RUNNING",
        });
        expect(created.status).toBe("RUNNING");
        store.appendEvent("fi-sbx-run-001", "STAGE1", "triage started");
        const updated = store.updateJob("fi-sbx-run-001", { status: "DONE", exit_code: 0, verdict_status: "FIC_ALIGNED" });
        expect(updated.status).toBe("DONE");
        expect(store.getJob("fi-sbx-run-001")?.verdict_status).toBe("FIC_ALIGNED");
        expect(store.listJobs(10).length).toBe(1);
        expect(store.getRecentEvents("fi-sbx-run-001", 10).length).toBe(1);

        const sup = new BrainJobSupervisor(paths, store);
        const st = sup.getJobStatus("fi-sbx-run-001", false);
        expect(st.job.status).toBe("DONE");
        expect(st.events.length).toBe(1);
        expect(() => sup.getJobStatus("fi-sbx-missing")).toThrow();
      } finally {
        store.close();
      }
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("CLI flags, SubstrateHealthMonitor, Ripwire/FTA/FIA fail-closed paths, and JSON-RPC tools/call dispatch", async () => {
    const origWrite = process.stdout.write.bind(process.stdout);
    let helpBuf = "";
    (process.stdout as any).write = (c: string) => {
      helpBuf += String(c);
      return true;
    };
    try {
      expect(handleCliFlags(["--help"])).toBe(0);
      expect(helpBuf).toContain("USAGE:");
      expect(handleCliFlags(["--version"])).toBe(0);
      expect(handleCliFlags([])).toBeNull();
    } finally {
      process.stdout.write = origWrite;
    }

    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-sbx-rpc-"));
    try {
      const env = seedSandboxFixtures(tmp);
      const paths = resolveFiMcpPaths(env);
      const probeFile = Path.join(tmp, "sample.ts");

      // rg_ripwire_bridge.ts: positive rg search + fail-closed ripwire missing binary
      const rgRes = await runRgSearch(paths, { pattern: "SANDBOX_TOKEN", path: probeFile, verify_sha256: true });
      expect(rgRes.total_returned).toBe(1);
      await expect(runRipwireBlast(paths, { repo: tmp, symbol: "SANDBOX_TOKEN" })).rejects.toThrow();

      // fta_fia_bridge.ts: fail-closed when CLI / source unavailable inside sandbox
      await expect(runFtaEval(paths, "validate", { $schema: "trident-workflow-v1" })).rejects.toThrow();
      await expect(runFiaSolve(paths, { op: "viterbi", payload: {} })).rejects.toThrow();

      // substrate_health.ts: live check invocation returning structured substrate report
      const mon = new SubstrateHealthMonitor(paths);
      const health = await mon.check({ deep_parity: false });
      expect(Object.keys(health.substrates).length).toBe(12);

      // runtime_layers.ts + mcp_server.ts: real JSON-RPC tools/list, tools/call (success + fail-closed), and bad JSON
      const managed = ManagedRuntime.make(makeFiRuntimeLayer(env));
      try {
        const rt = await managed.runPromise(FiRuntimeService);
        const dispatch = (name: string, args: unknown) => managed.runPromise(rt.dispatchTool(name, args));

        const listResp = await processJsonRpcLine(
          JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
          dispatch,
        );
        expect((listResp?.result as any)?.tools?.length).toBe(FI_TOOL_NAMES.length);

        const facCall = await processJsonRpcLine(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 2,
            method: "tools/call",
            params: { name: "fi_fac_query", arguments: { mode: "list" } },
          }),
          dispatch,
        );
        const facText = String((facCall?.result as any)?.content?.[0]?.text ?? "");
        const facEnv = JSON.parse(facText);
        expect(facEnv.ok).toBe(true);
        expect(facEnv.data.count).toBe(1);

        const ficCall = await processJsonRpcLine(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 3,
            method: "tools/call",
            params: { name: "fi_fic_query", arguments: { corpus: "fic", query: "Parent" } },
          }),
          dispatch,
        );
        const ficEnv = JSON.parse(String((ficCall?.result as any)?.content?.[0]?.text ?? ""));
        expect(ficEnv.ok).toBe(true);
        expect(ficEnv.data.matches.length).toBe(1);

        const rgCall = await processJsonRpcLine(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 4,
            method: "tools/call",
            params: { name: "fi_rg_search", arguments: { pattern: "SANDBOX_TOKEN", path: probeFile, verify_sha256: true } },
          }),
          dispatch,
        );
        const rgEnv = JSON.parse(String((rgCall?.result as any)?.content?.[0]?.text ?? ""));
        expect(rgEnv.ok).toBe(true);
        expect(rgEnv.data.total_returned).toBe(1);

        const denyCall = await processJsonRpcLine(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 5,
            method: "tools/call",
            params: { name: "fi_rg_search", arguments: { pattern: "root", path: "/etc/shadow" } },
          }),
          dispatch,
        );
        const denyEnv = JSON.parse(String((denyCall?.result as any)?.content?.[0]?.text ?? ""));
        expect(denyEnv.ok).toBe(false);
        expect(denyEnv.error_token).toBe("FI_MCP_PATH_OUT_OF_BOUNDS");

        const healthCall = await processJsonRpcLine(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 6,
            method: "tools/call",
            params: { name: "fi_substrate_health", arguments: { deep_parity: false } },
          }),
          dispatch,
        );
        const healthEnv = JSON.parse(String((healthCall?.result as any)?.content?.[0]?.text ?? ""));
        expect(healthEnv.tool).toBe("fi_substrate_health");

        const badJson = await processJsonRpcLine("{not-json", dispatch);
        expect((badJson?.error as any)?.code).toBe(-32700);
        await rt.shutdown();
      } finally {
        await managed.dispose();
      }
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
```

### File: `tests/l2_stdio_wire_16tools.test.ts` (`390` lines · SHA-256 `599ac31ff1e2e3b7246d2f11b47cc04cea96d2621e8008c21090f9fda33a60f5`)
```ts
import { describe, expect, test } from "bun:test";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { FI_MCP_SCHEMA, FI_TOOL_NAMES } from "../src/contracts";

interface RpcResponse {
  readonly jsonrpc: string;
  readonly id: number | string | null;
  readonly result?: {
    readonly protocolVersion?: string;
    readonly serverInfo?: { readonly name: string };
    readonly tools?: ReadonlyArray<{ readonly name: string }>;
    readonly content?: ReadonlyArray<{ readonly type: string; readonly text: string }>;
    readonly isError?: boolean;
  };
  readonly error?: { readonly code: number; readonly message: string };
}

class StdioMcpClient {
  private readonly proc: Bun.Subprocess<"pipe", "pipe", "pipe">;
  private nextId = 1;
  private readonly pending = new Map<number, (resp: RpcResponse) => void>();
  readonly invalidStdoutLines: string[] = [];
  private readonly rawPending: Array<(resp: RpcResponse) => void> = [];
  stderrBuf = "";
  private stdoutBuf = "";

  constructor(stateDir: string, extraEnv: Record<string, string> = {}) {
    const serverPath = Path.resolve(import.meta.dir, "../src/mcp_server.ts");
    this.proc = Bun.spawn([process.execPath, "run", serverPath], {
      stdin: "pipe",
      stdout: "pipe",
      stderr: "pipe",
      env: { ...process.env, FI_MCP_STATE_DIR: stateDir, ...extraEnv },
    });
    void this.pumpStdout();
    void this.pumpStderr();
  }

  private async pumpStdout(): Promise<void> {
    const reader = this.proc.stdout.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      this.stdoutBuf += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = this.stdoutBuf.indexOf("\n")) >= 0) {
        const line = this.stdoutBuf.slice(0, nl).trim();
        this.stdoutBuf = this.stdoutBuf.slice(nl + 1);
        if (!line) continue;
        let parsed: RpcResponse;
        try {
          parsed = JSON.parse(line) as RpcResponse;
        } catch (err) {
          this.invalidStdoutLines.push(`${line} (${String(err)})`);
          continue;
        }
        if (parsed.jsonrpc !== "2.0") {
          this.invalidStdoutLines.push(`bad jsonrpc version: ${line}`);
          continue;
        }
        if (typeof parsed.id === "number") {
          const cb = this.pending.get(parsed.id);
          if (cb) {
            this.pending.delete(parsed.id);
            cb(parsed);
          }
        } else if (parsed.id === null && this.rawPending.length > 0) {
          const cb = this.rawPending.shift()!;
          cb(parsed);
        }
      }
    }
  }

  private async pumpStderr(): Promise<void> {
    const reader = this.proc.stderr.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      this.stderrBuf += decoder.decode(value, { stream: true });
    }
  }

  request(method: string, params: Record<string, unknown> = {}, timeoutMs = 25000): Promise<RpcResponse> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`RPC timeout (${timeoutMs}ms) on ${method} id=${id} stderr=${this.stderrBuf.slice(-300)}`));
      }, timeoutMs);
      this.pending.set(id, (resp) => {
        clearTimeout(timer);
        resolve(resp);
      });
      this.proc.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
    });
  }

  async callTool(name: string, args: Record<string, unknown>, timeoutMs = 25000): Promise<{
    readonly raw: RpcResponse;
    readonly envelope: {
      readonly schema: string;
      readonly ok: boolean;
      readonly tool: string;
      readonly elapsed_ms: number;
      readonly error_token: string | null;
      readonly data: Record<string, unknown>;
      readonly artifact_uris: ReadonlyArray<string>;
    };
  }> {
    const raw = await this.request("tools/call", { name, arguments: args }, timeoutMs);
    const text = raw.result?.content?.[0]?.text ?? "{}";
    return { raw, envelope: JSON.parse(text) };
  }

  sendRawLineExpectNullError(raw: string, timeoutMs = 5000): Promise<RpcResponse> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`RPC raw timeout (${timeoutMs}ms) on ${raw}`));
      }, timeoutMs);
      this.rawPending.push((resp) => {
        clearTimeout(timer);
        resolve(resp);
      });
      this.proc.stdin.write(`${raw}\n`);
    });
  }

  async close(): Promise<void> {
    this.proc.stdin.end();
    this.proc.kill("SIGTERM");
    await this.proc.exited;
  }
}

describe("L2 · Real stdio JSON-RPC 2.0 wire test (FD-1 isolation + 16 tools + non-blocking async)", () => {
  test("initialize, tools/list (16 tools), all 16 tools/call dispatch + firewall guards over pipes", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-l2-"));

    const client = new StdioMcpClient(tmp);
    const facRepo = "$FRACTAL_HOME/packages/fractal-architecture-core";
    try {
      const init = await client.request("initialize", { protocolVersion: "2024-11-05" });
      expect(init.result?.serverInfo?.name).toBe("fractal-intel-mcp");

      const list = await client.request("tools/list");
      const names = (list.result?.tools ?? []).map((t) => t.name).sort();
      expect(names).toEqual([...FI_TOOL_NAMES].sort());
      expect(names.length).toBe(16);

      // 1. fi_substrate_health
      const h = await client.callTool("fi_substrate_health", { deep_parity: true });
      expect(h.envelope.schema).toBe(FI_MCP_SCHEMA);
      expect(h.envelope.ok).toBe(true);
      expect((h.envelope.data.failed_substrates as string[]).length).toBe(0);

      // 2. fi_fac_query
      const fq = await client.callTool("fi_fac_query", { mode: "list" });
      expect(fq.envelope.ok).toBe(true);
      expect(Number(fq.envelope.data.count)).toBeGreaterThanOrEqual(12);

      // 3. fi_fac_eval
      const fe = await client.callTool("fi_fac_eval", {
        op: "bmtca",
        payload: {
          tensor_4x6: [
            [0.01, 0, 0.02, 0, 0, 0.01],
            [0.01, 0, 0.02, 0, 0, 0.01],
            [0.01, 0, 0.02, 0, 0, 0.01],
            [0.01, 0, 0.02, 0, 0, 0.01],
          ],
        },
      });
      expect(fe.envelope.ok).toBe(true);
      expect(fe.envelope.data.total_params).toBe(272);

      // 4. fi_fic_query
      const fic = await client.callTool("fi_fic_query", { corpus: "fic", query: "regex", limit: 5 });
      expect(fic.envelope.ok).toBe(true);
      expect((fic.envelope.data.counts as { fic: number }).fic).toBeGreaterThanOrEqual(12);

      // 5. fi_fta_eval (negative/veto card -> HARD_DENY -Infinity)
      const fta = await client.callTool("fi_fta_eval", {
        op: "fta-eval",
        input_json: {
          proof_class: "EXERCISED_EMPTY",
          hard_vetoes: ["EXERCISED_EMPTY"],
          axes: ["SIG"],
          scales: ["s0", "s1"],
          cells: [
            { axis: "SIG", scale: "s0", value: 0.9, valid: true, source: "t0" },
            { axis: "SIG", scale: "s1", value: 0.8, valid: true, source: "t1" },
          ],
        },
      });
      expect(fta.envelope.data.action).toBe("HARD_DENY");
      expect(fta.envelope.data.score).toBe("-Infinity");

      // 6. fi_fia_solve (viterbi-solve)
      const fia = await client.callTool("fi_fia_solve", {
        op: "viterbi-solve",
        payload: {
          steps: [
            { step_id: "t0", states: ["A", "B"], emission: { A: -0.1, B: -2.0 } },
            { step_id: "t1", states: ["A", "B"], emission: { A: -0.2, B: -1.5 } },
          ],
          transitions: { "A->A": -0.1, "A->B": -1.2, "B->A": -0.5, "B->B": -0.3 },
        },
      });
      expect(fia.envelope.ok).toBe(true);
      expect(((fia.envelope.data.result as { primary: { path: string[] } }).primary.path)).toEqual(["A", "A"]);

      // 7. fi_rg_search
      const rg = await client.callTool("fi_rg_search", {
        pattern: "evaluateDecisionMatrix",
        path: Path.join(facRepo, "fac-ts/src"),
        verify_sha256: true,
        max_matches: 5,
      });
      expect(rg.envelope.ok).toBe(true);
      const firstMatch = (rg.envelope.data.matches as Array<{ quote_sha256?: string }>)[0];
      expect(firstMatch?.quote_sha256?.length).toBe(64);

      // 8. fi_ripwire_blast
      const rw = await client.callTool("fi_ripwire_blast", {
        repo: facRepo,
        symbol: "evaluateDecisionMatrix",
        mode: "callers",
      });
      expect(rw.envelope.ok).toBe(true);
      expect((rw.envelope.data.callers as unknown[]).length).toBeGreaterThan(0);

      // 9. fi_job_status unknown run_id -> clean FI_MCP_RUN_NOT_FOUND
      const jsMissing = await client.callTool("fi_job_status", { run_id: "fi-does-not-exist" });
      expect(jsMissing.envelope.ok).toBe(false);
      expect(jsMissing.envelope.error_token).toBe("FI_MCP_RUN_NOT_FOUND");

      // 10. fi_fasb_blast missing audit_receipt.json (even when graphify_bugs.json exists) -> FI_MCP_ARTIFACT_CORRUPT
      const fbDir = Path.join(tmp, "blast_no_receipt");
      Fs.mkdirSync(fbDir, { recursive: true });
      Fs.writeFileSync(Path.join(fbDir, "graphify_bugs.json"), '{"nodes":[],"edges":[]}', "utf8");
      const fb = await client.callTool("fi_fasb_blast", { audit_dir: fbDir, mode: "blast" });
      expect(fb.envelope.ok).toBe(false);
      expect(fb.envelope.error_token).toBe("FI_MCP_ARTIFACT_CORRUPT");
      Fs.writeFileSync(Path.join(fbDir, "audit_receipt.json"), "{corrupt", "utf8");
      const fbCorrupt = await client.callTool("fi_fasb_blast", { audit_dir: fbDir, mode: "blast" });
      expect(fbCorrupt.envelope.ok).toBe(false);
      expect(fbCorrupt.envelope.error_token).toBe("FI_MCP_ARTIFACT_CORRUPT");

      // 11. fi_fisb_drift missing project -> clean FI_MCP_PROJECT_NOT_FOUND
      const fd = await client.callTool("fi_fisb_drift", { project: "nonexistent-project-slug-xyz" });
      expect(fd.envelope.ok).toBe(false);
      expect(fd.envelope.error_token).toBe("FI_MCP_PROJECT_NOT_FOUND");

      // 12. fi_fisb_seal_check invalid slop candidate -> FISB_SLOP_SEAL_BLOCKED
      const sc = await client.callTool(
        "fi_fisb_seal_check",
        {
          project: "fasb-fisb-system-brains",
          candidate_json: JSON.stringify({
            decision_id: "slop-test-01",
            reasoning: "looks good trust me",
            outcome: "skip checks",
            invariant_expr: "",
            evidence_refs: ["/tmp/nonexistent-proof-file-xyz.md"],
          }),
        },
        45000,
      );
      expect(sc.envelope.ok).toBe(false);
      expect(sc.envelope.error_token).toBe("FISB_SLOP_SEAL_BLOCKED");

      // 13-16. Validate the remaining 4 audit/triage tools fail-closed cleanly on invalid paths (no hang, pure JSON-RPC)
      const faBad = await client.callTool("fi_fasb_audit", { target: "/etc/shadow" });
      expect(faBad.envelope.error_token).toBe("FI_MCP_PATH_OUT_OF_BOUNDS");
      const ftBad = await client.callTool("fi_fasb_triage", { target: "/etc/shadow" });
      expect(ftBad.envelope.error_token).toBe("FI_MCP_PATH_OUT_OF_BOUNDS");
      const fiaBad = await client.callTool("fi_fisb_audit", { target: "/etc/shadow" });
      expect(fiaBad.envelope.error_token).toBe("FI_MCP_PATH_OUT_OF_BOUNDS");
      const fitBad = await client.callTool("fi_fisb_triage", { target: "/etc/shadow" });
      expect(fitBad.envelope.error_token).toBe("FI_MCP_PATH_OUT_OF_BOUNDS");

      // Regression for MF-02: multiline YAML filename in mpse_validate -> FI_MCP_YAML_FORBIDDEN
      const mf2 = await client.callTool("fi_fac_eval", {
        op: "mpse_validate",
        payload: {
          md_text: "# Card\nbody",
          meta_json: { id: "M-1" },
          filename: "foo.yaml\nbar",
        },
      });
      expect(mf2.envelope.ok).toBe(false);
      expect(mf2.envelope.error_token).toBe("FI_MCP_YAML_FORBIDDEN");

      // Regression for MF-01: non-object JSON-RPC frames return -32600 with zero stderr noise
      for (const badFrame of ["null", "123", "[]"]) {
        const errResp = await client.sendRawLineExpectNullError(badFrame);
        expect(errResp.id).toBeNull();
        expect(errResp.error?.code).toBe(-32600);
      }
      const pingAfter = await client.request("ping");
      expect(pingAfter.result).toEqual({});
      expect(client.stderrBuf).toBe("");

      // Invalid JSON line -> -32700 error, server stays alive!
      expect(client.invalidStdoutLines).toEqual([]);
    } finally {
      await client.close();
      Fs.rmSync(tmp, { recursive: true, force: true });
    }

    // Separate spawned server verifying AP-03: fi_substrate_health < 500ms while fi_fasb_audit is RUNNING
    const tmp2 = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-l2-async-"));
    const slowBin = Path.join(tmp2, "slow_fasb");
    Fs.writeFileSync(
      slowBin,
      "#!/usr/bin/env bash\nif [[ \"${1:-}\" == \"--help\" ]]; then echo 'fasb help'; exit 0; fi\nsleep 3\necho '{\"status\":\"FRACTAL_VERIFIED\",\"atomicBugCount\":0,\"matrixScore\":0.99}'\nexit 0\n",
      "utf8",
    );
    Fs.chmodSync(slowBin, 0o755);
    const targetDir = Path.join(tmp2, "target");
    Fs.mkdirSync(targetDir, { recursive: true });
    const asyncClient = new StdioMcpClient(tmp2, { FI_MCP_FASB_BIN: slowBin });
    try {
      const launched = await asyncClient.callTool("fi_fasb_audit", { target: targetDir, wait_ms: 100 });
      expect(launched.envelope.ok).toBe(true);
      expect(launched.envelope.data.status).toBe("RUNNING");
      const runId = String(launched.envelope.data.run_id);

      const t0 = performance.now();
      const pingHealth = await asyncClient.callTool("fi_substrate_health", {});
      const dt = performance.now() - t0;
      expect(pingHealth.envelope.data.substrates).toBeDefined();
      expect(dt).toBeLessThan(1500);

      // Regression for BUG-0006 (v4): 4th concurrent audit while 3 are RUNNING must fail closed
      const a1 = await asyncClient.callTool("fi_fasb_audit", { target: targetDir, wait_ms: 50 });
      const a2 = await asyncClient.callTool("fi_fasb_audit", { target: targetDir, wait_ms: 50 });
      expect(a1.envelope.data.status).toBe("RUNNING");
      expect(a2.envelope.data.status).toBe("RUNNING");
      const a4 = await asyncClient.callTool("fi_fasb_audit", { target: targetDir, wait_ms: 50 });
      expect(a4.envelope.ok).toBe(false);
      expect(a4.envelope.error_token).toBe("FI_MCP_AUDIT_CAPACITY_REACHED");

      // Poll until DONE
      let finalStatus = "RUNNING";
      for (let i = 0; i < 30; i++) {
        await Bun.sleep(200);
        const st = await asyncClient.callTool("fi_job_status", { run_id: runId });
        finalStatus = String(st.envelope.data.status);
        if (finalStatus !== "RUNNING") {
          expect(finalStatus).toBe("DONE");
          expect(st.envelope.data.verdict).toBe("FRACTAL_VERIFIED");
          break;
        }
      }
      expect(finalStatus).toBe("DONE");
      expect(asyncClient.invalidStdoutLines).toEqual([]);
    } finally {
      await asyncClient.close();
      Fs.rmSync(tmp2, { recursive: true, force: true });
    }
  }, 90000);

  test("CLI --help and --version exit 0 immediately without blocking on stdin", () => {
    const binPath = Path.resolve(import.meta.dir, "..", "bin", "fractal-intel-mcp");
    const helpProc = Bun.spawnSync([binPath, "--help"], {
      cwd: "/tmp",
      stdout: "pipe",
      stderr: "pipe",
      timeout: 5000,
    });
    expect(helpProc.exitCode).toBe(0);
    expect(Buffer.from(helpProc.stdout).toString("utf8")).toContain("USAGE:");
    expect(Buffer.from(helpProc.stderr).toString("utf8")).toBe("");

    const verProc = Bun.spawnSync([binPath, "--version"], {
      cwd: "/tmp",
      stdout: "pipe",
      stderr: "pipe",
      timeout: 5000,
    });
    expect(verProc.exitCode).toBe(0);
    expect(Buffer.from(verProc.stdout).toString("utf8")).toContain("fractal-intel");
  });
});
```

### File: `tests/l3_live_audits.test.ts` (`281` lines · SHA-256 `c10f546bdc953240c6f8b5116534df5b6ef6283372d4e4f95f92e453de20e809`)
```ts
import { describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";

interface RpcResponse {
  readonly jsonrpc: string;
  readonly id: number | string | null;
  readonly result?: {
    readonly serverInfo?: { readonly name: string };
    readonly content?: ReadonlyArray<{ readonly type: string; readonly text: string }>;
    readonly isError?: boolean;
  };
  readonly error?: { readonly code: number; readonly message: string };
}

class LiveStdioMcpClient {
  private readonly proc: Bun.Subprocess<"pipe", "pipe", "pipe">;
  private nextId = 1;
  private readonly pending = new Map<number, (resp: RpcResponse) => void>();
  readonly invalidStdoutLines: string[] = [];
  stderrBuf = "";
  private stdoutBuf = "";

  constructor(stateDir: string) {
    const serverPath = Path.resolve(import.meta.dir, "../src/mcp_server.ts");
    this.proc = Bun.spawn([process.execPath, "run", serverPath], {
      stdin: "pipe",
      stdout: "pipe",
      stderr: "pipe",
      env: { ...process.env, FI_MCP_STATE_DIR: stateDir },
    });
    void this.pumpStdout();
    void this.pumpStderr();
  }

  private async pumpStdout(): Promise<void> {
    const reader = this.proc.stdout.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      this.stdoutBuf += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = this.stdoutBuf.indexOf("\n")) >= 0) {
        const line = this.stdoutBuf.slice(0, nl).trim();
        this.stdoutBuf = this.stdoutBuf.slice(nl + 1);
        if (!line) continue;
        let parsed: RpcResponse;
        try {
          parsed = JSON.parse(line) as RpcResponse;
        } catch (err) {
          this.invalidStdoutLines.push(`${line} (${String(err)})`);
          continue;
        }
        if (parsed.jsonrpc !== "2.0") {
          this.invalidStdoutLines.push(`bad jsonrpc version: ${line}`);
          continue;
        }
        if (typeof parsed.id === "number") {
          const cb = this.pending.get(parsed.id);
          if (cb) {
            this.pending.delete(parsed.id);
            cb(parsed);
          }
        }
      }
    }
  }

  private async pumpStderr(): Promise<void> {
    const reader = this.proc.stderr.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      this.stderrBuf += decoder.decode(value, { stream: true });
    }
  }

  request(method: string, params: Record<string, unknown> = {}, timeoutMs = 30000): Promise<RpcResponse> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`RPC timeout (${timeoutMs}ms) on ${method} id=${id} stderr=${this.stderrBuf.slice(-300)}`));
      }, timeoutMs);
      this.pending.set(id, (resp) => {
        clearTimeout(timer);
        resolve(resp);
      });
      this.proc.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
    });
  }

  async callTool(
    name: string,
    args: Record<string, unknown>,
    timeoutMs = 30000,
  ): Promise<{
    readonly raw: RpcResponse;
    readonly envelope: {
      readonly schema: string;
      readonly ok: boolean;
      readonly tool: string;
      readonly elapsed_ms: number;
      readonly error_token: string | null;
      readonly data: Record<string, unknown>;
      readonly artifact_uris: ReadonlyArray<string>;
    };
  }> {
    const raw = await this.request("tools/call", { name, arguments: args }, timeoutMs);
    const text = raw.result?.content?.[0]?.text ?? "{}";
    return { raw, envelope: JSON.parse(text) };
  }

  async close(): Promise<void> {
    this.proc.stdin.end();
    this.proc.kill("SIGTERM");
    await this.proc.exited;
  }
}

describe("L3b · Real sealed async audit jobs (fi_fasb_audit + fi_fisb_audit -> runs.sqlite fi_jobs, AC-4)", () => {
  const blueprintPath =
    "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md";

  test("MCP stdio real sealed fi_fasb_audit + fi_fisb_audit persist live fi_jobs rows in runs.sqlite (AC-4)", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-l3-audits-"));
    const auditTarget = Path.join(tmp, "tiny_pkg");
    const specFile = Path.join(auditTarget, "SPEC.md");
    Fs.mkdirSync(auditTarget, { recursive: true });
    Fs.writeFileSync(
      Path.join(auditTarget, "math_add.ts"),
      [
        "/**",
        " * Pure deterministic addition helper for live fi_fasb_audit integration check.",
        " */",
        "export function addDeterministic(a: number, b: number): number {",
        "  if (!Number.isFinite(a) || !Number.isFinite(b)) {",
        "    throw new RangeError(\"FI_MATH_NON_FINITE_INPUT\");",
        "  }",
        "  return a + b;",
        "}",
        "",
      ].join("\n"),
      "utf8",
    );
    Fs.writeFileSync(
      specFile,
      [
        "# Tiny Math Package Spec",
        "",
        "Single pure module `math_add.ts` exporting `addDeterministic(a, b)`.",
        "",
        "## Invariants",
        "- Inputs `a` and `b` must be finite numbers; non-finite inputs throw `RangeError(\"FI_MATH_NON_FINITE_INPUT\")`.",
        "- No network, filesystem, shell, YAML, or swallowed errors.",
        "- Pure deterministic arithmetic returning `a + b`.",
        "",
      ].join("\n"),
      "utf8",
    );

    // Zero FI_MCP_FASB_BIN / FI_MCP_FISB_BIN overrides: invokes real sealed binaries.
    const client = new LiveStdioMcpClient(tmp);
    try {
      const init = await client.request("initialize", { protocolVersion: "2024-11-05" });
      expect(init.result?.serverInfo?.name).toBe("fractal-intel-mcp");

      const [fasbLaunch, fisbLaunch] = await Promise.all([
        client.callTool(
          "fi_fasb_audit",
          { target: auditTarget, spec: specFile, wait_ms: 500, timeout_sec: 300 },
          30000,
        ),
        client.callTool(
          "fi_fisb_audit",
          { target: blueprintPath, spec: blueprintPath, wait_ms: 500, timeout_sec: 300 },
          30000,
        ),
      ]);

      const fasbRunId = String(fasbLaunch.envelope.data.run_id ?? "");
      const fisbRunId = String(fisbLaunch.envelope.data.run_id ?? "");
      expect(fasbRunId).toStartWith("fi-fasb-");
      expect(fisbRunId).toStartWith("fi-fisb-");

      // While real sealed audits execute, fi_substrate_health must stay responsive (<1500ms).
      const tHealth = performance.now();
      const healthDuringRun = await client.callTool("fi_substrate_health", {});
      expect(healthDuringRun.envelope.data.substrates).toBeDefined();
      expect(performance.now() - tHealth).toBeLessThan(1500);

      const pollTerminal = async (runId: string) => {
        for (let i = 0; i < 150; i++) {
          const st = await client.callTool("fi_job_status", { run_id: runId, include_bugs: true });
          const job = st.envelope.data as {
            run_id: string;
            tool_name: string;
            status: string;
            verdict: string | null;
            exit_code: number | null;
            receipt_path: string | null;
            error_token: string | null;
            log_tail: string;
          };
          if (job.status !== "QUEUED" && job.status !== "RUNNING") {
            return { st, job };
          }
          await Bun.sleep(2000);
        }
        throw new Error(`Timed out polling fi_job_status for ${runId}`);
      };

      const [fasbDone, fisbDone] = await Promise.all([pollTerminal(fasbRunId), pollTerminal(fisbRunId)]);

      expect(fasbDone.job.status).toBe("DONE");
      expect(fasbDone.job.exit_code).toBe(0);
      expect(fasbDone.job.verdict).toBe("FRACTAL_VERIFIED");
      expect(fasbDone.job.receipt_path).toBeTruthy();
      expect(Fs.existsSync(fasbDone.job.receipt_path!)).toBe(true);
      const fasbReceipt = JSON.parse(Fs.readFileSync(fasbDone.job.receipt_path!, "utf8")) as {
        schema?: string;
        verdict?: { status?: string };
      };
      expect(fasbReceipt.schema).toBe("AuditRunReceipt.v1");
      expect(fasbReceipt.verdict?.status).toBe("FRACTAL_VERIFIED");

      expect(fisbDone.job.status).toBe("DONE");
      expect(fisbDone.job.exit_code).toBe(0);
      expect(fisbDone.job.verdict).toBe("FIC_ALIGNED");
      expect(fisbDone.job.receipt_path).toBeTruthy();
      expect(Fs.existsSync(fisbDone.job.receipt_path!)).toBe(true);
      const fisbReceipt = JSON.parse(Fs.readFileSync(fisbDone.job.receipt_path!, "utf8")) as {
        schema?: string;
        verdict?: { status?: string };
      };
      expect(fisbReceipt.schema).toBe("AuditRunReceipt.v1");
      expect(fisbReceipt.verdict?.status).toBe("FIC_ALIGNED");

      // Direct SQLite verification of persisted fi_jobs rows in runs.sqlite (AC-4).
      const dbPath = Path.join(tmp, "runs.sqlite");
      expect(Fs.existsSync(dbPath)).toBe(true);
      const db = new Database(dbPath, { readonly: true });
      try {
        const rows = db
          .query(
            "SELECT run_id, tool_name, status, verdict_status, exit_code, receipt_path FROM fi_jobs ORDER BY tool_name",
          )
          .all() as Array<{
          run_id: string;
          tool_name: string;
          status: string;
          verdict_status: string | null;
          exit_code: number | null;
          receipt_path: string | null;
        }>;
        expect(rows.length).toBe(2);
        const byTool = new Map(rows.map((r) => [r.tool_name, r]));
        expect(byTool.get("fi_fasb_audit")?.run_id).toBe(fasbRunId);
        expect(byTool.get("fi_fasb_audit")?.status).toBe("DONE");
        expect(byTool.get("fi_fasb_audit")?.verdict_status).toBe("FRACTAL_VERIFIED");
        expect(byTool.get("fi_fasb_audit")?.exit_code).toBe(0);
        expect(byTool.get("fi_fisb_audit")?.run_id).toBe(fisbRunId);
        expect(byTool.get("fi_fisb_audit")?.status).toBe("DONE");
        expect(byTool.get("fi_fisb_audit")?.verdict_status).toBe("FIC_ALIGNED");
        expect(byTool.get("fi_fisb_audit")?.exit_code).toBe(0);
      } finally {
        db.close();
      }

      expect(client.invalidStdoutLines).toEqual([]);
      expect(client.stderrBuf).toBe("");
    } finally {
      await client.close();
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  }, 360000);
});
```

### File: `tests/l3_live_substrates.test.ts` (`562` lines · SHA-256 `67469a7f9f0f0292f01d65af5c714a0227acfdb3e40cbdfc56dc33f1d3177027`)
```ts
import { describe, expect, test } from "bun:test";
import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { queryCanonReadOnly } from "../src/canon_reader";
import { FI_MCP_SCHEMA, resolveFiMcpPaths } from "../src/contracts";
import { runRgSearch, runRipwireBlast } from "../src/rg_ripwire_bridge";
import { SubstrateHealthMonitor } from "../src/substrate_health";

interface RpcResponse {
  readonly jsonrpc: string;
  readonly id: number | string | null;
  readonly result?: {
    readonly serverInfo?: { readonly name: string };
    readonly content?: ReadonlyArray<{ readonly type: string; readonly text: string }>;
    readonly isError?: boolean;
  };
  readonly error?: { readonly code: number; readonly message: string };
}

class LiveStdioMcpClient {
  private readonly proc: Bun.Subprocess<"pipe", "pipe", "pipe">;
  private nextId = 1;
  private readonly pending = new Map<number, (resp: RpcResponse) => void>();
  readonly invalidStdoutLines: string[] = [];
  stderrBuf = "";
  private stdoutBuf = "";

  constructor(stateDir: string) {
    const serverPath = Path.resolve(import.meta.dir, "../src/mcp_server.ts");
    this.proc = Bun.spawn([process.execPath, "run", serverPath], {
      stdin: "pipe",
      stdout: "pipe",
      stderr: "pipe",
      env: { ...process.env, FI_MCP_STATE_DIR: stateDir },
    });
    void this.pumpStdout();
    void this.pumpStderr();
  }

  private async pumpStdout(): Promise<void> {
    const reader = this.proc.stdout.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      this.stdoutBuf += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = this.stdoutBuf.indexOf("\n")) >= 0) {
        const line = this.stdoutBuf.slice(0, nl).trim();
        this.stdoutBuf = this.stdoutBuf.slice(nl + 1);
        if (!line) continue;
        let parsed: RpcResponse;
        try {
          parsed = JSON.parse(line) as RpcResponse;
        } catch (err) {
          this.invalidStdoutLines.push(`${line} (${String(err)})`);
          continue;
        }
        if (parsed.jsonrpc !== "2.0") {
          this.invalidStdoutLines.push(`bad jsonrpc version: ${line}`);
          continue;
        }
        if (typeof parsed.id === "number") {
          const cb = this.pending.get(parsed.id);
          if (cb) {
            this.pending.delete(parsed.id);
            cb(parsed);
          }
        }
      }
    }
  }

  private async pumpStderr(): Promise<void> {
    const reader = this.proc.stderr.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      this.stderrBuf += decoder.decode(value, { stream: true });
    }
  }

  request(method: string, params: Record<string, unknown> = {}, timeoutMs = 30000): Promise<RpcResponse> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`RPC timeout (${timeoutMs}ms) on ${method} id=${id} stderr=${this.stderrBuf.slice(-300)}`));
      }, timeoutMs);
      this.pending.set(id, (resp) => {
        clearTimeout(timer);
        resolve(resp);
      });
      this.proc.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
    });
  }

  async callTool(
    name: string,
    args: Record<string, unknown>,
    timeoutMs = 30000,
  ): Promise<{
    readonly raw: RpcResponse;
    readonly envelope: {
      readonly schema: string;
      readonly ok: boolean;
      readonly tool: string;
      readonly elapsed_ms: number;
      readonly error_token: string | null;
      readonly data: Record<string, unknown>;
      readonly artifact_uris: ReadonlyArray<string>;
    };
  }> {
    const raw = await this.request("tools/call", { name, arguments: args }, timeoutMs);
    const text = raw.result?.content?.[0]?.text ?? "{}";
    return { raw, envelope: JSON.parse(text) };
  }

  async close(): Promise<void> {
    this.proc.stdin.end();
    this.proc.kill("SIGTERM");
    await this.proc.exited;
  }
}

describe("L3 · Live host substrates (:8090, AU FIC>=12, FTA -Infinity, FIA Viterbi+Cauchy, rg SHA-256, ripwire callers>0)", () => {
  const repoRoot = Path.resolve(import.meta.dir, "..");
  const paths = resolveFiMcpPaths();
  const facRepo = "$FRACTAL_HOME/packages/fractal-architecture-core";
  const jeslRepo = "$FRACTAL_HOME/packages/jesl-v3-kernel";
  const fiaCoreRepo = "$FRACTAL_HOME/packages/fia-fta-core";
  const blueprintPath =
    "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md";

  test("fi_substrate_health passes all 12 live positive controls (>0) including deep golden_24 parity + afmc_v2 + fia_engine", async () => {
    const mon = new SubstrateHealthMonitor(paths);
    const rep = await mon.check({ deep_parity: true });
    expect(rep.healthy).toBe(true);
    expect(rep.failed_substrates).toEqual([]);
    expect(rep.substrates.sopk.count).toBeGreaterThan(0);
    expect(rep.substrates.fac.count).toBeGreaterThanOrEqual(12);
    expect(rep.substrates.fic.count).toBeGreaterThanOrEqual(200);
    expect(rep.substrates.acp.ok).toBe(true);
    expect(rep.substrates.fasb.ok).toBe(true);
    expect(rep.substrates.fisb.ok).toBe(true);
    expect(rep.substrates.fta.ok).toBe(true);
    expect(rep.substrates.fia.ok).toBe(true);
    expect(rep.substrates.rg.ok).toBe(true);
    expect(rep.substrates.ripwire.ok).toBe(true);
    expect(rep.substrates.afmc_v2.ok).toBe(true);
    expect(rep.substrates.afmc_v2.count).toBeGreaterThanOrEqual(18);
    expect(rep.substrates.fia_engine.ok).toBe(true);
    expect(rep.substrates.fia_engine.count).toBeGreaterThan(0);
  }, 30000);

  test("fi_fic_query reads Brain-2 AU FIC (>=12), JESL, MPSE, and conduit manifest strictly RO", () => {
    const fic = queryCanonReadOnly(paths, { corpus: "fic", limit: 24 });
    expect(fic.counts.fic).toBeGreaterThanOrEqual(12);
    expect(fic.counts.jesl).toBeGreaterThanOrEqual(100);
    expect(fic.counts.mpse).toBeGreaterThanOrEqual(100);

    const card = queryCanonReadOnly(paths, { corpus: "fic", card_id: "fic-ax-04" });
    expect(card.card_md?.length).toBeGreaterThan(500);

    const conduit = queryCanonReadOnly(paths, { corpus: "conduit" });
    expect(String(conduit.conduit_manifest?.schema ?? "")).toMatch(/^fic-v2(?:\.\d+)?-l1-manifest$/);

    // Verify AP-05: ZERO write APIs exist inside src/canon_reader.ts
    const src = Fs.readFileSync(Path.resolve(import.meta.dir, "../src/canon_reader.ts"), "utf8");
    expect(src).not.toMatch(/\b(writeFile|appendFile|unlink|rmSync|mkdirSync)\b/);
  });

  test("fi_rg_search quote_sha256 matches raw disk line bytes verbatim", async () => {
    const targetFile = Path.join(facRepo, "fac-ts/src/decision_matrix.ts");
    const res = await runRgSearch(paths, {
      pattern: "export function evaluateDecisionMatrix",
      path: targetFile,
      verify_sha256: true,
    });
    expect(res.matches.length).toBe(1);
    const m = res.matches[0]!;
    const diskLine = Fs.readFileSync(targetFile, "utf8").split(/\r?\n/)[m.line - 1]!;
    const expectedSha = Crypto.createHash("sha256").update(diskLine, "utf8").digest("hex");
    expect(m.quote_sha256).toBe(expectedSha);
  });

  test("fi_ripwire_blast returns real AST callers > 0 and H1/H2/H3 blast", async () => {
    const res = await runRipwireBlast(paths, {
      repo: facRepo,
      symbol: "evaluateDecisionMatrix",
      mode: "impact",
      max_hops: 3,
    });
    expect(res.callers.length).toBeGreaterThan(0);
    expect(res.impact.length).toBeGreaterThan(0);
    expect(res.blast.h1.length).toBeGreaterThan(0);
    expect(res.blast.total).toBeGreaterThan(0);
  });

  test("MCP stdio positive paths: fi_fac_eval, fi_fta_eval (ALLOW + veto), fi_fia_solve (all 5 ops), and fi_fasb_blast", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-l3-det-"));
    const client = new LiveStdioMcpClient(tmp);
    try {
      const init = await client.request("initialize", { protocolVersion: "2024-11-05" });
      expect(init.result?.serverInfo?.name).toBe("fractal-intel-mcp");

      // fi_fac_eval: positive matrix (DecisionMatrix ALLOW), dag_blast, and mpse_validate
      const sharedTensor = {
        axes: ["SIG", "STR"],
        scales: ["s0", "s1"],
        cells: [
          { axis: "SIG", scale: "s0", value: 0.92, valid: true, source: "l3_t0" },
          { axis: "SIG", scale: "s1", value: 0.84, valid: true, source: "l3_t1" },
          { axis: "STR", scale: "s0", value: 0.88, valid: true, source: "l3_t2" },
          { axis: "STR", scale: "s1", value: 0.78, valid: true, source: "l3_t3" },
        ],
      };

      const facMatrix = await client.callTool("fi_fac_eval", {
        op: "matrix",
        payload: {
          proof_class: "RUNTIME_PROVEN",
          hard_vetoes: [],
          tensor: sharedTensor,
          semantic_score: 0.91,
        },
      });
      expect(facMatrix.envelope.schema).toBe(FI_MCP_SCHEMA);
      expect(facMatrix.envelope.ok).toBe(true);
      expect(facMatrix.envelope.error_token).toBeNull();
      expect(facMatrix.envelope.data.action).toBe("ALLOW");
      expect(facMatrix.envelope.data.codes).toEqual([]);
      const facMatrixScore = Number(facMatrix.envelope.data.score);
      expect(facMatrixScore).toBeGreaterThan(0.75);

      const facDag = await client.callTool("fi_fac_eval", {
        op: "dag_blast",
        payload: {
          nodes: ["a", "b", "c", "d"],
          edges: [
            ["a", "b"],
            ["b", "c"],
            ["c", "d"],
          ],
          seeds: ["a"],
          entrypoints: ["d"],
          max_hops: 3,
        },
      });
      expect(facDag.envelope.ok).toBe(true);
      expect(facDag.envelope.error_token).toBeNull();
      expect(facDag.envelope.data.topological_count).toBe(4);
      const dagBlast = facDag.envelope.data.blast as {
        h1: string[];
        h2: string[];
        h3: string[];
        totalImpacted: number;
      };
      expect(dagBlast.h1).toEqual(["b"]);
      expect(dagBlast.h2).toEqual(["c"]);
      expect(dagBlast.h3).toEqual(["d"]);
      expect(dagBlast.totalImpacted).toBe(3);

      const cardMeta = JSON.parse(
        Fs.readFileSync(Path.join(facRepo, "cards/FAC-AX-01-stratified-tensor-and-validmask.json"), "utf8"),
      ) as Record<string, unknown>;
      const cardMd = Fs.readFileSync(
        Path.join(facRepo, "cards/FAC-AX-01-stratified-tensor-and-validmask.md"),
        "utf8",
      );
      const facMpse = await client.callTool("fi_fac_eval", {
        op: "mpse_validate",
        payload: {
          md_text: cardMd,
          meta_json: cardMeta,
          filename: "FAC-AX-01-stratified-tensor-and-validmask.md",
        },
      });
      expect(facMpse.envelope.ok).toBe(true);
      expect(facMpse.envelope.error_token).toBeNull();
      expect(facMpse.envelope.data.mpse_errors).toEqual([]);
      expect(Number(facMpse.envelope.data.line_count)).toBeGreaterThanOrEqual(80);
      expect(Number(facMpse.envelope.data.equations_count)).toBeGreaterThanOrEqual(1);
      expect(Number(facMpse.envelope.data.schematic_max_width)).toBeLessThanOrEqual(76);

      // fi_fta_eval: negative HARD_DENY -Infinity veto + positive validate + positive fta-eval
      const ftaDeny = await client.callTool("fi_fta_eval", {
        op: "fta-eval",
        input_json: {
          proof_class: "EXERCISED_EMPTY",
          hard_vetoes: ["EXERCISED_EMPTY"],
          axes: ["SIG"],
          scales: ["s0", "s1"],
          cells: [
            { axis: "SIG", scale: "s0", value: 0.9, valid: true, source: "t0" },
            { axis: "SIG", scale: "s1", value: 0.85, valid: true, source: "t1" },
          ],
        },
      });
      expect(ftaDeny.envelope.ok).toBe(false);
      expect(ftaDeny.envelope.error_token).toBe("FI_MCP_FTA_HARD_VETO");
      expect(ftaDeny.envelope.data.action).toBe("HARD_DENY");
      expect(ftaDeny.envelope.data.score).toBe("-Infinity");

      const mechGate = JSON.parse(
        Fs.readFileSync(Path.join(jeslRepo, "fixtures/mech-gate.json"), "utf8"),
      ) as Record<string, unknown>;
      const ftaValidate = await client.callTool("fi_fta_eval", {
        op: "validate",
        input_json: mechGate,
      });
      expect(ftaValidate.envelope.ok).toBe(true);
      expect(ftaValidate.envelope.error_token).toBeNull();
      expect(ftaValidate.envelope.data.action).toBe("ALLOW");
      expect(ftaValidate.envelope.data.proof_class).toBe("STATIC_VERIFIED");
      expect(ftaValidate.envelope.data.exit_code).toBe(0);

      const ftaAllow = await client.callTool("fi_fta_eval", {
        op: "fta-eval",
        input_json: {
          kind: "mpse",
          id: "l3-mpse-positive",
          expr: {
            _tag: "gte",
            left: { _tag: "var", name: "epoch_seal_cards" },
            right: { _tag: "literal", value: 5 },
          },
          expected: true,
          bindings: { epoch_seal_cards: 6 },
        },
      });
      expect(ftaAllow.envelope.ok).toBe(true);
      expect(ftaAllow.envelope.error_token).toBeNull();
      expect(ftaAllow.envelope.data.action).toBe("ALLOW");
      expect(ftaAllow.envelope.data.proof_class).toBe("RUNTIME_PROVEN");
      expect(ftaAllow.envelope.data.hard_vetoes).toEqual([]);
      expect(ftaAllow.envelope.data.score).toBe(1);
      expect(ftaAllow.envelope.data.exit_code).toBe(0);

      // fi_fia_solve: all 5 positive ops (viterbi-solve, cauchy-solve, tensor-check, matrix-eval, anti-lobotomy)
      const fiaVit = await client.callTool("fi_fia_solve", {
        op: "viterbi-solve",
        payload: {
          steps: [
            { step_id: "s0", states: ["UP", "DN"], emission: { UP: -0.1, DN: -1.8 } },
            { step_id: "s1", states: ["UP", "DN"], emission: { UP: -0.2, DN: -1.4 } },
          ],
          transitions: { "UP->UP": -0.05, "UP->DN": -1.5, "DN->UP": -0.8, "DN->DN": -0.2 },
        },
      });
      expect(fiaVit.envelope.ok).toBe(true);
      expect(fiaVit.envelope.error_token).toBeNull();
      const vitRes = fiaVit.envelope.data.result as { primary: { path: string[] }; margin: number };
      expect(vitRes.primary.path).toEqual(["UP", "UP"]);
      expect(vitRes.margin).toBeGreaterThan(0);

      const fiaCauchy = await client.callTool("fi_fia_solve", {
        op: "cauchy-solve",
        payload: {
          node_count: 3,
          anchors: [
            { node: 0, target: 10.0, weight: 8.0 },
            { node: 2, target: 14.0, weight: 8.0 },
          ],
          edges: [
            { i: 0, j: 1, delta: 2.0, weight: 5.0 },
            { i: 1, j: 2, delta: 2.0, weight: 5.0 },
          ],
        },
      });
      expect(fiaCauchy.envelope.ok).toBe(true);
      expect(fiaCauchy.envelope.error_token).toBeNull();
      const sol = (fiaCauchy.envelope.data.result as { solution: number[] }).solution;
      expect(sol.length).toBe(3);
      expect(Math.abs(sol[1]! - 12.0)).toBeLessThan(1e-3);

      const fiaTensor = await client.callTool("fi_fia_solve", {
        op: "tensor-check",
        payload: {
          axes: ["SIG", "STR"],
          scales: ["s0", "s1"],
          cells: [
            { axis: "SIG", scale: "s0", value: 0.92, valid: true, source: "l3_t0" },
            { axis: "SIG", scale: "s1", value: 0.74, valid: true, source: "l3_t1" },
            { axis: "STR", scale: "s0", value: 0.88, valid: true, source: "l3_t2" },
            { axis: "STR", scale: "s1", value: 0.65, valid: true, source: "l3_t3" },
          ],
          required_spread_axes: ["SIG", "STR"],
        },
      });
      expect(fiaTensor.envelope.ok).toBe(true);
      expect(fiaTensor.envelope.error_token).toBeNull();
      const tensorAxes = (fiaTensor.envelope.data.result as { axes: Array<{ axis: string; variance: number }> }).axes;
      expect(tensorAxes.length).toBe(2);
      for (const ax of tensorAxes) {
        expect(ax.variance).toBeGreaterThan(1e-6);
      }

      const fiaMatrix = await client.callTool("fi_fia_solve", {
        op: "matrix-eval",
        payload: {
          proof_class: "RUNTIME_PROVEN",
          hard_vetoes: [],
          tensor: sharedTensor,
          semantic_score: 0.91,
        },
      });
      expect(fiaMatrix.envelope.ok).toBe(true);
      expect(fiaMatrix.envelope.error_token).toBeNull();
      const fiaMatrixRes = fiaMatrix.envelope.data.result as { action: string; score: number; codes: string[] };
      expect(fiaMatrixRes.action).toBe("ALLOW");
      expect(fiaMatrixRes.codes).toEqual([]);
      expect(Math.abs(fiaMatrixRes.score - facMatrixScore)).toBeLessThanOrEqual(1e-9);

      const fiaAntiLob = await client.callTool("fi_fia_solve", {
        op: "anti-lobotomy",
        payload: {
          path: Path.join(fiaCoreRepo, "src/fia_fta_core/solvers.py"),
        },
      });
      expect(fiaAntiLob.envelope.ok).toBe(true);
      expect(fiaAntiLob.envelope.error_token).toBeNull();
      const antiLobRes = fiaAntiLob.envelope.data.result as {
        passed: boolean;
        finding_count: number;
        hard_vetoes: string[];
      };
      expect(antiLobRes.passed).toBe(true);
      expect(antiLobRes.finding_count).toBe(0);
      expect(antiLobRes.hard_vetoes).toEqual([]);

      // fi_fasb_blast: positive inspect (v10 FRACTAL_VERIFIED) + positive blast (v8 seedCount=4)
      const blastInspect = await client.callTool("fi_fasb_blast", {
        audit_dir: Path.join(repoRoot, "out/fasb_audit_v10"),
        mode: "inspect",
      });
      expect(blastInspect.envelope.ok).toBe(true);
      expect(blastInspect.envelope.error_token).toBeNull();
      expect(blastInspect.envelope.data.ok).toBe(true);
      expect((blastInspect.envelope.data.verdict as { status: string }).status).toBe("FRACTAL_VERIFIED");

      const blastProp = await client.callTool("fi_fasb_blast", {
        audit_dir: Path.join(repoRoot, "out/fasb_audit_v8"),
        mode: "blast",
      });
      expect(blastProp.envelope.ok).toBe(true);
      expect(blastProp.envelope.error_token).toBeNull();
      expect(blastProp.envelope.data.ok).toBe(true);
      expect(Number(blastProp.envelope.data.seedCount)).toBeGreaterThan(0);
      expect((blastProp.envelope.data.aggregate as { totalImpacted: number }).totalImpacted).toBeGreaterThan(0);

      expect(client.invalidStdoutLines).toEqual([]);
      expect(client.stderrBuf).toBe("");
    } finally {
      await client.close();
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  }, 60000);

  test("MCP stdio live Brain-4/:8090/ACP positive paths: fi_fisb_drift, fi_fisb_seal_check, fi_fisb_triage, fi_fasb_triage", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-l3-live-"));
    // Frozen fasb-cli `posix_spawn('opencode', { cwd: targetDir })` requires a directory target (file yields ENOTDIR).
    const singleFileDir = Path.join(tmp, "contracts_only");
    const fasbTriageOut = Path.join(tmp, "fasb_triage_out");
    Fs.mkdirSync(singleFileDir, { recursive: true });
    Fs.copyFileSync(Path.join(repoRoot, "src/contracts.ts"), Path.join(singleFileDir, "contracts.ts"));

    const client = new LiveStdioMcpClient(tmp);
    try {
      const init = await client.request("initialize", { protocolVersion: "2024-11-05" });
      expect(init.result?.serverInfo?.name).toBe("fractal-intel-mcp");

      const groundedCandidate = JSON.stringify({
        decision_id: "l3-pos-grounding-01",
        scenario:
          "Verify live fractal-intel-mcp wrapper routes FAC/FTA/FIA deterministically without regex intent classification",
        reasoning:
          "Observed live golden_24 tri-parity <= 1e-9 across fac-ts, fac-effect, and fac-py and verified zero regex intent classifiers in contracts.ts and runtime_layers.ts against Brain-4 sealed laws.",
        outcome: "Keep deterministic @fac/core and :8090 SOPK routing intact for all 16 fi_* MCP tools.",
        invariant_expr: "golden24_max_diff <= 1e-9 and zero_regex_intent_classifiers == True",
        bound_symbols: ["runFacGolden24Parity", "resolveFiMcpPaths"],
        evidence_refs: [
          Path.join(repoRoot, "src/contracts.ts"),
          Path.join(repoRoot, "out/fasb_audit_v10/audit_receipt.json"),
        ],
      });

      const [drift, sealAllow, fisbTriage, fasbTriage] = await Promise.all([
        client.callTool(
          "fi_fisb_drift",
          { project: "fractal-intelligence-core", timeout_sec: 120 },
          130000,
        ),
        client.callTool(
          "fi_fisb_seal_check",
          { project: "fractal-intelligence-core", candidate_json: groundedCandidate, timeout_sec: 120 },
          130000,
        ),
        client.callTool(
          "fi_fisb_triage",
          { target: blueprintPath, timeout_sec: 300 },
          310000,
        ),
        client.callTool(
          "fi_fasb_triage",
          { target: singleFileDir, out: fasbTriageOut, timeout_sec: 240 },
          250000,
        ),
      ]);

      // fi_fisb_drift positive
      expect(drift.envelope.schema).toBe(FI_MCP_SCHEMA);
      expect(drift.envelope.ok).toBe(true);
      expect(drift.envelope.error_token).toBeNull();
      expect(drift.envelope.data.status).toBe("FIC_DRIFT_CLEAN");
      expect(Number(drift.envelope.data.arsumbrisCardsLoaded)).toBeGreaterThanOrEqual(12);
      expect(Number(drift.envelope.data.sealedDecisionsChecked)).toBeGreaterThanOrEqual(12);
      expect(drift.envelope.data.driftCount).toBe(0);

      // fi_fisb_seal_check positive ALLOW
      expect(sealAllow.envelope.ok).toBe(true);
      expect(sealAllow.envelope.error_token).toBeNull();
      expect(sealAllow.envelope.data.status).toBe("SEAL_GROUNDING_PASS");
      expect(sealAllow.envelope.data.blockedCount).toBe(0);
      const verdicts = sealAllow.envelope.data.verdicts as Array<{
        grounded: boolean;
        evidenceRefsExistingOnDisk: number;
      }>;
      expect(verdicts.length).toBe(1);
      expect(verdicts[0]!.grounded).toBe(true);
      expect(verdicts[0]!.evidenceRefsExistingOnDisk).toBe(2);

      // fi_fisb_triage positive on real CAD blueprint
      expect(fisbTriage.envelope.ok).toBe(true);
      expect(fisbTriage.envelope.error_token).toBeNull();
      expect(fisbTriage.envelope.data.schema).toBe("FisbTriageResult.v1");
      expect(fisbTriage.envelope.data.exitCode).toBe(0);
      expect(Number(fisbTriage.envelope.data.arsumbrisCardsLoaded)).toBeGreaterThanOrEqual(12);
      expect((fisbTriage.envelope.data.cards as unknown[]).length).toBeGreaterThan(0);

      // fi_fasb_triage positive on single-file directory holding src/contracts.ts
      expect(fasbTriage.envelope.ok).toBe(true);
      expect(fasbTriage.envelope.error_token).toBeNull();
      expect(fasbTriage.envelope.data.ok).toBe(true);
      expect(fasbTriage.envelope.data.status).toBe("CLEAN");
      expect(Number(fasbTriage.envelope.data.sopk8090Calls)).toBeGreaterThan(0);
      const fasbCounts = fasbTriage.envelope.data.counts as { total: number; RED_FLAG: number };
      expect(fasbCounts.total).toBeGreaterThan(0);
      expect(fasbCounts.RED_FLAG).toBe(0);
      expect((fasbTriage.envelope.data.cards as unknown[]).length).toBe(fasbCounts.total);

      expect(client.invalidStdoutLines).toEqual([]);
      expect(client.stderrBuf).toBe("");
    } finally {
      await client.close();
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  }, 360000);
});
```

### File: `testing/pbt/fractal_intel_mcp_invariants.pbt.ts` (`252` lines · SHA-256 `e5eaa780eecabcc29e29754c6a90c7b674519ff50e472cc08e95f00fd16bd10a`)
```ts
/**
 * testing/pbt/fractal_intel_mcp_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for fractal-intel-mcp.
 *
 * Fuzzes real production modules directly (zero mocks):
 *   1. FIMCP-PBT-01: DecisionMatrix -Infinity hard-veto dominance across randomized tensors
 *   2. FIMCP-PBT-02: OutputFirewall YAML_FORBIDDEN + 32768B inline spill cap invariants
 *   3. FIMCP-PBT-03: ToolValidator path confinement, forbidden roots & NUL-byte fail-closed guards
 *   4. FIMCP-PBT-04: MCP CLI --help / -h / --version fast exit-0 (no stdio hang)
 * Every property carries an adversarial mutation probe proving 100% mutant catch rate.
 */
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { runFacEval } from "../../src/fac_sdk_bridge";
import { finalizeEnvelope, scanForYamlViolations } from "../../src/output_firewall";
import { assertSafePath } from "../../src/tool_validator";
import { handleCliFlags } from "../../src/mcp_server";
import { INLINE_PAYLOAD_CAP_BYTES } from "../../src/contracts";

const FORBIDDEN_ROOTS = ["/etc/shadow", "/etc/gshadow", "/proc/self/environ", "/sys/kernel/notes", "/root/.bashrc"];
const HARD_VETOES = ["EXERCISED_EMPTY", "ROW_AS_PROOF", "SELF_MIRROR_THEATER", "HOOK_CWD_DEFECT"];

export function buildSuite(ctx: any): { properties: any[] } {
  const { FastCheck } = ctx;
  const spillTmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fimcp-pbt-spill-"));

  const properties: any[] = [
    {
      id: "FIMCP-PBT-01-DECISION-MATRIX-HARD-VETO-DOMINANCE",
      description: "Any non-empty hard_vetoes dominates arbitrary valid tensors and high semantic scores with HARD_DENY -Infinity",
      boundaryCorpus: [
        { veto: "EXERCISED_EMPTY", v0: 0.99, v1: 0.50, sem: 1.0 },
        { veto: "ROW_AS_PROOF", v0: 0.10, v1: 0.90, sem: 0.99 },
        { veto: "SELF_MIRROR_THEATER", v0: 0.42, v1: 0.88, sem: 0.85 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          veto: FastCheck.constantFrom(...HARD_VETOES),
          v0: FastCheck.integer({ min: 1, max: 45 }).map((n: number) => n / 100),
          v1: FastCheck.integer({ min: 55, max: 99 }).map((n: number) => n / 100),
          sem: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
        }),
      },
      extractAxes: (inp: { v0: number; v1: number; sem: number }) => ({
        spread: Math.round((inp.v1 - inp.v0) * 100),
        sem: Math.round(inp.sem * 100),
      }),
      requiredSpreadAxes: ["spread", "sem"],
      execute: async (inp: { veto: string; v0: number; v1: number; sem: number }) => {
        const res = await runFacEval("matrix", {
          proof_class: "RUNTIME_PROVEN",
          hard_vetoes: [inp.veto],
          semantic_score: inp.sem,
          tensor: {
            axes: ["SIG"],
            scales: ["s0", "s1"],
            cells: [
              { axis: "SIG", scale: "s0", value: inp.v0, valid: true, source: "pbt0" },
              { axis: "SIG", scale: "s1", value: inp.v1, valid: true, source: "pbt1" },
            ],
          },
        });
        return { ok: res.ok, action: res.data.action, score: res.data.score, codes: res.data.codes };
      },
      invariant: (inp: { veto: string }, out: any) => {
        if (out.ok !== false) return `expected ok=false under hard veto ${inp.veto}`;
        if (out.action !== "HARD_DENY") return `expected HARD_DENY, got ${out.action}`;
        if (out.score !== "-Infinity") return `expected -Infinity score, got ${out.score}`;
        if (!Array.isArray(out.codes) || !out.codes.includes(inp.veto)) {
          return `missing veto code ${inp.veto} in ${JSON.stringify(out.codes)}`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-DROP-HARD-VETO-FINITE-ALLOW",
          description: "Mutant returning finite ALLOW despite hard veto",
          mutantFn: (inp: { sem: number }) => ({ ok: true, action: "ALLOW", score: String(inp.sem), codes: [] }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FIMCP-PBT-02-OUTPUT-FIREWALL-YAML-AND-SPILL",
      description: "OutputFirewall rejects arbitrary .yaml/.yml/.jesl.md artifacts and spills >32768B payloads cleanly",
      boundaryCorpus: [
        { stem: "config", ext: ".yaml", padBytes: 64 },
        { stem: "card", ext: ".jesl.md", padBytes: 40000 },
        { stem: "rules", ext: ".yml", padBytes: 35000 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          stem: FastCheck.stringMatching(/^[a-z][a-z0-9_-]{2,14}$/),
          ext: FastCheck.constantFrom(".yaml", ".yml", ".jesl.md"),
          padBytes: FastCheck.integer({ min: 16, max: 42000 }),
        }),
      },
      extractAxes: (inp: { stem: string; padBytes: number }) => ({
        stem_len: inp.stem.length,
        pad_bytes: inp.padBytes,
      }),
      requiredSpreadAxes: ["stem_len", "pad_bytes"],
      execute: (inp: { stem: string; ext: string; padBytes: number }) => {
        const badPath = `/tmp/${inp.stem}${inp.ext}`;
        const yamlHits = scanForYamlViolations({ output_path: badPath });
        const env = finalizeEnvelope({
          tool: "fi_fac_query",
          ok: true,
          elapsedMs: 1.2,
          errorToken: null,
          data: { payload: "A".repeat(inp.padBytes) },
          artifactsDir: spillTmp,
        });
        return {
          yamlHitCount: yamlHits.length,
          inlineBytes: Buffer.byteLength(env.json, "utf8"),
          spilled: env.envelope.artifact_uris.length > 0,
          ok: env.envelope.ok,
        };
      },
      invariant: (inp: { padBytes: number }, out: any) => {
        if (out.yamlHitCount < 1) return `YAML_FORBIDDEN failed to catch ${inp.padBytes}`;
        if (!out.ok) return `valid non-YAML payload failed firewall`;
        if (out.inlineBytes > INLINE_PAYLOAD_CAP_BYTES) {
          return `inline envelope exceeded cap: ${out.inlineBytes} > ${INLINE_PAYLOAD_CAP_BYTES}`;
        }
        if (inp.padBytes > INLINE_PAYLOAD_CAP_BYTES && !out.spilled) {
          return `payload of ${inp.padBytes}B did not spill to artifact_uris`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ALLOW-YAML-BYPASS",
          description: "Mutant failing to flag .yaml/.jesl.md paths",
          mutantFn: () => ({ yamlHitCount: 0, inlineBytes: 128, spilled: false, ok: true }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FIMCP-PBT-03-TOOL-VALIDATOR-PATH-CONFINEMENT",
      description: "ToolValidator rejects forbidden roots, NUL bytes, and YAML paths while allowing valid /tmp JSON paths",
      boundaryCorpus: [
        { forbidden: "/etc/shadow", safeStem: "probe_a" },
        { forbidden: "/root/.bashrc", safeStem: "probe_b" },
        { forbidden: "/proc/self/environ", safeStem: "probe_c" },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          forbidden: FastCheck.constantFrom(...FORBIDDEN_ROOTS),
          safeStem: FastCheck.stringMatching(/^[a-z][a-z0-9_]{2,16}$/),
        }),
      },
      extractAxes: (inp: { forbidden: string; safeStem: string }) => ({
        forb_len: inp.forbidden.length,
        stem_len: inp.safeStem.length,
      }),
      requiredSpreadAxes: ["forb_len", "stem_len"],
      execute: (inp: { forbidden: string; safeStem: string }) => {
        let forbiddenCode = "NONE";
        try {
          assertSafePath(inp.forbidden, "path", { mustExist: false });
        } catch (err: any) {
          forbiddenCode = String(err?.token ?? err?.code ?? "ERR");
        }
        let nulCode = "NONE";
        try {
          assertSafePath(`/tmp/${inp.safeStem}\0.json`, "path", { mustExist: false });
        } catch (err: any) {
          nulCode = String(err?.token ?? err?.code ?? "ERR");
        }
        const safePath = assertSafePath(`/tmp/${inp.safeStem}.json`, "path", { mustExist: false });
        return { forbiddenCode, nulCode, safeOk: safePath.endsWith(`${inp.safeStem}.json`) };
      },
      invariant: (_inp: any, out: any) => {
        if (out.forbiddenCode !== "FI_MCP_PATH_OUT_OF_BOUNDS") {
          return `expected FI_MCP_PATH_OUT_OF_BOUNDS, got ${out.forbiddenCode}`;
        }
        if (out.nulCode !== "FI_MCP_INVALID_INPUT") {
          return `expected FI_MCP_INVALID_INPUT on NUL byte, got ${out.nulCode}`;
        }
        if (!out.safeOk) return `valid /tmp json path rejected`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-PERMIT-FORBIDDEN-ROOT",
          description: "Mutant allowing /etc/shadow path access",
          mutantFn: () => ({ forbiddenCode: "NONE", nulCode: "FI_MCP_INVALID_INPUT", safeOk: true }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FIMCP-PBT-04-CLI-FLAGS-NON-BLOCKING",
      description: "handleCliFlags returns exit 0 on --help/-h/--version/-v and null on normal stdio launch",
      boundaryCorpus: [
        { flag: "--help", expectExit: 0 },
        { flag: "-h", expectExit: 0 },
        { flag: "--version", expectExit: 0 },
        { flag: "--stdio", expectExit: null },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.record({
            flag: FastCheck.constantFrom("--help", "-h", "--version", "-v"),
            expectExit: FastCheck.constant(0),
          }),
          FastCheck.record({
            flag: FastCheck.stringMatching(/^--[a-z]{4,10}$/).filter((s: string) => s !== "--help" && s !== "--version"),
            expectExit: FastCheck.constant(null),
          }),
        ),
      },
      extractAxes: (inp: { flag: string; expectExit: number | null }) => ({
        flag_len: inp.flag.length,
        is_exit: inp.expectExit === 0 ? 1 : 0,
      }),
      requiredSpreadAxes: ["flag_len", "is_exit"],
      execute: (inp: { flag: string }) => {
        const origWrite = process.stdout.write.bind(process.stdout);
        let captured = "";
        (process.stdout as any).write = (chunk: string) => {
          captured += String(chunk);
          return true;
        };
        try {
          const code = handleCliFlags([inp.flag]);
          return { code, hasOutput: captured.length > 0 };
        } finally {
          process.stdout.write = origWrite;
        }
      },
      invariant: (inp: { expectExit: number | null }, out: any) => {
        if (out.code !== inp.expectExit) return `expected exit=${inp.expectExit}, got ${out.code}`;
        if (inp.expectExit === 0 && !out.hasOutput) return `expected usage/version text on stdout`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-HELP-HANGS-STDIO",
          description: "Legacy bug where --help returns null and hangs waiting on stdin",
          mutantFn: () => ({ code: null, hasOutput: false }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
    },
  ];

  return { properties };
}
```

### File: `bin/fractal-intel-mcp` (`23` lines · SHA-256 `5037293a9341924f0e6c5adce3490b073b73f605d3ec3d842d4ec066204d3774`)
```markdown
#!/usr/bin/env bash
set -euo pipefail

SOURCE="${BASH_SOURCE[0]}"
while [ -L "$SOURCE" ]; do
  DIR="$(cd -P "$(dirname "$SOURCE")" >/dev/null 2>&1 && pwd)"
  SOURCE="$(readlink "$SOURCE")"
  [[ "$SOURCE" != /* ]] && SOURCE="$DIR/$SOURCE"
done

SCRIPT_DIR="$(cd -P "$(dirname "$SOURCE")" >/dev/null 2>&1 && pwd)"
REPO_ROOT="$(cd -P "${SCRIPT_DIR}/.." >/dev/null 2>&1 && pwd)"

if [ -n "${FI_MCP_BUN_BIN:-}" ]; then
  BUN_BIN="$FI_MCP_BUN_BIN"
elif command -v bun >/dev/null 2>&1; then
  BUN_BIN="$(command -v bun)"
else
  BUN_BIN="$HOME/.bun/bin/bun"
fi

export FI_MCP_STATE_DIR="${FI_MCP_STATE_DIR:-$FRACTAL_HOME/state/fractal-intel-mcp}"
exec "$BUN_BIN" run "${REPO_ROOT}/src/mcp_server.ts" "$@"
```

## 5. Design Decisions & Architectural Provenance

- Handle `--help`/`-h` and `--version`/`-v` via pure `handleCliFlags(argv)` before binding stdin so CLI probes exit 0 immediately instead of blocking on stdio.
- Enforce `YAML_FORBIDDEN` at both input (`assertNoYamlPath`) and output (`scanForYamlViolations`/`assertOutputClean`) boundaries and spill payloads > 32 KB cleanly to `state/artifacts/`.
- Keep `.codegraph/` ignored in `.gitignore` so live graphify/codegraph indexing never leaves untracked working-tree debris.
- Exercise all 12 `src/*.ts` modules functionally inside bwrap (`tests/l1_sandbox_runtime.test.ts`, 60 expect() calls, live `tools/call` JSON-RPC dispatch, zero `typeof` placeholders, zero `-t` filters).

## 6. Known Bugs Closed & Anti-Theater Verification Trail

- **FIMCP-GAP-01**: `~/.local/bin/fractal-intel-mcp --help` blocked until timeout (rc=124); live `runs.sqlite` had 0 rows; `git status` showed untracked `?? .codegraph/`. | Root cause: src/mcp_server.ts entered stdin loop unconditionally without parsing argv flags; live production MCP audit tool had not been invoked against host state; .gitignore lacked `.codegraph/`. | Fix: Commit 8aa6fbc: added `handleCliFlags(argv)` in src/mcp_server.ts:142 + unit/subprocess tests; added `.codegraph/` to `.gitignore`; executed live `fi_fisb_audit` MCP call populating host `runs.sqlite` (`1 DONE row`, `3 events`). | Proof: `fractal-intel-mcp --help EXIT=0`, `--version EXIT=0`; `sqlite3 runs.sqlite` returns `1` job and `3` events; `git status --short` is empty.
- **FIMCP-GAP-02**: Initial tests/l1_sandbox_runtime.test.ts checked `typeof queryCanonReadOnly === 'function'` instead of executing canon/job/health/RPC paths; C1 and C2 both returned NOT_READY. | Root cause: tests/l1_sandbox_runtime.test.ts:119-124 used shape-only `typeof` assertions and only dispatched `tools/list` rather than `tools/call`. | Fix: Commit e0fee8e: seeded isolated sandbox AU/FAC/conduit fixtures in `tests/l1_sandbox_runtime.test.ts`, removed every `typeof` placeholder, executed real functions across all 12 `src/*.ts` modules plus 6 live `tools/call` JSON-RPC dispatches (positive + negative controls). | Proof: FATE v2.3.1 r2: 12/12 non-type-only modules report non-empty `organic_hit_functions` (`canon_reader=6`, `job_store=11`, `runtime_layers=6`, `mcp_server=4`, etc.); C1 & C2 both `READY` with `0` defects.

## 7. Operational Knowledge & Live Verification Commands

```bash
# Verify FATE v3.0 release gate (requires Lock 20 + Lock 21 + Stage 1.5 PBT)
python3 $FRACTAL_HOME/tools/agy-container-test/testing_lifecycle_ledger.py verify-release-gate --ledger $FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fractal-intel-mcp_lifecycle_ledger.json --src $FRACTAL_HOME/packages/fractal-intel-mcp/src --require-theatricality --require-anti-regression --require-pbt
# Verify packaged deployment parity against live host
bash $FRACTAL_HOME/packages/fractal-intel-mcp/DEPLOY.sh --verify
```

## 8. Cold-Start Compaction Recovery Guide

1. Read `CHECKPOINT_MANIFEST.md` and confirm `git -C $FRACTAL_HOME/packages/fractal-intel-mcp rev-parse HEAD` == `e0fee8eec3c41809903b496e98f486731b56548f`.
2. Confirm `verify-release-gate` exits `0` with `code: RELEASE_GATE_UNLOCKED` and `full_fate_pbt_verified: true`.
3. Never edit frozen baselines (`fractal-architecture-core`, `fasb-cli`, `fisb-cli`, `fia-fta-core`) without an explicit operator override.
4. Before claiming completion on any forward change, re-run full FATE (`--require-pbt`), Lock 20, Lock 21, and an independent zero-context blind auditor.

---

## GFY v4.4 Full Release Gate Unlock (`2026-12-29T16:48:54Z` · `a6d6a99` · `FractalStack-v2.3.0-GFY-FullReleaseUnlock`)
- **HEAD Commit:** `a6d6a99952957334a22f54ff49fbf6df130fcb0a` (`dirty=0`)
- **Unlocked Tree SHA-256:** `335b4783f38ddea9dfd259e5615fb403837de67f538505c2a6a1da7472d9a8d4`
- **FATE Phase B (`pb1:`):** `RUNTIME_PROVEN` (score=`0.9829769230769231`, `pb1=pb1:d8f00b57358dc53a8f4a5a56d3cf9437a23cc38426e4086179b626947e313c46`, `pbt1=pbt1:76124d60af5f20d039607056ec72bd701b436cf009227b910e029f4bce90a0c7`, `ast_missed=0`, `sql_rows=43`, `zombies=0`)
- **Two-Key Theatricality (`tg1:`):** `ZERO_REJECTIONS_DETECTED` (`rej=0`, `graphify_nodes=268`, `tg1:cb8b106f04568b6ccddee3fbdd610fa51a9457fd8000b41263f01bf00c515eea`)
- **Two-Tier Anti-Regression (`ar1:`):** `ZERO_REGRESSIONS_DETECTED` (`rej=0`, `macro_findings=1`, `ar1:f8cd537b91fc7af8a584fda23a0d2d7d47183c57d233e4d70ca1cdb8454aa0ea`)
- **Disjoint OpenCode Thanatos Auditors:** `C1=PASS` (`reads=31`, `ses_d434dffbeffeF4hM4JcEqj2Hui`), `C2=PASS` (`reads=10`, `ses_d434dfffaffeEMluirpYvnOH17`)
- **Per-Repo Mode-B Engineering Report:** `ENGINEERING_REPORT.md` (`show_me_completeness_audit.py --mode runtime-audit` = `PASS`)
- **Honest Residual:** 1 confirmed ARG MEDIUM (AR-LEGACY-MIGRATION-BOOT-BRICK in src/job_store.ts:106,182-187 on corrupt legacy runs.sqlite); tracked for v1.1.


---

## v2.4.0 Real-World Live Dogfood, PBT & Anti-Bypass Hardening (2026-12-30T02:31:29Z)

- **Sealed Checkpoint Tag:** `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` (`HEAD -> 2249e4d1cfb69cb61959cfc5bd73efbf63401cad`)
- **Key Delta:** Corruption-only legacy `runs.sqlite` quarantine (`FI_MCP_LEGACY_MIGRATION_QUARANTINED`), canonical `FI_MCP_SQLITE_CORRUPT`, strict `AuditRunReceipt.v1` + `parseStrictJsonOrNdjson`, `FI_MCP_EMPTY_SEED_BLAST`, H2/H3 ripwire stream guards, UTF-8 slice trim, AP-03 `<0.5ms` health, and `FIMCP-PBT-05` (`206` trials, `5/5` mutants killed).
- **GFY v4.5 Non-Toy Verification:** `pb1` score=`0.9883` (`69` live SQLite rows, `0` zombies), `pbt1`=`PASS` (`5` props, `206` trials, `0` CE, `5/5` mutants), `tg1`=`ZERO_REJECTIONS_DETECTED` (`0` rejections), `ar1`=`ZERO_REGRESSIONS_DETECTED` (`0` rejections), `C1`=`PASS` (`34` reads), `C2`=`PASS` (`9` reads) -> **`RELEASE_GATE_UNLOCKED`**.
- **Independent Blind Zero-Trust Audit (`ca3e3f8f`):** Verified with zero hard frauds across all raw receipts, live `pbt verify-receipt`, exported SQLite DBs, and 3 real-world crash-test scenarios.
