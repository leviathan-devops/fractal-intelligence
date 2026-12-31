"""Comprehensive unit, adversarial, and live-bridge tests for fia_fta_core."""

from __future__ import annotations

import math
import time
from pathlib import Path

import pytest

from fia_fta_core import (
    HARD_VETO_CODES,
    AnchorFactor,
    DecisionMatrix,
    DecisionMatrixInput,
    DegenerateAxisVarianceError,
    Interval,
    IntervalTree,
    JeslBridgeError,
    PairwiseFactor,
    PolarityForce,
    StratifiedTensor,
    TensorCell,
    UnanchoredFactorGraphError,
    ViterbiStep,
    assert_axis_variance,
    audit_diff,
    audit_file,
    audit_source,
    compute_axis_stats,
    evaluate_decision_matrix,
    evaluate_dual_polarity_field,
    fta_eval,
    make_stratified_tensor,
    solve_cauchy_factor_graph,
    solve_viterbi_2best,
    transform_gateway_anchor,
)


def test_stratified_tensor_valid_mask_no_synthetic_infill() -> None:
    tensor = StratifiedTensor(
        axes=["PRESSURE", "LATENCY"],
        scales=["z1", "z2", "z3"],
        cells=[
            TensorCell(axis="PRESSURE", scale="z1", value=0.2, valid=True, source="s1"),
            TensorCell(axis="PRESSURE", scale="z2", value=0.8, valid=True, source="s2"),
            TensorCell(axis="PRESSURE", scale="z3", value=0.0, valid=False, source="missing"),
            TensorCell(axis="LATENCY", scale="z1", value=math.nan, valid=True, source="nan-masked"),
            TensorCell(axis="LATENCY", scale="z2", value=0.5, valid=True, source="s3"),
        ],
    )
    assert tensor.valid_mask == (True, True, False, False, True)
    assert tensor.get_value("PRESSURE", "z3") is None
    assert tensor.get_value("LATENCY", "z1") is None
    assert tensor.get_value("LATENCY", "z3") is None  # missing != 0

    p_stats = compute_axis_stats(tensor, "PRESSURE")
    assert p_stats.valid_count == 2
    assert p_stats.total_count == 3
    assert p_stats.mean == pytest.approx(0.5, abs=1e-9)
    assert p_stats.variance == pytest.approx(0.09, abs=1e-9)

    l_stats = compute_axis_stats(tensor, "LATENCY")
    assert l_stats.valid_count == 1
    assert l_stats.mean == pytest.approx(0.5, abs=1e-9)

    # Explicit valid_mask length mismatch must fail loudly.
    with pytest.raises(ValueError, match="valid_mask length"):
        StratifiedTensor(
            axes=["A"],
            scales=["s1"],
            cells=[TensorCell("A", "s1", 1.0, True, "x")],
            valid_mask=[True, False],
        )


def test_assert_axis_variance_catches_uniform_and_empty_axes() -> None:
    uniform = make_stratified_tensor(
        ["PRESSURE"],
        ["z1", "z2", "z3"],
        [
            TensorCell("PRESSURE", "z1", 0.45, True, "s1"),
            TensorCell("PRESSURE", "z2", 0.45, True, "s2"),
            TensorCell("PRESSURE", "z3", 0.45, True, "s3"),
        ],
    )
    with pytest.raises(DegenerateAxisVarianceError) as exc_info:
        uniform.assert_axis_variance(eps=1e-6)
    assert exc_info.value.code == "DEGENERATE_AXIS_VARIANCE"

    all_masked_false = make_stratified_tensor(
        ["PRESSURE"],
        ["z1", "z2"],
        [
            TensorCell("PRESSURE", "z1", 0.1, False, "s1"),
            TensorCell("PRESSURE", "z2", 0.9, False, "s2"),
        ],
    )
    with pytest.raises(DegenerateAxisVarianceError) as exc_empty:
        assert_axis_variance(all_masked_false, ["PRESSURE"], eps=1e-6)
    assert exc_empty.value.code == "DEGENERATE_AXIS_VARIANCE"

    healthy = make_stratified_tensor(
        ["PRESSURE"],
        ["z1", "z2", "z3"],
        [
            TensorCell("PRESSURE", "z1", 0.2, True, "s1"),
            TensorCell("PRESSURE", "z2", 0.8, True, "s2"),
            TensorCell("PRESSURE", "z3", 0.0, False, "masked"),
        ],
    )
    stats = assert_axis_variance(healthy, ["PRESSURE"], eps=1e-6)
    assert len(stats) == 1
    assert stats[0].variance > 1e-6


