# FASB v2.0 Thanatos Codebase Audit Report

- **Target:** `$FRACTAL_HOME/packages/fractal-intel-mcp`
- **Specification:** `$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md`
- **Files Scanned:** `12` | **Graph Nodes:** `12` | **Import Edges:** `34` | **Ripwire Symbols:** `177`
- **Stage-1 SOPK Triage:** `RED_FLAG=0`, `WARNING=3`, `CLEAN=6`
- **Persistent ACP Telemetry (`opencode acp`):** `sessionsOpened=2`, `shardsProcessed=1`, `stage0DistillTurns=1`, `stage2ShardReviewTurns=2`, `persistentSessionReuses=1`
- **ACP Session Lineage:** `stage0SessionId=ses_d5c5e2822ffeZejrRGK0gr5Uhi` | `stage2SessionIds=["ses_d5c5e2822ffeZejrRGK0gr5Uhi","ses_d5c5b99ebffe76o8zk9sSRq00Z"]` | `allSessionIds=["ses_d5c5e2822ffeZejrRGK0gr5Uhi","ses_d5c5b99ebffe76o8zk9sSRq00Z"]`
- **FcpDag Cycle Check:** `cycleDetected=false`

## Executive Thanatos Code-Review Narrative

- **Shard Review 1:** Audited src/rg_ripwire_bridge.ts, src/runtime_layers.ts, src/substrate_health.ts, and src/tool_validator.ts against BUILD-MPSE-01 and the --spec blueprint. The Effect-TS tool router, semaphore/audit-capacity wiring, read-only path guards, and ripwire FcpDag integration are structurally sound, but two executed code paths contradict explicit requirements: rg stdout is JSON-parsed before any raw NUL-byte filtering, and the fia_engine health probe accepts parity drift up to 1e-6 instead of the mandated 1e-9 tolerance.
- **Shard Review 2:** Audited the shard's MCP stdio server, contracts, canon reader, WAL job store, brain job supervisor, FAC SDK bridge, FTA/FIA bridge, and output firewall against the blueprint and BUILD-MPSE-01. FD-1 isolation, WAL ordering, read-only canon access, and fail-closed YAML/output guards appear structurally sound. The FAC golden-24 tri-parity gate contains a real semantic gap because it never checks fac-effect against fac-py directly.

## Stage-2 Disk-Verified Atomic Findings

| Bug ID | Category | Hard Veto | Disk Location | Quote SHA-256 |
| :--- | :--- | :--- | :--- | :--- |
| BUG-0001 | `MISSING_VALID_MASK` | `DEGENERATE_AXIS_VARIANCE` | `src/runtime_layers.ts:70-71` | `d38ca542c8b7` |
| BUG-0002 | `SEMANTIC_SPEC_BETRAYAL` | `SCHEMA_MISMATCH` | `src/fac_sdk_bridge.ts:287-297` | `7ef8b024e484` |
| BUG-0003 | `SEMANTIC_SPEC_BETRAYAL` | `SCHEMA_MISMATCH` | `src/rg_ripwire_bridge.ts:92-94` | `f050f1aba733` |
| BUG-0004 | `SEMANTIC_SPEC_BETRAYAL` | `SCHEMA_MISMATCH` | `src/substrate_health.ts:171-171` | `e4cd694bf913` |

### Per-Defect Aether Agent Diagnosis & Remediation Summary

#### BUG-0001 · `MISSING_VALID_MASK` (`CRITICAL` · `DEGENERATE_AXIS_VARIANCE`) — `src/runtime_layers.ts:70-71` (`packAuditPlanes`)
- **Aether Agent Notes:** Line src/runtime_layers.ts:70 inside 'packAuditPlanes' silently substitutes 0.0 for missing/null/None/NaN tensor inputs without tracking an explicit ValidMask (valid=false). Downstream cross-attention and variance math cannot distinguish genuine zero measurements from absent data, corrupting scoring across h1=1/h2=0/h3=0 downstream hops.
- **Callers & Blast:** Callers=["src/mcp_server.ts:14"] | Hops=`h1=1, h2=0, h3=0`
- **Required Fix Invariant:** Propagate explicit boolean ValidMask (valid=false for null/NaN) via @fac/core makeFacPlaneTensor4x6 instead of infilling 0.0.

