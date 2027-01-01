# FAS-SYS-10 · AFMC v2 — Weight Computer ISA & L1 Conduit Compiler (`W5` · Weight `99`)

- **ID:** `FAS-SYS-10`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `afmc-v2` (`HEAD: db99f6a`)
- **Status:** `verified_with_caveats`
- **TLDR:** `afmc-v2` is the production **Aether Fractal Machine Code** compiler and verification stack (`[TRAP]` BANNED hallucinated expansion: `Agent Firmware Compiler` — REJECTED; AFMC is strictly **Aether Fractal Machine Code**) built on the empirical discovery of the **Hydrogen Cliff** across 99 isolated ACP trials (`38/38` ExecISA vs `0/24` prose/XML/fenced-prose, `ArmE` `-73%` trap calls, `-43%` Hydrogen tokens). It lexes, parses, link-checks, and deterministically compiles 14 directives down to `<=1,024 B` L1 conduits (`L1_HARD_BUDGET_BYTES = 1024`), lowers `afmc-test` contracts onto `FAC`/`JESL v3`/Psychoscript, and grades live ACP sessions with a 3-clause anti-vocab-bias `:8090` judge. FATE scored `0.8809` (`PBT 3/3`, `TG 0r`), while Phase 5 flagged `AR05`+`KEY2` and Phase 6A returned C1 `NEEDS_FIX` / C2 `REFUTED`.
anchor: $FRACTAL_HOME/packages/afmc-v2/src/afmc_v2/compiler.py

## 1. Architectural Purpose & Mental Model

Most prompt-engineering frameworks treat an LLM like a human reader who prefers polite prose paragraphs, XML tags, or Markdown code fences. Empirical controlled testing across **99 isolated live ACP trials** proved the exact opposite — the **Weight Computer hypothesis**: compact, unfenced executable ISA instructions activate sharply different circuit paths inside Gemini-4 Hydrogen and Neon models. On identical tasks:
- **ExecISA (`ArmG`, no-fence):** `38/38` aggregate compliance (`6/6` unfenced `ArmG`).
- **Prose / XML / fenced-prose controls:** **`0/24`** compliance (the **Hydrogen Cliff**).
- **`ArmE` efficiency lift:** cut Neon timeouts from `3/7 -> 0/9`, reduced trap tool calls by **`-73%`**, and lowered Hydrogen token burn by **`-43%`**.

`afmc-v2` turns that empirical physics into a real deterministic compiler (`lexer -> parser -> link_verifier -> compiler -> verify_compiler`) plus a live anti-theatrical ACP benchmark and `:8090` semantic judge.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ afmc-v2 — EMPIRICAL WEIGHT-COMPUTER COMPILER & VERIFY PIPELINE         │
├────────────────────────────────────────────────────────────────────────┤
│  module.afmc (14 directives: @MODULE .. @DEEP_REF)                     │
│         │                                                              │
│         ▼                                                              │
│  [1] lexer.py + parser.py (recursive descent, expr_to_mpse_ast)        │
│         │                                                              │
│         ▼                                                              │
│  [2] link_verifier.py (351L)                                           │
│      CANON_DISK (KG root) + exact-stem APPROVED_MAILBOX                │
│      Missing card/file ──► AFMC_BROKEN_REF (hard fail)                 │
│         │                                                              │
│         ├──► [3a] compiler.py (328L) ──► L1 conduit <= 1,024 B         │
│         │         (sha256, target cap, CompiledBundle)                 │
│         │                                                              │
│         └──► [3b] verify_compiler.py (973L, afmc-test)                 │
│                   ├─► FAC StratifiedTensor + DecisionMatrix            │
│                   ├─► JESL v3 GatewayAnchorSpec & trident-workflow-v1  │
│                   └─► Psychoscript suspend/resume (PyStreamWatchdog)   │
│                                                                        │
│  Live Bench: semantic_judge.py (467L, :8090 3-clause noul + fasb)      │
│              + afmc_live_acp_bench.py (isolated ACP execution)         │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Module Map, 14 Directives, Compiler & Judge Contracts

Live source under `$FRACTAL_HOME/packages/afmc-v2/src/afmc_v2/` (`git HEAD: db99f6a`, commit `fix(gfy-r2b): replace subprocess.run timeout in semantic_judge.py:428 with PyStreamWatchdog (TR-19)`):

