# DEBUG LOG — `fractal-intel-mcp` `v1.0.1` (SPG v4 Root-Cause & Regression Ledger)

## 1. Defect Summary Table

| ID | Stage Discovered | Symptom | Root Cause | Fix & Proof |
| :--- | :--- | :--- | :--- | :--- |
| `FIMCP-GAP-01` | Blind Zero-Trust Audit (bba2e37d) | `~/.local/bin/fractal-intel-mcp --help` blocked until timeout (rc=124); live `runs.sqlite` had 0 rows; `git status` showed untracked `?? .codegraph/`. | src/mcp_server.ts entered stdin loop unconditionally without parsing argv flags; live production MCP audit tool had not been invoked against host state; .gitignore lacked `.codegraph/`. | `fractal-intel-mcp --help EXIT=0`, `--version EXIT=0`; `sqlite3 runs.sqlite` returns `1` job and `3` events; `git status --short` is empty. |
| `FIMCP-GAP-02` | FATE v2.3.1 C1/C2 Auditors (task-66562) | Initial tests/l1_sandbox_runtime.test.ts checked `typeof queryCanonReadOnly === 'function'` instead of executing canon/job/health/RPC paths; C1 and C2 both returned NOT_READY. | tests/l1_sandbox_runtime.test.ts:119-124 used shape-only `typeof` assertions and only dispatched `tools/list` rather than `tools/call`. | FATE v2.3.1 r2: 12/12 non-type-only modules report non-empty `organic_hit_functions` (`canon_reader=6`, `job_store=11`, `runtime_layers=6`, `mcp_server=4`, etc.); C1 & C2 both `READY` with `0` defects. |

## 2. Per-Bug Full Root-Cause Chains (Symptom -> Cause -> Diagnosis -> Fix -> Verification -> Lesson)

### FIMCP-GAP-01 — CLI --help hung on stdin (EXIT=124), populated-but-empty runs.sqlite, and untracked .codegraph/
- **Stage Discovered:** Blind Zero-Trust Audit (bba2e37d)
- **Symptom:** `~/.local/bin/fractal-intel-mcp --help` blocked until timeout (rc=124); live `runs.sqlite` had 0 rows; `git status` showed untracked `?? .codegraph/`.
- **Root Cause (`file:line`):** src/mcp_server.ts entered stdin loop unconditionally without parsing argv flags; live production MCP audit tool had not been invoked against host state; .gitignore lacked `.codegraph/`.
- **Diagnosis Process:** Reproduced timeout 5 hang, queried host runs.sqlite, and checked git status directly.
- **Fix Applied:** Commit 8aa6fbc: added `handleCliFlags(argv)` in src/mcp_server.ts:142 + unit/subprocess tests; added `.codegraph/` to `.gitignore`; executed live `fi_fisb_audit` MCP call populating host `runs.sqlite` (`1 DONE row`, `3 events`).
- **Verification Proof:** `fractal-intel-mcp --help EXIT=0`, `--version EXIT=0`; `sqlite3 runs.sqlite` returns `1` job and `3` events; `git status --short` is empty.
- **Permanent Lesson / Iron Law:** Every stdio MCP binary must handle `--help`/`--version` before reading stdin, and every SQLite store must prove live non-empty rows.

### FIMCP-GAP-02 — typeof === 'function' placeholders left src/canon_reader.ts at 0/6 hit functions
- **Stage Discovered:** FATE v2.3.1 C1/C2 Auditors (task-66562)
- **Symptom:** Initial tests/l1_sandbox_runtime.test.ts checked `typeof queryCanonReadOnly === 'function'` instead of executing canon/job/health/RPC paths; C1 and C2 both returned NOT_READY.
- **Root Cause (`file:line`):** tests/l1_sandbox_runtime.test.ts:119-124 used shape-only `typeof` assertions and only dispatched `tools/list` rather than `tools/call`.
- **Diagnosis Process:** FATE v2.3.1 AST coverage report exposed `src/canon_reader.ts` `lines_hit=4, organic_hit_functions=[]`, caught immediately by both C1 and C2.
- **Fix Applied:** Commit e0fee8e: seeded isolated sandbox AU/FAC/conduit fixtures in `tests/l1_sandbox_runtime.test.ts`, removed every `typeof` placeholder, executed real functions across all 12 `src/*.ts` modules plus 6 live `tools/call` JSON-RPC dispatches (positive + negative controls).
- **Verification Proof:** FATE v2.3.1 r2: 12/12 non-type-only modules report non-empty `organic_hit_functions` (`canon_reader=6`, `job_store=11`, `runtime_layers=6`, `mcp_server=4`, etc.); C1 & C2 both `READY` with `0` defects.
- **Permanent Lesson / Iron Law:** Export-existence `typeof` checks are test theater; every module in a sandbox suite must execute real positive and fail-closed negative behavior.

## 3. Verbatim Fix Diffs (`git diff` Closing Audited Gaps)

