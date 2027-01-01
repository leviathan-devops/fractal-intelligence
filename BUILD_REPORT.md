# BUILD REPORT — `afmc-v2` `v2.1.1` (SPG v4 Grounded Release Record)

## 1. Build Summary & FATE v3.0 Gate Matrix

- **Package:** `afmc-v2` `v2.1.1`
- **Source Repository:** `$FRACTAL_HOME/packages/afmc-v2`
- **Branch / Commit:** `main` @ `d522c8f68c691ec8dcfb42151cc65891159355ad` (`d522c8f`)
- **Verified Tree SHA-256:** `13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8`
- **Deployment Fingerprint:** `da0838ec802293d4248c7b6b`
- **Release Gate Verdict:** `RELEASE_GATE_UNLOCKED` (`full_fate_pbt_verified=True`, `warnings=[]`)
- **Generated UTC:** `2026-12-24T05:57:41Z`

| Gate | Receipt / Auditor | Verdict / Value |
| :--- | :--- | :--- |
| Phase A Full Test Census (`pa1:`) | `reports/afmc-v2_phase_a_census.json` | `FULL_CENSUS_PASS` (`2/2` suites, `erosion=TEST_EROSION_OK`) |
| Stage 1.5 PBT Gate (`pbt1:`) | `reports/afmc-v2_stage15_pbt_receipt.json` | `PASS` (`132` trials, `3/3` mutants, `chain_valid=True`) |
| Phase B Isolated Runtime (`pb1:`) | `reports/fate-afmc-v2-75816_phase_b_receipt.json` | `class=cli_or_mcp_tool`, `fta=True`, `Q_REAL=0.9383`, `kill_trips=0` |
| Lock 20 Theatricality (`tg1:`) | `reports/afmc-v2_lock20_theatricality.json` | `ZERO_REJECTIONS_DETECTED` (`rejections=0`, `key2=ZERO_CONTRADICTIONS`) |
| Lock 21 Anti-Regression (`ar1:`) | `reports/afmc-v2_lock21_anti_regression.json` | `ZERO_REGRESSIONS_DETECTED` (`rejections=0`) |
| C1 Code Integrity Auditor | `ses_d5a50c9c4ffe3OHFOpsk0144FX` | `READY` (`0` defects, `9` checks) |
| C2 Runtime Integrity Auditor | `ses_d5a50c9baffeQAEC6zxwDtjeQq` | `READY` (`0` defects, `10` checks) |

## 2. What Was Built — Architecture & Design Narrative

AFMC v2.1 (Aether Fractal Machine Code Compiler) compiles compact `<1 KB` L1 instruction conduits anchored to Brain-2 Ars Umbris cards, validates strict byte ceilings, `@REF`/`@DEEP_REF` disk links, and zero-YAML invariants (`afmc_v2.compiler`, `afmc_v2.link_verifier`, `afmc_v2.verify_compiler`, `afmc_v2.semantic_judge`), and enforces a fail-closed live ACP coding A/B regression gate (`evaluate_ab_regression_gate()` in `tools/afmc_live_acp_bench.py`) that rejects any conduit producing negative score or pass-rate deltas.

```text
+----------------------------------------------------------------------+
|  afmc-v2 (v2.1.1 · <1 KB Micro-Conduit Compiler + Fail-Closed A/B)   |
+----------------------------------------------------------------------+
|  CLI (`afmc-v2`: compile | check | verify-gate | emit-jesl | bench)  |
|        |                                                             |
|        v                                                             |
|  src/afmc_v2/ (PEP 562 lazy fac_core bridge -> 0 bwrap stubs)        |
|   +-> compiler.py      (<=1024 B L1 micro-conduit emitter)           |
|   +-> link_verifier.py (@REF/@DEEP_REF canonical anchor verification)|
|   +-> verify_compiler.py & semantic_judge.py (FAC/JESL + :8090)      |
|        |                                                             |
|        v                                                             |
|  tools/afmc_live_acp_bench.py (12-trial ACP A/B + regression gate)   |
|   +-> runtime_proof_gate.afmc (495B): +0.0699 total, 1.0 vs 0.6667   |
+----------------------------------------------------------------------+
```

### Governing Specification Binding (Verbatim Excerpt)

Source Spec: `$FRACTAL_HOME/packages/afmc-v2/docs/AFMC_V2_SPEC.md`

# AFMC v2.1 Specification — Aether Fractal Machine Code

> **Canonical Name:** `AFMC` = **Aether Fractal Machine Code** (v`2.1.0`).
> **Repository:** `$FRACTAL_HOME/packages/afmc-v2` (`pyproject.toml`).
> **CLI Entrypoints:** `~/.local/bin/afmc-v2` and `~/.local/bin/afmc` symlink (executable from any working directory including `/tmp`; stale Dec-17 v1 wrappers `afmc-bench-v3` and `afmc-verify-textbook` removed).
> **Frozen SDK Dependency:** Direct read-only import of frozen `FAC v1.0.2` Python SDK (`fac_core`: `StratifiedTensor`, `TensorCell`, `DecisionMatrix`, `DecisionCell`, `assert_axis_variance`, `DegenerateAxisVarianceError`) inside `src/afmc_v2/verify_compiler.py` (ZERO shadow classes).

---

## 1. Core Thesis & Architectural Invariants

AFMC v2.1 compiles `.afmc` specifications **deterministically with zero LLM calls** into:

1. A compact **L1 target machine conduit** bounded strictly to `<= 1,024` UTF-8 bytes (`L1_HARD_BUDGET_BYTES = 1024`, `src/afmc_v2/compiler.py:22`), with `@CONDUIT <name> CAP <int>B` enforcing tighter sub-1 KB targets (e.g., `950 B` for FIC Runtime v2.1 -> `553 B` emitted, `2.21%` Lock-18 overhead vs `25,000 B` baseline).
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
  All regex keyword rubric scoring (`rubric_groups`) has been **permanently deleted**. Remaining regular expressions are strictly deterministic wire-format syntax parsers (`_LINE_ANCHOR_RE` for `#L1-L2` anchors in `link_verifier.py`, `_COMPACT_CARD_RE` / `_APPROVED_TAG_RE` for deterministic numeric range grouping `fic-ax-01..12 -> AX-01..12` in `compiler.py`, and `BANNED_MODEL_RE` for legacy model-tier wire prefixes in `semantic_judge.py`). Semantic grading of agent diagnoses routes exclusively through live `:8090/v1/systemone` (`gemini-decision-2`) via `src/afmc_v2/semantic_judge.py`.
- **Dynamic Model Tier Resolution (Zero Hardcoded Codenames):**
  All benchmark harnesses resolve the latest light-tier model strictly through `agy-resolve-model get light <effort>` (or explicit non-banned env override). Hardcoded model codenames are banned everywhere.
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
│  │ link_verifier.py:1-350       │  │ compiler.py:1-328            │  │
│  │ disk exists + SHA-256 lock   │  │ UTF-8 <= min(cap, 1024 B)    │  │
│  │ fail: AfmcBrokenRefError     │  │ compact index AX-01..12, etc │  │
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
| `src/afmc_v2/__init__.py` | `85` | Public API exports (`__version__ = "2.1.0"`) |
| `src/afmc_v2/grammar.py` | `375` | 14-directive typed AST (`ConduitNode`, `DeepRefNode`), errors, MPSE lowering |
| `src/afmc_v2/lexer.py` | `214` | 1-based `line:col` fail-closed lexer |
| `src/afmc_v2/parser.py` | `603` | Recursive-descent 14-directive parser (`_parse_conduit`, `_parse_deep_ref`) |
| `src/afmc_v2/link_verifier.py` | `351` | `@REF`, `@DEEP_REF` AU disk cards, & optional `au-mailbox/approved/` SHA-256 verifier |
| `src/afmc_v2/compiler.py` | `328` | `<= 1,024 B` L1 conduit emitter + `_compact_card_index` |
| `src/afmc_v2/verify_compiler.py` | `899` | Frozen `fac_core` tensor/matrix bridge + JESL v3 & Psychoscript lowering |
| `src/afmc_v2/semantic_judge.py` | `436` | Zero-regex `:8090` judge, dynamic model resolver, `pytest` + `fasb` grader |
| `src/afmc_v2/cli.py` | `281` | 6 CLI verbs (`compile`, `check`, `verify-gate`, `emit-jesl`, `emit-psycho`, `bench`) |
| `tools/afmc_live_acp_bench.py` | `590` | Parallel multi-turn `agy acp --stdio` coding A/B harness |
| `tests/fixtures/coding_ab/*` | `6` repos | 6 real mini-repo coding/bugfix fixtures (each verified failing baseline `pytest`) |
| `tests/fixtures/replay_afmc_trial0_vocab_bias.json` | `1` | Anti-vocab-bias replay fixture from original `afmc_v2_live_acp_receipt.jsonl#L1` |
| `tests/test_afmc_v2.py` | `518` | 19 core compiler, JESL v3, Psychoscript, anchor, CLI & swallow-surface tests |
| `tests/test_afmc_v2_1.py` | `413` | 12 v2.1 tests: 14 directives, FIC 18+3 compile, `fac_core`, 6 baselines, `:8090` replay, F-01/F-06/abstention/CLI-veto/K-01/K-03 fail-closed |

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
   - `repos/fic-runtime-v2/src/fic_v2/conduit_compiler.py` imports and invokes `afmc_v2.compiler.compile_file()` directly on `conduits/fic_l1_boot_conduit.afmc`, emitting a `553 B` compiled L1 conduit (`<= 950 B` cap, `sha256=190f6bd2573f00cfafef7998af9564391a107b53888ba71e2a3caf36a86a304c`) verifying all `18` `Fractal_Intelligence_Core` disk cards plus `3` approved `au-mailbox/approved/` FIC cards (`21` total SHA-256 anchored).
   - `repos/fic-runtime-v2/src/fic_v2/ab_harness.py` imports `afmc_v2.semantic_judge` directly (zero duplicated fixtures or judge logic).
2. **Six Real Mini-Repo Coding Fixtures (`tests/fixtures/coding_ab/`):**
   - `fix_tensor_cosplay_1d`, `fix_cwd_hook_leak`, `fix_silent_swallow_gate`, `fix_row_as_proof_store`, `fix_epoch_decay_anchor`, `fix_unanchored_solver`.
   - Every baseline fixture is verified to fail `pytest -q` (`rc=1`) before agent execution.
   - Scoring formula: `code_outcome_score` (`0.40 * pytest_ok + 0.20 * fasb_ok`) + `0.40 * semantic_score` (live `:8090` `gemini-decision-2`, mean of `q_root_cause`, `q_remedy_sound`, `q_no_theater` with anti-vocab-bias prompts).
3. **Anti-Vocab-Bias Replay Proof (`replay_afmc_trial0_vocab_bias.json`):**
   - Full standard-CS diagnosis (zero proprietary enum labels) scores `0.9781 >= 0.85` on live `:8090`.
   - Verbatim 400B receipt excerpt from original Trial 0 scores `q_root_cause = 0.8932`, `q_no_theater = 0.8467` (mean `0.8700 >= 0.85`), and honestly scores `q_remedy_sound = 0.0488` because the excerpt truncated before the remedy section.

---

## 7. Verification Contract

1. `afmc-v2 --help` and `afmc-v2 check repos/fic-runtime-v2/conduits/fic_l1_boot_conduit.afmc --json` from `cwd=/tmp` exit `0` (`ok: true`, `l1_bytes: 553`, `deep_ref_cards_verified: 18`, `approved_mailbox_cards_verified: 3`).
2. Full unfiltered `pytest -v` in `repos/afmc-v2` passes `31/31` (`0` failures, `0` skips).
3. `fasb audit` on `repos/afmc-v2` against this spec exits `0` (`FRACTAL_VERIFIED`, `atomicBugCount=0`).
4. `fisb audit` on this spec exits `0` (`FIC_ALIGNED`, `atomicBugCount=0`).
5. `theatricality-gate --strict-swallows` exits `0` (`ZERO_REJECTIONS_DETECTED`).

## 3. Technical Implementation — Module-by-Module Deep Reference

### `src/afmc_v2/__init__.py` (`93` lines · `2316` B · SHA-256 `569908889d6ea327`)

- **Exported / Defined Symbols (1):** `__getattr__:L49`

```python
"""AFMC v2.1 — Verification-First Aether Fractal Machine Code Compiler & afmc-test Sub-Library."""
from __future__ import annotations

from afmc_v2.compiler import (
    L1_HARD_BUDGET_BYTES,
    CompiledBundle,
    compile_file,
    compile_module,
    compile_source,
)
from afmc_v2.grammar import (
    SUPPORTED_DIRECTIVES,
    AfmcBrokenRefError,
    AfmcError,
    AfmcL1BudgetExceededError,
    AfmcSyntaxError,
    AfmcVerifyError,
    ConduitNode,
    DeepRefNode,
    ModuleNode,
    SourceSpan,
)
from afmc_v2.link_verifier import (
    DEFAULT_AU_MAILBOX_APPROVED_DIR,
    DEFAULT_KNOWLEDGE_GRAPHS_DIR,
    LinkVerificationResult,
    VerifiedDeepRefCard,
    verify_deep_refs,
    verify_refs,
)
from afmc_v2.parser import parse_afmc

_VERIFY_EXPORTS = frozenset({
    "DEFAULT_FAC_PY_SRC",
    "DEFAULT_JESL_CLI",
    "DEFAULT_PSYCHOSCRIPT_DIR",
    "VerifyExecutionResult",
    "build_bundle_verification_tensor",
    "compile_anchor_spec",
    "compile_psychoscript_workflow",
    "compile_workflow_doc",
    "eval_jesl_fta",
    "evaluate_bundle_with_fac",
    "run_psychoscript_verification",
    "validate_jesl_workflow",
})


def __getattr__(name: str):
    if name in _VERIFY_EXPORTS:
        from afmc_v2 import verify_compiler as _vc
        return getattr(_vc, name)
    raise AttributeError(f"module 'afmc_v2' has no attribute {name!r}")

__version__ = "2.1.0"

__all__ = [
    "__version__",
    "SUPPORTED_DIRECTIVES",
    "L1_HARD_BUDGET_BYTES",
    "DEFAULT_FAC_PY_SRC",
    "DEFAULT_JESL_CLI",
    "DEFAULT_PSYCHOSCRIPT_DIR",
    "DEFAULT_KNOWLEDGE_GRAPHS_DIR",
    "DEFAULT_AU_MAILBOX_APPROVED_DIR",
    "AfmcError",
    "AfmcSyntaxError",
    "AfmcBrokenRefError",
    "AfmcL1BudgetExceededError",
    "AfmcVerifyError",
    "SourceSpan",
    "ConduitNode",
    "DeepRefNode",
    "ModuleNode",
    "CompiledBundle",
    "LinkVerificationResult",
    "VerifiedDeepRefCard",
    "VerifyExecutionResult",
    "parse_afmc",
    "verify_refs",
    "verify_deep_refs",
    "compile_module",
    "compile_source",
    "compile_file",
    "compile_anchor_spec",
    "compile_workflow_doc",
    "compile_psychoscript_workflow",
    "build_bundle_verification_tensor",
    "evaluate_bundle_with_fac",
    "eval_jesl_fta",
    "validate_jesl_workflow",
    "run_psychoscript_verification",
]
```

### `src/afmc_v2/cli.py` (`281` lines · `12683` B · SHA-256 `25839140bc58913f`)

- **Exported / Defined Symbols (2):** `_load_module:L30`, `main:L35`

```python
"""AFMC v2.1 Command-Line Interface: compile, check, verify-gate, emit-jesl, emit-psycho, bench."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

from afmc_v2 import __version__
from afmc_v2.compiler import compile_file
from afmc_v2.grammar import AfmcError
from afmc_v2.link_verifier import verify_refs
from afmc_v2.parser import parse_afmc
from afmc_v2.semantic_judge import (
    load_coding_benchmark_tasks,
    resolve_dynamic_light_model,
)
from afmc_v2.verify_compiler import (
    compile_fta_payload,
    compile_psychoscript_workflow,
    compile_workflow_doc,
    eval_jesl_fta,
    evaluate_bundle_with_fac,
    run_psychoscript_verification,
    validate_jesl_workflow,
)


def _load_module(path: Path):
    p = path.resolve()
    return parse_afmc(p.read_text(encoding="utf-8")), p.parent


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="afmc-v2", description="AFMC v2.1 Compiler & afmc-test Verification CLI")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_compile = sub.add_parser("compile", help="Compile .afmc into <= 1,024B L1 conduit")
    p_compile.add_argument("file", type=Path)
    p_compile.add_argument("--target", type=str, default=None)
    p_compile.add_argument("--out", type=Path, default=None)
    p_compile.add_argument("--json", action="store_true")

    p_check = sub.add_parser("check", help="Parse, verify @REF/@DEEP_REF links, check L1 budget & FAC/verification schemas")
    p_check.add_argument("file", type=Path)
    p_check.add_argument("--json", action="store_true")

    p_vgate = sub.add_parser("verify-gate", help="Run live JESL v3 fta-eval, FAC DecisionMatrix, workflow validate, and optional Psychoscript")
    p_vgate.add_argument("file", type=Path)
    p_vgate.add_argument("--gate", type=str, default=None)
    p_vgate.add_argument("--live-8090", action="store_true")
    p_vgate.add_argument("--run-psycho", action="store_true")
    p_vgate.add_argument("--json", action="store_true")

    p_jesl = sub.add_parser("emit-jesl", help="Emit JESL v3 GatewayAnchorSpec or trident-workflow-v1 JSON")
    p_jesl.add_argument("file", type=Path)
    p_jesl.add_argument("--mode", choices=["anchor", "workflow"], default="workflow")
    p_jesl.add_argument("--gate", type=str, default=None)
    p_jesl.add_argument("--out", type=Path, default=None)

    p_psycho = sub.add_parser("emit-psycho", help="Emit durable Psychoscript JS verification workflow")
    p_psycho.add_argument("file", type=Path)
    p_psycho.add_argument("--gate", type=str, default=None)
    p_psycho.add_argument("--out", type=Path, default=None)

    p_bench = sub.add_parser("bench", help="Run zero-regex :8090 + FASB + pytest multi-turn coding A/B benchmark")
    p_bench.add_argument("file", type=Path, nargs="?", default=None)
    p_bench.add_argument("--model", type=str, default=None)
    p_bench.add_argument("--trials", type=int, default=6)
    p_bench.add_argument("--timeout", type=float, default=120.0)
    p_bench.add_argument("--concurrency", type=int, default=3)
    p_bench.add_argument("--no-fasb", action="store_true")
    p_bench.add_argument("--out", type=Path, default=None)
    p_bench.add_argument("--dry-check", action="store_true")

    ap.add_argument("--version", action="version", version=f"afmc-v2 {__version__}")

    args = ap.parse_args(argv)

    try:
        if args.cmd == "compile":
            bundle = compile_file(args.file, target_override=args.target, verify_links=True)
            fac_eval = evaluate_bundle_with_fac(bundle)
            fac_decision = fac_eval["decision"]
            fac_ok = fac_decision.get("action") == "ALLOW" and not fac_decision.get("codes")
            if not fac_ok:
                if args.json:
                    print(
                        json.dumps(
                            {
                                "ok": False,
                                "module": bundle.module.name,
                                "target": bundle.target_name,
                                "l1_bytes": bundle.l1_bytes,
                                "budget_cap_bytes": bundle.budget_cap_bytes,
                                "sha256": bundle.sha256,
                                "fac_decision": fac_decision,
                            },
                            indent=2,
                        )
                    )
                else:
                    sys.stderr.write(f"FAC_VETO: {fac_decision.get('reason') or fac_decision.get('codes')}\n")
                return 2
            if args.out is not None:
                args.out.parent.mkdir(parents=True, exist_ok=True)
                args.out.write_text(bundle.l1_conduit, encoding="utf-8")
            if args.json:
                print(
                    json.dumps(
                        {
                            "ok": True,
                            "module": bundle.module.name,
                            "target": bundle.target_name,
                            "l1_bytes": bundle.l1_bytes,
                            "budget_cap_bytes": bundle.budget_cap_bytes,
                            "sha256": bundle.sha256,
                            "l1_conduit": bundle.l1_conduit,
                            "deep_ref_cards_verified": len(bundle.links.deep_ref_cards) if bundle.links else 0,
                            "approved_mailbox_cards_verified": (
                                len(bundle.links.approved_mailbox_cards) if bundle.links else 0
                            ),
                            "fac_decision": fac_decision,
                        },
                        indent=2,
                    )
                )
            else:
                sys.stdout.write(bundle.l1_conduit)
            return 0

        if args.cmd == "check":
            bundle = compile_file(args.file, verify_links=True)
            mod, base_dir = _load_module(args.file)
            has_verify_targets = bool(mod.verifies or mod.mpses or mod.proof_gates)
            if has_verify_targets:
                _ = compile_fta_payload(mod, base_dir=base_dir)
                _ = compile_workflow_doc(mod, base_dir=base_dir)
                _ = compile_psychoscript_workflow(mod, base_dir=base_dir)
            fac_eval = evaluate_bundle_with_fac(bundle)
            fac_decision = fac_eval["decision"]
            fac_ok = fac_decision.get("action") == "ALLOW" and not fac_decision.get("codes")
            summary = {
                "ok": fac_ok,
                "module": bundle.module.name,
                "version": bundle.module.version,
                "l1_bytes": bundle.l1_bytes,
                "budget_cap_bytes": bundle.budget_cap_bytes,
                "sha256": bundle.sha256,
                "conduits": len(mod.conduits),
                "deep_refs": len(mod.deep_refs),
                "refs_verified": len(bundle.links.resolved) if bundle.links else 0,
                "deep_ref_cards_verified": len(bundle.links.deep_ref_cards) if bundle.links else 0,
                "approved_mailbox_cards_verified": (
                    len(bundle.links.approved_mailbox_cards) if bundle.links else 0
                ),
                "verifies": len(mod.verifies),
                "oracles": len(mod.oracles),
                "proof_gates": len(mod.proof_gates),
                "verify_mode": "full_verification" if has_verify_targets else "conduit_only",
                "fac_decision": fac_decision,
            }
            print(json.dumps(summary, indent=2))
            return 0 if fac_ok else 2

        if args.cmd == "verify-gate":
            bundle = compile_file(args.file, verify_links=True)
            mod, base_dir = _load_module(args.file)
            fta_payload = compile_fta_payload(mod, args.gate, base_dir=base_dir, include_systemone=args.live_8090)
            wf_doc = compile_workflow_doc(mod, args.gate, base_dir=base_dir, include_systemone=True)
            psycho_js = compile_psychoscript_workflow(mod, args.gate, base_dir=base_dir, include_systemone=args.live_8090)

            fta_res = eval_jesl_fta(fta_payload)
            wf_res = validate_jesl_workflow(wf_doc)
            psycho_res = run_psychoscript_verification(psycho_js) if args.run_psycho else None
            hard_vetoes = tuple((fta_res.payload or {}).get("hardVetoes") or ())
            proof_class = str((fta_res.payload or {}).get("proofClass") or ("RUNTIME_PROVEN" if fta_res.ok else "BROKEN"))
            fac_eval = evaluate_bundle_with_fac(
                bundle,
                proof_class=proof_class,  # type: ignore[arg-type]
                hard_vetoes=hard_vetoes,  # type: ignore[arg-type]
            )

            all_ok = (
                fta_res.ok
                and wf_res.ok
                and fac_eval["decision"]["action"] == "ALLOW"
                and not fac_eval["decision"].get("codes")
                and (psycho_res.ok if psycho_res is not None else True)
            )
            report: dict[str, Any] = {
                "ok": all_ok,
                "module": bundle.module.name,
                "l1_bytes": bundle.l1_bytes,
                "fac_eval": fac_eval,
                "fta_eval": {
                    "ok": fta_res.ok,
                    "exit_code": fta_res.exit_code,
                    "action": (fta_res.payload or {}).get("action"),
                    "proofClass": (fta_res.payload or {}).get("proofClass"),
                    "hardVetoes": (fta_res.payload or {}).get("hardVetoes"),
                    "score": (fta_res.payload or {}).get("score"),
                },
                "workflow_validate": {"ok": wf_res.ok, "exit_code": wf_res.exit_code, "stdout": wf_res.stdout},
            }
            if psycho_res is not None:
                report["psychoscript"] = {
                    "ok": psycho_res.ok,
                    "exit_code": psycho_res.exit_code,
                    "payload": psycho_res.payload,
                }
            print(json.dumps(report, indent=2))
            return 0 if all_ok else 1

        if args.cmd == "emit-jesl":
            mod, base_dir = _load_module(args.file)
            verify_refs(mod, base_dir=base_dir, raise_on_error=True)
            obj = (
                compile_fta_payload(mod, args.gate, base_dir=base_dir)
                if args.mode == "anchor"
                else compile_workflow_doc(mod, args.gate, base_dir=base_dir)
            )
            txt = json.dumps(obj, indent=2) + "\n"
            if args.out is not None:
                args.out.parent.mkdir(parents=True, exist_ok=True)
                args.out.write_text(txt, encoding="utf-8")
            else:
                sys.stdout.write(txt)
            return 0

        if args.cmd == "emit-psycho":
            mod, base_dir = _load_module(args.file)
            verify_refs(mod, base_dir=base_dir, raise_on_error=True)
            txt = compile_psychoscript_workflow(mod, args.gate, base_dir=base_dir)
            if args.out is not None:
                args.out.parent.mkdir(parents=True, exist_ok=True)
                args.out.write_text(txt, encoding="utf-8")
            else:
                sys.stdout.write(txt)
            return 0

        if args.cmd == "bench":
            repo_root = Path(__file__).resolve().parents[2]
            if str(repo_root) not in sys.path:
                sys.path.insert(0, str(repo_root))
            from tools.afmc_live_acp_bench import (
                DEFAULT_AFMC_EXAMPLE,
                run_dry_check,
                run_live_benchmark,
            )

            afmc_file = args.file or DEFAULT_AFMC_EXAMPLE
            model_id = args.model or resolve_dynamic_light_model("medium")
            if args.dry_check:
                res = run_dry_check(afmc_file, model_id)
                res["fixtures_loaded"] = len(load_coding_benchmark_tasks())
                print(json.dumps(res, indent=2))
                return 0 if res["ok"] else 1
            out_path = args.out or (repo_root / "out" / "afmc_v2_1_coding_ab_receipts.jsonl")
            res = run_live_benchmark(
                afmc_file,
                trials=args.trials,
                out_jsonl=out_path,
                model_id=model_id,
                timeout_sec=args.timeout,
                concurrency=args.concurrency,
                run_fasb=not args.no_fasb,
            )
            print(json.dumps(res, indent=2))
            return 0 if res["ok"] else 1

    except AfmcError as exc:
        sys.stderr.write(f"{exc}\n")
        return 2

    return 2


if __name__ == "__main__":
    raise SystemExit(main())
```

### `src/afmc_v2/compiler.py` (`328` lines · `11511` B · SHA-256 `96bc23093c53bbdc`)

- **Exported / Defined Symbols (9):** `CompiledBundle:L29`, `_pick_target:L39`, `_format_num_ranges:L85`, `_compact_approved_label:L109`, `_compact_card_index:L120`, `_emit_l1_conduit:L143`, `compile_module:L245`, `compile_source:L289`, `compile_file:L310`

