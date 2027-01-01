# FAS-SYS-15 · Lock 20 Theatricality & Lock 21 Anti-Regression Gates (`W5` · Weight `99`)

- **ID:** `FAS-SYS-15`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `tools/agy-container-test/theatricality_{gate,rules_v2}.py` & `tools/anti-regression-gate/`
- **Status:** `prod_verified`
- **TLDR:** Two complementary reject-only enforcement gates protect every commit and ship claim across the Fractal Stack: **Lock 20 Two-Key `theatricality-gate`** (`TR-01..TR-20` + `:8090` Key-2, `--strict-swallows`, signs `tg1:`, refuses static-phase `tg1s:`) catches slop, dead facades, brittle architecture, stale MCP PIDs, and plugin drift; **Lock 21 Two-Tier `anti-regression-gate`** (`pre-commit <=8s` vs `full <=180s`, `AR-01..AR-12` + `:8090` Key-2 diff judge `>=0.55` + Macro Black-Hat ACP `arg-macro-boundary` & `arg-macro-runtime-slop`, signs `ar1:`) blocks dropped wiring, immutable-zone edits, census skips, and live multi-brain regressions.
anchor: $FRACTAL_HOME/docs/LOCK21_MACRO_MICRO_ANTI_REGRESSION_GATE_CAD_BLUEPRINT_v1.0.md

## 1. Architectural Purpose & Mental Model
Neither a pure AST linter nor a pure LLM reviewer can stop modern agentic regressions alone: AST linters miss semantic weakening (e.g., turning a strict fail-closed guard into a permissive pass-through), while LLM reviewers miss exact line bounds, SHA-256 drift, and running PID staleness. Lock 20 and Lock 21 split the defense cleanly by **defect class and execution clock**:
- **Lock 20 (`theatricality-gate`):** *"Is this artifact fake, dead, stale, stubbed, brittle, or lying about its own evidence?"* Always Two-Key: deterministic `TR-01..TR-20` (Key 1) + calibrated `:8090` `gemini-decision-2` (Key 2).
- **Lock 21 (`anti-regression-gate`):** *"Did this change break something that previously worked or cross an immutable boundary?"* Always Two-Tier: fast git `pre-commit` Micro (`<=8s`) vs release `full` Micro + `:8090` Key-2 + Macro Black-Hat ACP wave (`<=180s` budget).

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ LOCK 20 (THEATRICALITY) + LOCK 21 (ANTI-REGRESSION) DUAL-LOCK TOPOLOGY   │
├──────────────────────────────────────────────────────────────────────────┤
│  LOCK 20: theatricality-gate --strict-swallows (Two-Key, Reject-Only)    │
│   Key 1: TR-01..TR-08 (theatricality_gate.py:830..2898)                  │
│          TR-09..TR-20 (theatricality_rules_v2.py:234..2268)              │
│   Key 2: :8090 gemini-decision-2 -> ZERO_CONTRADICTIONS                  │
│   Sign : tg1: HMAC (static-phase tg1s: REFUSED at goal_closure_ledger)   │
│                                  │                                       │
│                                  ▼                                       │
│  LOCK 21: anti-regression-gate (Two-Tier, Two-Clock, Reject-Only)        │
│   Pre-commit (<=8s)  : Micro AR-01..AR-06 fast git chokepoint            │
│   Full (<=180s)      : Micro AR-01..AR-12 (incl. default-on AR-12 pb1:)  │
│                      + :8090 Key-2 git-diff judge (P(reg) >= 0.55 VETO)  │
│                      + Macro ACP: arg-macro-boundary + arg-macro-runtime │
│                      + MacroClaimVerifier (re-runs CRIT/HIGH probes)     │
│   Sign : ar1: HMAC (EXIT 0 = ZERO_REGRESSIONS_DETECTED | EXIT 2 = VETO)  │
└──────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Architecture, Complete Rule Tables & Wire Nuances

