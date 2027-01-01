"""Cross-language parity tests comparing Python fia_fta_core against live TypeScript jesl-v3-kernel."""

from __future__ import annotations

import json
import math
import shutil
import subprocess
from pathlib import Path
from typing import Any

import pytest

from fia_fta_core import (
    HARD_VETO_CODES,
    PROOF_CLASSES,
    AnchorFactor,
    DecisionMatrixInput,
    DegenerateAxisVarianceError,
    PairwiseFactor,
    PolarityForce,
    StratifiedTensor,
    TensorCell,
    UnanchoredFactorGraphError,
    ViterbiStep,
    assert_axis_variance,
    compute_axis_stats,
    evaluate_decision_matrix,
    evaluate_dual_polarity_field,
    fta_eval,
    solve_cauchy_factor_graph,
    solve_viterbi_2best,
)

TS_REPO_ROOT = "$FRACTAL_HOME/packages/jesl-v3-kernel"
TS_FTA_PATH = f"{TS_REPO_ROOT}/core/fta-tensor.ts"


def _bun_exe() -> str:
    found = shutil.which("bun")
    if found:
        return found
    candidate = Path.home() / ".bun" / "bin" / "bun"
    if candidate.is_file():
        return str(candidate)
    raise RuntimeError("bun binary not found for cross-language parity tests")


def _run_ts(script: str, payload: dict[str, Any]) -> dict[str, Any]:
    proc = subprocess.run(
        [_bun_exe(), "-e", script],
        input=json.dumps(payload),
        cwd=TS_REPO_ROOT,
        text=True,
        capture_output=True,
        timeout=20.0,
        check=False,
    )
    assert proc.returncode == 0, f"bun failed rc={proc.returncode}: {proc.stderr}"
    return json.loads(proc.stdout)


def test_parity_stratified_tensor_and_axis_variance() -> None:
    cells = [
        TensorCell("PRESSURE", "z1", 0.25, True, "s1"),
        TensorCell("PRESSURE", "z2", 0.75, True, "s2"),
        TensorCell("PRESSURE", "z3", 0.90, True, "s3"),
        TensorCell("PRESSURE", "z4", 0.0, False, "masked"),
        TensorCell("UNIFORM", "z1", 0.45, True, "u1"),
        TensorCell("UNIFORM", "z2", 0.45, True, "u2"),
    ]
    tensor = StratifiedTensor(["PRESSURE", "UNIFORM"], ["z1", "z2", "z3", "z4"], cells)

    ts_script = f"""
import * as Fs from "node:fs";
import {{ Effect }} from "effect";
import {{ makeStratifiedTensor, computeAxisStats, assertAxisVariance }} from {json.dumps(TS_FTA_PATH)};
const inp = JSON.parse(Fs.readFileSync(0, "utf-8"));
const tensor = makeStratifiedTensor(inp.axes, inp.scales, inp.cells);
const pStats = computeAxisStats(tensor, "PRESSURE");
const errUniform = await Effect.runPromise(Effect.flip(assertAxisVariance(tensor, ["PRESSURE", "UNIFORM"], 1e-6)));
const okStats = await Effect.runPromise(assertAxisVariance(makeStratifiedTensor(["PRESSURE"], inp.scales, inp.cells.filter((c: any) => c.axis === "PRESSURE")), ["PRESSURE"], 1e-6));
console.log(JSON.stringify({{ pStats, errCode: errUniform.code, okStats }}));
"""
    ts_out = _run_ts(ts_script, tensor.to_dict())
    py_stats = compute_axis_stats(tensor, "PRESSURE")

    assert py_stats.valid_count == ts_out["pStats"]["validCount"]
    assert py_stats.total_count == ts_out["pStats"]["totalCount"]
    assert abs(py_stats.mean - ts_out["pStats"]["mean"]) < 1e-6
    assert abs(py_stats.variance - ts_out["pStats"]["variance"]) < 1e-6
    assert abs(py_stats.min - ts_out["pStats"]["min"]) < 1e-6
    assert abs(py_stats.max - ts_out["pStats"]["max"]) < 1e-6

    with pytest.raises(DegenerateAxisVarianceError) as exc_info:
        assert_axis_variance(tensor, ["PRESSURE", "UNIFORM"], eps=1e-6)
    assert exc_info.value.code == ts_out["errCode"]