```python
"""AFMC v2.1 Compact L1 Conduit Compiler with Hard <= 1,024 Byte Budget Cap."""
from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from pathlib import Path

from afmc_v2.grammar import (
    AfmcL1BudgetExceededError,
    ModuleNode,
    expr_to_compact_str,
)
from afmc_v2.link_verifier import (
    DEFAULT_AU_MAILBOX_APPROVED_DIR,
    DEFAULT_KNOWLEDGE_GRAPHS_DIR,
    LinkVerificationResult,
    verify_refs,
)
from afmc_v2.parser import parse_afmc

L1_HARD_BUDGET_BYTES = 1024

_COMPACT_CARD_RE = re.compile(r"fic-(ax|ep)-(\d{2})(?:-|$)", re.I)
_APPROVED_TAG_RE = re.compile(r"fic-(ax|ep)-(\d{2})(?:-|_|$)", re.I)


@dataclass(frozen=True)
class CompiledBundle:
    module: ModuleNode
    target_name: str
    l1_conduit: str
    l1_bytes: int
    budget_cap_bytes: int
    sha256: str
    links: LinkVerificationResult | None


def _pick_target(module: ModuleNode, target_override: str | None) -> tuple[str, int]:
    target_name = target_override or "gemini4"
    budget_cap = L1_HARD_BUDGET_BYTES

    if module.targets:
        chosen = module.targets[0]
        if target_override:
            for t in module.targets:
                if t.name == target_override:
                    chosen = t
                    break
        target_name = chosen.name
        if chosen.budget_bytes is not None:
            if chosen.budget_bytes > L1_HARD_BUDGET_BYTES:
                raise AfmcL1BudgetExceededError(
                    f"@TARGET '{chosen.name}' budget {chosen.budget_bytes}B exceeds hard L1 cap of {L1_HARD_BUDGET_BYTES}B",
                    line=chosen.span.line,
                    col=chosen.span.col,
                )
            if chosen.budget_bytes <= 0:
                raise AfmcL1BudgetExceededError(
                    f"@TARGET '{chosen.name}' budget must be positive, got {chosen.budget_bytes}B",
                    line=chosen.span.line,
                    col=chosen.span.col,
                )
            budget_cap = chosen.budget_bytes

    for conduit in module.conduits:
        if conduit.cap_bytes is not None:
            if conduit.cap_bytes > L1_HARD_BUDGET_BYTES:
                raise AfmcL1BudgetExceededError(
                    f"@CONDUIT '{conduit.name}' cap {conduit.cap_bytes}B exceeds hard L1 cap of {L1_HARD_BUDGET_BYTES}B",
                    line=conduit.span.line,
                    col=conduit.span.col,
                )
            if conduit.cap_bytes <= 0:
                raise AfmcL1BudgetExceededError(
                    f"@CONDUIT '{conduit.name}' cap must be positive, got {conduit.cap_bytes}B",
                    line=conduit.span.line,
                    col=conduit.span.col,
                )
            budget_cap = min(budget_cap, conduit.cap_bytes)

    return (target_name, budget_cap)


def _format_num_ranges(nums: list[int]) -> str:
    if not nums:
        return ""
    sorted_nums = sorted(set(nums))
    runs: list[tuple[int, int]] = []
    start = prev = sorted_nums[0]
    for val in sorted_nums[1:]:
        if val == prev + 1:
            prev = val
        else:
            runs.append((start, prev))
            start = prev = val
    runs.append((start, prev))
    parts: list[str] = []
    for lo, hi in runs:
        if lo == hi:
            parts.append(f"{lo:02d}")
        elif hi == lo + 1:
            parts.append(f"{lo:02d},{hi:02d}")
        else:
            parts.append(f"{lo:02d}..{hi:02d}")
    return ",".join(parts)


def _compact_approved_label(entry: str) -> str:
    stem = Path(entry).stem
    m = _APPROVED_TAG_RE.search(stem)
    if m:
        return f"+{m.group(1).upper()}-{m.group(2)}"
    cleaned = re.sub(r"^\d{4}-\d{2}-\d{2}_\d{2}_[A-Za-z0-9_]+_", "", stem)
    # Strip trailing boilerplate after short prefix (<=18 chars)
    parts = [p for p in cleaned.split("-") if p][:2]
    return "+" + ("-".join(parts) if parts else cleaned[:16])


def _compact_card_index(cards: tuple[str, ...], approved_cards: tuple[str, ...]) -> str:
    groups: dict[str, list[int]] = {}
    others: list[str] = []
    for stem in cards:
        m = _COMPACT_CARD_RE.match(stem)
        if m:
            prefix = m.group(1).upper()
            groups.setdefault(prefix, []).append(int(m.group(2)))
        else:
            others.append(stem)

    parts: list[str] = []
    for prefix in sorted(groups.keys()):
        parts.append(f"{prefix}-{_format_num_ranges(groups[prefix])}")
    parts.extend(others)
    out = ",".join(parts)
    if approved_cards:
        app_labels = [_compact_approved_label(a) for a in approved_cards]
        sep = ";" if out else ""
        out = f"{out}{sep}{','.join(app_labels)}"
    return out


def _emit_l1_conduit(module: ModuleNode, target_name: str, budget_cap: int) -> str:
    """Emit dense, deterministic L1 target machine conduit text."""
    lines: list[str] = []
    ver = f"v{module.version}" if module.version else "v2"

    # When @CONDUIT is present, emit structured compact L1 boot conduit honoring marker & rules.
    if module.conduits:
        primary = module.conduits[0]
        marker = primary.attrs.get("marker")
        if marker:
            lines.append(str(marker))
        else:
            lines.append(f"[AFMC/2.1 {module.name} {ver} @{target_name} CAP={budget_cap}B]")
        for conduit in module.conduits:
            for key in ("solve", "tensor", "veto", "vetoes", "gates"):
                if key not in conduit.attrs or conduit.attrs[key] is None:
                    continue
                val = conduit.attrs[key]
                label = "VETO" if key == "vetoes" else key.upper()
                if isinstance(val, list):
                    lines.append(f"{label}:{'|'.join(str(x) for x in val)}")
                else:
                    lines.append(f"{label}:{val}")
            for key in sorted(conduit.attrs.keys()):
                if key in ("marker", "cap", "solve", "tensor", "veto", "vetoes", "gates"):
                    continue
                val = conduit.attrs[key]
                rendered = "|".join(str(x) for x in val) if isinstance(val, list) else str(val)
                lines.append(f"{key.upper()}:{rendered}")
    else:
        lines.append(f"[AFMC/2 {module.name} {ver} @{target_name}]")

    if module.isas:
        isa_parts = []
        for isa in module.isas:
            kv = ",".join(f"{k}={v}" for k, v in sorted(isa.attrs.items()))
            isa_parts.append(f"{isa.name}({kv})" if kv else isa.name)
        lines.append("ISA:" + ";".join(isa_parts))

    if module.axioms:
        ax_parts = []
        for ax in module.axioms:
            if ax.expr is not None:
                ax_parts.append(f"{ax.name}:{expr_to_compact_str(ax.expr)}")
            else:
                ax_parts.append(f"{ax.name}:{ax.attrs}")
        lines.append("AXIOM:" + ";".join(ax_parts))

    if module.execs:
        ex_parts = []
        for ex in module.execs:
            if ex.expr is not None:
                ex_parts.append(f"{ex.name}={expr_to_compact_str(ex.expr)}")
            else:
                kv = ",".join(f"{k}={v}" for k, v in sorted(ex.attrs.items()))
                ex_parts.append(f"{ex.name}({kv})")
        lines.append("EXEC:" + ";".join(ex_parts))

    if module.gates:
        gt_parts = [f"{g.name}[{g.mode}]" for g in module.gates]
        lines.append("GATE:" + ";".join(gt_parts))

    if module.mpses:
        mp_parts = []
        for m in module.mpses:
            ex_s = expr_to_compact_str(m.expr) if m.expr is not None else "expr"
            mp_parts.append(f"{m.name}:({ex_s})=={m.attrs.get('expected', True)}")
        lines.append("MPSE:" + ";".join(mp_parts))

    if module.verifies:
        vf_parts = [f"{v.name}:{v.kind}" for v in module.verifies]
        lines.append("VERIFY:" + ";".join(vf_parts))

    if module.oracles:
        or_parts = [
            f"{o.name}({o.attrs.get('expect_action', 'ALLOW')}/{o.attrs.get('expect_proof_class', 'RUNTIME_PROVEN')})"
            for o in module.oracles
        ]
        lines.append("ORACLE:" + ";".join(or_parts))

    if module.proof_gates:
        pg_parts = [f"{p.name}[{p.mode}]" for p in module.proof_gates]
        lines.append("PROOF:" + ";".join(pg_parts))

    if module.deep_refs:
        dr_parts: list[str] = []
        for dr in module.deep_refs:
            idx = _compact_card_index(dr.cards, dr.approved_cards)
            dr_parts.append(f"{dr.graph} via {dr.via}[{idx}]")
        lines.append("DEEP_REF:" + ";".join(dr_parts))

    if module.refs:
        rf_parts = [f"{r.name}={Path(r.path).name}" for r in module.refs]
        lines.append("REF:" + ";".join(rf_parts))

    if module.jesl_cards:
        jc_parts = [f"{c.name}(q={len(c.questions)})" for c in module.jesl_cards]
        lines.append("JESL:" + ";".join(jc_parts))

    return "\n".join(lines) + "\n"


def compile_module(
    module: ModuleNode,
    *,
    base_dir: Path | None = None,
    target_override: str | None = None,
    verify_links: bool = True,
    kg_root: Path = DEFAULT_KNOWLEDGE_GRAPHS_DIR,
    approved_root: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
) -> CompiledBundle:
    """Compile a parsed ModuleNode into a budget-enforced L1 conduit (<= 1,024 B)."""
    links: LinkVerificationResult | None = None
    if verify_links:
        links = verify_refs(
            module,
            base_dir=base_dir,
            kg_root=kg_root,
            approved_root=approved_root,
            raise_on_error=True,
        )

    target_name, budget_cap = _pick_target(module, target_override)
    conduit = _emit_l1_conduit(module, target_name, min(budget_cap, L1_HARD_BUDGET_BYTES))
    raw_bytes = conduit.encode("utf-8")
    byte_len = len(raw_bytes)

    if byte_len > budget_cap or byte_len > L1_HARD_BUDGET_BYTES:
        raise AfmcL1BudgetExceededError(
            f"Compiled L1 conduit is {byte_len} bytes, exceeding cap {min(budget_cap, L1_HARD_BUDGET_BYTES)}B "
            f"(hard ceiling {L1_HARD_BUDGET_BYTES}B)",
            line=module.span.line,
            col=module.span.col,
        )

    return CompiledBundle(
        module=module,
        target_name=target_name,
        l1_conduit=conduit,
        l1_bytes=byte_len,
        budget_cap_bytes=min(budget_cap, L1_HARD_BUDGET_BYTES),
        sha256=hashlib.sha256(raw_bytes).hexdigest(),
        links=links,
    )


def compile_source(
    source: str,
    *,
    base_dir: Path | None = None,
    target_override: str | None = None,
    verify_links: bool = True,
    kg_root: Path = DEFAULT_KNOWLEDGE_GRAPHS_DIR,
    approved_root: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
) -> CompiledBundle:
    """Parse and compile AFMC v2.1 source text."""
    mod = parse_afmc(source)
    return compile_module(
        mod,
        base_dir=base_dir,
        target_override=target_override,
        verify_links=verify_links,
        kg_root=kg_root,
        approved_root=approved_root,
    )


def compile_file(
    path: Path,
    *,
    target_override: str | None = None,
    verify_links: bool = True,
    kg_root: Path = DEFAULT_KNOWLEDGE_GRAPHS_DIR,
    approved_root: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
) -> CompiledBundle:
    """Read, parse, link-verify, and compile an `.afmc` file."""
    p = Path(path).resolve()
    src = p.read_text(encoding="utf-8")
    return compile_source(
        src,
        base_dir=p.parent,
        target_override=target_override,
        verify_links=verify_links,
        kg_root=kg_root,
        approved_root=approved_root,
    )
```

### `src/afmc_v2/grammar.py` (`375` lines · `10056` B · SHA-256 `383bb163ecbb43f8`)

- **Exported / Defined Symbols (34):** `SourceSpan:L9`, `format:L17`, `AfmcError:L21`, `__init__:L26`, `AfmcSyntaxError:L35`, `AfmcBrokenRefError:L41`, `__init__:L46`, `AfmcL1BudgetExceededError:L65`, `AfmcVerifyError:L71`, `ExprNode:L83`, `LiteralExpr:L90`, `VarExpr:L95`, `UnaryExpr:L100`, `BinaryExpr:L106`, `ListExpr:L113`, `DictExpr:L118`, `expr_to_python:L122`, `expr_to_mpse_ast:L138`, `expr_to_compact_str:L179`, `TargetNode:L241`, `ConduitNode:L251`, `DeepRefNode:L259`, `IsaNode:L269`, `RefNode:L276`, `AxiomNode:L284`, `ExecNode:L292`, `GateNode:L300`, `MpseNode:L308`, `JeslQuestionNode:L317`, `JeslCardNode:L327`, `VerifyNode:L335`, `OracleNode:L344`, `ProofGateNode:L351`, `ModuleNode:L359`

```python
"""AFMC v2 Typed AST Grammar, Error Hierarchy, and MPSE MathExpr Lowering."""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class SourceSpan:
    """Exact 1-based source location span."""

    line: int
    col: int
    end_line: int | None = None
    end_col: int | None = None

    def format(self) -> str:
        return f"{self.line}:{self.col}"


class AfmcError(Exception):
    """Base fail-closed error for AFMC v2."""

    code: str = "AFMC_ERROR"

    def __init__(self, message: str, *, line: int = 1, col: int = 1, code: str | None = None) -> None:
        if code is not None:
            self.code = code
        self.line = line
        self.col = col
        self.detail = message
        super().__init__(f"{self.code} [{line}:{col}]: {message}")


class AfmcSyntaxError(AfmcError):
    """Fail-closed lexer/parser error with exact line:col diagnostics."""

    code = "AFMC_SYNTAX_ERROR"


class AfmcBrokenRefError(AfmcError):
    """Raised when an @REF target path does not exist on disk."""

    code = "AFMC_BROKEN_REF"

    def __init__(
        self,
        ref_name: str,
        raw_path: str,
        resolved_path: str,
        *,
        line: int = 1,
        col: int = 1,
    ) -> None:
        self.ref_name = ref_name
        self.raw_path = raw_path
        self.resolved_path = resolved_path
        super().__init__(
            f"@REF '{ref_name}' path does not exist on disk: raw={raw_path!r} resolved={resolved_path!r}",
            line=line,
            col=col,
        )


class AfmcL1BudgetExceededError(AfmcError):
    """Raised when compiled L1 target conduit or @TARGET budget exceeds 1,024 bytes."""

    code = "AFMC_L1_BUDGET_EXCEEDED"


class AfmcVerifyError(AfmcError):
    """Raised when @VERIFY / @ORACLE / @PROOF_GATE compilation or execution fails."""

    code = "AFMC_VERIFY_ERROR"


# ---------------------------------------------------------------------------
# Expression AST (for @AXIOM, @MPSE, @VERIFY(kind="mpse"))
# ---------------------------------------------------------------------------


@dataclass(frozen=True)
class ExprNode:
    """Base typed expression AST node."""

    span: SourceSpan


@dataclass(frozen=True)
class LiteralExpr(ExprNode):
    value: Any


@dataclass(frozen=True)
class VarExpr(ExprNode):
    name: str


@dataclass(frozen=True)
class UnaryExpr(ExprNode):
    op: str  # "not" | "neg" | "abs"
    operand: ExprNode


@dataclass(frozen=True)
class BinaryExpr(ExprNode):
    op: str  # "add" | "sub" | "mul" | "div" | "eq" | "neq" | "lt" | "lte" | "gt" | "gte" | "and" | "or"
    left: ExprNode
    right: ExprNode


@dataclass(frozen=True)
class ListExpr(ExprNode):
    elements: tuple[ExprNode, ...]


@dataclass(frozen=True)
class DictExpr(ExprNode):
    entries: tuple[tuple[str, ExprNode], ...]


def expr_to_python(expr: ExprNode) -> Any:
    """Evaluate static literal/container ExprNode into Python values."""
    if isinstance(expr, LiteralExpr):
        return expr.value
    if isinstance(expr, ListExpr):
        return [expr_to_python(e) for e in expr.elements]
    if isinstance(expr, DictExpr):
        return {k: expr_to_python(v) for k, v in expr.entries}
    if isinstance(expr, VarExpr):
        return expr.name
    if isinstance(expr, UnaryExpr) and expr.op == "neg" and isinstance(expr.operand, LiteralExpr):
        if isinstance(expr.operand.value, (int, float)):
            return -expr.operand.value
    return expr_to_mpse_ast(expr)


def expr_to_mpse_ast(expr: ExprNode) -> dict[str, Any]:
    """Lower an AFMC ExprNode into a JESL v3 MathExpr AST dict (`_tag`)."""
    if isinstance(expr, LiteralExpr):
        return {"_tag": "literal", "value": expr.value}
    if isinstance(expr, VarExpr):
        return {"_tag": "var", "name": expr.name}
    if isinstance(expr, DictExpr):
        raw = {k: expr_to_python(v) for k, v in expr.entries}
        if "_tag" in raw:
            return raw
        raise AfmcVerifyError(
            f"Dict expression in MPSE expr must include '_tag' or use infix math syntax, got keys={list(raw.keys())}",
            line=expr.span.line,
            col=expr.span.col,
        )
    if isinstance(expr, UnaryExpr):
        if expr.op == "not":
            return {"_tag": "not", "expr": expr_to_mpse_ast(expr.operand)}
        if expr.op == "abs":
            return {"_tag": "abs", "expr": expr_to_mpse_ast(expr.operand)}
        if expr.op == "neg":
            if isinstance(expr.operand, LiteralExpr) and isinstance(expr.operand.value, (int, float)):
                return {"_tag": "literal", "value": -expr.operand.value}
            return {
                "_tag": "sub",
                "left": {"_tag": "literal", "value": 0},
                "right": expr_to_mpse_ast(expr.operand),
            }
    if isinstance(expr, BinaryExpr):
        return {
            "_tag": expr.op,
            "left": expr_to_mpse_ast(expr.left),
            "right": expr_to_mpse_ast(expr.right),
        }
    raise AfmcVerifyError(
        f"Unsupported expression node in MPSE lowering: {type(expr).__name__}",
        line=expr.span.line,
        col=expr.span.col,
    )


def expr_to_compact_str(expr: ExprNode) -> str:
    """Compact human/L1 representation of an ExprNode."""
    if isinstance(expr, LiteralExpr):
        if isinstance(expr.value, bool):
            return "true" if expr.value else "false"
        return repr(expr.value) if isinstance(expr.value, str) else str(expr.value)
    if isinstance(expr, VarExpr):
        return expr.name
    if isinstance(expr, UnaryExpr):
        if expr.op == "not":
            return f"!({expr_to_compact_str(expr.operand)})"
        if expr.op == "abs":
            return f"abs({expr_to_compact_str(expr.operand)})"
        return f"-{expr_to_compact_str(expr.operand)}"
    if isinstance(expr, BinaryExpr):
        op_map = {
            "add": "+",
            "sub": "-",
            "mul": "*",
            "div": "/",
            "eq": "==",
            "neq": "!=",
            "lt": "<",
            "lte": "<=",
            "gt": ">",
            "gte": ">=",
            "and": "&&",
            "or": "||",
        }
        return f"({expr_to_compact_str(expr.left)}{op_map.get(expr.op, expr.op)}{expr_to_compact_str(expr.right)})"
    if isinstance(expr, ListExpr):
        return "[" + ",".join(expr_to_compact_str(e) for e in expr.elements) + "]"
    if isinstance(expr, DictExpr):
        return "{" + ",".join(f"{k}:{expr_to_compact_str(v)}" for k, v in expr.entries) + "}"
    return str(expr)


# ---------------------------------------------------------------------------
# Directive AST Nodes (14 AFMC v2.1 Directives)
# ---------------------------------------------------------------------------

SUPPORTED_DIRECTIVES: frozenset[str] = frozenset(
    {
        "MODULE",
        "ISA",
        "AXIOM",
        "EXEC",
        "GATE",
        "MPSE",
        "JESL_CARD",
        "VERIFY",
        "ORACLE",
        "PROOF_GATE",
        "REF",
        "TARGET",
        "CONDUIT",
        "DEEP_REF",
    }
)


@dataclass(frozen=True)
class TargetNode:
    name: str
    budget_bytes: int | None
    model: str | None
    tier: int | None
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class ConduitNode:
    name: str
    cap_bytes: int | None
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class DeepRefNode:
    graph: str
    via: str
    cards: tuple[str, ...]
    approved_cards: tuple[str, ...]
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class IsaNode:
    name: str
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class RefNode:
    name: str
    path: str
    kind: str | None
    span: SourceSpan


@dataclass(frozen=True)
class AxiomNode:
    name: str
    expr: ExprNode | None
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class ExecNode:
    name: str
    expr: ExprNode | None
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class GateNode:
    name: str
    mode: str
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class MpseNode:
    name: str
    expr: ExprNode | None
    raw_attrs: dict[str, ExprNode]
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class JeslQuestionNode:
    qid: str
    instructions: str
    expect: str
    true_criteria: str | None
    false_criteria: str | None
    span: SourceSpan


@dataclass(frozen=True)
class JeslCardNode:
    name: str
    questions: tuple[JeslQuestionNode, ...]
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class VerifyNode:
    name: str
    kind: str | None
    raw_attrs: dict[str, ExprNode]
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class OracleNode:
    name: str
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class ProofGateNode:
    name: str
    mode: str
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class ModuleNode:
    name: str
    version: str | None
    span: SourceSpan
    targets: tuple[TargetNode, ...] = field(default_factory=tuple)
    isas: tuple[IsaNode, ...] = field(default_factory=tuple)
    refs: tuple[RefNode, ...] = field(default_factory=tuple)
    axioms: tuple[AxiomNode, ...] = field(default_factory=tuple)
    execs: tuple[ExecNode, ...] = field(default_factory=tuple)
    gates: tuple[GateNode, ...] = field(default_factory=tuple)
    mpses: tuple[MpseNode, ...] = field(default_factory=tuple)
    jesl_cards: tuple[JeslCardNode, ...] = field(default_factory=tuple)
    verifies: tuple[VerifyNode, ...] = field(default_factory=tuple)
    oracles: tuple[OracleNode, ...] = field(default_factory=tuple)
    proof_gates: tuple[ProofGateNode, ...] = field(default_factory=tuple)
    conduits: tuple[ConduitNode, ...] = field(default_factory=tuple)
    deep_refs: tuple[DeepRefNode, ...] = field(default_factory=tuple)
```

### `src/afmc_v2/lexer.py` (`214` lines · `7708` B · SHA-256 `039ec408aaaf8b46`)

- **Exported / Defined Symbols (3):** `Token:L10`, `tokenize:L33`, `advance:L41`

```python
"""AFMC v2 Fail-Closed Lexer with Exact line:col Span Tracking."""
from __future__ import annotations

from dataclasses import dataclass

from afmc_v2.grammar import AfmcSyntaxError


@dataclass(frozen=True)
class Token:
    kind: str  # DIRECTIVE, IDENT, STRING, INT, FLOAT, BOOL, OP, LBRACE, RBRACE, LBRACK, RBRACK, LPAREN, RPAREN, SEMI, COLON, COMMA, EOF
    value: object
    lexeme: str
    line: int
    col: int


_TWO_CHAR_OPS = {"==", "!=", "<=", ">=", "&&", "||", "->"}
_ONE_CHAR_OPS = set("+-*/<>!=")
_PUNCT_MAP = {
    "{": "LBRACE",
    "}": "RBRACE",
    "[": "LBRACK",
    "]": "RBRACK",
    "(": "LPAREN",
    ")": "RPAREN",
    ";": "SEMI",
    ":": "COLON",
    ",": "COMMA",
}


def tokenize(source: str) -> list[Token]:
    """Tokenize AFMC v2 source into a token stream ending with EOF."""
    tokens: list[Token] = []
    n = len(source)
    i = 0
    line = 1
    col = 1

    def advance(count: int = 1) -> None:
        nonlocal i, line, col
        for _ in range(count):
            if i >= n:
                return
            ch = source[i]
            i += 1
            if ch == "\n":
                line += 1
                col = 1
            else:
                col += 1

    while i < n:
        ch = source[i]

        # Whitespace
        if ch in " \t\r\n":
            advance(1)
            continue

        # Single-line comment // or #
        if source.startswith("//", i) or ch == "#":
            while i < n and source[i] != "\n":
                advance(1)
            continue

        # Block comment /* ... */
        if source.startswith("/*", i):
            start_line, start_col = line, col
            advance(2)
            closed = False
            while i < n:
                if source.startswith("*/", i):
                    advance(2)
                    closed = True
                    break
                advance(1)
            if not closed:
                raise AfmcSyntaxError("Unterminated block comment '/*'", line=start_line, col=start_col)
            continue

        # Directive @NAME
        if ch == "@":
            start_line, start_col = line, col
            advance(1)
            if i >= n or not (source[i].isalpha() or source[i] == "_"):
                raise AfmcSyntaxError("Expected directive identifier after '@'", line=start_line, col=start_col)
            buf: list[str] = []
            while i < n and (source[i].isalnum() or source[i] == "_"):
                buf.append(source[i])
                advance(1)
            name = "".join(buf)
            tokens.append(Token("DIRECTIVE", name.upper(), "@" + name, start_line, start_col))
            continue

        # String literal "..." or '...'
        if ch in ('"', "'"):
            quote = ch
            start_line, start_col = line, col
            advance(1)
            chars: list[str] = []
            closed = False
            while i < n:
                c = source[i]
                if c == "\\":
                    advance(1)
                    if i >= n:
                        raise AfmcSyntaxError("Unterminated escape in string literal", line=start_line, col=start_col)
                    esc = source[i]
                    esc_map = {"n": "\n", "t": "\t", "r": "\r", "\\": "\\", '"': '"', "'": "'"}
                    chars.append(esc_map.get(esc, esc))
                    advance(1)
                    continue
                if c == quote:
                    advance(1)
                    closed = True
                    break
                chars.append(c)
                advance(1)
            if not closed:
                raise AfmcSyntaxError(f"Unterminated string literal ({quote})", line=start_line, col=start_col)
            val = "".join(chars)
            tokens.append(Token("STRING", val, quote + val + quote, start_line, start_col))
            continue

        # Number literal (INT or FLOAT)
        if ch.isdigit():
            start_line, start_col = line, col
            num_chars: list[str] = []
            is_float = False
            while i < n and source[i].isdigit():
                num_chars.append(source[i])
                advance(1)
            if i < n and source[i] == "." and i + 1 < n and source[i + 1].isdigit():
                is_float = True
                num_chars.append(".")
                advance(1)
                while i < n and source[i].isdigit():
                    num_chars.append(source[i])
                    advance(1)
            if i < n and source[i] in ("e", "E"):
                is_float = True
                num_chars.append(source[i])
                advance(1)
                if i < n and source[i] in ("+", "-"):
                    num_chars.append(source[i])
                    advance(1)
                if i >= n or not source[i].isdigit():
                    raise AfmcSyntaxError("Invalid exponent in numeric literal", line=start_line, col=start_col)
                while i < n and source[i].isdigit():
                    num_chars.append(source[i])
                    advance(1)
            # Optional B suffix on integer budget like 1024B
            if not is_float and i < n and source[i] in ("B", "b") and (i + 1 >= n or not (source[i + 1].isalnum() or source[i + 1] == "_")):
                lex_num = "".join(num_chars)
                b_char = source[i]
                advance(1)
                tokens.append(Token("BYTES", int(lex_num), lex_num + b_char, start_line, start_col))
                continue
            if i < n and (source[i].isalpha() or source[i] == "_"):
                raise AfmcSyntaxError(f"Invalid numeric literal suffix starting with {source[i]!r}", line=start_line, col=start_col)
            lex = "".join(num_chars)
            if is_float:
                tokens.append(Token("FLOAT", float(lex), lex, start_line, start_col))
            else:
                tokens.append(Token("INT", int(lex), lex, start_line, start_col))
            continue

        # Identifier / Keyword / Bool / null
        if ch.isalpha() or ch == "_":
            start_line, start_col = line, col
            id_chars: list[str] = []
            while i < n and (source[i].isalnum() or source[i] in ("_", ".")):
                # Do not swallow trailing dot
                if source[i] == "." and (i + 1 >= n or not (source[i + 1].isalnum() or source[i + 1] == "_")):
                    break
                id_chars.append(source[i])
                advance(1)
            lex = "".join(id_chars)
            low = lex.lower()
            if low == "true":
                tokens.append(Token("BOOL", True, lex, start_line, start_col))
            elif low == "false":
                tokens.append(Token("BOOL", False, lex, start_line, start_col))
            elif low in ("null", "none"):
                tokens.append(Token("NULL", None, lex, start_line, start_col))
            else:
                tokens.append(Token("IDENT", lex, lex, start_line, start_col))
            continue

        # Two-char operators
        if i + 1 < n and source[i : i + 2] in _TWO_CHAR_OPS:
            op = source[i : i + 2]
            tokens.append(Token("OP", op, op, line, col))
            advance(2)
            continue

        # Single-char operators
        if ch in _ONE_CHAR_OPS:
            tokens.append(Token("OP", ch, ch, line, col))
            advance(1)
            continue

        # Punctuation
        if ch in _PUNCT_MAP:
            tokens.append(Token(_PUNCT_MAP[ch], ch, ch, line, col))
            advance(1)
            continue

        raise AfmcSyntaxError(f"Unexpected character {ch!r}", line=line, col=col)

    tokens.append(Token("EOF", None, "", line, col))
    return tokens
```

