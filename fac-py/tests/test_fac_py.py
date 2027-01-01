"""Comprehensive unit & fault-injection test suite for fac-py (`fac_core`)."""

from __future__ import annotations

import copy
import json
import math
from pathlib import Path

import pytest

from fac_core import (
    DEFAULT_ARCHETYPES_PATH,
    DEFAULT_WEIGHTS_PATH,
    AnchorFactor,
    BmtcaMatcher,
    CauchyFactorGraph,
    DagEdge,
    DecisionMatrix,
    DecisionMatrixInput,
    DegenerateAxisVarianceError,
    DualPolarityField,
    FacDatasetShaMismatchError,
    FacPlaneTensor4x6,
    FacWeightsCorruptError,
    FcpDag,
    FcpDagCycleError,
    FtaKernelError,
    IntervalTree,
    PairwiseFactor,
    PolarityForce,
    StratifiedTensor,
    TensorCell,
    UnanchoredFactorGraphError,
    ViterbiStep,
    assert_axis_variance,
    audit_diff,
    audit_source,
    audit_ts_source,
    canonical_json,
    compute_axis_stats,
    compute_dataset_sha256,
    decode_wire_score,
    encode_wire_score,
    evaluate_decision_matrix,
    evaluate_dual_polarity_field,
    match_archetypes,
    solve_cauchy_factor_graph,
    solve_viterbi_2best,
    validate_mpse_card,
)


def test_stratified_tensor_valid_mask_no_synthetic_infill() -> None:
    cells = [
        TensorCell("P0", "f0", 0.2, True, "ast"),
        TensorCell("P0", "f1", 0.8, True, "ast"),
        TensorCell("P0", "f2", 0.0, False, "missing"),
        TensorCell("UNIFORM", "f0", 0.5, True, "u1"),
        TensorCell("UNIFORM", "f1", 0.5, True, "u2"),
        TensorCell("EMPTY", "f0", 0.9, False, "masked"),
    ]
    tensor = StratifiedTensor(["P0", "UNIFORM", "EMPTY"], ["f0", "f1", "f2"], cells)
    assert tensor.get_value("P0", "f2") is None
    assert tensor.get_value("P0", "missing") is None
    stats_p0 = compute_axis_stats(tensor, "P0")
    assert stats_p0.valid_count == 2
    assert stats_p0.total_count == 3
    assert abs(stats_p0.mean - 0.5) < 1e-12
    assert abs(stats_p0.variance - 0.09) < 1e-12

    with pytest.raises(DegenerateAxisVarianceError) as exc_info:
        assert_axis_variance(tensor, required_spread_axes=["P0", "UNIFORM"], eps=1e-6)
    assert exc_info.value.code == "DEGENERATE_AXIS_VARIANCE"


def test_fac_plane_tensor_4x6_missing_plane_mask() -> None:
    raw = [
        [0.1, 0.2, 0.3, 0.4, 0.5, 0.6],
        [0.0, 0.1, 0.2, 0.3, 0.4, 0.5],
        [0.2, 0.4, 0.6, 0.8, 0.1, 0.3],
        [None, None, None, None, None, None],
    ]
    ft = FacPlaneTensor4x6.from_raw(raw)
    assert ft.active_planes() == [0, 1, 2]
    assert all(not b for b in ft.valid_mask[3])
    st = ft.to_stratified_tensor()
    assert compute_axis_stats(st, "semantica_cot_psychology").valid_count == 0