def test_parity_cauchy_factor_graph() -> None:
    anchors = [
        AnchorFactor(0, 10.0, 10.0),
        AnchorFactor(3, 19.5, 6.0),
    ]
    edges = [
        PairwiseFactor(0, 1, 5.0, 5.0),
        PairwiseFactor(1, 2, -2.0, 5.0),
        PairwiseFactor(2, 3, 6.5, 4.0),
        PairwiseFactor(0, 2, 3.0, 2.0),
    ]

    ts_script = f"""
import * as Fs from "node:fs";
import {{ Effect }} from "effect";
import {{ solveCauchyFactorGraph }} from {json.dumps(TS_FTA_PATH)};
const inp = JSON.parse(Fs.readFileSync(0, "utf-8"));
const sol = await Effect.runPromise(solveCauchyFactorGraph(inp.nNodes, inp.anchors, inp.edges, inp.scaleC, inp.iters));
const err = await Effect.runPromise(Effect.flip(solveCauchyFactorGraph(4, [{{node: 0, target: 1, weight: 1}}], [{{i: 0, j: 1, delta: 1, weight: 1}}, {{i: 2, j: 3, delta: 1, weight: 1}}])));
console.log(JSON.stringify({{ sol, errCode: err.code }}));
"""
    ts_out = _run_ts(
        ts_script,
        {
            "nNodes": 4,
            "anchors": [{"node": a.node, "target": a.target, "weight": a.weight} for a in anchors],
            "edges": [{"i": e.i, "j": e.j, "delta": e.delta, "weight": e.weight} for e in edges],
            "scaleC": 1.0,
            "iters": 25,
        },
    )
    py_sol = solve_cauchy_factor_graph(4, anchors, edges, scale_c=1.0, max_iter=80, tol=1e-7)
    for py_v, ts_v in zip(py_sol, ts_out["sol"], strict=True):
        assert abs(py_v - ts_v) < 1e-6

    with pytest.raises(UnanchoredFactorGraphError) as exc_info:
        solve_cauchy_factor_graph(
            4,
            [AnchorFactor(0, 1.0, 1.0)],
            [PairwiseFactor(0, 1, 1.0, 1.0), PairwiseFactor(2, 3, 1.0, 1.0)],
        )
    assert exc_info.value.code == ts_out["errCode"]


def test_parity_dual_polarity_field_and_viterbi_2best() -> None:
    force_cases = [
        [
            PolarityForce("a1", 1, 2.0, 0.9),
            PolarityForce("r1", -1, 3.0, 1.0),
            PolarityForce("a2", 1, 1.5, 0.4),
        ],
        [
            PolarityForce("a1", 1, 5.0, 1.2),  # activation clamped to 1.0
            PolarityForce("r1", -1, -2.0, 0.8),  # negative weight clamped to 0.0
        ],
        [
            PolarityForce("a1", 1, 2.0, 0.5),
            PolarityForce("r1", -1, 1.0, 1.0),
        ],
    ]
    viterbi_steps = [
        ViterbiStep("s0", ("A", "B", "C"), {"A": 2.0, "B": 1.5, "C": -math.inf}),
        ViterbiStep("s1", ("A", "B", "C"), {"A": -math.inf, "B": 3.0, "C": 2.4}),
        ViterbiStep("s2", ("A", "B", "C"), {"A": 1.2, "B": 0.9, "C": 1.8}),
    ]

    ts_script = f"""
import * as Fs from "node:fs";
import {{ evaluateDualPolarityField, solveViterbi2Best }} from {json.dumps(TS_FTA_PATH)};
const inp = JSON.parse(Fs.readFileSync(0, "utf-8"));
const polarityResults = inp.forceCases.map((fc: any) => evaluateDualPolarityField(fc));
const steps = inp.viterbiSteps.map((st: any) => ({{
  stepId: st.stepId,
  states: st.states,
  emission: Object.fromEntries(Object.entries(st.emission).map(([k, v]) => [k, v === "-Infinity" ? Number.NEGATIVE_INFINITY : v]))
}}));
const vit = solveViterbi2Best(steps, (u: string, v: string) => (u === v ? 0.5 : (u === "B" && v === "C" ? Number.NEGATIVE_INFINITY : 0.0)));
console.log(JSON.stringify({{ polarityResults, vit }}));
"""
    ts_out = _run_ts(
        ts_script,
        {
            "forceCases": [
                [{"id": f.id, "polarity": f.polarity, "weight": f.weight, "activation": f.activation} for f in fc]
                for fc in force_cases
            ],
            "viterbiSteps": [
                {
                    "stepId": s.step_id,
                    "states": list(s.states),
                    "emission": {k: ("-Infinity" if v == -math.inf else v) for k, v in s.emission.items()},
                }
                for s in viterbi_steps
            ],
        },
    )

    for fc, ts_pol in zip(force_cases, ts_out["polarityResults"], strict=True):
        py_pol = evaluate_dual_polarity_field(fc)
        assert abs(py_pol.anchor_energy - ts_pol["anchorEnergy"]) < 1e-6
        assert abs(py_pol.repulsion_energy - ts_pol["repulsionEnergy"]) < 1e-6
        assert abs(py_pol.net_field - ts_pol["netField"]) < 1e-6
        assert py_pol.dominant_polarity == ts_pol["dominantPolarity"]

    py_vit = solve_viterbi_2best(
        viterbi_steps,
        lambda u, v: 0.5 if u == v else (-math.inf if (u == "B" and v == "C") else 0.0),
    )
    ts_vit = ts_out["vit"]
    assert list(py_vit.primary.path) == ts_vit["primary"]["path"]
    assert abs(py_vit.primary.score - ts_vit["primary"]["score"]) < 1e-6
    assert py_vit.runner_up is not None
    assert list(py_vit.runner_up.path) == ts_vit["runnerUp"]["path"]
    assert abs(py_vit.runner_up.score - ts_vit["runnerUp"]["score"]) < 1e-6
    assert abs(py_vit.margin - ts_vit["margin"]) < 1e-6