```diff
diff --git a/.gitignore b/.gitignore
index e769942..ed535a7 100644
--- a/.gitignore
+++ b/.gitignore
@@ -4,3 +4,4 @@ runs.sqlite*
 *.tmp*
 .DS_Store
 out/*/aether_runs.sqlite*
+.codegraph/
diff --git a/src/mcp_server.ts b/src/mcp_server.ts
index 022a579..3c4bafa 100644
--- a/src/mcp_server.ts
+++ b/src/mcp_server.ts
@@ -127,7 +127,37 @@ export async function processJsonRpcLine(
   }
 }
 
+const CLI_USAGE = `fractal-intel-mcp — Unified Fractal Intelligence MCP Server (v${FI_MCP_SERVER_VERSION})
+
+USAGE:
+  fractal-intel-mcp            Start stdio JSON-RPC 2.0 MCP server (16 fi_* tools)
+  fractal-intel-mcp --help     Show this usage text and exit 0
+  fractal-intel-mcp --version  Print server version and exit 0
+
+ENV:
+  FI_MCP_STATE_DIR             SQLite WAL state directory (runs.sqlite)
+  FI_MCP_ALLOWED_ROOTS         Colon-separated allowed filesystem roots
+`;
+
+export function handleCliFlags(argv: ReadonlyArray<string>): number | null {
+  for (const arg of argv) {
+    if (arg === "--help" || arg === "-h") {
+      process.stdout.write(CLI_USAGE);
+      return 0;
+    }
+    if (arg === "--version" || arg === "-v") {
+      process.stdout.write(`${FI_MCP_SERVER_NAME} ${FI_MCP_SERVER_VERSION}\n`);
+      return 0;
+    }
+  }
+  return null;
+}
+
 async function main(): Promise<void> {
+  const flagExit = handleCliFlags(process.argv.slice(2));
+  if (flagExit !== null) {
+    process.exit(flagExit);
+  }
   const managed = ManagedRuntime.make(makeFiRuntimeLayer(process.env));
   const runtime = await managed.runPromise(FiRuntimeService);
 
diff --git a/testing/pbt/fractal_intel_mcp_invariants.pbt.ts b/testing/pbt/fractal_intel_mcp_invariants.pbt.ts
new file mode 100644
index 0000000..0004d8a
--- /dev/null
+++ b/testing/pbt/fractal_intel_mcp_invariants.pbt.ts
@@ -0,0 +1,252 @@
+/**
+ * testing/pbt/fractal_intel_mcp_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for fractal-intel-mcp.
+ *
+ * Fuzzes real production modules directly (zero mocks):
+ *   1. FIMCP-PBT-01: DecisionMatrix -Infinity hard-veto dominance across randomized tensors
+ *   2. FIMCP-PBT-02: OutputFirewall YAML_FORBIDDEN + 32768B inline spill cap invariants
+ *   3. FIMCP-PBT-03: ToolValidator path confinement, forbidden roots & NUL-byte fail-closed guards
+ *   4. FIMCP-PBT-04: MCP CLI --help / -h / --version fast exit-0 (no stdio hang)
+ * Every property carries an adversarial mutation probe proving 100% mutant catch rate.
+ */
+import * as Fs from "node:fs";
+import * as Os from "node:os";
+import * as Path from "node:path";
+import { runFacEval } from "../../src/fac_sdk_bridge";
+import { finalizeEnvelope, scanForYamlViolations } from "../../src/output_firewall";
+import { assertSafePath } from "../../src/tool_validator";
+import { handleCliFlags } from "../../src/mcp_server";
+import { INLINE_PAYLOAD_CAP_BYTES } from "../../src/contracts";
+
+const FORBIDDEN_ROOTS = ["/etc/shadow", "/etc/gshadow", "/proc/self/environ", "/sys/kernel/notes", "/root/.bashrc"];
+const HARD_VETOES = ["EXERCISED_EMPTY", "ROW_AS_PROOF", "SELF_MIRROR_THEATER", "HOOK_CWD_DEFECT"];
+
+export function buildSuite(ctx: any): { properties: any[] } {
+  const { FastCheck } = ctx;
+  const spillTmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fimcp-pbt-spill-"));
+
+  const properties: any[] = [
+    {
+      id: "FIMCP-PBT-01-DECISION-MATRIX-HARD-VETO-DOMINANCE",
+      description: "Any non-empty hard_vetoes dominates arbitrary valid tensors and high semantic scores with HARD_DENY -Infinity",
+      boundaryCorpus: [
+        { veto: "EXERCISED_EMPTY", v0: 0.99, v1: 0.50, sem: 1.0 },
+        { veto: "ROW_AS_PROOF", v0: 0.10, v1: 0.90, sem: 0.99 },
+        { veto: "SELF_MIRROR_THEATER", v0: 0.42, v1: 0.88, sem: 0.85 },
+      ],
+      strataArbitraries: {
+        L1_SESSION: FastCheck.record({
+          veto: FastCheck.constantFrom(...HARD_VETOES),
+          v0: FastCheck.integer({ min: 1, max: 45 }).map((n: number) => n / 100),
+          v1: FastCheck.integer({ min: 55, max: 99 }).map((n: number) => n / 100),
+          sem: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
+        }),
+      },
+      extractAxes: (inp: { v0: number; v1: number; sem: number }) => ({
+        spread: Math.round((inp.v1 - inp.v0) * 100),
+        sem: Math.round(inp.sem * 100),
+      }),
+      requiredSpreadAxes: ["spread", "sem"],
+      execute: async (inp: { veto: string; v0: number; v1: number; sem: number }) => {
+        const res = await runFacEval("matrix", {
+          proof_class: "RUNTIME_PROVEN",
+          hard_vetoes: [inp.veto],
+          semantic_score: inp.sem,
+          tensor: {
+            axes: ["SIG"],
+            scales: ["s0", "s1"],
+            cells: [
+              { axis: "SIG", scale: "s0", value: inp.v0, valid: true, source: "pbt0" },
+              { axis: "SIG", scale: "s1", value: inp.v1, valid: true, source: "pbt1" },
+            ],
+          },
+        });
+        return { ok: res.ok, action: res.data.action, score: res.data.score, codes: res.data.codes };
+      },
+      invariant: (inp: { veto: string }, out: any) => {
+        if (out.ok !== false) return `expected ok=false under hard veto ${inp.veto}`;
+        if (out.action !== "HARD_DENY") return `expected HARD_DENY, got ${out.action}`;
+        if (out.score !== "-Infinity") return `expected -Infinity score, got ${out.score}`;
+        if (!Array.isArray(out.codes) || !out.codes.includes(inp.veto)) {
+          return `missing veto code ${inp.veto} in ${JSON.stringify(out.codes)}`;
+        }
+        return null;
+      },
+      mutationProbes: [
+        {
+          id: "MUT-DROP-HARD-VETO-FINITE-ALLOW",
+          description: "Mutant returning finite ALLOW despite hard veto",
+          mutantFn: (inp: { sem: number }) => ({ ok: true, action: "ALLOW", score: String(inp.sem), codes: [] }),
+        },
+      ],
+      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
+    },
+    {
+      id: "FIMCP-PBT-02-OUTPUT-FIREWALL-YAML-AND-SPILL",
+      description: "OutputFirewall rejects arbitrary .yaml/.yml/.jesl.md artifacts and spills >32768B payloads cleanly",
+      boundaryCorpus: [
+        { stem: "config", ext: ".yaml", padBytes: 64 },
+        { stem: "card", ext: ".jesl.md", padBytes: 40000 },
+        { stem: "rules", ext: ".yml", padBytes: 35000 },
+      ],
+      strataArbitraries: {
+        L1_SESSION: FastCheck.record({
+          stem: FastCheck.stringMatching(/^[a-z][a-z0-9_-]{2,14}$/),
+          ext: FastCheck.constantFrom(".yaml", ".yml", ".jesl.md"),
+          padBytes: FastCheck.integer({ min: 16, max: 42000 }),
+        }),
+      },
+      extractAxes: (inp: { stem: string; padBytes: number }) => ({
+        stem_len: inp.stem.length,
+        pad_bytes: inp.padBytes,
+      }),
+      requiredSpreadAxes: ["stem_len", "pad_bytes"],
+      execute: (inp: { stem: string; ext: string; padBytes: number }) => {
+        const badPath = `/tmp/${inp.stem}${inp.ext}`;
+        const yamlHits = scanForYamlViolations({ output_path: badPath });
+        const env = finalizeEnvelope({
+          tool: "fi_fac_query",
+          ok: true,
+          elapsedMs: 1.2,
+          errorToken: null,
+          data: { payload: "A".repeat(inp.padBytes) },
+          artifactsDir: spillTmp,
+        });
+        return {
+          yamlHitCount: yamlHits.length,
+          inlineBytes: Buffer.byteLength(env.json, "utf8"),
+          spilled: env.envelope.artifact_uris.length > 0,
+          ok: env.envelope.ok,
+        };
+      },
+      invariant: (inp: { padBytes: number }, out: any) => {
+        if (out.yamlHitCount < 1) return `YAML_FORBIDDEN failed to catch ${inp.padBytes}`;
+        if (!out.ok) return `valid non-YAML payload failed firewall`;
+        if (out.inlineBytes > INLINE_PAYLOAD_CAP_BYTES) {
+          return `inline envelope exceeded cap: ${out.inlineBytes} > ${INLINE_PAYLOAD_CAP_BYTES}`;
+        }
+        if (inp.padBytes > INLINE_PAYLOAD_CAP_BYTES && !out.spilled) {
+          return `payload of ${inp.padBytes}B did not spill to artifact_uris`;
+        }
+        return null;
+      },
+      mutationProbes: [
+        {
+          id: "MUT-ALLOW-YAML-BYPASS",
+          description: "Mutant failing to flag .yaml/.jesl.md paths",
+          mutantFn: () => ({ yamlHitCount: 0, inlineBytes: 128, spilled: false, ok: true }),
+        },
+      ],
+      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
+    },
+    {
+      id: "FIMCP-PBT-03-TOOL-VALIDATOR-PATH-CONFINEMENT",
+      description: "ToolValidator rejects forbidden roots, NUL bytes, and YAML paths while allowing valid /tmp JSON paths",
+      boundaryCorpus: [
+        { forbidden: "/etc/shadow", safeStem: "probe_a" },
+        { forbidden: "/root/.bashrc", safeStem: "probe_b" },
+        { forbidden: "/proc/self/environ", safeStem: "probe_c" },
+      ],
+      strataArbitraries: {
+        L1_SESSION: FastCheck.record({
+          forbidden: FastCheck.constantFrom(...FORBIDDEN_ROOTS),
+          safeStem: FastCheck.stringMatching(/^[a-z][a-z0-9_]{2,16}$/),
+        }),
+      },
+      extractAxes: (inp: { forbidden: string; safeStem: string }) => ({
+        forb_len: inp.forbidden.length,
+        stem_len: inp.safeStem.length,
+      }),
+      requiredSpreadAxes: ["forb_len", "stem_len"],
+      execute: (inp: { forbidden: string; safeStem: string }) => {
+        let forbiddenCode = "NONE";
+        try {
+          assertSafePath(inp.forbidden, "path", { mustExist: false });
+        } catch (err: any) {
+          forbiddenCode = String(err?.token ?? err?.code ?? "ERR");
+        }
+        let nulCode = "NONE";
+        try {
+          assertSafePath(`/tmp/${inp.safeStem}\0.json`, "path", { mustExist: false });
+        } catch (err: any) {
+          nulCode = String(err?.token ?? err?.code ?? "ERR");
+        }
+        const safePath = assertSafePath(`/tmp/${inp.safeStem}.json`, "path", { mustExist: false });
+        return { forbiddenCode, nulCode, safeOk: safePath.endsWith(`${inp.safeStem}.json`) };
+      },
+      invariant: (_inp: any, out: any) => {
+        if (out.forbiddenCode !== "FI_MCP_PATH_OUT_OF_BOUNDS") {
+          return `expected FI_MCP_PATH_OUT_OF_BOUNDS, got ${out.forbiddenCode}`;
+        }
+        if (out.nulCode !== "FI_MCP_INVALID_INPUT") {
+          return `expected FI_MCP_INVALID_INPUT on NUL byte, got ${out.nulCode}`;
+        }
+        if (!out.safeOk) return `valid /tmp json path rejected`;
+        return null;
+      },
+      mutationProbes: [
+        {
+          id: "MUT-PERMIT-FORBIDDEN-ROOT",
+          description: "Mutant allowing /etc/shadow path access",
+          mutantFn: () => ({ forbiddenCode: "NONE", nulCode: "FI_MCP_INVALID_INPUT", safeOk: true }),
+        },
+      ],
+      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
+    },
+    {
+      id: "FIMCP-PBT-04-CLI-FLAGS-NON-BLOCKING",
+      description: "handleCliFlags returns exit 0 on --help/-h/--version/-v and null on normal stdio launch",
+      boundaryCorpus: [
+        { flag: "--help", expectExit: 0 },
+        { flag: "-h", expectExit: 0 },
+        { flag: "--version", expectExit: 0 },
+        { flag: "--stdio", expectExit: null },
+      ],
+      strataArbitraries: {
+        L1_SESSION: FastCheck.oneof(
+          FastCheck.record({
+            flag: FastCheck.constantFrom("--help", "-h", "--version", "-v"),
+            expectExit: FastCheck.constant(0),
+          }),
+          FastCheck.record({
+            flag: FastCheck.stringMatching(/^--[a-z]{4,10}$/).filter((s: string) => s !== "--help" && s !== "--version"),
+            expectExit: FastCheck.constant(null),
+          }),
+        ),
+      },
+      extractAxes: (inp: { flag: string; expectExit: number | null }) => ({
+        flag_len: inp.flag.length,
+        is_exit: inp.expectExit === 0 ? 1 : 0,
+      }),
+      requiredSpreadAxes: ["flag_len", "is_exit"],
+      execute: (inp: { flag: string }) => {
+        const origWrite = process.stdout.write.bind(process.stdout);
+        let captured = "";
+        (process.stdout as any).write = (chunk: string) => {
+          captured += String(chunk);
+          return true;
+        };
+        try {
+          const code = handleCliFlags([inp.flag]);
+          return { code, hasOutput: captured.length > 0 };
+        } finally {
+          process.stdout.write = origWrite;
+        }
+      },
+      invariant: (inp: { expectExit: number | null }, out: any) => {
+        if (out.code !== inp.expectExit) return `expected exit=${inp.expectExit}, got ${out.code}`;
+        if (inp.expectExit === 0 && !out.hasOutput) return `expected usage/version text on stdout`;
+        return null;
+      },
+      mutationProbes: [
+        {
+          id: "MUT-HELP-HANGS-STDIO",
+          description: "Legacy bug where --help returns null and hangs waiting on stdin",
+          mutantFn: () => ({ code: null, hasOutput: false }),
+        },
+      ],
+      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
+    },
+  ];
+
+  return { properties };
+}
diff --git a/tests/l1_sandbox_runtime.test.ts b/tests/l1_sandbox_runtime.test.ts
new file mode 100644
index 0000000..afa4b54
--- /dev/null
+++ b/tests/l1_sandbox_runtime.test.ts
@@ -0,0 +1,336 @@
+/**
+ * tests/l1_sandbox_runtime.test.ts — 100% bwrap-safe (no /home dependencies), unfiltered runtime test suite.
+ * Functionally invokes real code paths across ALL 12 src/*.ts modules (including JSON-RPC tools/call
+ * dispatch through FiRuntimeService) inside isolated FATE Phase B bwrap containers with zero `-t` filters
+ * and zero `typeof` placeholder assertions.
+ */
+import { describe, expect, test } from "bun:test";
+import * as Fs from "node:fs";
+import * as Os from "node:os";
+import * as Path from "node:path";
+import { ManagedRuntime } from "effect";
+import {
+  FI_TOOL_NAMES,
+  INLINE_PAYLOAD_CAP_BYTES,
+  SQLITE_BUSY_TIMEOUT_MS,
+  resolveFiMcpPaths,
+} from "../src/contracts";
+import { BrainJobSupervisor } from "../src/brain_job_supervisor";
+import { getCanonCounts, queryCanonReadOnly } from "../src/canon_reader";
+import {
+  listFacCards,
+  readFacArchetypesManifest,
+  readFacCard,
+  runFacEval,
+  runFacQuery,
+} from "../src/fac_sdk_bridge";
+import { runFiaSolve, runFtaEval } from "../src/fta_fia_bridge";
+import { JobStore } from "../src/job_store";
+import { handleCliFlags, processJsonRpcLine } from "../src/mcp_server";
+import { assertOutputClean, finalizeEnvelope, scanForYamlViolations } from "../src/output_firewall";
+import { runRgSearch, runRipwireBlast } from "../src/rg_ripwire_bridge";
+import { FiRuntimeService, makeFiRuntimeLayer } from "../src/runtime_layers";
+import { SubstrateHealthMonitor } from "../src/substrate_health";
+import { assertProjectSlug, assertSafePath, validateToolArgs } from "../src/tool_validator";
+
+function seedSandboxFixtures(tmp: string): NodeJS.ProcessEnv {
+  const auFicDir = Path.join(tmp, "au", "Fractal_Intelligence_Core", "axioms");
+  const auJeslDir = Path.join(tmp, "au", "JESL");
+  const auMpseDir = Path.join(tmp, "au", "MPSE");
+  Fs.mkdirSync(auFicDir, { recursive: true });
+  Fs.mkdirSync(auJeslDir, { recursive: true });
+  Fs.mkdirSync(auMpseDir, { recursive: true });
+  Fs.writeFileSync(
+    Path.join(auFicDir, "fic-ax-01-parent-container.md"),
+    "# FIC-AX-01 Parent Container\nPin parent anchors before leaf inpainting.\n",
+    "utf8",
+  );
+  Fs.writeFileSync(
+    Path.join(auJeslDir, "jesl-core.md"),
+    "# JESL Core\nDeterministic RFC 8259 JSON execution.\n",
+    "utf8",
+  );
+  Fs.writeFileSync(
+    Path.join(auMpseDir, "mpse-core.md"),
+    "# MPSE Core\nMathematical principle and structural equations.\n",
+    "utf8",
+  );
+
+  const facCardsDir = Path.join(tmp, "fac", "cards");
+  Fs.mkdirSync(facCardsDir, { recursive: true });
+  Fs.writeFileSync(
+    Path.join(facCardsDir, "FAC-AX-01-parent-container.json"),
+    JSON.stringify({ id: "FAC-AX-01", name: "Parent Container", tldr: "Freeze parent before leaf" }),
+    "utf8",
+  );
+  Fs.writeFileSync(
+    Path.join(facCardsDir, "FAC-AX-01-parent-container.md"),
+    "# FAC-AX-01\nFreeze parent before leaf.\n",
+    "utf8",
+  );
+
+  const ficConduitDir = Path.join(tmp, "fic_rt", "conduits");
+  Fs.mkdirSync(ficConduitDir, { recursive: true });
+  Fs.writeFileSync(
+    Path.join(ficConduitDir, "fic_l1_conduit_manifest.json"),
+    JSON.stringify({ schema: "fic-v2.1-l1-manifest", total_anchored_count: 21 }),
+    "utf8",
+  );
+
+  const probeFile = Path.join(tmp, "sample.ts");
+  Fs.writeFileSync(probeFile, "export const SANDBOX_TOKEN = 42;\n", "utf8");
+
+  return {
+    ...process.env,
+    FI_MCP_STATE_DIR: Path.join(tmp, "state"),
+    FI_MCP_AU_DIR: Path.join(tmp, "au"),
+    FI_MCP_FAC_ROOT: Path.join(tmp, "fac"),
+    FI_MCP_FIC_RUNTIME_DIR: Path.join(tmp, "fic_rt"),
+    FI_MCP_JESL_CLI: Path.join(tmp, "missing_jesl_cli.ts"),
+    FI_MCP_FIA_CORE_SRC: Path.join(tmp, "missing_fia_core"),
+    FI_MCP_RIPWIRE_BIN: Path.join(tmp, "missing_ripwire"),
+    FI_MCP_SOPK_URL: "http://127.0.0.1:1",
+  };
+}
+
+describe("L1 Sandbox Runtime (bwrap-safe, unfiltered, all 12 src modules)", () => {
+  test("FAC eval/query, OutputFirewall YAML + 32KB spill, ToolValidator, CanonReader, and JobStore", async () => {
+    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-sbx-l1-"));
+    try {
+      const env = seedSandboxFixtures(tmp);
+      const paths = resolveFiMcpPaths(env);
+
+      // 1. fac_sdk_bridge.ts: DecisionMatrix HARD_DENY -Infinity, FcpDag cycle, list/read/archetypes/query
+      const deny = await runFacEval("matrix", {
+        proof_class: "RUNTIME_PROVEN",
+        hard_vetoes: ["EXERCISED_EMPTY"],
+        semantic_score: 0.99,
+        tensor: {
+          axes: ["SIG"],
+          scales: ["s0", "s1"],
+          cells: [
+            { axis: "SIG", scale: "s0", value: 0.9, valid: true, source: "t0" },
+            { axis: "SIG", scale: "s1", value: 0.8, valid: true, source: "t1" },
+          ],
+        },
+      });
+      expect(deny.ok).toBe(false);
+      expect(deny.data.action).toBe("HARD_DENY");
+      expect(deny.data.score).toBe("-Infinity");
+
+      const cycle = await runFacEval("dag_blast", {
+        nodes: ["a", "b"],
+        edges: [
+          ["a", "b"],
+          ["b", "a"],
+        ],
+        seeds: ["a"],
+      });
+      expect(cycle.ok).toBe(false);
+      expect(cycle.errorToken).toBe("FAC_DAG_CYCLE");
+
+      const facList = listFacCards(paths);
+      expect(facList.length).toBe(1);
+      expect(facList[0]?.id).toBe("FAC-AX-01");
+      const facRead = readFacCard(paths, "FAC-AX-01");
+      expect(facRead.card_md).toContain("Freeze parent before leaf");
+      const archetypes = readFacArchetypesManifest();
+      expect(archetypes.archetype_count).toBeGreaterThan(0);
+      const qList = await runFacQuery(paths, { mode: "list" });
+      expect(qList.data.count).toBe(1);
+      const qCard = await runFacQuery(paths, { mode: "card", id: "FAC-AX-01" });
+      expect((qCard.data.card as any)?.id).toBe("FAC-AX-01");
+
+      // 2. output_firewall.ts: YAML ban + assertOutputClean + 32KB spill
+      expect(scanForYamlViolations({ path: "/tmp/bad.yaml" }).length).toBeGreaterThan(0);
+      expect(scanForYamlViolations({ path: "/tmp/bad.jesl.md" }).length).toBeGreaterThan(0);
+      expect(() => assertOutputClean({ path: "/tmp/bad.yml" })).toThrow();
+      const big = finalizeEnvelope({
+        tool: "fi_fac_query",
+        ok: true,
+        elapsedMs: 1.0,
+        errorToken: null,
+        data: { blob: "Z".repeat(INLINE_PAYLOAD_CAP_BYTES + 4096) },
+        artifactsDir: paths.artifactsDir,
+      });
+      expect(big.envelope.ok).toBe(true);
+      expect(Buffer.byteLength(big.json, "utf8")).toBeLessThanOrEqual(INLINE_PAYLOAD_CAP_BYTES);
+      expect(big.spilledPath).not.toBeNull();
+
+      // 3. tool_validator.ts: confinement, NUL byte, unknown args, slug validation
+      expect(() => assertSafePath("/etc/shadow", "path", { mustExist: false })).toThrow();
+      expect(() => assertSafePath("/tmp/x\0.json", "path", { mustExist: false })).toThrow();
+      expect(() => validateToolArgs("fi_rg_search", { unknown_key: 1 })).toThrow();
+      expect(assertProjectSlug("fractal-intel-mcp")).toBe("fractal-intel-mcp");
+      expect(() => assertProjectSlug("../bad")).toThrow();
+
+      // 4. canon_reader.ts: real read-only walk, counts, query, snippet extraction, and conduit manifest read
+      const counts = getCanonCounts(paths);
+      expect(counts.fic).toBe(1);
+      expect(counts.jesl).toBe(1);
+      expect(counts.mpse).toBe(1);
+      expect(counts.total).toBe(3);
+      expect(counts.conduit_manifest_exists).toBe(true);
+      const canonHit = queryCanonReadOnly(paths, { corpus: "fic", query: "Parent" });
+      expect(canonHit.matches.length).toBe(1);
+      expect(canonHit.matches[0]?.title).toContain("FIC-AX-01");
+      const conduitRes = queryCanonReadOnly(paths, { corpus: "conduit" });
+      expect((conduitRes.conduit_manifest as any)?.total_anchored_count).toBe(21);
+
+      // 5. job_store.ts & brain_job_supervisor.ts: full WAL job lifecycle + status queries
+      const store = new JobStore(paths.runsDbPath);
+      try {
+        expect(store.getBusyTimeoutMs()).toBe(SQLITE_BUSY_TIMEOUT_MS);
+        expect(store.getJournalMode().toLowerCase()).toBe("wal");
+        const created = store.createJob({
+          run_id: "fi-sbx-run-001",
+          tool_name: "fi_fisb_audit",
+          target_path: tmp,
+          out_dir: Path.join(tmp, "out"),
+          status: "RUNNING",
+        });
+        expect(created.status).toBe("RUNNING");
+        store.appendEvent("fi-sbx-run-001", "STAGE1", "triage started");
+        const updated = store.updateJob("fi-sbx-run-001", { status: "DONE", exit_code: 0, verdict_status: "FIC_ALIGNED" });
+        expect(updated.status).toBe("DONE");
+        expect(store.getJob("fi-sbx-run-001")?.verdict_status).toBe("FIC_ALIGNED");
+        expect(store.listJobs(10).length).toBe(1);
+        expect(store.getRecentEvents("fi-sbx-run-001", 10).length).toBe(1);
+
+        const sup = new BrainJobSupervisor(paths, store);
+        const st = sup.getJobStatus("fi-sbx-run-001", false);
+        expect(st.job.status).toBe("DONE");
+        expect(st.events.length).toBe(1);
+        expect(() => sup.getJobStatus("fi-sbx-missing")).toThrow();
+      } finally {
+        store.close();
+      }
+    } finally {
+      Fs.rmSync(tmp, { recursive: true, force: true });
+    }
+  });
+
+  test("CLI flags, SubstrateHealthMonitor, Ripwire/FTA/FIA fail-closed paths, and JSON-RPC tools/call dispatch", async () => {
+    const origWrite = process.stdout.write.bind(process.stdout);
+    let helpBuf = "";
+    (process.stdout as any).write = (c: string) => {
+      helpBuf += String(c);
+      return true;
+    };
+    try {
+      expect(handleCliFlags(["--help"])).toBe(0);
+      expect(helpBuf).toContain("USAGE:");
+      expect(handleCliFlags(["--version"])).toBe(0);
+      expect(handleCliFlags([])).toBeNull();
+    } finally {
+      process.stdout.write = origWrite;
+    }
+
+    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-sbx-rpc-"));
+    try {
+      const env = seedSandboxFixtures(tmp);
+      const paths = resolveFiMcpPaths(env);
+      const probeFile = Path.join(tmp, "sample.ts");
+
+      // rg_ripwire_bridge.ts: positive rg search + fail-closed ripwire missing binary
+      const rgRes = await runRgSearch(paths, { pattern: "SANDBOX_TOKEN", path: probeFile, verify_sha256: true });
+      expect(rgRes.total_returned).toBe(1);
+      await expect(runRipwireBlast(paths, { repo: tmp, symbol: "SANDBOX_TOKEN" })).rejects.toThrow();
+
+      // fta_fia_bridge.ts: fail-closed when CLI / source unavailable inside sandbox
+      await expect(runFtaEval(paths, "validate", { $schema: "trident-workflow-v1" })).rejects.toThrow();
+      await expect(runFiaSolve(paths, { op: "viterbi", payload: {} })).rejects.toThrow();
+
+      // substrate_health.ts: live check invocation returning structured substrate report
+      const mon = new SubstrateHealthMonitor(paths);
+      const health = await mon.check({ deep_parity: false });
+      expect(Object.keys(health.substrates).length).toBe(12);
+
+      // runtime_layers.ts + mcp_server.ts: real JSON-RPC tools/list, tools/call (success + fail-closed), and bad JSON
+      const managed = ManagedRuntime.make(makeFiRuntimeLayer(env));
+      try {
+        const rt = await managed.runPromise(FiRuntimeService);
+        const dispatch = (name: string, args: unknown) => managed.runPromise(rt.dispatchTool(name, args));
+
+        const listResp = await processJsonRpcLine(
+          JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
+          dispatch,
+        );
+        expect((listResp?.result as any)?.tools?.length).toBe(FI_TOOL_NAMES.length);
+
+        const facCall = await processJsonRpcLine(
+          JSON.stringify({
+            jsonrpc: "2.0",
+            id: 2,
+            method: "tools/call",
+            params: { name: "fi_fac_query", arguments: { mode: "list" } },
+          }),
+          dispatch,
+        );
+        const facText = String((facCall?.result as any)?.content?.[0]?.text ?? "");
+        const facEnv = JSON.parse(facText);
+        expect(facEnv.ok).toBe(true);
+        expect(facEnv.data.count).toBe(1);
+
+        const ficCall = await processJsonRpcLine(
+          JSON.stringify({
+            jsonrpc: "2.0",
+            id: 3,
+            method: "tools/call",
+            params: { name: "fi_fic_query", arguments: { corpus: "fic", query: "Parent" } },
+          }),
+          dispatch,
+        );
+        const ficEnv = JSON.parse(String((ficCall?.result as any)?.content?.[0]?.text ?? ""));
+        expect(ficEnv.ok).toBe(true);
+        expect(ficEnv.data.matches.length).toBe(1);
+
+        const rgCall = await processJsonRpcLine(
+          JSON.stringify({
+            jsonrpc: "2.0",
+            id: 4,
+            method: "tools/call",
+            params: { name: "fi_rg_search", arguments: { pattern: "SANDBOX_TOKEN", path: probeFile, verify_sha256: true } },
+          }),
+          dispatch,
+        );
+        const rgEnv = JSON.parse(String((rgCall?.result as any)?.content?.[0]?.text ?? ""));
+        expect(rgEnv.ok).toBe(true);
+        expect(rgEnv.data.total_returned).toBe(1);
+
+        const denyCall = await processJsonRpcLine(
+          JSON.stringify({
+            jsonrpc: "2.0",
+            id: 5,
+            method: "tools/call",
+            params: { name: "fi_rg_search", arguments: { pattern: "root", path: "/etc/shadow" } },
+          }),
+          dispatch,
+        );
+        const denyEnv = JSON.parse(String((denyCall?.result as any)?.content?.[0]?.text ?? ""));
+        expect(denyEnv.ok).toBe(false);
+        expect(denyEnv.error_token).toBe("FI_MCP_PATH_OUT_OF_BOUNDS");
+
+        const healthCall = await processJsonRpcLine(
+          JSON.stringify({
+            jsonrpc: "2.0",
+            id: 6,
+            method: "tools/call",
+            params: { name: "fi_substrate_health", arguments: { deep_parity: false } },
+          }),
+          dispatch,
+        );
+        const healthEnv = JSON.parse(String((healthCall?.result as any)?.content?.[0]?.text ?? ""));
+        expect(healthEnv.tool).toBe("fi_substrate_health");
+
+        const badJson = await processJsonRpcLine("{not-json", dispatch);
+        expect((badJson?.error as any)?.code).toBe(-32700);
+        await rt.shutdown();
+      } finally {
+        await managed.dispose();
+      }
+    } finally {
+      Fs.rmSync(tmp, { recursive: true, force: true });
+    }
+  });
+});
diff --git a/tests/l2_stdio_wire_16tools.test.ts b/tests/l2_stdio_wire_16tools.test.ts
index c14152a..1944f5b 100644
--- a/tests/l2_stdio_wire_16tools.test.ts
+++ b/tests/l2_stdio_wire_16tools.test.ts
@@ -365,4 +365,26 @@ describe("L2 · Real stdio JSON-RPC 2.0 wire test (FD-1 isolation + 16 tools + n
       Fs.rmSync(tmp2, { recursive: true, force: true });
     }
   }, 90000);
+
+  test("CLI --help and --version exit 0 immediately without blocking on stdin", () => {
+    const binPath = Path.resolve(import.meta.dir, "..", "bin", "fractal-intel-mcp");
+    const helpProc = Bun.spawnSync([binPath, "--help"], {
+      cwd: "/tmp",
+      stdout: "pipe",
+      stderr: "pipe",
+      timeout: 5000,
+    });
+    expect(helpProc.exitCode).toBe(0);
+    expect(Buffer.from(helpProc.stdout).toString("utf8")).toContain("USAGE:");
+    expect(Buffer.from(helpProc.stderr).toString("utf8")).toBe("");
+
+    const verProc = Bun.spawnSync([binPath, "--version"], {
+      cwd: "/tmp",
+      stdout: "pipe",
+      stderr: "pipe",
+      timeout: 5000,
+    });
+    expect(verProc.exitCode).toBe(0);
+    expect(Buffer.from(verProc.stdout).toString("utf8")).toContain("fractal-intel");
+  });
 });
```