def test_cauchy_factor_graph_irls_and_unanchored_guard() -> None:
    anchors = [AnchorFactor(0, 10.0, 10.0), AnchorFactor(3, 19.5, 6.0)]
    edges = [
        PairwiseFactor(0, 1, 5.0, 5.0),
        PairwiseFactor(1, 2, -2.0, 5.0),
        PairwiseFactor(2, 3, 6.5, 4.0),
    ]
    sol = CauchyFactorGraph.solve(4, anchors, edges)
    assert len(sol) == 4
    assert abs(sol[0] - 10.0) < 0.1
    assert abs(sol[1] - 15.0) < 0.1
    assert abs(sol[2] - 13.0) < 0.1

    # Adversarial outlier-first equal-weight edge regression (escapes single-BFS local minimum)
    sol_outlier = CauchyFactorGraph.solve(
        4,
        [AnchorFactor(0, 1.08572, 10.0), AnchorFactor(3, 1.09772, 8.0)],
        [
            PairwiseFactor(0, 2, 50.0, 6.0),
            PairwiseFactor(0, 1, 0.004, 6.0),
            PairwiseFactor(1, 2, 0.004, 6.0),
            PairwiseFactor(2, 3, 0.004, 6.0),
        ],
        scale_c=0.002,
    )
    for got, exp in zip(sol_outlier, [1.08572, 1.08972, 1.09372, 1.09772]):
        assert abs(got - exp) < 1e-6, f"Outlier pulled Cauchy node: got={sol_outlier}"

    with pytest.raises(UnanchoredFactorGraphError) as exc_info:
        solve_cauchy_factor_graph(
            4,
            [AnchorFactor(0, 1.0, 1.0)],
            [PairwiseFactor(0, 1, 1.0, 1.0), PairwiseFactor(2, 3, 1.0, 1.0)],
        )
    assert exc_info.value.code == "UNANCHORED_FACTOR_GRAPH"


def test_interval_tree_overlap_queries() -> None:
    tree = IntervalTree([(0.1, 0.5, "a"), (0.4, 0.9, "b"), (1.0, 2.0, "c")])
    assert len(tree) == 3
    p_hits = {iv.value for iv in tree.query(0.45)}
    assert p_hits == {"a", "b"}
    r_hits = {iv.value for iv in tree.query(0.5, 1.0)}
    assert r_hits == {"b"}
    with pytest.raises(FtaKernelError):
        tree.insert(1.0, 1.0, "bad")


def test_decision_matrix_neg_inf_dominance_and_dual_polarity() -> None:
    tensor = StratifiedTensor(
        ["SIG"],
        ["s1", "s2"],
        [TensorCell("SIG", "s1", 0.95, True, "live"), TensorCell("SIG", "s2", 0.85, True, "live")],
    )
    dm = DecisionMatrix()
    allow = dm.evaluate("RUNTIME_PROVEN", [], tensor, semantic_score=0.92)
    assert allow.action == "ALLOW"
    assert allow.score > 0.85

    veto = dm.evaluate("RUNTIME_PROVEN", ["SELF_MIRROR_THEATER"], tensor, semantic_score=0.999)
    assert veto.action == "HARD_DENY"
    assert veto.score == -math.inf
    assert veto.to_wire_dict()["score"] == "-Infinity"
    assert decode_wire_score(encode_wire_score(-math.inf)) == -math.inf

    empty = StratifiedTensor(["SIG"], ["s1"], [TensorCell("SIG", "s1", 1.0, False, "masked")])
    empty_res = evaluate_decision_matrix(DecisionMatrixInput("RUNTIME_PROVEN", [], empty, semantic_score=0.99))
    assert empty_res.action == "HARD_DENY"
    assert empty_res.codes == ("POSITIVE_CONTROL_ZERO",)

    pol = DualPolarityField.score(
        [
            PolarityForce("anchor", 1, 2.0, 0.9),
            PolarityForce("repel", -1, 3.0, 1.0),
        ]
    )
    assert pol.dominant_polarity == -1
    assert abs(pol.net_field - (-1.2)) < 1e-12


def test_viterbi_2best_barrier_mask() -> None:
    steps = [
        ViterbiStep("s0", ("A", "B"), {"A": 2.0, "B": 1.0}),
        ViterbiStep("s1", ("A", "B"), {"A": -math.inf, "B": 2.5}),
    ]
    res = solve_viterbi_2best(steps, lambda u, v: 0.5 if u == v else 0.0)
    assert res.primary.path == ("A", "B")
    assert res.runner_up is not None and res.runner_up.path == ("B", "B")
    assert abs(res.margin - 0.5) < 1e-12