def test_interval_tree_half_open_precision_and_ologn_scaling() -> None:
    tree = IntervalTree(
        [
            (0.0, 0.1, "bucket-0"),
            (0.1, 0.2, "bucket-1"),
            (0.2, 0.3, "bucket-2"),
            (0.0, 0.1 + 0.2, "span-0-3"),
        ]
    )
    # Half-open [0.0, 0.1) excludes 0.1; [0.1, 0.2) includes 0.1.
    at_01 = sorted(iv.value for iv in tree.query(0.1))
    assert at_01 == ["bucket-1", "span-0-3"]

    # IEEE-754 0.1 + 0.2 == 0.30000000000000004 must NOT leak into [0.3, 0.4).
    at_03_04 = tree.query(0.3, 0.4)
    assert at_03_04 == []

    # Half-open range [0.05, 0.15) overlaps bucket-0, bucket-1, and span-0-3.
    range_hits = sorted(iv.value for iv in tree.query(0.05, 0.15))
    assert range_hits == ["bucket-0", "bucket-1", "span-0-3"]

    with pytest.raises(ValueError, match="low < high"):
        tree.insert(0.5, 0.5, "empty")

    # Sorted 5000-interval stress test proving AVL O(log n + k), not O(N^2).
    big_tree = IntervalTree()
    t0 = time.perf_counter()
    for i in range(5000):
        lo = round(i * 0.1, 1)
        hi = round((i + 1) * 0.1, 1)
        big_tree.insert(lo, hi, i)
    for i in range(5000):
        hits = big_tree.query(round(i * 0.1 + 0.05, 2))
        assert len(hits) == 1
        assert hits[0].value == i
    elapsed = time.perf_counter() - t0
    assert elapsed < 1.5, f"IntervalTree degraded beyond O(log n + k): {elapsed:.3f}s"


def test_cauchy_factor_graph_anchor_invariant_and_outlier_rejection() -> None:
    with pytest.raises(UnanchoredFactorGraphError) as exc_info:
        solve_cauchy_factor_graph(
            node_count=4,
            anchors=[AnchorFactor(0, 10.0, 1.0)],
            edges=[
                PairwiseFactor(0, 1, 2.0, 1.0),
                PairwiseFactor(2, 3, 1.0, 1.0),  # component {2,3} has 0 anchors
            ],
        )
    assert exc_info.value.code == "UNANCHORED_FACTOR_GRAPH"

    # Weight <= 0 does not count as a hard anchor.
    with pytest.raises(UnanchoredFactorGraphError):
        solve_cauchy_factor_graph(
            node_count=2,
            anchors=[AnchorFactor(0, 5.0, 0.0)],
            edges=[PairwiseFactor(0, 1, 1.0, 1.0)],
        )

    # Consistent chain + gross outlier edge: Cauchy IRLS must resist outlier.
    sol = solve_cauchy_factor_graph(
        node_count=3,
        anchors=[
            AnchorFactor(0, 10.0, 20.0),
            AnchorFactor(2, 13.0, 20.0),
        ],
        edges=[
            PairwiseFactor(0, 1, 5.0, 10.0),
            PairwiseFactor(1, 2, -2.0, 10.0),
            PairwiseFactor(0, 1, 500.0, 1.0),  # gross outlier
        ],
        scale_c=1.0,
        max_iter=80,
        tol=1e-7,
    )
    assert sol[0] == pytest.approx(10.0, abs=1e-2)
    assert sol[1] == pytest.approx(15.0, abs=0.1)
    assert sol[2] == pytest.approx(13.0, abs=1e-2)