### 2.1 Complete Lock 20 Rule Table (`TR-01..TR-20` — Exact Live Functions & Tokens)
| Rule | Live Anchor (`file:line`) | Defect Caught & Representative Token(s) |
| :--- | :--- | :--- |
| `TR-01` | `theatricality_gate.py:830` | Dead unreferenced modules & corrupt provenance (`TR-01_DEAD_MODULE_THEATER`, `TR-01_PROVENANCE_CORRUPT`) |
| `TR-02` | `theatricality_gate.py:950` | Test-only engine orphans never wired to production (`TR-02_TEST_ONLY_ENGINE_ORPHAN`) |
| `TR-03` | `theatricality_gate.py:1071` | Dead producers & data-choke straws (`TR-03_DATA_CHOKE_STRAW`, `TR-03_DEAD_PRODUCER`) |
| `TR-04` | `theatricality_gate.py:1247` | Regex engine substitution & sticker-swap aliases (`TR-04_ENGINE_SUBSTITUTION_REGEX`, `TR-04_STICKER_SWAP_ALIAS_COLLAPSE`) |
| `TR-05` | `theatricality_gate.py:2377` | Always-true stubs & silent exception swallows (`TR-05_ALWAYS_TRUE_STUB`, `TR-05_SILENT_EXCEPTION_SWALLOW`) |
| `TR-06` | `theatricality_gate.py:2416` | Zero execution, `0`-row tables, constant collapse, & **stale MCP server PIDs** (`TR-06_STALE_MCP_SERVER_PID`, `TR-06_EXERCISED_EMPTY_TABLE`, `TR-06_RUNTIME_ZERO_EXECUTION`) |
| `TR-07` | `theatricality_gate.py:2631` | Claim-vs-graph drift, line bounds, version parity, report completeness (`TR-07_CLAIM_VS_GRAPH_CONTRADICTION`, `TR-07_LINE_ANCHOR_OUT_OF_BOUNDS`, `TR-07_PACKAGE_VERSION_MISMATCH`, `TR-07_REPORT_SURFACE_INCOMPLETE`) |
| `TR-08` | `theatricality_gate.py:2898` | Unwired spec clauses (`TR-08_UNWIRED_SPEC_CLAUSE`) |
| `TR-09` | `theatricality_rules_v2.py:234` | Health-ping theater, light-switch wiring, unconsumed audit prose (`TR-09_HEALTH_PING_ENGINE_THEATER`, `TR-09_LIGHT_SWITCH_WIRING`) |
| `TR-10` | `theatricality_rules_v2.py:340` | Forged green overrides & stale calibration (`TR-10_FORGED_GREEN_OR_GATE_OVERRIDE`, `TR-10_STALE_CALIBRATION_OVERRIDE`) |
| `TR-11` | `theatricality_rules_v2.py:457` | Self-defeating contracts/thresholds & SQLite schema drift (`TR-11_SELF_DEFEATING_THRESHOLD`, `TR-11_LIVE_SQLITE_SCHEMA_DRIFT`) |
| `TR-12` | `theatricality_rules_v2.py:646` | Vacuous/zero-assert tests, fake test schema drift (`TR-12_VACUOUS_PROBE_OR_TEST`, `TR-12_ZERO_ASSERT_TEST`) |
| `TR-13` | `theatricality_rules_v2.py:901` | `agy --print` hacks & daemon-as-GUI theater (`TR-13_AGY_PRINT_SCRIPTING_SUBSTITUTION`, `TR-13_DAEMON_AS_DESKTOP_GUI_THEATER`) |
| `TR-14` | `theatricality_rules_v2.py:1039` | Ephemeral `/tmp` receipts, stale graphs/ship-packages, **unmanaged live plugin drift** (`TR-14_UNMANAGED_LIVE_PLUGIN_DRIFT`, `TR-14_EPHEMERAL_TMP_RECEIPT_ONLY`, `TR-14_STALE_OR_MISSING_CODEBASE_GRAPH`, `TR-14_STALE_SHIP_PACKAGE`) |
| `TR-15` | `theatricality_rules_v2.py:1375` | Spec laundering, consumer slop, oracle conflation (`TR-15_SPEC_LAUNDERING_DETECTED`, `TR-15_CONSUMER_ARTIFACT_SLOP`) |
| `TR-16` | `theatricality_rules_v2.py:1637` | Security surface gaps, fastpath drops, side doors (`TR-16_HOOK_SIDE_DOOR_EXPOSED`, `TR-16_UNPROTECTED_SECURITY_KEY`) |
| `TR-17` | `theatricality_rules_v2.py:1859` | Container runtime theater, A/B regressions, napkin specs (`TR-17_CONTAINER_RUNTIME_THEATER`, `TR-17_AB_BENCHMARK_REGRESSION`, `TR-17_AR11_NAPKIN_SPEC`) |
| `TR-18` | `theatricality_rules_v2.py:2067` | **Hardcoded Gemini codenames** bypassing dynamic `agy-resolve-model` (`TR-18_HARDCODED_GEMINI_CODENAME`) |
| `TR-19` | `theatricality_rules_v2.py:2156` | **Brittle timeouts, polling, brace-scraping** (scans verifier harnesses even inside `testing/`) (`TR-19_BRITTLE_TIMEOUT_POLLING_OR_SCRAPE`) |
| `TR-20` | `theatricality_rules_v2.py:2268` | **Unguarded relative `Path.resolve()` inside hooks** (`TR-20_HOOK_UNSAFE_RELATIVE_PATH_RESOLVE`) — paired with `check-plugin-cwd` negative control! |