| Module Path | Lines | Exact Responsibility & Key Verified Symbols |
| :--- | :--- | :--- |
| `lexer.py` / `parser.py` | — | Tokenizer + recursive-descent parser lowering expressions via `expr_to_mpse_ast`. |
| `grammar.py` | — | AST dataclasses, `AfmcL1BudgetExceededError`, `ModuleNode`, `expr_to_compact_str`. |
| `link_verifier.py` | 351 | `resolve_ref_path` (`:70`), `_verify_deep_ref_card` (`:101`, `CANON_DISK`), `_verify_approved_mailbox_card` (`:142`, exact-stem `APPROVED_MAILBOX`), `verify_deep_refs` (`:188`), `verify_refs` (`:281`). |
| `compiler.py` | 328 | `L1_HARD_BUDGET_BYTES = 1024` (`:22`), `CompiledBundle` (`:29-36`), `_pick_target` (`:39`), `compile_file()` packing target-bounded L1 conduits with SHA-256. |
| `verify_compiler.py` | 973 | `afmc-test` lowering to `FAC` `StratifiedTensor` + `DecisionMatrix`, `JESL v3` `GatewayAnchorSpec` & `trident-workflow-v1`, durable Psychoscript suspend/resume via `PyStreamWatchdog`. |
| `semantic_judge.py` | 467 | `BANNED_MODEL_RE`, dynamic `agy-resolve-model` lookup, 3-clause anti-vocab-bias `:8090` `noul` evaluation, `fasb` grading via `PyStreamWatchdog` (`:371-378`). |
| `cli.py` | — | Unified CLI entrypoint for compile, link-verify, test-lower, and benchmark dispatch. |

**The 14 Exact AFMC v2 Directives:**
`@MODULE`, `@ISA`, `@AXIOM`, `@EXEC`, `@GATE`, `@MPSE`, `@JESL_CARD`, `@VERIFY`, `@ORACLE`, `@PROOF_GATE`, `@REF`, `@TARGET`, `@CONDUIT`, `@DEEP_REF`.

**Strict Two-Source Link Verification (`link_verifier.py:42, 101-185`):** Every `@REF` and `@DEEP_REF` must resolve cleanly to either:
1. **`CANON_DISK`** — a verified live card under `DEFAULT_KNOWLEDGE_GRAPHS_DIR` (`_verify_deep_ref_card`), hashed with SHA-256 (`_sha256_file` at `:82`).
2. **`APPROVED_MAILBOX`** — an exact-stem approved proposal inside `DEFAULT_AU_MAILBOX_APPROVED_DIR` (`_verify_approved_mailbox_card`).

Fuzzy substring guesses are forbidden; any dangling anchor throws `AFMC_BROKEN_REF`.

**Budget Enforcement (`compiler.py:22, 29-36`):** Compiled UTF-8 byte length must satisfy `len(l1_conduit.encode("utf-8")) <= min(target_cap, 1024)`; exceeding it raises `AfmcL1BudgetExceededError`. Compact card tags normalize via `_COMPACT_CARD_RE` / `_APPROVED_TAG_RE` (`:24-25`).

**Empirical Weight Computer Results (99 Isolated ACP Trials):**

| Condition | Result | Notes |
| :--- | :--- | :--- |
| ExecISA (all arms) | `38 / 38` | Deterministic adherence across isolated ACP trials. |
| `ArmG` (unfenced ExecISA) | `6 / 6` | Proves fenced code blocks hurt rather than help adherence. |
| Prose / XML / fenced-prose | `0 / 24` | The **Hydrogen Cliff** — silent total failure on verbose prose. |
| `ArmE` vs baseline Neon | `3/7 -> 0/9` timeouts | Eliminated hangs; trap tools **`-73%`**, Hydrogen tokens **`-43%`**. |

## 3. Why Base Weights / Naive Designs Fail Here (`impulse_root`)

1. **Treating Prompts Like Documentation:** Base weights happily emit 2 KB XML/prose rubrics that score well with human readers and collapse (`0/24`) on Hydrogen execution. `afmc-v2` replaces prose with compiled `<=1,024 B` ExecISA syntax verified against disk anchors.
2. **Hardcoding Model Strings & Subprocess Timeouts:** Early versions pinned model names statically and used bare `subprocess.run(..., timeout=...)` (violating `TR-19`). Commit `db99f6a` moved `semantic_judge.py` onto `PyStreamWatchdog` (`:372-378`) and dynamic `agy-resolve-model`.
3. **Vocabulary-Bias Judging:** Naive single-clause judge prompts reward keyword stuffing. `semantic_judge.py` issues a 3-clause anti-vocab-bias `noul` batch to `:8090` paired with real `fasb` static/semantic output.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Open Defects

**Verified Round-2 Evidence (`db99f6a`):** FATE `0.8809`, PBT `3/3`, Lock 20 `TG 0r`. However, **Phase 5 flagged `AR05` + `KEY2`**, and **Phase 6A returned C1 `NEEDS_FIX` / C2 `REFUTED`**. Status is strictly **`verified_with_caveats`**.

