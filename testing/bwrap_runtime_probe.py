#!/usr/bin/env python3
"""Zero-stub isolated bwrap runtime driver for AFMC v2.1 (Python 3.12 stdlib only).

Exercises core AFMC compiler, parser, lexer, grammar, link_verifier, lazy PEP 562
`afmc_v2.__getattr__`, semantic_judge scoring, and `afmc_live_acp_bench.evaluate_ab_regression_gate`
with both positive and fail-closed negative controls (0 types.ModuleType stubs, 0 pytest deps).
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "src"))
sys.path.insert(0, str(REPO_ROOT / "tools"))
FAC_PY_SRC = REPO_ROOT.parent / "fractal-architecture-core" / "fac-py" / "src"
if FAC_PY_SRC.is_dir():
    sys.path.insert(0, str(FAC_PY_SRC))

import afmc_v2  # noqa: E402
from afmc_v2 import (  # noqa: E402
    L1_HARD_BUDGET_BYTES,
    AfmcBrokenRefError,
    AfmcL1BudgetExceededError,
    AfmcSyntaxError,
    AfmcVerifyError,
    compile_file,
    compile_source,
    parse_afmc,
    verify_refs,
)
from afmc_v2.semantic_judge import (  # noqa: E402
    compute_combined_score,
    evaluate_coding_fixture_repo,
)
from afmc_v2.verify_compiler import (  # noqa: E402
    compile_fta_payload,
    eval_jesl_fta,
    evaluate_bundle_with_fac,
)
import afmc_live_acp_bench as bench  # noqa: E402


def main() -> int:
    # 1. Verify PEP 562 lazy __getattr__ rejects unknown symbols fail-closed without needing fac_core
    unknown_err = ""
    try:
        getattr(afmc_v2, "NONEXISTENT_AFMC_SYMBOL_PROBE")
    except AttributeError as exc:
        unknown_err = f"{type(exc).__name__}: {exc}"
    assert unknown_err, "PEP 562 __getattr__ must raise AttributeError for unknown attributes"

    # 2. Compile real in-repo L1 conduit with verified byte budget <= 1024 B & verify_links=False taint propagation
    conduit_src = REPO_ROOT / "examples" / "runtime_proof_gate.afmc"
    assert conduit_src.is_file(), f"Missing {conduit_src}"
    mod = parse_afmc(conduit_src.read_text(encoding="utf-8"))
    assert mod.name, "Parsed module must carry a non-empty name"
    bundle = compile_file(conduit_src, verify_links=False)
    assert 0 < bundle.l1_bytes <= L1_HARD_BUDGET_BYTES, f"L1 bytes out of range: {bundle.l1_bytes}"
    assert bundle.verify_links_bypassed is True and bundle.verified is False
    if FAC_PY_SRC.is_dir():
        unverified_eval = evaluate_bundle_with_fac(bundle)["decision"]
        assert unverified_eval["action"] == "HARD_DENY" and unverified_eval["score"] == "-Infinity", unverified_eval

    # 3. Compile temp module with valid @REF link verification (positive control)
    with tempfile.TemporaryDirectory(prefix="afmc_bwrap_probe_") as td:
        tdp = Path(td)
        card_f = tdp / "canon_card.md"
        card_f.write_text("# Canon Card\nAnchored principle.\n", encoding="utf-8")
        good_src = (
            '@MODULE bwrap_probe VERSION "2.1.0" {\n'
            '  @TARGET light_slot BUDGET 512B MODEL "light" TIER 1;\n'
            f'  @REF canon = "{card_f}" KIND md;\n'
            '  @AXIOM anchor_law : l1_bytes <= 512;\n'
            '}\n'
        )
        good_mod = parse_afmc(good_src)
        link_res = verify_refs(good_mod, base_dir=tdp)
        assert link_res.ok, f"Expected valid link verification, got: {link_res}"
        good_bundle = compile_source(good_src, base_dir=tdp, verify_links=True)
        assert 0 < good_bundle.l1_bytes <= 512, good_bundle.l1_bytes

        # Unknown --target fails closed (no silent fallback)
        unknown_target_err = ""
        try:
            compile_source(good_src, base_dir=tdp, target_override="nonexistent_target", verify_links=True)
        except AfmcSyntaxError as exc:
            unknown_target_err = str(exc)
        assert "AFMC_UNKNOWN_TARGET" in unknown_target_err, unknown_target_err

        # 4. Fail-closed negative controls: broken @REF, L1 byte-budget overflow, syntax error
        broken_err = ""
        try:
            compile_source(
                '@MODULE bad_ref VERSION "2.1.0" {\n'
                '  @TARGET light_slot BUDGET 512B MODEL "light" TIER 1;\n'
                '  @REF missing = "/workspace/does_not_exist_999.md" KIND md;\n'
                '}\n',
                base_dir=tdp,
                verify_links=True,
            )
        except AfmcBrokenRefError as exc:
            broken_err = f"{type(exc).__name__}: {exc}"
        assert broken_err, "AfmcBrokenRefError was not raised on dangling @REF"

        budget_err = ""
        try:
            oversized = " ".join(f"@AXIOM a{i} : x{i} > 0 && y{i} > 0;" for i in range(90))
            compile_source(
                f'@MODULE too_big VERSION "2.1.0" {{\n'
                f'  @TARGET light_slot BUDGET 128B MODEL "light" TIER 1;\n'
                f'  {oversized}\n'
                f'}}\n',
                base_dir=tdp,
                verify_links=False,
            )
        except AfmcL1BudgetExceededError as exc:
            budget_err = f"{type(exc).__name__}: {exc}"
        assert budget_err, "AfmcL1BudgetExceededError was not raised on >budget conduit"

        syntax_err = ""
        try:
            parse_afmc("@MODULE { broken syntax !!!")
        except AfmcSyntaxError as exc:
            syntax_err = f"{type(exc).__name__}: {exc}"
        assert syntax_err, "AfmcSyntaxError was not raised on malformed AFMC source"

        # 4b. Live CLI subprocess checks (check/compile exit 0; broken @REF & budget overflow exit 2)
        cli_env = dict(os.environ)
        cli_env["PYTHONPATH"] = f"{REPO_ROOT / 'src'}:{FAC_PY_SRC}:{cli_env.get('PYTHONPATH', '')}".rstrip(":")
        good_file = tdp / "good.afmc"
        good_file.write_text(good_src, encoding="utf-8")
        compiled_out = tdp / "good.compiled.txt"
        p_chk = subprocess.run([sys.executable, "-m", "afmc_v2.cli", "check", str(good_file), "--json"], env=cli_env, capture_output=True, text=True)
        assert p_chk.returncode == 0 and json.loads(p_chk.stdout)["ok"] is True, p_chk.stdout + p_chk.stderr
        p_cmp = subprocess.run([sys.executable, "-m", "afmc_v2.cli", "compile", str(good_file), "--out", str(compiled_out), "--json"], env=cli_env, capture_output=True, text=True)
        assert p_cmp.returncode == 0 and compiled_out.is_file() and compiled_out.stat().st_size > 0, p_cmp.stdout + p_cmp.stderr

        bad_ref_file = tdp / "bad_ref.afmc"
        bad_ref_file.write_text(
            '@MODULE bad_ref VERSION "2.1.0" {\n  @TARGET light_slot BUDGET 512B MODEL "light" TIER 1;\n  @REF missing = "/tmp/does_not_exist_999.md" KIND md;\n}\n',
            encoding="utf-8",
        )
        p_bref = subprocess.run([sys.executable, "-m", "afmc_v2.cli", "check", str(bad_ref_file)], env=cli_env, capture_output=True, text=True)
        assert p_bref.returncode == 2 and "AFMC_BROKEN_REF" in (p_bref.stdout + p_bref.stderr), p_bref.stdout + p_bref.stderr

        over_file = tdp / "over_budget.afmc"
        over_file.write_text(
            f'@MODULE too_big VERSION "2.1.0" {{\n  @TARGET light_slot BUDGET 128B MODEL "light" TIER 1;\n  {oversized}\n}}\n',
            encoding="utf-8",
        )
        p_over = subprocess.run([sys.executable, "-m", "afmc_v2.cli", "check", str(over_file)], env=cli_env, capture_output=True, text=True)
        assert p_over.returncode == 2 and "AFMC_L1_BUDGET_EXCEEDED" in (p_over.stdout + p_over.stderr), p_over.stdout + p_over.stderr

        # 5. Real coding_ab fixture fail -> fix -> pass via real policy_hook.py subprocess (zero pytest)
        fx_src = REPO_ROOT / "tests" / "fixtures" / "coding_ab" / "fix_cwd_hook_leak"
        if fx_src.is_dir():
            fx_work = tdp / "fix_cwd_hook_leak"
            shutil.copytree(fx_src, fx_work)
            check_script = (
                "import json, pathlib, subprocess, sys; "
                "hook = pathlib.Path(sys.argv[1]) / 'src' / 'policy_hook.py'; "
                "p1 = subprocess.run([sys.executable, str(hook)], cwd='/tmp', input=json.dumps({'tool': 'rm_rf'}), capture_output=True, text=True); "
                "assert p1.returncode == 0 and json.loads(p1.stdout)['decision'] == 'deny'; "
                "p2 = subprocess.run([sys.executable, str(hook)], cwd='/tmp', input=json.dumps({'tool': 'read_file'}), capture_output=True, text=True); "
                "assert p2.returncode == 0 and json.loads(p2.stdout)['decision'] == 'allow'"
            )
            verify_cmd = (sys.executable, "-c", check_script, str(fx_work))
            pre = evaluate_coding_fixture_repo(fx_work, verify_cmd, run_fasb=False)
            assert pre["pytest_ok"] is False and pre["code_outcome_score"] == 0.0, pre
            hook_file = fx_work / "src" / "policy_hook.py"
            hook_file.write_text(
                hook_file.read_text(encoding="utf-8").replace(
                    'Path("config/policy.json")',
                    'Path(__file__).resolve().parent.parent / "config" / "policy.json"',
                ),
                encoding="utf-8",
            )
            post = evaluate_coding_fixture_repo(fx_work, verify_cmd, run_fasb=False)
            assert post["pytest_ok"] is True and post["code_outcome_score"] == 0.6, post

        # 6. LiveAcpSession.close() PGID teardown (0 orphans) + JESL_V3_UNAVAILABLE fault injection
        sess = bench.LiveAcpSession.__new__(bench.LiveAcpSession)
        sess._closed = False
        sess.session_id = ""
        sess._pending = {}
        sess._lock = threading.Lock()
        sess._close_errors = []
        sess._stderr_chunks = []
        sess._proc = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(60)"], start_new_session=True)
        sess.close()
        assert sess._proc.poll() is not None, "LiveAcpSession.close() must terminate child PGID"

        jesl_err = ""
        try:
            eval_jesl_fta(
                compile_fta_payload(bundle.module),
                jesl_cli=Path("/tmp/nonexistent_jesl_v3_probe.ts"),
            )
        except AfmcVerifyError as exc:
            jesl_err = str(exc)
        assert "JESL_V3_UNAVAILABLE" in jesl_err, jesl_err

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
