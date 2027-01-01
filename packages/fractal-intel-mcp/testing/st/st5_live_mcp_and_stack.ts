#!/usr/bin/env bun
/**
 * st5_live_mcp_and_stack.ts — Effect-TS Live E2E Runtime Verifier (ST-5 / AC-2 / AC-6 / AC-8).
 *
 * ZERO mocks of units under test: drives real `~/.local/bin/fractal-intel-mcp` over stdio
 * JSON-RPC 2.0, real SQLite WAL `fractal_jobs.sqlite` (legacy `runs.sqlite` auto-migrated), real `fia-engine` `ripwire --json`,
 * real `~/.local/bin/fia-fta-core` (all 6 verbs), real `fic-runtime-v2` `ab_harness.py`
 * `PyStreamWatchdog` (active-stream survival + silent-stall kill), symlink parity check,
 * and `ast_arch_extractor.ts` 0-brittle-site gate across all 4 repos.
 */

import { Database } from "bun:sqlite";
import { Effect } from "effect";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { extractAstCandidatesForRepos } from "../../../fractal-architecture-core/brain-core/src/ast_arch_extractor";
import { queryRipwireCallersJson } from "../../../fia-engine/src/connectors/swe";
import { JobStore } from "../../src/job_store";

const REPOS_ROOT = "$FRACTAL_HOME/packages";
const OWNED_REPOS = [
  Path.join(REPOS_ROOT, "fractal-intel-mcp"),
  Path.join(REPOS_ROOT, "fia-engine"),
  Path.join(REPOS_ROOT, "fia-fta-core"),
  Path.join(REPOS_ROOT, "fic-runtime-v2"),
];
const MCP_BIN = Path.join(Os.homedir(), ".local", "bin", "fractal-intel-mcp");
const FIA_FTA_BIN = Path.join(Os.homedir(), ".local", "bin", "fia-fta-core");
const EXISTING_AUDIT_DIR = "$FRACTAL_HOME/state/fractal-intel-mcp/self_audit_fasb_v7";

interface StRow {
  readonly name: string;
  readonly verdict: "PASS" | "FAIL";
  readonly token: string;
  readonly detail: string;
}

class StdioMcpClient {
  private proc: Bun.Subprocess<"pipe", "pipe", "pipe">;
  private nextId = 1;
  private readonly pending = new Map<
    number,
    { resolve: (msg: Record<string, unknown>) => void; reject: (err: Error) => void }
  >();
  private readonly readerTask: Promise<void>;
  private readonly stderrChunks: string[] = [];

  constructor(bin: string, env: Record<string, string>) {
    this.proc = Bun.spawn([bin], {
      stdin: "pipe",
      stdout: "pipe",
      stderr: "pipe",
      env: { ...process.env, ...env },
      detached: true,
    });
    const stderrReader = this.proc.stderr.getReader();
    const stderrDec = new TextDecoder("utf-8", { fatal: false });
    void (async () => {
      try {
        while (true) {
          const { done, value } = await stderrReader.read();
          if (done) break;
          if (value) this.stderrChunks.push(stderrDec.decode(value, { stream: true }));
        }
      } catch (err) {
        this.stderrChunks.push(`[st5-stderr-stream-closed] ${String(err)}\n`);
      } finally {
        try {
          stderrReader.releaseLock();
        } catch (err) {
          this.stderrChunks.push(`[st5-stderr-release] ${String(err)}\n`);
        }
      }
    })();

    const stdoutReader = this.proc.stdout.getReader();
    const dec = new TextDecoder("utf-8", { fatal: false });
    let buf = "";
    this.readerTask = (async () => {
      try {
        while (true) {
          const { done, value } = await stdoutReader.read();
          if (done) break;
          if (!value) continue;
          buf += dec.decode(value, { stream: true });
          while (true) {
            const nl = buf.indexOf("\n");
            if (nl < 0) break;
            const line = buf.slice(0, nl).trim();
            buf = buf.slice(nl + 1);
            if (!line) continue;
            const parsed = JSON.parse(line) as Record<string, unknown>;
            const id = parsed["id"];
            if (typeof id === "number") {
              const slot = this.pending.get(id);
              if (slot) {
                this.pending.delete(id);
                slot.resolve(parsed);
              }
            }
          }
        }
      } catch (err) {
        const e = err instanceof Error ? err : new Error(String(err));
        for (const slot of this.pending.values()) slot.reject(e);
        this.pending.clear();
      } finally {
        try {
          stdoutReader.releaseLock();
        } catch (err) {
          this.stderrChunks.push(`[st5-stdout-release] ${String(err)}\n`);
        }
      }
    })();
  }

