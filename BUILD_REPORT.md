# BUILD REPORT — `fractal-intel-mcp` `v1.0.1` (SPG v4 Grounded Release Record)

## 1. Build Summary & FATE v3.0 Gate Matrix

- **Package:** `fractal-intel-mcp` `v1.0.1`
- **Source Repository:** `$FRACTAL_HOME/packages/fractal-intel-mcp`
- **Branch / Commit:** `main` @ `e0fee8eec3c41809903b496e98f486731b56548f` (`e0fee8e`)
- **Verified Tree SHA-256:** `0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884`
- **Deployment Fingerprint:** `9da4e9a93063836e1fd49042`
- **Release Gate Verdict:** `RELEASE_GATE_UNLOCKED` (`full_fate_pbt_verified=True`, `warnings=[]`)
- **Generated UTC:** `2026-12-24T05:57:41Z`

| Gate | Receipt / Auditor | Verdict / Value |
| :--- | :--- | :--- |
| Phase A Full Test Census (`pa1:`) | `reports/fractal-intel-mcp_phase_a_census.json` | `FULL_CENSUS_PASS` (`5/5` suites, `erosion=TEST_EROSION_OK`) |
| Stage 1.5 PBT Gate (`pbt1:`) | `reports/fractal-intel-mcp_stage15_pbt_receipt.json` | `PASS` (`173` trials, `4/4` mutants, `chain_valid=True`) |
| Phase B Isolated Runtime (`pb1:`) | `reports/fate-fractal-intel-mcp-84489_phase_b_receipt.json` | `class=cli_or_mcp_tool`, `fta=True`, `Q_REAL=0.8921`, `kill_trips=0` |
| Lock 20 Theatricality (`tg1:`) | `reports/fractal-intel-mcp_lock20_theatricality.json` | `ZERO_REJECTIONS_DETECTED` (`rejections=0`, `key2=ZERO_CONTRADICTIONS`) |
| Lock 21 Anti-Regression (`ar1:`) | `reports/fractal-intel-mcp_lock21_anti_regression.json` | `ZERO_REGRESSIONS_DETECTED` (`rejections=0`) |
| C1 Code Integrity Auditor | `ses_d59c5f7e5ffe8DTQSm00fec31E` | `READY` (`0` defects, `8` checks) |
| C2 Runtime Integrity Auditor | `ses_d59c5f8c2ffeDwLu4ZumshPY94` | `READY` (`0` defects, `13` checks) |

## 2. What Was Built — Architecture & Design Narrative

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

### Governing Specification Binding (Verbatim Excerpt)

Source Spec: `$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md`

<<<MPSE_META_JSON_START>>>
{
  "$schema": "MpseCardMetadata.v2",
  "companion_md": "BUILD-MPSE-01.md",
  "type": "build-mpse",
  "id": "BUILD-MPSE-01",
  "name": "Fractal Intelligence Unified MCP CAD Blueprint v1.0 Build MPSE",
  "weight_tier": "W5",
  "importance_weight": "100",
  "relevance_score": "1.00",
  "memory_layer": "build_spec_audit",
  "fcp_axis": "FIC-AX-04 (strict engine separation) + FIC-AX-09 (deterministic substrate compilation) + FIC-AX-07 (anti-lobotomy integrity)",
  "jesl_guard": "YAML_FORBIDDEN · AU_RO_MOUNT · NO_SILENT_SWALLOW · FAC_PARITY_1e-9 · SOPK_FLOOR_0.65",
  "csa_ref": "fractal-intel-mcp · 16 fi_* tools · runs.sqlite WAL · @fac/core in-process · FTA/FIA 0-LLM",
  "tldr": "One persistent Bun stdio MCP daemon unifies 6 fractal substrates behind 16 typed fi_* tools with FD-1 isolation, read-only canon, async WAL jobs, and zero YAML or regex fallback.",
  "impulse_root_cured": "Consolidates ad-hoc CLI flags, raw paths, and cross-language shims across 7 repos into one deterministic Effect-TS server; kills silent fallback and YAML leakage.",
  "anchor": "fi_* MCP tool surface · runs.sqlite WAL · OutputFirewall 32KB · substrate_health 10-probe positive controls"
}
<<<MPSE_META_JSON_END>>>
<<<MPSE_CARD_START>>>
# BUILD-MPSE-01 · Fractal Intelligence Unified MCP CAD Blueprint

> Mode-A build MPSE card for `FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md`
> (daemon, greenfield, 16 typed `fi_*` tools, single Bun stdio MCP server).

## 1. Target & Scope

- **Object:** `fractal-intel-mcp` — one persistent Bun stdio JSON-RPC 2.0 server.
- **HONEST_CLASS:** `daemon`; Manufacture Mode `GREENFIELD`.
- **Repo:** `$FRACTAL_HOME/packages/fractal-intel-mcp/`.
- **Registration:** `mcp_config.json["mcpServers"]["fractal-intel"]`.
- **Frozen substrates:** FAC `c7b8470`, FASB `e843bef`, FISB `b66c4f3`, JESL `9c23544`, FIA-FTA `3bc328f`, FIC `edc1d2f`.
- **Scope:** executes FASB/FISB, in-process FAC, RO FIC/JESL/MPSE canon, FTA/FIA, rg+ripwire; never mutates canon or frozen trees.

## 2. Bound Axioms & Invariants

Bound FIC-AX: `FIC-AX-04` (strict engine separation), `FIC-AX-09` (deterministic substrate compilation), `FIC-AX-07` (anti-lobotomy integrity), `FIC-AX-01` (async GPU-anchor-first), `FIC-AX-03` (zero tensor cosplay), `FIC-AX-06` (Bayesian structural invariance), `FIC-AX-08` (Kraken scale-invariance).

Substrate guards:
- `YAML_FORBIDDEN`: zero `.yaml/.yml` or YAML frontmatter writes.
- `AU_RO_MOUNT`: canon opened `O_RDONLY`; mutation physically absent.
- `NO_SILENT_SWALLOW`: `theatricality-gate --strict-swallows` count == 0.
- `FAC_PARITY_TOLERANCE = 1e-9` across fac-ts/fac-effect/fac-py.
- `SOPK_RED_FLAG_FLOOR = 0.65` calibrated on `:8090`.
- `SQLITE_BUSY_TIMEOUT_MS = 15000` (H2 N=6 WAL stress).

$$ \text{FD-1 isolation: } \forall c \in \text{children},\; \text{stdout}(c) \mapsto \text{pipe} \land \text{stderr}(c) \mapsto \text{pipe} \implies \text{FD-1}_{\text{server}} \equiv \text{JSON-RPC 2.0} $$