| Honest Seam / Defect | Exact Location | Mechanism & Real Impact |
| :--- | :--- | :--- |
| **`LiveAcpSession` lacks PGID isolation** | `afmc_live_acp_bench.py` | Unlike `fic-runtime-v2`'s `ColdLightAcpSession` (which sets `start_new_session=True` and kills the process group), `LiveAcpSession` omits `start_new_session=True` and PGID cleanup — risking orphaned `agy acp` subprocesses on abort or crash. |
| **`semantic_judge.py:371` clamps `idle_sec` to `60s`** | `semantic_judge.py:371` | `idle_sec = max(5.0, min(float(timeout_sec), 60.0))` silently caps caller-supplied timeouts above `60s` down to `60.0s`! Slow multi-file `fasb` scans get aborted prematurely even when the caller explicitly requested a larger watchdog budget. |
| **`compiler.py` bypass switches** | `compiler.py` | `verify_links=False` and `target_override` permit compiling unverified or alternate-budget bundles if callers pass them unintentionally outside tests. Production callers (`fic-runtime-v2`) must keep `verify_links=True`. |
| **`AR05` fixture collection & Phase 6A C1/C2** | `tests/fixtures/coding_ab/` | Phase 5 `AR05` flagged pytest collection interacting with fixture files under `tests/fixtures/coding_ab/`; Phase 6A returned C1 `NEEDS_FIX` and C2 `REFUTED`, keeping full GFY certification blocked until resolved. |

## 5. Cross-System Coupling & Integration Table

| Coupled System | Direction | Contract / Seam |
| :--- | :--- | :--- |
| `fic-runtime-v2` (`FAS-SYS-09`) | `fic-v2 -> compile_file()` | Consumes `afmc_v2.compiler.compile_file()` directly for the `553 B` L1 boot conduit. |
| `AFMC v3` (`FAS-SYS-11`) | Design successor | Extends `afmc-v2`'s 14 directives with `@STAGE @TENSOR @CAUCHY @VITERBI @LABEL` and a bytecode VM. |
| `jesl-v3-kernel` (`FAS-SYS-12`) | `verify_compiler -> JESL` | Emits `GatewayAnchorSpec` & `trident-workflow-v1` graphs. |
| `FAC` (`FAS-SYS-01`) | `verify_compiler -> FAC` | Lowers `afmc-test` contracts onto `StratifiedTensor` & `DecisionMatrix`. |
| `Ars Umbris` (`Brain 2`) | `link_verifier -> KG` | Reads live `CANON_DISK` cards & exact-stem `APPROVED_MAILBOX` proposals. |
| `fasb-cli` (`FAS-SYS-04`) + `:8090` | `semantic_judge` | Runs watched `fasb --ndjson` + 3-clause anti-vocab-bias `:8090` `noul` checks. |

## 6. Operational Commands & Mechanical Verification Gates

```bash
cd $FRACTAL_HOME/packages/afmc-v2

# Compile and link-verify the live FIC L1 conduit
PYTHONPATH=src python3 -c '
from pathlib import Path
from afmc_v2.compiler import compile_file
b = compile_file(Path("$FRACTAL_HOME/packages/fic-runtime-v2/conduits/fic_l1_boot_conduit.afmc"))
print(f"bytes={b.l1_bytes}/{b.budget_cap_bytes} sha256={b.sha256[:16]}")
'

# Check semantic_judge idle_sec clamp (honest seam) & HEAD
git log -1 --oneline && sed -n '366,379p' src/afmc_v2/semantic_judge.py
```

**Closure Path:** (1) Port `start_new_session=True` + PGID teardown into `LiveAcpSession`; (2) lift the silent `min(..., 60.0)` clamp at `semantic_judge.py:371`; (3) isolate `tests/fixtures/coding_ab/` from default pytest discovery (`AR05`); (4) clear Phase 6A C1/C2 findings and ARG `KEY2`.

## 7. Failure Counterexamples, Provenance & Related Cards

- **Counterexample A (`afmc_bench_v3` Quarantine, Dec 17):** Earlier naive benchmarks self-mirrored expected answers and masked failures. `afmc-v2` replaced that with isolated live ACP repos graded by external `fasb` + `:8090`.
- **Counterexample B (Silent `60s` Clamp):** Passing `timeout_sec=180` to `semantic_judge` silently clamps `idle_sec` to `60.0` at `:371`, risking false `PyStreamWatchdogError` timeouts on operator-scale repos.
- **Counterexample C (Bare `subprocess.run` Violation, `TR-19`):** Pre-`db99f6a` code used a raw timeout on `fasb` execution; `db99f6a` replaced it with `run_watched_ndjson_subprocess`.
- **Provenance:** `afmc-v2@db99f6a`, 99-trial Hydrogen Cliff empirical dataset, Dec 27 Round-2 GFY ledger (`FATE 0.8809`, `PBT 3/3`, `TG 0r`, Phase 5 `AR05`+`KEY2`, Phase 6A C1 `NEEDS_FIX` / C2 `REFUTED`).
- **Related Cards:** [[fas-sys-09-fic-runtime-v2-boot-conduit-and-ab]], [[fas-sys-11-afmc-v3-dual-plane-bytecode-vm-blueprint]], [[fas-sys-12-jesl-v3-kernel-effect-runtime]], [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-sys-16-paragon-truth-gate-v11-and-systemone-sopk-v3]], [[fas-ax-10-real-harnessed-agent-execution-law]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]], [[fas-ax-16-zero-regex-intelligence-and-dynamic-model-discovery-law]], [[fas-ep-10-hydrogen-cliff-and-weight-computer-empirical-discovery]], [[src-fas-07-fic-runtime-v2-and-afmc-v2]].