def test_viterbi_2best_and_dual_polarity_field() -> None:
    vit = solve_viterbi_2best(
        steps=[
            ViterbiStep("s0", ("A", "B"), {"A": 2.0, "B": 1.0}),
            ViterbiStep("s1", ("A", "B"), {"A": -math.inf, "B": 3.0}),
        ],
        transition_fn=lambda u, v: 0.5 if u == v else 0.0,
    )
    assert vit.primary.path == ("A", "B")
    assert vit.primary.score == pytest.approx(5.0, abs=1e-9)
    assert vit.runner_up is not None
    assert vit.runner_up.path == ("B", "B")
    assert vit.runner_up.score == pytest.approx(4.5, abs=1e-9)
    assert vit.margin == pytest.approx(0.5, abs=1e-9)

    blocked = solve_viterbi_2best(
        steps=[
            ViterbiStep("s0", ("A",), {"A": 1.0}),
            ViterbiStep("s1", ("B",), {"B": -math.inf}),
        ],
        transition_fn=lambda _u, _v: 0.0,
    )
    assert blocked.primary.score == -math.inf
    assert blocked.runner_up is None

    pol = evaluate_dual_polarity_field(
        [
            PolarityForce("anchor1", 1, 2.0, 0.9),
            PolarityForce("repel1", -1, 3.0, 1.0),
        ]
    )
    assert pol.anchor_energy == pytest.approx(1.8, abs=1e-9)
    assert pol.repulsion_energy == pytest.approx(3.0, abs=1e-9)
    assert pol.net_field == pytest.approx(-1.2, abs=1e-9)
    assert pol.dominant_polarity == -1


def test_decision_matrix_all_12_hard_vetoes_and_semantic_regimes() -> None:
    assert len(HARD_VETO_CODES) == 12
    healthy_tensor = make_stratified_tensor(
        ["SIG"],
        ["s1"],
        [TensorCell("SIG", "s1", 0.95, True, "probe")],
    )
    dm = DecisionMatrix(semantic_floor=0.75, deny_ceiling=0.35)

    for code in HARD_VETO_CODES:
        cell = dm.evaluate("RUNTIME_PROVEN", [code], healthy_tensor, semantic_score=0.99)
        assert cell.action == "HARD_DENY"
        assert cell.score == -math.inf
        assert code in cell.codes

    # Empty valid_mask tensor must HARD_DENY with POSITIVE_CONTROL_ZERO.
    empty_tensor = make_stratified_tensor(
        ["SIG"],
        ["s1"],
        [TensorCell("SIG", "s1", 0.99, False, "masked")],
    )
    res_empty = evaluate_decision_matrix(
        DecisionMatrixInput("RUNTIME_PROVEN", [], empty_tensor, semantic_score=0.99)
    )
    assert res_empty.action == "HARD_DENY"
    assert res_empty.score == -math.inf
    assert res_empty.codes == ("POSITIVE_CONTROL_ZERO",)

    # ALLOW, ESCALATE, HARD_DENY semantic thresholds.
    assert dm.evaluate("RUNTIME_PROVEN", [], healthy_tensor, semantic_score=0.85).action == "ALLOW"
    assert dm.evaluate("RUNTIME_PROVEN", [], healthy_tensor, semantic_score=0.55).action == "ESCALATE"
    denied = dm.evaluate("RUNTIME_PROVEN", [], healthy_tensor, semantic_score=0.35)
    assert denied.action == "HARD_DENY"
    assert denied.score == -math.inf


def test_anti_lobotomy_closes_blackhat_evasions_and_query_fp() -> None:
    evasion_src = """
def arith_const(x):
    return 1 + 1

def if_true_wrap(x):
    if True:
        return {"ok": True}

def test_len_tautology():
    assert len([1, 2]) == 2

def benign_db(db):
    db.query("SELECT 1")
    return db
"""
    rep = audit_source(evasion_src, "evasion.py")
    syms = {f.symbol for f in rep.findings}
    assert "arith_const" in syms
    assert "if_true_wrap" in syms
    assert "assert" in syms
    assert "*.query" not in syms  # generic db.query must NOT false-positive

    neg_inf_diff = """--- a/gate.py
+++ b/gate.py
@@ -1,3 +1,3 @@
 def score_gate(veto):
-    score = -float('inf')
+    score = 0.0
     return score
"""
    from fia_fta_core.anti_lobotomy import detect_guard_deletions

    diff_findings = detect_guard_deletions(neg_inf_diff)
    assert any(f.symbol == "score_neg_inf" for f in diff_findings)