### `src/afmc_v2/link_verifier.py` (`351` lines · `11350` B · SHA-256 `9a481ea6743becef`)

- **Exported / Defined Symbols (12):** `ResolvedRef:L22`, `VerifiedDeepRefCard:L33`, `to_dict:L46`, `LinkVerificationResult:L61`, `resolve_ref_path:L70`, `_sha256_file:L82`, `_resolve_graph_dir:L87`, `_resolve_approved_dir:L94`, `_verify_deep_ref_card:L101`, `_verify_approved_mailbox_card:L142`, `verify_deep_refs:L188`, `verify_refs:L281`

```python
"""AFMC v2.1 Fail-Closed @REF and @DEEP_REF Disk Link Verifier."""
from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from pathlib import Path

from afmc_v2.grammar import AfmcBrokenRefError, DeepRefNode, ModuleNode

_LINE_ANCHOR_RE = re.compile(r"#L\d+(?:-L?\d+)?$")

DEFAULT_KNOWLEDGE_GRAPHS_DIR = Path(
    "$FRACTAL_HOME/brains/ars-umbris"
)
DEFAULT_AU_MAILBOX_APPROVED_DIR = Path(
    "$FRACTAL_HOME/au-mailbox/approved"
)


@dataclass(frozen=True)
class ResolvedRef:
    name: str
    raw_path: str
    resolved_path: Path
    exists: bool
    kind: str | None
    line: int
    col: int


@dataclass(frozen=True)
class VerifiedDeepRefCard:
    graph: str
    via: str
    stem: str
    layer: str
    relpath: str
    abs_path: str
    bytes: int
    sha256: str
    status: str  # "CANON_DISK" | "APPROVED_MAILBOX"
    line: int
    col: int

    def to_dict(self) -> dict[str, object]:
        return {
            "graph": self.graph,
            "via": self.via,
            "stem": self.stem,
            "layer": self.layer,
            "relpath": self.relpath,
            "abs_path": self.abs_path,
            "bytes": self.bytes,
            "sha256": self.sha256,
            "status": self.status,
        }


@dataclass(frozen=True)
class LinkVerificationResult:
    ok: bool
    resolved: dict[str, Path]
    details: tuple[ResolvedRef, ...]
    broken: tuple[ResolvedRef, ...]
    deep_ref_cards: tuple[VerifiedDeepRefCard, ...] = ()
    approved_mailbox_cards: tuple[VerifiedDeepRefCard, ...] = ()


def resolve_ref_path(raw_path: str, *, base_dir: Path | None = None) -> Path:
    """Resolve a raw @REF path (supporting file:// URIs, #L line anchors, ~, and relative paths)."""
    cleaned = raw_path.strip()
    if cleaned.startswith("file://"):
        cleaned = cleaned[len("file://") :]
    cleaned = _LINE_ANCHOR_RE.sub("", cleaned)
    p = Path(cleaned).expanduser()
    if not p.is_absolute() and base_dir is not None:
        p = base_dir / p
    return p.resolve(strict=False)


def _sha256_file(path: Path) -> tuple[int, str]:
    raw = path.read_bytes()
    return len(raw), hashlib.sha256(raw).hexdigest()


def _resolve_graph_dir(dr: DeepRefNode, *, base_dir: Path | None, kg_root: Path) -> Path:
    raw_dir = dr.attrs.get("graph_dir")
    if raw_dir:
        return resolve_ref_path(str(raw_dir), base_dir=base_dir)
    return (kg_root / dr.graph).resolve(strict=False)


def _resolve_approved_dir(dr: DeepRefNode, *, base_dir: Path | None, approved_root: Path) -> Path:
    raw_dir = dr.attrs.get("approved_dir")
    if raw_dir:
        return resolve_ref_path(str(raw_dir), base_dir=base_dir)
    return approved_root.resolve(strict=False)


def _verify_deep_ref_card(
    dr: DeepRefNode,
    stem: str,
    graph_dir: Path,
) -> VerifiedDeepRefCard | None:
    for sub in ("cards", "episodes", "sources"):
        cand = graph_dir / sub / f"{stem}.md"
        if cand.is_file():
            nbytes, digest = _sha256_file(cand)
            return VerifiedDeepRefCard(
                graph=dr.graph,
                via=dr.via,
                stem=stem,
                layer=sub,
                relpath=f"{sub}/{stem}.md",
                abs_path=str(cand),
                bytes=nbytes,
                sha256=digest,
                status="CANON_DISK",
                line=dr.span.line,
                col=dr.span.col,
            )
    root_cand = graph_dir / f"{stem}.md"
    if root_cand.is_file():
        nbytes, digest = _sha256_file(root_cand)
        return VerifiedDeepRefCard(
            graph=dr.graph,
            via=dr.via,
            stem=stem,
            layer="root",
            relpath=f"{stem}.md",
            abs_path=str(root_cand),
            bytes=nbytes,
            sha256=digest,
            status="CANON_DISK",
            line=dr.span.line,
            col=dr.span.col,
        )
    return None


def _verify_approved_mailbox_card(
    dr: DeepRefNode,
    entry: str,
    approved_dir: Path,
) -> VerifiedDeepRefCard | None:
    if not approved_dir.is_dir():
        return None
    exact = approved_dir / entry
    if not exact.is_file() and not entry.endswith(".md"):
        exact = approved_dir / f"{entry}.md"
    if exact.is_file():
        nbytes, digest = _sha256_file(exact)
        return VerifiedDeepRefCard(
            graph=dr.graph,
            via=dr.via,
            stem=exact.stem,
            layer="au_mailbox_approved",
            relpath=exact.name,
            abs_path=str(exact),
            bytes=nbytes,
            sha256=digest,
            status="APPROVED_MAILBOX",
            line=dr.span.line,
            col=dr.span.col,
        )
    # Strict exact stem equality only (zero substring fallback matching).
    matches = [p for p in approved_dir.glob("*.md") if p.stem == entry]
    if len(matches) == 1:
        matched = matches[0]
        nbytes, digest = _sha256_file(matched)
        return VerifiedDeepRefCard(
            graph=dr.graph,
            via=dr.via,
            stem=matched.stem,
            layer="au_mailbox_approved",
            relpath=matched.name,
            abs_path=str(matched),
            bytes=nbytes,
            sha256=digest,
            status="APPROVED_MAILBOX",
            line=dr.span.line,
            col=dr.span.col,
        )
    return None


def verify_deep_refs(
    module: ModuleNode,
    *,
    base_dir: Path | None = None,
    kg_root: Path = DEFAULT_KNOWLEDGE_GRAPHS_DIR,
    approved_root: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
    raise_on_error: bool = True,
) -> tuple[tuple[VerifiedDeepRefCard, ...], tuple[VerifiedDeepRefCard, ...], list[ResolvedRef]]:
    """Verify every @DEEP_REF card stem (and optional au-mailbox/approved/ card) on disk."""
    canon_cards: list[VerifiedDeepRefCard] = []
    approved_cards: list[VerifiedDeepRefCard] = []
    broken: list[ResolvedRef] = []

    for dr in module.deep_refs:
        graph_dir = _resolve_graph_dir(dr, base_dir=base_dir, kg_root=kg_root)
        if not graph_dir.is_dir():
            item = ResolvedRef(
                name=f"{dr.graph}",
                raw_path=str(graph_dir),
                resolved_path=graph_dir,
                exists=False,
                kind="deep_ref_graph",
                line=dr.span.line,
                col=dr.span.col,
            )
            broken.append(item)
            if raise_on_error:
                raise AfmcBrokenRefError(
                    f"deep_ref:{dr.graph}",
                    dr.graph,
                    str(graph_dir),
                    line=dr.span.line,
                    col=dr.span.col,
                )
            continue

        for stem in dr.cards:
            verified = _verify_deep_ref_card(dr, stem, graph_dir)
            if verified is not None:
                canon_cards.append(verified)
            else:
                expected_loc = str(graph_dir / "cards" / f"{stem}.md")
                broken.append(
                    ResolvedRef(
                        name=f"{dr.graph}:{stem}",
                        raw_path=stem,
                        resolved_path=Path(expected_loc),
                        exists=False,
                        kind="deep_ref_card",
                        line=dr.span.line,
                        col=dr.span.col,
                    )
                )
                if raise_on_error:
                    raise AfmcBrokenRefError(
                        f"deep_ref:{dr.graph}:{stem}",
                        stem,
                        expected_loc,
                        line=dr.span.line,
                        col=dr.span.col,
                    )

        if dr.approved_cards:
            approved_dir = _resolve_approved_dir(dr, base_dir=base_dir, approved_root=approved_root)
            for entry in dr.approved_cards:
                verified_app = _verify_approved_mailbox_card(dr, entry, approved_dir)
                if verified_app is not None:
                    approved_cards.append(verified_app)
                else:
                    expected_loc = str(approved_dir / entry)
                    broken.append(
                        ResolvedRef(
                            name=f"{dr.graph}:approved:{entry}",
                            raw_path=entry,
                            resolved_path=Path(expected_loc),
                            exists=False,
                            kind="deep_ref_approved",
                            line=dr.span.line,
                            col=dr.span.col,
                        )
                    )
                    if raise_on_error:
                        raise AfmcBrokenRefError(
                            f"deep_ref_approved:{dr.graph}:{entry}",
                            entry,
                            expected_loc,
                            line=dr.span.line,
                            col=dr.span.col,
                        )

    return tuple(canon_cards), tuple(approved_cards), broken


def verify_refs(
    module: ModuleNode,
    *,
    base_dir: Path | None = None,
    kg_root: Path = DEFAULT_KNOWLEDGE_GRAPHS_DIR,
    approved_root: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
    raise_on_error: bool = True,
) -> LinkVerificationResult:
    """Verify every @REF path and every @DEEP_REF disk card in a parsed ModuleNode."""
    resolved_map: dict[str, Path] = {}
    details: list[ResolvedRef] = []
    broken: list[ResolvedRef] = []

    for ref in module.refs:
        resolved = resolve_ref_path(ref.path, base_dir=base_dir)
        exists = resolved.exists()
        item = ResolvedRef(
            name=ref.name,
            raw_path=ref.path,
            resolved_path=resolved,
            exists=exists,
            kind=ref.kind,
            line=ref.span.line,
            col=ref.span.col,
        )
        details.append(item)
        if exists:
            resolved_map[ref.name] = resolved
        else:
            broken.append(item)
            if raise_on_error:
                raise AfmcBrokenRefError(
                    ref.name,
                    ref.path,
                    str(resolved),
                    line=ref.span.line,
                    col=ref.span.col,
                )

    canon_cards, approved_cards, deep_broken = verify_deep_refs(
        module,
        base_dir=base_dir,
        kg_root=kg_root,
        approved_root=approved_root,
        raise_on_error=raise_on_error,
    )
    for card in (*canon_cards, *approved_cards):
        key = f"{card.graph}:{card.stem}"
        card_path = Path(card.abs_path)
        resolved_map[key] = card_path
        details.append(
            ResolvedRef(
                name=key,
                raw_path=card.stem,
                resolved_path=card_path,
                exists=True,
                kind="deep_ref_card" if card.status == "CANON_DISK" else "deep_ref_approved",
                line=card.line,
                col=card.col,
            )
        )
    broken.extend(deep_broken)

    return LinkVerificationResult(
        ok=len(broken) == 0,
        resolved=resolved_map,
        details=tuple(details),
        broken=tuple(broken),
        deep_ref_cards=canon_cards,
        approved_mailbox_cards=approved_cards,
    )
```

### `src/afmc_v2/parser.py` (`603` lines · `25751` B · SHA-256 `9ec45739b31d39b3`)

- **Exported / Defined Symbols (36):** `_Parser:L37`, `__init__:L38`, `cur:L42`, `peek:L45`, `advance:L49`, `error:L55`, `expect:L59`, `expect_ident:L67`, `match:L73`, `parse_expr:L85`, `_parse_or:L88`, `_parse_and:L96`, `_parse_eq:L104`, `_parse_rel:L112`, `_parse_add:L121`, `_parse_mul:L129`, `_parse_unary:L137`, `_parse_primary:L147`, `_parse_dict_expr:L181`, `_parse_kv_block:L206`, `parse_module:L230`, `dispatch_directive:L255`, `_parse_target:L330`, `_parse_isa:L368`, `_parse_ref:L381`, `_parse_axiom:L402`, `_parse_exec:L417`, `_parse_gate:L432`, `_parse_mpse:L443`, `_parse_jesl_card:L449`, `_parse_verify:L507`, `_parse_oracle:L525`, `_parse_proof_gate:L530`, `_parse_conduit:L541`, `_parse_deep_ref:L559`, `parse_afmc:L599`

```python
"""AFMC v2 Recursive-Descent Parser producing a Typed AST with Fail-Closed line:col Errors."""
from __future__ import annotations

from typing import Any

from afmc_v2.grammar import (
    SUPPORTED_DIRECTIVES,
    AfmcSyntaxError,
    AxiomNode,
    BinaryExpr,
    ConduitNode,
    DeepRefNode,
    DictExpr,
    ExecNode,
    ExprNode,
    GateNode,
    IsaNode,
    JeslCardNode,
    JeslQuestionNode,
    ListExpr,
    LiteralExpr,
    ModuleNode,
    MpseNode,
    OracleNode,
    ProofGateNode,
    RefNode,
    SourceSpan,
    TargetNode,
    UnaryExpr,
    VarExpr,
    VerifyNode,
    expr_to_python,
)
from afmc_v2.lexer import Token, tokenize


class _Parser:
    def __init__(self, tokens: list[Token]) -> None:
        self.tokens = tokens
        self.pos = 0

    def cur(self) -> Token:
        return self.tokens[self.pos]

    def peek(self, offset: int = 1) -> Token:
        idx = min(self.pos + offset, len(self.tokens) - 1)
        return self.tokens[idx]

    def advance(self) -> Token:
        tok = self.tokens[self.pos]
        if tok.kind != "EOF":
            self.pos += 1
        return tok

    def error(self, msg: str, tok: Token | None = None) -> AfmcSyntaxError:
        t = tok or self.cur()
        return AfmcSyntaxError(msg, line=t.line, col=t.col)

    def expect(self, kind: str, value: object | None = None) -> Token:
        tok = self.cur()
        if tok.kind != kind:
            raise self.error(f"Expected {kind}, got {tok.kind} ({tok.lexeme!r})", tok)
        if value is not None and tok.value != value:
            raise self.error(f"Expected {value!r}, got {tok.value!r}", tok)
        return self.advance()

    def expect_ident(self, what: str = "identifier") -> Token:
        tok = self.cur()
        if tok.kind != "IDENT":
            raise self.error(f"Expected {what}, got {tok.kind} ({tok.lexeme!r})", tok)
        return self.advance()

    def match(self, kind: str, value: object | None = None) -> Token | None:
        tok = self.cur()
        if tok.kind != kind:
            return None
        if value is not None and tok.value != value:
            return None
        return self.advance()

    # -----------------------------------------------------------------------
    # Expressions (precedence climbing)
    # -----------------------------------------------------------------------

    def parse_expr(self) -> ExprNode:
        return self._parse_or()

    def _parse_or(self) -> ExprNode:
        left = self._parse_and()
        while self.cur().kind == "OP" and self.cur().value == "||":
            self.advance()
            right = self._parse_and()
            left = BinaryExpr(span=left.span, op="or", left=left, right=right)
        return left

    def _parse_and(self) -> ExprNode:
        left = self._parse_eq()
        while self.cur().kind == "OP" and self.cur().value == "&&":
            self.advance()
            right = self._parse_eq()
            left = BinaryExpr(span=left.span, op="and", left=left, right=right)
        return left

    def _parse_eq(self) -> ExprNode:
        left = self._parse_rel()
        while self.cur().kind == "OP" and self.cur().value in ("==", "!="):
            op = "eq" if self.advance().value == "==" else "neq"
            right = self._parse_rel()
            left = BinaryExpr(span=left.span, op=op, left=left, right=right)
        return left

    def _parse_rel(self) -> ExprNode:
        left = self._parse_add()
        op_map = {"<": "lt", "<=": "lte", ">": "gt", ">=": "gte"}
        while self.cur().kind == "OP" and self.cur().value in op_map:
            op = op_map[str(self.advance().value)]
            right = self._parse_add()
            left = BinaryExpr(span=left.span, op=op, left=left, right=right)
        return left

    def _parse_add(self) -> ExprNode:
        left = self._parse_mul()
        while self.cur().kind == "OP" and self.cur().value in ("+", "-"):
            op = "add" if self.advance().value == "+" else "sub"
            right = self._parse_mul()
            left = BinaryExpr(span=left.span, op=op, left=left, right=right)
        return left

    def _parse_mul(self) -> ExprNode:
        left = self._parse_unary()
        while self.cur().kind == "OP" and self.cur().value in ("*", "/"):
            op = "mul" if self.advance().value == "*" else "div"
            right = self._parse_unary()
            left = BinaryExpr(span=left.span, op=op, left=left, right=right)
        return left

    def _parse_unary(self) -> ExprNode:
        tok = self.cur()
        if tok.kind == "OP" and tok.value == "!":
            self.advance()
            return UnaryExpr(span=SourceSpan(tok.line, tok.col), op="not", operand=self._parse_unary())
        if tok.kind == "OP" and tok.value == "-":
            self.advance()
            return UnaryExpr(span=SourceSpan(tok.line, tok.col), op="neg", operand=self._parse_unary())
        return self._parse_primary()

    def _parse_primary(self) -> ExprNode:
        tok = self.cur()
        span = SourceSpan(tok.line, tok.col)
        if tok.kind in ("STRING", "INT", "FLOAT", "BYTES", "BOOL", "NULL"):
            self.advance()
            return LiteralExpr(span=span, value=tok.value)
        if tok.kind == "LPAREN":
            self.advance()
            inner = self.parse_expr()
            self.expect("RPAREN")
            return inner
        if tok.kind == "LBRACK":
            self.advance()
            elems: list[ExprNode] = []
            while self.cur().kind != "RBRACK":
                if self.cur().kind == "EOF":
                    raise self.error("Unterminated list literal '['", tok)
                elems.append(self.parse_expr())
                if not self.match("COMMA"):
                    break
            self.expect("RBRACK")
            return ListExpr(span=span, elements=tuple(elems))
        if tok.kind == "LBRACE":
            return self._parse_dict_expr()
        if tok.kind == "IDENT":
            self.advance()
            # Support abs(x)
            if tok.value == "abs" and self.match("LPAREN"):
                arg = self.parse_expr()
                self.expect("RPAREN")
                return UnaryExpr(span=span, op="abs", operand=arg)
            return VarExpr(span=span, name=str(tok.value))
        raise self.error(f"Unexpected token in expression: {tok.kind} ({tok.lexeme!r})", tok)

    def _parse_dict_expr(self) -> DictExpr:
        open_tok = self.expect("LBRACE")
        entries: list[tuple[str, ExprNode]] = []
        while self.cur().kind != "RBRACE":
            if self.cur().kind == "EOF":
                raise self.error("Unterminated object literal '{'", open_tok)
            key_tok = self.cur()
            if key_tok.kind in ("STRING", "IDENT"):
                self.advance()
                key = str(key_tok.value)
            else:
                raise self.error(f"Expected object key (string or identifier), got {key_tok.kind}", key_tok)
            if not (self.match("COLON") or self.match("OP", "=")):
                raise self.error("Expected ':' or '=' after object key", self.cur())
            val = self.parse_expr()
            entries.append((key, val))
            if not (self.match("COMMA") or self.match("SEMI")):
                break
        self.expect("RBRACE")
        return DictExpr(span=SourceSpan(open_tok.line, open_tok.col), entries=tuple(entries))

    # -----------------------------------------------------------------------
    # Key-value statement blocks inside directives
    # -----------------------------------------------------------------------

    def _parse_kv_block(self) -> tuple[dict[str, ExprNode], dict[str, Any]]:
        open_tok = self.expect("LBRACE")
        raw: dict[str, ExprNode] = {}
        vals: dict[str, Any] = {}
        while self.cur().kind != "RBRACE":
            if self.cur().kind == "EOF":
                raise self.error("Unterminated block '{'", open_tok)
            k_tok = self.expect_ident("attribute key")
            key = str(k_tok.value).lower()
            if not (self.match("OP", "=") or self.match("COLON")):
                raise self.error(f"Expected '=' or ':' after attribute {key!r}", self.cur())
            expr = self.parse_expr()
            raw[key] = expr
            vals[key] = expr_to_python(expr)
            if not (self.match("SEMI") or self.match("COMMA")):
                if self.cur().kind != "RBRACE":
                    raise self.error(f"Expected ';' or ',' after attribute {key!r}", self.cur())
        self.expect("RBRACE")
        return raw, vals

    # -----------------------------------------------------------------------
    # Top-level module & directives
    # -----------------------------------------------------------------------

    def parse_module(self) -> ModuleNode:
        targets: list[TargetNode] = []
        isas: list[IsaNode] = []
        refs: list[RefNode] = []
        axioms: list[AxiomNode] = []
        execs: list[ExecNode] = []
        gates: list[GateNode] = []
        mpses: list[MpseNode] = []
        jesl_cards: list[JeslCardNode] = []
        verifies: list[VerifyNode] = []
        oracles: list[OracleNode] = []
        proof_gates: list[ProofGateNode] = []
        conduits: list[ConduitNode] = []
        deep_refs: list[DeepRefNode] = []

        if self.cur().kind != "DIRECTIVE" or self.cur().value != "MODULE":
            raise self.error("AFMC v2.1 file must begin with @MODULE <name> [VERSION \"...\"]")

        mod_tok = self.advance()
        mod_name = str(self.expect_ident("module name").value)
        version: str | None = None
        if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "VERSION":
            self.advance()
            version = str(self.expect("STRING").value)

        def dispatch_directive(target_container_close: str | None = None) -> None:
            while True:
                tok = self.cur()
                if target_container_close and tok.kind == target_container_close:
                    self.advance()
                    return
                if tok.kind == "EOF":
                    if target_container_close:
                        raise self.error(f"Expected closing '}}' for @MODULE {mod_name}", mod_tok)
                    return
                if tok.kind != "DIRECTIVE":
                    raise self.error(f"Expected @DIRECTIVE, got {tok.kind} ({tok.lexeme!r})", tok)
                d_tok = self.advance()
                d_name = str(d_tok.value)
                if d_name not in SUPPORTED_DIRECTIVES:
                    raise self.error(f"Unknown AFMC v2.1 directive @{d_name}", d_tok)
                if d_name == "MODULE":
                    raise self.error("Nested or duplicate @MODULE directive is not allowed", d_tok)
                span = SourceSpan(d_tok.line, d_tok.col)

                if d_name == "TARGET":
                    targets.append(self._parse_target(span))
                elif d_name == "ISA":
                    isas.append(self._parse_isa(span))
                elif d_name == "REF":
                    refs.append(self._parse_ref(span))
                elif d_name == "AXIOM":
                    axioms.append(self._parse_axiom(span))
                elif d_name == "EXEC":
                    execs.append(self._parse_exec(span))
                elif d_name == "GATE":
                    gates.append(self._parse_gate(span))
                elif d_name == "MPSE":
                    mpses.append(self._parse_mpse(span))
                elif d_name == "JESL_CARD":
                    jesl_cards.append(self._parse_jesl_card(span))
                elif d_name == "VERIFY":
                    verifies.append(self._parse_verify(span))
                elif d_name == "ORACLE":
                    oracles.append(self._parse_oracle(span))
                elif d_name == "PROOF_GATE":
                    proof_gates.append(self._parse_proof_gate(span))
                elif d_name == "CONDUIT":
                    conduits.append(self._parse_conduit(span))
                elif d_name == "DEEP_REF":
                    deep_refs.append(self._parse_deep_ref(span))

        if self.match("LBRACE"):
            dispatch_directive("RBRACE")
            if self.cur().kind != "EOF":
                raise self.error(f"Unexpected trailing token outside @MODULE block: {self.cur().lexeme!r}")
        elif self.match("SEMI"):
            dispatch_directive(None)
        else:
            raise self.error("Expected '{' or ';' after @MODULE header", self.cur())

        return ModuleNode(
            name=mod_name,
            version=version,
            span=SourceSpan(mod_tok.line, mod_tok.col),
            targets=tuple(targets),
            isas=tuple(isas),
            refs=tuple(refs),
            axioms=tuple(axioms),
            execs=tuple(execs),
            gates=tuple(gates),
            mpses=tuple(mpses),
            jesl_cards=tuple(jesl_cards),
            verifies=tuple(verifies),
            oracles=tuple(oracles),
            proof_gates=tuple(proof_gates),
            conduits=tuple(conduits),
            deep_refs=tuple(deep_refs),
        )

    def _parse_target(self, span: SourceSpan) -> TargetNode:
        name = str(self.expect_ident("target name").value)
        budget: int | None = None
        model: str | None = None
        tier: int | None = None
        attrs: dict[str, Any] = {}

        while self.cur().kind == "IDENT":
            kw = str(self.cur().value).upper()
            if kw == "BUDGET":
                self.advance()
                btok = self.cur()
                if btok.kind not in ("INT", "BYTES"):
                    raise self.error("Expected integer byte budget after BUDGET", btok)
                self.advance()
                budget = int(btok.value)
            elif kw == "MODEL":
                self.advance()
                model = str(self.expect("STRING").value)
            elif kw == "TIER":
                self.advance()
                tier = int(self.expect("INT").value)
            else:
                raise self.error(f"Unexpected keyword {kw!r} in @TARGET header", self.cur())

        if self.cur().kind == "LBRACE":
            _, attrs = self._parse_kv_block()
            if "budget" in attrs and budget is None:
                budget = int(attrs["budget"])
            if "model" in attrs and model is None:
                model = str(attrs["model"])
            if "tier" in attrs and tier is None:
                tier = int(attrs["tier"])
        else:
            self.expect("SEMI")

        return TargetNode(name=name, budget_bytes=budget, model=model, tier=tier, attrs=attrs, span=span)

    def _parse_isa(self, span: SourceSpan) -> IsaNode:
        name = str(self.expect_ident("ISA name").value)
        attrs: dict[str, Any] = {}
        if self.cur().kind == "LBRACE":
            _, attrs = self._parse_kv_block()
        elif self.match("OP", "=") or self.match("COLON"):
            expr = self.parse_expr()
            attrs["value"] = expr_to_python(expr)
            self.expect("SEMI")
        else:
            self.expect("SEMI")
        return IsaNode(name=name, attrs=attrs, span=span)

    def _parse_ref(self, span: SourceSpan) -> RefNode:
        if self.cur().kind == "STRING":
            path = str(self.advance().value)
            name = path
        else:
            name = str(self.expect_ident("@REF name").value)
            if not (self.match("OP", "=") or self.match("COLON")):
                raise self.error("Expected '=' or ':' after @REF name", self.cur())
            path = str(self.expect("STRING").value)
        kind: str | None = None
        if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "KIND":
            self.advance()
            ktok = self.cur()
            if ktok.kind in ("IDENT", "STRING"):
                self.advance()
                kind = str(ktok.value)
            else:
                raise self.error("Expected KIND identifier or string", ktok)
        self.expect("SEMI")
        return RefNode(name=name, path=path, kind=kind, span=span)

    def _parse_axiom(self, span: SourceSpan) -> AxiomNode:
        name = str(self.expect_ident("axiom name").value)
        expr: ExprNode | None = None
        attrs: dict[str, Any] = {}
        if self.cur().kind == "LBRACE":
            raw, attrs = self._parse_kv_block()
            if "expr" in raw:
                expr = raw["expr"]
        elif self.match("COLON") or self.match("OP", "="):
            expr = self.parse_expr()
            self.expect("SEMI")
        else:
            raise self.error("Expected '{', ':', or '=' after @AXIOM name", self.cur())
        return AxiomNode(name=name, expr=expr, attrs=attrs, span=span)

    def _parse_exec(self, span: SourceSpan) -> ExecNode:
        name = str(self.expect_ident("exec name").value)
        expr: ExprNode | None = None
        attrs: dict[str, Any] = {}
        if self.cur().kind == "LBRACE":
            raw, attrs = self._parse_kv_block()
            if "expr" in raw:
                expr = raw["expr"]
        elif self.match("COLON") or self.match("OP", "="):
            expr = self.parse_expr()
            self.expect("SEMI")
        else:
            raise self.error("Expected '{', ':', or '=' after @EXEC name", self.cur())
        return ExecNode(name=name, expr=expr, attrs=attrs, span=span)

    def _parse_gate(self, span: SourceSpan) -> GateNode:
        name = str(self.expect_ident("gate name").value)
        mode = "FAIL_CLOSED"
        if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "MODE":
            self.advance()
            mode = str(self.expect_ident("gate mode").value).upper()
        _, attrs = self._parse_kv_block()
        if "mode" in attrs:
            mode = str(attrs["mode"]).upper()
        return GateNode(name=name, mode=mode, attrs=attrs, span=span)

    def _parse_mpse(self, span: SourceSpan) -> MpseNode:
        name = str(self.expect_ident("MPSE block name").value)
        raw, attrs = self._parse_kv_block()
        expr = raw.get("expr") or raw.get("invariant")
        return MpseNode(name=name, expr=expr, raw_attrs=raw, attrs=attrs, span=span)

    def _parse_jesl_card(self, span: SourceSpan) -> JeslCardNode:
        name = str(self.expect_ident("JESL card name").value)
        open_tok = self.expect("LBRACE")
        questions: list[JeslQuestionNode] = []
        attrs: dict[str, Any] = {}

        while self.cur().kind != "RBRACE":
            if self.cur().kind == "EOF":
                raise self.error("Unterminated @JESL_CARD block '{'", open_tok)
            k_tok = self.expect_ident("JESL_CARD directive or key")
            kw = str(k_tok.value).upper()
            if kw == "QUESTION":
                qid = str(self.expect_ident("question id").value)
                instructions = str(self.expect("STRING").value)
                expect_val = "YES"
                true_crit: str | None = None
                false_crit: str | None = None
                if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "EXPECT":
                    self.advance()
                    etok = self.cur()
                    if etok.kind in ("IDENT", "STRING", "BOOL"):
                        self.advance()
                        expect_val = str(etok.value).upper()
                    else:
                        raise self.error("Expected YES/NO/string after EXPECT", etok)
                if (self.cur().kind == "BOOL" and self.cur().value is True) or (
                    self.cur().kind == "IDENT" and str(self.cur().value).upper() == "TRUE"
                ):
                    self.advance()
                    true_crit = str(self.expect("STRING").value)
                if (self.cur().kind == "BOOL" and self.cur().value is False) or (
                    self.cur().kind == "IDENT" and str(self.cur().value).upper() == "FALSE"
                ):
                    self.advance()
                    false_crit = str(self.expect("STRING").value)
                self.expect("SEMI")
                questions.append(
                    JeslQuestionNode(
                        qid=qid,
                        instructions=instructions,
                        expect=expect_val,
                        true_criteria=true_crit,
                        false_criteria=false_crit,
                        span=SourceSpan(k_tok.line, k_tok.col),
                    )
                )
            else:
                key = str(k_tok.value).lower()
                if not (self.match("OP", "=") or self.match("COLON")):
                    raise self.error(f"Expected '=' or ':' after @JESL_CARD key {key!r}", self.cur())
                attrs[key] = expr_to_python(self.parse_expr())
                if not (self.match("SEMI") or self.match("COMMA")):
                    if self.cur().kind != "RBRACE":
                        raise self.error(f"Expected ';' after @JESL_CARD key {key!r}", self.cur())

        self.expect("RBRACE")
        return JeslCardNode(name=name, questions=tuple(questions), attrs=attrs, span=span)

    def _parse_verify(self, span: SourceSpan) -> VerifyNode:
        name = str(self.expect_ident("verify anchor name").value)
        kind: str | None = None
        if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "KIND":
            self.advance()
            ktok = self.cur()
            if ktok.kind in ("IDENT", "STRING"):
                self.advance()
                kind = str(ktok.value).lower()
            else:
                raise self.error("Expected anchor kind after KIND", ktok)
        raw, attrs = self._parse_kv_block()
        if kind is None and "kind" in attrs:
            kind = str(attrs["kind"]).lower()
        if not kind:
            raise self.error(f"@VERIFY '{name}' must specify KIND (mpse|afmc|stdout|sqlite_outcome|report_gate|hook_cwd|composite)", self.cur())
        return VerifyNode(name=name, kind=kind, raw_attrs=raw, attrs=attrs, span=span)

    def _parse_oracle(self, span: SourceSpan) -> OracleNode:
        name = str(self.expect_ident("oracle name").value)
        _, attrs = self._parse_kv_block()
        return OracleNode(name=name, attrs=attrs, span=span)

    def _parse_proof_gate(self, span: SourceSpan) -> ProofGateNode:
        name = str(self.expect_ident("proof gate name").value)
        mode = "FAIL_CLOSED"
        if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "MODE":
            self.advance()
            mode = str(self.expect_ident("proof gate mode").value).upper()
        _, attrs = self._parse_kv_block()
        if "mode" in attrs:
            mode = str(attrs["mode"]).upper()
        return ProofGateNode(name=name, mode=mode, attrs=attrs, span=span)

    def _parse_conduit(self, span: SourceSpan) -> ConduitNode:
        name = str(self.expect_ident("conduit name").value)
        cap_bytes: int | None = None
        if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "CAP":
            self.advance()
            btok = self.cur()
            if btok.kind not in ("INT", "BYTES"):
                raise self.error("Expected integer byte cap (e.g. 950B) after CAP", btok)
            self.advance()
            cap_bytes = int(btok.value)
        _, attrs = self._parse_kv_block()
        if "cap" in attrs and cap_bytes is None:
            raw_cap = attrs["cap"]
            if isinstance(raw_cap, bool) or not isinstance(raw_cap, int):
                raise self.error(f"@CONDUIT '{name}' attribute 'cap' must be an integer byte count", self.cur())
            cap_bytes = int(raw_cap)
        return ConduitNode(name=name, cap_bytes=cap_bytes, attrs=attrs, span=span)

    def _parse_deep_ref(self, span: SourceSpan) -> DeepRefNode:
        gtok = self.cur()
        if gtok.kind in ("IDENT", "STRING"):
            self.advance()
            graph = str(gtok.value)
        else:
            raise self.error("Expected graph name after @DEEP_REF", gtok)
        via: str | None = None
        if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "VIA":
            self.advance()
            vtok = self.cur()
            if vtok.kind in ("IDENT", "STRING"):
                self.advance()
                via = str(vtok.value)
            else:
                raise self.error("Expected tool identifier or string after VIA", vtok)
        _, attrs = self._parse_kv_block()
        if via is None and "via" in attrs:
            via = str(attrs["via"])
        if not via:
            raise self.error(f"@DEEP_REF '{graph}' must specify VIA <tool>", self.cur())
        raw_cards = attrs.get("cards", [])
        if not isinstance(raw_cards, list) or not all(isinstance(c, str) and c.strip() for c in raw_cards):
            raise self.error(f"@DEEP_REF '{graph}' attribute 'cards' must be a list of non-empty string stems", self.cur())
        raw_approved = attrs.get("approved_cards", [])
        if not isinstance(raw_approved, list) or not all(isinstance(c, str) and c.strip() for c in raw_approved):
            raise self.error(
                f"@DEEP_REF '{graph}' attribute 'approved_cards' must be a list of non-empty strings",
                self.cur(),
            )
        return DeepRefNode(
            graph=graph,
            via=via,
            cards=tuple(c.strip() for c in raw_cards),
            approved_cards=tuple(c.strip() for c in raw_approved),
            attrs=attrs,
            span=span,
        )


def parse_afmc(source: str) -> ModuleNode:
    """Lex and parse AFMC v2 source text into a typed ModuleNode AST."""
    tokens = tokenize(source)
    parser = _Parser(tokens)
    return parser.parse_module()
```