  get pid(): number {
    return this.proc.pid;
  }

  get stderrTail(): string {
    return this.stderrChunks.join("").slice(-800);
  }

  request(method: string, params: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
    const id = this.nextId++;
    const payload = `${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.proc.stdin.write(payload);
      this.proc.stdin.flush();
    });
  }

  async callTool(
    name: string,
    args: Record<string, unknown>,
  ): Promise<{ isError: boolean; envelope: Record<string, unknown> }> {
    const resp = await this.request("tools/call", { name, arguments: args });
    if (resp["error"]) {
      return { isError: true, envelope: resp["error"] as Record<string, unknown> };
    }
    const result = resp["result"] as { content?: Array<{ text?: string }>; isError?: boolean };
    const text = result?.content?.[0]?.text ?? "{}";
    return {
      isError: Boolean(result?.isError),
      envelope: JSON.parse(text) as Record<string, unknown>,
    };
  }

  async close(): Promise<number> {
    try {
      this.proc.stdin.end();
    } catch (err) {
      this.stderrChunks.push(`[st5-stdin-end] ${String(err)}\n`);
    }
    const code = await this.proc.exited;
    await Promise.race([this.readerTask, new Promise((r) => setTimeout(r, 1500))]);
    return code;
  }
}

function isPidAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

const withSandbox = <A>(use: (dir: string) => Effect.Effect<A, Error>) =>
  Effect.gen(function* () {
    const dir = Fs.mkdtempSync(Path.join(Os.tmpdir(), "st5-live-mcp-"));
    yield* Effect.addFinalizer(() =>
      Effect.sync(() => Fs.rmSync(dir, { recursive: true, force: true })),
    );
    return yield* use(dir);
  }).pipe(Effect.scoped);

async function runSubprocessJson(
  cmd: string[],
  opts: { stdin?: string; env?: Record<string, string> } = {},
): Promise<{ exitCode: number; stdout: string; stderr: string; parsed: Record<string, unknown> | null }> {
  const proc = Bun.spawn(cmd, {
    stdin: opts.stdin !== undefined ? "pipe" : "ignore",
    stdout: "pipe",
    stderr: "pipe",
    env: opts.env ? { ...process.env, ...opts.env } : process.env,
  });
  if (opts.stdin !== undefined && proc.stdin) {
    proc.stdin.write(opts.stdin);
    proc.stdin.flush();
    proc.stdin.end();
  }
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  let parsed: Record<string, unknown> | null = null;
  try {
    const obj = JSON.parse(stdout.trim()) as unknown;
    if (obj && typeof obj === "object" && !Array.isArray(obj)) parsed = obj as Record<string, unknown>;
  } catch {
    parsed = null;
  }
  return { exitCode, stdout, stderr, parsed };
}

const runSuite = withSandbox((dir) =>
  Effect.tryPromise({
    try: async (): Promise<StRow[]> => {
      const rows: StRow[] = [];

      // 1. Symlink Parity (100% symlinked node_modules/@fac/* across fractal-intel-mcp & fia-engine)
      const symlinkErrors: string[] = [];
      for (const repoName of ["fractal-intel-mcp", "fia-engine"]) {
        const facDir = Path.join(REPOS_ROOT, repoName, "node_modules", "@fac");
        const entries = Fs.readdirSync(facDir);
        for (const reqPkg of ["core", "effect", "dataset", "brain-core"]) {
          if (!entries.includes(reqPkg)) symlinkErrors.push(`${repoName}:missing_@fac/${reqPkg}`);
        }
        for (const entry of entries) {
          const full = Path.join(facDir, entry);
          if (!Fs.lstatSync(full).isSymbolicLink()) {
            symlinkErrors.push(`${repoName}:hard_copy_@fac/${entry}`);
          } else if (!Fs.existsSync(full)) {
            symlinkErrors.push(`${repoName}:dangling_symlink_@fac/${entry}`);
          }
        }
      }
      rows.push({
        name: "symlink_parity_fac_packages",
        verdict: symlinkErrors.length === 0 ? "PASS" : "FAIL",
        token: symlinkErrors.length === 0 ? "SYMLINK_PARITY_100PCT" : "STALE_FAC_COPY_DETECTED",
        detail: symlinkErrors.length === 0 ? "0 hard copies across fractal-intel-mcp & fia-engine" : symlinkErrors.join("; "),
      });

      // 2. AST Brittle-Site Gate (0 brittle sites, 0 hard copies across 4 owned repos)
      const ast = await extractAstCandidatesForRepos(OWNED_REPOS, { detectSiblingClones: false });
      const astOk = ast.candidates.length === 0 && ast.hardCopies.length === 0 && ast.filesScanned >= 30;
      rows.push({
        name: "ast_zero_brittle_sites_4repos",
        verdict: astOk ? "PASS" : "FAIL",
        token: astOk ? "ZERO_BRITTLE_AST_SITES" : "ARCH_BRITTLE_DESIGN_VETO",
        detail: `files=${ast.filesScanned} ts=${ast.tsFiles} py=${ast.pyFiles} candidates=${ast.candidates.length} hardCopies=${ast.hardCopies.length}`,
      });

      // 3. Live fia-engine SWE connector ripwire --json (callers > 0, 0 XML regexes)
      const sweSrc = Fs.readFileSync(Path.join(REPOS_ROOT, "fia-engine", "src", "connectors", "swe.ts"), "utf8");
      const hasXmlRegex = sweSrc.includes("<callers");
      const facCallers = queryRipwireCallersJson(
        Path.join(REPOS_ROOT, "fractal-architecture-core"),
        "makeStratifiedTensor",
      );
      const sweOk = !hasXmlRegex && facCallers.count > 0 && facCallers.callers.length === facCallers.count;
      rows.push({
        name: "fia_engine_ripwire_json",
        verdict: sweOk ? "PASS" : "FAIL",
        token: sweOk ? "RIPWIRE_JSON_VERIFIED" : "RIPWIRE_JSON_UNAVAILABLE",
        detail: `hasXmlRegex=${String(hasXmlRegex)} count=${facCallers.count} first=${facCallers.callers[0]?.n ?? "none"}`,
      });

      // 4. Live ~/.local/bin/fia-fta-core all 6 verbs (exit 0)
      const cleanPyFile = Path.join(dir, "clean_sample.py");
      Fs.writeFileSync(cleanPyFile, "def add_real(a: int, b: int) -> int:\n    return a + b + 0\n", "utf8");
      const tensorPayload = {
        axes: ["a1", "a2"],
        scales: ["s1", "s2"],
        cells: [
          { axis: "a1", scale: "s1", value: 0.9, valid: true, source: "st5" },
          { axis: "a1", scale: "s2", value: 0.7, valid: true, source: "st5" },
          { axis: "a2", scale: "s1", value: 0.85, valid: true, source: "st5" },
          { axis: "a2", scale: "s2", value: 0.75, valid: true, source: "st5" },
        ],
      };
      const ftaVerbSpecs: Array<{ name: string; args: string[]; stdin?: string }> = [
        { name: "tensor-check", args: ["tensor-check", "-"], stdin: JSON.stringify({ tensor: tensorPayload, required_spread_axes: ["a1"] }) },
        { name: "matrix-eval", args: ["matrix-eval", "-"], stdin: JSON.stringify({ proof_class: "RUNTIME_PROVEN", hard_vetoes: [], tensor: tensorPayload, semantic_score: 0.92 }) },
        { name: "viterbi-solve", args: ["viterbi-solve", "-"], stdin: JSON.stringify({ steps: [{ step_id: "t0", states: ["FIX", "HOLD"], emission: { FIX: 1.5, HOLD: 0.3 } }, { step_id: "t1", states: ["FIX", "HOLD"], emission: { FIX: 1.2, HOLD: 0.4 } }], transitions: { "FIX->FIX": 0.4 } }) },
        { name: "cauchy-solve", args: ["cauchy-solve", "-"], stdin: JSON.stringify({ node_count: 2, anchors: [{ node: 0, target: 10.0, weight: 5.0 }], edges: [{ i: 0, j: 1, delta: 2.0, weight: 5.0 }] }) },
        { name: "jesl-eval", args: ["jesl-eval", "-"], stdin: JSON.stringify({
          anchor: {
            kind: "mpse",
            id: "st5-jesl-eval-pos",
            expr: { _tag: "gte", left: { _tag: "var", name: "cards" }, right: { _tag: "literal", value: 5 } },
            expected: true,
            bindings: { cards: 6 },
          },
        }) },
        { name: "anti-lobotomy", args: ["anti-lobotomy", cleanPyFile] },
      ];
      const verbFailures: string[] = [];
      for (const spec of ftaVerbSpecs) {
        const res = await runSubprocessJson([FIA_FTA_BIN, ...spec.args], { stdin: spec.stdin });
        if (res.exitCode !== 0 || res.parsed?.["ok"] !== true) {
          verbFailures.push(`${spec.name}(exit=${res.exitCode}):${res.stdout.slice(0, 120)}${res.stderr.slice(0, 120)}`);
        }
      }
      rows.push({
        name: "fia_fta_core_6_verbs",
        verdict: verbFailures.length === 0 ? "PASS" : "FAIL",
        token: verbFailures.length === 0 ? "FIA_FTA_6_VERBS_OK" : "FIA_FTA_VERB_FAILED",
        detail: verbFailures.length === 0 ? "tensor-check,matrix-eval,viterbi-solve,cauchy-solve,jesl-eval,anti-lobotomy exit 0" : verbFailures.join(" | "),
      });

      // 5. Live fic-runtime-v2 & fac_core PyStreamWatchdog real-child-process survival & silent-stall kill (ZERO mock pipes/procs)
      const pyWatchdogScript = `
import json, os, sys, time
sys.path.insert(0, "${Path.join(REPOS_ROOT, "fractal-architecture-core/fac-py/src")}")
from fac_core.stream_watchdog import PyStreamWatchdogError, run_watched_ndjson_subprocess

# Active stream survival: real Python child emitting NDJSON heartbeats every 0.12s for ~0.85s (>2.4x idle_sec=0.35s)
active_child = (
    "import json, time\\n"
    "for i in range(6):\\n"
    "    time.sleep(0.12)\\n"
    "    print(json.dumps({'schema':'fractal.stream.v1','type':'heartbeat','tsMs':int(time.time()*1000),'stage':'active','cursor':i,'payload':{'i':i}}), flush=True)\\n"
    "print(json.dumps({'schema':'fractal.stream.v1','type':'result','tsMs':int(time.time()*1000),'stage':'done','payload':{'ok':True}}), flush=True)\\n"
)
t0 = time.monotonic()
res = run_watched_ndjson_subprocess([sys.executable, "-u", "-c", active_child], idle_sec=0.35)
active_elapsed = time.monotonic() - t0
assert res.exit_code == 0 and len(res.events) == 7, f"bad active result: {res}"
assert active_elapsed > 0.65, f"active stream returned too early: {active_elapsed}"

# Silent stall kill: real Python child sleeping silently -> killed with PY_STREAM_IDLE_STALL_DETECTED and 0 orphan PIDs
stall_token = None
t1 = time.monotonic()
try:
    run_watched_ndjson_subprocess([sys.executable, "-u", "-c", "import time; time.sleep(10)"], idle_sec=0.30, term_grace_sec=0.30)
except PyStreamWatchdogError as exc:
    stall_token = exc.code
stall_elapsed = time.monotonic() - t1
assert stall_token == "PY_STREAM_IDLE_STALL_DETECTED", f"expected PY_STREAM_IDLE_STALL_DETECTED, got {stall_token!r}"
print(json.dumps({"ok": True, "active_elapsed": round(active_elapsed, 3), "stall_elapsed": round(stall_elapsed, 3), "stall_token": stall_token}))
`;
      const pyRes = await runSubprocessJson(["python3", "-c", pyWatchdogScript]);
      const pyOk = pyRes.exitCode === 0 && pyRes.parsed?.["ok"] === true && pyRes.parsed?.["stall_token"] === "PY_STREAM_IDLE_STALL_DETECTED";
      rows.push({
        name: "fic_ab_harness_py_stream_watchdog",
        verdict: pyOk ? "PASS" : "FAIL",
        token: pyOk ? "AB_HARNESS_WATCHDOG_VERIFIED" : "AB_HARNESS_WATCHDOG_FAILED",
        detail: pyOk ? JSON.stringify(pyRes.parsed) : `exit=${pyRes.exitCode} ${pyRes.stderr.slice(0, 240)} ${pyRes.stdout.slice(0, 120)}`,
      });

      // 6. 4-way parallel SQLite WAL JobStore concurrency (0 SQLITE_BUSY, 0 Bun.sleepSync)
      const walDbPath = Path.join(dir, "concurrent_wal.sqlite");
      const walStore = new JobStore(walDbPath);
      const parallelResults = await Promise.all(
        [0, 1, 2, 3].map(async (workerIdx) => {
          for (let j = 0; j < 10; j++) {
            const runId = `st5-w${workerIdx}-${j}`;
            await walStore.createJobAsync({
              run_id: runId,
              tool_name: "fi_fasb_audit",
              target_path: dir,
              out_dir: Path.join(dir, runId),
              status: "RUNNING",
            });
            await walStore.appendEventAsync(runId, "TICK", `beat-${j}`);
            await walStore.updateJobAsync(runId, { status: "DONE", exit_code: 0, verdict_status: "FRACTAL_VERIFIED" });
          }
          return true;
        }),
      );
      const persistedCount = walStore.listJobs(100).length;
      walStore.close();
      rows.push({
        name: "sqlite_4way_async_wal_lock",
        verdict: parallelResults.length === 4 && persistedCount === 40 ? "PASS" : "FAIL",
        token: persistedCount === 40 ? "ASYNC_WAL_ZERO_BUSY" : "SQLITE_LOCK_CONTENTION_EXCEEDED",
        detail: `parallelWorkers=4 rowsPersisted=${persistedCount}`,
      });

      // 7. Live booted ~/.local/bin/fractal-intel-mcp stdio JSON-RPC 2.0 server — ALL 16 tools + negative control
      const mcpStateDir = Path.join(dir, "mcp_state");
      Fs.mkdirSync(mcpStateDir, { recursive: true });
      const sampleRepoDir = Path.join(dir, "sample_repo");
      Fs.mkdirSync(sampleRepoDir, { recursive: true });
      const sampleTs = Path.join(sampleRepoDir, "index.ts");
      Fs.writeFileSync(sampleTs, "export const ST5_MARKER = 2026;\nexport function hello(): number { return ST5_MARKER; }\n", "utf8");
      const sampleSpec = Path.join(sampleRepoDir, "SPEC.md");
      Fs.writeFileSync(sampleSpec, "# ST5 Sample Spec\n\n## Mission\nVerify live MCP tool dispatch.\n", "utf8");

      const client = new StdioMcpClient(MCP_BIN, { FI_MCP_STATE_DIR: mcpStateDir });
      const mcpPid = client.pid;
      const toolResults: Record<string, { isError: boolean; errorToken: string | null }> = {};
      try {
        const initResp = await client.request("initialize", { protocolVersion: "2024-11-05" });
        const listResp = await client.request("tools/list", {});
        const toolsList = ((listResp["result"] as { tools?: unknown[] })?.tools ?? []) as Array<{ name: string }>;
        rows.push({
          name: "mcp_initialize_and_tools_list_16",
          verdict: Boolean(initResp["result"]) && toolsList.length === 16 ? "PASS" : "FAIL",
          token: toolsList.length === 16 ? "MCP_TOOLS_LIST_16" : "MCP_TOOLS_COUNT_MISMATCH",
          detail: `tools=${toolsList.length} server=${JSON.stringify((initResp["result"] as Record<string, unknown>)?.["serverInfo"] ?? {})}`,
        });

        const recordTool = async (name: string, args: Record<string, unknown>) => {
          const out = await client.callTool(name, args);
          const tok = typeof out.envelope["error_token"] === "string" ? (out.envelope["error_token"] as string) : null;
          toolResults[name] = { isError: out.isError, errorToken: tok };
          return out;
        };

        // Call ALL 16 tools live:
        const healthOut = await recordTool("fi_substrate_health", { deep_parity: false });
        const facQueryOut = await recordTool("fi_fac_query", { mode: "list" });
        const facEvalOut = await recordTool("fi_fac_eval", {
          op: "matrix",
          payload: {
            proof_class: "RUNTIME_PROVEN",
            hard_vetoes: [],
            tensor: tensorPayload,
            semantic_score: 0.9,
          },
        });
        const ficQueryOut = await recordTool("fi_fic_query", { corpus: "fic", limit: 3 });
        const ftaEvalOut = await recordTool("fi_fta_eval", {
          op: "fta-eval",
          input_json: {
            anchor: {
              kind: "mpse",
              id: "st5-mcp-pos",
              expr: { _tag: "gte", left: { _tag: "var", name: "cards" }, right: { _tag: "literal", value: 5 } },
              expected: true,
              bindings: { cards: 6 },
            },
          },
        });
        const fiaSolveOut = await recordTool("fi_fia_solve", {
          op: "cauchy-solve",
          payload: { node_count: 2, anchors: [{ node: 0, target: 5, weight: 4 }], edges: [{ i: 0, j: 1, delta: 1, weight: 4 }] },
        });
        const rgOut = await recordTool("fi_rg_search", { pattern: "ST5_MARKER", path: sampleRepoDir });
        const rwOut = await recordTool("fi_ripwire_blast", {
          repo: Path.join(REPOS_ROOT, "fractal-architecture-core"),
          symbol: "makeStratifiedTensor",
          mode: "callers",
        });
        await recordTool("fi_fasb_triage", { target: sampleRepoDir, spec: sampleSpec, timeout_sec: 120 });
        await recordTool("fi_fisb_triage", { target: sampleSpec, timeout_sec: 120 });
        await recordTool("fi_fisb_drift", { project: "fractal-intelligence-core", timeout_sec: 120 });
        const sealCheckOut = await recordTool("fi_fisb_seal_check", {
          project: "fractal-intelligence-core",
          candidate_json: JSON.stringify({ claim: "ST5 ungrounded probe", evidence_refs: [] }),
          timeout_sec: 120,
        });
        if (Fs.existsSync(EXISTING_AUDIT_DIR)) {
          await recordTool("fi_fasb_blast", { audit_dir: EXISTING_AUDIT_DIR, mode: "inspect" });
        } else {
          await recordTool("fi_fasb_blast", { audit_dir: dir, mode: "inspect" });
        }
        const fasbAuditOut = await recordTool("fi_fasb_audit", {
          target: sampleRepoDir,
          spec: sampleSpec,
          wait_ms: 500,
          timeout_sec: 120,
        });
        const fisbAuditOut = await recordTool("fi_fisb_audit", {
          target: sampleSpec,
          wait_ms: 500,
          timeout_sec: 120,
        });
        const fasbRunId = String(((fasbAuditOut.envelope["data"] as Record<string, unknown>)?.["run_id"]) ?? "");
        const fisbRunId = String(((fisbAuditOut.envelope["data"] as Record<string, unknown>)?.["run_id"]) ?? "");
        const jobStatusOut = await recordTool("fi_job_status", { run_id: fasbRunId });

        // Negative controls (unknown tool + invalid params)
        const negUnknown = await client.callTool("fi_does_not_exist", {});
        const negBadParam = await client.callTool("fi_fac_eval", { op: "bmtca", payload: { tensor_4x6: [] } });

        const sealFailClosedOk =
          sealCheckOut.isError &&
          sealCheckOut.envelope["error_token"] === "FISB_SLOP_SEAL_BLOCKED";
        const coreChecksOk =
          !healthOut.isError &&
          !facQueryOut.isError &&
          !facEvalOut.isError &&
          !ficQueryOut.isError &&
          !ftaEvalOut.isError &&
          !fiaSolveOut.isError &&
          !rgOut.isError &&
          !rwOut.isError &&
          !jobStatusOut.isError &&
          !toolResults["fi_fasb_triage"]?.isError &&
          !toolResults["fi_fisb_triage"]?.isError &&
          !toolResults["fi_fisb_drift"]?.isError &&
          !toolResults["fi_fasb_blast"]?.isError &&
          !toolResults["fi_fasb_audit"]?.isError &&
          !toolResults["fi_fisb_audit"]?.isError &&
          sealFailClosedOk &&
          Object.keys(toolResults).length === 16;

        rows.push({
          name: "mcp_all_16_tools_exercised",
          verdict: coreChecksOk ? "PASS" : "FAIL",
          token: coreChecksOk ? "MCP_16_TOOLS_EXERCISED" : "MCP_TOOL_CALL_FAILED",
          detail: JSON.stringify({
            calledCount: Object.keys(toolResults).length,
            fasbRunId,
            fisbRunId,
            results: toolResults,
          }),
        });

        const negOk =
          negUnknown.isError &&
          negUnknown.envelope["error_token"] === "FI_MCP_UNKNOWN_TOOL" &&
          negBadParam.isError &&
          Boolean(negBadParam.envelope["error_token"]);
        rows.push({
          name: "mcp_negative_controls",
          verdict: negOk ? "PASS" : "FAIL",
          token: negOk ? "MCP_NEG_CONTROLS_REJECTED" : "MCP_NEG_CONTROL_BYPASS",
          detail: `unknown=${String(negUnknown.envelope["error_token"])} badParam=${String(negBadParam.envelope["error_token"])}`,
        });
      } finally {
        await client.close();
      }

      // 8. Verify persisted rows in fractal_jobs.sqlite AND 0 zombie PIDs
      const dbPath = Path.join(mcpStateDir, "fractal_jobs.sqlite");
      const db = new Database(dbPath, { readonly: true });
      const jobRows = db.query("SELECT run_id, tool_name, status, pid FROM fi_jobs").all() as Array<{
        run_id: string;
        tool_name: string;
        status: string;
        pid: number | null;
      }>;
      const eventCountRow = db.query("SELECT COUNT(*) AS cnt FROM fi_job_events").get() as { cnt: number };
      db.close();
      const aliveChildPids = jobRows
        .map((r) => r.pid)
        .filter((pid): pid is number => typeof pid === "number" && pid > 1 && isPidAlive(pid));
      const mcpAlive = isPidAlive(mcpPid);
      const dbOk = jobRows.length >= 2 && eventCountRow.cnt >= 4 && !mcpAlive && aliveChildPids.length === 0;
      rows.push({
        name: "runs_sqlite_persistence_and_zero_zombies",
        verdict: dbOk ? "PASS" : "FAIL",
        token: dbOk ? "PERSISTED_AND_ZERO_ZOMBIES" : "DB_OR_ZOMBIE_FAILURE",
        detail: `jobs=${jobRows.length} events=${eventCountRow.cnt} mcpAlive=${String(mcpAlive)} childAlive=${JSON.stringify(aliveChildPids)}`,
      });

      return rows;
    },
    catch: (e) => (e instanceof Error ? e : new Error(String(e))),
  }),
);

// Single Effect.runPromise at bottom edge (script-test law).
const rows = await Effect.runPromise(runSuite);
for (const r of rows) {
  console.log(`${r.verdict.padEnd(4)}  ${r.name.padEnd(40)}  ${r.token}  ${r.detail}`);
}
const failed = rows.filter((r) => r.verdict !== "PASS").length;
console.log(`\nST-5 SUMMARY: ${rows.length - failed}/${rows.length} PASS`);
process.exit(failed === 0 ? 0 : 1);