def test_anti_lobotomy_closes_all_4_bypass_classes() -> None:
    # (a) Trivial constant-return bodies in production functions.
    const_src = """
def f0(): return 0
def f1(x): return 1
def f2(): return "ok"
def f3(a, b): return True
def f4(): return False
def f5(): return None
def f6(): return []
def f7(): return {}
def f8(): return {"ok": True}
def f9(x):
    _ = x
    return {"status": "ok"}

def real_fn(x):
    if x > 0:
        return True
    return False
"""
    rep_a = audit_source(const_src, "prod.py")
    assert not rep_a.passed
    flagged_syms = {f.symbol for f in rep_a.findings}
    assert flagged_syms == {f"f{i}" for i in range(10)}
    assert "real_fn" not in flagged_syms

    # (b) Tautological test assertions + negative controls.
    taut_src = """
def test_bad():
    assert True
    assert 1
    assert not False
    assert 1 == 1
    assert "x" == "x"
    assert res == res

def test_good(val):
    assert val == 42
    assert val > 0
    if val < 0:
        assert False, "negative impossible"
"""
    rep_b = audit_source(taut_src, "test_sample.py", check_constant_returns=False)
    assert not rep_b.passed
    assert len(rep_b.findings) == 6
    assert all(f.bypass_class == "TAUTOLOGICAL_ASSERTION" for f in rep_b.findings)

    # (c) Deletion of fail-closed guards in unified diffs.
    bad_diff = """--- a/src/gate.py
+++ b/src/gate.py
@@ -10,12 +10,12 @@ def check(ok, score):
     if not ok:
-        raise ValueError("invalid")
-        return False
-        sys.exit(1)
-        verdict = "DENY"
-        score = float("-inf")
-        action = "HARD_DENY"
+        verdict = "ALLOW"
+        score = 1.0
+        action = "ALLOW"
+        return True
     return True
"""
    rep_c = audit_diff(bad_diff)
    assert not rep_c.passed
    assert {f.symbol for f in rep_c.findings} == {
        "raise",
        "return_false",
        "sys_exit",
        "verdict_deny",
        "score_neg_inf",
        "action_hard_deny",
    }

    # Negative control: moving/refining a raise guard preserves fail-closed semantics.
    clean_diff = """--- a/src/gate.py
+++ b/src/gate.py
@@ -10,3 +10,3 @@ def check(ok):
     if not ok:
-        raise ValueError("old msg")
+        raise FtaKernelError("SCHEMA_MISMATCH", "new msg")
"""
    assert audit_diff(clean_diff).passed

    # (d) UNTESTED_INFLUENCE_H1 detector + negative controls.
    h1_src = """
def bad_pipeline(tree, anchors, edges, inp, forces, steps, anchor, spec):
    tree.query(0.1, 0.2)
    IntervalTree.query(tree, 0.1, 0.2)
    solve_cauchy_factor_graph(2, anchors, edges)
    evaluate_decision_matrix(inp)
    evaluate_dual_polarity_field(forces)
    solve_viterbi_2best(steps, lambda a, b: 0.0)
    transform_gateway_anchor(anchor)
    fta_eval(spec)

def good_pipeline(tree, anchors, edges, inp, forces, steps, anchor, spec):
    hits = tree.query(0.1, 0.2)
    sol = solve_cauchy_factor_graph(2, anchors, edges)
    cell = evaluate_decision_matrix(inp)
    pol = evaluate_dual_polarity_field(forces)
    vit = solve_viterbi_2best(steps, lambda a, b: 0.0)
    sig = transform_gateway_anchor(anchor)
    res = fta_eval(spec)
    with pytest.raises(ValueError):
        solve_cauchy_factor_graph(2, [], edges)
    return (hits, sol, cell, pol, vit, sig, res)
"""
    rep_d = audit_source(h1_src, "h1_check.py")
    assert not rep_d.passed
    assert len(rep_d.findings) == 8
    assert all(f.veto_code == "UNTESTED_INFLUENCE_H1" for f in rep_d.findings)

    # Dogfood check: all production files in src/fia_fta_core/ must pass our own auditor.
    pkg_dir = Path(__file__).resolve().parents[1] / "src" / "fia_fta_core"
    for py_file in sorted(pkg_dir.glob("*.py")):
        self_rep = audit_file(py_file)
        assert self_rep.passed, f"Self-audit failed for {py_file}: {self_rep.findings}"


