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


def test_compile_conduit_and_deep_ref_all_22_certified_cards(tmp_path: Path) -> None:
    assert FIC_CONDUIT.is_file()
    bundle = compile_file(FIC_CONDUIT, verify_links=True)
    assert 0 < bundle.l1_bytes <= 950
    assert bundle.budget_cap_bytes == 950
    assert "[FIC-V2-L1|AFMC2.1|CAP=950B]" in bundle.l1_conduit
    assert "AX-01..15" in bundle.l1_conduit
    assert "EP-01..07" in bundle.l1_conduit
    assert bundle.links is not None
    assert len(bundle.links.deep_ref_cards) == 22
    assert len(bundle.links.approved_mailbox_cards) == 0

    # Regression pin: approved_mailbox verification resolves canon cards & fails closed on missing cards
    import shutil
    from afmc_v2.grammar import AfmcBrokenRefError
    from afmc_v2.link_verifier import DEFAULT_KNOWLEDGE_GRAPHS_DIR, verify_refs
    from afmc_v2.parser import parse_afmc

    canon_fic_root = DEFAULT_KNOWLEDGE_GRAPHS_DIR / "Fractal_Intelligence_Core"
    canon_card = canon_fic_root / "cards" / "fic-ax-01-parent-container-gpu-inpainting.md"
    if canon_card.is_file():
        kg_parent = canon_fic_root.parent
        real_card = canon_card
    else:
        kg_parent = tmp_path / "kg"
        cards_dir = kg_parent / "Fractal_Intelligence_Core" / "cards"
        cards_dir.mkdir(parents=True)
        real_card = cards_dir / "fic-ax-01-parent-container-gpu-inpainting.md"
        real_card.write_text("# FIC AX-01 portable fixture\n", encoding="utf-8")
    staged_approved = tmp_path / "approved_mailbox"
    staged_approved.mkdir(parents=True)
    shutil.copy2(real_card, staged_approved / real_card.name)
    mb_src = f"""
@MODULE mailbox_pin VERSION "2.1.0" {{
  @CONDUIT c1 CAP 950B {{
    solve = "parent_before_leaf";
  }}
  @DEEP_REF Fractal_Intelligence_Core VIA au_read_card {{
    cards = ["fic-ax-01-parent-container-gpu-inpainting"];
    approved_cards = ["{real_card.name}"];
  }}
}}
"""
    mb_links = verify_refs(
        parse_afmc(mb_src),
        base_dir=tmp_path,
        kg_root=kg_parent,
        approved_root=staged_approved,
    )
    assert len(mb_links.deep_ref_cards) == 1
    assert len(mb_links.approved_mailbox_cards) == 1
    missing_mb_src = mb_src.replace(real_card.name, "nonexistent-approved-card.md")
    with pytest.raises(AfmcBrokenRefError):
        verify_refs(
            parse_afmc(missing_mb_src),
            base_dir=tmp_path,
            kg_root=kg_parent,
            approved_root=staged_approved,
        )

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
    assert payload["deep_ref_cards_verified"] == 22
    assert payload["approved_mailbox_cards_verified"] == 0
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
    assert any(m.startswith("NDJSON_PROTOCOL_CORRUPT:") for m in s2.close_errors)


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




