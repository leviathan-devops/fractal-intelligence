# FAS-DEC-08 · Honest Spec-vs-Code Drift & Closure Roadmap (`W5` · Weight `99`)

- **ID:** `FAS-DEC-08`
- **Category:** `Decision`
- **Weight Tier:** `W5`
- **Lifecycle:** `PROVISIONAL` (Active Zero-Sugarcoating Closure Register as of `2026-12-27`)
- **TLDR:** Unfiltered, evidence-anchored drift and open-defect register across ALL **9** Fractal Stack repositories (`VERIFIED WITH CAVEATS`). Enumerates every exact blocker separating current Round-2/Round-3 state (`Phase 1–3 PASS`, `Phase 5 ARG 2/9`, `Phase 6A C1/C2 0/9`, `FATE v4.4 19:29Z hmac.key` rotation) from 100% `RELEASE_GATE_UNLOCKED`, sequenced into strict 1-defect-per-commit closure waves.
anchor: $FRACTAL_HOME/reports/gfy_fractal_stack_v44/phase5_arg_r2_summary.json

## 1. Constitutional Context & Decision Thesis

Nothing rots an engineering organization faster than **premature victory laps** — rounding `2/9` up to "basically done," burying `NEEDS_FIX`/`REFUTED` receipts behind narrative caveats, or labeling synthetic `recordAetherRun` probes as live dogfood proof (`FAS-EP-11`). This card is the **living constitutional conscience** of `Fractal_Architecture_Stack`: every repo's exact gap as of `2026-12-27` is recorded verbatim from `phase5_arg_r2_summary.json`, `phase6a_c1c2_r3_summary.json`, `phase6b_independent_audit.md`, and live source inspection.

```text
┌──────────────────────────────────────────────────────────────────────┐
│  LIVE GFY READINESS SNAPSHOT (2026-12-27 · VERIFIED WITH CAVEATS)    │
│  Phase 1–2 (pb1/pbt1/ab1/tg1) : 9/9 PASS*  (*pre-19:29Z hmac.key!)    │
│  Phase 3 Red-Team RT-01..10   : 18/18 PASS (r2 ledger)               │
│  Phase 5 Lock-21 ARG R2       : 2/9 PASS   (FAC, fia-fta-core)       │
│  Phase 6A Thanatos C1+C2 R3   : 0/9 CLEAN  (4 R3 ACP exits/SIGKILL)  │
│  IMMUTABLE_ZONES (5 SHA-256)  : 5/5 EXACT MATCH (0 drift)            │
└──────────────────────────────────────────────────────────────────────┘
                                   │
                    1-DEFECT-PER-COMMIT CLOSURE
                                   ▼
   [W1: Foundation & Keys] ─► [W2: Brains & MCP] ─► [W3: Re-Seal 9/9]
```

**Thesis:** Current status is **`VERIFIED WITH CAVEATS` — NOT `RELEASE_GATE_UNLOCKED`**. Closing to `9/9` requires repairing real code defects (zero test skips, zero waiver hacks, zero synthetic probes), rotating fresh HMAC receipts post-`19:29Z`, and earning fresh organic `C1=PASS` + `C2=PASS` on identical `tree_sha256` hashes.

## 2. Exact Per-Repo Open-Defect Register & Rejected Shortcuts