def test_anti_lobotomy_catches_all_4_bypass_classes() -> None:
    bad_py = """
def bypass_solver(x):
    if True:
        return 1 + 1

def test_fake():
    assert 1 == 1
    evaluate_decision_matrix(None)
"""
    rep = audit_source(bad_py, filename="bad.py")
    assert not rep.passed
    classes = {f.bypass_class for f in rep.findings}
    assert {"CONSTANT_RETURN", "TAUTOLOGICAL_ASSERTION", "UNTESTED_INFLUENCE_H1"} <= classes

    diff = """--- a/guard.py
+++ b/guard.py
@@ -1,4 +1,3 @@
 def gate(ok):
     if not ok:
-        raise RuntimeError("blocked")
+        pass
"""
    diff_rep = audit_diff(diff)
    assert not diff_rep.passed
    assert diff_rep.findings[0].bypass_class == "FAIL_CLOSED_GUARD_DELETION"

    ts_bad = """
export function fakeScore(x: number): number {
  return 0.99;
}
expect(true).toBe(true)
evaluateDecisionMatrix(inp);
"""
    ts_rep = audit_ts_source(ts_bad, filename="bad.ts")
    assert not ts_rep.passed
    assert len(ts_rep.findings) == 3


def test_fcp_dag_kahn_cycle_and_3hop_blast() -> None:
    dag = FcpDag(
        nodes=["L0_wire", "L1_tensor", "L2_matrix", "L3_matcher", "L4_cli", "ORPHAN_dead"],
        edges=[
            DagEdge("L0_wire", "L1_tensor"),
            DagEdge("L1_tensor", "L2_matrix"),
            DagEdge("L2_matrix", "L3_matcher"),
            DagEdge("L3_matcher", "L4_cli"),
        ],
        entrypoints=["L0_wire"],
    )
    blast = dag.propagate_blast(["L0_wire"], max_hops=3)
    assert blast.h1 == ("L1_tensor",)
    assert blast.h2 == ("L2_matrix",)
    assert blast.h3 == ("L3_matcher",)
    assert blast.total_impacted == 3
    assert blast.orphan_nodes == ("ORPHAN_dead",)

    cyclic = FcpDag(["A", "B", "C"], [("A", "B"), ("B", "C"), ("C", "A")])
    with pytest.raises(FcpDagCycleError) as exc_info:
        cyclic.topological_sort()
    assert exc_info.value.code == "FAC_DAG_CYCLE"
    assert set(exc_info.value.cycle_nodes) == {"A", "B", "C"}


def test_bmtca_matcher_calibration_missing_plane_and_fault_guards() -> None:
    dataset = json.loads(DEFAULT_ARCHETYPES_PATH.read_text(encoding="utf-8"))
    weights = json.loads(DEFAULT_WEIGHTS_PATH.read_text(encoding="utf-8"))
    assert weights["dims"]["total_params"] == 272
    assert compute_dataset_sha256(dataset) == dataset["dataset_sha256"]

    # Clean fractal repo -> low match probability
    clean_mat = [[0.02] * 6 for _ in range(4)]
    clean_mask = [[True] * 6 for _ in range(4)]
    clean_res = match_archetypes(clean_mat, clean_mask)
    assert clean_res.max_risk < 0.05

    # FAC-AX-03 cosplay with missing Plane 3 (absent transcript) still fires >= 0.95!
    cosplay_mat = copy.deepcopy(dataset["archetypes"][2]["matrix"])
    no_p3_mask = [[True] * 6, [True] * 6, [True] * 6, [False] * 6]
    cosplay_res = match_archetypes(cosplay_mat, no_p3_mask)
    assert cosplay_res.active_planes == (0, 1, 2)
    assert cosplay_res.probabilities["FAC-AX-03"] >= 0.95

    # Fault 1: Tampered dataset SHA -> FAC_DATASET_SHA_MISMATCH
    bad_ds = copy.deepcopy(dataset)
    bad_ds["archetypes"][0]["matrix"][0][0] = 0.999
    with pytest.raises(FacDatasetShaMismatchError) as sha_exc:
        BmtcaMatcher.from_dicts(bad_ds, weights)
    assert sha_exc.value.code == "FAC_DATASET_SHA_MISMATCH"

    # Fault 2: NaN / non-finite weight -> FAC_WEIGHTS_CORRUPT
    bad_wt = copy.deepcopy(weights)
    bad_wt["bias"][0] = float("nan")
    with pytest.raises(FacWeightsCorruptError) as wt_exc:
        BmtcaMatcher.from_dicts(dataset, bad_wt)
    assert wt_exc.value.code == "FAC_WEIGHTS_CORRUPT"

    # Fault 3: All planes masked false -> DEGENERATE_AXIS_VARIANCE
    matcher = BmtcaMatcher.from_files()
    with pytest.raises(FtaKernelError) as mask_exc:
        matcher.match(clean_mat, [[False] * 6 for _ in range(4)])
    assert mask_exc.value.code == "DEGENERATE_AXIS_VARIANCE"