def test_jesl_bridge_live_and_fail_closed(monkeypatch: pytest.MonkeyPatch) -> None:
    # Fail-closed when JESL_V3_CLI_PATH points to missing file.
    monkeypatch.setenv("JESL_V3_CLI_PATH", "/nonexistent/jesl/cli/main.ts")
    with pytest.raises(JeslBridgeError, match="does not exist"):
        fta_eval({"anchor": {"kind": "stdout", "id": "x", "exitCode": 0, "stdout": "ok"}})

    monkeypatch.delenv("JESL_V3_CLI_PATH", raising=False)

    # Live positive control through bun CLI (`fta-eval -`).
    pos_res = fta_eval(
        {
            "anchor": {
                "kind": "mpse",
                "id": "py-bridge-pos",
                "expr": {
                    "_tag": "gte",
                    "left": {"_tag": "var", "name": "cards"},
                    "right": {"_tag": "literal", "value": 5},
                },
                "expected": True,
                "bindings": {"cards": 6},
            }
        }
    )
    assert pos_res.ok is True
    assert pos_res.action == "ALLOW"
    assert pos_res.proof_class == "RUNTIME_PROVEN"
    assert pos_res.score == pytest.approx(1.0, abs=1e-6)
    assert pos_res.exit_code == 0

    # Live negative control (`sqlite_outcome` with ROW_AS_PROOF + LOCK18 + H1).
    neg_sig = transform_gateway_anchor(
        {
            "kind": "sqlite_outcome",
            "id": "py-bridge-neg",
            "outcomeCounters": {"cards": 0},
            "requiredMinimums": {"cards": 5},
            "transcriptOverheadPct": 48.0,
            "maxTranscriptOverheadPct": 5.0,
            "existenceOnlyAssertion": True,
            "ignoredReturnCalls": ["IntervalTree.query"],
        }
    )
    assert neg_sig.proof_class == "EXERCISED_EMPTY"
    assert set(neg_sig.hard_vetoes) >= {
        "ROW_AS_PROOF",
        "EXERCISED_EMPTY",
        "LOCK18_OVERHEAD_BREACH",
        "UNTESTED_INFLUENCE_H1",
    }


def test_fac_core_reexports_and_single_cell_variance_guard() -> None:
    import fac_core

    assert DecisionMatrix is fac_core.DecisionMatrix
    from fia_fta_core import CauchyFactorGraph

    assert CauchyFactorGraph is fac_core.CauchyFactorGraph

    single_cell = make_stratified_tensor(
        ["SIG"],
        ["s1"],
        [TensorCell("SIG", "s1", 0.9, True, "probe")],
    )
    with pytest.raises(DegenerateAxisVarianceError) as exc_info:
        assert_axis_variance(single_cell, ["SIG"], eps=1e-6)
    assert exc_info.value.code == "DEGENERATE_AXIS_VARIANCE"


def test_anti_lobotomy_catches_assert_deletion_and_comparator_weakening() -> None:
    lobotomy_diff = """--- a/src/kernel.py
+++ b/src/kernel.py
@@ -10,5 +10,4 @@ def check_variance(var, eps):
-    assert var > eps
-    if var > eps:
+    if var >= eps:
         return True
"""
    rep = audit_diff(lobotomy_diff)
    assert not rep.passed
    syms = {f.symbol for f in rep.findings}
    assert "assert_guard" in syms
    assert "comparator_weakened" in syms

    # Negative control: replacing an assert with another strict assert passes.
    clean_assert_diff = """--- a/src/kernel.py
+++ b/src/kernel.py
@@ -10,2 +10,2 @@ def check_variance(var, eps):
-    assert var > 0.0
+    assert var > eps
"""
    assert audit_diff(clean_assert_diff).passed

    # Strict '<' -> '<=' weakening is caught even when '<>', '<<', '<-', or '->' appear in the same hunk.
    lt_mask_diff = """--- a/src/kernel.py
+++ b/src/kernel.py
@@ -20,2 +20,2 @@ def check_upper(err, tol):
-    if err < tol:
+    if err <= tol and a <> b and (x << 1) and f(x) -> int:
"""
    lt_rep = audit_diff(lt_mask_diff)
    assert not lt_rep.passed
    assert any(f.symbol == "comparator_weakened" for f in lt_rep.findings)

    # Multi-hunk independence: strengthening in Hunk 2 cannot mask weakening in Hunk 1.
    multi_hunk_diff = """--- a/src/kernel.py
+++ b/src/kernel.py
@@ -10,2 +10,2 @@ def check_a(a, b):
-    if a < b:
+    if a <= b:
@@ -40,2 +40,2 @@ def check_b(c, d):
-    if c >= d:
+    if c > d:
"""
    mh_rep = audit_diff(multi_hunk_diff)
    assert not mh_rep.passed
    assert len([f for f in mh_rep.findings if f.symbol == "comparator_weakened"]) == 1

    # Same-hunk cross-direction independence: '>' strengthening cannot mask '<' weakening.
    same_hunk_diff = """--- a/src/kernel.py
+++ b/src/kernel.py
@@ -10,4 +10,4 @@ def check_both(a, b, c, d):
-    if a < b:
+    if a <= b:
-    if c >= d:
+    if c > d:
"""
    sh_rep = audit_diff(same_hunk_diff)
    assert not sh_rep.passed
    assert len([f for f in sh_rep.findings if f.symbol == "comparator_weakened"]) == 1

    # Non-comparison tokens ('<=', '<<', '->', '<>', '<-') must not match strict comparator regexes.
    from fia_fta_core.anti_lobotomy import _STRICT_GT_RE, _STRICT_LT_RE

    for non_strict in ("a <= b", "a << b", "a -> b", "a <> b", "a <- b", "a >= b", "a >> b", "a != b", "a == b"):
        assert _STRICT_GT_RE.findall(non_strict) == [], f"false > match on {non_strict!r}"
        assert _STRICT_LT_RE.findall(non_strict) == [], f"false < match on {non_strict!r}"
    assert _STRICT_LT_RE.findall("a < b") == ["<"]
    assert _STRICT_LT_RE.findall("a<-1") == ["<"]
    assert _STRICT_GT_RE.findall("a > b") == [">"]

    # AST-only tautology check: inline comments and string literals mentioning "or True" MUST NOT false-positive,
    # while genuine Python boolean disjunctions (`if a > 0 or True:`) MUST be flagged.
    benign_comment_diff = """--- a/src/policy.py
+++ b/src/policy.py
@@ -1,2 +1,4 @@ def check(a):
-    return a > 0
+    w = get_w()  # flag or True fallback
+    msg = "use x or True"
+    return a > 0
"""
    benign_rep = audit_diff(benign_comment_diff)
    assert benign_rep.passed, f"false positive on comment/string 'or True': {benign_rep.findings}"

    real_disj_diff = """--- a/src/policy.py
+++ b/src/policy.py
@@ -1,2 +1,2 @@ def check(a):
-    if a > 0:
+    if a > 0 or True:
"""
    real_disj_rep = audit_diff(real_disj_diff)
    assert not real_disj_rep.passed
    assert any(f.rule_id == "ANTI_LOBOTOMY_TAUTOLOGY_ASSERT" for f in real_disj_rep.findings)