$$ \text{FAC parity: } \max_{i} |x_i^{\text{ts}} - x_i^{\text{py}}| \le 10^{-9} \;\land\; \text{FIA veto} \implies \text{score} = -\infty \;(\text{HARD\_DENY}) $$

## 3. Architecture & Data Flow

┌──────────────────────────────────────────────────────────────┐
│ L3 MCP TOOL SURFACE · 16 typed fi_* tools (JSON-RPC 2.0)     │
├──────────────────────────────────────────────────────────────┤
│ L2 CODE-INTEL · fi_rg_search (NUL+SHA256) │ fi_ripwire_blast │
├──────────────────────────────────────────────────────────────┤
│ L1 EFFECT-TS · StdioRouter -> LayerPool -> AsyncJobWorker    │
├──────────────────────────────────────────────────────────────┤
│ L0 SUBSTRATE · runs.sqlite WAL · FASB/FISB · FAC · AU (RO)   │
└──────────────────────────────────────────────────────────────┘

Flow: agent `tools/call` -> `tool_validator` (schema/path/YAML) -> substrate positive-control preflight (cached 30s) -> route by latency (FAST inline / LONG async WAL) -> `output_firewall` (YAML scan + 32KB spill) -> pure RFC 8259 frame on FD 1.

## 4. Verification Thresholds & Derivations

| Parameter | Value | Derivation |
|---|---|---|
| `INLINE_PAYLOAD_CAP_BYTES` | 32768 | MCP ~8K token inline budget; spill to `file://` |
| `SQLITE_BUSY_TIMEOUT_MS` | 15000 | FASB/FISB H2 N=6 WAL stress: 0/10 busy at 15000ms |
| `SOPK_RED_FLAG_FLOOR` | 0.65 | FASB/FISB v2.1.1 calibrated :8090 recall/precision |
| `FAC_PARITY_TOLERANCE` | 1e-9 | golden-24 tri-parity max drift 7.1e-15 |
| `FAST_TOOL_TIMEOUT_MS` | 20000 | :8090 H1 batch 20s + ripwire cold cache <5s |
| `LONG_JOB_DEFAULT_WAIT_MS` | 5000 | stdio responsiveness floor <=5s |
| `MAX_CONCURRENT_AUDITS` | 3 | host ACP rate-limit telemetry headroom |
| `HEALTH_CACHE_TTL_MS` | 30000 | :8090 health ~5ms + AU stat ~12ms |

## 5. Anti-Patterns & Mechanical Detectors

- `AP-01` shadow re-impl of `BmtcaMatcher`/`DecisionMatrix`/`FcpDag`/`CauchyFactorGraph` in `src/` -> `rg` count 0 + Lock-20 reject (`FI_MCP_SHADOW_CLASS`).
- `AP-02` child stdout stray bytes corrupting JSON-RPC -> wire test `invalid_lines == 0` (`FI_MCP_STDIO_CORRUPT`).
- `AP-03` blocking stdio on multi-minute audit -> concurrent health probe <500ms (`FI_MCP_LOOP_BLOCKED`).
- `AP-04` emitting `.yaml/.yml/.jesl.md` -> `OutputFirewall` `yaml_hits == 0` (`FI_MCP_YAML_FORBIDDEN`).
- `AP-05` mutating canon from tools -> `rg writeFile/appendFile/unlink src/canon_reader.ts` == 0 (`FI_MCP_CANON_WRITE_BANNED`).
- `AP-06` silent fallback (`catch {}`, `|| true`, empty `[]`) -> `theatricality-gate --strict-swallows` 0 (`FI_MCP_SILENT_SWALLOW`).
- `AP-07` spawning `opencode run`/`--print` -> `rg` count 0 (`FI_MCP_HEADLESS_BANNED`).

## 6. Runtime Walkthroughs

Scenario 1 (pre-build): `fi_fic_query` -> 18ms FIC-AX-04 excerpt; `fi_fisb_triage` -> 1.4s 2 RED_FLAG (p=0.89,0.74); `fi_fisb_audit` -> RUNNING run_id; `fi_job_status` -> DONE COGNITIVE_VIOLATION bug_count 2.

Scenario 2 (post-build): `fi_ripwire_blast` -> callers[4] blast{h1:4,h2:7,h3:2}; `fi_fac_eval` bmtca max_risk 0.0046; `fi_fta_eval` -> HARD_DENY -Infinity; `fi_fia_solve` viterbi+cauchy.

## 7. Failure Counterexamples & Verification Gate

Counterexamples:
- Missing `fasb` binary -> `FI_MCP_FASB_UNAVAILABLE` (no silent empty).
- Offline `:8090` -> `FI_MCP_SYSTEMONE_UNAVAILABLE`.
- Empty AU graph -> `FI_MCP_AU_ZERO_RESULTS`.
- Corrupt `audit_receipt.json` -> `FI_MCP_ARTIFACT_CORRUPT`.
- YAML input -> `FI_MCP_YAML_FORBIDDEN`.
- FTA C1 BUG-0001 -> `FI_MCP_FTA_HARD_VETO` score `-Infinity`.
- Path escape -> `FI_MCP_PATH_OUT_OF_BOUNDS`.
- Killed worker -> `FI_MCP_TIMEOUT_EXCEEDED`.

Verification gate (exit 2 = ship blocked):
- L0 tsc --noEmit + YAML_FORBIDDEN scan + 0 shadow @fac.
- L1 bun test parity <=1e-9 + firewall + WAL busy=15s.
- L2 16/16 stdio wire calls JSON.parse ok.
- L3 real :8090 triage + FTA HARD_DENY + FIA solve + rg/ripwire.
- L4 chaos: missing binary, bad path, corrupt JSON, YAML, killed PID, N=6 WAL.
- L6 theatricality-gate --strict-swallows + FASB 0 bugs + FISB 0 violations.
- L7 live host: `fi_substrate_health` + `fi_fac_eval` + `fi_fic_query`.

Gate verdict: any failure -> `SHIP_BLOCKED` (exit 2); pass -> `ZERO_REJECTIONS_DETECTED`.