def test_mpse_validator_g1_to_g5() -> None:
    meta = {
        "type": "fac-axiom",
        "id": "FAC-AX-99",
        "name": "Test ValidMask Invariant",
        "weight_tier": "W5",
        "importance_weight": "100",
        "relevance_score": "1.00",
        "memory_layer": "subconscious_ssd",
        "fcp_axis": "L1.ValidMask",
        "jesl_guard": "DEGENERATE_AXIS_VARIANCE",
        "csa_ref": "fac-py/src/fac_core/tensor.py",
        "tldr": "Missing cells stay masked false and never default to 0.0.",
        "impulse_root_cured": "Silent zero infill",
        "anchor": "fac-py/src/fac_core/tensor.py:1",
    }
    good_lines = [
        "# FAC-AX-99 · ValidMask Law",
        "",
        "```",
        "┌──────────────────────────┐    ┌──────────────────────────┐",
        "│ BROKEN: missing -> 0.0   │───►│ CANON: valid = false     │",
        "└──────────────────────────┘    └──────────────────────────┘",
        "```",
        "",
        "## Mechanical Law",
        "$$\\forall c \\in \\mathcal{T}: \\text{missing}(c) \\implies \\mathcal{M}(c) = 0 \\land \\text{Var}(T) > 10^{-6}$$",
        "",
        "## Failure Counterexample",
        "Passing `[0.0, 0.0]` with `valid=True` fails `assert_axis_variance` -> `exit 2` (`HARD_DENY`).",
    ]
    while len(good_lines) < 85:
        good_lines.append(f"- Invariant note line {len(good_lines)} preserving Var > 1e-6.")

    good_res = validate_mpse_card("\n".join(good_lines), filename="FAC-AX-99.md", is_raw_text=True, metadata=meta)
    assert good_res.passed, good_res.errors

    yaml_res = validate_mpse_card(
        "\n".join(["---", 'id: "FAC-AX-99"', "---", *good_lines]),
        filename="FAC-AX-99.md",
        is_raw_text=True,
        metadata=meta,
    )
    assert not yaml_res.passed
    assert any("YAML_FORBIDDEN" in e for e in yaml_res.errors)

    bad_res = validate_mpse_card("# Short prose only\nNo math.\n+---+ slop +---+\n", filename="BAD.md", is_raw_text=True)
    assert not bad_res.passed
    assert any("MPSE_CARD_DENSITY_OUT_OF_RANGE" in e for e in bad_res.errors)
    assert any("MPSE_CARD_NO_FORMAL_EQUATION" in e for e in bad_res.errors)
    assert any("MPSE_CARD_SCHEMA_INCOMPLETE" in e for e in bad_res.errors)
    assert any("MPSE_CARD_SCHEMATIC_INVALID" in e for e in bad_res.errors)
    assert any("MPSE_CARD_UNFALSIFIABLE" in e for e in bad_res.errors)
    assert canonical_json({"b": 1.0, "a": 0.0}) == '{"a":0,"b":1}'