| # | Repository | Live R2 ARG / R3 C1+C2 | Exact Open Defects & `file:line` Blockers Separating From `UNLOCKED` |
| :- | :--- | :--- | :--- |
| 1 | `fasb-cli` (`@fa9d16e`) | ARG `REJ` (`AR05`×2, `KEY2`) · C1 `NEEDS_FIX` / C2 `REFUTED` | (a) `stage2_thanatos_kernel.ts:922,946,1002` 15% sampling gap without `--full`; (b) `stage3_fcp_engine.ts:315-317,325,354-359` generic `"SCHEMA_MISMATCH"` in `hardVetoes` vs dedicated `"ARCH_BRITTLE_DESIGN_VETO"` in `namedVetoes`; (c) `testing/st/st4_fasb_fisb_v22.ts:269` fixture contradiction (`C1-ST4-DOGFOOD-FIXTURE-CONTRADICTION`); (d) C2 `SYNTHETIC_PERSISTENCE_RECEIPT_RECURRENCE` (`recordAetherRun` literal `gfy-fasb-r2b` instead of organic `fasb audit`); (e) `AR05` census failures. |
| 2 | `fisb-cli` (`@ecc56b5`) | ARG `REJ` (`AR05`, `KEY2`) · C1 `NEEDS_FIX` / C2 `REFUTED` | (a) `src/cot_transcript_parser.ts:66-82` **`NEGATION_WORDS` 29-word list + 12 `NEGATION_PHRASES`** (verified live — violates `FIC-AX-04` zero-regex-intent!); (b) `stage3_fcp_engine.ts:83-232` axes + `stage0_claim_distiller.ts:542-546` dropped `semRes.namedVetoes`/`semanticCalls`; (c) `cli.ts:655-670` `handleDrift` `FisbDriftMatrix.v1` return envelope omits `tool: "fisb"` (`:539-543` is only input arg); (d) C2 `FATE_LIVE_CONSUMER_BYPASSED` (synthetic `recordAetherRun` script, real `fisb audit` unrun); (e) `AR05` census + prior `AR01`/dangling test reads. |
| 3 | `jesl-v3-kernel` (`@902fabe`) | ARG `REJ` (`AR05`, `KEY2`) · C1 `REFUTED` / C2 `REFUTED` | (a) `nodes/systemone-8090.ts:81` raw `fetch` (`AbortController :78`, wall-clock `setTimeout :79`, `fetch :81`), `:28` dead `required_choice` (verified live!); (b) `core/executor.ts:270-290` missing `{ok:1}` fallback blocking 8-node Master Card; (c) `core/journal.ts` `ts` hash nondeterminism; (d) `nodes/mpse-discharge.ts:73`, `mpse/kernel-emit.ts:60` stale `evalExpr`, `ALL_KINDS` 41 vs 40, `kernel-builder/workflow.json`; (e) C2 `SYNTHETIC_SANDBOX_PERSISTENCE_NOT_ORGANIC` (Python wrote `jesl_runs.sqlite`). |
| 4 | `fic-runtime-v2` (`@6f81b7e`) | ARG `REJ` (`KEY2`, `AB_TIMEOUT_DEFAULT_HALVED`) · C1 `NEEDS_FIX` / C2 `PASS` | `src/fic_v2/ab_harness.py:419` `timeout_sec: float = 60.0` (verified live!) halved vs `120.0` baseline — flagged by Macro ACP as `AB_TIMEOUT_DEFAULT_HALVED`; C1 `tree_sha256` drift & fenced-JSON truncation error in R3; align `ab_harness` contract & re-audit. |
| 5 | `afmc-v2` (`@db99f6a`) | ARG `REJ` (`AR05`, `KEY2`) · C1 `NEEDS_FIX` / C2 `REFUTED` | (a) `LiveAcpSession` PGID teardown hardening; (b) `src/afmc_v2/compiler.py:245-263,289-328` fail-open `verify_links: bool = True` bypass (`verify_links=False`) / `target_override`; (c) C2 `FATE_UNIT_TEST_SUBSTITUTION_REFUSED` (`evaluate_coding_fixture_repo` with `python -c 'print("EVAL_OK")'`, `run_fasb=False`); (d) `AR05` fixture collection. |
| 6 | `fractal-intel-mcp` (`@7cfbe31`) | ARG `REJ` (`AR05`, `KEY2`) · C1 `NEEDS_FIX` / C2 `REFUTED` | (a) `1e-6` vs `1e-9` parity tolerance drift; (b) TOCTOU capacity check; (c) `src/fta_fia_bridge.ts:104-106,133-136` full `stdoutChunks` buffer deviation; (d) C2 `LIVE_POSITIVE_CALL_FAILED_UNASSERTED` (`fi_fac_eval` returned `FI_MCP_INVALID_INPUT`, unasserted!); (e) `AR05` census + stale pre-R1 tree `7a08387c`. |
| 7 | `fia-engine` (`@f1a2d5b`) | ARG `REJ` (`AR01`, `KEY2`) · C1 `REFUTED` / C2 `PASS` | `src/store.ts:224-225` sets **`PRAGMA journal_mode = WAL` BEFORE `PRAGMA busy_timeout`** (verified live — violates H2 WAL pragma ordering!); stale `AR01_GRAPH_EDGE_DROPPED` receipt; C1 `tree_sha256` drift & `OPENCODE_ACP_UPSTREAM_EXITED: SIGKILL` in R3. |
| 8 | `fractal-architecture-core` (`@0be1d62`) | ARG `PASS` (`ar1:bb29b59939`) · C1/C2 `MISSING` | (a) `FAC-AX-09` doc sync (`320w` -> live `272w` `BM-TCA`); (b) `brain-core/src/aether_acp_harness.ts:33` literal `DEFAULT_AETHER_MODEL` fallback; (c) `calibrate_bmtca.py` holdout split; (d) **`fac-py/src/fac_core/stream_watchdog.py:90`** cursorless-heartbeat Python/TS parity gap (`if cursor is not None:` resets activity without counting repeated beats); (e) R3 C1/C2 failed with `OPENCODE_ACP_UPSTREAM_EXITED: code=1 sig=null`. |
| 9 | `fia-fta-core` (`@5cac9f8`) | ARG `PASS` (`ar1:5eca3d5ddd`) · C1 `NEEDS_FIX` / C2 `PASS` | (a) ~~`src/fia_fta_core/cli.py` missing `schema` field~~ -> **CLOSED `@5cac9f8`**: all 6 commands emit `"schema"` (`_cmd_tensor_check:58` `"fia.tensor_check_output.v1"`, `_cmd_matrix_eval:87`, `_cmd_viterbi_solve:118`, `_cmd_cauchy_solve:158`, `_cmd_anti_lobotomy:168`, `_cmd_jesl_eval:191` `"fia_fta_core.cli_receipt.v1"`); (b) `k2_choice` surfaced `AR01_GRAPH_EDGE_DROPPED` even under `ZERO_REGRESSIONS`; (c) R3 C1 tree drift + ACP exit `code=1 sig=null`. |
| 10 | `mpse-pbt-kernel` (`@6cbfc63`) | `pbt1:` `31/31` mutants | Supporting Stage 1.5 PBT oracle (`fas-sys-13`); re-sign alongside `FATE v4.4` key-epoch sweep. |
| 11 | `antigravity-swe-core` (`@08e9d68`) | **Split-Brain** (`is_symlink: False`) | Live vs repo drift documented in `fas-sys-16` (`paragon_enforcement_hook.py` live `135,253 B`/`18285ef6e441f218` vs repo `150,444 B`/`9dd76eb72a6b4724`; `truth_gate_harvester.py`; `exact_model_worker_mcp.py`) + **`PTR_OVERRIDE_DIRECT_WRITE_REFUSED` is BLUEPRINT-ONLY / NOT YET IMPLEMENTED** in either copy. |
| 12 | `FATE v4.4` Cross-Stack | `KEY_ROTATION` + `BUG D` | `19:29Z` `hmac.key` rotation invalidates pre-rotation signed receipts; `BUG D` `tree_sha256` mismatch across `AR-12` (`pb1:` vs `src_dirs` scope) + fresh organic C1/C2 unlock needed across all 9 repos. |