<!-- PASS2_FCP_START -->
FCP re-evaluation: all 16 tools map to L0..L4; async WAL jobs never block stdio; canon RO; math 0-LLM in-process; rg/ripwire separated by engine. No tensor cosplay: 4D FAC payloads validated against declared ranks.
<!-- PASS2_FCP_END -->
<<<MPSE_CARD_END>>>
<<<CLAIM_CARDS_JSON_START>>>
[
  {
    "claimSource": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md:80",
    "targetFiles": ["$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md"],
    "claimText": "AP-01 forbids shadow re-implementation of BmtcaMatcher/DecisionMatrix/FcpDag/CauchyFactorGraph in src/ (rg count 0 + Lock-20 reject FI_MCP_SHADOW_CLASS).",
    "boundAxioms": ["FIC-AX-04", "FIC-AX-09"]
  },
  {
    "claimSource": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md:41",
    "targetFiles": ["$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md"],
    "claimText": "AU_RO_MOUNT opens Ars Umbris canon O_RDONLY with mutation physically absent across all tools.",
    "boundAxioms": ["FIC-AX-06", "FIC-AX-09"]
  },
  {
    "claimSource": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md:86",
    "targetFiles": ["$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md"],
    "claimText": "AP-07 bans spawning opencode run/--print (rg count 0, FI_MCP_HEADLESS_BANNED); FASB/FISB execute only via sealed binaries.",
    "boundAxioms": ["FIC-AX-04", "FIC-AX-09"]
  },
  {
    "claimSource": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md:40",
    "targetFiles": ["$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md"],
    "claimText": "YAML_FORBIDDEN enforces zero .yaml/.yml or YAML frontmatter writes across all tool outputs.",
    "boundAxioms": ["FIC-AX-09"]
  },
  {
    "claimSource": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md:47",
    "targetFiles": ["$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md"],
    "claimText": "FD-1 isolation maps all child stdout/stderr to pipes so server FD-1 emits strictly JSON-RPC 2.0 frames.",
    "boundAxioms": ["FIC-AX-04"]
  },
  {
    "claimSource": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md:33",
    "targetFiles": ["$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md"],
    "claimText": "Scope executes FASB/FISB, in-process FAC, read-only FIC/JESL/MPSE canon, FTA/FIA, and rg+ripwire without mutating canon or frozen trees.",
    "boundAxioms": ["FIC-AX-09"]
  },
  {
    "claimSource": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md:63",
    "targetFiles": ["$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md"],
    "claimText": "Request flow routes by latency (FAST inline / LONG async WAL) through tool_validator, substrate preflight, and output_firewall without blocking stdio.",
    "boundAxioms": ["FIC-AX-01"]
  },
  {
    "claimSource": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md:97",
    "targetFiles": ["$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md"],
    "claimText": "Failure counterexamples fail closed with typed error tokens (e.g., FI_MCP_FASB_UNAVAILABLE, FI_MCP_SYSTEMONE_UNAVAILABLE, FI_MCP_YAML_FORBIDDEN) instead of silent empty returns.",
    "boundAxioms": ["FIC-AX-07"]
  },
  {
    "claimSource": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md:70",
    "targetFiles": ["$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md"],
    "claimText": "SQLITE_BUSY_TIMEOUT_MS = 15000 is calibrated from FASB/FISB H2 N=6 WAL stress (0/10 SQLITE_BUSY).",
    "boundAxioms": ["FIC-AX-08"]
  },
  {
    "claimSource": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md:75",
    "targetFiles": ["$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md"],
    "claimText": "MAX_CONCURRENT_AUDITS = 3 bounds concurrent long-running audit workers to preserve host ACP headroom.",
    "boundAxioms": ["FIC-AX-08"]
  },
  {
    "claimSource": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md:57",
    "targetFiles": ["$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md"],
    "claimText": "L2 CODE-INTEL enforces strict engine separation between fi_rg_search (NUL+SHA256 literal disk truth) and fi_ripwire_blast (AST blast analysis).",
    "boundAxioms": ["FIC-AX-04"]
  },
  {
    "claimSource": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md:49",
    "targetFiles": ["$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md"],
    "claimText": "FAC parity holds max ts-vs-py drift <= 1e-9 and FIA hard vetoes enforce score = -Infinity (HARD_DENY).",
    "boundAxioms": ["FIC-AX-04"]
  }
]
<<<CLAIM_CARDS_JSON_END>>>

## 3. Technical Implementation — Module-by-Module Deep Reference

### `src/brain_job_supervisor.ts` (`612` lines · `24282` B · SHA-256 `1e41e1887e6aeaa2`)

- **Exported / Defined Symbols (2):** `AuditLaunchParams:L22`, `BrainJobSupervisor:L128`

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

### `src/canon_reader.ts` (`254` lines · `8402` B · SHA-256 `21ec10ec9bb86089`)

- **Exported / Defined Symbols (4):** `CanonCorpus:L11`, `CanonCardEntry:L13`, `getCanonCounts:L105`, `queryCanonReadOnly:L123`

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

### `src/contracts.ts` (`458` lines · `20170` B · SHA-256 `dd7bef23de1bf7b1`)

- **Exported / Defined Symbols (29):** `FI_MCP_SCHEMA:L9`, `FI_MCP_SERVER_NAME:L10`, `FI_MCP_SERVER_VERSION:L11`, `INLINE_PAYLOAD_CAP_BYTES:L14`, `SQLITE_BUSY_TIMEOUT_MS:L15`, `SOPK_RED_FLAG_FLOOR:L16`, `FAC_PARITY_TOLERANCE:L17`, `FAST_TOOL_TIMEOUT_MS:L18`, `TRIAGE_TOOL_TIMEOUT_MS:L19`, `LONG_JOB_DEFAULT_WAIT_MS:L20`, `MAX_CONCURRENT_FAST:L21`, `MAX_CONCURRENT_AUDITS:L22`, `HEALTH_CACHE_TTL_MS:L23`, `REAP_SIGKILL_GRACE_MS:L24`, `DEFAULT_HOME:L26`, `WORKSPACE_ROOT:L27`, `AGY_REPOS_ROOT:L28`, `SHARED_ROOT:L29`, `FiMcpPaths:L31`, `resolveFiMcpPaths:L62`, `FiMcpEnvelope:L108`, `makeEnvelope:L118`, `FiToolResult:L137`, `FiMcpError:L144`, `JsonSchemaProperty:L156`, `FiToolDefinition:L165`, `FI_TOOL_NAMES:L176`, `FiToolName:L195`, `FI_TOOL_DEFINITIONS:L197`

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

### `src/fac_sdk_bridge.ts` (`570` lines · `20254` B · SHA-256 `09d2e0ffb58ce525`)

- **Exported / Defined Symbols (7):** `FacCardSummary:L42`, `listFacCards:L53`, `readFacCard:L82`, `readFacArchetypesManifest:L103`, `runFacGolden24Parity:L200`, `runFacQuery:L331`, `runFacEval:L366`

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

### `src/fta_fia_bridge.ts` (`311` lines · `10024` B · SHA-256 `63fa582f20056daa`)

- **Exported / Defined Symbols (7):** `PipedExecResult:L17`, `runPipedCommand:L24`, `reapProcessGroup:L71`, `FtaOp:L105`, `runFtaEval:L107`, `FiaOp:L230`, `runFiaSolve:L232`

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

### `src/job_store.ts` (`223` lines · `7396` B · SHA-256 `8d362e98df834ac5`)

