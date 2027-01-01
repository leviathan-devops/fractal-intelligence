# AFMC v2.1 Specification — Aether Fractal Machine Code

> **Canonical Name:** `AFMC` = **Aether Fractal Machine Code** (v`2.1.0`).
> **Repository:** `$FRACTAL_HOME/packages/afmc-v2` (`pyproject.toml`).
> **CLI Entrypoints:** `~/.local/bin/afmc-v2` and `~/.local/bin/afmc` symlink (executable from any working directory including `/tmp`; stale Dec-17 v1 wrappers `afmc-bench-v3` and `afmc-verify-textbook` removed).
> **Frozen SDK Dependency:** Direct read-only import of frozen `FAC v1.0.2` Python SDK (`fac_core`: `StratifiedTensor`, `TensorCell`, `DecisionMatrix`, `DecisionCell`, `assert_axis_variance`, `DegenerateAxisVarianceError`) inside `src/afmc_v2/verify_compiler.py` (ZERO shadow classes).

---

## 1. Core Thesis & Architectural Invariants

AFMC v2.1 compiles `.afmc` specifications **deterministically with zero LLM calls** into:

1. A compact **L1 target machine conduit** bounded strictly to `<= 1,024` UTF-8 bytes (`L1_HARD_BUDGET_BYTES = 1024`, `src/afmc_v2/compiler.py:22`), with `@CONDUIT <name> CAP <int>B` enforcing tighter sub-1 KB targets (e.g., `950 B` for FIC Runtime v2.1 -> `523 B` emitted, `2.092%` Lock-18 overhead vs `25,000 B` baseline).
2. Disk-verified **Brain-2 & approved-mailbox card inventories** via `@DEEP_REF <graph> VIA <tool> { cards = [...]; approved_cards = [...]; }` (`src/afmc_v2/link_verifier.py`), computing per-card byte size and SHA-256 and failing closed with `AfmcBrokenRefError` on any missing graph directory, missing card stem, or missing approved mailbox file.
3. Typed **out-of-weights verification artifacts**: frozen `fac_core` `StratifiedTensor` + `DecisionMatrix` evaluations (`evaluate_bundle_with_fac`), JESL v3 `GatewayAnchorSpec` (`compile_fta_payload`), `trident-workflow-v1` `WorkflowDoc` (`compile_workflow_doc`), and durable Psychoscript JS (`compile_psychoscript_workflow`).

### Formal Invariants (MPSE)

- **Hard L1 Byte Cap & Determinism:**
  For any module $M$, compilation succeeds if and only if every `@REF` and `@DEEP_REF` resolves on disk (`verify_refs`) and the emitted UTF-8 conduit satisfies:
  $$0 < \operatorname{bytes}(\operatorname{emit}(M)) \le \min(\text{target\_budget}(M),\ \text{conduit\_cap}(M),\ 1024)$$
  with deterministic SHA-256 digest (`src/afmc_v2/compiler.py`).
- **Fail-Closed Verification & Zero-Infill (`FIC-AX-03`):**
  Every syntax error (`AfmcSyntaxError`), broken disk/card reference (`AfmcBrokenRefError`), budget breach (`AfmcL1BudgetExceededError`), degenerate tensor variance (`DegenerateAxisVarianceError`), or verification failure (`AfmcVerifyError` / JESL `HARD_DENY` with `"-Infinity"` wire score) aborts fail-closed without `{ ok: 1 }` zero-infill, truncation, or silent `except: pass` swallows.
- **Zero Regex as Intelligence Law (`FIC-AX-04`):**
  All regex keyword rubric scoring (`rubric_groups`) has been **permanently deleted**. Remaining regular expressions are strictly deterministic wire-format syntax parsers (`_LINE_ANCHOR_RE` for `#L1-L2` anchors in `link_verifier.py`, `_COMPACT_CARD_RE` / `_APPROVED_TAG_RE` and the date-prefix compaction pattern `^\d{4}-\d{2}-\d{2}_\d{2}_[A-Za-z0-9_]+_` at `compiler.py:122` for deterministic numeric range grouping `fic-ax-01..15 -> AX-01..15` in `compiler.py`, and `BANNED_MODEL_RE` for legacy model-tier wire prefixes in `semantic_judge.py`). Semantic grading of agent diagnoses routes exclusively through live `:8090/v1/systemone` (`gemini-decision-2`) via `src/afmc_v2/semantic_judge.py`.