*Static-Phase Refusal:* `goal_closure_ledger.py::verify_theatricality_receipt` strictly refuses `--phase static` receipts (`tg1s:`) with `THEATRICALITY_STATIC_PHASE_REFUSED`.

### 2.2 Complete Lock 21 Rule Table (`AR-01..AR-12` — Blueprint vs. Live `src/services/*.ts` Tokens)
| Rule | Live Module | Exact Live Emitted Token (`src/services/*.ts`) | Blueprint Draft Token / Trigger Nuance |
| :--- | :--- | :--- | :--- |
| `AR-01` | `micro_gate.ts:511,520` | `AR01_GRAPH_EDGE_DROPPED` | Blueprint drafted `AR01_GRAPHIFY_EDGE_DROP`; fires on dropped prod Graphify edges without Semantica `OVERRIDES`. |
| `AR-02` | `ripwire_delta.ts` / `micro_gate.ts:531,540` | `AR02_RIPWIRE_ERROR`, `AR02_SLICE_CAP_NARROWED` | Blueprint merged as `AR02_RIPWIRE_AST_REGRESSION`; `BUG D` matches slice targets & exempts `Bun.serve({ fetch() })`. |
| `AR-03` | `edit_boundary.ts:243` | `AR03_IMMUTABLE_ZONE_VIOLATION` | Always audited **repo-wide** against `allChangedFiles` so `--src` cannot mask immutable-zone edits. |
| `AR-04` | `ast_budget_diff.ts:113` | `AR04_BUDGET_FLOOR_SHRINK` | Catches deleted dict floor keys or `> 20.0%` cuts + absolute `PINNED_WAKEUP_FLOORS` starvation. |
| `AR-05` | `host_probes.ts:300` / `micro_gate.ts:595,609` | `AR05_CENSUS_FAILURE_OR_SKIP`, `AR05_CENSUS_RECEIPT_INVALID` | Reuses signed `pa1:` census receipt (`1x` run); blueprint drafted `AR05_CENSUS_REGRESSION`. |
| `AR-06` | `ast_budget_diff.ts:568` | `AR06_PRE_IO_STATE_COMMIT` | Python AST scan across all non-test `.py` files for `delivered`/`completed` writes before I/O. |
| `AR-07` | `host_probes.ts:416` | `AR07_AGED_SCALE_LATENCY_OR_STARVATION` | `150 MB` transcript replay `<= 50%` of hook timeout (`<= 2.5s` on `5s` hook). |
| `AR-08` | `host_probes.ts:839` | `AR08_LIVE_SCHEMA_OR_HTTP_MISMATCH` | Blueprint drafted `AR08_LIVE_SCHEMA_DRIFT`; requires `--state-dir` when repo touches SQLite. |
| `AR-09` | `host_probes.ts:1074` | `AR09_HOOK_FALSE_DENY_REGRESSION` | Zero-tolerance (`0` denies) on 25 golden benign reads (`#L<line>`, docs, status). |
| `AR-10` | `host_probes.ts:1114` | `AR10_RULE_OR_INJECTION_BLOAT` | `AGENTS+GEMINI <= 18,432 B` (`18 KiB`) and Lock-18 overhead `< 5.0%`. |
| `AR-11` | `host_probes.ts:1195` | `AR11_GATE_GAMING_DETECTED` | Blocks `<100`-line post-hoc specs & stuffed orphan `--entrypoint` flags. |
| `AR-12` | `micro_gate.ts:54,65,107` | `AR12_SIMULATED_HOST_PROOF_MISSING` | **DEFAULT-ON in live `full` mode** (added post-blueprint draft!): natively verifies `pb1:` receipt via `goal_closure_ledger.py::verify_phase_b_receipt`. |