def test_cli_live_subcommands_happy_and_fail_closed() -> None:
    import json
    import os
    import subprocess
    import sys

    repo_root = Path(__file__).resolve().parents[1]
    env = dict(os.environ)
    env["PYTHONPATH"] = str(repo_root / "src")

    def run_cli(args: list[str], stdin_obj: dict | str | None = None) -> tuple[int, dict]:
        stdin_text = (
            stdin_obj
            if isinstance(stdin_obj, str)
            else (json.dumps(stdin_obj) if stdin_obj is not None else None)
        )
        proc = subprocess.run(
            [sys.executable, "-m", "fia_fta_core", *args],
            input=stdin_text,
            cwd=str(repo_root),
            env=env,
            text=True,
            capture_output=True,
            timeout=20.0,
            check=False,
        )
        return proc.returncode, json.loads(proc.stdout)

    rc, out = run_cli(
        ["tensor-check", "-"],
        {
            "axes": ["SIG"],
            "scales": ["s1", "s2"],
            "cells": [
                {"axis": "SIG", "scale": "s1", "value": 0.2, "valid": True, "source": "a"},
                {"axis": "SIG", "scale": "s2", "value": 0.8, "valid": True, "source": "b"},
            ],
        },
    )
    assert rc == 0 and out["ok"] is True

    rc_bad, out_bad = run_cli(
        ["tensor-check", "-"],
        {
            "axes": ["SIG"],
            "scales": ["s1", "s2"],
            "cells": [
                {"axis": "SIG", "scale": "s1", "value": 0.5, "valid": True, "source": "a"},
                {"axis": "SIG", "scale": "s2", "value": 0.5, "valid": True, "source": "b"},
            ],
        },
    )
    assert rc_bad == 2 and out_bad["error"] == "DEGENERATE_AXIS_VARIANCE"

    rc_dm, out_dm = run_cli(
        ["matrix-eval", "-"],
        {
            "proof_class": "RUNTIME_PROVEN",
            "hard_vetoes": [],
            "semantic_score": 0.9,
            "tensor": {
                "axes": ["SIG"],
                "scales": ["s1"],
                "cells": [{"axis": "SIG", "scale": "s1", "value": 0.9, "valid": True, "source": "a"}],
            },
        },
    )
    assert rc_dm == 0 and out_dm["action"] == "ALLOW"

    rc_dm_veto, out_dm_veto = run_cli(
        ["matrix-eval", "-"],
        {
            "proof_class": "RUNTIME_PROVEN",
            "hard_vetoes": ["SELF_MIRROR_THEATER"],
            "semantic_score": 0.99,
            "tensor": {
                "axes": ["SIG"],
                "scales": ["s1"],
                "cells": [{"axis": "SIG", "scale": "s1", "value": 0.9, "valid": True, "source": "a"}],
            },
        },
    )
    assert rc_dm_veto == 2 and out_dm_veto["score"] == "-Infinity"

    rc_vit, out_vit = run_cli(
        ["viterbi-solve", "-"],
        {
            "steps": [
                {"step_id": "s0", "states": ["A", "B"], "emission": {"A": 2.0, "B": 1.0}},
                {"step_id": "s1", "states": ["A", "B"], "emission": {"A": "-Infinity", "B": 3.0}},
            ]
        },
    )
    assert rc_vit == 0 and out_vit["primary"]["path"] == ["A", "B"]

    rc_cau, out_cau = run_cli(
        ["cauchy-solve", "-"],
        {
            "node_count": 2,
            "anchors": [{"node": 0, "target": 10.0, "weight": 10.0}],
            "edges": [{"i": 0, "j": 1, "delta": 2.0, "weight": 10.0}],
        },
    )
    assert rc_cau == 0 and out_cau["solution"][1] == pytest.approx(12.0, abs=1e-4)

    rc_cau_bad, out_cau_bad = run_cli(
        ["cauchy-solve", "-"],
        {
            "node_count": 2,
            "anchors": [],
            "edges": [{"i": 0, "j": 1, "delta": 2.0, "weight": 10.0}],
        },
    )
    assert rc_cau_bad == 2 and out_cau_bad["error"] == "UNANCHORED_FACTOR_GRAPH"

    rc_al, out_al = run_cli(["anti-lobotomy", str(repo_root / "src" / "fia_fta_core" / "cli.py")])
    assert rc_al == 0 and out_al["passed"] is True

    rc_al_diff, out_al_diff = run_cli(
        ["anti-lobotomy", "-", "--diff"],
        "--- a/x.py\n+++ b/x.py\n@@ -1,2 +1,1 @@\n-    assert ok\n+    pass\n",
    )
    assert rc_al_diff == 2 and out_al_diff["passed"] is False

    rc_jesl, out_jesl = run_cli(
        ["jesl-eval", "-"],
        {
            "anchor": {
                "kind": "mpse",
                "id": "cli-pos",
                "expr": {"_tag": "gte", "left": {"_tag": "var", "name": "n"}, "right": {"_tag": "literal", "value": 1}},
                "expected": True,
                "bindings": {"n": 2},
            }
        },
    )
    assert rc_jesl == 0 and out_jesl["action"] == "ALLOW"


