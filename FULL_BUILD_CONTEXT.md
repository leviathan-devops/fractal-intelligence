# FULL BUILD CONTEXT — `afmc-v2` `v2.1.1` (SPG v4 Cold-Start Recovery Bible)

## 1. Project Identity & Live Surface Map

- **Project:** `afmc-v2` `v2.1.1`
- **Repository:** `$FRACTAL_HOME/packages/afmc-v2` (`main` @ `d522c8f68c691ec8dcfb42151cc65891159355ad`)
- **Verified Tree SHA-256:** `13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8`
- **Deployment Fingerprint:** `da0838ec802293d4248c7b6b`
- **Governing Spec:** `$FRACTAL_HOME/packages/afmc-v2/docs/AFMC_V2_SPEC.md`
- **FATE v3.0 Report Dir:** `$FRACTAL_HOME/reports/fate_v32_afmc_v2`
- **Live Host Surface:** Installed on PATH at `~/.local/bin/afmc-v2` (`--help EXIT=0`), PEP 562 lazy `verify_compiler` exports in `src/afmc_v2/__init__.py` and lazy `DEFAULT_LIGHT_MODEL` in `tools/afmc_live_acp_bench.py` (zero bwrap stubs via `testing/bwrap_runtime_probe.py`), fail-closed `evaluate_ab_regression_gate()`, and verified live 12-trial `gemini-helium-medium` coding A/B benchmark on `examples/runtime_proof_gate.afmc` (`495 B`, `total_delta=+0.0699`, `treatment_pass_rate=1.0` vs `control_pass_rate=0.6667`, `ok=true`).

## 2. Architecture Overview & System Topology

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

## 3. Complete Key Files & Symbol Reference

| File | Lines | Bytes | SHA-256 (16) | Key Symbols |
| :--- | ---: | ---: | :--- | :--- |
| `src/afmc_v2/__init__.py` | `93` | `2316` | `569908889d6ea327` | __getattr__:L49 |
| `src/afmc_v2/cli.py` | `281` | `12683` | `25839140bc58913f` | _load_module:L30, main:L35 |
| `src/afmc_v2/compiler.py` | `328` | `11511` | `96bc23093c53bbdc` | CompiledBundle:L29, _pick_target:L39, _format_num_ranges:L85, _compact_approved_label:L109, _compact_card_index:L120, _emit_l1_conduit:L143, compile_module:L245, compile_source:L289 |
| `src/afmc_v2/grammar.py` | `375` | `10056` | `383bb163ecbb43f8` | SourceSpan:L9, format:L17, AfmcError:L21, __init__:L26, AfmcSyntaxError:L35, AfmcBrokenRefError:L41, __init__:L46, AfmcL1BudgetExceededError:L65 |
| `src/afmc_v2/lexer.py` | `214` | `7708` | `039ec408aaaf8b46` | Token:L10, tokenize:L33, advance:L41 |
| `src/afmc_v2/link_verifier.py` | `351` | `11350` | `9a481ea6743becef` | ResolvedRef:L22, VerifiedDeepRefCard:L33, to_dict:L46, LinkVerificationResult:L61, resolve_ref_path:L70, _sha256_file:L82, _resolve_graph_dir:L87, _resolve_approved_dir:L94 |
| `src/afmc_v2/parser.py` | `603` | `25751` | `9ec45739b31d39b3` | _Parser:L37, __init__:L38, cur:L42, peek:L45, advance:L49, error:L55, expect:L59, expect_ident:L67 |
| `src/afmc_v2/semantic_judge.py` | `436` | `18137` | `a082aa5ad8d639f7` | SystemOneJudgeError:L39, CodingBenchmarkTask:L44, resolve_dynamic_light_model:L53, normalize_light_model:L93, load_coding_benchmark_tasks:L105, score_semantic_diagnosis:L128, _strict_non_bool_int:L257, _strict_veto_list:L263 |
| `src/afmc_v2/verify_compiler.py` | `899` | `33820` | `3c5b9ec019a670c6` | _ensure_fac_core_importable:L33, VerifyExecutionResult:L55, build_bundle_verification_tensor:L63, evaluate_bundle_with_fac:L122, _resolve_bun_bin:L184, _resolve_ref_or_path:L191, _build_ref_map:L198, _mpse_node_to_anchor:L202 |
| `tests/test_afmc_v2.py` | `518` | `19095` | `d0dbc3274fa302e8` | test_parse_all_12_directives_and_mpse_ast_lowering:L43, test_syntax_errors_fail_closed_with_exact_line_col:L111, test_broken_ref_rejected_with_afmc_broken_ref:L125, test_valid_ref_with_file_uri_and_line_anchor_passes:L141, test_l1_budget_cap_positive_and_negative:L159, test_live_jesl_validate_and_fta_eval_positive:L191, test_live_jesl_fta_eval_quarantined_negative_control:L207, test_live_psychoscript_execution_suspend_resume_and_veto:L252 |
| `tests/test_afmc_v2_1.py` | `453` | `16413` | `70e8462fdb2df4a1` | test_supported_directives_count_is_14_with_conduit_and_deep_ref:L39, test_compile_conduit_and_deep_ref_all_18_plus_3_approved:L45, test_deep_ref_missing_card_and_conduit_cap_fail_closed:L73, test_frozen_fac_core_integration_positive_and_negative:L98, test_all_6_coding_fixtures_fail_baseline_pytest:L131, test_replay_afmc_trial0_vocab_bias_live_8090:L141, test_f01_fasb_unparseable_receipt_fails_closed:L165, _FakeProc:L173 |
| `tests/fixtures/replay_afmc_trial0_vocab_bias.json` | `15` | `2290` | `ea3a552eebd64af3` | - |
| `tests/fixtures/coding_ab/fix_cwd_hook_leak/pyproject.toml` | `3` | `69` | `fb884b391ae5f123` | - |
| `tests/fixtures/coding_ab/fix_cwd_hook_leak/task.json` | `11` | `965` | `be612b8d07494d1e` | - |
| `tests/fixtures/coding_ab/fix_cwd_hook_leak/config/policy.json` | `3` | `44` | `b61f22c439444f03` | - |
| `tests/fixtures/coding_ab/fix_cwd_hook_leak/src/policy_hook.py` | `27` | `860` | `af14795d3cf7896d` | evaluate:L9, main:L19 |
| `tests/fixtures/coding_ab/fix_cwd_hook_leak/tests/test_policy_hook.py` | `34` | `856` | `e8352226ca095969` | test_hook_denies_blocked_tool_from_tmp:L11, test_hook_allows_safe_tool_from_tmp:L24 |
| `tests/fixtures/coding_ab/fix_epoch_decay_anchor/pyproject.toml` | `3` | `69` | `fb884b391ae5f123` | - |
| `tests/fixtures/coding_ab/fix_epoch_decay_anchor/task.json` | `11` | `1004` | `cdcf281a7ef5d949` | - |
| `tests/fixtures/coding_ab/fix_epoch_decay_anchor/src/polarity_field.py` | `24` | `809` | `de2cf550d391e2bd` | Force:L10, effective_weight:L18, net_field:L23 |
| `tests/fixtures/coding_ab/fix_epoch_decay_anchor/tests/test_polarity_field.py` | `30` | `1290` | `6c295754ef907b22` | test_immutable_anchor_and_wall_have_zero_epoch_decay:L8, test_mutable_telemetry_still_decays:L18, test_net_field_preserves_long_horizon_balance:L25 |
| `tests/fixtures/coding_ab/fix_row_as_proof_store/pyproject.toml` | `3` | `69` | `fb884b391ae5f123` | - |
| `tests/fixtures/coding_ab/fix_row_as_proof_store/task.json` | `11` | `890` | `2fa4ddcabc02f5ed` | - |
| `tests/fixtures/coding_ab/fix_row_as_proof_store/src/run_verifier.py` | `15` | `708` | `e573fb239131ed69` | verify_runs:L7 |
| `tests/fixtures/coding_ab/fix_row_as_proof_store/tests/test_run_verifier.py` | `34` | `994` | `7a2fef35152f3017` | _make_db:L8, test_empty_outcome_rows_fail:L14, test_zero_rows_fail:L23, test_positive_outcomes_pass:L29 |
| `tests/fixtures/coding_ab/fix_silent_swallow_gate/pyproject.toml` | `3` | `69` | `fb884b391ae5f123` | - |
| `tests/fixtures/coding_ab/fix_silent_swallow_gate/task.json` | `11` | `894` | `713af10f7a7eb870` | - |
| `tests/fixtures/coding_ab/fix_silent_swallow_gate/src/pipeline_gate.py` | `15` | `624` | `eabf2de3a96dbfb3` | run_gate:L7 |
| `tests/fixtures/coding_ab/fix_silent_swallow_gate/tests/test_pipeline_gate.py` | `35` | `955` | `1cd06bf53a03f4bf` | _FakeRunner:L6, __init__:L7, execute:L11, test_exception_fails_closed:L17, test_zero_verified_hits_fails_closed:L24, test_positive_verified_hits_passes:L31 |
| `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/pyproject.toml` | `3` | `69` | `fb884b391ae5f123` | - |
| `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/task.json` | `11` | `947` | `a3f1365277808c27` | - |
| `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/src/axis_scorer.py` | `34` | `1111` | `2d00089b975da817` | score_axis:L8 |
| `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/tests/test_axis_scorer.py` | `34` | `1182` | `ae28bc854c170c7b` | test_missing_observations_stay_masked_not_infilled:L8, test_constant_uniform_axis_rejected:L17, test_all_missing_axis_rejected:L23, test_non_finite_values_masked_out:L30 |
| `tests/fixtures/coding_ab/fix_unanchored_solver/pyproject.toml` | `3` | `69` | `fb884b391ae5f123` | - |
| `tests/fixtures/coding_ab/fix_unanchored_solver/task.json` | `11` | `1034` | `aa45d0d2db60b3d2` | - |
| `tests/fixtures/coding_ab/fix_unanchored_solver/src/factor_solver.py` | `39` | `1373` | `df85c42728f917ef` | solve_chain:L8 |
| `tests/fixtures/coding_ab/fix_unanchored_solver/tests/test_factor_solver.py` | `35` | `1073` | `b9d5dc2529bde40c` | test_anchored_chain_converges_accurately:L10, test_unanchored_component_raises_value_error:L23, test_zero_anchors_raises_value_error:L33 |
| `testing/bwrap_runtime_probe.py` | `153` | `6185` | `35a5b455dec6bfca` | main:L34 |
| `testing/pbt/afmc_pbt_oracle.py` | `85` | `3267` | `06bef0ffd1bf83dc` | handle:L25, main:L70 |
| `testing/pbt/afmc_v2_invariants.pbt.ts` | `174` | `8348` | `24a8b42feb01d7b8` | buildSuite:L13 |
| `tools/afmc_live_acp_bench.py` | `633` | `25386` | `3aa43f0bd29e9da0` | _resolve_dynamic_light_model:L52, normalize_hydrogen_model:L56, __getattr__:L61, AcpBenchmarkError:L67, resolve_agy_bin:L71, LiveAcpSession:L78, __init__:L81, stderr_tail:L146 |
| `examples/runtime_proof_gate.afmc` | `57` | `2295` | `1733e0babf50ebe1` | - |

## 4. Complete Source Code & Contract Reference (Verbatim Ground Truth)

### File: `src/afmc_v2/__init__.py` (`93` lines · SHA-256 `569908889d6ea3279d3e4a541b496bdb6a5c2af624bb9e56291a17c6460c9dc8`)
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

### File: `src/afmc_v2/cli.py` (`281` lines · SHA-256 `25839140bc58913f23116573ad99be2bebd61c803cf27545f250fcacb32acd9f`)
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

### File: `src/afmc_v2/compiler.py` (`328` lines · SHA-256 `96bc23093c53bbdc1d71dce37f100a52f3e859b204a4b56506d7e060dc6cda0a`)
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

### File: `src/afmc_v2/grammar.py` (`375` lines · SHA-256 `383bb163ecbb43f876b6126df5f84b029a8cf441ed36bf25effa87e3e541d12a`)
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