- **Exported / Defined Symbols (4):** `FiJobStatus:L11`, `FiJobRow:L13`, `FiJobUpdate:L30`, `JobStore:L88`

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

### `src/mcp_server.ts` (`209` lines · `5769` B · SHA-256 `f8c7a47fd86ae65e`)

- **Exported / Defined Symbols (5):** `JsonRpcRequest:L20`, `ToolDispatcher:L27`, `handleRpcMessage:L32`, `processJsonRpcLine:L91`, `handleCliFlags:L142`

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

### `src/output_firewall.ts` (`196` lines · `6588` B · SHA-256 `20b4f16155dd401e`)

- **Exported / Defined Symbols (5):** `scanForYamlViolations:L20`, `assertOutputClean:L51`, `toFileUri:L64`, `SpillOptions:L68`, `finalizeEnvelope:L80`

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

### `src/rg_ripwire_bridge.ts` (`392` lines · `13324` B · SHA-256 `baa364e3021ac307`)

- **Exported / Defined Symbols (4):** `RgMatchRecord:L15`, `runRgSearch:L38`, `RipwireMode:L147`, `runRipwireBlast:L220`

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

### `src/runtime_layers.ts` (`395` lines · `14576` B · SHA-256 `1d6951480516b447`)

- **Exported / Defined Symbols (3):** `FiRuntimeApi:L26`, `FiRuntimeService:L38`, `makeFiRuntimeLayer:L290`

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

### `src/substrate_health.ts` (`201` lines · `9493` B · SHA-256 `8d7045673d62e27d`)

- **Exported / Defined Symbols (3):** `ProbeStatus:L14`, `HealthReport:L21`, `SubstrateHealthMonitor:L57`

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

### `src/tool_validator.ts` (`174` lines · `6154` B · SHA-256 `e34dcd11023fe54f`)

- **Exported / Defined Symbols (5):** `getAllowedRoots:L20`, `assertNoYamlPath:L38`, `assertSafePath:L47`, `validateToolArgs:L103`, `assertProjectSlug:L168`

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

### `tests/l1_fac_firewall_wal.test.ts` (`356` lines · `14483` B · SHA-256 `4e3f58d8fb34cba7`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/l1_sandbox_runtime.test.ts` (`336` lines · `14176` B · SHA-256 `db6b788d499523b6`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/l2_stdio_wire_16tools.test.ts` (`390` lines · `16096` B · SHA-256 `599ac31ff1e2e3b7`)

- **Exported / Defined Symbols (1):** `StdioMcpClient:L20`

### `tests/l3_live_audits.test.ts` (`281` lines · `10522` B · SHA-256 `c10f546bdc953240`)

- **Exported / Defined Symbols (1):** `LiveStdioMcpClient:L18`

### `tests/l3_live_substrates.test.ts` (`562` lines · `23642` B · SHA-256 `67469a7f9f0f0292`)

- **Exported / Defined Symbols (1):** `LiveStdioMcpClient:L22`

### `testing/pbt/fractal_intel_mcp_invariants.pbt.ts` (`252` lines · `11031` B · SHA-256 `e5eaa780eecabcc2`)

- **Exported / Defined Symbols (1):** `buildSuite:L23`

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

### `bin/fractal-intel-mcp` (`23` lines · `738` B · SHA-256 `5037293a9341924f`)

- **Exported / Defined Symbols (0):** (config/data module)

## 4. Files Changed & Complete Git Lineage

### Packaged Artifact Table
| Path | Bytes | SHA-256 |
| :--- | ---: | :--- |
| `bin/fractal-intel-mcp` | `738` | `5037293a9341924f0e6c5adce3490b073b73f605d3ec3d842d4ec066204d3774` |
| `package.json` | `1196` | `f1023ab1f85e43921e1d6e61501807c0d8f662d6f6b9ccf6180b87906cd3e1f1` |
| `src/brain_job_supervisor.ts` | `24282` | `1e41e1887e6aeaa2c27fbde0ac0f801f3c0a5048962572e0f34e84bfb131f380` |
| `src/canon_reader.ts` | `8402` | `21ec10ec9bb86089ab349d36363cdfaa2c6371325c1f17d5d67fac8b18b386b7` |
| `src/contracts.ts` | `20170` | `dd7bef23de1bf7b10a5f32c3bacc5c2b7a50c9b016f56c0d53993a8929bc5774` |
| `src/fac_sdk_bridge.ts` | `20254` | `09d2e0ffb58ce525268cc76b0d7e31253a813ffc26520d851c9db40504f46130` |
| `src/fta_fia_bridge.ts` | `10024` | `63fa582f20056daa34223a105735427dacc14136ab60aad6bbb088819cf7cfb3` |
| `src/job_store.ts` | `7396` | `8d362e98df834ac54fc26ed3d89b78034bd3eba420e2aeae645f15e84a52a0cb` |
| `src/mcp_server.ts` | `5769` | `f8c7a47fd86ae65e86274e5c2fcdeb313a6d2e9e8ef85cddcf6e5f0200d873cf` |
| `src/output_firewall.ts` | `6588` | `20b4f16155dd401e4eedaae19dcc9a8fd30df5e53d74cd6a2db3868d2659f0d1` |
| `src/rg_ripwire_bridge.ts` | `13324` | `baa364e3021ac3071611a23d690df78a47bb1cdc830f0c51010ba17712eba06e` |
| `src/runtime_layers.ts` | `14576` | `1d6951480516b447851e27f78e0bea4a22c0a3806eecd5a81cf163d1d15001f9` |
| `src/substrate_health.ts` | `9493` | `8d7045673d62e27dbccf9d26eaab6713d94a44307456df7febfa0b9e1bfcd1a1` |
| `src/tool_validator.ts` | `6154` | `e34dcd11023fe54f25d2e2b6c4a6e7cc2b4357ad03d2a5d8951d2452d34864eb` |
| `tsconfig.json` | `400` | `8d85a43e40cecab8cde9afc822fb88dc52548996c0cc9ebf34f7407654b22cdb` |

### Commit History
```text
e0fee8e test(fractal-intel-mcp): execute all 12 src/*.ts modules and live tools/call RPC dispatch in bwrap with zero typeof placeholders
8aa6fbc fix(fractal-intel-mcp): add --help/--version CLI flags, ignore .codegraph, add unfiltered bwrap tests and Stage 1.5 PBT invariants
7173e91 fix(fractal-intel-mcp): restore 360000ms outer bun test timeout on live L3 suites (Lock-21 macro regression fix)
7023b22 test(fractal-intel-mcp): split live sealed audits into l3_live_audits.test.ts (<165s/suite)
e28c21d test(fractal-intel-mcp): close C1-01/C1-02/C1-03/C1-05 (real sealed audits, 12/12 bwrap cov, dead fixture)
b07177e test(fractal-intel-mcp): exercise live positive MCP stdio paths in L3 (closes D-03)
b12bc2b fix(fractal-intel-mcp): guard non-object JSON-RPC frames and multiline/URI YAML scans (MF-01, MF-02)
e7bb846 feat(fractal-intel-mcp): initial verified v1.0.0 release (16 fi_* tools, fasb v9 FRACTAL_VERIFIED, fisb FIC_ALIGNED)
```