def test_rb01_to_rb04_hardening() -> None:
    t_ok = StratifiedTensor(
        axes=["a"],
        scales=["s1", "s2"],
        cells=[
            TensorCell(axis="a", scale="s1", value=0.85, valid=True, source="test"),
            TensorCell(axis="a", scale="s2", value=0.95, valid=True, source="test"),
        ],
    )
    nan_bounds = evaluate_decision_matrix(
        DecisionMatrixInput(
            proof_class="RUNTIME_PROVEN",
            hard_vetoes=(),
            tensor=t_ok,
            semantic_score=0.0,
            semantic_floor=float("nan"),
            deny_ceiling=float("nan"),
        )
    )
    assert nan_bounds.action == "HARD_DENY"
    assert math.isinf(nan_bounds.score) and nan_bounds.score < 0
    assert "INVALID_DECISION_BOUNDS" in nan_bounds.reason

    inv_bounds = evaluate_decision_matrix(
        DecisionMatrixInput(
            proof_class="RUNTIME_PROVEN",
            hard_vetoes=(),
            tensor=t_ok,
            semantic_score=0.5,
            semantic_floor=0.3,
            deny_ceiling=0.7,
        )
    )
    assert inv_bounds.action == "HARD_DENY"

    with pytest.raises(ValueError, match="FAC_CAUCHY_NON_FINITE_INPUT"):
        CauchyFactorGraph.solve(
            2,
            [AnchorFactor(node=0, target=float("nan"), weight=1.0)],
            [PairwiseFactor(i=0, j=1, delta=1.0, weight=1.0)],
        )
    with pytest.raises(ValueError, match="FAC_CAUCHY_NON_FINITE_INPUT"):
        CauchyFactorGraph.solve(
            2,
            [AnchorFactor(node=0, target=1.0, weight=-1.0)],
            [PairwiseFactor(i=0, j=1, delta=1.0, weight=1.0)],
        )

    with pytest.raises(FtaKernelError, match="FAC_PLANE_COUNT_MISMATCH"):
        FacPlaneTensor4x6.from_raw([[0.1] * 6] * 4, None, planes=("only_one",))

    empty_t = StratifiedTensor(axes=[], scales=[], cells=[])
    with pytest.raises(FtaKernelError, match="FAC_EMPTY_TENSOR_AXES"):
        assert_axis_variance(empty_t)


def test_stream_watchdog_cursorless_heartbeat_stall_parity() -> None:
    import sys

    from fac_core.stream_watchdog import (
        PyStreamWatchdog,
        PyStreamWatchdogError,
        run_watched_ndjson_subprocess,
    )

    wd: PyStreamWatchdog[int] = PyStreamWatchdog(idle_sec=5.0, max_repeated_cursor=12)
    for _ in range(12):
        wd.bump(stage="scan", cursor=None, event_type="heartbeat")
    wd.bump(stage="scan", cursor=None, event_type="heartbeat")
    with pytest.raises(PyStreamWatchdogError) as exc_info:
        wd.wait_for_result()
    assert exc_info.value.code == "PY_STREAM_PROGRESS_STALL"
    assert "STREAM_PROGRESS_STALL" in str(exc_info.value)
    assert exc_info.value.detail["cursor"] == "__NO_CURSOR__"
    assert exc_info.value.detail["repeats"] == 13

    # End-to-end NDJSON subprocess with 13 cursorless heartbeat frames.
    child_cmd = [
        sys.executable,
        "-u",
        "-c",
        (
            "import json, time\n"
            "for _ in range(13):\n"
            "  print(json.dumps({'schema':'fractal.stream.v1','type':'heartbeat',"
            "'tsMs':int(time.time()*1000),'stage':'beat','payload':{}}), flush=True)\n"
            "time.sleep(5)\n"
        ),
    ]
    with pytest.raises(PyStreamWatchdogError) as sub_exc:
        run_watched_ndjson_subprocess(child_cmd, idle_sec=5.0, max_repeated_cursor=12, term_grace_sec=1.0)
    assert sub_exc.value.code == "PY_STREAM_PROGRESS_STALL"
    assert sub_exc.value.detail["cursor"] == "__NO_CURSOR__"
    assert sub_exc.value.detail["repeats"] == 13

    # Advancing non-heartbeat frames without cursor must NOT trip progress stall.
    wd_ok: PyStreamWatchdog[str] = PyStreamWatchdog(idle_sec=5.0, max_repeated_cursor=12)
    for _ in range(20):
        wd_ok.bump(stage="scan", cursor=None, event_type="chunk")
    wd_ok.complete("ok")
    assert wd_ok.wait_for_result() == "ok"
