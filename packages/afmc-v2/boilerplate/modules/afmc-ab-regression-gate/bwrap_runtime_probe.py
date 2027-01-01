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