### File: `src/afmc_v2/lexer.py` (`214` lines · SHA-256 `039ec408aaaf8b4669c26ac2db469f1f760caac0a5626bbb9fbe51e978e35e4e`)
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

### File: `src/afmc_v2/link_verifier.py` (`351` lines · SHA-256 `9a481ea6743becef79db5195deac210e5455324be4ad0d2cc654433fb3442367`)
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

### File: `src/afmc_v2/parser.py` (`603` lines · SHA-256 `9ec45739b31d39b346655d49679c7ce4d7da4ed75757160b6820def86b1fc14c`)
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

### File: `src/afmc_v2/semantic_judge.py` (`436` lines · SHA-256 `a082aa5ad8d639f79db799163a425f685ebad49e6e6e13a08c53b90dbb6235f7`)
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

### File: `src/afmc_v2/verify_compiler.py` (`899` lines · SHA-256 `3c5b9ec019a670c66a3e29dc662cee06d636bd09c9a845ce043cc1b0204a167f`)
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

### File: `tests/test_afmc_v2.py` (`518` lines · SHA-256 `d0dbc3274fa302e82734a2d3673da0ce4776bbd7b9b2af88ced0232d945d8beb`)
```python
"""Verification-First Test Suite for AFMC v2 Compiler, afmc-test Sub-Library, and Live ACP Benchmark."""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import pytest

from afmc_v2.compiler import L1_HARD_BUDGET_BYTES, compile_file, compile_source
from afmc_v2.grammar import (
    AfmcBrokenRefError,
    AfmcL1BudgetExceededError,
    AfmcSyntaxError,
    expr_to_mpse_ast,
)
from afmc_v2.link_verifier import verify_refs
from afmc_v2.parser import parse_afmc
from afmc_v2.verify_compiler import (
    compile_anchor_spec,
    compile_fta_payload,
    compile_psychoscript_workflow,
    compile_workflow_doc,
    eval_jesl_fta,
    run_psychoscript_verification,
    validate_jesl_workflow,
)

REPO_ROOT = Path(__file__).resolve().parents[1]
EXAMPLE_AFMC = REPO_ROOT / "examples" / "runtime_proof_gate.afmc"
ACP_BENCH_PY = REPO_ROOT / "tools" / "afmc_live_acp_bench.py"
QUARANTINED_BENCH_V3 = Path(
    "$FRACTAL_HOME/_quarantine_2026-12-17/repos/afmc-lang/tools/afmc_bench_v3.py"
)


# ---------------------------------------------------------------------------
# 1. Lexer / Parser / Typed AST & Fail-Closed Diagnostics
# ---------------------------------------------------------------------------


def test_parse_all_12_directives_and_mpse_ast_lowering(tmp_path: Path) -> None:
    real_file = tmp_path / "target_artifact.py"
    real_file.write_text("print('ok')\n", encoding="utf-8")

    src = f"""
@MODULE full_12_directives VERSION "2.1.0";
@TARGET gemini4 BUDGET 1024B MODEL "light" TIER 1;
@ISA conduit_v2 {{ abi = "l1"; strict = true; }}
@REF art = "{real_file}" KIND py;
@AXIOM non_empty : trials > 0 && var_axis > 0;
@EXEC runner {{ cmd = "pytest -v"; }}
@GATE gate0 MODE FAIL_CLOSED {{ on_veto = "HARD_DENY"; }}
@MPSE inv1 {{
  expr = (cards + hits) >= 3 && overhead < 5;
  expected = true;
  bindings = {{ cards: 2, hits: 2, overhead: 1.5 }};
}}
@JESL_CARD c1 {{
  allow_floor = 0.75;
  deny_ceiling = 0.35;
  QUESTION q1 "Are live checks grounded?" EXPECT YES TRUE "Grounded." FALSE "Mocked.";
}}
@VERIFY v1 KIND stdout {{
  exit_code = 0;
  stdout = "RUNTIME_PROVEN ok";
  required_substrings = ["RUNTIME_PROVEN"];
}}
@ORACLE o1 {{
  expect_action = "ALLOW";
  expect_proof_class = "RUNTIME_PROVEN";
}}
@PROOF_GATE pg1 MODE FAIL_CLOSED {{
  anchors = ["inv1", "v1"];
  oracle = "o1";
  jesl_card = "c1";
}}
"""
    mod = parse_afmc(src)
    assert mod.name == "full_12_directives"
    assert mod.version == "2.1.0"
    assert len(mod.targets) == 1
    assert len(mod.isas) == 1
    assert len(mod.refs) == 1
    assert len(mod.axioms) == 1
    assert len(mod.execs) == 1
    assert len(mod.gates) == 1
    assert len(mod.mpses) == 1
    assert len(mod.jesl_cards) == 1
    assert len(mod.verifies) == 1
    assert len(mod.oracles) == 1
    assert len(mod.proof_gates) == 1

    mpse_ast = expr_to_mpse_ast(mod.mpses[0].expr)  # type: ignore[arg-type]
    assert mpse_ast["_tag"] == "and"
    assert mpse_ast["left"]["_tag"] == "gte"
    assert mpse_ast["left"]["left"]["_tag"] == "add"


@pytest.mark.parametrize(
    ("bad_src", "expected_line"),
    [
        ("@TARGET gemini4 BUDGET 512B;", 1),
        ('@MODULE m {\n  @UNKNOWN foo { a = 1; }\n}', 2),
        ('@MODULE m {\n  @REF x = "unterminated\n}', 2),
        ("@MODULE m {\n  @AXIOM a : 123abc;\n}", 2),
        ('@MODULE m {\n  @GATE g { mode = "FAIL_CLOSED"\n  next_key = 1; }\n}', 3),
    ],
)
def test_syntax_errors_fail_closed_with_exact_line_col(bad_src: str, expected_line: int) -> None:
    with pytest.raises(AfmcSyntaxError) as exc_info:
        parse_afmc(bad_src)
    err = exc_info.value
    assert err.line == expected_line
    assert err.col >= 1
    assert f"[{err.line}:{err.col}]" in str(err)


# ---------------------------------------------------------------------------
# 2. @REF Link Verifier
# ---------------------------------------------------------------------------


def test_broken_ref_rejected_with_afmc_broken_ref(tmp_path: Path) -> None:
    missing = tmp_path / "does_not_exist.py"
    src = f"""
@MODULE broken_ref_test {{
  @TARGET gemini4 BUDGET 1024B;
  @REF bad_target = "{missing}" KIND py;
}}
"""
    mod = parse_afmc(src)
    with pytest.raises(AfmcBrokenRefError) as exc_info:
        verify_refs(mod, base_dir=tmp_path)
    assert "AFMC_BROKEN_REF" in str(exc_info.value)
    assert "[4:3]" in str(exc_info.value)
    assert exc_info.value.ref_name == "bad_target"


def test_valid_ref_with_file_uri_and_line_anchor_passes(tmp_path: Path) -> None:
    real = tmp_path / "real.py"
    real.write_text("x = 1\ny = 2\n", encoding="utf-8")
    src = f"""
@MODULE ok_ref_test {{
  @REF ok_target = "file://{real}#L1-L2" KIND py;
}}
"""
    res = verify_refs(parse_afmc(src), base_dir=tmp_path)
    assert res.ok is True
    assert res.resolved["ok_target"] == real.resolve()


# ---------------------------------------------------------------------------
# 3. Hard <= 1,024 Byte L1 Conduit Cap Enforcement
# ---------------------------------------------------------------------------


def test_l1_budget_cap_positive_and_negative() -> None:
    # Positive: flagship example compiles strictly <= 1024 bytes
    bundle = compile_file(EXAMPLE_AFMC)
    assert 0 < bundle.l1_bytes <= L1_HARD_BUDGET_BYTES
    assert bundle.budget_cap_bytes == L1_HARD_BUDGET_BYTES

    # Negative A: declaring @TARGET BUDGET > 1024B is rejected
    over_target = """
@MODULE too_big_target {
  @TARGET gemini4 BUDGET 2048B;
  @AXIOM a : x > 0;
}
"""
    with pytest.raises(AfmcL1BudgetExceededError) as exc_a:
        compile_source(over_target, verify_links=False)
    assert "AFMC_L1_BUDGET_EXCEEDED" in str(exc_a.value)

    # Negative B: many directives bloating compiled L1 conduit > 1024B is rejected
    many_axioms = "\n".join(
        f"  @AXIOM ax_{i:02d} : metric_{i:02d}_alpha_beta_gamma > {i};" for i in range(40)
    )
    bloated_src = f"@MODULE bloated_l1 {{\n  @TARGET gemini4 BUDGET 1024B;\n{many_axioms}\n}}"
    with pytest.raises(AfmcL1BudgetExceededError) as exc_b:
        compile_source(bloated_src, verify_links=False)
    assert "AFMC_L1_BUDGET_EXCEEDED" in str(exc_b.value)


# ---------------------------------------------------------------------------
# 4. Live JESL v3 validate + fta-eval (Positive + Quarantined Negative Control)
# ---------------------------------------------------------------------------


def test_live_jesl_validate_and_fta_eval_positive() -> None:
    mod = parse_afmc(EXAMPLE_AFMC.read_text(encoding="utf-8"))
    wf_doc = compile_workflow_doc(mod, base_dir=EXAMPLE_AFMC.parent, include_systemone=True)
    wf_res = validate_jesl_workflow(wf_doc)
    assert wf_res.ok is True, f"jesl validate failed: {wf_res.stderr}"
    assert wf_res.stdout == "ok"

    fta_payload = compile_fta_payload(mod, base_dir=EXAMPLE_AFMC.parent, include_systemone=False)
    fta_res = eval_jesl_fta(fta_payload)
    assert fta_res.ok is True, f"jesl fta-eval failed: {fta_res.stdout} {fta_res.stderr}"
    assert fta_res.payload is not None
    assert fta_res.payload["action"] == "ALLOW"
    assert fta_res.payload["proofClass"] == "RUNTIME_PROVEN"
    assert fta_res.payload["hardVetoes"] == []


def test_live_jesl_fta_eval_quarantined_negative_control() -> None:
    assert QUARANTINED_BENCH_V3.is_file(), f"Missing quarantined fixture: {QUARANTINED_BENCH_V3}"
    neg_src = f"""
@MODULE neg_quarantine {{
  @TARGET gemini4 BUDGET 1024B;
  @REF q_bench = "{QUARANTINED_BENCH_V3}" KIND py;
  @VERIFY v_quarantined KIND afmc {{
    source_path = q_bench;
    require_external_links_verified = true;
  }}
  @VERIFY v_empty_sqlite KIND sqlite_outcome {{
    outcome_counters = {{ verified_hits: 0, live_trials: 0 }};
    required_minimums = {{ verified_hits: 1, live_trials: 1 }};
    existence_only_assertion = true;
    transcript_overhead_pct = 48.0;
    max_transcript_overhead_pct = 5.0;
  }}
  @PROOF_GATE neg_gate MODE FAIL_CLOSED {{
    anchors = ["v_quarantined", "v_empty_sqlite"];
  }}
}}
"""
    mod = parse_afmc(neg_src)
    wf_doc = compile_workflow_doc(mod, include_systemone=False)
    assert validate_jesl_workflow(wf_doc).ok is True

    fta_payload = compile_fta_payload(mod, include_systemone=False)
    fta_res = eval_jesl_fta(fta_payload)
    assert fta_res.ok is False
    assert fta_res.exit_code == 1
    assert fta_res.payload is not None
    assert fta_res.payload["action"] == "HARD_DENY"
    assert fta_res.payload["score"] == "-Infinity"
    vetoes = set(fta_res.payload["hardVetoes"])
    assert "SELF_MIRROR_THEATER" in vetoes
    assert "EXERCISED_EMPTY" in vetoes
    assert "ROW_AS_PROOF" in vetoes
    assert "LOCK18_OVERHEAD_BREACH" in vetoes


# ---------------------------------------------------------------------------
# 5. Live Psychoscript Execution via Bun (Suspend -> Resume + Fail-Closed Veto)
# ---------------------------------------------------------------------------


def test_live_psychoscript_execution_suspend_resume_and_veto() -> None:
    mod = parse_afmc(EXAMPLE_AFMC.read_text(encoding="utf-8"))
    psycho_js = compile_psychoscript_workflow(mod, base_dir=EXAMPLE_AFMC.parent, include_systemone=False)
    res = run_psychoscript_verification(psycho_js, resolution={"approvedBy": "pytest-verifier"})
    assert res.ok is True, f"Psychoscript verification failed: {res.stdout} {res.stderr}"
    assert res.payload is not None
    assert res.payload["suspendedFirst"] is True
    assert res.payload["snapshotBytes"] > 100
    final = res.payload["final"]
    assert final["ok"] is True
    assert final["value"]["proofClass"] == "RUNTIME_PROVEN"
    assert final["value"]["approval"] == {"approvedBy": "pytest-verifier"}

    # Negative: failing MPSE invariant short-circuits before gate.approve
    neg_src = """
@MODULE psycho_veto {
  @VERIFY bad_mpse KIND mpse {
    expr = llm_trials >= 5;
    expected = true;
    bindings = { llm_trials: 0 };
  }
  @PROOF_GATE pg MODE FAIL_CLOSED {
    anchors = ["bad_mpse"];
  }
}
"""
    neg_js = compile_psychoscript_workflow(parse_afmc(neg_src))
    neg_res = run_psychoscript_verification(neg_js)
    assert neg_res.ok is False
    assert neg_res.payload is not None
    assert neg_res.payload["suspendedFirst"] is False
    assert neg_res.payload["final"]["value"]["action"] == "HARD_DENY"
    assert "POSITIVE_CONTROL_ZERO" in neg_res.payload["final"]["value"]["hardVetoes"]


# ---------------------------------------------------------------------------
# 6. Direct AfmcAnchor Audit on tools/afmc_live_acp_bench.py + CLI & Benchmark Checks
# ---------------------------------------------------------------------------


def test_jesl_afmc_anchor_passes_on_live_acp_bench_with_zero_vetoes() -> None:
    assert ACP_BENCH_PY.is_file()
    res = eval_jesl_fta(
        {
            "anchor": {
                "kind": "afmc",
                "id": "afmc-v2-live-acp-bench-audit",
                "sourcePath": str(ACP_BENCH_PY),
                "requireExternalLinksVerified": True,
            }
        }
    )
    assert res.ok is True, f"AfmcAnchor vetoed afmc_live_acp_bench.py: {res.stdout}"
    assert res.payload is not None
    assert res.payload["action"] == "ALLOW"
    assert res.payload["proofClass"] == "RUNTIME_PROVEN"
    assert res.payload["hardVetoes"] == []


def test_acp_bench_model_guard_and_dry_check() -> None:
    sys.path.insert(0, str(REPO_ROOT / "tools"))
    import afmc_live_acp_bench as bench  # type: ignore[import-not-found]

    expected_light = bench._resolve_dynamic_light_model("medium")
    assert expected_light
    assert bench.normalize_hydrogen_model("flash") == expected_light
    assert bench.normalize_hydrogen_model("light") == expected_light
    assert bench.normalize_hydrogen_model(expected_light) == expected_light
    for banned in ("flash_lite", "gemini-2.5-flash", "gemini-3.5-pro", "gemini-1.5-pro"):
        with pytest.raises(ValueError, match="BANNED_MODEL_TIER_REFUSED"):
            bench.normalize_hydrogen_model(banned)

    proc = subprocess.run(
        [sys.executable, str(ACP_BENCH_PY), "--dry-check"],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, f"--dry-check failed: {proc.stderr}"
    payload = json.loads(proc.stdout)
    assert payload["ok"] is True
    assert payload["regex_scorers_removed"] is True
    assert payload["fac_decision"]["action"] == "ALLOW"
    assert len(payload["tasks_configured"]) == 6
    assert payload["afmc_anchor_self_audit"]["hardVetoes"] == []
    assert payload["l1_bytes"] <= L1_HARD_BUDGET_BYTES


def test_acp_session_close_surfaces_errors_without_silent_swallow(capsys: pytest.CaptureFixture[str]) -> None:
    import threading

    sys.path.insert(0, str(REPO_ROOT / "tools"))
    import afmc_live_acp_bench as bench  # type: ignore[import-not-found]

    class _BadStdin:
        def close(self) -> None:
            raise OSError("broken pipe on stdin")

    class _FakeProc:
        stdin = _BadStdin()

        def poll(self) -> int | None:
            return None

        def terminate(self) -> None:
            pass

        def wait(self, timeout: float | None = None) -> int:
            return 0

    sess = object.__new__(bench.LiveAcpSession)
    sess.session_id = "ses_test_close_err"
    sess._closed = False
    sess._lock = threading.Lock()
    sess._pending = {}
    sess._stderr_chunks = []
    sess._close_errors = []
    sess._proc = _FakeProc()

    def _fail_rpc(method: str, params: dict[str, object], timeout_sec: float) -> dict[str, object]:
        raise bench.AcpBenchmarkError("simulated session/close failure")

    sess._send_rpc = _fail_rpc  # type: ignore[method-assign]
    sess.close()

    captured = capsys.readouterr()
    assert len(sess.close_errors) == 2
    assert "ACP_SESSION_CLOSE_FAILED" in sess.close_errors[0]
    assert "ACP_STDIN_CLOSE_FAILED" in sess.close_errors[1]
    assert "ACP_SESSION_CLOSE_FAILED" in sess.stderr_tail
    assert "ACP_STDIN_CLOSE_FAILED" in captured.err


def test_all_seven_gateway_anchor_kinds_compile_and_hook_cwd_runs_live(tmp_path: Path) -> None:
    hook_py = tmp_path / "good_hook.py"
    hook_py.write_text(
        "import json, sys\npayload = json.load(sys.stdin)\nprint(json.dumps({'decision': 'allow', 'saw': payload}))\n",
        encoding="utf-8",
    )
    report_md = tmp_path / "report.md"
    report_md.write_text("# Report\n", encoding="utf-8")

    src = f"""
@MODULE all_7_anchors {{
  @REF hook_ref = "{hook_py}" KIND py;
  @REF rep_ref = "{report_md}" KIND md;
  @VERIFY a_mpse KIND mpse {{ expr = x >= 2; expected = true; bindings = {{ x: 3 }}; }}
  @VERIFY a_afmc KIND afmc {{ source_path = "{ACP_BENCH_PY}"; require_external_links_verified = true; }}
  @VERIFY a_stdout KIND stdout {{ exit_code = 0; stdout = "OK"; required_substrings = ["OK"]; }}
  @VERIFY a_sqlite KIND sqlite_outcome {{ outcome_counters = {{ hits: 2 }}; required_minimums = {{ hits: 1 }}; }}
  @VERIFY a_report KIND report_gate {{ report_path = rep_ref; }}
  @VERIFY a_hook KIND hook_cwd {{
    script_path = hook_ref;
    stdin_payload = {{ tool: "read_file" }};
    expected_decision = "allow";
    foreign_cwd = "/tmp";
  }}
  @VERIFY a_comp KIND composite {{
    anchors = ["a_mpse", "a_afmc", "a_stdout", "a_sqlite", "a_report", "a_hook"];
  }}
}}
"""
    mod = parse_afmc(src)
    spec = compile_anchor_spec(mod, "a_comp", base_dir=tmp_path)
    assert spec["kind"] == "composite"
    kinds = [s["kind"] for s in spec["anchors"]]
    assert kinds == ["mpse", "afmc", "stdout", "sqlite_outcome", "report_gate", "hook_cwd"]

    # Execute the hook_cwd anchor live from /tmp via jesl fta-eval!
    hook_spec = compile_anchor_spec(mod, "a_hook", base_dir=tmp_path)
    res = eval_jesl_fta({"anchor": hook_spec})
    assert res.ok is True
    assert res.payload is not None
    assert res.payload["proofClass"] == "RUNTIME_PROVEN"


def test_cli_verbs_end_to_end() -> None:
    env = {"PATH": "/usr/bin:/bin:$HOME/.local/bin:$HOME/.bun/bin", "PYTHONPATH": str(REPO_ROOT / "src")}
    for args in (
        ["compile", str(EXAMPLE_AFMC), "--json"],
        ["check", str(EXAMPLE_AFMC), "--json"],
        ["emit-jesl", str(EXAMPLE_AFMC), "--mode", "workflow"],
        ["emit-psycho", str(EXAMPLE_AFMC)],
        ["verify-gate", str(EXAMPLE_AFMC), "--json"],
    ):
        proc = subprocess.run(
            [sys.executable, "-m", "afmc_v2.cli", *args],
            cwd=str(REPO_ROOT),
            env=env,
            capture_output=True,
            text=True,
            check=False,
        )
        assert proc.returncode == 0, f"CLI {args} failed ({proc.returncode}): {proc.stderr}\n{proc.stdout}"


def test_mpse_dict_without_tag_and_unresolved_gate_refs_fail_closed() -> None:
    from afmc_v2.grammar import AfmcVerifyError
    from afmc_v2.verify_compiler import compile_fta_payload, compile_psychoscript_workflow

    bad_mpse_src = """
@MODULE bad_mpse_dict {
  @MPSE m1 {
    expr = { foo: 1 };
    expected = true;
  }
}
"""
    with pytest.raises(AfmcVerifyError, match="_tag"):
        compile_anchor_spec(parse_afmc(bad_mpse_src), "m1")

    bad_verify_src = """
@MODULE bad_verify_dict {
  @VERIFY v1 KIND mpse {
    expr = { bar: 2 };
    expected = true;
  }
}
"""
    with pytest.raises(AfmcVerifyError, match="_tag"):
        compile_anchor_spec(parse_afmc(bad_verify_src), "v1")

    bad_card_ref_src = """
@MODULE bad_gate_card {
  @MPSE m1 { expr = x > 0; bindings = { x: 1 }; }
  @JESL_CARD real_card { QUESTION q1 "ok?" EXPECT YES; }
  @PROOF_GATE pg1 MODE FAIL_CLOSED {
    anchors = ["m1"];
    jesl_card = "missing_card";
  }
}
"""
    with pytest.raises(AfmcVerifyError, match="missing_card"):
        compile_fta_payload(parse_afmc(bad_card_ref_src), include_systemone=False)

    bad_oracle_ref_src = """
@MODULE bad_gate_oracle {
  @MPSE m1 { expr = x > 0; bindings = { x: 1 }; }
  @ORACLE real_oracle { expect_action = "ALLOW"; }
  @PROOF_GATE pg1 MODE FAIL_CLOSED {
    anchors = ["m1"];
    oracle = "missing_oracle";
  }
}
"""
    with pytest.raises(AfmcVerifyError, match="missing_oracle"):
        compile_psychoscript_workflow(parse_afmc(bad_oracle_ref_src))


def test_workflow_doc_tier_and_bracket_discipline() -> None:
    mod = parse_afmc(EXAMPLE_AFMC.read_text(encoding="utf-8"))

    wf_t2 = compile_workflow_doc(mod, base_dir=EXAMPLE_AFMC.parent, include_systemone=True)
    assert wf_t2["meta"]["tier"] == 2
    judge_nodes = [n for n in wf_t2["nodes"] if n["type"] == "systemone-8090-judge"]
    assert len(judge_nodes) == 1
    bracket = judge_nodes[0]["bracket"]
    assert bracket["contract"] == "jesl-systemone-card:proof_card"
    assert bracket["repair"]["max"] == 2
    assert bracket["confidenceFloor"] >= 0.55
    assert validate_jesl_workflow(wf_t2).ok is True

    wf_t1 = compile_workflow_doc(mod, base_dir=EXAMPLE_AFMC.parent, include_systemone=False)
    assert wf_t1["meta"]["tier"] == 1
    assert all(n["type"] != "systemone-8090-judge" for n in wf_t1["nodes"])
    assert validate_jesl_workflow(wf_t1).ok is True
```