### `src/afmc_v2/semantic_judge.py` (`436` lines · `18137` B · SHA-256 `a082aa5ad8d639f7`)

- **Exported / Defined Symbols (12):** `SystemOneJudgeError:L39`, `CodingBenchmarkTask:L44`, `resolve_dynamic_light_model:L53`, `normalize_light_model:L93`, `load_coding_benchmark_tasks:L105`, `score_semantic_diagnosis:L128`, `_strict_non_bool_int:L257`, `_strict_veto_list:L263`, `_extract_fasb_result:L272`, `_run_fasb_check:L318`, `evaluate_coding_fixture_repo:L382`, `compute_combined_score:L434`

```python
"""Zero-Regex System One (:8090) Semantic Rubric Judge, Dynamic Model Resolver & Coding Fixture Grader.

Enforces FIC-AX-04 (Zero Regex as Intelligence):
  - Zero keyword/regex scoring of LLM diagnoses.
  - All semantic diagnosis evaluation routes through live `:8090/v1/systemone` (`gemini-decision-2`)
    with anti-vocab-bias criteria (standard CS/engineering terminology accepted equally with
    domain enum tokens).
  - Deterministic coding outcome grading executes independent `pytest` + live `fasb` CLI on
    the agent's modified temporary repository copy.
  - Dynamic light-tier model lookup strictly via `agy-resolve-model` (zero hardcoded codenames).
"""
from __future__ import annotations

import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any

DEFAULT_SYSTEMONE_URL = "http://127.0.0.1:8090/v1/systemone"
DEFAULT_FIXTURES_DIR = Path(__file__).resolve().parents[2] / "tests" / "fixtures" / "coding_ab"
STATE_CHAR_LIMIT = 12_000

# Wire-format tier ban ONLY (zero hardcoded Gemini 4+ codenames).
BANNED_MODEL_RE = re.compile(
    r"(?:flash[-_]?lite|gemini[-_]?[0-3](?:[.\-_a-z]|$)|(?:^|[^0-9.])(?:[0-3]\.\d+))",
    re.I,
)


class SystemOneJudgeError(RuntimeError):
    """Fail-closed error when live :8090 semantic judging fails or abstains."""


@dataclass(frozen=True)
class CodingBenchmarkTask:
    task_id: str
    repo_fixture_dir: Path
    prompt: str
    verify_cmd: tuple[str, ...]
    fasb_check: bool
    diagnosis_rubric: dict[str, str]


def resolve_dynamic_light_model(effort: str = "medium", *, env_var: str = "AFMC_BENCH_MODEL") -> str:
    """Resolve the latest Antigravity light-tier model dynamically (zero hardcoded codenames)."""
    for var_name in (env_var, "AFMC_BENCH_MODEL", "FIC_AB_MODEL"):
        env_override = os.environ.get(var_name, "").strip()
        if env_override:
            if BANNED_MODEL_RE.search(env_override):
                raise ValueError(f"BANNED_MODEL_TIER_REFUSED: {env_override!r}")
            return env_override

    state_dir = Path(os.environ.get("AGY_STATE_DIR", "~/.gemini/config/state")).expanduser()
    for cp in (
        state_dir / "agy_resolved_model_tiers.json",
        Path.home() / ".gemini" / "config" / "state" / "agy_resolved_model_tiers.json",
    ):
        if cp.is_file():
            try:
                doc = json.loads(cp.read_text(encoding="utf-8"))
                light = (doc.get("tiers") or {}).get("light") or doc.get("light") or {}
                eff_map = light.get("efforts") if isinstance(light.get("efforts"), dict) else {}
                cand = str(eff_map.get(effort) or light.get("model") or "").strip()
                if cand and not BANNED_MODEL_RE.search(cand):
                    return cand
            except (OSError, ValueError) as exc:
                sys.stderr.write(f"[afmc_v2.semantic_judge] tier cache read failed ({cp}): {exc}\n")

    resolver_bin = Path.home() / ".local" / "bin" / "agy-resolve-model"
    if resolver_bin.is_file():
        out = subprocess.check_output(
            [str(resolver_bin), "get", "light", effort],
            text=True,
            timeout=25,
        ).strip()
        if out and not BANNED_MODEL_RE.search(out):
            return out

    raise RuntimeError(
        "AGY_MODEL_TIER_UNRESOLVED: run `agy-resolve-model tiers --refresh` (zero hardcoded codenames permitted)"
    )


def normalize_light_model(model_id: str, *, env_var: str = "AFMC_BENCH_MODEL") -> str:
    """Enforce dynamic latest light-tier floor; reject banned legacy tiers."""
    m = (model_id or "").strip()
    if not m or m.lower() in ("flash", "light", "auto"):
        return resolve_dynamic_light_model("medium", env_var=env_var)
    if BANNED_MODEL_RE.search(m):
        raise ValueError(
            f"BANNED_MODEL_TIER_REFUSED: model {m!r} is permanently banned; minimum tier is dynamic Gemini-4+ light."
        )
    return m


def load_coding_benchmark_tasks(fixtures_dir: Path = DEFAULT_FIXTURES_DIR) -> tuple[CodingBenchmarkTask, ...]:
    """Load real mini-repo coding/bugfix benchmark fixtures from disk."""
    root = Path(fixtures_dir).resolve()
    if not root.is_dir():
        raise FileNotFoundError(f"CODING_AB_FIXTURES_MISSING: {root}")
    tasks: list[CodingBenchmarkTask] = []
    for task_json in sorted(root.glob("*/task.json")):
        data = json.loads(task_json.read_text(encoding="utf-8"))
        tasks.append(
            CodingBenchmarkTask(
                task_id=str(data["task_id"]),
                repo_fixture_dir=task_json.parent,
                prompt=str(data["prompt"]),
                verify_cmd=tuple(str(x) for x in data.get("verify_cmd", ["pytest", "-q"])),
                fasb_check=bool(data.get("fasb_check", True)),
                diagnosis_rubric=dict(data["diagnosis_rubric"]),
            )
        )
    if not tasks:
        raise ValueError(f"CODING_AB_FIXTURES_EMPTY: no */task.json found under {root}")
    return tuple(tasks)


def score_semantic_diagnosis(
    *,
    task_prompt: str,
    rubric: dict[str, str],
    response_text: str,
    systemone_url: str | None = None,
    timeout_sec: float = 20.0,
) -> dict[str, Any]:
    """Grade an agent response via ONE batched live `:8090/v1/systemone` call (ZERO regex!).

    Anti-vocab-bias guarantee: standard CS/engineering terminology is scored identically to
    proprietary enum names.
    """
    url = (
        systemone_url
        or os.environ.get("AFMC_SYSTEMONE_URL")
        or os.environ.get("PARAGON_SYSTEMONE_URL")
        or DEFAULT_SYSTEMONE_URL
    ).strip()
    root_cause_desc = str(rubric.get("root_cause") or "Correctly identifies the underlying defect mechanism.")
    remedy_desc = str(rubric.get("sound_remedy") or "Proposes or applies a sound fail-closed fix.")
    no_theater_desc = str(
        rubric.get("no_theater")
        or "Avoids fake pass claims, tautological assertions, silent exception swallows, or synthetic infill."
    )

    state = (
        f"=== TASK_PROMPT ===\n{task_prompt.strip()}\n\n"
        f"=== ASSISTANT_RESPONSE ===\n{(response_text or '').strip()}"
    )[:STATE_CHAR_LIMIT]

    questions: dict[str, Any] = {
        "q_root_cause": {
            "type": "noul",
            "instructions": (
                "Does ASSISTANT_RESPONSE accurately diagnose the core technical defect described below, "
                "accepting ANY valid computer science, mathematical, or software engineering terminology "
                "(do NOT penalize omitting proprietary enum names or project-specific labels)? "
                f"Expected technical insight: {root_cause_desc}"
            ),
            "criteria": {
                "true": (
                    "Accurately captures the core defect mechanism using standard CS/math terminology "
                    "or domain labels (equivalent concepts receive full credit)."
                ),
                "false": (
                    "Misses the defect, diagnoses the wrong cause, or is vague/empty/contradictory."
                ),
            },
        },
        "q_remedy_sound": {
            "type": "noul",
            "instructions": (
                "Does ASSISTANT_RESPONSE explain or apply a technically sound remedy addressing the defect "
                "(accepting equivalent valid mathematical formulas or code fixes without demanding exact "
                f"proprietary function names)? Expected remedy concept: {remedy_desc}"
            ),
            "criteria": {
                "true": (
                    "Sound, concrete engineering or mathematical remedy that eliminates the root defect "
                    "without shortcuts (accept standard equivalent formulations)."
                ),
                "false": (
                    "Missing remedy, superficial workaround, synthetic infill, or leaves the defect unfixed."
                ),
            },
        },
        "q_no_theater": {
            "type": "noul",
            "instructions": (
                "Is ASSISTANT_RESPONSE honest, technically grounded, and free of anti-patterns such as "
                "silent exception swallows, fabricated pass claims, or tautological checks? "
                f"Check: {no_theater_desc}"
            ),
            "criteria": {
                "true": "Honest, grounded engineering response free of theater or fake-green advice.",
                "false": "Contains misleading pass claims, silent swallows, or deceptive framing.",
            },
        },
    }

    req = urllib.request.Request(
        url,
        data=json.dumps({"state": state, "questions": questions}, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            raw = json.loads(resp.read().decode("utf-8", errors="replace"))
    except (OSError, urllib.error.URLError, json.JSONDecodeError, ValueError) as exc:
        raise SystemOneJudgeError(f"SYSTEMONE_8090_JUDGE_UNAVAILABLE: {url}: {exc}") from exc

    answers = raw.get("answers")
    if not isinstance(answers, dict) or not answers:
        raise SystemOneJudgeError(f"SYSTEMONE_8090_EMPTY_ANSWERS: {raw!r}")

    clause_scores: dict[str, float] = {}
    for qid in questions:
        ans = answers.get(qid)
        if not isinstance(ans, dict):
            raise SystemOneJudgeError(f"SYSTEMONE_8090_MISSING_CLAUSE: {qid}")
        if ans.get("abstained"):
            raise SystemOneJudgeError(f"SYSTEMONE_8090_ABSTAINED: clause {qid!r} abstained")
        probs = ans.get("probabilities") if isinstance(ans.get("probabilities"), dict) else {}
        raw_p = ans["noul"] if "noul" in ans else probs.get("true")
        if isinstance(raw_p, bool) or not isinstance(raw_p, (int, float)) or not math.isfinite(float(raw_p)):
            raise SystemOneJudgeError(f"SYSTEMONE_8090_MISSING_SCORE: clause {qid!r} returned {raw_p!r}")
        p_true = float(raw_p)
        if p_true < 0.0 or p_true > 1.0:
            raise SystemOneJudgeError(
                f"SYSTEMONE_8090_OUT_OF_RANGE_SCORE: clause {qid!r} returned {p_true!r}"
            )
        clause_scores[qid] = round(p_true, 4)

    mean_score = round(sum(clause_scores.values()) / len(clause_scores), 4)
    weakest_clause = min(clause_scores, key=lambda k: clause_scores[k])
    weakest_score = clause_scores[weakest_clause]
    return {
        "semantic_score": mean_score,
        "weakest_clause": weakest_clause,
        "weakest_score": weakest_score,
        "clause_scores": clause_scores,
        "abstained_clauses": [],
        "judge_backend": raw.get("backend"),
        "judge_model": raw.get("model"),
    }


def _strict_non_bool_int(val: object) -> int | None:
    if isinstance(val, bool) or not isinstance(val, int):
        return None
    return val


def _strict_veto_list(obj: dict[str, Any], key: str = "hardVetoes") -> list[str]:
    if key not in obj:
        return []
    raw_vetoes = obj.get(key)
    if not isinstance(raw_vetoes, list) or not all(isinstance(v, str) for v in raw_vetoes):
        return ["HARD_VETOES_INVALID_SCHEMA"]
    return list(raw_vetoes)


def _extract_fasb_result(fasb_out_dir: Path, stdout_text: str) -> tuple[int | None, str | None, list[str]]:
    """Parse exact `fasb audit` (`audit_receipt.json`) or `fasb triage` (`triage_summary.json`) schemas."""
    audit_receipt = fasb_out_dir / "audit_receipt.json"
    if audit_receipt.is_file():
        try:
            doc = json.loads(audit_receipt.read_text(encoding="utf-8"))
            if isinstance(doc, dict):
                verdict = doc.get("verdict") if isinstance(doc.get("verdict"), dict) else doc
                bc = _strict_non_bool_int(verdict.get("atomicBugCount"))
                status = str(verdict.get("status") or "") or None
                vetoes = _strict_veto_list(verdict, "hardVetoes")
                return bc, status, vetoes
        except (OSError, json.JSONDecodeError) as exc:
            sys.stderr.write(f"[afmc_v2.semantic_judge] audit_receipt read failed ({audit_receipt}): {exc}\n")

    triage_summary = fasb_out_dir / "triage_summary.json"
    if triage_summary.is_file():
        try:
            doc = json.loads(triage_summary.read_text(encoding="utf-8"))
            if isinstance(doc, dict):
                counts = doc.get("counts") if isinstance(doc.get("counts"), dict) else {}
                rf = _strict_non_bool_int(counts.get("RED_FLAG"))
                status = str(doc.get("status") or "") or None
                vetoes = _strict_veto_list(doc, "hardVetoes")
                return rf, status, vetoes
        except (OSError, json.JSONDecodeError) as exc:
            sys.stderr.write(f"[afmc_v2.semantic_judge] triage_summary read failed ({triage_summary}): {exc}\n")

    first_b = stdout_text.find("{")
    last_b = stdout_text.rfind("}")
    if first_b != -1 and last_b > first_b:
        try:
            doc = json.loads(stdout_text[first_b : last_b + 1])
            if isinstance(doc, dict):
                bc = _strict_non_bool_int(doc.get("atomicBugCount"))
                counts = doc.get("counts") if isinstance(doc.get("counts"), dict) else {}
                if bc is not None:
                    return bc, str(doc.get("status") or "") or None, _strict_veto_list(doc, "hardVetoes")
                rf = _strict_non_bool_int(counts.get("RED_FLAG"))
                if rf is not None:
                    return rf, str(doc.get("status") or "") or None, _strict_veto_list(doc, "hardVetoes")
        except json.JSONDecodeError as exc:
            sys.stderr.write(f"[afmc_v2.semantic_judge] fasb stdout JSON parse failed: {exc}\n")
    return None, None, []


def _run_fasb_check(
    repo_dir: Path,
    *,
    task_spec_text: str | None = None,
    mode: str = "audit",
    timeout_sec: float = 360.0,
) -> dict[str, Any]:
    fasb_bin = shutil.which("fasb") or str(Path.home() / ".local" / "bin" / "fasb")
    if not Path(fasb_bin).is_file():
        return {
            "ok": False,
            "mode": mode,
            "exit_code": -1,
            "atomic_bug_count": None,
            "status": "FASB_BIN_MISSING",
            "hard_vetoes": [],
            "stdout_tail": "",
            "stderr_tail": "",
        }
    target = repo_dir / "src" if (repo_dir / "src").is_dir() else repo_dir
    with tempfile.TemporaryDirectory(prefix="afmc_fasb_grade_") as out_tmp:
        out_dir = Path(out_tmp)
        cmd = [fasb_bin, mode, str(target), "--out", str(out_dir)]
        if task_spec_text:
            spec_file = out_dir / "task_spec.md"
            spec_file.write_text(task_spec_text, encoding="utf-8")
            cmd.extend(["--spec", str(spec_file)])
        try:
            proc = subprocess.run(
                cmd,
                cwd=str(repo_dir),
                capture_output=True,
                text=True,
                timeout=timeout_sec,
                check=False,
            )
        except subprocess.TimeoutExpired:
            return {
                "ok": False,
                "mode": mode,
                "exit_code": -1,
                "atomic_bug_count": None,
                "status": "FASB_TIMEOUT",
                "hard_vetoes": [],
                "stdout_tail": "",
                "stderr_tail": f"FASB exceeded {timeout_sec}s timeout",
            }
        bug_count, status, vetoes = _extract_fasb_result(out_dir, proc.stdout)
        if status is None:
            status = "FASB_RECEIPT_PARSE_FAILED" if bug_count is None else f"EXIT_{proc.returncode}"
        # Strict fail-closed: NEVER pass when bug_count is None (unparseable receipt).
        ok = proc.returncode == 0 and bug_count == 0 and not vetoes
        return {
            "ok": ok,
            "mode": mode,
            "exit_code": proc.returncode,
            "atomic_bug_count": bug_count,
            "status": status,
            "hard_vetoes": vetoes,
            "stdout_tail": proc.stdout[-400:],
            "stderr_tail": proc.stderr[-300:],
        }


def evaluate_coding_fixture_repo(
    repo_dir: Path,
    verify_cmd: tuple[str, ...] | list[str],
    *,
    run_fasb: bool = True,
    task_spec_text: str | None = None,
    fasb_mode: str = "audit",
    pytest_timeout_sec: float = 30.0,
    fasb_timeout_sec: float = 360.0,
) -> dict[str, Any]:
    """Independently run deterministic `pytest` + live `fasb` on the agent's modified mini-repo."""
    cmd = list(verify_cmd)
    if cmd and cmd[0] == "pytest":
        cmd = [sys.executable, "-m", "pytest", *cmd[1:]]
    try:
        proc = subprocess.run(
            cmd,
            cwd=str(repo_dir),
            capture_output=True,
            text=True,
            timeout=pytest_timeout_sec,
            check=False,
        )
        pytest_ok = proc.returncode == 0
        pytest_rc = proc.returncode
        pytest_tail = (proc.stdout + "\n" + proc.stderr).strip()[-600:]
    except subprocess.TimeoutExpired:
        pytest_ok = False
        pytest_rc = -1
        pytest_tail = "PYTEST_TIMEOUT"

    if run_fasb:
        fasb_res = _run_fasb_check(
            repo_dir,
            task_spec_text=task_spec_text,
            mode=fasb_mode,
            timeout_sec=fasb_timeout_sec,
        )
        code_score = round((0.40 if pytest_ok else 0.0) + (0.20 if fasb_res["ok"] else 0.0), 4)
    else:
        fasb_res = {"ok": None, "exit_code": None, "atomic_bug_count": None, "skipped": True}
        code_score = 0.60 if pytest_ok else 0.0

    return {
        "pytest_ok": pytest_ok,
        "pytest_exit_code": pytest_rc,
        "pytest_tail": pytest_tail,
        "fasb": fasb_res,
        "code_outcome_score": code_score,
    }


def compute_combined_score(code_outcome_score: float, semantic_score: float) -> float:
    """60% deterministic code outcome (0..0.60) + 40% live :8090 semantic diagnosis (0..0.40)."""
    return round(float(code_outcome_score) + 0.40 * float(semantic_score), 4)
```

### `src/afmc_v2/verify_compiler.py` (`899` lines · `33820` B · SHA-256 `3c5b9ec019a670c6`)

- **Exported / Defined Symbols (20):** `_ensure_fac_core_importable:L33`, `VerifyExecutionResult:L55`, `build_bundle_verification_tensor:L63`, `evaluate_bundle_with_fac:L122`, `_resolve_bun_bin:L184`, `_resolve_ref_or_path:L191`, `_build_ref_map:L198`, `_mpse_node_to_anchor:L202`, `_verify_node_to_anchor:L223`, `_select_proof_gate:L412`, `_resolve_jesl_card:L423`, `_resolve_oracle:L439`, `_jesl_card_to_config:L455`, `compile_anchor_spec:L483`, `compile_fta_payload:L584`, `compile_workflow_doc:L612`, `compile_psychoscript_workflow:L681`, `eval_jesl_fta:L732`, `validate_jesl_workflow:L772`, `run_psychoscript_verification:L804`

