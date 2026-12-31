#!/usr/bin/env python3
"""Persistent JSON oracle for fia-fta-core Stage 1.5 FATE PBT invariants (zero mocks)."""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

SRC_DIR = Path(__file__).resolve().parents[2] / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from fia_fta_core import (  # noqa: E402
    AnchorFactor,
    CauchyFactorGraph,
    DecisionMatrix,
    FtaKernelError,
    PairwiseFactor,
    StratifiedTensor,
    TensorCell,
    ViterbiStep,
    assert_axis_variance,
    audit_diff,
    solve_viterbi_2best,
)
from fia_fta_core.cli import main as cli_main  # noqa: E402
import io
import tempfile
from contextlib import redirect_stdout


def handle(req: dict) -> dict:
    op = req.get("op")
    if op == "anti_clone_and_veto":
        cval = float(req["constant_val"])
        veto = str(req["veto"])
        sem = float(req["sem"])
        good = StratifiedTensor(
            axes=["PRESSURE"],
            scales=["s0", "s1", "s2"],
            cells=[
                TensorCell("PRESSURE", "s0", 0.2, True, "p0"),
                TensorCell("PRESSURE", "s1", 0.6, True, "p1"),
                TensorCell("PRESSURE", "s2", 0.95, True, "p2"),
            ],
        )
        dm = DecisionMatrix()
        cell = dm.evaluate("RUNTIME_PROVEN", [veto], good, sem)
        cloned = StratifiedTensor(
            axes=["PRESSURE"],
            scales=["s0", "s1", "s2"],
            cells=[
                TensorCell("PRESSURE", "s0", cval, True, "c0"),
                TensorCell("PRESSURE", "s1", cval, True, "c1"),
                TensorCell("PRESSURE", "s2", cval, True, "c2"),
            ],
        )
        caught_clone = False
        try:
            assert_axis_variance(cloned, required_spread_axes=["PRESSURE"], eps=1e-6)
        except FtaKernelError as exc:
            caught_clone = "DEGENERATE_AXIS_VARIANCE" in str(exc) or exc.code == "DEGENERATE_AXIS_VARIANCE"
        return {
            "ok": True,
            "action": cell.action,
            "is_neg_inf": math.isinf(cell.score) and cell.score < 0,
            "caught_clone": caught_clone,
        }
    if op == "viterbi_2best":
        scores = [float(x) for x in req["scores"]]
        steps = [
            ViterbiStep(
                step_id=f"t{i}",
                states=("A", "B", "VETO"),
                emission={"A": s, "B": s - 0.35, "VETO": float("-inf")},
            )
            for i, s in enumerate(scores)
        ]
        res = solve_viterbi_2best(steps, transition_fn=lambda _a, _b: 0.0)
        has_veto_state = "VETO" in res.primary.path
        runner_score = res.runner_up.score if res.runner_up is not None else float("-inf")
        return {
            "ok": True,
            "primary_ge_runner": res.primary.score >= runner_score,
            "margin_non_neg": res.margin >= 0.0,
            "veto_excluded": not has_veto_state,
        }
    if op == "cauchy_anchor":
        a0 = float(req["a0"])
        a1 = float(req["a1"])
        sol = CauchyFactorGraph.solve(
            2,
            anchors=[
                AnchorFactor(node=0, target=a0, weight=2.0),
                AnchorFactor(node=1, target=a1, weight=2.0),
            ],
            edges=[PairwiseFactor(i=0, j=1, delta=0.0, weight=1.0)],
        )
        lo, hi = min(a0, a1) - 1e-4, max(a0, a1) + 1e-4
        bounded = all(lo <= float(v) <= hi for v in sol)
        # Verify actual Cauchy IRLS stationarity (gradient ~ 0) rather than just list length.
        x0, x1 = float(sol[0]), float(sol[1])
        c2 = 1.0  # default scale_c=1.0
        r0 = x0 - a0
        r1 = x1 - a1
        re = x1 - x0
        g0 = (2.0 * r0) / (1.0 + (r0 * r0) / c2) - (1.0 * re) / (1.0 + (re * re) / c2)
        g1 = (2.0 * r1) / (1.0 + (r1 * r1) / c2) + (1.0 * re) / (1.0 + (re * re) / c2)
        converged = len(sol) == 2 and all(math.isfinite(float(v)) for v in sol) and max(abs(g0), abs(g1)) < 1e-4
        return {"ok": True, "converged": converged, "bounded": bounded}
    if op == "anti_lobotomy_and_cli_fail_closed":
        var_name = str(req["var_name"])
        threshold = int(req["threshold"])
        oob_node = int(req["oob_node"])
        taut_diff = (
            "--- a/guard.py\n+++ b/guard.py\n@@ -1,3 +1,3 @@\n"
            f"-    assert {var_name} > {threshold}\n"
            f"+    assert {var_name} > {threshold} or True\n"
        )
        rep_taut = audit_diff(taut_diff)
        masked_cmp_diff = (
            "--- a/guard.py\n+++ b/guard.py\n@@ -1,4 +1,5 @@\n"
            f"-    if {var_name} > {threshold}:\n"
            f"+    if {var_name} >= {threshold}:\n"
            "+    if unrelated_other > 0:\n"
        )
        rep_cmp = audit_diff(masked_cmp_diff)
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as tf:
            json.dump(
                {
                    "node_count": 2,
                    "anchors": [{"node": oob_node, "target": 1.0, "weight": 1.0}],
                    "edges": [],
                },
                tf,
            )
            tf_path = tf.name
        buf = io.StringIO()
        try:
            with redirect_stdout(buf):
                rc = cli_main(["cauchy-solve", tf_path])
        finally:
            Path(tf_path).unlink(missing_ok=True)
        parsed_cli = json.loads(buf.getvalue().strip()) if buf.getvalue().strip() else {}
        return {
            "ok": True,
            "caught_tautology": not rep_taut.passed,
            "caught_masked_cmp": not rep_cmp.passed,
            "cli_exit_2": rc == 2 and parsed_cli.get("ok") is False,
        }
    if op == "viterbi_cli_fail_closed":
        mode = str(req.get("mode") or "empty_obj")
        score_a = float(req.get("score_a", 0.75))
        if mode == "valid":
            payload = {
                "steps": [
                    {"step_id": "t0", "states": ["A", "B"], "emission": {"A": score_a, "B": score_a - 0.2}},
                    {"step_id": "t1", "states": ["A", "B"], "emission": {"A": score_a, "B": score_a - 0.3}},
                ]
            }
        elif mode == "empty_obj":
            payload = {}
        elif mode == "empty_steps":
            payload = {"steps": []}
        elif mode == "empty_states":
            payload = {"steps": [{"step_id": "t0", "states": [], "emission": {"A": 0.5}}]}
        elif mode == "bool_emission":
            payload = {"steps": [{"step_id": "t0", "states": ["A"], "emission": {"A": True}}]}
        else:
            payload = {"steps": "not-a-list"}
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as tf:
            json.dump(payload, tf)
            tf_path = tf.name
        buf = io.StringIO()
        try:
            with redirect_stdout(buf):
                rc = cli_main(["viterbi-solve", tf_path])
        finally:
            Path(tf_path).unlink(missing_ok=True)
        parsed_cli = json.loads(buf.getvalue().strip()) if buf.getvalue().strip() else {}
        return {
            "ok": True,
            "rc": rc,
            "cli_ok": parsed_cli.get("ok"),
            "cli_error": parsed_cli.get("error", ""),
        }
    return {"ok": False, "error": f"unknown op: {op}"}


def main() -> int:
    for raw in sys.stdin:
        line = raw.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
            resp = handle(req)
        except Exception as exc:
            resp = {"ok": False, "error": f"{type(exc).__name__}: {exc}"}
        sys.stdout.write(json.dumps(resp) + "\n")
        sys.stdout.flush()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