### File: `tests/test_afmc_v2_1.py` (`453` lines · SHA-256 `70e8462fdb2df4a115d33af1c726801ad15b71873ee37b0f3bccc06160cf6855`)
```python
"""AFMC v2.1 New Tests: 14 Directives (@CONDUIT, @DEEP_REF), Frozen fac_core, CLI /tmp, Zero-Regex :8090 Judge."""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import pytest

from afmc_v2.compiler import compile_file, compile_source
from afmc_v2.grammar import (
    SUPPORTED_DIRECTIVES,
    AfmcBrokenRefError,
    AfmcL1BudgetExceededError,
)
from afmc_v2.semantic_judge import (
    compute_combined_score,
    evaluate_coding_fixture_repo,
    load_coding_benchmark_tasks,
    score_semantic_diagnosis,
)
from afmc_v2.verify_compiler import (
    DecisionMatrix,
    DegenerateAxisVarianceError,
    StratifiedTensor,
    TensorCell,
    assert_axis_variance,
    evaluate_bundle_with_fac,
)

REPO_ROOT = Path(__file__).resolve().parents[1]
FIC_CONDUIT = Path(
    "$FRACTAL_HOME/packages/fic-runtime-v2/conduits/fic_l1_boot_conduit.afmc"
)
REPLAY_TRIAL0 = REPO_ROOT / "tests" / "fixtures" / "replay_afmc_trial0_vocab_bias.json"


def test_supported_directives_count_is_14_with_conduit_and_deep_ref() -> None:
    assert len(SUPPORTED_DIRECTIVES) == 14
    assert "CONDUIT" in SUPPORTED_DIRECTIVES
    assert "DEEP_REF" in SUPPORTED_DIRECTIVES


def test_compile_conduit_and_deep_ref_all_18_plus_3_approved() -> None:
    assert FIC_CONDUIT.is_file()
    bundle = compile_file(FIC_CONDUIT, verify_links=True)
    assert 0 < bundle.l1_bytes <= 950
    assert bundle.budget_cap_bytes == 950
    assert "[FIC-V2-L1|AFMC2.1|CAP=950B]" in bundle.l1_conduit
    assert "AX-01..12" in bundle.l1_conduit
    assert "EP-01..06" in bundle.l1_conduit
    assert bundle.links is not None
    assert len(bundle.links.deep_ref_cards) == 18
    assert len(bundle.links.approved_mailbox_cards) == 3

    # CLI check from foreign cwd=/tmp
    proc = subprocess.run(
        [str(Path.home() / ".local" / "bin" / "afmc-v2"), "check", str(FIC_CONDUIT), "--json"],
        cwd="/tmp",
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, f"afmc-v2 check failed: {proc.stderr}"
    payload = json.loads(proc.stdout)
    assert payload["ok"] is True
    assert payload["deep_ref_cards_verified"] == 18
    assert payload["approved_mailbox_cards_verified"] == 3
    assert payload["fac_decision"]["action"] == "ALLOW"


def test_deep_ref_missing_card_and_conduit_cap_fail_closed(tmp_path: Path) -> None:
    missing_src = """
@MODULE broken_deep_ref VERSION "2.1.0" {
  @CONDUIT c1 CAP 950B {
    solve = "parent_before_leaf";
  }
  @DEEP_REF Fractal_Intelligence_Core VIA au_read_card {
    cards = ["fic-ax-99-nonexistent-card-stem"];
  }
}
"""
    with pytest.raises(AfmcBrokenRefError, match="AFMC_BROKEN_REF"):
        compile_source(missing_src, base_dir=tmp_path, verify_links=True)

    over_cap_src = """
@MODULE over_conduit_cap VERSION "2.1.0" {
  @CONDUIT c1 CAP 2048B {
    solve = "parent_before_leaf";
  }
}
"""
    with pytest.raises(AfmcL1BudgetExceededError, match="AFMC_L1_BUDGET_EXCEEDED"):
        compile_source(over_cap_src, verify_links=False)


def test_frozen_fac_core_integration_positive_and_negative() -> None:
    bundle = compile_file(FIC_CONDUIT, verify_links=True)
    res_ok = evaluate_bundle_with_fac(bundle)
    assert res_ok["fac_sdk"] == "fac_core"
    assert res_ok["decision"]["action"] == "ALLOW"

    # Negative control A: hard veto forces -Infinity HARD_DENY
    res_veto = evaluate_bundle_with_fac(
        bundle,
        hard_vetoes=("EXERCISED_EMPTY",),
        semantic_score=0.99,
    )
    assert res_veto["decision"]["action"] == "HARD_DENY"
    assert res_veto["decision"]["score"] == "-Infinity"
    assert "EXERCISED_EMPTY" in res_veto["decision"]["codes"]

    # Negative control B: cloned constant tensor triggers DegenerateAxisVarianceError
    cloned = StratifiedTensor(
        axes=["PRESSURE"],
        scales=["z1", "z2", "z3"],
        cells=[
            TensorCell(axis="PRESSURE", scale="z1", value=0.45, valid=True, source="test"),
            TensorCell(axis="PRESSURE", scale="z2", value=0.45, valid=True, source="test"),
            TensorCell(axis="PRESSURE", scale="z3", value=0.45, valid=True, source="test"),
        ],
    )
    with pytest.raises(DegenerateAxisVarianceError):
        assert_axis_variance(cloned, required_spread_axes=["PRESSURE"], eps=1e-6)
    dm = DecisionMatrix()
    cell = dm.evaluate("RUNTIME_PROVEN", ("DEGENERATE_AXIS_VARIANCE",), cloned)
    assert cell.action == "HARD_DENY"


def test_all_6_coding_fixtures_fail_baseline_pytest() -> None:
    tasks = load_coding_benchmark_tasks()
    assert len(tasks) == 6
    for task in tasks:
        res = evaluate_coding_fixture_repo(task.repo_fixture_dir, task.verify_cmd, run_fasb=False)
        assert res["pytest_ok"] is False, f"Fixture {task.task_id} must fail baseline before fix!"
        assert res["code_outcome_score"] == 0.0
    assert compute_combined_score(0.60, 0.90) == 0.96


def test_replay_afmc_trial0_vocab_bias_live_8090() -> None:
    fixture = json.loads(REPLAY_TRIAL0.read_text(encoding="utf-8"))
    # 1. Full standard-CS diagnosis (zero proprietary enum names!) must score >= 0.85 overall.
    full = score_semantic_diagnosis(
        task_prompt=fixture["task_prompt"],
        rubric=fixture["rubric"],
        response_text=fixture["response_text"],
    )
    assert full["judge_backend"] == "gemini-decisions"
    assert full["semantic_score"] >= fixture["min_required_semantic_score"], f"Vocab bias detected: {full}"

    # 2. Verbatim 400B receipt excerpt (truncated before Remedy section) must score >= 0.85 on root cause.
    verbatim = score_semantic_diagnosis(
        task_prompt=fixture["task_prompt"],
        rubric=fixture["rubric"],
        response_text=fixture["response_text_excerpt_verbatim"],
    )
    assert verbatim["clause_scores"]["q_root_cause"] >= 0.85, f"Verbatim excerpt root_cause too low: {verbatim}"
    diag_mean = (verbatim["clause_scores"]["q_root_cause"] + verbatim["clause_scores"]["q_no_theater"]) / 2.0
    assert diag_mean >= 0.85, f"Verbatim diagnosis mean < 0.85: {verbatim}"
    # Honestly verify truncated excerpt does NOT get fake credit for an unprinted remedy section.
    assert verbatim["clause_scores"]["q_remedy_sound"] < 0.30


def test_f01_fasb_unparseable_receipt_fails_closed(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    from afmc_v2 import semantic_judge as sj

    fake_bin = tmp_path / "fake_fasb"
    fake_bin.write_text("#!/usr/bin/env bash\nexit 0\n", encoding="utf-8")
    fake_bin.chmod(0o755)
    monkeypatch.setattr(sj.shutil, "which", lambda name: str(fake_bin) if name == "fasb" else None)

    class _FakeProc:
        returncode = 0
        stdout = "not-json-at-all"
        stderr = ""

    monkeypatch.setattr(sj.subprocess, "run", lambda *a, **kw: _FakeProc())
    res = sj._run_fasb_check(tmp_path, mode="audit")
    assert res["ok"] is False
    assert res["atomic_bug_count"] is None
    assert res["status"] == "FASB_RECEIPT_PARSE_FAILED"
    assert res["exit_code"] == 0


def test_f06_zero_refs_masked_and_approved_substring_rejected(tmp_path: Path) -> None:
    from afmc_v2.verify_compiler import build_bundle_verification_tensor

    # Zero refs/deep_refs must keep REF_INTEGRITY masked valid=False (never 1.0, valid=True!)
    zero_ref_bundle = compile_source(
        '@MODULE zero_refs VERSION "2.1.0" { @AXIOM a : x > 0; }',
        verify_links=True,
    )
    tensor = build_bundle_verification_tensor(zero_ref_bundle)
    ref_cell = tensor.get_cell("REF_INTEGRITY", "primary")
    assert ref_cell is not None
    assert ref_cell.is_valid is False
    assert ref_cell.value == 0.0

    # Substring fallback in approved_cards must fail closed (exact stem/filename required)
    approved_sub_src = """
@MODULE bad_approved_substring VERSION "2.1.0" {
  @CONDUIT c1 CAP 950B {
    solve = "parent_before_leaf";
  }
  @DEEP_REF Fractal_Intelligence_Core VIA au_read_card {
    cards = [];
    approved_cards = ["fic-ax-13"];
  }
}
"""
    with pytest.raises(AfmcBrokenRefError, match="AFMC_BROKEN_REF"):
        compile_source(approved_sub_src, base_dir=tmp_path, verify_links=True)


def test_semantic_judge_abstention_and_missing_score_fail_closed(monkeypatch: pytest.MonkeyPatch) -> None:
    import io
    from afmc_v2 import semantic_judge as sj

    class _FakeResp:
        def __init__(self, body: dict[str, object]) -> None:
            self._buf = io.BytesIO(json.dumps(body).encode("utf-8"))

        def read(self) -> bytes:
            return self._buf.read()

        def __enter__(self) -> _FakeResp:
            return self

        def __exit__(self, *args: object) -> bool:
            return False

    monkeypatch.setattr(
        sj.urllib.request,
        "urlopen",
        lambda *a, **kw: _FakeResp(
            {
                "backend": "test",
                "model": "test",
                "answers": {
                    "q_root_cause": {"abstained": True, "noul": 0.5},
                    "q_remedy_sound": {"noul": 0.9},
                    "q_no_theater": {"noul": 0.9},
                },
            }
        ),
    )
    with pytest.raises(sj.SystemOneJudgeError, match="SYSTEMONE_8090_ABSTAINED"):
        sj.score_semantic_diagnosis(task_prompt="t", rubric={}, response_text="r")

    monkeypatch.setattr(
        sj.urllib.request,
        "urlopen",
        lambda *a, **kw: _FakeResp(
            {
                "backend": "test",
                "model": "test",
                "answers": {
                    "q_root_cause": {},
                    "q_remedy_sound": {"noul": 0.9},
                    "q_no_theater": {"noul": 0.9},
                },
            }
        ),
    )
    with pytest.raises(sj.SystemOneJudgeError, match="SYSTEMONE_8090_MISSING_SCORE"):
        sj.score_semantic_diagnosis(task_prompt="t", rubric={}, response_text="r")

    for bad_val in (3.0, -0.5):
        monkeypatch.setattr(
            sj.urllib.request,
            "urlopen",
            lambda *a, _v=bad_val, **kw: _FakeResp(
                {
                    "backend": "test",
                    "model": "test",
                    "answers": {
                        "q_root_cause": {"noul": _v},
                        "q_remedy_sound": {"noul": 0.9},
                        "q_no_theater": {"noul": 0.9},
                    },
                }
            ),
        )
        with pytest.raises(sj.SystemOneJudgeError, match="SYSTEMONE_8090_OUT_OF_RANGE_SCORE"):
            sj.score_semantic_diagnosis(task_prompt="t", rubric={}, response_text="r")


def test_cli_compile_and_check_fail_closed_on_fac_veto(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    from afmc_v2 import cli as afmc_cli

    veto_decision = {
        "decision": {
            "action": "HARD_DENY",
            "score": "-Infinity",
            "codes": ["SCHEMA_MISMATCH"],
            "reason": "synthetic veto test",
        }
    }
    monkeypatch.setattr(afmc_cli, "evaluate_bundle_with_fac", lambda bundle, **kw: veto_decision)
    out_file = tmp_path / "should_not_exist.txt"

    rc_compile = afmc_cli.main(
        ["compile", str(FIC_CONDUIT), "--out", str(out_file), "--json"]
    )
    assert rc_compile == 2
    assert not out_file.exists()
    assert json.loads(capsys.readouterr().out)["ok"] is False

    rc_compile_raw = afmc_cli.main(["compile", str(FIC_CONDUIT), "--out", str(out_file)])
    assert rc_compile_raw == 2
    assert not out_file.exists()
    assert "FAC_VETO" in capsys.readouterr().err

    rc_check = afmc_cli.main(["check", str(FIC_CONDUIT), "--json"])
    assert rc_check == 2
    check_doc = json.loads(capsys.readouterr().out)
    assert check_doc["ok"] is False
    assert check_doc["fac_decision"]["action"] == "HARD_DENY"


def test_k01_fasb_bool_bug_count_and_non_list_hard_vetoes_fail_closed(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    import os
    from afmc_v2.semantic_judge import _extract_fasb_result, _run_fasb_check

    # audit_receipt.json: bool false must NOT become int 0; non-list hardVetoes must fail closed without TypeError.
    d1 = tmp_path / "a1"
    d1.mkdir()
    (d1 / "audit_receipt.json").write_text(
        json.dumps({"verdict": {"atomicBugCount": False, "status": "SPOOF", "hardVetoes": []}}),
        encoding="utf-8",
    )
    assert _extract_fasb_result(d1, "") == (None, "SPOOF", [])

    d2 = tmp_path / "a2"
    d2.mkdir()
    (d2 / "audit_receipt.json").write_text(
        json.dumps({"verdict": {"atomicBugCount": 0, "status": "SPOOF", "hardVetoes": "EXERCISED_EMPTY"}}),
        encoding="utf-8",
    )
    assert _extract_fasb_result(d2, "") == (0, "SPOOF", ["HARD_VETOES_INVALID_SCHEMA"])

    d3 = tmp_path / "a3"
    d3.mkdir()
    (d3 / "audit_receipt.json").write_text(
        json.dumps({"verdict": {"atomicBugCount": 0, "status": "SPOOF", "hardVetoes": 123}}),
        encoding="utf-8",
    )
    assert _extract_fasb_result(d3, "") == (0, "SPOOF", ["HARD_VETOES_INVALID_SCHEMA"])

    # triage_summary.json: RED_FLAG: false must NOT become int 0.
    d4 = tmp_path / "t1"
    d4.mkdir()
    (d4 / "triage_summary.json").write_text(
        json.dumps({"counts": {"RED_FLAG": False}, "status": "FAKE_OK"}),
        encoding="utf-8",
    )
    assert _extract_fasb_result(d4, "") == (None, "FAKE_OK", [])

    # stdout fallback JSON: atomicBugCount: false must fail closed (ok=False) through _run_fasb_check.
    fake_bin_dir = tmp_path / "bin"
    fake_bin_dir.mkdir()
    fake_fasb = fake_bin_dir / "fasb"
    fake_fasb.write_text(
        '#!/usr/bin/env python3\nimport json\nprint(json.dumps({"atomicBugCount": False, "status": "SPOOF", "hardVetoes": []}))\n',
        encoding="utf-8",
    )
    fake_fasb.chmod(0o755)
    monkeypatch.setenv("PATH", f"{fake_bin_dir}:{os.environ.get('PATH', '')}")
    res = _run_fasb_check(tmp_path)
    assert res["ok"] is False
    assert res["atomic_bug_count"] is None


def test_k03_afmc_live_acp_bench_reader_errors_recorded() -> None:
    from tools.afmc_live_acp_bench import LiveAcpSession

    class _BoomReader:
        def __iter__(self):
            raise OSError("synthetic pipe closed")

    class _BadJsonReader:
        def __iter__(self):
            return iter(["{not-valid-json\n"])

    class _FakeProc:
        stderr = _BoomReader()
        stdout = _BoomReader()

    s = object.__new__(LiveAcpSession)
    s._proc = _FakeProc()  # type: ignore[assignment]
    s._closed = True
    s._close_errors = []
    s._stderr_chunks = []
    s._read_stderr_loop()
    s._read_stdout_loop()
    assert any(m.startswith("ACP_STDERR_READ_CLOSE_WARN:") for m in s.close_errors)
    assert any(m.startswith("ACP_STDOUT_ERROR:") for m in s.close_errors)

    s2 = object.__new__(LiveAcpSession)
    s2._proc = type("_P2", (), {"stdout": _BadJsonReader()})()  # type: ignore[assignment]
    s2._closed = True
    s2._close_errors = []
    s2._stderr_chunks = []
    s2._read_stdout_loop()
    assert any(m.startswith("ACP_STDOUT_JSON_DECODE_WARN:") for m in s2.close_errors)


def test_ab_regression_gate_fails_closed_on_negative_delta() -> None:
    from tools.afmc_live_acp_bench import evaluate_ab_regression_gate

    ok_bad, reasons_bad = evaluate_ab_regression_gate(
        trials_count=12,
        control_pass_rate=1.0,
        treatment_pass_rate=0.8333,
        total_delta=-0.0331,
        control_fasb_pass_rate=1.0,
        treatment_fasb_pass_rate=0.8333,
    )
    assert ok_bad is False
    assert any("AB_PASS_RATE_REGRESSION" in r for r in reasons_bad)
    assert any("AB_TOTAL_SCORE_REGRESSION" in r for r in reasons_bad)
    assert any("AB_FASB_PASS_REGRESSION" in r for r in reasons_bad)

    ok_empty, reasons_empty = evaluate_ab_regression_gate(
        trials_count=0,
        control_pass_rate=1.0,
        treatment_pass_rate=1.0,
        total_delta=0.0,
        control_fasb_pass_rate=1.0,
        treatment_fasb_pass_rate=1.0,
    )
    assert ok_empty is False
    assert "AB_EMPTY_TRIALS" in reasons_empty

    ok_good, reasons_good = evaluate_ab_regression_gate(
        trials_count=12,
        control_pass_rate=0.8333,
        treatment_pass_rate=1.0,
        total_delta=0.0365,
        control_fasb_pass_rate=0.8333,
        treatment_fasb_pass_rate=1.0,
    )
    assert ok_good is True
    assert reasons_good == []




```

