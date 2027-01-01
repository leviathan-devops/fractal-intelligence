#!/usr/bin/env python3
"""Polyglot Python 3.12 oracle bridge for live fractal-architecture-core (fac-py) differential PBT."""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

_SIBLING_FAC_PY = Path(__file__).resolve().parents[2] / "fractal-architecture-core" / "fac-py" / "src"
if _SIBLING_FAC_PY.is_dir():
    sys.path.insert(0, str(_SIBLING_FAC_PY))
else:
    sys.path.insert(0, "$FRACTAL_HOME/packages/fractal-architecture-core/fac-py/src")

from fac_core import (
    AnchorFactor,
    DagEdge,
    DecisionMatrixInput,
    FcpDag,
    FcpDagCycleError,
    PairwiseFactor,
    TensorCell,
    UnanchoredFactorGraphError,
    compute_axis_stats,
    evaluate_decision_matrix,
    make_stratified_tensor,
    solve_cauchy_factor_graph,
)


def encode_num(x: float):
    if isinstance(x, float):
        if math.isnan(x):
            return "NaN"
        if x == float("-inf"):
            return "-Infinity"
        if x == float("inf"):
            return "Infinity"
    return x


def handle(req: dict) -> dict:
    op = req["op"]
    if op == "tensor_stats":
        cells = [
            TensorCell(
                axis=c["axis"],
                scale=c["scale"],
                value=float("nan") if c["value"] == "NaN" else float(c["value"]),
                valid=bool(c["valid"]),
                source=c["source"],
            )
            for c in req["cells"]
        ]
        t = make_stratified_tensor(req["axes"], req["scales"], cells)
        st = compute_axis_stats(t, req["axis"])
        return {
            "validCount": st.valid_count,
            "totalCount": st.total_count,
            "mean": encode_num(st.mean),
            "variance": encode_num(st.variance),
        }

    if op == "cauchy":
        anchors = [AnchorFactor(node=a["node"], target=a["target"], weight=a["weight"]) for a in req["anchors"]]
        edges = [PairwiseFactor(i=e["i"], j=e["j"], delta=e["delta"], weight=e["weight"]) for e in req["edges"]]
        try:
            sol = solve_cauchy_factor_graph(req["nNodes"], anchors, edges, scale_c=req.get("scaleC", 1.0), max_iter=req.get("iters", 25))
            return {"ok": True, "solution": [encode_num(x) for x in sol]}
        except UnanchoredFactorGraphError as exc:
            return {"ok": False, "error": "UNANCHORED_FACTOR_GRAPH", "msg": str(exc)}

    if op == "decision_matrix":
        cells = [
            TensorCell(axis=c["axis"], scale=c["scale"], value=float(c["value"]), valid=bool(c["valid"]), source=c["source"])
            for c in req["tensor"]["cells"]
        ]
        t = make_stratified_tensor(req["tensor"]["axes"], req["tensor"]["scales"], cells)
        inp = DecisionMatrixInput(
            proof_class=req["proofClass"],
            hard_vetoes=tuple(req["hardVetoes"]),
            tensor=t,
            semantic_score=req.get("semanticScore"),
        )
        res = evaluate_decision_matrix(inp)
        return {"action": res.action, "score": encode_num(res.score), "codes": list(res.codes)}

    if op == "fcp_dag":
        edges = [DagEdge(source=e["source"], target=e["target"]) for e in req["edges"]]
        dag = FcpDag(req["nodes"], edges)
        try:
            order = dag.topological_sort()
            return {"ok": True, "order": list(order)}
        except FcpDagCycleError as exc:
            return {"ok": False, "error": "FCP_DAG_CYCLE", "msg": str(exc)}

    raise ValueError(f"Unknown op: {op}")


def main() -> None:
    if "--serve" in sys.argv[1:]:
        for raw_line in sys.stdin:
            line = raw_line.strip()
            if not line:
                continue
            try:
                payload = json.loads(line)
                res = [handle(item) for item in payload] if isinstance(payload, list) else handle(payload)
                sys.stdout.write(json.dumps({"ok": True, "result": res}) + "\n")
                sys.stdout.flush()
            except Exception as exc:
                sys.stdout.write(json.dumps({"ok": False, "error": f"{type(exc).__name__}: {exc}"}) + "\n")
                sys.stdout.flush()
        return
    payload = json.loads(sys.stdin.read())
    if isinstance(payload, list):
        print(json.dumps([handle(item) for item in payload]))
    else:
        print(json.dumps(handle(payload)))


if __name__ == "__main__":
    main()