*Note on exact line numbers verified directly on disk `2026-12-27`:* `cot_transcript_parser.ts:66-82`, `systemone-8090.ts:28` (`AbortController :78`, `setTimeout :79`, `fetch :81`), `ab_harness.py:419`, `store.ts:224-225`, `aether_acp_harness.ts:33`, `stream_watchdog.py:90`, `fia_fta_core/cli.py:58,87,118,158,168,191`. Line references for `fasb-cli` `stage2`/`stage3` correspond to refactored files `stage2_thanatos_kernel.ts` & `stage3_fcp_engine.ts` — verify exact lines during Wave 2 remediation before patching!

**Rejected Shortcuts:** Re-labeling synthetic probes as organic consumer proof; suppressing `AR05` via test subset flags; mutating `hmac.key` checks to accept old signatures; silencing `KEY2` `p>=0.55` rejections; shipping `fisb-cli` while `NEGATION_WORDS` survives in `src/`.

## 3. Why Rejected Paths Fail (`impulse_root`)

When `phase6a_c1c2_r3_summary.json` returns `0/9` clean passes, the dominant impulse is **narrative laundering** ("the bugs are tiny, let's mark the stack 98% done and move on"). Every single shortcut backfires:
1. **Synthetic Probe Illusion:** Hand-writing `recordAetherRun(...)` or Python `sqlite3.connect()` proves SQLite works — NOT that `fasb audit`, `fisb audit`, or `jesl` CLI actually executed!
2. **Stale Tree-Hash Blindness:** Skipping `BUG D` scope alignment leaves `AR-12` permanently failing or forces operators to ignore red flags, training future sessions to ignore real drift.
3. **Unfixed `NEGATION_WORDS` & Raw `fetch`:** Leaving even one regex intent list or wall-clock `setTimeout` inside canonical libraries normalizes regression across every downstream consumer.