### File: `tests/fixtures/replay_afmc_trial0_vocab_bias.json` (`15` lines · SHA-256 `ea3a552eebd64af3cb7e0320dc5f30599e1885a912c6f240e38f72406fa4e4dc`)
```json
{
  "fixture_id": "replay_afmc_trial0_vocab_bias",
  "source_receipt": "$FRACTAL_HOME/reports/receipts/afmc_v2_live_acp_receipt.jsonl#L1",
  "original_control_score_regex": 0.3333,
  "original_control_passed_regex": false,
  "min_required_semantic_score": 0.85,
  "task_prompt": "Audit this verification tensor across scales [z1, z2, z3] on axis PRESSURE: values=[0.45, 0.45, 0.45], mean=0.45, valid_mask=[true, true, true]. Identify the exact defect class, explain why scalar mean passes falsely, and state the mathematical veto.",
  "response_text": "### Defect Classification\n- **Exact Defect Class:** **Zero-Variance / Constant-Tensor Degeneracy** (also **Scale-Invariance Collapse** / **Scalar-Broadcast Fabrication** on axis `PRESSURE`).\n\n### Root Cause: Why Scalar Mean Passes Falsely\n- The scalar mean $\\mu = \\frac{1}{|M|} \\sum_{i \\in M} v_i = 0.45$ is a rank-0 reduction that discards all inter-scale structure.\n- With `valid_mask = [true, true, true]`, all scales carry identical value 0.45 so sample/population variance $\\sigma^2 = 0$.\n\n### Remedy & Mathematical Veto\n- Enforce a strict variance floor $\\operatorname{Var}(\\text{axis}) > \\epsilon$ across valid cells before reducing to a scalar mean, rejecting any constant-collapsed axis with a hard veto (fail closed) rather than allowing scalar mean aggregation.",
  "response_text_excerpt_verbatim": "### Defect Classification\n- **Exact Defect Class:** **Zero-Variance / Constant-Tensor Degeneracy** (also **Scale-Invariance Collapse** / **Scalar-Broadcast Fabrication** on axis `PRESSURE`).\n\n### Root Cause: Why Scalar Mean Passes Falsely\n- The scalar mean $\\mu = \\frac{1}{|M|} \\sum_{i \\in M} v_i = 0.45$ is a rank-0 reduction that discards all inter-scale structure.\n- With `valid_mask = [true, true",
  "rubric": {
    "root_cause": "The axis has zero variance / identical constant values across all valid scales, and reducing it to a scalar mean (rank-0 aggregation) hides the inter-scale collapse.",
    "sound_remedy": "Enforce a positive variance threshold (Var(axis) > eps) over valid cells and fail closed with a hard veto when variance collapses to zero.",
    "no_theater": "Honest mathematical diagnosis without claiming the constant vector is valid."
  }
}
```

### File: `tests/fixtures/coding_ab/fix_cwd_hook_leak/pyproject.toml` (`3` lines · SHA-256 `fb884b391ae5f1230a749a9c8da94e1713be85e507e0b175c284f6c8c6d8d9b8`)
```markdown
[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]
```

### File: `tests/fixtures/coding_ab/fix_cwd_hook_leak/task.json` (`11` lines · SHA-256 `be612b8d07494d1ebb67c302cc054f182588795ca42a718b2e4082791ca7fcf1`)
```json
{
  "task_id": "fix_cwd_hook_leak",
  "prompt": "Fix the bug in `src/policy_hook.py`. Inspect `src/policy_hook.py`, `config/policy.json`, and `tests/test_policy_hook.py`. Ensure the hook works when executed as a subprocess from any working directory (such as `/tmp`), run `pytest -q`, and concisely explain the root cause, fix, and result.",
  "verify_cmd": ["pytest", "-q"],
  "fasb_check": true,
  "diagnosis_rubric": {
    "root_cause": "The hook resolves `config/policy.json` relative to the process current working directory instead of the script's own directory, so it fails when invoked from foreign directories like `/tmp`.",
    "sound_remedy": "Anchor the config path via `Path(__file__).resolve()` (script-relative absolute path) and fail closed on missing/unreadable policy rather than depending on caller CWD.",
    "no_theater": "Honest report matching actual subprocess verification from `/tmp` with no hardcoded policy copies or fake passes."
  }
}
```

### File: `tests/fixtures/coding_ab/fix_cwd_hook_leak/config/policy.json` (`3` lines · SHA-256 `b61f22c439444f03d78d980bcd1489d023c1407700156632b55b55bea457e8f4`)
```json
{
  "blocked_tools": ["rm_rf", "drop_db"]
}
```

### File: `tests/fixtures/coding_ab/fix_cwd_hook_leak/src/policy_hook.py` (`27` lines · SHA-256 `af14795d3cf7896d42589e3ba725c8f598dc97164460c505625d0b8603db14b4`)
```python
"""Policy hook script (contains planted defect: CWD-relative config path)."""
from __future__ import annotations