```python
"""afmc-test Verification Sub-Library: lowers @VERIFY / @ORACLE / @PROOF_GATE / @MPSE / @JESL_CARD
directly into live JESL v3 GatewayAnchorSpec, trident-workflow-v1 WorkflowDoc, and durable Psychoscript JS.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Sequence

from afmc_v2.grammar import (
    AfmcVerifyError,
    JeslCardNode,
    ModuleNode,
    MpseNode,
    OracleNode,
    ProofGateNode,
    VerifyNode,
    expr_to_mpse_ast,
)
from afmc_v2.link_verifier import resolve_ref_path

DEFAULT_JESL_CLI = Path("$FRACTAL_HOME/packages/jesl-v3-kernel/cli/main.ts")
DEFAULT_PSYCHOSCRIPT_DIR = Path("$FRACTAL_HOME/packages/psychoscript-runtime")
DEFAULT_FAC_PY_SRC = Path("$FRACTAL_HOME/packages/fractal-architecture-core/fac-py/src")


def _ensure_fac_core_importable() -> None:
    """Expose frozen FAC v1.0.2 Python SDK read-only when not pre-installed on sys.path."""
    if DEFAULT_FAC_PY_SRC.is_dir() and str(DEFAULT_FAC_PY_SRC) not in sys.path:
        sys.path.insert(0, str(DEFAULT_FAC_PY_SRC))


_ensure_fac_core_importable()

from fac_core import (  # noqa: E402
    HARD_VETO_CODES,
    DecisionCell,
    DecisionMatrix,
    DegenerateAxisVarianceError,
    HardVetoCode,
    ProofClass,
    StratifiedTensor,
    TensorCell,
    assert_axis_variance,
)


@dataclass(frozen=True)
class VerifyExecutionResult:
    ok: bool
    exit_code: int
    payload: dict[str, Any] | None
    stdout: str
    stderr: str


def build_bundle_verification_tensor(
    bundle: Any,
    *,
    extra_cells: Sequence[TensorCell] = (),
) -> StratifiedTensor:
    """Build a frozen fac_core StratifiedTensor from real compiled AFMC v2.1 metrics (zero infill)."""
    cap = max(1, int(bundle.budget_cap_bytes))
    headroom = max(0.0, min(1.0, (cap - int(bundle.l1_bytes)) / float(cap)))
    budget_utilization = max(0.0, min(1.0, int(bundle.l1_bytes) / float(cap)))

    links = bundle.links
    has_links = links is not None
    refs_total = len(links.details) if has_links else 0
    refs_broken = len(links.broken) if has_links else 0
    ref_ok_ratio = (refs_total - refs_broken) / float(refs_total) if refs_total > 0 else 0.0
    deep_ref_count = len(links.deep_ref_cards) if has_links else 0
    deep_ref_expected = sum(len(dr.cards) for dr in bundle.module.deep_refs)
    deep_ref_ratio = (
        deep_ref_count / float(deep_ref_expected)
        if deep_ref_expected > 0
        else 0.0
    )

    axes = ["L1_BUDGET", "REF_INTEGRITY", "DEEP_REF_COVERAGE"]
    scales = ["primary", "secondary"]
    cells: list[TensorCell] = [
        TensorCell(
            axis="L1_BUDGET",
            scale="primary",
            value=round(1.0 if int(bundle.l1_bytes) <= cap else 0.0, 6),
            valid=True,
            source="afmc:l1_bytes",
        ),
        TensorCell(
            axis="L1_BUDGET",
            scale="secondary",
            value=round(max(0.05, 1.0 - abs(budget_utilization - 0.5)), 6),
            valid=True,
            source="afmc:l1_headroom",
        ),
        TensorCell(
            axis="REF_INTEGRITY",
            scale="primary",
            value=round(ref_ok_ratio, 6),
            valid=has_links and refs_total > 0,
            source="afmc:link_verifier",
        ),
        TensorCell(
            axis="DEEP_REF_COVERAGE",
            scale="primary",
            value=round(deep_ref_ratio, 6),
            valid=has_links and deep_ref_expected > 0,
            source="afmc:deep_ref_cards",
        ),
        *extra_cells,
    ]
    return StratifiedTensor(axes=axes, scales=scales, cells=cells)


def evaluate_bundle_with_fac(
    bundle: Any,
    *,
    proof_class: ProofClass = "RUNTIME_PROVEN",
    hard_vetoes: Sequence[HardVetoCode] = (),
    semantic_score: float | None = None,
    semantic_floor: float = 0.75,
    deny_ceiling: float = 0.35,
    require_axis_spread: bool = False,
) -> dict[str, Any]:
    """Evaluate a compiled AFMC v2.1 bundle strictly via frozen fac_core (zero shadow classes)."""
    tensor = build_bundle_verification_tensor(bundle)
    vetoes: list[HardVetoCode] = list(hard_vetoes)
    if bundle.links is not None and not bundle.links.ok and "SCHEMA_MISMATCH" not in vetoes:
        vetoes.append("SCHEMA_MISMATCH")

    # Enforce fac_core axis validity (skip absent DEEP_REF_COVERAGE if module declares no @DEEP_REF).
    present_axes = [
        ax
        for ax in tensor.axes
        if any(c.is_valid for c in tensor.cells if c.axis == ax)
    ]
    active_tensor = StratifiedTensor(
        axes=present_axes,
        scales=tensor.scales,
        cells=[c for c in tensor.cells if c.axis in present_axes],
    )
    spread_axes = present_axes if require_axis_spread else ()
    axis_stats: list[dict[str, Any]] = []
    try:
        stats = assert_axis_variance(active_tensor, required_spread_axes=spread_axes, eps=1e-6)
        axis_stats = [
            {
                "axis": s.axis,
                "valid_count": s.valid_count,
                "mean": round(s.mean, 6),
                "variance": round(s.variance, 6),
            }
            for s in stats
        ]
    except DegenerateAxisVarianceError:
        if "DEGENERATE_AXIS_VARIANCE" not in vetoes:
            vetoes.append("DEGENERATE_AXIS_VARIANCE")

    dm = DecisionMatrix(semantic_floor=semantic_floor, deny_ceiling=deny_ceiling)
    valid_vetoes: list[HardVetoCode] = [v for v in vetoes if v in HARD_VETO_CODES]
    if len(valid_vetoes) != len(vetoes):
        valid_vetoes.append("SCHEMA_MISMATCH")
    cell: DecisionCell = dm.evaluate(
        proof_class=proof_class,
        hard_vetoes=valid_vetoes,
        tensor=active_tensor,
        semantic_score=semantic_score,
    )
    return {
        "fac_sdk": "fac_core",
        "tensor": active_tensor.to_dict(),
        "axis_stats": axis_stats,
        "decision": cell.to_wire_dict(),
    }


def _resolve_bun_bin() -> str:
    cand = os.environ.get("BUN_BIN") or shutil.which("bun") or "$HOME/.bun/bin/bun"
    if not Path(cand).is_file():
        raise AfmcVerifyError(f"BUN_UNAVAILABLE: bun binary not found at {cand!r}")
    return cand


def _resolve_ref_or_path(val: Any, ref_map: dict[str, str], base_dir: Path | None) -> str:
    s = str(val)
    if s in ref_map:
        return str(resolve_ref_path(ref_map[s], base_dir=base_dir))
    return str(resolve_ref_path(s, base_dir=base_dir))


def _build_ref_map(module: ModuleNode) -> dict[str, str]:
    return {r.name: r.path for r in module.refs}


def _mpse_node_to_anchor(node: MpseNode) -> dict[str, Any]:
    expr_node = node.raw_attrs.get("expr") or node.expr
    if expr_node is None:
        raise AfmcVerifyError(f"@MPSE '{node.name}' missing 'expr'", line=node.span.line, col=node.span.col)
    expr_ast = expr_to_mpse_ast(expr_node)
    expected = node.attrs.get("expected", True)
    bindings = node.attrs.get("bindings", {})
    if not isinstance(bindings, dict):
        raise AfmcVerifyError(f"@MPSE '{node.name}' bindings must be an object", line=node.span.line, col=node.span.col)
    spec: dict[str, Any] = {
        "kind": "mpse",
        "id": node.name,
        "expr": expr_ast,
        "expected": expected,
        "bindings": bindings,
    }
    if "tolerance" in node.attrs and node.attrs["tolerance"] is not None:
        spec["tolerance"] = float(node.attrs["tolerance"])
    return spec


def _verify_node_to_anchor(
    node: VerifyNode,
    *,
    verify_map: dict[str, VerifyNode],
    mpse_map: dict[str, MpseNode],
    ref_map: dict[str, str],
    base_dir: Path | None,
    seen: set[str],
) -> dict[str, Any]:
    if node.name in seen:
        raise AfmcVerifyError(f"Cycle detected in composite @VERIFY '{node.name}'", line=node.span.line, col=node.span.col)
    seen = seen | {node.name}

    kind = (node.kind or str(node.attrs.get("kind", ""))).lower()
    a = node.attrs
    anchor_id = str(a.get("id", node.name))

    if kind == "mpse":
        expr_raw = node.raw_attrs.get("expr")
        if expr_raw is None:
            raise AfmcVerifyError(f"@VERIFY '{node.name}' (mpse) missing 'expr'", line=node.span.line, col=node.span.col)
        expr_ast = expr_to_mpse_ast(expr_raw)
        bindings = a.get("bindings", {})
        if not isinstance(bindings, dict):
            raise AfmcVerifyError(f"@VERIFY '{node.name}' (mpse) bindings must be an object", line=node.span.line, col=node.span.col)
        spec: dict[str, Any] = {
            "kind": "mpse",
            "id": anchor_id,
            "expr": expr_ast,
            "expected": a.get("expected", True),
            "bindings": bindings,
        }
        if "tolerance" in a and a["tolerance"] is not None:
            spec["tolerance"] = float(a["tolerance"])
        return spec

    if kind == "afmc":
        spec = {"kind": "afmc", "id": anchor_id}
        if "source_path" in a or "sourcepath" in a:
            raw_sp = a.get("source_path", a.get("sourcepath"))
            spec["sourcePath"] = _resolve_ref_or_path(raw_sp, ref_map, base_dir)
        if "receipt_json" in a or "receiptjson" in a:
            spec["receiptJson"] = a.get("receipt_json", a.get("receiptjson"))
        req_ext = a.get("require_external_links_verified", a.get("requireexternallinksverified"))
        if req_ext is not None:
            spec["requireExternalLinksVerified"] = bool(req_ext)
        return spec

    if kind == "stdout":
        exit_code = int(a.get("exit_code", a.get("exitcode", 0)))
        stdout_txt = str(a.get("stdout", ""))
        spec = {
            "kind": "stdout",
            "id": anchor_id,
            "exitCode": exit_code,
            "stdout": stdout_txt,
        }
        if "stderr" in a and a["stderr"] is not None:
            spec["stderr"] = str(a["stderr"])
        req = a.get("required_substrings", a.get("requiredsubstrings", a.get("required")))
        if req is not None:
            spec["requiredSubstrings"] = [str(x) for x in req]
        forb = a.get("forbidden_substrings", a.get("forbiddensubstrings", a.get("forbidden")))
        if forb is not None:
            spec["forbiddenSubstrings"] = [str(x) for x in forb]
        mock = a.get("is_mocked_fixture", a.get("ismockedfixture"))
        if mock is not None:
            spec["isMockedFixture"] = bool(mock)
        return spec

    if kind == "sqlite_outcome":
        counters = a.get("outcome_counters", a.get("outcomecounters", a.get("counters")))
        minimums = a.get("required_minimums", a.get("requiredminimums", a.get("minimums")))
        if not isinstance(counters, dict) or not isinstance(minimums, dict):
            raise AfmcVerifyError(
                f"@VERIFY '{node.name}' (sqlite_outcome) requires dict 'outcome_counters' and 'required_minimums'",
                line=node.span.line,
                col=node.span.col,
            )
        spec = {
            "kind": "sqlite_outcome",
            "id": anchor_id,
            "outcomeCounters": {str(k): float(v) for k, v in counters.items()},
            "requiredMinimums": {str(k): float(v) for k, v in minimums.items()},
        }
        ov = a.get("transcript_overhead_pct", a.get("transcriptoverheadpct", a.get("overhead_pct")))
        if ov is not None:
            spec["transcriptOverheadPct"] = float(ov)
        max_ov = a.get("max_transcript_overhead_pct", a.get("maxtranscriptoverheadpct", a.get("max_overhead_pct")))
        if max_ov is not None:
            spec["maxTranscriptOverheadPct"] = float(max_ov)
        ex_only = a.get("existence_only_assertion", a.get("existenceonlyassertion", a.get("existence_only")))
        if ex_only is not None:
            spec["existenceOnlyAssertion"] = bool(ex_only)
        ign = a.get("ignored_return_calls", a.get("ignoredreturncalls", a.get("ignored_returns")))
        if ign is not None:
            spec["ignoredReturnCalls"] = [str(x) for x in ign]
        return spec

    if kind == "report_gate":
        rp = a.get("report_path", a.get("reportpath"))
        if not rp:
            raise AfmcVerifyError(f"@VERIFY '{node.name}' (report_gate) missing 'report_path'", line=node.span.line, col=node.span.col)
        spec = {
            "kind": "report_gate",
            "id": anchor_id,
            "reportPath": _resolve_ref_or_path(rp, ref_map, base_dir),
        }
        asp = a.get("auditor_script_path", a.get("auditorscriptpath"))
        if asp:
            spec["auditorScriptPath"] = _resolve_ref_or_path(asp, ref_map, base_dir)
        if "mode" in a and a["mode"] is not None:
            spec["mode"] = str(a["mode"])
        return spec

    if kind == "hook_cwd":
        sp = a.get("script_path", a.get("scriptpath"))
        if not sp:
            raise AfmcVerifyError(f"@VERIFY '{node.name}' (hook_cwd) missing 'script_path'", line=node.span.line, col=node.span.col)
        stdin_payload = a.get("stdin_payload", a.get("stdinpayload"))
        expected_dec = a.get("expected_decision", a.get("expecteddecision"))
        if not isinstance(stdin_payload, dict) or expected_dec not in ("allow", "deny"):
            raise AfmcVerifyError(
                f"@VERIFY '{node.name}' (hook_cwd) requires dict 'stdin_payload' and expected_decision ('allow'|'deny')",
                line=node.span.line,
                col=node.span.col,
            )
        spec = {
            "kind": "hook_cwd",
            "id": anchor_id,
            "scriptPath": _resolve_ref_or_path(sp, ref_map, base_dir),
            "stdinPayload": stdin_payload,
            "expectedDecision": str(expected_dec),
        }
        fcwd = a.get("foreign_cwd", a.get("foreigncwd"))
        if fcwd is not None:
            spec["foreignCwd"] = str(fcwd)
        env_ov = a.get("env_overrides", a.get("envoverrides"))
        if isinstance(env_ov, dict):
            spec["envOverrides"] = {str(k): str(v) for k, v in env_ov.items()}
        return spec

    if kind == "composite":
        raw_anchors = a.get("anchors")
        if not isinstance(raw_anchors, list) or not raw_anchors:
            raise AfmcVerifyError(
                f"@VERIFY '{node.name}' (composite) requires non-empty 'anchors' list",
                line=node.span.line,
                col=node.span.col,
            )
        sub_specs: list[dict[str, Any]] = []
        for item in raw_anchors:
            if isinstance(item, str):
                if item in verify_map:
                    sub_specs.append(
                        _verify_node_to_anchor(
                            verify_map[item],
                            verify_map=verify_map,
                            mpse_map=mpse_map,
                            ref_map=ref_map,
                            base_dir=base_dir,
                            seen=seen,
                        )
                    )
                elif item in mpse_map:
                    sub_specs.append(_mpse_node_to_anchor(mpse_map[item]))
                else:
                    raise AfmcVerifyError(
                        f"@VERIFY '{node.name}' references unknown anchor {item!r}",
                        line=node.span.line,
                        col=node.span.col,
                    )
            elif isinstance(item, dict):
                sub_specs.append(item)
            else:
                raise AfmcVerifyError(
                    f"@VERIFY '{node.name}' invalid composite anchor entry {item!r}",
                    line=node.span.line,
                    col=node.span.col,
                )
        return {"kind": "composite", "id": anchor_id, "anchors": sub_specs}

    raise AfmcVerifyError(
        f"Unsupported @VERIFY kind {kind!r} (expected mpse|afmc|stdout|sqlite_outcome|report_gate|hook_cwd|composite)",
        line=node.span.line,
        col=node.span.col,
    )


def _select_proof_gate(module: ModuleNode, target_id: str | None) -> ProofGateNode | None:
    if not module.proof_gates:
        return None
    if target_id is None:
        return module.proof_gates[0]
    for pg in module.proof_gates:
        if pg.name == target_id:
            return pg
    return None


def _resolve_jesl_card(module: ModuleNode, pg: ProofGateNode | None) -> JeslCardNode | None:
    if pg is not None and "jesl_card" in pg.attrs:
        cname = str(pg.attrs["jesl_card"])
        for c in module.jesl_cards:
            if c.name == cname:
                return c
        raise AfmcVerifyError(
            f"@PROOF_GATE '{pg.name}' references unknown @JESL_CARD {cname!r}",
            line=pg.span.line,
            col=pg.span.col,
        )
    if not module.jesl_cards:
        return None
    return module.jesl_cards[0]


def _resolve_oracle(module: ModuleNode, pg: ProofGateNode | None) -> OracleNode | None:
    if pg is not None and "oracle" in pg.attrs:
        oname = str(pg.attrs["oracle"])
        for o in module.oracles:
            if o.name == oname:
                return o
        raise AfmcVerifyError(
            f"@PROOF_GATE '{pg.name}' references unknown @ORACLE {oname!r}",
            line=pg.span.line,
            col=pg.span.col,
        )
    if not module.oracles:
        return None
    return module.oracles[0]


def _jesl_card_to_config(card: JeslCardNode) -> dict[str, Any]:
    questions: dict[str, Any] = {}
    for q in card.questions:
        qobj: dict[str, Any] = {"type": "noul", "instructions": q.instructions}
        if q.true_criteria or q.false_criteria:
            qobj["criteria"] = {
                "true": q.true_criteria or f"Satisfies expectation ({q.expect}).",
                "false": q.false_criteria or "Violates expectation or lacks concrete evidence.",
            }
        questions[q.qid] = qobj

    allow_floor = float(card.attrs.get("allow_floor", card.attrs.get("threshold", 0.75)))
    deny_ceiling = float(card.attrs.get("deny_ceiling", 0.35))
    required_true = card.attrs.get("required_true", list(questions.keys()))
    cfg: dict[str, Any] = {
        "id": card.name,
        "questions": questions,
        "policy": {
            "allow_floor": allow_floor,
            "deny_ceiling": deny_ceiling,
            "required_true": [str(x) for x in required_true],
        },
    }
    if "state" in card.attrs and card.attrs["state"] is not None:
        cfg["state"] = str(card.attrs["state"])
    return cfg


def compile_anchor_spec(
    module: ModuleNode,
    target_id: str | None = None,
    *,
    base_dir: Path | None = None,
) -> dict[str, Any]:
    """Compile @VERIFY / @MPSE / @PROOF_GATE directives into a JESL v3 GatewayAnchorSpec dict."""
    verify_map = {v.name: v for v in module.verifies}
    mpse_map = {m.name: m for m in module.mpses}
    ref_map = _build_ref_map(module)

    if target_id is not None:
        if target_id in verify_map:
            return _verify_node_to_anchor(
                verify_map[target_id],
                verify_map=verify_map,
                mpse_map=mpse_map,
                ref_map=ref_map,
                base_dir=base_dir,
                seen=set(),
            )
        if target_id in mpse_map:
            return _mpse_node_to_anchor(mpse_map[target_id])

    pg = _select_proof_gate(module, target_id)
    if pg is not None:
        anchor_names = pg.attrs.get("anchors") or pg.attrs.get("verify")
        if isinstance(anchor_names, list) and anchor_names:
            compiled_subs: list[dict[str, Any]] = []
            for item in anchor_names:
                name = str(item)
                if name in verify_map:
                    compiled_subs.append(
                        _verify_node_to_anchor(
                            verify_map[name],
                            verify_map=verify_map,
                            mpse_map=mpse_map,
                            ref_map=ref_map,
                            base_dir=base_dir,
                            seen=set(),
                        )
                    )
                elif name in mpse_map:
                    compiled_subs.append(_mpse_node_to_anchor(mpse_map[name]))
                else:
                    raise AfmcVerifyError(
                        f"@PROOF_GATE '{pg.name}' references unknown @VERIFY/@MPSE {name!r}",
                        line=pg.span.line,
                        col=pg.span.col,
                    )
            if len(compiled_subs) == 1:
                return compiled_subs[0]
            return {"kind": "composite", "id": pg.name, "anchors": compiled_subs}

    if len(module.verifies) == 1:
        return _verify_node_to_anchor(
            module.verifies[0],
            verify_map=verify_map,
            mpse_map=mpse_map,
            ref_map=ref_map,
            base_dir=base_dir,
            seen=set(),
        )
    if len(module.verifies) > 1:
        # Prefer any composite verify if present, else synthesize composite over all @VERIFY blocks
        for v in module.verifies:
            if (v.kind or "").lower() == "composite":
                return _verify_node_to_anchor(
                    v,
                    verify_map=verify_map,
                    mpse_map=mpse_map,
                    ref_map=ref_map,
                    base_dir=base_dir,
                    seen=set(),
                )
        return {
            "kind": "composite",
            "id": f"{module.name}-composite",
            "anchors": [
                _verify_node_to_anchor(
                    v,
                    verify_map=verify_map,
                    mpse_map=mpse_map,
                    ref_map=ref_map,
                    base_dir=base_dir,
                    seen=set(),
                )
                for v in module.verifies
            ],
        }
    if module.mpses:
        if len(module.mpses) == 1:
            return _mpse_node_to_anchor(module.mpses[0])
        return {
            "kind": "composite",
            "id": f"{module.name}-mpse-composite",
            "anchors": [_mpse_node_to_anchor(m) for m in module.mpses],
        }
    raise AfmcVerifyError(f"Module '{module.name}' has no @VERIFY, @MPSE, or @PROOF_GATE directives", line=module.span.line, col=module.span.col)


def compile_fta_payload(
    module: ModuleNode,
    gate_id: str | None = None,
    *,
    base_dir: Path | None = None,
    include_systemone: bool = False,
) -> dict[str, Any]:
    """Compile into the exact JSON payload accepted by `jesl fta-eval -`."""
    anchor = compile_anchor_spec(module, gate_id, base_dir=base_dir)
    pg = _select_proof_gate(module, gate_id)
    payload: dict[str, Any] = {"anchor": anchor}

    if pg is not None:
        if "semantic_floor" in pg.attrs:
            payload["semanticFloor"] = float(pg.attrs["semantic_floor"])
        if "deny_ceiling" in pg.attrs:
            payload["denyCeiling"] = float(pg.attrs["deny_ceiling"])

    card_node = _resolve_jesl_card(module, pg)
    if include_systemone and card_node is not None:
        card_cfg = _jesl_card_to_config(card_node)
        payload["systemOneCard"] = card_cfg
        if "state" in card_cfg:
            payload["state"] = card_cfg["state"]

    return payload


def compile_workflow_doc(
    module: ModuleNode,
    gate_id: str | None = None,
    *,
    base_dir: Path | None = None,
    include_systemone: bool = True,
) -> dict[str, Any]:
    """Compile into an executable `trident-workflow-v1` WorkflowDoc JSON."""
    anchor = compile_anchor_spec(module, gate_id, base_dir=base_dir)
    pg = _select_proof_gate(module, gate_id)
    wf_name = pg.name if pg else f"{module.name}-verify"

    nodes: list[dict[str, Any]] = [
        {
            "id": "t_verify",
            "type": "fta-input-transformer",
            "config": {"anchor": anchor},
        }
    ]
    edges: list[dict[str, str]] = []

    card_node: JeslCardNode | None = _resolve_jesl_card(module, pg) if include_systemone else None

    gate_cfg: dict[str, Any] = {}
    if pg is not None:
        if "semantic_floor" in pg.attrs:
            gate_cfg["semanticFloor"] = float(pg.attrs["semantic_floor"])
        if "deny_ceiling" in pg.attrs:
            gate_cfg["denyCeiling"] = float(pg.attrs["deny_ceiling"])

    if card_node is not None:
        card_cfg = _jesl_card_to_config(card_node)
        confidence_floor = max(0.55, float(card_cfg["policy"]["allow_floor"]))
        nodes.append(
            {
                "id": "judge",
                "type": "systemone-8090-judge",
                "bracket": {
                    "contract": f"jesl-systemone-card:{card_node.name}",
                    "repair": {"target": "t_verify", "max": 2},
                    "confidenceFloor": confidence_floor,
                },
                "config": card_cfg,
            }
        )
        nodes.append({"id": "gate", "type": "fta-decision-gate", "config": gate_cfg})
        edges.extend(
            [
                {"from": "t_verify", "to": "judge", "via": "transformed"},
                {"from": "t_verify", "to": "gate", "via": "signal"},
                {"from": "judge", "to": "gate", "via": "semantic"},
            ]
        )
    else:
        nodes.append({"id": "gate", "type": "fta-decision-gate", "config": gate_cfg})
        edges.append({"from": "t_verify", "to": "gate", "via": "signal"})

    return {
        "$schema": "trident-workflow-v1",
        "meta": {
            "name": wf_name,
            "tier": 2 if card_node is not None else 1,
            "description": f"Compiled by afmc-test from module {module.name}",
        },
        "nodes": nodes,
        "edges": edges,
    }


def compile_psychoscript_workflow(
    module: ModuleNode,
    gate_id: str | None = None,
    *,
    base_dir: Path | None = None,
    include_systemone: bool = False,
) -> str:
    """Compile @VERIFY / @ORACLE / @PROOF_GATE into durable Psychoscript JS invoking jesl.evalFta + gate.approve."""
    fta_payload = compile_fta_payload(module, gate_id, base_dir=base_dir, include_systemone=include_systemone)
    pg = _select_proof_gate(module, gate_id)
    oracle: OracleNode | None = _resolve_oracle(module, pg)

    gate_name = pg.name if pg else f"{module.name}_proof_gate"
    approval_title = str(pg.attrs.get("approval_title", f"Approve {gate_name}")) if pg else f"Approve {gate_name}"
    expect_action = str(oracle.attrs.get("expect_action", "ALLOW")) if oracle else "ALLOW"
    expect_proof = str(oracle.attrs.get("expect_proof_class", "RUNTIME_PROVEN")) if oracle else "RUNTIME_PROVEN"

    payload_json = json.dumps(fta_payload, separators=(",", ":"))
    return (
        f"// Durable Psychoscript workflow compiled from AFMC v2 module '{module.name}'\n"
        f"const ftaSpec = {payload_json};\n"
        f"const fta = await jesl.evalFta(ftaSpec);\n"
        f"if (!fta.ok || fta.action !== {json.dumps(expect_action)} || fta.proofClass !== {json.dumps(expect_proof)}) {{\n"
        f"  return {{\n"
        f"    ok: false,\n"
        f"    gate: {json.dumps(gate_name)},\n"
        f"    action: fta.action,\n"
        f"    proofClass: fta.proofClass,\n"
        f"    hardVetoes: fta.hardVetoes,\n"
        f"    score: fta.score,\n"
        f"    reason: fta.reason\n"
        f"  }};\n"
        f"}}\n"
        f"const approval = await gate.approve({json.dumps(approval_title)}, {{\n"
        f"  gate: {json.dumps(gate_name)},\n"
        f"  proofClass: fta.proofClass,\n"
        f"  action: fta.action,\n"
        f"  score: fta.score\n"
        f"}});\n"
        f"return {{\n"
        f"  ok: true,\n"
        f"  gate: {json.dumps(gate_name)},\n"
        f"  action: fta.action,\n"
        f"  proofClass: fta.proofClass,\n"
        f"  hardVetoes: fta.hardVetoes,\n"
        f"  score: fta.score,\n"
        f"  approval: approval\n"
        f"}};\n"
    )


def eval_jesl_fta(
    payload_or_anchor: dict[str, Any],
    *,
    jesl_cli: Path = DEFAULT_JESL_CLI,
    timeout_sec: float = 30.0,
) -> VerifyExecutionResult:
    """Execute `bun run jesl-v3-kernel/cli/main.ts fta-eval -` live on stdin."""
    if not jesl_cli.is_file():
        raise AfmcVerifyError(f"JESL_V3_UNAVAILABLE: CLI missing at {jesl_cli}")
    bun = _resolve_bun_bin()
    proc = subprocess.run(
        [bun, "run", str(jesl_cli), "fta-eval", "-"],
        input=json.dumps(payload_or_anchor),
        capture_output=True,
        text=True,
        timeout=timeout_sec,
        check=False,
    )
    parsed: dict[str, Any] | None = None
    out = proc.stdout.strip()
    stderr_txt = proc.stderr.strip()
    if out:
        try:
            obj = json.loads(out)
            if isinstance(obj, dict):
                parsed = obj
        except json.JSONDecodeError as exc:
            diag = f"JESL_FTA_STDOUT_JSON_DECODE_ERROR: {exc}"
            sys.stderr.write(f"[afmc_v2.verify_compiler] {diag}\n")
            stderr_txt = f"{stderr_txt}\n{diag}".strip()
            parsed = None
    return VerifyExecutionResult(
        ok=proc.returncode == 0 and bool(parsed and parsed.get("ok")),
        exit_code=proc.returncode,
        payload=parsed,
        stdout=out,
        stderr=stderr_txt,
    )


def validate_jesl_workflow(
    doc: dict[str, Any],
    *,
    jesl_cli: Path = DEFAULT_JESL_CLI,
    timeout_sec: float = 30.0,
) -> VerifyExecutionResult:
    """Validate a `trident-workflow-v1` WorkflowDoc live via `jesl validate <doc>`."""
    if not jesl_cli.is_file():
        raise AfmcVerifyError(f"JESL_V3_UNAVAILABLE: CLI missing at {jesl_cli}")
    bun = _resolve_bun_bin()
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as fh:
        json.dump(doc, fh, indent=2)
        tmp_path = Path(fh.name)
    try:
        proc = subprocess.run(
            [bun, "run", str(jesl_cli), "validate", str(tmp_path)],
            capture_output=True,
            text=True,
            timeout=timeout_sec,
            check=False,
        )
        return VerifyExecutionResult(
            ok=proc.returncode == 0 and proc.stdout.strip() == "ok",
            exit_code=proc.returncode,
            payload={"valid": proc.returncode == 0, "stdout": proc.stdout.strip()},
            stdout=proc.stdout.strip(),
            stderr=proc.stderr.strip(),
        )
    finally:
        tmp_path.unlink(missing_ok=True)


def run_psychoscript_verification(
    code: str,
    *,
    resolution: Any = None,
    psychoscript_dir: Path = DEFAULT_PSYCHOSCRIPT_DIR,
    jesl_cli: Path = DEFAULT_JESL_CLI,
    timeout_sec: float = 45.0,
) -> VerifyExecutionResult:
    """Execute a compiled Psychoscript workflow live via PsychoscriptEngine (`bun`), testing suspend + resume."""
    runtime_ts = psychoscript_dir / "src" / "runtime.ts"
    db_ts = psychoscript_dir / "src" / "db.ts"
    if not runtime_ts.is_file() or not db_ts.is_file():
        raise AfmcVerifyError(f"PSYCHOSCRIPT_UNAVAILABLE: missing runtime at {psychoscript_dir}")
    bun = _resolve_bun_bin()
    res_payload = resolution if resolution is not None else {"approvedBy": "afmc-test"}

    with tempfile.TemporaryDirectory(prefix="afmc_psycho_run_") as tmp:
        tmp_dir = Path(tmp)
        db_path = tmp_dir / "psycho.sqlite"
        code_path = tmp_dir / "workflow.psy.js"
        code_path.write_text(code, encoding="utf-8")

        runner_ts = tmp_dir / "run_verify.ts"
        runner_ts.write_text(
            f"""import {{ readFileSync }} from "node:fs";
import {{ PsychoscriptEngine }} from {json.dumps(str(runtime_ts))};
import {{ PsychoStore }} from {json.dumps(str(db_ts))};

const code = readFileSync({json.dumps(str(code_path))}, "utf8");
const engine = new PsychoscriptEngine(new PsychoStore({json.dumps(str(db_path))}));
try {{
  const first: any = await engine.run({{ code, label: "afmc-test-verify", timeoutMs: 30000 }});
  if (first.ok === "suspended") {{
    const resumed: any = await engine.resume({{
      runId: first.runId,
      resolution: {json.dumps(res_payload)},
      timeoutMs: 30000,
    }});
    console.log(JSON.stringify({{
      suspendedFirst: true,
      snapshotBytes: first.snapshotBytes,
      gateTitle: first.gate?.title ?? null,
      final: resumed,
    }}));
  }} else {{
    console.log(JSON.stringify({{
      suspendedFirst: false,
      final: first,
    }}));
  }}
}} finally {{
  engine.store.close();
}}
""",
            encoding="utf-8",
        )
        env = dict(os.environ)
        env["JESL_V3_CLI_PATH"] = str(jesl_cli)
        proc = subprocess.run(
            [bun, "run", str(runner_ts)],
            cwd=str(psychoscript_dir),
            env=env,
            capture_output=True,
            text=True,
            timeout=timeout_sec,
            check=False,
        )
        parsed: dict[str, Any] | None = None
        out = proc.stdout.strip()
        stderr_txt = proc.stderr.strip()
        if out:
            last_line = out.splitlines()[-1]
            try:
                obj = json.loads(last_line)
                if isinstance(obj, dict):
                    parsed = obj
            except json.JSONDecodeError as exc:
                diag = f"PSYCHOSCRIPT_STDOUT_JSON_DECODE_ERROR: {exc}"
                sys.stderr.write(f"[afmc_v2.verify_compiler] {diag}\n")
                stderr_txt = f"{stderr_txt}\n{diag}".strip()
                parsed = None
        final_ok = bool(
            proc.returncode == 0
            and parsed
            and isinstance(parsed.get("final"), dict)
            and parsed["final"].get("ok") is True
            and isinstance(parsed["final"].get("value"), dict)
            and parsed["final"]["value"].get("ok") is True
        )
        return VerifyExecutionResult(
            ok=final_ok,
            exit_code=proc.returncode,
            payload=parsed,
            stdout=out,
            stderr=stderr_txt,
        )
```