### Diff Stat (`7173e91..HEAD`)
```text
.gitignore                                      |   1 +
 src/mcp_server.ts                               |  30 +++
 testing/pbt/fractal_intel_mcp_invariants.pbt.ts | 252 ++++++++++++++++++
 tests/l1_sandbox_runtime.test.ts                | 336 ++++++++++++++++++++++++
 tests/l2_stdio_wire_16tools.test.ts             |  22 ++
 5 files changed, 641 insertions(+)
```

## 5. Test Results, AST Function Coverage & Signed FATE v3.0 Receipts

### 5.1 FATE v3.0 Crash-Test Dossier

# FATE Crash-Test Flight-Data-Recorder Dossier — `fractal-intel-mcp`

> **Machine-Compiled From Raw Container Evidence (`fate_crash_test.py`)** · Generated `2026-12-24T03:58:54Z` · **0% Builder Prose**

## 1. Release Envelope & Simulated-Host Manifest

| Field | Verified Value |
| :--- | :--- |
| Project / Repo | `fractal-intel-mcp` (`$FRACTAL_HOME/packages/fractal-intel-mcp`) |
| Target Class | `cli_or_mcp_tool` |
| Live `tree_sha256` | `0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884` |
| Container | `fate-fractal-intel-mcp-84489` (`bwrap --unshare-pid --die-with-parent`) |
| Simulated-Host Manifest SHA | `9c90674e14feac14` (rules=`[]`, skills_ro=`None`) |
| TDAI `:8420` Isolation | `team=None` `agent=None` (host_team=`None`) |
| `RUNTIME_STUB_KILLSWITCH_COVERAGE` | `exec_during_phase_b=0` · `kill_trips=0` |
| `SIGNED_RAW_RUNTIME_PROOF_GATE` (`pb1:`) | `fate-fractal-intel-mcp-84489_phase_b_receipt.json` · sig=`pb1:a4fe9cbe05b54856...` · `fta_verdict_ok=True` · `Q_REAL=0.8921` |
| `FATE_PROPERTY_INVARIANT_FUZZ_GATE` (`pbt1:`) | `PASS` (trials=`173`, mutants=`4/4`, chain=`True`) |
| `FATE_THEATRICALITY_AUDIT_GATE` (`tg1:`) | `ZERO_REJECTIONS_DETECTED` (rejections=`0`) |
| `FATE_ANTI_REGRESSION_GATE` (`ar1:`) | `ZERO_REGRESSIONS_DETECTED` (rejections=`0`) |

## 2. Red-Team `throw_ledger` & Runtime Captures

- **Positive Controls (Specific Token Verified):** `4`
- **Negative Controls (Zero Misfires):** `1`
- **Generic Preemptions:** `0`
- **`HOOK_STDOUT_ARCHIVE_LINT_GATE` Captures:** count=`0` · `max_wakeup_bytes=0 B`
- **Headed Tool Turns:** `0`
- **TUI Screenshot PNG:** `N/A (non-TUI domain surface)`

## 3. Exported Domain Runtime Artifacts (`target_class=cli_or_mcp_tool` — non-SQLite CLI/Tool Surface)

| Artifact | Surface Class | Size | Proof Class |
| :--- | :--- | ---: | :--- |
| `exec_audit.jsonl` | `cli_or_mcp_tool` | `371 B` | `RUNTIME-PROVEN` |
| `pane.txt` | `cli_or_mcp_tool` | `109 B` | `RUNTIME-PROVEN` |
| `runtime_audit.jsonl` | `cli_or_mcp_tool` | `485 B` | `RUNTIME-PROVEN` |
| `runtime_probe_stdout.txt` | `cli_or_mcp_tool` | `513 B` | `RUNTIME-PROVEN` |
| `simulated_host_manifest.json` | `cli_or_mcp_tool` | `333 B` | `RUNTIME-PROVEN` |

## 4. Polyglot Organic Diff-Function Coverage

| Module | Line % | Organic Fns Hit | Unhit Fns | Missing Required Fns |
| :--- | ---: | ---: | ---: | :--- |
| `src/brain_job_supervisor.ts` | `10.4%` | `5` | `12` | `[]` |
| `src/canon_reader.ts` | `75.1%` | `6` | `0` | `[]` |
| `src/contracts.ts` | `100.0%` | `3` | `0` | `[]` |
| `src/fac_sdk_bridge.ts` | `39.5%` | `5` | `3` | `[]` |
| `src/fta_fia_bridge.ts` | `19.2%` | `3` | `3` | `[]` |
| `src/job_store.ts` | `80.7%` | `11` | `0` | `[]` |
| `src/mcp_server.ts` | `41.5%` | `3` | `4` | `[]` |
| `src/output_firewall.ts` | `71.9%` | `5` | `0` | `[]` |
| `src/rg_ripwire_bridge.ts` | `28.2%` | `3` | `3` | `[]` |
| `src/runtime_layers.ts` | `38.1%` | `5` | `1` | `[]` |
| `src/substrate_health.ts` | `61.8%` | `2` | `1` | `[]` |
| `src/tool_validator.ts` | `63.8%` | `5` | `0` | `[]` |

## 5. Verbatim bwrap Domain Probe Output (`target_class=cli_or_mcp_tool` — non-TUI Surface)

```text
════ BWRAP DOMAIN PROBE OUTPUT ════
[FATE-v2.2 DOMAIN BWRAP SANDBOX | class=cli_or_mcp_tool | rc=0 | elapsed=0.33s]
bun test v1.4.5 (a7733435c)

════ END BWRAP DOMAIN PROBE OUTPUT ════
```

## 6. Primary Artifact Index (For Hostile C1/C2 Auditors)

- `pbt1:` receipt: `$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fractal-intel-mcp_stage15_pbt_receipt.json`
- `pb1:` receipt: `$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_phase_b_receipt.json`
- `container_transcript.jsonl`: ``
- `runtime_audit.jsonl`: `$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/exported_state/runtime_audit.jsonl`
- `exec_audit.jsonl`: `$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/exported_state/exec_audit.jsonl`
- `hook_injections/`: `$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/hook_injections`
- `exported_state/`: `$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/exported_state`