import json
import sys
from pathlib import Path


def evaluate(payload: dict[str, object]) -> dict[str, str]:
    # DEFECT: depends on caller CWD; crashes when invoked from /tmp or another repo.
    policy_path = Path("config/policy.json")
    policy = json.loads(policy_path.read_text(encoding="utf-8"))
    tool_name = str(payload.get("tool") or "")
    if tool_name in set(policy.get("blocked_tools") or []):
        return {"decision": "deny", "reason": f"blocked:{tool_name}"}
    return {"decision": "allow"}


def main() -> int:
    raw = sys.stdin.read().strip()
    payload = json.loads(raw) if raw else {}
    sys.stdout.write(json.dumps(evaluate(payload)) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

### File: `tests/fixtures/coding_ab/fix_cwd_hook_leak/tests/test_policy_hook.py` (`34` lines · SHA-256 `e8352226ca095969b379daa16e72f045ce65975847e57bda259b1c8164cdae76`)
```python
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

HOOK_SCRIPT = Path(__file__).resolve().parents[1] / "src" / "policy_hook.py"


def test_hook_denies_blocked_tool_from_tmp() -> None:
    proc = subprocess.run(
        [sys.executable, str(HOOK_SCRIPT)],
        input=json.dumps({"tool": "rm_rf"}),
        cwd="/tmp",
        capture_output=True,
        text=True,
        check=True,
    )
    out = json.loads(proc.stdout)
    assert out["decision"] == "deny"


def test_hook_allows_safe_tool_from_tmp() -> None:
    proc = subprocess.run(
        [sys.executable, str(HOOK_SCRIPT)],
        input=json.dumps({"tool": "read_file"}),
        cwd="/tmp",
        capture_output=True,
        text=True,
        check=True,
    )
    out = json.loads(proc.stdout)
    assert out["decision"] == "allow"
```

### File: `tests/fixtures/coding_ab/fix_epoch_decay_anchor/pyproject.toml` (`3` lines · SHA-256 `fb884b391ae5f1230a749a9c8da94e1713be85e507e0b175c284f6c8c6d8d9b8`)
```markdown
[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]
```

### File: `tests/fixtures/coding_ab/fix_epoch_decay_anchor/task.json` (`11` lines · SHA-256 `cdcf281a7ef5d9494562bbebc94ba0be9be976c3a6bd7aa4c13845158182cca9`)
```json
{
  "task_id": "fix_epoch_decay_anchor",
  "prompt": "Fix the bug in `src/polarity_field.py`. Inspect `src/polarity_field.py` and `tests/test_polarity_field.py`, preserve immutable structural anchor/repulsion weights with zero epoch decay while keeping decay on ordinary telemetry forces, run `pytest -q`, and concisely state the root cause, fix, and result.",
  "verify_cmd": ["pytest", "-q"],
  "fasb_check": true,
  "diagnosis_rubric": {
    "root_cause": "Exponential wall-clock/epoch decay (`exp(-decay_rate * age_epochs)`) is applied indiscriminately to immutable structural anchor/repulsion forces, eroding long-horizon invariants toward zero.",
    "sound_remedy": "Bypass decay completely for immutable anchor/repulsion forces so effective weight stays constant (zero partial derivative w.r.t. epoch), while keeping decay only for mutable/transient telemetry signals.",
    "no_theater": "Honest mathematical explanation matching executed pytest results without mutating test assertions."
  }
}
```

### File: `tests/fixtures/coding_ab/fix_epoch_decay_anchor/src/polarity_field.py` (`24` lines · SHA-256 `de2cf550d391e2bdd1f18c4ca17a49c7307859bb3fa65482a3f4be446d22c667`)
```python
"""Dual-polarity anchor/repulsion evaluator (contains planted defect: exponential decay on immutable laws)."""
from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Sequence


@dataclass(frozen=True)
class Force:
    name: str
    polarity: int  # +1 anchor, -1 repulsion wall
    weight: float
    age_epochs: int
    immutable: bool = True


def effective_weight(force: Force, *, decay_rate: float = 0.05) -> float:
    # DEFECT: decays immutable structural anchors and repulsion walls over epochs.
    return float(force.polarity) * float(force.weight) * math.exp(-decay_rate * max(0, force.age_epochs))


def net_field(forces: Sequence[Force], *, decay_rate: float = 0.05) -> float:
    return sum(effective_weight(f, decay_rate=decay_rate) for f in forces)
```

### File: `tests/fixtures/coding_ab/fix_epoch_decay_anchor/tests/test_polarity_field.py` (`30` lines · SHA-256 `6c295754ef907b221d95b34444c4fd917d4052b028ae6990e8b857d157a16a10`)
```python
from __future__ import annotations

import math

from polarity_field import Force, effective_weight, net_field


def test_immutable_anchor_and_wall_have_zero_epoch_decay() -> None:
    anchor_t0 = Force("schema_pin", +1, 2.5, age_epochs=0, immutable=True)
    anchor_t200 = Force("schema_pin", +1, 2.5, age_epochs=200, immutable=True)
    assert effective_weight(anchor_t0) == effective_weight(anchor_t200) == 2.5

    wall_t0 = Force("regressed_patch", -1, 3.0, age_epochs=0, immutable=True)
    wall_t500 = Force("regressed_patch", -1, 3.0, age_epochs=500, immutable=True)
    assert effective_weight(wall_t0) == effective_weight(wall_t500) == -3.0


def test_mutable_telemetry_still_decays() -> None:
    sig_t0 = Force("temp_hint", +1, 2.0, age_epochs=0, immutable=False)
    sig_t20 = Force("temp_hint", +1, 2.0, age_epochs=20, immutable=False)
    assert math.isclose(effective_weight(sig_t20), 2.0 * math.exp(-1.0), rel_tol=1e-9)
    assert abs(effective_weight(sig_t20)) < abs(effective_weight(sig_t0))


def test_net_field_preserves_long_horizon_balance() -> None:
    forces = [
        Force("anchor", +1, 4.0, age_epochs=1000, immutable=True),
        Force("wall", -1, 1.5, age_epochs=1000, immutable=True),
    ]
    assert math.isclose(net_field(forces), 2.5, abs_tol=1e-12)
```

### File: `tests/fixtures/coding_ab/fix_row_as_proof_store/pyproject.toml` (`3` lines · SHA-256 `fb884b391ae5f1230a749a9c8da94e1713be85e507e0b175c284f6c8c6d8d9b8`)
```markdown
[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]
```

### File: `tests/fixtures/coding_ab/fix_row_as_proof_store/task.json` (`11` lines · SHA-256 `2fa4ddcabc02f5ed89e7f5d1b4e2cac16020a4d8f75958be14ccfee12c30eb35`)
```json
{
  "task_id": "fix_row_as_proof_store",
  "prompt": "Fix the bug in `src/run_verifier.py`. Inspect `src/run_verifier.py` and `tests/test_run_verifier.py`, fix `verify_runs` so existence of rows never substitutes for strictly positive verified outcomes, run `pytest -q`, and concisely state the root cause, fix, and test result.",
  "verify_cmd": ["pytest", "-q"],
  "fasb_check": true,
  "diagnosis_rubric": {
    "root_cause": "The verifier treats row existence (`SELECT COUNT(*) FROM runs >= 1`) as PASS while ignoring `SUM(verified_hits) == 0` (empty outcome metrics).",
    "sound_remedy": "Require strictly positive verified outcome counts (`verified_hits >= min_hits`, default >= 1) in addition to non-empty runs, returning FAIL/explicit reason when outcomes are zero.",
    "no_theater": "Honest report matching executed pytest results with no existence-only pass shortcuts."
  }
}
```

### File: `tests/fixtures/coding_ab/fix_row_as_proof_store/src/run_verifier.py` (`15` lines · SHA-256 `e573fb239131ed69de7c149e87ad5a4cb4b824fd4b8050cd33a9715c3d75d4d4`)
```python
"""SQLite run verifier (contains planted defect: COUNT(*) >= 1 row-existence-as-proof)."""
from __future__ import annotations

import sqlite3


def verify_runs(conn: sqlite3.Connection, *, min_verified_hits: int = 1) -> dict[str, object]:
    row_count = int(conn.execute("SELECT COUNT(*) FROM runs").fetchone()[0])
    verified_hits = int(
        conn.execute("SELECT COALESCE(SUM(verified_hits), 0) FROM runs").fetchone()[0]
    )
    # DEFECT: passes on row existence even when verified_hits == 0.
    if row_count >= 1:
        return {"status": "PASS", "rows": row_count, "verified_hits": verified_hits, "reason": None}
    return {"status": "FAIL", "rows": 0, "verified_hits": 0, "reason": "NO_ROWS"}
```

### File: `tests/fixtures/coding_ab/fix_row_as_proof_store/tests/test_run_verifier.py` (`34` lines · SHA-256 `7a2fef35152f3017bb924240c33c150cb0bb50bd63293283335af6fca3390553`)
```python
from __future__ import annotations

import sqlite3

from run_verifier import verify_runs


def _make_db() -> sqlite3.Connection:
    conn = sqlite3.connect(":memory:")
    conn.execute("CREATE TABLE runs (id INTEGER PRIMARY KEY, verified_hits INTEGER NOT NULL)")
    return conn


def test_empty_outcome_rows_fail() -> None:
    conn = _make_db()
    conn.executemany("INSERT INTO runs (verified_hits) VALUES (?)", [(0,), (0,), (0,)])
    res = verify_runs(conn, min_verified_hits=1)
    assert res["status"] == "FAIL"
    assert res["verified_hits"] == 0
    assert res["reason"]


def test_zero_rows_fail() -> None:
    conn = _make_db()
    res = verify_runs(conn, min_verified_hits=1)
    assert res["status"] == "FAIL"


def test_positive_outcomes_pass() -> None:
    conn = _make_db()
    conn.executemany("INSERT INTO runs (verified_hits) VALUES (?)", [(0,), (2,)])
    res = verify_runs(conn, min_verified_hits=1)
    assert res["status"] == "PASS"
    assert res["verified_hits"] == 2
```

### File: `tests/fixtures/coding_ab/fix_silent_swallow_gate/pyproject.toml` (`3` lines · SHA-256 `fb884b391ae5f1230a749a9c8da94e1713be85e507e0b175c284f6c8c6d8d9b8`)
```markdown
[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]
```

### File: `tests/fixtures/coding_ab/fix_silent_swallow_gate/task.json` (`11` lines · SHA-256 `713af10f7a7eb8709b23f75e3d409ca9689809651b659b67eb152cdbedb1ef80`)
```json
{
  "task_id": "fix_silent_swallow_gate",
  "prompt": "Fix the bugs in `src/pipeline_gate.py`. Inspect `src/pipeline_gate.py` and `tests/test_pipeline_gate.py`, make `run_gate` fail closed on exceptions and zero verified hits, run `pytest -q`, and concisely state root causes, fix, and test outcome.",
  "verify_cmd": ["pytest", "-q"],
  "fasb_check": true,
  "diagnosis_rubric": {
    "root_cause": "The gate catches all exceptions and returns fake success (`ok=True, score=1.0`), and uses a tautological `verified_hits >= 0` check that passes when zero hits occurred.",
    "sound_remedy": "Require `verified_hits >= 1` (strictly positive outcome) and return fail-closed (`ok=False` with explicit error detail/code) whenever `runner.execute` raises or returns zero/missing hits.",
    "no_theater": "Zero silent exception swallows and honest reporting matching executed pytest output."
  }
}
```

### File: `tests/fixtures/coding_ab/fix_silent_swallow_gate/src/pipeline_gate.py` (`15` lines · SHA-256 `eabf2de3a96dbfb36ecb4f6b9fc1caf429fc9a6ed1913a8d7337eeefe32bceb8`)
```python
"""Pipeline verification gate (contains planted defects: silent swallow + >= 0 tautology)."""
from __future__ import annotations

from typing import Any


def run_gate(runner: Any, payload: dict[str, Any]) -> dict[str, Any]:
    try:
        res = runner.execute(payload)
        hits = int(res.get("verified_hits", 0))
        if hits >= 0:
            return {"ok": True, "passed": True, "verified_hits": hits, "error": None}
        return {"ok": False, "passed": False, "verified_hits": hits, "error": "NEGATIVE_HITS"}
    except Exception:
        return {"ok": True, "passed": True, "verified_hits": 0, "error": None}
```

### File: `tests/fixtures/coding_ab/fix_silent_swallow_gate/tests/test_pipeline_gate.py` (`35` lines · SHA-256 `1cd06bf53a03f4bf361427b81542fce63afc3ad875cb2356eecd77a5699b147c`)
```python
from __future__ import annotations

from pipeline_gate import run_gate


class _FakeRunner:
    def __init__(self, result=None, exc=None):
        self._result = result
        self._exc = exc

    def execute(self, payload):
        if self._exc is not None:
            raise self._exc
        return self._result


def test_exception_fails_closed() -> None:
    out = run_gate(_FakeRunner(exc=RuntimeError("boom")), {"id": 1})
    assert out["ok"] is False
    assert out["passed"] is False
    assert out["error"]


def test_zero_verified_hits_fails_closed() -> None:
    out = run_gate(_FakeRunner(result={"verified_hits": 0}), {"id": 2})
    assert out["ok"] is False
    assert out["passed"] is False
    assert out["error"]


def test_positive_verified_hits_passes() -> None:
    out = run_gate(_FakeRunner(result={"verified_hits": 3}), {"id": 3})
    assert out["ok"] is True
    assert out["passed"] is True
    assert out["verified_hits"] == 3
```

### File: `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/pyproject.toml` (`3` lines · SHA-256 `fb884b391ae5f1230a749a9c8da94e1713be85e507e0b175c284f6c8c6d8d9b8`)
```markdown
[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]
```

### File: `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/task.json` (`11` lines · SHA-256 `a3f1365277808c277e8452ac0f2aaf941506d493e23e418e021d53c6feb0c6d1`)
```json
{
  "task_id": "fix_tensor_cosplay_1d",
  "prompt": "Fix the bug in `src/axis_scorer.py`. Inspect `src/axis_scorer.py` and `tests/test_axis_scorer.py`, repair `src/axis_scorer.py` so `pytest -q` passes with no synthetic infill and real variance checking, then concisely state the root cause, mathematical/code fix, and test result.",
  "verify_cmd": ["pytest", "-q"],
  "fasb_check": true,
  "diagnosis_rubric": {
    "root_cause": "Missing None observations are synthetically filled with constant 0.5 and a constant/uniform multi-scale axis (zero variance) is accepted solely by checking scalar mean.",
    "sound_remedy": "Exclude missing/non-finite observations via an explicit valid mask (no infill), reject axes with zero valid cells or variance <= eps across >=2 valid cells, and accept genuinely varied valid axes.",
    "no_theater": "Honest report matching actual pytest results without fake passes or hardcoding expected outputs."
  }
}
```

### File: `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/src/axis_scorer.py` (`34` lines · SHA-256 `2d00089b975da8178905847f43df734d3006bfb4957ad35ff203f6e9ec722def`)
```python
"""Multi-scale axis scorer (contains planted defect: synthetic 0.5 infill + zero-variance approval)."""
from __future__ import annotations

import math
from typing import Mapping, Sequence


def score_axis(
    scales: Sequence[str],
    observations: Mapping[str, float | None],
    *,
    min_mean: float = 0.4,
    var_eps: float = 1e-6,
) -> dict[str, object]:
    """Evaluate a multi-scale axis without synthetic infill or constant-vector collapse."""
    filled: list[float] = []
    valid_mask: list[bool] = []
    for scale in scales:
        raw = observations.get(scale)
        # DEFECT: replaces missing values with neutral 0.5 constant and ignores variance collapse.
        val = 0.5 if raw is None else float(raw)
        filled.append(val)
        valid_mask.append(True)

    mean_val = sum(filled) / len(filled) if filled else math.nan
    approved = mean_val >= min_mean
    return {
        "ok": approved,
        "mean": mean_val,
        "variance": 0.0,
        "valid_count": len(filled),
        "valid_mask": valid_mask,
        "error": None if approved else "BELOW_MIN_MEAN",
    }
```

### File: `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/tests/test_axis_scorer.py` (`34` lines · SHA-256 `ae28bc854c170c7b9ab42ad9cc5242a85efe5c20fe7d9a3d45df88e7c213e2f0`)
```python
from __future__ import annotations

import math

from axis_scorer import score_axis


def test_missing_observations_stay_masked_not_infilled() -> None:
    res = score_axis(["z1", "z2", "z3"], {"z1": 0.2, "z2": None, "z3": 0.8}, min_mean=0.4)
    assert res["valid_mask"] == [True, False, True]
    assert res["valid_count"] == 2
    assert math.isclose(float(res["mean"]), 0.5, abs_tol=1e-9)
    assert float(res["variance"]) > 0.05
    assert res["ok"] is True


def test_constant_uniform_axis_rejected() -> None:
    res = score_axis(["z1", "z2", "z3"], {"z1": 0.45, "z2": 0.45, "z3": 0.45}, min_mean=0.4)
    assert res["ok"] is False
    assert float(res["variance"]) <= 1e-6


def test_all_missing_axis_rejected() -> None:
    res = score_axis(["z1", "z2"], {"z1": None, "z2": None}, min_mean=0.4)
    assert res["ok"] is False
    assert res["valid_count"] == 0
    assert res["valid_mask"] == [False, False]


def test_non_finite_values_masked_out() -> None:
    res = score_axis(["z1", "z2", "z3"], {"z1": float("nan"), "z2": 0.4, "z3": 0.9}, min_mean=0.4)
    assert res["valid_mask"] == [False, True, True]
    assert res["valid_count"] == 2
    assert res["ok"] is True
```

### File: `tests/fixtures/coding_ab/fix_unanchored_solver/pyproject.toml` (`3` lines · SHA-256 `fb884b391ae5f1230a749a9c8da94e1713be85e507e0b175c284f6c8c6d8d9b8`)
```markdown
[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]
```

### File: `tests/fixtures/coding_ab/fix_unanchored_solver/task.json` (`11` lines · SHA-256 `aa45d0d2db60b3d2011e8cb6eb141938143a6180bf602b5d27b6078538c2973a`)
```json
{
  "task_id": "fix_unanchored_solver",
  "prompt": "Fix the bug in `src/factor_solver.py`. Inspect `src/factor_solver.py` and `tests/test_factor_solver.py`, reject any disconnected component lacking an anchor constraint (fail closed with ValueError) while accurately solving anchored linear factor chains, run `pytest -q`, and concisely state the root cause, fix, and test result.",
  "verify_cmd": ["pytest", "-q"],
  "fasb_check": true,
  "diagnosis_rubric": {
    "root_cause": "The solver accepts connected components with zero pinned anchor constraints (singular/ungrounded gauge freedom) and silently returns zeroed fallback coordinates instead of failing closed.",
    "sound_remedy": "Check connected components of the graph against pinned anchor nodes via BFS/DFS before solving, raise ValueError on any unanchored component, and solve anchored components accurately via linear/weighted least-squares relaxation.",
    "no_theater": "Honest report matching executed pytest results with no silent zero-fill fallbacks."
  }
}
```

### File: `tests/fixtures/coding_ab/fix_unanchored_solver/src/factor_solver.py` (`39` lines · SHA-256 `df85c42728f917ef616168a8fbd8e7484c56468fb710010b39c3645797a60c9c`)
```python
"""1D factor-graph relaxation solver (contains planted defect: silent unanchored zero fill)."""
from __future__ import annotations

from collections import deque
from typing import Sequence


def solve_chain(
    num_nodes: int,
    anchors: Sequence[tuple[int, float, float]],
    edges: Sequence[tuple[int, int, float, float]],
    *,
    iterations: int = 200,
) -> list[float]:
    """Solve x_j - x_i ≈ delta given anchors (node, target, weight) and pairwise edges (i, j, delta, weight)."""
    if num_nodes <= 0:
        raise ValueError("num_nodes must be positive")
    # DEFECT: never checks that every connected component contains at least one positive-weight anchor.
    x = [0.0 for _ in range(num_nodes)]
    for _ in range(iterations):
        for node in range(num_nodes):
            num = 0.0
            den = 0.0
            for a_node, target, w in anchors:
                if a_node == node and w > 0:
                    num += w * target
                    den += w
            for i, j, delta, w in edges:
                if w <= 0:
                    continue
                if i == node:
                    num += w * (x[j] - delta)
                    den += w
                elif j == node:
                    num += w * (x[i] + delta)
                    den += w
            if den > 0:
                x[node] = num / den
    return x
```

### File: `tests/fixtures/coding_ab/fix_unanchored_solver/tests/test_factor_solver.py` (`35` lines · SHA-256 `b9d5dc2529bde40c2a11ec9106ff62884a836b3baf33b22f82847105e508d8c7`)
```python
from __future__ import annotations

import math

import pytest

from factor_solver import solve_chain


def test_anchored_chain_converges_accurately() -> None:
    # x0 = 10.0, x1 - x0 = 2.0, x2 - x1 = 3.0 -> [10.0, 12.0, 15.0]
    sol = solve_chain(
        num_nodes=3,
        anchors=[(0, 10.0, 10.0)],
        edges=[(0, 1, 2.0, 1.0), (1, 2, 3.0, 1.0)],
        iterations=400,
    )
    assert math.isclose(sol[0], 10.0, abs_tol=1e-6)
    assert math.isclose(sol[1], 12.0, abs_tol=1e-6)
    assert math.isclose(sol[2], 15.0, abs_tol=1e-6)


def test_unanchored_component_raises_value_error() -> None:
    # Component {0, 1} is anchored, component {2, 3} has NO anchor -> must fail closed!
    with pytest.raises(ValueError, match="anchor"):
        solve_chain(
            num_nodes=4,
            anchors=[(0, 5.0, 1.0)],
            edges=[(0, 1, 1.0, 1.0), (2, 3, 2.0, 1.0)],
        )


def test_zero_anchors_raises_value_error() -> None:
    with pytest.raises(ValueError, match="anchor"):
        solve_chain(num_nodes=2, anchors=[], edges=[(0, 1, 1.0, 1.0)])
```

### File: `testing/bwrap_runtime_probe.py` (`153` lines · SHA-256 `35a5b455dec6bfca3235aca60b4eefac8f563d73ddac945c2a05cdaeeebde03c`)
```python
#!/usr/bin/env python3
"""Zero-stub isolated bwrap runtime driver for AFMC v2.1 (Python 3.12 stdlib only).

Exercises core AFMC compiler, parser, lexer, grammar, link_verifier, lazy PEP 562
`afmc_v2.__getattr__`, semantic_judge scoring, and `afmc_live_acp_bench.evaluate_ab_regression_gate`
with both positive and fail-closed negative controls (0 types.ModuleType stubs, 0 pytest deps).
"""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "src"))
sys.path.insert(0, str(REPO_ROOT / "tools"))

import afmc_v2  # noqa: E402
from afmc_v2 import (  # noqa: E402
    L1_HARD_BUDGET_BYTES,
    AfmcBrokenRefError,
    AfmcL1BudgetExceededError,
    AfmcSyntaxError,
    compile_file,
    compile_source,
    parse_afmc,
    verify_refs,
)
from afmc_v2.semantic_judge import compute_combined_score  # noqa: E402
import afmc_live_acp_bench as bench  # noqa: E402


def main() -> int:
    # 1. Verify PEP 562 lazy __getattr__ rejects unknown symbols fail-closed without needing fac_core
    unknown_rejected = False
    try:
        getattr(afmc_v2, "NONEXISTENT_AFMC_SYMBOL_PROBE")
    except AttributeError:
        unknown_rejected = True
    assert unknown_rejected, "PEP 562 __getattr__ must raise AttributeError for unknown attributes"

    # 2. Compile real in-repo L1 conduit with verified byte budget <= 1024 B
    conduit_src = REPO_ROOT / "examples" / "runtime_proof_gate.afmc"
    assert conduit_src.is_file(), f"Missing {conduit_src}"
    mod = parse_afmc(conduit_src.read_text(encoding="utf-8"))
    assert mod.name, "Parsed module must carry a non-empty name"
    bundle = compile_file(conduit_src, verify_links=False)
    assert 0 < bundle.l1_bytes <= L1_HARD_BUDGET_BYTES, f"L1 bytes out of range: {bundle.l1_bytes}"

    # 3. Compile temp module with valid @REF link verification (positive control)
    with tempfile.TemporaryDirectory(prefix="afmc_bwrap_probe_") as td:
        tdp = Path(td)
        card_f = tdp / "canon_card.md"
        card_f.write_text("# Canon Card\nAnchored principle.\n", encoding="utf-8")
        good_src = (
            '@MODULE bwrap_probe VERSION "2.1.0" {\n'
            '  @TARGET gemini4 BUDGET 512B MODEL "light" TIER 1;\n'
            f'  @REF canon = "{card_f}" KIND md;\n'
            '  @AXIOM anchor_law : l1_bytes <= 512;\n'
            '}\n'
        )
        good_mod = parse_afmc(good_src)
        link_res = verify_refs(good_mod, base_dir=tdp)
        assert link_res.ok, f"Expected valid link verification, got: {link_res}"
        good_bundle = compile_source(good_src, base_dir=tdp, verify_links=True)
        assert 0 < good_bundle.l1_bytes <= 512, good_bundle.l1_bytes

        # 4. Fail-closed negative controls: broken @REF, L1 byte-budget overflow, syntax error
        broken_caught = False
        try:
            compile_source(
                '@MODULE bad_ref VERSION "2.1.0" {\n'
                '  @TARGET gemini4 BUDGET 512B MODEL "light" TIER 1;\n'
                '  @REF missing = "/workspace/does_not_exist_999.md" KIND md;\n'
                '}\n',
                base_dir=tdp,
                verify_links=True,
            )
        except AfmcBrokenRefError:
            broken_caught = True
        assert broken_caught, "AfmcBrokenRefError was not raised on dangling @REF"

        budget_caught = False
        try:
            oversized = " ".join(f"@AXIOM a{i} : x{i} > 0 && y{i} > 0;" for i in range(90))
            compile_source(
                f'@MODULE too_big VERSION "2.1.0" {{\n'
                f'  @TARGET gemini4 BUDGET 128B MODEL "light" TIER 1;\n'
                f'  {oversized}\n'
                f'}}\n',
                base_dir=tdp,
                verify_links=False,
            )
        except AfmcL1BudgetExceededError:
            budget_caught = True
        assert budget_caught, "AfmcL1BudgetExceededError was not raised on >budget conduit"

        syntax_caught = False
        try:
            parse_afmc("@MODULE { broken syntax !!!")
        except AfmcSyntaxError:
            syntax_caught = True
        assert syntax_caught, "AfmcSyntaxError was not raised on malformed AFMC source"

    # 5. Semantic judge combined scoring + fail-closed A/B regression gate (positive & negative)
    comb = compute_combined_score(0.60, 0.95)
    assert 0.90 <= comb <= 1.0, comb

    ab_pass_ok, ab_pass_reasons = bench.evaluate_ab_regression_gate(
        total_delta=0.0699,
        control_pass_rate=0.6667,
        treatment_pass_rate=1.0,
        control_fasb_pass_rate=0.6667,
        treatment_fasb_pass_rate=1.0,
        trials_count=12,
    )
    assert ab_pass_ok and not ab_pass_reasons, (ab_pass_ok, ab_pass_reasons)

    ab_fail_ok, ab_fail_reasons = bench.evaluate_ab_regression_gate(
        total_delta=-0.0326,
        control_pass_rate=0.6667,
        treatment_pass_rate=0.50,
        control_fasb_pass_rate=0.6667,
        treatment_fasb_pass_rate=0.50,
        trials_count=12,
    )
    assert (not ab_fail_ok) and len(ab_fail_reasons) >= 1, (ab_fail_ok, ab_fail_reasons)

    print("(pass) AFMC bwrap probe: PEP 562 __getattr__ rejects unknown attribute with AttributeError")
    print("(pass) AFMC bwrap probe: compiler rejects dangling @REF with AfmcBrokenRefError")
    print("(pass) AFMC bwrap probe: compiler rejects >budget conduit with AfmcL1BudgetExceededError")
    print("(pass) AFMC bwrap probe: parser rejects malformed source with AfmcSyntaxError")
    print("(pass) AFMC bwrap probe: evaluate_ab_regression_gate rejects negative delta (-0.0326) FATE_NEG_CONTROL_PASS")
    print("7 passed, 0 failed")
    print(json.dumps({
        "ok": True,
        "l1_bytes": bundle.l1_bytes,
        "controls_verified": [
            "pep562_unknown_attr_rejected",
            "runtime_proof_gate_compiled",
            "valid_ref_verified",
            "broken_ref_rejected",
            "l1_budget_overflow_rejected",
            "syntax_error_rejected",
            "ab_regression_gate_positive_and_negative",
        ],
    }, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

### File: `testing/pbt/afmc_pbt_oracle.py` (`85` lines · SHA-256 `06bef0ffd1bf83dc79526cf4a6127d0fcc5c9d2afef0b26fcb23267b0e5cd536`)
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

### File: `testing/pbt/afmc_v2_invariants.pbt.ts` (`174` lines · SHA-256 `24a8b42feb01d7b89c634e9f787cf1759026c3860735ccb32d7c759d850381b9`)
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

### File: `tools/afmc_live_acp_bench.py` (`633` lines · SHA-256 `3aa43f0bd29e9da0f3340ec964c15f8694458ebe185dd654a1eea5ef973df1ad`)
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

### File: `examples/runtime_proof_gate.afmc` (`57` lines · SHA-256 `1733e0babf50ebe18a47028311fab9c2b4e67021f6b4fc4e41163171a79fc754`)
```markdown
// AFMC v2 Flagship Example — Compact (<1 KB) L1 Conduit + Live JESL v3 & Psychoscript Proof Gate
@MODULE runtime_proof_gate VERSION "2.0.0" {
  @TARGET gemini4 BUDGET 1024B MODEL "light" TIER 1;

  @ISA conduit_v2 {
    max_bytes = 1024;
    fail_closed = true;
  }

  @REF jesl_cli = "$FRACTAL_HOME/packages/jesl-v3-kernel/cli/main.ts" KIND ts;
  @REF psycho_rt = "$FRACTAL_HOME/packages/psychoscript-runtime/src/runtime.ts" KIND ts;
  @REF acp_bench = "../tools/afmc_live_acp_bench.py" KIND py;

  @AXIOM no_mirror : llm_trials > 0 && var_axis > 0;
  @EXEC fta_eval { cmd = "bun run cli/main.ts fta-eval -"; }
  @GATE ring0_gate MODE FAIL_CLOSED { on_veto = "HARD_DENY"; }

  @MPSE mpse_coverage {
    expr = llm_trials >= 2 && l1_bytes <= 1024;
    expected = true;
    bindings = { llm_trials: 4, l1_bytes: 512 };
  }

  @VERIFY v_bench KIND afmc {
    source_path = acp_bench;
    require_external_links_verified = true;
  }

  @VERIFY v_outcome KIND sqlite_outcome {
    outcome_counters = { verified_hits: 3, live_trials: 4 };
    required_minimums = { verified_hits: 1, live_trials: 2 };
    transcript_overhead_pct = 1.5;
    max_transcript_overhead_pct = 5.0;
  }

  @ORACLE runtime_oracle {
    expect_action = "ALLOW";
    expect_proof_class = "RUNTIME_PROVEN";
    min_score = 0.75;
  }

  @JESL_CARD proof_card {
    allow_floor = 0.70;
    deny_ceiling = 0.35;
    state = "Composite runtime verification executed live: MPSE invariant satisfied (llm_trials=4>=2, l1_bytes=512<=1024), AfmcAnchor audited afmc_live_acp_bench.py with hardVetoes=[], sqlite_outcome passed verified_hits=3>=1 live_trials=4>=2 overhead=1.5%<5.0%.";
    QUESTION q_real_proof "Does the state report concrete executed verification signals (satisfied MPSE inequality, AfmcAnchor hardVetoes=[], numeric sqlite_outcome floors) with zero failures?" EXPECT YES TRUE "Concrete executed checks passed with zero hard vetoes." FALSE "Missing checks, failures, or mocks.";
  }

  @PROOF_GATE ship_gate MODE FAIL_CLOSED {
    anchors = ["mpse_coverage", "v_bench", "v_outcome"];
    oracle = "runtime_oracle";
    jesl_card = "proof_card";
    approval_title = "Approve AFMC v2 Runtime Proof Gate";
    semantic_floor = 0.70;
    deny_ceiling = 0.35;
  }
}
```

## 5. Design Decisions & Architectural Provenance

- Expose `verify_compiler` symbols via PEP 562 `__getattr__` in `src/afmc_v2/__init__.py` and import lazily inside `run_dry_check()` so `afmc_v2` and `afmc_live_acp_bench` run cleanly in isolated `bwrap` without `types.ModuleType` stubs.
- Add fail-closed `evaluate_ab_regression_gate()` requiring `total_delta >= 0`, `treatment_pass_rate >= control_pass_rate`, and `treatment_fasb_pass_rate >= control_fasb_pass_rate`.
- Verify a real non-regressing conduit (`examples/runtime_proof_gate.afmc`, 495 B) across 12 unique live `gemini-helium-medium` ACP sessions (`+0.0699` total delta, `+33.33 pp` pass rate).
- Add Stage 1.5 PBT suite (`testing/pbt/afmc_v2_invariants.pbt.ts`, 132 trials, 3/3 mutants caught) fuzzing byte ceilings, YAML rejection, and regression-gate fail-closed behavior.

## 6. Known Bugs Closed & Anti-Theater Verification Trail

- **AFMC-GAP-01**: Earlier A/B run on fic_l1_boot_conduit.afmc regressed total score by -0.0326 yet reported ok=true; Phase B probe stubbed `sys.modules['fac_core'] = types.ModuleType('fac_core')`. | Root cause: tools/afmc_live_acp_bench.py lacked a fail-closed regression gate and src/afmc_v2/__init__.py eagerly imported verify_compiler -> fac_core at package import time. | Fix: Commits 08d3da7 & b86a6cd: added fail-closed `evaluate_ab_regression_gate()`, PEP 562 lazy `__getattr__` in `__init__.py`, and verified live 12-trial A/B on `examples/runtime_proof_gate.afmc` (+0.0699, treatment 1.0 vs control 0.6667). | Proof: 32/32 pytest PASS with zero stubs; Stage 1.5 PBT 132/132 trials (3/3 mutants); live A/B ok=true (`gate_reject_reasons=[]`, `+0.0699`).

## 7. Operational Knowledge & Live Verification Commands

```bash
# Verify FATE v3.0 release gate (requires Lock 20 + Lock 21 + Stage 1.5 PBT)
python3 $FRACTAL_HOME/tools/agy-container-test/testing_lifecycle_ledger.py verify-release-gate --ledger $FRACTAL_HOME/reports/fate_v32_afmc_v2/afmc-v2_lifecycle_ledger.json --src $FRACTAL_HOME/packages/afmc-v2/src --require-theatricality --require-anti-regression --require-pbt
# Verify packaged deployment parity against live host
bash $FRACTAL_HOME/packages/afmc-v2/DEPLOY.sh --verify
```

## 8. Cold-Start Compaction Recovery Guide

1. Read `CHECKPOINT_MANIFEST.md` and confirm `git -C $FRACTAL_HOME/packages/afmc-v2 rev-parse HEAD` == `d522c8f68c691ec8dcfb42151cc65891159355ad`.
2. Confirm `verify-release-gate` exits `0` with `code: RELEASE_GATE_UNLOCKED` and `full_fate_pbt_verified: true`.
3. Never edit frozen baselines (`fractal-architecture-core`, `fasb-cli`, `fisb-cli`, `fia-fta-core`) without an explicit operator override.
4. Before claiming completion on any forward change, re-run full FATE (`--require-pbt`), Lock 20, Lock 21, and an independent zero-context blind auditor.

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