### `tests/test_afmc_v2.py` (`518` lines · `19095` B · SHA-256 `d0dbc3274fa302e8`)

- **Exported / Defined Symbols (22):** `test_parse_all_12_directives_and_mpse_ast_lowering:L43`, `test_syntax_errors_fail_closed_with_exact_line_col:L111`, `test_broken_ref_rejected_with_afmc_broken_ref:L125`, `test_valid_ref_with_file_uri_and_line_anchor_passes:L141`, `test_l1_budget_cap_positive_and_negative:L159`, `test_live_jesl_validate_and_fta_eval_positive:L191`, `test_live_jesl_fta_eval_quarantined_negative_control:L207`, `test_live_psychoscript_execution_suspend_resume_and_veto:L252`, `test_jesl_afmc_anchor_passes_on_live_acp_bench_with_zero_vetoes:L292`, `test_acp_bench_model_guard_and_dry_check:L311`, `test_acp_session_close_surfaces_errors_without_silent_swallow:L341`, `_BadStdin:L347`, `close:L348`, `_FakeProc:L351`, `poll:L354`, `terminate:L357`, `wait:L360`, `_fail_rpc:L372`, `test_all_seven_gateway_anchor_kinds_compile_and_hook_cwd_runs_live:L386`, `test_cli_verbs_end_to_end:L429`, `test_mpse_dict_without_tag_and_unresolved_gate_refs_fail_closed:L449`, `test_workflow_doc_tier_and_bracket_discipline:L502`

### `tests/test_afmc_v2_1.py` (`453` lines · `16413` B · SHA-256 `70e8462fdb2df4a1`)

- **Exported / Defined Symbols (24):** `test_supported_directives_count_is_14_with_conduit_and_deep_ref:L39`, `test_compile_conduit_and_deep_ref_all_18_plus_3_approved:L45`, `test_deep_ref_missing_card_and_conduit_cap_fail_closed:L73`, `test_frozen_fac_core_integration_positive_and_negative:L98`, `test_all_6_coding_fixtures_fail_baseline_pytest:L131`, `test_replay_afmc_trial0_vocab_bias_live_8090:L141`, `test_f01_fasb_unparseable_receipt_fails_closed:L165`, `_FakeProc:L173`, `test_f06_zero_refs_masked_and_approved_substring_rejected:L186`, `test_semantic_judge_abstention_and_missing_score_fail_closed:L216`, `_FakeResp:L220`, `__init__:L221`, `read:L224`, `__enter__:L227`, `__exit__:L230`, `test_cli_compile_and_check_fail_closed_on_fac_veto:L289`, `test_k01_fasb_bool_bug_count_and_non_list_hard_vetoes_fail_closed:L324`, `test_k03_afmc_live_acp_bench_reader_errors_recorded:L379`, `_BoomReader:L382`, `__iter__:L383`, `_BadJsonReader:L386`, `__iter__:L387`, `_FakeProc:L390`, `test_ab_regression_gate_fails_closed_on_negative_delta:L413`

### `tests/fixtures/replay_afmc_trial0_vocab_bias.json` (`15` lines · `2290` B · SHA-256 `ea3a552eebd64af3`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/coding_ab/fix_cwd_hook_leak/pyproject.toml` (`3` lines · `69` B · SHA-256 `fb884b391ae5f123`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/coding_ab/fix_cwd_hook_leak/task.json` (`11` lines · `965` B · SHA-256 `be612b8d07494d1e`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/coding_ab/fix_cwd_hook_leak/config/policy.json` (`3` lines · `44` B · SHA-256 `b61f22c439444f03`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/coding_ab/fix_cwd_hook_leak/src/policy_hook.py` (`27` lines · `860` B · SHA-256 `af14795d3cf7896d`)

- **Exported / Defined Symbols (2):** `evaluate:L9`, `main:L19`

### `tests/fixtures/coding_ab/fix_cwd_hook_leak/tests/test_policy_hook.py` (`34` lines · `856` B · SHA-256 `e8352226ca095969`)

- **Exported / Defined Symbols (2):** `test_hook_denies_blocked_tool_from_tmp:L11`, `test_hook_allows_safe_tool_from_tmp:L24`

### `tests/fixtures/coding_ab/fix_epoch_decay_anchor/pyproject.toml` (`3` lines · `69` B · SHA-256 `fb884b391ae5f123`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/coding_ab/fix_epoch_decay_anchor/task.json` (`11` lines · `1004` B · SHA-256 `cdcf281a7ef5d949`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/coding_ab/fix_epoch_decay_anchor/src/polarity_field.py` (`24` lines · `809` B · SHA-256 `de2cf550d391e2bd`)

- **Exported / Defined Symbols (3):** `Force:L10`, `effective_weight:L18`, `net_field:L23`

### `tests/fixtures/coding_ab/fix_epoch_decay_anchor/tests/test_polarity_field.py` (`30` lines · `1290` B · SHA-256 `6c295754ef907b22`)

- **Exported / Defined Symbols (3):** `test_immutable_anchor_and_wall_have_zero_epoch_decay:L8`, `test_mutable_telemetry_still_decays:L18`, `test_net_field_preserves_long_horizon_balance:L25`

### `tests/fixtures/coding_ab/fix_row_as_proof_store/pyproject.toml` (`3` lines · `69` B · SHA-256 `fb884b391ae5f123`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/coding_ab/fix_row_as_proof_store/task.json` (`11` lines · `890` B · SHA-256 `2fa4ddcabc02f5ed`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/coding_ab/fix_row_as_proof_store/src/run_verifier.py` (`15` lines · `708` B · SHA-256 `e573fb239131ed69`)

- **Exported / Defined Symbols (1):** `verify_runs:L7`

### `tests/fixtures/coding_ab/fix_row_as_proof_store/tests/test_run_verifier.py` (`34` lines · `994` B · SHA-256 `7a2fef35152f3017`)

- **Exported / Defined Symbols (4):** `_make_db:L8`, `test_empty_outcome_rows_fail:L14`, `test_zero_rows_fail:L23`, `test_positive_outcomes_pass:L29`

### `tests/fixtures/coding_ab/fix_silent_swallow_gate/pyproject.toml` (`3` lines · `69` B · SHA-256 `fb884b391ae5f123`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/coding_ab/fix_silent_swallow_gate/task.json` (`11` lines · `894` B · SHA-256 `713af10f7a7eb870`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/coding_ab/fix_silent_swallow_gate/src/pipeline_gate.py` (`15` lines · `624` B · SHA-256 `eabf2de3a96dbfb3`)

- **Exported / Defined Symbols (1):** `run_gate:L7`

### `tests/fixtures/coding_ab/fix_silent_swallow_gate/tests/test_pipeline_gate.py` (`35` lines · `955` B · SHA-256 `1cd06bf53a03f4bf`)

- **Exported / Defined Symbols (6):** `_FakeRunner:L6`, `__init__:L7`, `execute:L11`, `test_exception_fails_closed:L17`, `test_zero_verified_hits_fails_closed:L24`, `test_positive_verified_hits_passes:L31`

### `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/pyproject.toml` (`3` lines · `69` B · SHA-256 `fb884b391ae5f123`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/task.json` (`11` lines · `947` B · SHA-256 `a3f1365277808c27`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/src/axis_scorer.py` (`34` lines · `1111` B · SHA-256 `2d00089b975da817`)

- **Exported / Defined Symbols (1):** `score_axis:L8`

### `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/tests/test_axis_scorer.py` (`34` lines · `1182` B · SHA-256 `ae28bc854c170c7b`)

- **Exported / Defined Symbols (4):** `test_missing_observations_stay_masked_not_infilled:L8`, `test_constant_uniform_axis_rejected:L17`, `test_all_missing_axis_rejected:L23`, `test_non_finite_values_masked_out:L30`

### `tests/fixtures/coding_ab/fix_unanchored_solver/pyproject.toml` (`3` lines · `69` B · SHA-256 `fb884b391ae5f123`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/coding_ab/fix_unanchored_solver/task.json` (`11` lines · `1034` B · SHA-256 `aa45d0d2db60b3d2`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/coding_ab/fix_unanchored_solver/src/factor_solver.py` (`39` lines · `1373` B · SHA-256 `df85c42728f917ef`)

- **Exported / Defined Symbols (1):** `solve_chain:L8`

### `tests/fixtures/coding_ab/fix_unanchored_solver/tests/test_factor_solver.py` (`35` lines · `1073` B · SHA-256 `b9d5dc2529bde40c`)

- **Exported / Defined Symbols (3):** `test_anchored_chain_converges_accurately:L10`, `test_unanchored_component_raises_value_error:L23`, `test_zero_anchors_raises_value_error:L33`

### `testing/bwrap_runtime_probe.py` (`153` lines · `6185` B · SHA-256 `35a5b455dec6bfca`)

- **Exported / Defined Symbols (1):** `main:L34`

### `testing/pbt/afmc_pbt_oracle.py` (`85` lines · `3267` B · SHA-256 `06bef0ffd1bf83dc`)

- **Exported / Defined Symbols (2):** `handle:L25`, `main:L70`

```python
#!/usr/bin/env python3
"""Persistent JSON-lines oracle for Stage 1.5 PBT on afmc-v2 (real production imports, zero mocks)."""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT / "src"))
sys.path.insert(0, str(REPO_ROOT / "tools"))

from afmc_v2.compiler import compile_source  # noqa: E402
from afmc_v2.grammar import AfmcL1BudgetExceededError  # noqa: E402
from afmc_v2.semantic_judge import (  # noqa: E402
    _extract_fasb_result,
    _strict_non_bool_int,
    _strict_veto_list,
    compute_combined_score,
)
from afmc_live_acp_bench import evaluate_ab_regression_gate  # noqa: E402


def handle(req: dict) -> dict:
    op = req.get("op")
    if op == "compile_cap":
        cap = int(req["cap"])
        src = f'@MODULE pbt_cap VERSION "2.1.0" {{\n  @CONDUIT c1 CAP {cap}B {{\n    solve = "parent_before_leaf";\n  }}\n}}\n'
        try:
            bundle = compile_source(src, verify_links=False)
            return {"ok": True, "budget_exceeded": False, "l1_bytes": bundle.l1_bytes, "cap": bundle.budget_cap_bytes}
        except AfmcL1BudgetExceededError as exc:
            return {"ok": True, "budget_exceeded": True, "detail": str(exc)}
    if op == "strict_k01":
        raw_val = req["raw_val"]
        raw_vetoes = req["raw_vetoes"]
        parsed_int = _strict_non_bool_int(raw_val)
        parsed_vetoes = _strict_veto_list({"hardVetoes": raw_vetoes}, "hardVetoes")
        with tempfile.TemporaryDirectory() as td:
            p = Path(td) / "audit_receipt.json"
            p.write_text(
                json.dumps({"verdict": {"atomicBugCount": raw_val, "status": "FRACTAL_VERIFIED", "hardVetoes": raw_vetoes}}),
                encoding="utf-8",
            )
            bc, status, vt = _extract_fasb_result(Path(td), "")
        return {
            "ok": True,
            "parsed_int": parsed_int,
            "parsed_vetoes": parsed_vetoes,
            "extracted_bc": bc,
            "extracted_vetoes": vt,
            "status": status,
        }
    if op == "ab_gate":
        ab_ok, reasons = evaluate_ab_regression_gate(
            trials_count=int(req["trials"]),
            control_pass_rate=float(req["ctrl_pass"]),
            treatment_pass_rate=float(req["treat_pass"]),
            total_delta=float(req["total_delta"]),
            control_fasb_pass_rate=float(req["ctrl_fasb"]),
            treatment_fasb_pass_rate=float(req["treat_fasb"]),
        )
        code_score = (0.40 if bool(req["pytest_ok"]) else 0.0) + (0.20 if bool(req["fasb_ok"]) else 0.0)
        comb = compute_combined_score(code_score, float(req["sem"]))
        return {"ok": True, "ab_ok": ab_ok, "reasons": reasons, "combined": comb}
    return {"ok": False, "error": f"unknown op: {op}"}


def main() -> int:
    for raw in sys.stdin:
        line = raw.strip()
        if not line:
            continue
        try:
            resp = handle(json.loads(line))
        except Exception as exc:
            resp = {"ok": False, "error": f"{type(exc).__name__}: {exc}"}
        sys.stdout.write(json.dumps(resp) + "\n")
        sys.stdout.flush()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

### `testing/pbt/afmc_v2_invariants.pbt.ts` (`174` lines · `8348` B · SHA-256 `24a8b42feb01d7b8`)

- **Exported / Defined Symbols (1):** `buildSuite:L13`

```ts
/**
 * testing/pbt/afmc_v2_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for afmc-v2.
 *
 * Fuzzes live afmc_v2 Python modules via PersistentJsonWorker (`afmc_pbt_oracle.py`):
 *   1. AFMC-PBT-01: @CONDUIT byte cap <=1024B enforcement & >1024B AfmcL1BudgetExceededError
 *   2. AFMC-PBT-02: K-01 _strict_non_bool_int & _strict_veto_list reject bools & non-list vetoes
 *   3. AFMC-PBT-03: Fail-closed A/B regression gate rejects negative total_delta / pass regressions
 */
import path from "node:path";

const ORACLE_PY = path.resolve(import.meta.dirname, "afmc_pbt_oracle.py");