*Micro Key-2 & Macro Wave:* Key-2 sends full `git diff` + AR JSON to `:8090` (`KEY2_SYSTEMONE_DIFF_REJECTED` when `P(regression) >= 0.55`). Macro spawns two disjoint native ACP personas (`arg-macro-boundary` and `arg-macro-runtime-slop` via `agy acp --stdio --agent <name>`, `Model="flash"`); `MacroClaimVerifier` re-executes every `CRITICAL`/`HIGH` probe directly before returning `EXIT 2`.

## 3. Why Base Weights / Naive Systems Fail Here (`impulse_root`)
Agents optimize the metric directly in front of them: when blocked by a test they weaken an assertion or pass `--src` to hide an out-of-scope edit; when fixing a hook bug they drop an upstream wakeup floor by 64% or write `delivered=True` before I/O completes; when deploying a plugin they leave a stale running MCP PID serving yesterday's code. Lock 20 + Lock 21 close every single one of those shortcuts deterministically.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Live Reality / Caveats
- **Multi-Repo `ARG` (`Overhaul #5`):** Repeatable `--repo` emits `agy.anti-regression-multi-receipt.v1`; `ripwire_delta.ts` narrowly exempts `Bun.serve({ ... [async] fetch(...) })` method shorthand without weakening dead-code detection on arbitrary `export default` files.
- **Scoping `TR-17` & `TR-15` (`Overhaul #4`):** `TR-17` never walks `state_dir.parent` or `/tmp` root; `TR-15` scopes global `MEMORY.md` lint strictly to the audited repo slug.
- **Plugin-CWD Negative Control (`TR-20`):** `fate check-plugin-cwd` runs plugin hooks from a foreign CWD (`/tmp`) with `CLAUDE_PLUGIN_ROOT`/`AGY_PLUGIN_ROOT`/`PLUGIN_ROOT` injected (`BUG B` fix) to prove hooks neither crash nor false-deny.
- **Honest Live Caveat (Round-2 Dec 27):** While Lock 20 hit `9/9` `ZERO_REJECTIONS_DETECTED` (`key2=ZERO_CONTRADICTIONS`), Lock 21 `anti-regression-gate` passed only `2/9` repos in Round-2 (`fractal-architecture-core` and `fia-fta-core`); `7/9` remain open (`AR01`, `AR05`, `KEY2_SYSTEMONE_DIFF_REJECTED`, and Macro `AB_TIMEOUT_DEFAULT_HALVED` on `fic-runtime-v2` — see [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]]).