### 5.2 AST Polyglot Organic Coverage Report (Verbatim JSON)
```json
{
  "schema": "fate.domain-polyglot-coverage.v2",
  "at": "2026-12-24T03:57:52Z",
  "container": "fate-fractal-intel-mcp-84489",
  "target_class": "cli_or_mcp_tool",
  "organic_cov_files": 12,
  "changed_prod_files_checked": [
    "src/mcp_server.ts"
  ],
  "modules": {
    "src/brain_job_supervisor.ts": {
      "lines_total": 432,
      "lines_hit": 45,
      "coverage_pct": 10.4,
      "ast_function_count": 17,
      "organic_hit_functions": [
        "BrainJobSupervisor.constructor",
        "BrainJobSupervisor.getJobStatus",
        "BrainJobSupervisor.shutdownAll",
        "isPidAlive",
        "readTail"
      ],
      "unhit_functions": [
        "BrainJobSupervisor.activeCount",
        "BrainJobSupervisor.assertBinary",
        "BrainJobSupervisor.launchAudit",
        "BrainJobSupervisor.markTimedOut",
        "BrainJobSupervisor.runFasbBlast",
        "BrainJobSupervisor.runFasbTriage",
        "BrainJobSupervisor.runFisbDrift",
        "BrainJobSupervisor.runFisbSealCheck",
        "BrainJobSupervisor.runFisbTriage",
        "extractReceiptMeta",
        "isPgidAlive",
        "parseLooseJson"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/canon_reader.ts": {
      "lines_total": 173,
      "lines_hit": 130,
      "coverage_pct": 75.1,
      "ast_function_count": 6,
      "organic_hit_functions": [
        "extractTitleAndSnippet",
        "getCanonCounts",
        "loadCorpusFiles",
        "queryCanonReadOnly",
        "readTextReadOnly",
        "walkMarkdownFilesReadOnly"
      ],
      "unhit_functions": [],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/contracts.ts": {
      "lines_total": 361,
      "lines_hit": 361,
      "coverage_pct": 100.0,
      "ast_function_count": 3,
      "organic_hit_functions": [
        "FiMcpError.constructor",
        "makeEnvelope",
        "resolveFiMcpPaths"
      ],
      "unhit_functions": [],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/fac_sdk_bridge.ts": {
      "lines_total": 382,
      "lines_hit": 151,
      "coverage_pct": 39.5,
      "ast_function_count": 8,
      "organic_hit_functions": [
        "listFacCards",
        "readFacArchetypesManifest",
        "readFacCard",
        "runFacEval",
        "runFacQuery"
      ],
      "unhit_functions": [
        "cmpScore",
        "runFacGolden24Parity",
        "runFacPyGolden24"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/fta_fia_bridge.ts": {
      "lines_total": 229,
      "lines_hit": 44,
      "coverage_pct": 19.2,
      "ast_function_count": 6,
      "organic_hit_functions": [
        "runFiaSolve",
        "runFtaEval",
        "runPipedCommand"
      ],
      "unhit_functions": [
        "cleanupTempDir",
        "reapProcessGroup",
        "writeTempJson"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/job_store.ts": {
      "lines_total": 114,
      "lines_hit": 92,
      "coverage_pct": 80.7,
      "ast_function_count": 11,
      "organic_hit_functions": [
        "JobStore.appendEvent",
        "JobStore.close",
        "JobStore.constructor",
        "JobStore.createJob",
        "JobStore.getBusyTimeoutMs",
        "JobStore.getJob",
        "JobStore.getJournalMode",
        "JobStore.getRecentEvents",
        "JobStore.listJobs",
        "JobStore.updateJob",
        "withBusyRetry"
      ],
      "unhit_functions": [],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/mcp_server.ts": {
      "lines_total": 135,
      "lines_hit": 56,
      "coverage_pct": 41.5,
      "ast_function_count": 7,
      "organic_hit_functions": [
        "handleCliFlags",
        "handleRpcMessage",
        "processJsonRpcLine"
      ],
      "unhit_functions": [
        "cleanup",
        "dispatchTool",
        "main",
        "send"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/output_firewall.ts": {
      "lines_total": 135,
      "lines_hit": 97,
      "coverage_pct": 71.9,
      "ast_function_count": 5,
      "organic_hit_functions": [
        "assertOutputClean",
        "buildCompactSummary",
        "finalizeEnvelope",
        "scanForYamlViolations",
        "toFileUri"
      ],
      "unhit_functions": [],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/rg_ripwire_bridge.ts": {
      "lines_total": 252,
      "lines_hit": 71,
      "coverage_pct": 28.2,
      "ast_function_count": 6,
      "organic_hit_functions": [
        "computeExactLineSha256",
        "runRgSearch",
        "runRipwireBlast"
      ],
      "unhit_functions": [
        "buildGraphFromAroundXml",
        "parseSymbolTags",
        "parseXmlAttrs"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/runtime_layers.ts": {
      "lines_total": 312,
      "lines_hit": 119,
      "coverage_pct": 38.1,
      "ast_function_count": 6,
      "organic_hit_functions": [
        "dispatchTool",
        "executeToolInner",
        "makeFiRuntimeLayer",
        "onFailure",
        "shutdown"
      ],
      "unhit_functions": [
        "onSuccess"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/substrate_health.ts": {
      "lines_total": 152,
      "lines_hit": 94,
      "coverage_pct": 61.8,
      "ast_function_count": 3,
      "organic_hit_functions": [
        "SubstrateHealthMonitor.check",
        "timedProbe"
      ],
      "unhit_functions": [
        "SubstrateHealthMonitor.constructor"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/tool_validator.ts": {
      "lines_total": 116,
      "lines_hit": 74,
      "coverage_pct": 63.8,
      "ast_function_count": 5,
      "organic_hit_functions": [
        "assertNoYamlPath",
        "assertProjectSlug",
        "assertSafePath",
        "getAllowedRoots",
        "validateToolArgs"
      ],
      "unhit_functions": [],
      "required_missing_functions": [],
      "type_only_module": false
    }
  },
  "missed": [],
  "ok": true
}
```