def test_parity_decision_matrix_and_live_jesl_cli() -> None:
    healthy_tensor = StratifiedTensor(
        ["SIG"],
        ["s1", "s2"],
        [
            TensorCell("SIG", "s1", 0.9, True, "probe1"),
            TensorCell("SIG", "s2", 0.7, True, "probe2"),
        ],
    )
    empty_tensor = StratifiedTensor(
        ["SIG"],
        ["s1"],
        [TensorCell("SIG", "s1", 0.9, False, "masked")],
    )

    cases: list[dict[str, Any]] = [
        {"proofClass": "RUNTIME_PROVEN", "hardVetoes": [], "tensor": healthy_tensor, "semanticScore": 0.92},
        {"proofClass": "RUNTIME_PROVEN", "hardVetoes": [], "tensor": healthy_tensor, "semanticScore": 0.55},
        {"proofClass": "RUNTIME_PROVEN", "hardVetoes": [], "tensor": healthy_tensor, "semanticScore": 0.20},
        {"proofClass": "RUNTIME_PROVEN", "hardVetoes": [], "tensor": healthy_tensor, "semanticScore": None},
        {"proofClass": "RUNTIME_PROVEN", "hardVetoes": [], "tensor": empty_tensor, "semanticScore": 0.95},
    ]
    for pc in PROOF_CLASSES:
        cases.append({"proofClass": pc, "hardVetoes": [], "tensor": healthy_tensor, "semanticScore": 0.95})
    for code in HARD_VETO_CODES:
        cases.append({"proofClass": "RUNTIME_PROVEN", "hardVetoes": [code], "tensor": healthy_tensor, "semanticScore": 0.99})

    ts_script = f"""
import * as Fs from "node:fs";
import {{ evaluateDecisionMatrix }} from {json.dumps(TS_FTA_PATH)};
const inp = JSON.parse(Fs.readFileSync(0, "utf-8"));
const results = inp.cases.map((c: any) => {{
  const res = evaluateDecisionMatrix({{
    proofClass: c.proofClass,
    hardVetoes: c.hardVetoes,
    tensor: c.tensor,
    semanticScore: c.semanticScore === null ? undefined : c.semanticScore
  }});
  return {{
    action: res.action,
    score: Number.isFinite(res.score) ? res.score : "-Infinity",
    codes: res.codes
  }};
}});
console.log(JSON.stringify({{ results }}));
"""
    ts_out = _run_ts(
        ts_script,
        {
            "cases": [
                {
                    "proofClass": c["proofClass"],
                    "hardVetoes": c["hardVetoes"],
                    "tensor": c["tensor"].to_dict(),
                    "semanticScore": c["semanticScore"],
                }
                for c in cases
            ]
        },
    )

    for c, ts_res in zip(cases, ts_out["results"], strict=True):
        py_res = evaluate_decision_matrix(
            DecisionMatrixInput(
                proof_class=c["proofClass"],
                hard_vetoes=c["hardVetoes"],
                tensor=c["tensor"],
                semantic_score=c["semanticScore"],
            )
        )
        assert py_res.action == ts_res["action"]
        assert list(py_res.codes) == ts_res["codes"]
        if ts_res["score"] == "-Infinity":
            assert py_res.score == -math.inf
        else:
            assert abs(py_res.score - ts_res["score"]) < 1e-6

    # Also verify live `bun run cli/main.ts fta-eval -` vs Python evaluate_decision_matrix on identical transformed tensor.
    live_spec = {
        "anchor": {
            "kind": "sqlite_outcome",
            "id": "cross-lang-live",
            "outcomeCounters": {"verified_hits": 2, "cards": 10},
            "requiredMinimums": {"verified_hits": 4, "cards": 5},
            "transcriptOverheadPct": 1.2,
            "maxTranscriptOverheadPct": 5.0,
        }
    }
    ts_cli_res = fta_eval(live_spec)
    py_from_ts_tensor = evaluate_decision_matrix(
        DecisionMatrixInput(
            proof_class=ts_cli_res.proof_class,
            hard_vetoes=ts_cli_res.hard_vetoes,
            tensor=ts_cli_res.tensor,
        )
    )
    assert py_from_ts_tensor.action == ts_cli_res.action
    assert py_from_ts_tensor.codes == ts_cli_res.hard_vetoes
    assert py_from_ts_tensor.score == ts_cli_res.score == -math.inf