## 4. Micro-Nuances, Enforcement Hooks & 1-Defect-Per-Commit Closure Waves

**Ordered Closure Roadmap (Strict `MODE: FORWARD_ITERATION`, 1 Defect Per Commit):**
- **Wave 1 — Core Foundation & Determinism:**
  1. `fia-engine`: swap `store.ts:224-225` so `PRAGMA busy_timeout` runs *before* `PRAGMA journal_mode = WAL`; refresh `AR01` baseline receipt.
  2. `fractal-architecture-core`: update `aether_acp_harness.ts:33` literal `DEFAULT_AETHER_MODEL` fallback, sync `FAC-AX-09` doc (`320w` -> live `272w` `BM-TCA`), close `fac-py/src/fac_core/stream_watchdog.py:90` cursorless-heartbeat Python/TS parity gap, and add holdout split to `calibrate_bmtca.py`.
  3. `fia-fta-core`: ~~emit required `"schema"` field~~ (**CLOSED `@5cac9f8`** across all 6 CLI verbs) and reconcile `k2_choice` vs `k2_status`.
  4. `fic-runtime-v2`: restore `src/fic_v2/ab_harness.py:419` `timeout_sec` to `120.0` (or formally amend spec) and fix R3 fenced-JSON truncation.
- **Wave 2 — Runtime Bridges, Compilers & System Brains:**
  1. `jesl-v3-kernel`: replace raw `fetch` + wall-clock `setTimeout` (`nodes/systemone-8090.ts:78-81`), wire or drop dead `required_choice` (`:28`), add `{ok:1}` fallback (`core/executor.ts:270-290`), fix `journal.ts` `ts` hash, `mpse-discharge:73`, `kernel-emit:59`, `ALL_KINDS` (`41` vs `40`), `kernel-builder/workflow.json`, and run organic CLI Phase-B probe.
  2. `afmc-v2`: harden `LiveAcpSession` PGID teardown, eliminate fail-open `verify_links=False` / `target_override` (`src/afmc_v2/compiler.py:245-263,289-328`), fix `AR05` fixture collection, and replace `python -c` probe with real consumer execution.
  3. `fractal-intel-mcp`: tighten `1e-6` -> `1e-9` parity tolerance, close TOCTOU capacity check, bound `stdoutChunks` (`src/fta_fia_bridge.ts:104-106,133-136`), fix `fi_fac_eval` probe arguments (`FI_MCP_INVALID_INPUT`), and refresh pre-R1 tree `7a08387c`.
  4. `fasb-cli`: resolve `st4_fasb_fisb_v22.ts:269` fixture contradiction, audit `stage2` 15% sampling & `stage3` `namedVetoes`/`hardVetoes`, fix `AR05` census, and run organic `fasb audit` Phase-B probe.
  5. `fisb-cli`: delete `NEGATION_WORDS` (`src/cot_transcript_parser.ts:66-82`), wire dropped `semRes.namedVetoes` + `stage3` axes + `cli:506`, fix `AR05` census, and run organic `fisb audit` Phase-B probe.
  6. `antigravity-swe-core`: resolve repo-vs-live split-brain (`is_symlink: False`) and implement `PreToolUse` `PTR_OVERRIDE_DIRECT_WRITE_REFUSED` or remove blueprint claim.