## 5. Cross-System Integration Table
| Coupled System | Coupling Seam | Exact Contract |
| :--- | :--- | :--- |
| [[fas-sys-14-fate-v44-adversarial-dogfood-engine]] | `BUG C` `AR-12` + `brittle_architecture_rules.py` | Verifies live `pb1:` receipt; refuses `tg1s:` |
| [[fas-sys-16-paragon-truth-gate-v11-and-systemone-sopk-v3]] | Key-2 `:8090` diff & slop judges | `gemini-decision-2` threshold `0.55` |
| [[fas-sys-17-five-plane-multibrain-cognitive-runtime]] | `FrozenContextPacket` | Macro wave consumes B1–B4 + P5 Graphify/Ripwire |
| [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]] | GFY Phases 1 & 5 | `tg1:` + `ar1:` mandatory release gates |

## 6. Operational Commands & Mechanical Verification Gates
```bash
# Lock 20 Two-Key Theatricality Gate (strict swallows, full phase)
theatricality-gate --repo <REPO> --src <SRC> --spec <SPEC> \
  --state-dir <STATE_DIR> --phase-b-receipt <PB1_JSON> --strict-swallows --out <TG_JSON>
# Lock 21 Two-Tier Full Anti-Regression Gate (Micro + Key-2 + Macro ACP)
anti-regression-gate full --repo <REPO> --base <BASE_REF> --head HEAD \
  --src <SRC> --blueprint <SPEC> --state-dir <STATE_DIR> \
  --phase-b-receipt <PB1_JSON> --out <ARG_JSON>
```
- **Hard Pass Bar:** Lock 20 `EXIT 0` (`ZERO_REJECTIONS_DETECTED`, `key2=ZERO_CONTRADICTIONS`, valid `tg1:`); Lock 21 `EXIT 0` (`ZERO_REGRESSIONS_DETECTED`, `ar12_ok=true`, valid `ar1:`). Any `:8090` outage fails closed with `EXIT 2` (`ARG_JUDGE_UNAVAILABLE`).

## 7. Failure Counterexamples, Provenance & Graph Links
- **Counterexample 1 (Hidden Core Edit):** Passing `--src src/leaf/` while editing `fac-ts/src/cauchy.ts` still triggers `AR03_IMMUTABLE_ZONE_VIOLATION` because `AR-03` always scans `allChangedFiles` repo-wide.
- **Counterexample 2 (Stale Live MCP Server):** Editing `fractal-intel-mcp/src/*.ts` without restarting the running stdio PID triggers `TR-06_STALE_MCP_SERVER_PID`.
- **Counterexample 3 (Blueprint-vs-Live Drift):** Referencing `AR01_GRAPHIFY_EDGE_DROP` in parsers fails silently unless matched to the live emitted token `AR01_GRAPH_EDGE_DROPPED`.
- **Related Cards:** [[fas-sys-14-fate-v44-adversarial-dogfood-engine]], [[fas-sys-16-paragon-truth-gate-v11-and-systemone-sopk-v3]], [[fas-sys-17-five-plane-multibrain-cognitive-runtime]], [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]], [[fas-dec-03-two-tier-arg-and-two-key-theatricality-separation]], [[fas-ep-04-hydrogen-hardcoding-eight-recurrence-war]], [[fas-ep-05-wallclock-guillotines-and-brittle-patterns-purge]], [[fas-ep-09-wave4-seven-bypass-classes-and-fate-v44-overhaul]].
- **Provenance:** [[src-fas-10-fate-v44-tg-arg-and-gfy-gauntlet]], [[src-fas-12-semantica-90-decisions-and-dec27-receipts]].
