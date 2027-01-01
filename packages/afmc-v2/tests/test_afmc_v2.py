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