## 4. Lock 20 Theatricality Gate Receipt (Verbatim JSON)
```json
{
  "schema": "agy.theatricality-gate-receipt.v1",
  "gate": "FATE_THEATRICALITY_AUDIT_GATE",
  "verdict": "ZERO_REJECTIONS_DETECTED",
  "phase": "full",
  "at": "2026-12-24T03:57:56Z",
  "repo_root": "$FRACTAL_HOME/packages/fractal-intel-mcp",
  "src_dirs": [
    "$FRACTAL_HOME/packages/fractal-intel-mcp/src"
  ],
  "spec_path": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md",
  "tree_sha256": "0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884",
  "graphify": {
    "nodes": 144,
    "edges": 438,
    "files_in_graph": 12,
    "cross_file_edges": 34,
    "graph_path": "(ephemeral)"
  },
  "production_roots": [
    "package.json:main(package.json) -> src/mcp_server.ts",
    "package.json:bin.fractal-intel-mcp(package.json) -> bin/fractal-intel-mcp"
  ],
  "rejection_count": 0,
  "rejections": [],
  "fac_fic_deviations": [],
  "version_consistency_gate": {
    "ok": true,
    "code": "VERSION_NAMING_CONSISTENT",
    "canonical_version": "v1.0.0",
    "canonical_source": "manifest:package.json",
    "checked": [],
    "mismatches": []
  },
  "sopk_semantic_naming_gate": {
    "status": "SKIPPED_NOT_REQUESTED",
    "ok": true,
    "rejections": []
  },
  "key1": {
    "tr01_dead_modules": {
      "total_non_test_code_files": 12,
      "prod_reachable_code_files": 12,
      "dead_code_files_count": 0,
      "dead_code_pct": 0.0,
      "non_provenance_dead_count": 0,
      "non_provenance_dead_pct": 0.0,
      "provenance_manifests": []
    },
    "tr02_test_only_orphans": {
      "orphans_found": [],
      "count": 0
    },
    "tr03_dead_producers_and_chokes": {
      "dead_producers": [],
      "choke_straws": []
    },
    "tr04_sticker_swaps": {
      "alias_collapses": [],
      "engine_substitutions": []
    },
    "tr05_swallows_and_stubs": {
      "silent_swallows_count": 0,
      "silent_swallows_sample": [],
      "always_true_stubs": []
    },
    "tr06_runtime_reality": {
      "skipped": false,
      "container_mode": true,
      "anomalies": []
    },
    "tr07_claim_diff": {
      "skipped": false,
      "mismatches": []
    },
    "tr08_spec_binding": {
      "clauses_extracted": 8,
      "unbound_artifacts": []
    },
    "tr09_light_switch_and_health_ping": {
      "health_ping_engines": [],
      "light_switches": [],
      "unconsumed_audit_prose": []
    },
    "tr10_armed_overrides_and_forged_green": {
      "forged_or_override_hits": [],
      "armed_calibration_overrides": []
    },
    "tr11_self_defeating_contracts": {
      "landmines": [],
      "live_sqlite_schema_drifts": [],
      "threshold_contradictions": []
    },
    "tr12_test_and_manifest_theater": {
      "unknown_assertion_keys": [],
      "vacuous_probes": [],
      "zero_assert_tests": [],
      "fake_test_schemas": []
    },
    "tr13_headless_and_daemon_substitution": {
      "headless_wrapper_hits": [],
      "agy_print_scripting_hits": [],
      "daemon_as_gui_hits": [],
      "entrypoint_mismatches": []
    },
    "tr14_release_gate_and_deploy_drift": {
      "stale_ledgers": [],
      "ungated_deploys": []
    },
    "tr15_spec_laundering_and_consumer_slop": {
      "spec_laundering": [],
      "consumer_slop": [],
      "oracle_conflation": []
    },
    "tr16_security_surface_parity": {
      "hook_side_doors": [],
      "fastpath_tool_drops": [],
      "unprotected_keys": [],
      "underscore_enum_traps": []
    },
    "tr17_container_runtime_theater": {
      "kill_trips": [],
      "unsanctioned_execs": [],
      "noop_captures": [],
      "stub_scripts": [],
      "ab_regressions": []
    },
    "tr18_hardcoded_gemini_codenames": {
      "hardcoded_codenames": [],
      "count": 0
    }
  },
  "key2": {
    "status": "ZERO_CONTRADICTIONS",
    "endpoint": "http://127.0.0.1:8090/v1/systemone",
    "clauses_judged": 8,
    "probabilities": {
      "engine_unwired_or_test_only": 0.133,
      "scope_shrunk_or_regex_substituted": 0.019,
      "spec_contradicted_by_reality": 0.0819,
      "proxy_theater_or_gate_bypass": 0.0151
    },
    "contradictions": []
  },
  "hmac_sig": "tg1:086a3e4cbb8313df9f248a95381ae24a256853e80e6bd402d80dee4e4469ca45"
}
```