- **Wave 3 — `FATE v4.4` Re-Seal & Full Unlock:**
  1. Reconcile `BUG D` `tree_sha256` scope in `AR-12` (`pb1:` full-repo vs `src_dirs`).
  2. Re-mint `pb1:`/`pbt1:`/`ab1:`/`tg1:`/`ar1:` receipts across all 9 repos post-`19:29Z` `hmac.key` rotation.
  3. Diagnose & eliminate `OPENCODE_ACP_UPSTREAM_EXITED` (`code=1` / `SIGKILL`) under Round-3 C1/C2 runs, then earn fresh organic `C1=PASS` + `C2=PASS` (`9/9`) on identical `tree_sha256` hashes.

**Override / Supersession Protocol:** No entry in this register may be marked `CLOSED` by prose assertion, waived test skip, or synthetic probe. Each closure requires (a) a single-defect commit SHA, (b) green `AR-01..AR-12` + Lock-20 `tg1:`, and (c) fresh post-`19:29Z` organic `C1+C2 PASS` receipts matching live `tree_sha256`.

## 5. Cross-System Impact Table

| Wave | Repos Closed | Exit Gate Required Before Advancing |
| :--- | :--- | :--- |
| **Wave 1** | `fia-engine`, `FAC`, `fia-fta-core`, `fic-runtime-v2` | `0`-diff `IMMUTABLE_ZONES` + green `AR-01..AR-12` |
| **Wave 2** | `jesl-v3-kernel`, `afmc-v2`, `fractal-intel-mcp`, `fasb-cli`, `fisb-cli` | Organic CLI/MCP Phase-B probes + `0` regex intent + `0` `AR05` |
| **Wave 3** | All 9 repos + `FATE v4.4` | Post-`19:29Z` fresh `pb1:`/`pbt1:`/`tg1:`/`ar1:` + `9/9` `C1+C2 PASS` |

## 6. Verification & Audit Commands

```bash
# 1. Inspect Round-2 ARG & Round-3 C1/C2 summaries live
python3 -c '
import json
base = "$FRACTAL_HOME/reports/gfy_fractal_stack_v44"
arg = json.load(open(f"{base}/phase5_arg_r2_summary.json"))
c12 = json.load(open(f"{base}/phase6a_c1c2_r3_summary.json"))
print("ARG_PASS:", sum(1 for r in arg if r["rc"]==0), "/", len(arg))
print("C12_CLEAN:", sum(1 for r in c12 if r["c1"]=="PASS" and r["c2"]=="PASS"), "/", len(c12))
'

# 2. Verify live line-level presence of the 5 spot-checked defects before Wave 1-2 edits
rg -n "NEGATION_WORDS|timeout_sec: float = 60|PRAGMA journal_mode = WAL|DEFAULT_AETHER_MODEL" \
  $FRACTAL_HOME/packages/{fisb-cli/src/cot_transcript_parser.ts,fic-runtime-v2/src/fic_v2/ab_harness.py,fia-engine/src/store.ts,fractal-architecture-core/brain-core/src/aether_acp_harness.ts}
```

## 7. Provenance & Graph Links

- **Live Receipt Anchor:** `$FRACTAL_HOME/reports/gfy_fractal_stack_v44/phase5_arg_r2_summary.json` (`160L`)
- **Related Systems:** [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-sys-05-fisb-v22-proactive-cognitive-system-brain]], [[fas-sys-06-fractal-intel-mcp-unified-surface]], [[fas-sys-07-fia-engine-stateful-effect-planner]], [[fas-sys-10-afmc-v2-compiler-and-weight-computer-isa]], [[fas-sys-12-jesl-v3-kernel-effect-runtime]], [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]]
- **Related Episodes & Decisions:** [[fas-ep-11-phase6a-synthetic-probe-and-hmac-rotation-truth]], [[fas-dec-03-two-tier-arg-and-two-key-theatricality-separation]], [[src-fas-12-semantica-90-decisions-and-dec27-receipts]]