- **Dynamic Model Tier Resolution (Zero Hardcoded Codenames):**
  All benchmark harnesses resolve the latest light-tier model through explicit non-banned env overrides (`AFMC_BENCH_MODEL`/`FIC_AB_MODEL`), then `agy-resolve-model get light <effort>` (guarded with stderr diagnostics on transient subprocess errors), then the local `~/.gemini/config/state/agy_resolved_model_tiers.json` tier-cache written by `agy-resolve-model tiers --refresh`, failing closed with `AGY_MODEL_TIER_UNRESOLVED` if unresolved. Hardcoded model codenames are banned everywhere.
- **Pure JSON/MD Contract (`YAML_FORBIDDEN`):**
  Zero YAML config or artifact files exist anywhere in `repos/afmc-v2`.

---

## 2. End-to-End Architecture & Module Map

```text
┌──────────────────────────────────────────────────────────────────────┐
│ AFMC v2.1 Compiler, FAC v1.0.2 Gate & Zero-Regex Coding Benchmark    │
├──────────────────────────────────────────────────────────────────────┤
│  .afmc source (14 directives: @MODULE .. @CONDUIT .. @DEEP_REF)      │
│        │                                                             │
│        ▼                                                             │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │ 1. Lexer & Parser  (lexer.py:1-214, parser.py:1-603)           │  │
│  │    -> Typed ModuleNode AST | fail: AfmcSyntaxError [line:col]  │  │
│  └───────────────────────────────┬────────────────────────────────┘  │
│                                  │                                   │
│        ┌─────────────────────────┴─────────────────────────┐         │
│        ▼                                                   ▼         │
│  ┌──────────────────────────────┐  ┌──────────────────────────────┐  │
│  │ 2a. @REF & @DEEP_REF Verifier│  │ 2b. L1 Conduit Compiler      │  │
│  │ link_verifier.py:1-351       │  │ compiler.py:1-335            │  │
│  │ disk exists + SHA-256 lock   │  │ UTF-8 <= min(cap, 1024 B)    │  │
│  │ fail: AfmcBrokenRefError     │  │ compact index AX-01..15, etc │  │
│  └──────────────┬───────────────┘  └──────────────┬───────────────┘  │
│                 │                                 │                  │
│                 └────────────────┬────────────────┘                  │
│                                  ▼                                   │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │ 3. Frozen FAC v1.0.2 + afmc-test Bridge (verify_compiler.py)   │  │
│  │    ├─► fac_core: StratifiedTensor + DecisionMatrix (-Infinity) │  │
│  │    ├─► compile_fta_payload     -> jesl-v3 fta-eval (exit 0|1)  │  │
│  │    ├─► compile_workflow_doc    -> trident-workflow-v1 validate │  │
│  │    └─► compile_psychoscript_wf -> Bun suspend/resume gate      │  │
│  └───────────────────────────────┬────────────────────────────────┘  │
│                                  │                                   │
│                                  ▼                                   │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │ 4. Zero-Regex Coding A/B Harness (semantic_judge.py + bench)   │  │
│  │    6 real mini-repo fixtures x Control/Treatment over ACP      │  │
│  │    Grade: pytest(0.40) + fasb(0.20) + :8090 noul(0.40)         │  │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

### Repository Module Tree

| File | Lines | Responsibility |
| :--- | :---: | :--- |
| `src/afmc_v2/__init__.py` | `93` | Public API exports (`__version__ = "2.1.0"`) |
| `src/afmc_v2/grammar.py` | `375` | 14-directive typed AST (`ConduitNode`, `DeepRefNode`), errors, MPSE lowering |
| `src/afmc_v2/lexer.py` | `214` | 1-based `line:col` fail-closed lexer |
| `src/afmc_v2/parser.py` | `603` | Recursive-descent 14-directive parser (`_parse_conduit`, `_parse_deep_ref`) |
| `src/afmc_v2/link_verifier.py` | `351` | `@REF`, `@DEEP_REF` AU disk cards, & optional `au-mailbox/approved/` SHA-256 verifier |
| `src/afmc_v2/compiler.py` | `341` | `<= 1,024 B` L1 conduit emitter + `_compact_card_index` |
| `src/afmc_v2/verify_compiler.py` | `996` | Frozen `fac_core` tensor/matrix bridge + JESL v3 & Psychoscript lowering |
| `src/afmc_v2/semantic_judge.py` | `473` | Zero-regex `:8090` judge, dynamic model resolver, live fixture + `fasb` grader |
| `src/afmc_v2/cli.py` | `287` | 6 CLI verbs (`compile`, `check`, `verify-gate`, `emit-jesl`, `emit-psycho`, `bench`) |
| `tools/afmc_live_acp_bench.py` | `709` | Parallel multi-turn `agy acp --stdio` coding A/B harness |
| `testing/pbt/afmc_v2_invariants.pbt.ts` | `179` | Stage 1.5 FastCheck PBT suite (`AFMC-PBT-01..03`, 132 trials, 4/4 mutation probes) |
| `tests/fixtures/coding_ab/*` | `6` repos | 6 real mini-repo coding/bugfix fixtures (each verified failing baseline before fix) |
| `tests/fixtures/replay_afmc_trial0_vocab_bias.json` | `1` | Anti-vocab-bias replay fixture from original `afmc_v2_live_acp_receipt.jsonl#L1` |
| `tests/test_afmc_v2.py` | `518` | 15 regression checks (compiler, JESL v3, Psychoscript, anchor, CLI & swallow surface; supplementary only, not proof) |
| `tests/test_afmc_v2_1.py` | `501` | 13 regression checks (14 directives, FIC 22-card compile, `fac_core`, 6 baselines, `:8090` replay; supplementary only, not proof) |

---

## 3. All 14 Supported Directives (`src/afmc_v2/grammar.py`, `parser.py`)

Every module must open with `@MODULE <name> [VERSION "<ver>"]` using `{ ... }` or `;` header scope. Unknown or duplicate `@MODULE` directives fail closed with `AfmcSyntaxError`.

| Directive | AST Node | Key Syntax & Contract |
| :--- | :--- | :--- |
| `@MODULE` | `ModuleNode` | Root container: `name`, `version`, directive tuples |
| `@TARGET` | `TargetNode` | `BUDGET <N>B`, `MODEL "<tier>"`, `TIER <N>` |
| `@CONDUIT` | `ConduitNode` | `@CONDUIT <name> CAP <N>B { marker; solve; tensor; veto; gates; }` (`N <= 1024`) |
| `@DEEP_REF` | `DeepRefNode` | `@DEEP_REF <graph> VIA <tool> { cards = [...]; approved_cards = [...]; }` (disk SHA-256 verified) |
| `@ISA` | `IsaNode` | Conduit ABI constraints (`max_bytes`, `fail_closed`) |
| `@REF` | `RefNode` | Disk artifact reference `<name> = "<path>" KIND <k>` |
| `@AXIOM` | `AxiomNode` | Symbolic invariant (`expr` or block attributes) |
| `@EXEC` | `ExecNode` | Command or execution binding |
| `@GATE` | `GateNode` | Gate declaration with `MODE` (default `FAIL_CLOSED`) |
| `@MPSE` | `MpseNode` | Quantitative invariant lowered to JESL v3 `_tag` MathExpr |
| `@JESL_CARD` | `JeslCardNode` | `allow_floor`, `deny_ceiling`, `state`, `QUESTION ... EXPECT ...` |
| `@VERIFY` | `VerifyNode` | Requires `KIND` across 7 `GatewayAnchorSpec` kinds |
| `@ORACLE` | `OracleNode` | Expected `expect_action`, `expect_proof_class`, `min_score` |
| `@PROOF_GATE` | `ProofGateNode` | Binds `anchors`, `oracle`, `jesl_card`, `semantic_floor`, `deny_ceiling` |

---

## 4. Frozen `fac_core` Integration (`src/afmc_v2/verify_compiler.py`)

`verify_compiler.py` resolves frozen `$FRACTAL_HOME/packages/fractal-architecture-core/fac-py/src` (read-only) when `fac_core` is not pre-installed on `sys.path`, importing `StratifiedTensor`, `TensorCell`, `DecisionMatrix`, `DecisionCell`, `assert_axis_variance`, `DegenerateAxisVarianceError`, `HardVetoCode`, `ProofClass`, and `HARD_VETO_CODES` directly with **zero shadow classes**:

- `build_bundle_verification_tensor(bundle)` constructs real `StratifiedTensor` cells across `L1_BUDGET`, `REF_INTEGRITY`, and `DEEP_REF_COVERAGE` (masking absent axes `valid=False` — zero synthetic infill).
- `evaluate_bundle_with_fac(bundle, ...)` validates active axes via `assert_axis_variance` and evaluates through `DecisionMatrix` (`"-Infinity"` hard veto dominance when any `HardVetoCode` or `DegenerateAxisVarianceError` fires).
- Wired directly into `cli.py` `compile --json`, `check --json`, and `verify-gate --json`.

---

## 5. CLI Contract (`~/.local/bin/afmc-v2` & `~/.local/bin/afmc`)

| Verb | Behavior & Exit Codes |
| :--- | :--- |
| `compile <file> [--target T] [--out P] [--json]` | Parses, disk-verifies `@REF` & `@DEEP_REF`, enforces `<= min(cap, 1024 B)`, runs `fac_core` (`0` or `2`) |
| `check <file> [--json]` | Validates syntax, disk links, L1 budget, `fac_core` decision, and (when verification directives exist) FTA/workflow/Psychoscript lowerings (`0` or `2`) |
| `verify-gate <file> [--gate G] [--live-8090] [--run-psycho] [--json]` | Runs `fac_core` + live `jesl-v3-kernel fta-eval` + `validate` + optional Psychoscript (`0`, `1`, or `2`) |
| `emit-jesl <file> [--mode anchor\|workflow] [--gate G] [--out P]` | Emits pure JSON `GatewayAnchorSpec` or `trident-workflow-v1` (`0` or `2`) |
| `emit-psycho <file> [--gate G] [--out P]` | Emits durable Psychoscript JS verification workflow (`0` or `2`) |
| `bench [file] [--model M] [--trials N] [--concurrency P] [--no-fasb] [--out P] [--dry-check]` | Runs zero-regex `:8090` + `fasb` + `pytest` multi-turn coding A/B benchmark (`0`, `1`, or `2`) |

---

## 6. External Consumer Proof & Zero-Regex Coding Benchmark

1. **External Consumer (`repos/fic-runtime-v2`):**
   - `repos/fic-runtime-v2/src/fic_v2/conduit_compiler.py` imports and invokes `afmc_v2.compiler.compile_file()` directly on `conduits/fic_l1_boot_conduit.afmc`, emitting a `523 B` compiled L1 conduit (`<= 950 B` cap, `sha256=81e75d624bbf7889ece299333e1f8895d1f2363fc0bc48b6aa2c64d6cc305d1e`) verifying all `22` certified `Fractal_Intelligence_Core` disk cards (`fic-ax-01..15`, `fic-ep-01..07`) plus `0` pending `au-mailbox/approved/` FIC cards (`22` total SHA-256 anchored; the `approved_cards` verification path remains live and fails closed on missing files).
   - `repos/fic-runtime-v2/src/fic_v2/ab_harness.py` imports `afmc_v2.semantic_judge` directly (zero duplicated fixtures or judge logic).
2. **Six Real Mini-Repo Coding Fixtures (`tests/fixtures/coding_ab/`):**
   - `fix_tensor_cosplay_1d`, `fix_cwd_hook_leak`, `fix_silent_swallow_gate`, `fix_row_as_proof_store`, `fix_epoch_decay_anchor`, `fix_unanchored_solver`.
   - Every baseline fixture is verified to fail `pytest -q` (`rc=1`) before agent execution.
   - Scoring formula: `code_outcome_score` (`0.40 * pytest_ok + 0.20 * fasb_ok`) + `0.40 * semantic_score` (live `:8090` `gemini-decision-2`, mean of `q_root_cause`, `q_remedy_sound`, `q_no_theater` with anti-vocab-bias prompts).
3. **Anti-Vocab-Bias Replay Proof (`replay_afmc_trial0_vocab_bias.json`):**
   - Full standard-CS diagnosis (zero proprietary enum labels) scores `0.9781 >= 0.85` on live `:8090`.
   - Verbatim 400B receipt excerpt from original Trial 0 scores `q_root_cause = 0.8932`, `q_no_theater = 0.8467` (mean `0.8700 >= 0.85`), and honestly scores `q_remedy_sound = 0.0488` because the excerpt truncated before the remedy section.

---

## 7. Verification Contract (Live Consumer Dogfooding + PBT Only — Zero Unit-Test Proof)

> Unit tests and synthetic mocks (`pytest`, monkeypatched `urlopen`/`subprocess`) are **non-evidence** under the Zero-Unit-Tests law; release verification rests exclusively on live consumer execution, isolated `bwrap` fault injection, FastCheck PBT, and cryptographic gate receipts:

1. **Live CLI Consumer Execution (foreign `cwd=/tmp`):** `afmc-v2 --help` and `afmc-v2 check repos/fic-runtime-v2/conduits/fic_l1_boot_conduit.afmc --json` from `cwd=/tmp` exit `0` (`ok: true`, `l1_bytes: 523`, `deep_ref_cards_verified: 22`, `approved_mailbox_cards_verified: 0`, `fac_decision.action: "ALLOW"`).
2. **Stage 1.5 Property-Based Testing (`pbt1:`):** `pbt run --spec docs/AFMC_V2_SPEC.md --suite testing/pbt/afmc_v2_invariants.pbt.ts` passes (`132` trials, `0` counterexamples, `4/4` mutation probes caught) verifying L1 cap enforcement, K-01 fail-closed bool/veto strictness, and A/B regression gate enforcement.
3. **Isolated `bwrap` Simulated-Host Dogfood Crash Test (`pb1:` `ALLOW`):** Live `afmc_v2.cli` (`check`, `compile`), fail-closed `AFMC_BROKEN_REF` (exit `2`), `AFMC_L1_BUDGET_EXCEEDED` (exit `2`), `verify_links=False` taint propagation, real coding-fixture fail->pass evaluation (`evaluate_coding_fixture_repo`), live PGID teardown (`LiveAcpSession.close()`), and `JESL_V3_UNAVAILABLE` fault injection inside seccomp-hardened `bwrap` with `ORGANIC_AST_COVERAGE_OK` and `0` leaked zombies.
4. **Two-Key Theatricality & Two-Tier Anti-Regression Gates:** `theatricality-gate --strict-swallows` exits `0` (`ZERO_REJECTIONS_DETECTED`, `tg1:`) and `anti-regression-gate full` exits `0` (`ZERO_REGRESSIONS_DETECTED`, `ar1:`).
5. **Live System-Brain Audits:** `fasb audit` on `repos/afmc-v2` against this spec exits `0` (`FRACTAL_VERIFIED`, `atomicBugCount=0`) and `fisb audit` on this spec exits `0` (`FIC_ALIGNED`, `atomicBugCount=0`).