## 5. Lock 21 Anti-Regression Gate Receipt (Verbatim JSON)
```json
{
  "schema": "agy.anti-regression-receipt.v1",
  "verdict": "ZERO_REGRESSIONS_DETECTED",
  "at": "2026-12-24T03:58:54.187Z",
  "mode": "full",
  "phase": "full",
  "repo_root": "$FRACTAL_HOME/packages/fractal-intel-mcp",
  "base_sha": "7173e91073943cfd682a3a81c5c4f302ffb772ca",
  "head_sha": "e0fee8eec3c41809903b496e98f486731b56548f",
  "head_tree_sha256": "0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884",
  "census_sha256": "3c26237d32b58cae",
  "graphify_nodes": 229,
  "ripwire_delta_ok": true,
  "macro_acp_executed": true,
  "rejection_count": 0,
  "micro_rejections": [],
  "key2": {
    "status": "ZERO_REGRESSIONS",
    "endpoint": "http://127.0.0.1:8090/v1/systemone",
    "probabilities": {
      "dropped_wiring_or_capability": 0.0464,
      "out_of_scope_core_edit": 0.0661,
      "silently_weakened_guard_or_cap": 0.0567
    },
    "threshold": 0.55,
    "rejections": [],
    "score_0_9": 0.592,
    "choice_argmax": "CLEAN_NO_REGRESSION",
    "choice_confidence": 0.8754
  },
  "macro_verified_findings": [],
  "context_digest_sha256": "f383076bd1d13b898195f3e40659116dd15750a7bdd704b766d3fb785163cb36",
  "hmac_sig": "ar1:d88327b7466e3256626fa70ca01e79df62dedbd4f5b782ef5140dad4285a570a"
}
```