### 5.3 Phase A Full Test Census (Verbatim JSON)
```json
{
  "schema": "fate.phase-a-census.v2",
  "at": "2026-12-24T03:57:48Z",
  "project": "fractal-intel-mcp",
  "repo": "$FRACTAL_HOME/packages/fractal-intel-mcp",
  "tree_sha256": "0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884",
  "jitter_retries": 0,
  "ok": true,
  "code": "FULL_CENSUS_PASS",
  "suites_total": 5,
  "suites_passed": 5,
  "failed_suites": [],
  "erosion": {
    "ok": true,
    "code": "TEST_EROSION_OK",
    "erosions": [],
    "baseline_files": 4,
    "current_files": 5
  },
  "suites": [
    {
      "suite": "fractal-intel-mcp/tests/l1_fac_firewall_wal.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 0.64,
      "tail": "ver, runtime_layers, brain_job_supervisor, rg_ripwire_bridge, and substrate_health inside bwrap [398.29ms]\n\n 6 pass\n 0 fail\n 75 expect() calls\nRan 6 tests across 1 file. [633.00ms]"
    },
    {
      "suite": "fractal-intel-mcp/tests/l1_sandbox_runtime.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 1.19,
      "tail": "s, SubstrateHealthMonitor, Ripwire/FTA/FIA fail-closed paths, and JSON-RPC tools/call dispatch [944.47ms]\n\n 2 pass\n 0 fail\n 60 expect() calls\nRan 2 tests across 1 file. [1188.00ms]"
    },
    {
      "suite": "fractal-intel-mcp/tests/l2_stdio_wire_16tools.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 4.76,
      "tail": "ools + non-blocking async) > CLI --help and --version exit 0 immediately without blocking on stdin [209.87ms]\n\n 2 pass\n 0 fail\n 62 expect() calls\nRan 2 tests across 1 file. [4.75s]"
    },
    {
      "suite": "fractal-intel-mcp/tests/l3_live_audits.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 103.22,
      "tail": "tdio real sealed fi_fasb_audit + fi_fisb_audit persist live fi_jobs rows in runs.sqlite (AC-4) [103183.67ms]\n\n 1 pass\n 0 fail\n 31 expect() calls\nRan 1 test across 1 file. [103.21s]"
    },
    {
      "suite": "fractal-intel-mcp/tests/l3_live_substrates.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 68.63,
      "tail": "-4/:8090/ACP positive paths: fi_fisb_drift, fi_fisb_seal_check, fi_fisb_triage, fi_fasb_triage [66756.28ms]\n\n 6 pass\n 0 fail\n 129 expect() calls\nRan 6 tests across 1 file. [68.62s]"
    }
  ],
  "census_sha256": "3c26237d32b58cae",
  "hmac_sig": "pa1:de83d535b0fa6c4d0a11937d89d84ac5546c69310c7c0f527c402ce78bc756e6"
}
```

### 5.4 Stage 1.5 Property-Based Testing Receipt (Verbatim JSON)
```json
{
  "schema": "fate.mpse-pbt-receipt.v1",
  "at": "2026-12-24T03:57:51Z",
  "project": "fractal-intel-mcp",
  "repo": "$FRACTAL_HOME/packages/fractal-intel-mcp",
  "spec_path": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md",
  "tree_sha256": "0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884",
  "seed": 20261223,
  "regression_dir": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fractal-intel-mcp_pbt_regressions",
  "overall_verdict": "PASS",
  "chain_valid": true,
  "hard_vetoes": [],
  "total_trials": 173,
  "total_counterexamples": 0,
  "total_contradictions": 0,
  "total_mutants_tested": 4,
  "total_mutants_caught": 4,
  "raw_receipts": [
    {
      "target": "$FRACTAL_HOME/packages/fractal-intel-mcp/testing/pbt/fractal_intel_mcp_invariants.pbt.ts",
      "path": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fractal-intel-mcp_stage15_pbt_raw_fractal_intel_mcp_invariants.pbt.json",
      "sha256": "25ac2823272b3eb3bf1945eacdb56a31f2ec27fb676bde1ba6038096dc117e12",
      "run_id": "pbt-1798084671463-20261223",
      "overall_verdict": "PASS",
      "proof_class": "RUNTIME_PROVEN",
      "trials": 173,
      "mutants_caught": 4,
      "mutants_tested": 4,
      "chain_valid": true
    }
  ],
  "failed_runs": [],
  "hmac_sig": "pbt1:9e3b6cd03d2761eaf358590d5cebc338b9a51651376ce75561cbf09c39ea42fd"
}
```

### 5.5 Phase B Isolated Runtime Receipt & Probe Stdout
```json
{
  "schema": "agy.phase-b-receipt.v1",
  "at": "2026-12-24T03:57:53Z",
  "container": "fate-fractal-intel-mcp-84489",
  "repo_root": "$FRACTAL_HOME/packages/fractal-intel-mcp",
  "target_class": "cli_or_mcp_tool",
  "tree_sha256": "0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884",
  "simulated_host_manifest_sha256": "9c90674e14feac14",
  "exec_during_phase_b": 0,
  "runtime_audit_kill_trips": 0,
  "polyglot_changed_fn_coverage": {
    "ok": true,
    "missed": [],
    "organic_cov_files": 12
  },
  "throw_ledger": {
    "positive_specific": 4,
    "negative_zero_misfire": 1,
    "generic_preemptions": 0,
    "grounded_in": [
      "runtime_audit.jsonl",
      "exec_audit.jsonl",
      "ast_cov_files=12",
      "cli_help_smoke=1",
      "sqlite_nonempty=1",
      "runtime_probe_stdout.txt"
    ],
    "negative_control_signals_observed": 1
  },
  "cli_entrypoint_smoke": {
    "ok": true,
    "bins_tested": 1,
    "results": [
      {
        "name": "fractal-intel-mcp",
        "source": "package.json:bin",
        "path": "$FRACTAL_HOME/packages/fractal-intel-mcp/bin/fractal-intel-mcp",
        "rc": 0,
        "ok": true,
        "stdout_head": "fractal-intel-mcp \u2014 Unified Fractal Intelligence MCP Server (v1.0.0)\n\nUSAGE:\n  fractal-intel-mcp            Start stdio JSON-RPC 2.0 MCP server (16 fi_* tools)\n  fractal-intel-mcp --help     Show this",
        "stderr_head": ""
      }
    ],
    "failures": []
  },
  "sqlite_nonempty_audit": {
    "ok": true,
    "dbs_checked": 1,
    "audited": [
      {
        "db": "$FRACTAL_HOME/state/fractal-intel-mcp/runs.sqlite",
        "tables": {
          "fi_job_events": 3,
          "fi_jobs": 1
        },
        "total_rows": 4,
        "ok": true
      }
    ],
    "failures": []
  },
  "fta_verdict_ok": true,
  "q_real_host_usecase_p": 0.8921,
  "plugin_class_waiver": null,
  "ab_regressions": [],
  "systemone_4layer": {
    "score_0_9": 8.411,
    "choice_class": {
      "argmax": "CLEAN_NO_DEFECT",
      "confidence": 0.9717,
      "probabilities": {
        "TR05_STUB_OR_ALWAYS_TRUE": 0.0035,
        "AR03_IMMUTABLE_ZONE_VIOLATION": 0.002,
        "AR12_SIMULATED_HOST_PROOF_MISSING": 0.0042,
        "VISUAL_TUI_DEFECT": 0.001,
        "CLEAN_NO_DEFECT": 0.9717,
        "AR05_TEST_EROSION": 0.0026,
        "AR08_SQL_OR_HTTP_DRIFT": 0.0024,
        "TR17_CONTAINER_RUNTIME_THEATER": 0.0051,
        "SILENT_FALLBACK_SLOP": 0.0036,
        "AR01_DROPPED_PROD_EDGE": 0.004
      }
    },
    "verdict": "ALLOW",
    "recommended_effort": "high",
    "primitives_used": [
      "score",
      "noul",
      "choice"
    ]
  },
  "domain_runtime_proof": {
    "verified_artifacts": 1,
    "exported_probe_outputs": [
      "runtime_probe_stdout.txt"
    ],
    "bwrap_isolated": true,
    "probe_rc": 0,
    "elapsed_s": 0.33,
    "stdout": "bun test v1.4.5 (a7733435c)",
    "stdout_head": "bun test v1.4.5 (a7733435c)",
    "stdout_tail": "bun test v1.4.5 (a7733435c)",
    "stderr_tail": "tests/l1_sandbox_runtime.test.ts:\n(pass) L1 Sandbox Runtime (bwrap-safe, unfiltered, all 12 src modules) > FAC eval/query, OutputFirewall YAML + 32KB spill, ToolValidator, CanonReader, and JobStore [18.07ms]\n(pass) L1 Sandbox Runtime (bwrap-safe, unfiltered, all 12 src modules) > CLI flags, SubstrateHealthMonitor, Ripwire/FTA/FIA fail-closed paths, and JSON-RPC tools/call dispatch [64.80ms]\n\n 2 pass\n 0 fail\n 60 expect() calls\nRan 2 tests across 1 file. [273.00ms]",
    "stdout_total_bytes": 27,
    "stderr_total_bytes": 467,
    "stdout_path": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/exported_state/runtime_probe_stdout.txt"
  },
  "artifacts": {
    "runtime_audit_path": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/exported_state/runtime_audit.jsonl",
    "exec_audit_path": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/exported_state/exec_audit.jsonl",
    "polyglot_coverage_path": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_coverage_report.json",
    "hook_injections_dir": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/hook_injections",
    "exported_state_dir": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/exported_state"
  },
  "hmac_sig": "pb1:a4fe9cbe05b54856b791c7dd01f570a31ee5a264ed57c95278bf6558517b81d3"
}
```