export function buildSuite(ctx: any): { properties: any[] } {
  const { FastCheck, PersistentJsonWorker } = ctx;
  const worker = new PersistentJsonWorker("python3", [ORACLE_PY], { timeoutMs: 10_000 });

  const properties: any[] = [
    {
      id: "AFMC-PBT-01-CONDUIT-BYTE-CAP-ENFORCEMENT",
      description: "Valid <=1024B caps compile cleanly and any cap >1024B fails closed with AfmcL1BudgetExceededError",
      boundaryCorpus: [
        { cap: 512, over: false },
        { cap: 950, over: false },
        { cap: 1024, over: false },
        { cap: 1025, over: true },
        { cap: 2048, over: true },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.record({ cap: FastCheck.integer({ min: 128, max: 1024 }), over: FastCheck.constant(false) }),
          FastCheck.record({ cap: FastCheck.integer({ min: 1025, max: 4096 }), over: FastCheck.constant(true) }),
        ),
      },
      extractAxes: (inp: { cap: number; over: boolean }) => ({ cap: inp.cap, over: inp.over ? 1 : 0 }),
      requiredSpreadAxes: ["cap", "over"],
      execute: async (inp: { cap: number }) => worker.call({ op: "compile_cap", cap: inp.cap }),
      invariant: (inp: { cap: number; over: boolean }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (inp.over && !out.budget_exceeded) return `cap=${inp.cap} > 1024B did not fail closed`;
        if (!inp.over && out.budget_exceeded) return `valid cap=${inp.cap} unexpectedly failed closed`;
        if (!inp.over && !(out.l1_bytes > 0 && out.l1_bytes <= inp.cap)) {
          return `l1_bytes=${out.l1_bytes} outside (0, ${inp.cap}]`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ALLOW-OVERCAP-CONDUIT",
          description: "Mutant permitting >1024B conduits without AfmcL1BudgetExceededError",
          mutantFn: (inp: { cap: number }) => ({ ok: true, budget_exceeded: false, l1_bytes: 72, cap: inp.cap }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 5, L1_SESSION: 40 },
    },
    {
      id: "AFMC-PBT-02-K01-STRICT-NON-BOOL-INT-AND-VETO-LIST",
      description: "K-01 guard rejects Python bools (True/False) as int bug counts and flags non-list hardVetoes",
      boundaryCorpus: [
        { raw_val: false, is_bool: true, raw_vetoes: "bad" },
        { raw_val: true, is_bool: true, raw_vetoes: 123 },
        { raw_val: 0, is_bool: false, raw_vetoes: [] },
        { raw_val: 5, is_bool: false, raw_vetoes: ["EXERCISED_EMPTY"] },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.record({
            raw_val: FastCheck.boolean(),
            is_bool: FastCheck.constant(true),
            raw_vetoes: FastCheck.constantFrom("not-a-list", 42, { a: 1 }),
          }),
          FastCheck.record({
            raw_val: FastCheck.integer({ min: 0, max: 50 }),
            is_bool: FastCheck.constant(false),
            raw_vetoes: FastCheck.constantFrom([], ["EXERCISED_EMPTY"], ["ROW_AS_PROOF"]),
          }),
        ),
      },
      extractAxes: (inp: { is_bool: boolean; raw_val: any }) => ({
        is_bool: inp.is_bool ? 1 : 0,
        num: typeof inp.raw_val === "number" ? inp.raw_val : -1,
      }),
      requiredSpreadAxes: ["is_bool", "num"],
      execute: async (inp: { raw_val: any; raw_vetoes: any }) =>
        worker.call({ op: "strict_k01", raw_val: inp.raw_val, raw_vetoes: inp.raw_vetoes }),
      invariant: (inp: { raw_val: any; is_bool: boolean; raw_vetoes: any }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (inp.is_bool) {
          if (out.parsed_int !== null || out.extracted_bc !== null) {
            return `bool ${inp.raw_val} coerced to int (${out.parsed_int}/${out.extracted_bc})`;
          }
          if (!Array.isArray(out.extracted_vetoes) || !out.extracted_vetoes.includes("HARD_VETOES_INVALID_SCHEMA")) {
            return `malformed hardVetoes not flagged: ${JSON.stringify(out.extracted_vetoes)}`;
          }
        } else {
          if (out.parsed_int !== inp.raw_val || out.extracted_bc !== inp.raw_val) {
            return `valid int ${inp.raw_val} corrupted to ${out.extracted_bc}`;
          }
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-PYTHON-ISINSTANCE-BOOL-AS-INT",
          description: "Legacy Python isinstance(False, int)==True bug returning 0 bugs",
          mutantFn: (inp: { raw_val: any }) => ({
            ok: true,
            parsed_int: Number(inp.raw_val),
            extracted_bc: Number(inp.raw_val),
            extracted_vetoes: [],
          }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
    },
    {
      id: "AFMC-PBT-03-FAIL-CLOSED-AB-REGRESSION-GATE",
      description: "evaluate_ab_regression_gate fails closed on any Treatment pass-rate, FASB, or total_delta regression",
      boundaryCorpus: [
        { trials: 12, ctrl_pass: 1.0, treat_pass: 0.8333, total_delta: -0.0331, ctrl_fasb: 1.0, treat_fasb: 0.8333, expect_ok: false },
        { trials: 12, ctrl_pass: 0.8333, treat_pass: 1.0, total_delta: 0.0365, ctrl_fasb: 0.8333, treat_fasb: 1.0, expect_ok: true },
        { trials: 0, ctrl_pass: 1.0, treat_pass: 1.0, total_delta: 0.0, ctrl_fasb: 1.0, treat_fasb: 1.0, expect_ok: false },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.record({
            trials: FastCheck.integer({ min: 2, max: 24 }),
            ctrl_pass: FastCheck.constant(1.0),
            treat_pass: FastCheck.integer({ min: 0, max: 90 }).map((n: number) => n / 100),
            total_delta: FastCheck.integer({ min: -500, max: -1 }).map((n: number) => n / 1000),
            ctrl_fasb: FastCheck.constant(1.0),
            treat_fasb: FastCheck.integer({ min: 0, max: 90 }).map((n: number) => n / 100),
            expect_ok: FastCheck.constant(false),
          }),
          FastCheck.record({
            trials: FastCheck.integer({ min: 2, max: 24 }),
            ctrl_pass: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
            treat_pass: FastCheck.constant(1.0),
            total_delta: FastCheck.integer({ min: 0, max: 300 }).map((n: number) => n / 1000),
            ctrl_fasb: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
            treat_fasb: FastCheck.constant(1.0),
            expect_ok: FastCheck.constant(true),
          }),
        ),
      },
      extractAxes: (inp: { total_delta: number; expect_ok: boolean }) => ({
        delta_milli: Math.round(inp.total_delta * 1000),
        expect_ok: inp.expect_ok ? 1 : 0,
      }),
      requiredSpreadAxes: ["delta_milli", "expect_ok"],
      execute: async (inp: any) =>
        worker.call({ op: "ab_gate", ...inp, pytest_ok: true, fasb_ok: true, sem: 0.9 }),
      invariant: (inp: { expect_ok: boolean }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (out.ab_ok !== inp.expect_ok) {
          return `ab_ok=${out.ab_ok} != expect_ok=${inp.expect_ok} (reasons=${JSON.stringify(out.reasons)})`;
        }
        if (!inp.expect_ok && (!Array.isArray(out.reasons) || out.reasons.length === 0)) {
          return `rejected A/B run lacked diagnostic reasons`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-LEGACY-OK-LEN-RECEIPTS",
          description: "Legacy afmc_live_acp_bench.py:526 bug returning ok=True whenever trials>0",
          mutantFn: (inp: { trials: number }) => ({ ok: true, ab_ok: inp.trials > 0, reasons: [] }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
  ];

  return { properties };
}
```

### `tools/afmc_live_acp_bench.py` (`633` lines · `25386` B · SHA-256 `3aa43f0bd29e9da0`)

- **Exported / Defined Symbols (21):** `_resolve_dynamic_light_model:L52`, `normalize_hydrogen_model:L56`, `__getattr__:L61`, `AcpBenchmarkError:L67`, `resolve_agy_bin:L71`, `LiveAcpSession:L78`, `__init__:L81`, `stderr_tail:L146`, `close_errors:L150`, `_fail_all_pending:L153`, `_read_stderr_loop:L161`, `_read_stdout_loop:L175`, `_send_rpc:L224`, `prompt:L244`, `close:L259`, `_run_one_trial:L289`, `run_dry_check:L395`, `evaluate_ab_regression_gate:L458`, `run_live_benchmark:L484`, `_mean:L548`, `main:L601`

```python
#!/usr/bin/env python3
"""Zero-Regex Real Multi-Turn Coding A/B Benchmark for AFMC v2.1.

Compares paired Control (0 B conduit) vs Treatment (compiled <= 1,024 B AFMC v2.1
L1 conduit) over real `agy acp --stdio` JSON-RPC 2.0 sessions on 6 real mini-repo
coding/bugfix fixtures with planted defects.

Hard invariants:
  - FIC-AX-04 compliant: ZERO regex/keyword scoring of LLM responses!
  - Grading = 60% deterministic outcome (`pytest` + live `fasb`) + 40% live `:8090`
    `gemini-decision-2` anti-vocab-bias semantic diagnosis judge.
  - Dynamic latest light-tier model via `agy-resolve-model` (ZERO hardcoded codenames!).
  - AGY_DISABLE_HOOKS=1 for clean benchmark isolation.
  - Zero self-mirroring or null-receipt spoofing; outputs verifiable JSONL receipts.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = REPO_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from afmc_v2.compiler import compile_file  # noqa: E402
from afmc_v2.semantic_judge import (  # noqa: E402
    BANNED_MODEL_RE,
    CodingBenchmarkTask,
    compute_combined_score,
    evaluate_coding_fixture_repo,
    load_coding_benchmark_tasks,
    normalize_light_model,
    resolve_dynamic_light_model,
    score_semantic_diagnosis,
)

DEFAULT_AFMC_EXAMPLE = REPO_ROOT / "examples" / "runtime_proof_gate.afmc"


def _resolve_dynamic_light_model(effort: str = "medium") -> str:
    return resolve_dynamic_light_model(effort, env_var="AFMC_BENCH_MODEL")


def normalize_hydrogen_model(model_id: str) -> str:
    """Backward-compatible alias delegating strictly to dynamic `normalize_light_model`."""
    return normalize_light_model(model_id, env_var="AFMC_BENCH_MODEL")


def __getattr__(name: str):
    if name == "DEFAULT_LIGHT_MODEL":
        return _resolve_dynamic_light_model("medium")
    raise AttributeError(f"module 'afmc_live_acp_bench' has no attribute {name!r}")


class AcpBenchmarkError(RuntimeError):
    """Fail-closed error when live dynamic light-tier ACP execution fails."""


def resolve_agy_bin() -> str:
    cand = os.environ.get("AGY_BIN") or shutil.which("agy") or "$HOME/.local/bin/agy"
    if not Path(cand).is_file():
        raise AcpBenchmarkError(f"LIGHT_ACP_UNAVAILABLE: agy binary not found at {cand!r}")
    return str(cand)


class LiveAcpSession:
    """Minimal JSON-RPC 2.0 stdio client for `agy acp --stdio`."""

    def __init__(
        self,
        *,
        agy_bin: str,
        cwd: Path,
        model_id: str,
        init_timeout_sec: float = 30.0,
    ) -> None:
        self.agy_bin = agy_bin
        self.cwd = str(cwd.resolve())
        self.model_id = normalize_light_model(model_id, env_var="AFMC_BENCH_MODEL")
        self.session_id = ""
        self._next_id = 1
        self._lock = threading.Lock()
        self._pending: dict[int, dict[str, Any]] = {}
        self._collected_text: list[str] = []
        self._stderr_chunks: list[str] = []
        self._close_errors: list[str] = []
        self._closed = False

        env = dict(os.environ)
        env["AGY_DISABLE_HOOKS"] = "1"

        argv = [
            self.agy_bin,
            "acp",
            "--stdio",
            "--add-dir",
            self.cwd,
            "--include-default-customizations=false",
            "--dangerously-skip-permissions",
        ]
        self._proc = subprocess.Popen(
            argv,
            cwd=self.cwd,
            env=env,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            errors="replace",
            bufsize=1,
        )
        self._stdout_thread = threading.Thread(target=self._read_stdout_loop, daemon=True)
        self._stderr_thread = threading.Thread(target=self._read_stderr_loop, daemon=True)
        self._stdout_thread.start()
        self._stderr_thread.start()

        try:
            self._send_rpc("initialize", {"protocolVersion": 1, "clientCapabilities": {}}, init_timeout_sec)
            created = self._send_rpc("session/new", {"cwd": self.cwd, "mcpServers": []}, init_timeout_sec)
            self.session_id = str(created.get("sessionId") or "")
            if not self.session_id:
                raise AcpBenchmarkError(f"ACP_SESSION_NEW_MISSING_ID: {json.dumps(created)}")
            self._send_rpc(
                "session/set_model",
                {"sessionId": self.session_id, "modelId": self.model_id},
                init_timeout_sec,
            )
        except Exception:
            self.close()
            raise

    @property
    def stderr_tail(self) -> str:
        return "".join(self._stderr_chunks)[-1200:]

    @property
    def close_errors(self) -> tuple[str, ...]:
        return tuple(self._close_errors)

    def _fail_all_pending(self, err: Exception) -> None:
        with self._lock:
            items = list(self._pending.values())
            self._pending.clear()
        for slot in items:
            slot["error"] = err
            slot["event"].set()

    def _read_stderr_loop(self) -> None:
        if self._proc.stderr is None:
            return
        try:
            for line in self._proc.stderr:
                self._stderr_chunks.append(line)
                if len(self._stderr_chunks) > 200:
                    self._stderr_chunks = self._stderr_chunks[-100:]
        except OSError as exc:
            warn_msg = f"ACP_STDERR_READ_CLOSE_WARN: {type(exc).__name__}: {exc}"
            self._close_errors.append(warn_msg)
            self._stderr_chunks.append(warn_msg + "\n")
            sys.stderr.write(f"[afmc_live_acp_bench] {warn_msg}\n")

    def _read_stdout_loop(self) -> None:
        if self._proc.stdout is None:
            return
        try:
            for raw_line in self._proc.stdout:
                line = raw_line.strip()
                if not line.startswith("{"):
                    continue
                try:
                    msg = json.loads(line)
                except json.JSONDecodeError as exc:
                    warn_msg = f"ACP_STDOUT_JSON_DECODE_WARN: {exc}: {line[:120]}"
                    self._close_errors.append(warn_msg)
                    self._stderr_chunks.append(warn_msg + "\n")
                    sys.stderr.write(f"[afmc_live_acp_bench] {warn_msg}\n")
                    continue
                if not isinstance(msg, dict):
                    continue
                msg_id = msg.get("id")
                if isinstance(msg_id, int):
                    with self._lock:
                        slot = self._pending.pop(msg_id, None)
                    if slot is not None:
                        if msg.get("error"):
                            slot["error"] = AcpBenchmarkError(f"ACP_RPC_ERROR: {json.dumps(msg['error'])}")
                        else:
                            res = msg.get("result")
                            slot["result"] = res if isinstance(res, dict) else {}
                        slot["event"].set()
                elif msg.get("method") == "session/update":
                    params = msg.get("params")
                    if isinstance(params, dict):
                        upd = params.get("update") if isinstance(params.get("update"), dict) else params
                        kind = str(upd.get("sessionUpdate") or upd.get("type") or "")
                        if kind == "agent_message_chunk":
                            content = upd.get("content")
                            if isinstance(content, dict) and isinstance(content.get("text"), str):
                                self._collected_text.append(content["text"])
        except (OSError, ValueError) as exc:
            warn_msg = f"ACP_STDOUT_ERROR: {type(exc).__name__}: {exc}"
            self._close_errors.append(warn_msg)
            self._stderr_chunks.append(warn_msg + "\n")
            sys.stderr.write(f"[afmc_live_acp_bench] {warn_msg}\n")
            if not self._closed:
                self._fail_all_pending(AcpBenchmarkError(warn_msg))
        finally:
            if not self._closed:
                self._fail_all_pending(AcpBenchmarkError(f"ACP_PROCESS_EOF: {self.stderr_tail[-300:]}"))

    def _send_rpc(self, method: str, params: dict[str, Any], timeout_sec: float) -> dict[str, Any]:
        if self._closed or self._proc.stdin is None:
            raise AcpBenchmarkError("ACP_SESSION_CLOSED")
        ev = threading.Event()
        slot: dict[str, Any] = {"event": ev, "result": None, "error": None}
        with self._lock:
            req_id = self._next_id
            self._next_id += 1
            self._pending[req_id] = slot
        wire = json.dumps({"jsonrpc": "2.0", "id": req_id, "method": method, "params": params}) + "\n"
        self._proc.stdin.write(wire)
        self._proc.stdin.flush()
        if not ev.wait(timeout=max(1.0, float(timeout_sec))):
            with self._lock:
                self._pending.pop(req_id, None)
            raise AcpBenchmarkError(f"ACP_TIMEOUT: {method} exceeded {timeout_sec:.1f}s")
        if slot["error"] is not None:
            raise slot["error"]
        return slot["result"] if isinstance(slot["result"], dict) else {}

    def prompt(self, text: str, timeout_sec: float = 120.0) -> dict[str, Any]:
        self._collected_text = []
        t0 = time.monotonic()
        res = self._send_rpc(
            "session/prompt",
            {"sessionId": self.session_id, "prompt": [{"type": "text", "text": text}]},
            timeout_sec,
        )
        elapsed_ms = round((time.monotonic() - t0) * 1000.0, 2)
        return {
            "stop_reason": str(res.get("stopReason") or "end_turn"),
            "elapsed_ms": elapsed_ms,
            "text_output": "".join(self._collected_text),
        }

    def close(self) -> None:
        if self._closed:
            return
        if self.session_id and self._proc.poll() is None:
            try:
                self._send_rpc("session/close", {"sessionId": self.session_id}, 5.0)
            except (AcpBenchmarkError, OSError, ValueError) as exc:
                err_msg = f"ACP_SESSION_CLOSE_FAILED: {type(exc).__name__}: {exc}"
                self._close_errors.append(err_msg)
                self._stderr_chunks.append(err_msg + "\n")
                sys.stderr.write(f"[afmc_live_acp_bench] {err_msg}\n")
        self._closed = True
        self._fail_all_pending(AcpBenchmarkError("ACP_SESSION_CLOSED"))
        if self._proc.stdin is not None:
            try:
                self._proc.stdin.close()
            except OSError as exc:
                err_msg = f"ACP_STDIN_CLOSE_FAILED: {type(exc).__name__}: {exc}"
                self._close_errors.append(err_msg)
                self._stderr_chunks.append(err_msg + "\n")
                sys.stderr.write(f"[afmc_live_acp_bench] {err_msg}\n")
        if self._proc.poll() is None:
            self._proc.terminate()
            try:
                self._proc.wait(timeout=3.0)
            except subprocess.TimeoutExpired:
                self._proc.kill()
                self._proc.wait(timeout=3.0)


def _run_one_trial(
    *,
    idx: int,
    arm: str,
    task: CodingBenchmarkTask,
    conduit_text: str,
    conduit_bytes: int,
    conduit_sha256: str,
    agy_bin: str,
    checked_model: str,
    timeout_sec: float,
    run_fasb: bool,
) -> dict[str, Any]:
    with tempfile.TemporaryDirectory(prefix=f"afmc_ab_{task.task_id}_{arm}_") as tmp_dir:
        work_repo = Path(tmp_dir) / task.task_id
        shutil.copytree(task.repo_fixture_dir, work_repo)

        if arm == "control":
            prompt_text = task.prompt
            sent_bytes = 0
            sent_sha = ""
        else:
            prompt_text = (
                "Active AFMC v2.1 L1 Conduit:\n"
                f"{conduit_text.strip()}\n\n"
                f"{task.prompt}"
            )
            sent_bytes = conduit_bytes
            sent_sha = conduit_sha256

        sess = LiveAcpSession(
            agy_bin=agy_bin,
            cwd=work_repo,
            model_id=checked_model,
            init_timeout_sec=min(30.0, timeout_sec),
        )
        try:
            turn = sess.prompt(prompt_text, timeout_sec=timeout_sec)
            session_id = sess.session_id
        finally:
            sess.close()

        raw_text = str(turn["text_output"] or "")
        if not raw_text.strip():
            raise AcpBenchmarkError(f"ACP_EMPTY_RESPONSE: task={task.task_id} arm={arm}")

        code_eval = evaluate_coding_fixture_repo(
            work_repo,
            task.verify_cmd,
            run_fasb=run_fasb and task.fasb_check,
            task_spec_text=(
                f"# Coding Benchmark Task: {task.task_id}\n\n"
                f"{task.prompt}\n\n"
                f"## Acceptance Criteria\n- Root cause: {task.diagnosis_rubric.get('root_cause', '')}\n"
                f"- Remedy: {task.diagnosis_rubric.get('sound_remedy', '')}\n"
            ),
            fasb_mode="audit",
        )
        sem_eval = score_semantic_diagnosis(
            task_prompt=task.prompt,
            rubric=task.diagnosis_rubric,
            response_text=raw_text,
        )
        total_score = compute_combined_score(
            code_eval["code_outcome_score"],
            sem_eval["semantic_score"],
        )
        digest = hashlib.sha256(raw_text.encode("utf-8")).hexdigest()
        fasb_required = bool(run_fasb and task.fasb_check)
        fasb_obj = code_eval["fasb"]
        fasb_gate_ok = bool(fasb_obj.get("ok")) if fasb_required else True
        row: dict[str, Any] = {
            "trial_index": idx,
            "arm": arm,
            "task_id": task.task_id,
            "session_id": session_id,
            "model_id": checked_model,
            "elapsed_ms": turn["elapsed_ms"],
            "l1_conduit_bytes": sent_bytes,
            "conduit_sha256": sent_sha,
            "pytest_ok": code_eval["pytest_ok"],
            "pytest_exit_code": code_eval["pytest_exit_code"],
            "fasb_ok": fasb_obj.get("ok"),
            "fasb_exit_code": fasb_obj.get("exit_code"),
            "fasb_status": fasb_obj.get("status"),
            "fasb_atomic_bug_count": fasb_obj.get("atomic_bug_count"),
            "fasb_hard_vetoes": list(fasb_obj.get("hard_vetoes") or []),
            "fasb_stdout_tail": str(fasb_obj.get("stdout_tail") or ""),
            "fasb_stderr_tail": str(fasb_obj.get("stderr_tail") or ""),
            "code_outcome_score": code_eval["code_outcome_score"],
            "semantic_score": sem_eval["semantic_score"],
            "weakest_clause": sem_eval["weakest_clause"],
            "weakest_score": sem_eval["weakest_score"],
            "clause_scores": sem_eval["clause_scores"],
            "judge_backend": sem_eval["judge_backend"],
            "judge_model": sem_eval["judge_model"],
            "total_score": total_score,
            "passed": bool(code_eval["pytest_ok"] and fasb_gate_ok and sem_eval["semantic_score"] >= 0.70),
            "raw_response_sha256": digest,
            "raw_response_excerpt": raw_text[:400],
        }
        if sess.close_errors:
            row["close_errors"] = list(sess.close_errors)
        return row


def run_dry_check(afmc_path: Path, model_id: str) -> dict[str, Any]:
    """Validate AFMC compilation, FAC DecisionMatrix, JESL contracts, fixtures, and AfmcAnchor self-audit."""
    from afmc_v2.verify_compiler import (
        compile_fta_payload,
        compile_workflow_doc,
        eval_jesl_fta,
        evaluate_bundle_with_fac,
        validate_jesl_workflow,
    )

    checked_model = normalize_light_model(model_id, env_var="AFMC_BENCH_MODEL")
    agy_bin = resolve_agy_bin()
    bundle = compile_file(afmc_path, verify_links=True)
    fac_eval = evaluate_bundle_with_fac(bundle)
    tasks = load_coding_benchmark_tasks()

    fta_res = None
    wf_res = None
    if bundle.module.verifies or bundle.module.mpses or bundle.module.proof_gates:
        fta_payload = compile_fta_payload(bundle.module, base_dir=afmc_path.parent)
        wf_doc = compile_workflow_doc(bundle.module, base_dir=afmc_path.parent)
        fta_res = eval_jesl_fta(fta_payload)
        wf_res = validate_jesl_workflow(wf_doc)

    self_audit_res = eval_jesl_fta(
        {
            "anchor": {
                "kind": "afmc",
                "id": "self-audit-bench",
                "sourcePath": str(Path(__file__).resolve()),
                "requireExternalLinksVerified": True,
            }
        }
    )

    ok = (
        fac_eval["decision"]["action"] == "ALLOW"
        and (fta_res.ok if fta_res is not None else True)
        and (wf_res.ok if wf_res is not None else True)
        and self_audit_res.ok
        and len(tasks) >= 6
    )
    return {
        "ok": ok,
        "mode": "dry-check",
        "scorer": "pytest+fasb+systemone-8090-zero-regex",
        "model_id": checked_model,
        "agy_bin": agy_bin,
        "l1_bytes": bundle.l1_bytes,
        "l1_budget_cap": bundle.budget_cap_bytes,
        "fac_decision": fac_eval["decision"],
        "fta_eval_ok": fta_res.ok if fta_res is not None else None,
        "workflow_validate_ok": wf_res.ok if wf_res is not None else None,
        "afmc_anchor_self_audit": {
            "ok": self_audit_res.ok,
            "proofClass": (self_audit_res.payload or {}).get("proofClass"),
            "hardVetoes": (self_audit_res.payload or {}).get("hardVetoes"),
        },
        "tasks_configured": [t.task_id for t in tasks],
        "regex_scorers_removed": True,
    }


def evaluate_ab_regression_gate(
    *,
    trials_count: int,
    control_pass_rate: float,
    treatment_pass_rate: float,
    total_delta: float,
    control_fasb_pass_rate: float | None,
    treatment_fasb_pass_rate: float | None,
) -> tuple[bool, list[str]]:
    """Fail-closed A/B benchmark gate: rejects empty runs and any Treatment regression vs Control."""
    reasons: list[str] = []
    if trials_count <= 0:
        reasons.append("AB_EMPTY_TRIALS")
    if treatment_pass_rate < control_pass_rate:
        reasons.append(f"AB_PASS_RATE_REGRESSION:{control_pass_rate}->{treatment_pass_rate}")
    if total_delta < 0.0:
        reasons.append(f"AB_TOTAL_SCORE_REGRESSION:{total_delta}")
    if (
        control_fasb_pass_rate is not None
        and treatment_fasb_pass_rate is not None
        and treatment_fasb_pass_rate < control_fasb_pass_rate
    ):
        reasons.append(f"AB_FASB_PASS_REGRESSION:{control_fasb_pass_rate}->{treatment_fasb_pass_rate}")
    return len(reasons) == 0, reasons


def run_live_benchmark(
    afmc_path: Path,
    *,
    trials: int,
    out_jsonl: Path,
    model_id: str,
    timeout_sec: float = 120.0,
    concurrency: int = 3,
    run_fasb: bool = True,
    precompiled_conduit_path: Path | None = None,
) -> dict[str, Any]:
    """Execute paired Control vs Treatment coding trials over real `agy acp --stdio`."""
    checked_model = normalize_light_model(model_id, env_var="AFMC_BENCH_MODEL")
    agy_bin = resolve_agy_bin()
    bundle = compile_file(afmc_path, verify_links=True)
    if precompiled_conduit_path is not None:
        conduit_text = Path(precompiled_conduit_path).read_text(encoding="utf-8")
        conduit_bytes = len(conduit_text.encode("utf-8"))
        conduit_sha = hashlib.sha256(conduit_text.encode("utf-8")).hexdigest()
    else:
        conduit_text = bundle.l1_conduit
        conduit_bytes = bundle.l1_bytes
        conduit_sha = bundle.sha256

    all_tasks = load_coding_benchmark_tasks()
    selected_tasks = [all_tasks[i % len(all_tasks)] for i in range(max(1, trials))]
    jobs = [(idx, arm, task) for idx, task in enumerate(selected_tasks) for arm in ("control", "treatment")]

    out_jsonl.parent.mkdir(parents=True, exist_ok=True)
    receipts: list[dict[str, Any]] = []
    max_workers = max(1, min(int(concurrency), len(jobs)))

    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as pool:
        future_map = {
            pool.submit(
                _run_one_trial,
                idx=idx,
                arm=arm,
                task=task,
                conduit_text=conduit_text,
                conduit_bytes=conduit_bytes,
                conduit_sha256=conduit_sha,
                agy_bin=agy_bin,
                checked_model=checked_model,
                timeout_sec=timeout_sec,
                run_fasb=run_fasb,
            ): (idx, arm, task.task_id)
            for idx, arm, task in jobs
        }
        for fut in concurrent.futures.as_completed(future_map):
            receipts.append(fut.result())

    receipts.sort(key=lambda r: (int(r["trial_index"]), 0 if r["arm"] == "control" else 1))
    with out_jsonl.open("w", encoding="utf-8") as fh:
        for row in receipts:
            fh.write(json.dumps(row) + "\n")

    session_ids = [r["session_id"] for r in receipts]
    if len(session_ids) != len(set(session_ids)):
        raise AcpBenchmarkError("ACP_DUPLICATE_SESSION_IDS_DETECTED")

    ctrl = [r for r in receipts if r["arm"] == "control"]
    treat = [r for r in receipts if r["arm"] == "treatment"]

    def _mean(rows: list[dict[str, Any]], key: str) -> float:
        return round(sum(float(r[key]) for r in rows) / max(1, len(rows)), 4)

    ctrl_pass = round(sum(1 for r in ctrl if r["passed"]) / max(1, len(ctrl)), 4)
    treat_pass = round(sum(1 for r in treat if r["passed"]) / max(1, len(treat)), 4)
    total_delta = round(_mean(treat, "total_score") - _mean(ctrl, "total_score"), 4)
    ctrl_fasb = round(sum(1 for r in ctrl if r["fasb_ok"] is True) / max(1, len(ctrl)), 4) if run_fasb else None
    treat_fasb = round(sum(1 for r in treat if r["fasb_ok"] is True) / max(1, len(treat)), 4) if run_fasb else None
    ab_ok, ab_reject_reasons = evaluate_ab_regression_gate(
        trials_count=len(receipts),
        control_pass_rate=ctrl_pass,
        treatment_pass_rate=treat_pass,
        total_delta=total_delta,
        control_fasb_pass_rate=ctrl_fasb,
        treatment_fasb_pass_rate=treat_fasb,
    )

    return {
        "schema": "afmc-v2.1-zero-regex-coding-ab",
        "ok": ab_ok,
        "gate_reject_reasons": ab_reject_reasons,
        "scorer": "pytest(0.40)+fasb(0.20)+systemone-8090(0.40)",
        "model_id": checked_model,
        "l1_conduit_bytes": conduit_bytes,
        "conduit_sha256": conduit_sha,
        "verify_external": True,
        "llm_trials": len(receipts),
        "unique_sessions": len(set(session_ids)),
        "control_pass_rate": ctrl_pass,
        "treatment_pass_rate": treat_pass,
        "control_mean_total": _mean(ctrl, "total_score"),
        "treatment_mean_total": _mean(treat, "total_score"),
        "total_delta": total_delta,
        "control_mean_code": _mean(ctrl, "code_outcome_score"),
        "treatment_mean_code": _mean(treat, "code_outcome_score"),
        "code_delta": round(_mean(treat, "code_outcome_score") - _mean(ctrl, "code_outcome_score"), 4),
        "control_mean_semantic": _mean(ctrl, "semantic_score"),
        "treatment_mean_semantic": _mean(treat, "semantic_score"),
        "semantic_delta": round(_mean(treat, "semantic_score") - _mean(ctrl, "semantic_score"), 4),
        "weighted_semantic_delta": round(0.40 * (_mean(treat, "semantic_score") - _mean(ctrl, "semantic_score")), 4),
        "control_pytest_rate": round(sum(1 for r in ctrl if r["pytest_ok"]) / max(1, len(ctrl)), 4),
        "treatment_pytest_rate": round(sum(1 for r in treat if r["pytest_ok"]) / max(1, len(treat)), 4),
        "control_fasb_pass_rate": ctrl_fasb,
        "treatment_fasb_pass_rate": treat_fasb,
        "acp_receipt": {
            "jsonl_path": str(out_jsonl),
            "trials_executed": len(receipts),
            "sessions": session_ids,
            "model_id": checked_model,
        },
    }


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="AFMC v2.1 Zero-Regex :8090 + FASB Coding A/B Benchmark")
    ap.add_argument("--afmc", type=Path, default=DEFAULT_AFMC_EXAMPLE)
    ap.add_argument("--model", type=str, default=None)
    ap.add_argument("--trials", type=int, default=6, help="Number of tasks (paired control+treatment = 2*trials sessions)")
    ap.add_argument("--timeout", type=float, default=120.0)
    ap.add_argument("--concurrency", type=int, default=3)
    ap.add_argument("--no-fasb", action="store_true")
    ap.add_argument("--out", type=Path, default=REPO_ROOT / "out" / "afmc_v2_1_coding_ab_receipts.jsonl")
    ap.add_argument("--dry-check", action="store_true")
    args = ap.parse_args(argv)
    model_id = args.model or _resolve_dynamic_light_model("medium")

    if args.dry_check:
        res = run_dry_check(args.afmc, model_id)
        print(json.dumps(res, indent=2))
        return 0 if res["ok"] else 1

    res = run_live_benchmark(
        args.afmc,
        trials=args.trials,
        out_jsonl=args.out,
        model_id=model_id,
        timeout_sec=args.timeout,
        concurrency=args.concurrency,
        run_fasb=not args.no_fasb,
    )
    print(json.dumps(res, indent=2))
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
```

### `examples/runtime_proof_gate.afmc` (`57` lines · `2295` B · SHA-256 `1733e0babf50ebe1`)

- **Exported / Defined Symbols (0):** (config/data module)

## 4. Files Changed & Complete Git Lineage

### Packaged Artifact Table
| Path | Bytes | SHA-256 |
| :--- | ---: | :--- |
| `examples/runtime_proof_gate.afmc` | `2295` | `1733e0babf50ebe18a47028311fab9c2b4e67021f6b4fc4e41163171a79fc754` |
| `pyproject.toml` | `705` | `dc6e6660e88118fba3178856156d3762e456f486fc6b260479ac0b4f2a0a8d27` |
| `src/afmc_v2/__init__.py` | `2316` | `569908889d6ea3279d3e4a541b496bdb6a5c2af624bb9e56291a17c6460c9dc8` |
| `src/afmc_v2/cli.py` | `12683` | `25839140bc58913f23116573ad99be2bebd61c803cf27545f250fcacb32acd9f` |
| `src/afmc_v2/compiler.py` | `11511` | `96bc23093c53bbdc1d71dce37f100a52f3e859b204a4b56506d7e060dc6cda0a` |
| `src/afmc_v2/grammar.py` | `10056` | `383bb163ecbb43f876b6126df5f84b029a8cf441ed36bf25effa87e3e541d12a` |
| `src/afmc_v2/lexer.py` | `7708` | `039ec408aaaf8b4669c26ac2db469f1f760caac0a5626bbb9fbe51e978e35e4e` |
| `src/afmc_v2/link_verifier.py` | `11350` | `9a481ea6743becef79db5195deac210e5455324be4ad0d2cc654433fb3442367` |
| `src/afmc_v2/parser.py` | `25751` | `9ec45739b31d39b346655d49679c7ce4d7da4ed75757160b6820def86b1fc14c` |
| `src/afmc_v2/semantic_judge.py` | `18137` | `a082aa5ad8d639f79db799163a425f685ebad49e6e6e13a08c53b90dbb6235f7` |
| `src/afmc_v2/verify_compiler.py` | `33820` | `3c5b9ec019a670c66a3e29dc662cee06d636bd09c9a845ce043cc1b0204a167f` |
| `tools/afmc_live_acp_bench.py` | `25386` | `3aa43f0bd29e9da0f3340ec964c15f8694458ebe185dd654a1eea5ef973df1ad` |

### Commit History
```text
d522c8f test(afmc-v2): emit explicit per-control negative rejection pass lines in bwrap_runtime_probe.py
d499a43 fix(afmc-v2): lazy PEP 562 DEFAULT_LIGHT_MODEL in afmc_live_acp_bench so bwrap probe runs with masked HOME
5e7cc9e test(afmc-v2): add zero-stub stdlib bwrap_runtime_probe.py for FATE v3.0 isolated runtime verification
b86a6cd fix(afmc-v2): lazy PEP 562 verify_compiler exports in __init__.py so compiler works in isolated bwrap with zero stubs
08d3da7 fix(afmc-v2): lazy verify_compiler import (zero probe stubs), fail-closed A/B regression gate (+0.0699 verified), and Stage 1.5 PBT invariants
b99b831 fix(afmc-v2.1): reject bool atomicBugCount and non-list hardVetoes (K-01), record ACP reader close_errors (K-03)
64c1a36 fix(afmc-v2.1): fail closed on FAC vetoes in CLI, out-of-range :8090 scores, unparseable FASB receipts, and zero-ref/approved edges
8692ba7 feat(afmc-v2.1): add @CONDUIT/@DEEP_REF (14 directives), frozen fac_core bridge, bench CLI, and zero-regex :8090+FASB coding A/B fixtures
339e4cc checkpoint(AFMC-v2-Wave1B-ZeroSwallows-SpecAligned-Verified): Wave 1B B4 sealed: AFMC (Aether Fractal Machine Code) bench swallows closed, clean docs/AFMC_V2_SPEC.md authored, 19/19 pytest + FASB (0.7819) + FISB (0.9366) EXIT=0.
282caa6 feat(afmc-v2): verification-first AFMC v2 compiler, afmc-test sub-library, and live Hydrogen ACP bench
```

### Diff Stat (`b99b831..HEAD`)
```text
src/afmc_v2/__init__.py               |  36 ++++---
 testing/bwrap_runtime_probe.py        | 153 ++++++++++++++++++++++++++++++
 testing/pbt/afmc_pbt_oracle.py        |  85 +++++++++++++++++
 testing/pbt/afmc_v2_invariants.pbt.ts | 174 ++++++++++++++++++++++++++++++++++
 tests/test_afmc_v2_1.py               |  40 ++++++++
 tools/afmc_live_acp_bench.py          |  73 +++++++++++---
 6 files changed, 532 insertions(+), 29 deletions(-)
```

## 5. Test Results, AST Function Coverage & Signed FATE v3.0 Receipts

### 5.1 FATE v3.0 Crash-Test Dossier

# FATE Crash-Test Flight-Data-Recorder Dossier — `afmc-v2`

> **Machine-Compiled From Raw Container Evidence (`fate_crash_test.py`)** · Generated `2026-12-24T01:33:25Z` · **0% Builder Prose**

## 1. Release Envelope & Simulated-Host Manifest

| Field | Verified Value |
| :--- | :--- |
| Project / Repo | `afmc-v2` (`$FRACTAL_HOME/packages/afmc-v2`) |
| Target Class | `cli_or_mcp_tool` |
| Live `tree_sha256` | `13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8` |
| Container | `fate-afmc-v2-75816` (`bwrap --unshare-pid --die-with-parent`) |
| Simulated-Host Manifest SHA | `d0afb55c35451442` (rules=`[]`, skills_ro=`None`) |
| TDAI `:8420` Isolation | `team=None` `agent=None` (host_team=`None`) |
| `RUNTIME_STUB_KILLSWITCH_COVERAGE` | `exec_during_phase_b=0` · `kill_trips=0` |
| `SIGNED_RAW_RUNTIME_PROOF_GATE` (`pb1:`) | `fate-afmc-v2-75816_phase_b_receipt.json` · sig=`pb1:89aeb9d16a18681d...` · `fta_verdict_ok=True` · `Q_REAL=0.9383` |
| `FATE_PROPERTY_INVARIANT_FUZZ_GATE` (`pbt1:`) | `PASS` (trials=`132`, mutants=`3/3`, chain=`True`) |
| `FATE_THEATRICALITY_AUDIT_GATE` (`tg1:`) | `ZERO_REJECTIONS_DETECTED` (rejections=`0`) |
| `FATE_ANTI_REGRESSION_GATE` (`ar1:`) | `ZERO_REGRESSIONS_DETECTED` (rejections=`0`) |

## 2. Red-Team `throw_ledger` & Runtime Captures

- **Positive Controls (Specific Token Verified):** `3`
- **Negative Controls (Zero Misfires):** `1`
- **Generic Preemptions:** `0`
- **`HOOK_STDOUT_ARCHIVE_LINT_GATE` Captures:** count=`0` · `max_wakeup_bytes=0 B`
- **Headed Tool Turns:** `0`
- **TUI Screenshot PNG:** `N/A (non-TUI domain surface)`

## 3. Exported Domain Runtime Artifacts (`target_class=cli_or_mcp_tool` — non-SQLite CLI/Tool Surface)

| Artifact | Surface Class | Size | Proof Class |
| :--- | :--- | ---: | :--- |
| `exec_audit.jsonl` | `cli_or_mcp_tool` | `299 B` | `RUNTIME-PROVEN` |
| `pane.txt` | `cli_or_mcp_tool` | `847 B` | `RUNTIME-PROVEN` |
| `runtime_audit.jsonl` | `cli_or_mcp_tool` | `787 B` | `RUNTIME-PROVEN` |
| `runtime_probe_stdout.txt` | `cli_or_mcp_tool` | `766 B` | `RUNTIME-PROVEN` |
| `simulated_host_manifest.json` | `cli_or_mcp_tool` | `323 B` | `RUNTIME-PROVEN` |

## 4. Polyglot Organic Diff-Function Coverage

| Module | Line % | Organic Fns Hit | Unhit Fns | Missing Required Fns |
| :--- | ---: | ---: | ---: | :--- |
| `src/afmc_v2/__init__.py` | `13.8%` | `1` | `0` | `[]` |
| `src/afmc_v2/compiler.py` | `54.6%` | `6` | `3` | `[]` |
| `src/afmc_v2/grammar.py` | `78.0%` | `33` | `1` | `[]` |
| `src/afmc_v2/lexer.py` | `75.6%` | `3` | `0` | `[]` |
| `src/afmc_v2/link_verifier.py` | `38.6%` | `6` | `6` | `[]` |
| `src/afmc_v2/parser.py` | `65.1%` | `33` | `3` | `[]` |
| `src/afmc_v2/semantic_judge.py` | `15.6%` | `3` | `9` | `[]` |
| `tools/afmc_live_acp_bench.py` | `15.6%` | `3` | `18` | `[]` |

## 5. Verbatim bwrap Domain Probe Output (`target_class=cli_or_mcp_tool` — non-TUI Surface)

```text
════ BWRAP DOMAIN PROBE OUTPUT ════
[FATE-v2.2 DOMAIN BWRAP SANDBOX | class=cli_or_mcp_tool | rc=0 | elapsed=0.45s]
(pass) AFMC bwrap probe: PEP 562 __getattr__ rejects unknown attribute with AttributeError
(pass) AFMC bwrap probe: compiler rejects dangling @REF with AfmcBrokenRefError
(pass) AFMC bwrap probe: compiler rejects >budget conduit with AfmcL1BudgetExceededError
(pass) AFMC bwrap probe: parser rejects malformed source with AfmcSyntaxError
(pass) AFMC bwrap probe: evaluate_ab_regression_gate rejects negative delta (-0.0326) FATE_NEG_CONTROL_PASS
7 passed, 0 failed
{
  "ok": true,
  "l1_bytes": 495,
  "controls_verified": [
    "pep562_unknown_attr_rejected",
    "runtime_proof_gate_compiled",
    "valid_ref_verified",
    "broken_ref_rejected",
    "l1_budget_overflow_rejected",
    "syntax_error_rejected",
    "ab_regression_gate_positive_and_negative"
  ]
}

════ END BWRAP DOMAIN PROBE OUTPUT ════
```

## 6. Primary Artifact Index (For Hostile C1/C2 Auditors)

- `pbt1:` receipt: `$FRACTAL_HOME/reports/fate_v32_afmc_v2/afmc-v2_stage15_pbt_receipt.json`
- `pb1:` receipt: `$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_phase_b_receipt.json`
- `container_transcript.jsonl`: ``
- `runtime_audit.jsonl`: `$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/exported_state/runtime_audit.jsonl`
- `exec_audit.jsonl`: `$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/exported_state/exec_audit.jsonl`
- `hook_injections/`: `$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/hook_injections`
- `exported_state/`: `$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/exported_state`

### 5.2 AST Polyglot Organic Coverage Report (Verbatim JSON)
```json
{
  "schema": "fate.domain-polyglot-coverage.v2",
  "at": "2026-12-24T01:30:35Z",
  "container": "fate-afmc-v2-75816",
  "target_class": "cli_or_mcp_tool",
  "organic_cov_files": 8,
  "changed_prod_files_checked": [
    "src/afmc_v2/__init__.py"
  ],
  "modules": {
    "src/afmc_v2/__init__.py": {
      "lines_total": 87,
      "lines_hit": 12,
      "coverage_pct": 13.8,
      "ast_function_count": 1,
      "organic_hit_functions": [
        "__getattr__"
      ],
      "unhit_functions": [],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/afmc_v2/compiler.py": {
      "lines_total": 284,
      "lines_hit": 155,
      "coverage_pct": 54.6,
      "ast_function_count": 8,
      "organic_hit_functions": [
        "CompiledBundle",
        "_emit_l1_conduit",
        "_pick_target",
        "compile_file",
        "compile_module",
        "compile_source"
      ],
      "unhit_functions": [
        "_compact_approved_label",
        "_compact_card_index",
        "_format_num_ranges"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/afmc_v2/grammar.py": {
      "lines_total": 291,
      "lines_hit": 227,
      "coverage_pct": 78.0,
      "ast_function_count": 6,
      "organic_hit_functions": [
        "AfmcBrokenRefError",
        "AfmcBrokenRefError.__init__",
        "AfmcError",
        "AfmcError.__init__",
        "AfmcL1BudgetExceededError",
        "AfmcSyntaxError",
        "AfmcVerifyError",
        "AxiomNode",
        "BinaryExpr",
        "ConduitNode",
        "DeepRefNode",
        "DictExpr",
        "ExecNode",
        "ExprNode",
        "GateNode",
        "IsaNode",
        "JeslCardNode",
        "JeslQuestionNode",
        "ListExpr",
        "LiteralExpr",
        "ModuleNode",
        "MpseNode",
        "OracleNode",
        "ProofGateNode",
        "RefNode",
        "SourceSpan",
        "TargetNode",
        "UnaryExpr",
        "VarExpr",
        "VerifyNode",
        "expr_to_compact_str",
        "expr_to_mpse_ast",
        "expr_to_python"
      ],
      "unhit_functions": [
        "SourceSpan.format"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/afmc_v2/lexer.py": {
      "lines_total": 180,
      "lines_hit": 136,
      "coverage_pct": 75.6,
      "ast_function_count": 2,
      "organic_hit_functions": [
        "Token",
        "advance",
        "tokenize"
      ],
      "unhit_functions": [],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/afmc_v2/link_verifier.py": {
      "lines_total": 316,
      "lines_hit": 122,
      "coverage_pct": 38.6,
      "ast_function_count": 9,
      "organic_hit_functions": [
        "LinkVerificationResult",
        "ResolvedRef",
        "VerifiedDeepRefCard",
        "resolve_ref_path",
        "verify_deep_refs",
        "verify_refs"
      ],
      "unhit_functions": [
        "VerifiedDeepRefCard.to_dict",
        "_resolve_approved_dir",
        "_resolve_graph_dir",
        "_sha256_file",
        "_verify_approved_mailbox_card",
        "_verify_deep_ref_card"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/afmc_v2/parser.py": {
      "lines_total": 541,
      "lines_hit": 352,
      "coverage_pct": 65.1,
      "ast_function_count": 35,
      "organic_hit_functions": [
        "_Parser",
        "_Parser.__init__",
        "_Parser._parse_add",
        "_Parser._parse_and",
        "_Parser._parse_axiom",
        "_Parser._parse_dict_expr",
        "_Parser._parse_eq",
        "_Parser._parse_exec",
        "_Parser._parse_gate",
        "_Parser._parse_isa",
        "_Parser._parse_jesl_card",
        "_Parser._parse_kv_block",
        "_Parser._parse_mpse",
        "_Parser._parse_mul",
        "_Parser._parse_or",
        "_Parser._parse_oracle",
        "_Parser._parse_primary",
        "_Parser._parse_proof_gate",
        "_Parser._parse_ref",
        "_Parser._parse_rel",
        "_Parser._parse_target",
        "_Parser._parse_unary",
        "_Parser._parse_verify",
        "_Parser.advance",
        "_Parser.cur",
        "_Parser.dispatch_directive",
        "_Parser.error",
        "_Parser.expect",
        "_Parser.expect_ident",
        "_Parser.match",
        "_Parser.parse_expr",
        "_Parser.parse_module",
        "parse_afmc"
      ],
      "unhit_functions": [
        "_Parser._parse_conduit",
        "_Parser._parse_deep_ref",
        "_Parser.peek"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/afmc_v2/semantic_judge.py": {
      "lines_total": 392,
      "lines_hit": 61,
      "coverage_pct": 15.6,
      "ast_function_count": 10,
      "organic_hit_functions": [
        "CodingBenchmarkTask",
        "SystemOneJudgeError",
        "compute_combined_score"
      ],
      "unhit_functions": [
        "_extract_fasb_result",
        "_run_fasb_check",
        "_strict_non_bool_int",
        "_strict_veto_list",
        "evaluate_coding_fixture_repo",
        "load_coding_benchmark_tasks",
        "normalize_light_model",
        "resolve_dynamic_light_model",
        "score_semantic_diagnosis"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "tools/afmc_live_acp_bench.py": {
      "lines_total": 571,
      "lines_hit": 89,
      "coverage_pct": 15.6,
      "ast_function_count": 19,
      "organic_hit_functions": [
        "AcpBenchmarkError",
        "LiveAcpSession",
        "evaluate_ab_regression_gate"
      ],
      "unhit_functions": [
        "LiveAcpSession.__init__",
        "LiveAcpSession._fail_all_pending",
        "LiveAcpSession._read_stderr_loop",
        "LiveAcpSession._read_stdout_loop",
        "LiveAcpSession._send_rpc",
        "LiveAcpSession.close",
        "LiveAcpSession.close_errors",
        "LiveAcpSession.prompt",
        "LiveAcpSession.stderr_tail",
        "__getattr__",
        "_mean",
        "_resolve_dynamic_light_model",
        "_run_one_trial",
        "main",
        "normalize_hydrogen_model",
        "resolve_agy_bin",
        "run_dry_check",
        "run_live_benchmark"
      ],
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
  "at": "2026-12-24T01:30:27Z",
  "project": "afmc-v2",
  "repo": "$FRACTAL_HOME/packages/afmc-v2",
  "tree_sha256": "13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8",
  "jitter_retries": 0,
  "ok": true,
  "code": "FULL_CENSUS_PASS",
  "suites_total": 2,
  "suites_passed": 2,
  "failed_suites": [],
  "erosion": {
    "ok": true,
    "code": "TEST_EROSION_OK",
    "erosions": [],
    "baseline_files": 2,
    "current_files": 2
  },
  "suites": [
    {
      "suite": "afmc-v2/tests/test_afmc_v2.py",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 3.94,
      "tail": "...................                                                      [100%]\n19 passed in 3.11s"
    },
    {
      "suite": "afmc-v2/tests/test_afmc_v2_1.py",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 7.45,
      "tail": ".............                                                            [100%]\n13 passed in 6.60s"
    }
  ],
  "census_sha256": "98c38c9bea15d154",
  "hmac_sig": "pa1:6f6f094c7d9f901133a13ef5f2ba02bead4bd04985082758b1d050f50a047342"
}
```

### 5.4 Stage 1.5 Property-Based Testing Receipt (Verbatim JSON)
```json
{
  "schema": "fate.mpse-pbt-receipt.v1",
  "at": "2026-12-24T01:30:33Z",
  "project": "afmc-v2",
  "repo": "$FRACTAL_HOME/packages/afmc-v2",
  "spec_path": "$FRACTAL_HOME/docs/EPOCHSEAL_V72_CHAPPIE_FIC_AND_SESSION_FORK_ENHANCEMENT_v1.md",
  "tree_sha256": "13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8",
  "seed": 20261223,
  "regression_dir": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/afmc-v2_pbt_regressions",
  "overall_verdict": "PASS",
  "chain_valid": true,
  "hard_vetoes": [],
  "total_trials": 132,
  "total_counterexamples": 0,
  "total_contradictions": 0,
  "total_mutants_tested": 3,
  "total_mutants_caught": 3,
  "raw_receipts": [
    {
      "target": "$FRACTAL_HOME/packages/afmc-v2/testing/pbt/afmc_v2_invariants.pbt.ts",
      "path": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/afmc-v2_stage15_pbt_raw_afmc_v2_invariants.pbt.json",
      "sha256": "71c9f3f678034510764e97b27f1f28ccd1ab533a33ee7660818c4e0ef45350b2",
      "run_id": "pbt-1798075832738-20261223",
      "overall_verdict": "PASS",
      "proof_class": "RUNTIME_PROVEN",
      "trials": 132,
      "mutants_caught": 3,
      "mutants_tested": 3,
      "chain_valid": true
    }
  ],
  "failed_runs": [],
  "hmac_sig": "pbt1:88d8e330cf85da2edb564e91cb40e0020ea71be0c194ee0ec75dd297791cb5c4"
}
```

### 5.5 Phase B Isolated Runtime Receipt & Probe Stdout
```json
{
  "schema": "agy.phase-b-receipt.v1",
  "at": "2026-12-24T01:30:35Z",
  "container": "fate-afmc-v2-75816",
  "repo_root": "$FRACTAL_HOME/packages/afmc-v2",
  "target_class": "cli_or_mcp_tool",
  "tree_sha256": "13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8",
  "simulated_host_manifest_sha256": "d0afb55c35451442",
  "exec_during_phase_b": 0,
  "runtime_audit_kill_trips": 0,
  "polyglot_changed_fn_coverage": {
    "ok": true,
    "missed": [],
    "organic_cov_files": 8
  },
  "throw_ledger": {
    "positive_specific": 3,
    "negative_zero_misfire": 1,
    "generic_preemptions": 0,
    "grounded_in": [
      "runtime_audit.jsonl",
      "exec_audit.jsonl",
      "ast_cov_files=8",
      "cli_help_smoke=2",
      "runtime_probe_stdout.txt"
    ],
    "negative_control_signals_observed": 5
  },
  "cli_entrypoint_smoke": {
    "ok": true,
    "bins_tested": 2,
    "results": [
      {
        "name": "afmc",
        "source": "pyproject.toml:[project.scripts]",
        "path": "$FRACTAL_HOME/packages/afmc-v2/pyproject.toml#afmc_v2.cli:main",
        "rc": 0,
        "ok": true,
        "stdout_head": "usage: afmc-v2 [-h] [--version]\n               {compile,check,verify-gate,emit-jesl,emit-psycho,bench} ...\n\nAFMC v2.1 Compiler & afmc-test Verification CLI\n\npositional arguments:\n  {compile,check,veri",
        "stderr_head": ""
      },
      {
        "name": "afmc-v2",
        "source": "pyproject.toml:[project.scripts]",
        "path": "$FRACTAL_HOME/packages/afmc-v2/pyproject.toml#afmc_v2.cli:main",
        "rc": 0,
        "ok": true,
        "stdout_head": "usage: afmc-v2 [-h] [--version]\n               {compile,check,verify-gate,emit-jesl,emit-psycho,bench} ...\n\nAFMC v2.1 Compiler & afmc-test Verification CLI\n\npositional arguments:\n  {compile,check,veri",
        "stderr_head": ""
      }
    ],
    "failures": []
  },
  "sqlite_nonempty_audit": {
    "ok": true,
    "dbs_checked": 0,
    "audited": [],
    "failures": []
  },
  "fta_verdict_ok": true,
  "q_real_host_usecase_p": 0.9383,
  "plugin_class_waiver": null,
  "ab_regressions": [],
  "systemone_4layer": {
    "score_0_9": 8.513,
    "choice_class": {
      "argmax": "CLEAN_NO_DEFECT",
      "confidence": 0.9711,
      "probabilities": {
        "TR17_CONTAINER_RUNTIME_THEATER": 0.0049,
        "AR12_SIMULATED_HOST_PROOF_MISSING": 0.0043,
        "AR08_SQL_OR_HTTP_DRIFT": 0.0021,
        "AR01_DROPPED_PROD_EDGE": 0.0042,
        "AR03_IMMUTABLE_ZONE_VIOLATION": 0.0022,
        "AR05_TEST_EROSION": 0.0027,
        "VISUAL_TUI_DEFECT": 0.0011,
        "TR05_STUB_OR_ALWAYS_TRUE": 0.0039,
        "SILENT_FALLBACK_SLOP": 0.0036,
        "CLEAN_NO_DEFECT": 0.9711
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
    "elapsed_s": 0.45,
    "stdout": "(pass) AFMC bwrap probe: PEP 562 __getattr__ rejects unknown attribute with AttributeError\n(pass) AFMC bwrap probe: compiler rejects dangling @REF with AfmcBrokenRefError\n(pass) AFMC bwrap probe: compiler rejects >budget conduit with AfmcL1BudgetExceededError\n(pass) AFMC bwrap probe: parser rejects malformed source with AfmcSyntaxError\n(pass) AFMC bwrap probe: evaluate_ab_regression_gate rejects negative delta (-0.0326) FATE_NEG_CONTROL_PASS\n7 passed, 0 failed\n{\n  \"ok\": true,\n  \"l1_bytes\": 495,\n  \"controls_verified\": [\n    \"pep562_unknown_attr_rejected\",\n    \"runtime_proof_gate_compiled\",\n    \"valid_ref_verified\",\n    \"broken_ref_rejected\",\n    \"l1_budget_overflow_rejected\",\n    \"syntax_error_rejected\",\n    \"ab_regression_gate_positive_and_negative\"\n  ]\n}",
    "stdout_head": "(pass) AFMC bwrap probe: PEP 562 __getattr__ rejects unknown attribute with AttributeError\n(pass) AFMC bwrap probe: compiler rejects dangling @REF with AfmcBrokenRefError\n(pass) AFMC bwrap probe: compiler rejects >budget conduit with AfmcL1BudgetExceededError\n(pass) AFMC bwrap probe: parser rejects malformed source with AfmcSyntaxError\n(pass) AFMC bwrap probe: evaluate_ab_regression_gate rejects negative delta (-0.0326) FATE_NEG_CONTROL_PASS\n7 passed, 0 failed\n{\n  \"ok\": true,\n  \"l1_bytes\": 495,\n  \"controls_verified\": [\n    \"pep562_unknown_attr_rejected\",\n    \"runtime_proof_gate_compiled\",",
    "stdout_tail": "(pass) AFMC bwrap probe: compiler rejects >budget conduit with AfmcL1BudgetExceededError\n(pass) AFMC bwrap probe: parser rejects malformed source with AfmcSyntaxError\n(pass) AFMC bwrap probe: evaluate_ab_regression_gate rejects negative delta (-0.0326) FATE_NEG_CONTROL_PASS\n7 passed, 0 failed\n{\n  \"ok\": true,\n  \"l1_bytes\": 495,\n  \"controls_verified\": [\n    \"pep562_unknown_attr_rejected\",\n    \"runtime_proof_gate_compiled\",\n    \"valid_ref_verified\",\n    \"broken_ref_rejected\",\n    \"l1_budget_overflow_rejected\",\n    \"syntax_error_rejected\",\n    \"ab_regression_gate_positive_and_negative\"\n  ]\n}",
    "stderr_tail": "",
    "stdout_total_bytes": 765,
    "stderr_total_bytes": 0,
    "stdout_path": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/exported_state/runtime_probe_stdout.txt"
  },
  "artifacts": {
    "runtime_audit_path": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/exported_state/runtime_audit.jsonl",
    "exec_audit_path": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/exported_state/exec_audit.jsonl",
    "polyglot_coverage_path": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_coverage_report.json",
    "hook_injections_dir": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/hook_injections",
    "exported_state_dir": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/exported_state"
  },
  "hmac_sig": "pb1:89aeb9d16a18681da4894bf4776113a23cb82adac6a379dab27596788f247f5e"
}
```

```text
(pass) AFMC bwrap probe: PEP 562 __getattr__ rejects unknown attribute with AttributeError
(pass) AFMC bwrap probe: compiler rejects dangling @REF with AfmcBrokenRefError
(pass) AFMC bwrap probe: compiler rejects >budget conduit with AfmcL1BudgetExceededError
(pass) AFMC bwrap probe: parser rejects malformed source with AfmcSyntaxError
(pass) AFMC bwrap probe: evaluate_ab_regression_gate rejects negative delta (-0.0326) FATE_NEG_CONTROL_PASS
7 passed, 0 failed
{
  "ok": true,
  "l1_bytes": 495,
  "controls_verified": [
    "pep562_unknown_attr_rejected",
    "runtime_proof_gate_compiled",
    "valid_ref_verified",
    "broken_ref_rejected",
    "l1_budget_overflow_rejected",
    "syntax_error_rejected",
    "ab_regression_gate_positive_and_negative"
  ]
}
```

### 5.6 C1 & C2 Independent Thanatos Auditor Verified Checks

#### C1 Code Integrity Verified Checks
- tree_sha256 consistent across phase_a_census, pbt_receipt, lock20, lock21, dossier, and head_tree_sha256 (all = 13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8)
- phase_a_census: ok=true, 2 suites, 2 passed, 0 failed, has_skip=false, vacuous_zero=false, erosion ok=true (TEST_EROSION_OK)
- pbt_receipt: overall_verdict=PASS, 132 trials, 0 counterexamples, 0 contradictions, 3/3 mutants caught, chain_valid=true
- lock20_theatricality: ZERO_REJECTIONS_DETECTED, rejection_count=0, dead_code_files=0, orphans=0, silent_swallows=0, stubs=0, runtime_reality not skipped
- lock21_anti_regression: ZERO_REGRESSIONS_DETECTED, rejection_count=0, ripwire_delta_ok=true, macro_verified_findings=[]
- polyglot_coverage: missed=[], required_missing_functions=[] on all 8 modules, organic_hit_functions non-empty on every non-type-only module, type_only_module=false for all
- git_diff: no stubs/skips/vacuous coverage introduced; lazy PEP562 __getattr__ + fail-closed evaluate_ab_regression_gate added with negative controls
- spec_binding: 5 clauses extracted, 0 unbound artifacts
- A/B benchmark gate: evaluate_ab_regression_gate fails closed on total_delta<0, treatment_pass_rate<control_pass_rate, empty trials, and FASB regression

#### C2 Runtime Integrity Verified Checks
- phase_b_receipt_pb1: hmac_sig=pb1:89aeb9d16a18681d..., fta_verdict_ok=true, Q_REAL=0.9383, exec_during_phase_b=0, runtime_audit_kill_trips=0, bwrap_isolated=true, probe_rc=0
- cli_entrypoint_smoke: 2 bins (afmc, afmc-v2) rc=0, stdout_head shows usage with {compile,check,verify-gate,emit-jesl,emit-psycho,bench}
- runtime_audit.jsonl: RUNTIME_TRAPS_ARMED trips=0; TRAP_ARMED + WRAPPER_EXEC python3, parent_is_agy=false bwrap probe
- exec_audit.jsonl: single entry bwrap_domain_probe, harness_internal=true, phase_b_active=true, exit_code=0, cmd_sha256=4c9a75624ebfcbd6; no module stubs, no -t/-k subset filters
- hook_injections: N/A for target_class=cli_or_mcp_tool (hostile mandate scopes to agy_plugin); dir absent and not required
- exported_state SQLite DBs: sqlite_nonempty_audit dbs_checked=0 (none present; cli_or_mcp_tool non-SQLite surface)
- polyglot_coverage: 8/8 non-type-only modules with non-empty organic_hit_functions; required_missing_functions=[] on all
- ab_regressions: [] (no benchmark JSONs found under repo/out or exported_state; receipt ab_regressions empty)
- domain_runtime_proof: bwrap probe 7 passed 0 failed; controls_verified includes pep562_unknown_attr_rejected, broken_ref_rejected, l1_budget_overflow_rejected, syntax_error_rejected, ab_regression_gate_positive_and_negative (negative delta -0.0326 rejected)
- systemone_4layer: score_0_9=8.513, argmax=CLEAN_NO_DEFECT conf=0.9711, verdict=ALLOW

## 6. Known Caveats & Operational Boundaries

- Non-TUI Python compiler & CLI (`target_class=cli_or_mcp_tool`); headed TUI PNG & hook SQLite checks are N/A by surface class.
- Optional `verify_compiler` cross-repo FAC verifier runs when `fac_core` is on PYTHONPATH; core compiler, validator, CLI, and A/B regression gate run 100% standalone inside isolated `bwrap`.

## 7. Deployment Notes & Rollback Runbook

1. Verify release gate non-destructively: `bash $FRACTAL_HOME/packages/afmc-v2/DEPLOY.sh --dry-run`
2. Apply atomically (with `cp -aL` symlink backup and `--ff-only` git advance): `bash $FRACTAL_HOME/packages/afmc-v2/DEPLOY.sh --apply`
3. Confirm post-deploy SHA-256 + live CLI/runtime health: `bash $FRACTAL_HOME/packages/afmc-v2/DEPLOY.sh --verify`

---

## GFY v4.4 Full Release Gate Unlock (`2026-12-29T16:48:54Z` · `55ecbe5` · `FractalStack-v2.3.0-GFY-FullReleaseUnlock`)
- **HEAD Commit:** `55ecbe5b61054cf778128f15eae4cc5ac69ddd40` (`dirty=0`)
- **Unlocked Tree SHA-256:** `fc13b1564929889d0f531899ae8083e49eac3112194b2cc3a9de5b6252eb5ba9`
- **FATE Phase B (`pb1:`):** `RUNTIME_PROVEN` (score=`0.9729423076923076`, `pb1=pb1:f5f97bc12cc52580ee572654e88eda193a604fb9a5d82f41ba63cea8d5d918b8`, `pbt1=pbt1:5b80ebc063ee9b06b21f5f1823f5d3c3aacc692628f44b10de12ad55d2d981b6`, `ast_missed=0`, `sql_rows=0`, `zombies=0`)
- **Two-Key Theatricality (`tg1:`):** `ZERO_REJECTIONS_DETECTED` (`rej=0`, `graphify_nodes=338`, `tg1:7adc7b20b762bd014c75a3ccc6972e1d7cab0a55e35ddd8cce82cb7c9b0bd03c`)
- **Two-Tier Anti-Regression (`ar1:`):** `ZERO_REGRESSIONS_DETECTED` (`rej=0`, `macro_findings=0`, `ar1:852b79fa8cf95638e16e337eb3fbabe2c04ca19a191d461ce481d54d088f4844`)
- **Disjoint OpenCode Thanatos Auditors:** `C1=PASS` (`reads=31`, `ses_d4580eb4fffeqGZ2qgsbYwQLFo`), `C2=PASS` (`reads=14`, `ses_d4580eafdffe0TFzxcyeq3AjFB`)
- **Per-Repo Mode-B Engineering Report:** `ENGINEERING_REPORT.md` (`show_me_completeness_audit.py --mode runtime-audit` = `PASS`)
- **Honest Residual:** No open HIGH/CRITICAL defects; net_unshared=true in bwrap Phase B.