#### BUG-0002 · `SEMANTIC_SPEC_BETRAYAL` (`HIGH` · `SCHEMA_MISMATCH`) — `src/fac_sdk_bridge.ts:287-297` (`runFacGolden24Parity`)
- **Aether Agent Notes:** The golden-24 tri-parity gate compares each non-reference runtime only against fac-ts and never compares fac-effect with fac-py. With fac-ts=0, fac-effect=+0.8e-9, and fac-py=-0.8e-9, the code records parity_max_diff=0.8e-9 and ok=true even though fac-effect and fac-py differ by 1.6e-9; the same omission exists for score and probability comparisons. Callers of fi_fac_query(mode='parity') therefore receive a false tri-parity assurance and FI_MCP_FAC_PARITY_DRIFT is not raised when true pairwise drift exceeds the 1e-9 tolerance.
- **Callers & Blast:** Callers=["src/fac_sdk_bridge.ts:324::runFacQuery","src/substrate_health.ts:63::check"] | Hops=`h1=2, h2=1, h3=0`
- **Required Fix Invariant:** Evaluate all three runtime pairs for score and probabilities before setting ok = maxDiff <= FAC_PARITY_TOLERANCE.

#### BUG-0003 · `SEMANTIC_SPEC_BETRAYAL` (`HIGH` · `SCHEMA_MISMATCH`) — `src/rg_ripwire_bridge.ts:92-94` (`runRgSearch`)
- **Aether Agent Notes:** BUILD-MPSE-01 requires rg_ripwire_bridge.ts to filter raw NUL bytes (\x00) before JSON parsing, but runRgSearch feeds every raw rg output line straight into JSON.parse at line 94 and only checks for NUL after decoding lineText at line 109. If rg stdout contains a raw NUL byte, JSON.parse throws an uncaught SyntaxError that propagates out of runRgSearch and surfaces as FI_MCP_INTERNAL_ERROR instead of recording the file in binary_files_skipped and continuing. Every fi_rg_search call over binary/NUL-containing output is impacted.
- **Callers & Blast:** Callers=["src/runtime_layers.ts:43::executeToolInner"] | Hops=`h1=1, h2=1, h3=0`
- **Required Fix Invariant:** For every rawLine, check rawLine.includes("\0") before JSON.parse and skip/add to binary_files_skipped without attempting to parse it.

#### BUG-0004 · `SEMANTIC_SPEC_BETRAYAL` (`HIGH` · `SCHEMA_MISMATCH`) — `src/substrate_health.ts:171-171` (`SubstrateHealthMonitor.check`)
- **Aether Agent Notes:** BUILD-MPSE-01 and the spec's FAC_PARITY_TOLERANCE require parity drift <= 1e-9, but the fia_engine parity-check probe treats maxAbsDiff <= 1e-6 as healthy, loosening the bound by three orders of magnitude. A parity regression such as 5e-7 is 500x above the allowed tolerance yet fi_substrate_health reports the substrate healthy, producing a fail-open false green instead of FI_MCP_SUBSTRATE_DEGRADED. Callers relying on fi_substrate_health as the positive-control gate are impacted.
- **Callers & Blast:** Callers=["src/runtime_layers.ts:23"] | Hops=`h1=1, h2=1, h3=0`
- **Required Fix Invariant:** fia_engine parity probe must set ok only when typeof doc.maxAbsDiff === "number" && doc.maxAbsDiff <= 1e-9.


<!-- PASS2_FCP_START -->
## Pass-2 Phase-2 FCP Matrix & Blast Verdict

- **Verdict Status:** `SHIP_BLOCKED`
- **DecisionMatrix Score:** `-Infinity`
- **Hard Vetoes:** `["DEGENERATE_AXIS_VARIANCE","SCHEMA_MISMATCH"]`
- **BM-TCA Top Archetype (272w):** `FAC-AX-01` (`maxRisk=1.0000`)
- **Active Tensor Planes:** `[0,1,2]`
- **ValidMask:** `[[true,true,true,true,true,true],[true,true,true,true,true,true],[true,true,true,true,true,true],[false,false,false,false,false,false]]`
- **3-Hop Blast Summary:** `h1=2, h2=9, h3=0, totalImpacted=11`
- **Escalated Cells (Layer 2B):** `[]`
- **Final Persistent ACP Telemetry:** `sessionsOpened=2, stage0Turns=1, stage2Turns=2, escalationTurns=0, persistentReuses=1, stage0SessionId=ses_d5c5e2822ffeZejrRGK0gr5Uhi`
<!-- PASS2_FCP_END -->