```text
bun test v1.4.5 (a7733435c)

--- STDERR ---

tests/l1_sandbox_runtime.test.ts:
(pass) L1 Sandbox Runtime (bwrap-safe, unfiltered, all 12 src modules) > FAC eval/query, OutputFirewall YAML + 32KB spill, ToolValidator, CanonReader, and JobStore [18.07ms]
(pass) L1 Sandbox Runtime (bwrap-safe, unfiltered, all 12 src modules) > CLI flags, SubstrateHealthMonitor, Ripwire/FTA/FIA fail-closed paths, and JSON-RPC tools/call dispatch [64.80ms]

 2 pass
 0 fail
 60 expect() calls
Ran 2 tests across 1 file. [273.00ms]
```

### 5.6 C1 & C2 Independent Thanatos Auditor Verified Checks

#### C1 Code Integrity Verified Checks
- tree_sha256 consistent across phase_a_census, pbt receipt, lock20, lock21, dossier (0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884)
- phase_a_census: 5/5 suites pass, 0 failed, has_skip=false on all, vacuous_zero=false on all, erosion TEST_EROSION_OK
- pbt receipt: overall_verdict PASS, 173 trials, 0 counterexamples, 0 contradictions, mutants 4/4 caught, chain_valid true
- lock20 theatricality: ZERO_REJECTIONS_DETECTED, rejection_count 0, dead_code_files 0, silent_swallows 0, always_true_stubs []
- lock21 anti-regression: ZERO_REGRESSIONS_DETECTED, rejection_count 0, ripwire_delta_ok true
- polyglot coverage: missed=[], required_missing_functions=[] on all 12 modules; organic_hit_functions non-empty on every non-type-only module
- git diff reviewed: handleCliFlags + PBT suite + 2 new test files + .gitignore .codegraph entry; no stubs or weakened guards
- spec_path and dossier_path read; claims align with runtime evidence

#### C2 Runtime Integrity Verified Checks
- phase_b_receipt: cli_entrypoint_smoke ok=true rc=0 (fractal-intel-mcp --help)
- phase_b_receipt: sqlite_nonempty_audit ok=true total_rows=4 (fi_jobs=1, fi_job_events=3)
- phase_b_receipt: exec_during_phase_b=0, runtime_audit_kill_trips=0
- phase_b_receipt: polyglot_changed_fn_coverage ok=true missed=[] organic_cov_files=12
- phase_b_receipt: throw_ledger positive_specific=4 negative_zero_misfire=1 generic_preemptions=0
- phase_b_receipt: ab_regressions=[]
- runtime_audit.jsonl: RUNTIME_TRAPS_ARMED traps=5 trips=0
- exec_audit.jsonl: bwrap_domain_probe exit_code=0 elapsed=0.33s cmd has no -t/-k/mock.module/vi.mock
- simulated_host_manifest.json: bwrap --unshare-pid isolation bwrap_isolated=true
- runtime_probe_stdout.txt: 2 pass 0 fail 60 expect()
- coverage_report: all 12 src modules non-empty organic_hit_functions required_missing_functions=[]
- hook_injections/domain_bwrap_capture.txt: rc=0 domain capture present
- dossier: 0 rejections 0 regressions 4 positive 1 negative controls

## 6. Known Caveats & Operational Boundaries

- Non-TUI stdio MCP server (`target_class=cli_or_mcp_tool`); headed TUI PNG & hook SQLite checks are N/A by surface class.
- Long-running `fi_fasb_audit`/`fi_fisb_audit` subprocess execution is verified in Phase A (`l3_live_audits.test.ts`) and live host MCP invocation (`runs.sqlite`: 1 DONE row); Phase B bwrap exercises `JobStore` + `BrainJobSupervisor` + `tools/call` cleanly without `/home` host mounts.

## 7. Deployment Notes & Rollback Runbook

1. Verify release gate non-destructively: `bash $FRACTAL_HOME/packages/fractal-intel-mcp/DEPLOY.sh --dry-run`
2. Apply atomically (with `cp -aL` symlink backup and `--ff-only` git advance): `bash $FRACTAL_HOME/packages/fractal-intel-mcp/DEPLOY.sh --apply`
3. Confirm post-deploy SHA-256 + live CLI/runtime health: `bash $FRACTAL_HOME/packages/fractal-intel-mcp/DEPLOY.sh --verify`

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