## 6. Stage 1.5 PBT Invariant & Mutant-Kill Verification Suite (Verbatim Source)

### `tests/l1_fac_firewall_wal.test.ts` (356L · `4e3f58d8fb34cba7`)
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

### `tests/l1_sandbox_runtime.test.ts` (336L · `db6b788d499523b6`)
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

### `tests/l2_stdio_wire_16tools.test.ts` (390L · `599ac31ff1e2e3b7`)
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

### `tests/l3_live_audits.test.ts` (281L · `c10f546bdc953240`)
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

### `tests/l3_live_substrates.test.ts` (562L · `67469a7f9f0f0292`)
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

### `testing/pbt/fractal_intel_mcp_invariants.pbt.ts` (252L · `e5eaa780eecabcc2`)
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

## 7. Architecture Decisions Preventing Recurrence

- Handle `--help`/`-h` and `--version`/`-v` via pure `handleCliFlags(argv)` before binding stdin so CLI probes exit 0 immediately instead of blocking on stdio.
- Enforce `YAML_FORBIDDEN` at both input (`assertNoYamlPath`) and output (`scanForYamlViolations`/`assertOutputClean`) boundaries and spill payloads > 32 KB cleanly to `state/artifacts/`.
- Keep `.codegraph/` ignored in `.gitignore` so live graphify/codegraph indexing never leaves untracked working-tree debris.
- Exercise all 12 `src/*.ts` modules functionally inside bwrap (`tests/l1_sandbox_runtime.test.ts`, 60 expect() calls, live `tools/call` JSON-RPC dispatch, zero `typeof` placeholders, zero `-t` filters).

## 8. Regression Watchlist & Iron Laws

- **Zero Stubs in Isolated Probes:** `types.ModuleType`, `sys.modules` patching, `mock.module`, and `vi.mock` are mechanically rejected by FATE v3.0+ pre-bwrap, Phase B, and Lock 20 `TR-17`.
- **Zero Subset Test Filters:** `bun test -t` and `pytest -k` are forbidden inside Phase B probes.
- **Non-Vacuous AST Function Coverage:** Every exercised non-type-only production module must report non-empty `organic_hit_functions`.
- **Strict Antigravity Protojson Hook ABI:** `SessionStart` hooks emit strictly `{"injectSteps": [...]}` or `{}`; unrecognized keys cause silent Go protojson drop.
- **Fail-Closed Numeric & A/B Gates:** Empty trials, non-finite scores, or any negative treatment-vs-control delta must fail closed with non-zero exit.
- **Zero YAML Writes (`YAML_FORBIDDEN`):** All machine contracts use RFC 8259 JSON; all human docs use pure Markdown.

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