def test_c1_fail_closed_cli_unknown_spread_axis_and_interval_query() -> None:
    """Pin C1 fixes: malformed null tensor fails closed exit 2, unknown spread axis fails, IntervalTree.query rejects low>=high."""
    import json
    import os
    import subprocess
    import sys
    from pathlib import Path

    repo_root = Path(__file__).resolve().parent.parent
    cli_env = dict(os.environ)
    cli_env["PYTHONPATH"] = f"{repo_root / 'src'}:{repo_root.parent / 'fractal-architecture-core' / 'fac-py' / 'src'}"
    proc = subprocess.run(
        [sys.executable, "-m", "fia_fta_core", "tensor-check", "-"],
        input=json.dumps({"tensor": None}),
        cwd=str(repo_root),
        env=cli_env,
        capture_output=True,
        text=True,
    )
    assert proc.returncode == 2
    err_doc = json.loads(proc.stdout)
    assert err_doc["schema"] == "fia_fta_core.cli_receipt.v1"
    assert err_doc["ok"] is False

    t = make_stratified_tensor(
        ["SIG"],
        ["s0", "s1"],
        [TensorCell("SIG", "s0", 0.2, True, "a"), TensorCell("SIG", "s1", 0.9, True, "b")],
    )
    with pytest.raises(DegenerateAxisVarianceError):
        assert_axis_variance(t, required_spread_axes=["NONEXISTENT"])

    it = IntervalTree()
    it.insert(1.0, 5.0, "ok")
    assert len(it.query(2.0, 3.0)) == 1
    with pytest.raises(ValueError):
        it.query(5.0, 1.0)
    with pytest.raises(ValueError):
        it.query(2.0, 2.0)


def test_c1_r2_tautology_assert_masked_comparator_and_oob_cauchy_cli() -> None:
    """Pin C1 R2 fixes: assert True replacement, masked comparator weakening, and out-of-range Cauchy CLI exit 2."""
    import json
    import os
    import subprocess
    import sys
    from pathlib import Path
    from fia_fta_core.anti_lobotomy import audit_diff

    taut_diff = "--- a/g.py\n+++ b/g.py\n@@ -1,2 +1,2 @@\n-    assert var > eps\n+    assert True\n"
    rep_t = audit_diff(taut_diff)
    assert rep_t.passed is False
    assert any(f.symbol in ("assert_guard", "tautological_assert") for f in rep_t.findings)

    or_true_diff = "--- a/g.py\n+++ b/g.py\n@@ -1,2 +1,2 @@\n-    assert var > eps\n+    assert var > eps or True\n"
    rep_or = audit_diff(or_true_diff)
    assert rep_or.passed is False
    assert any(f.symbol in ("assert_guard", "tautological_assert") for f in rep_or.findings)

    single_cell = StratifiedTensor(
        ["SIG"],
        ["s0", "s1"],
        [TensorCell("SIG", "s0", 0.5, True, "a"), TensorCell("SIG", "s1", 0.0, False, "m")],
    )
    with pytest.raises(DegenerateAxisVarianceError):
        single_cell.assert_axis_variance(required_spread_axes=["SIG"], eps=1e-6)

    masked_gt_diff = (
        "--- a/g.py\n+++ b/g.py\n@@ -1,2 +1,3 @@\n"
        "-    if a > b:\n"
        "+    if a >= b:\n"
        "+    if c > d:\n"
    )
    rep_m = audit_diff(masked_gt_diff)
    assert rep_m.passed is False
    assert any(f.symbol == "comparator_weakened" for f in rep_m.findings)

    unary_minus_lt_diff = "--- a/g.py\n+++ b/g.py\n@@ -1,2 +1,2 @@\n-    if a<- 1:\n+    if a<=- 1:\n"
    rep_um = audit_diff(unary_minus_lt_diff)
    assert rep_um.passed is False
    assert any(f.symbol == "comparator_weakened" for f in rep_um.findings)

    spaced_unary_lt_diff = "--- a/g.py\n+++ b/g.py\n@@ -1,2 +1,2 @@\n-    if a <- 1:\n+    if a <= -1:\n"
    rep_sum = audit_diff(spaced_unary_lt_diff)
    assert rep_sum.passed is False
    assert any(f.symbol == "comparator_weakened" for f in rep_sum.findings)

    repo_root = Path(__file__).resolve().parent.parent
    cli_env = dict(os.environ)
    cli_env["PYTHONPATH"] = f"{repo_root / 'src'}:{repo_root.parent / 'fractal-architecture-core' / 'fac-py' / 'src'}"
    proc = subprocess.run(
        [sys.executable, "-m", "fia_fta_core", "cauchy-solve", "-"],
        input=json.dumps({"node_count": 2, "anchors": [{"node": 9, "target": 1.0, "weight": 1.0}], "edges": []}),
        cwd=str(repo_root),
        env=cli_env,
        capture_output=True,
        text=True,
    )
    assert proc.returncode == 2
    err_doc = json.loads(proc.stdout)
    assert err_doc["schema"] == "fia_fta_core.cli_receipt.v1" and err_doc["ok"] is False

    # ESCALATE and HARD_DENY both exit 2 fail-closed (ok=False), strictly matching the spec's {0, 2} CLI contract
    esc_payload = {
        "proof_class": "RUNTIME_PROVEN",
        "hard_vetoes": [],
        "semantic_score": 0.65,
        "tensor": {
            "axes": ["SIG"],
            "scales": ["s0", "s1"],
            "cells": [
                {"axis": "SIG", "scale": "s0", "value": 0.4, "valid": True, "source": "a"},
                {"axis": "SIG", "scale": "s1", "value": 0.8, "valid": True, "source": "b"},
            ],
        },
    }
    proc_esc = subprocess.run(
        [sys.executable, "-m", "fia_fta_core", "matrix-eval", "-"],
        input=json.dumps(esc_payload),
        cwd=str(repo_root),
        env=cli_env,
        capture_output=True,
        text=True,
    )
    esc_doc = json.loads(proc_esc.stdout)
    assert proc_esc.returncode == 2 and esc_doc["action"] == "ESCALATE" and esc_doc["ok"] is False



