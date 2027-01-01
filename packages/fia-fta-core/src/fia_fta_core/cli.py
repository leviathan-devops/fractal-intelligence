"""Fail-closed CLI entrypoint for fia-fta-core (`python3 -m fia_fta_core`)."""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Any, Sequence

from . import (
    CAUCHY_PARITY_SCALE_C,
    DEFAULT_DENY_CEILING,
    DEFAULT_SEMANTIC_FLOOR,
    DEFAULT_VARIANCE_EPS,
    AnchorFactor,
    CauchyFactorGraph,
    DecisionMatrix,
    FtaKernelError,
    JeslBridgeError,
    PairwiseFactor,
    StratifiedTensor,
    TensorCell,
    ViterbiStep,
    assert_axis_variance,
    audit_diff,
    audit_file,
    encode_wire_score,
    fta_eval,
    solve_viterbi_2best,
)


def _read_json_arg(source: str) -> dict[str, Any]:
    raw = sys.stdin.read() if source == "-" else Path(source).read_text(encoding="utf-8")
    data = json.loads(raw)
    if not isinstance(data, dict):
        raise ValueError("JSON input payload must be an object")
    return data


def _build_tensor(raw: Any) -> StratifiedTensor:
    if not isinstance(raw, dict):
        raise ValueError("tensor payload must be a JSON object")
    axes = raw.get("axes", [])
    scales = raw.get("scales", [])
    cells = raw.get("cells", [])
    if not isinstance(axes, list) or not isinstance(scales, list) or not isinstance(cells, list):
        raise ValueError("tensor axes, scales, and cells must be JSON arrays")
    return StratifiedTensor(
        axes=[str(a) for a in axes],
        scales=[str(s) for s in scales],
        cells=[TensorCell.from_dict(c) for c in cells],
        valid_mask=raw.get("valid_mask"),
    )


def _cmd_tensor_check(payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    tensor = _build_tensor(payload.get("tensor", payload))
    spread_axes = payload.get("required_spread_axes")
    eps = float(payload.get("eps", DEFAULT_VARIANCE_EPS))
    stats = assert_axis_variance(tensor, required_spread_axes=spread_axes, eps=eps)
    return 0, {
        "schema": "fia.tensor_check_output.v1",
        "ok": True,
        "axes": [
            {
                "axis": st.axis,
                "valid_count": st.valid_count,
                "total_count": st.total_count,
                "mean": st.mean,
                "variance": st.variance,
            }
            for st in stats
        ],
    }


def _cmd_matrix_eval(payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    tensor = _build_tensor(payload["tensor"])
    dm = DecisionMatrix(
        semantic_floor=float(payload.get("semantic_floor", DEFAULT_SEMANTIC_FLOOR)),
        deny_ceiling=float(payload.get("deny_ceiling", DEFAULT_DENY_CEILING)),
    )
    cell = dm.evaluate(
        proof_class=payload["proof_class"],
        hard_vetoes=payload.get("hard_vetoes", []),
        tensor=tensor,
        semantic_score=payload.get("semantic_score"),
    )
    ok = cell.action == "ALLOW"
    rc = 0 if ok else 2
    return rc, {
        "schema": "fia_fta_core.cli_receipt.v1",
        "ok": ok,
        "action": cell.action,
        "score": encode_wire_score(cell.score),
        "codes": list(cell.codes),
        "reason": cell.reason,
    }


def _cmd_viterbi_solve(payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    raw_steps = payload.get("steps")
    if not isinstance(raw_steps, list) or len(raw_steps) == 0:
        raise FtaKernelError("SCHEMA_MISMATCH", "viterbi-solve requires non-empty 'steps' array")
    steps: list[ViterbiStep] = []
    for idx, s in enumerate(raw_steps):
        if not isinstance(s, dict):
            raise FtaKernelError("SCHEMA_MISMATCH", f"viterbi step[{idx}] must be an object")
        raw_states = s.get("states")
        raw_em = s.get("emission")
        if not isinstance(raw_states, list) or len(raw_states) == 0:
            raise FtaKernelError("SCHEMA_MISMATCH", f"viterbi step[{idx}] requires non-empty 'states' array")
        if not isinstance(raw_em, dict) or len(raw_em) == 0:
            raise FtaKernelError("SCHEMA_MISMATCH", f"viterbi step[{idx}] requires non-empty 'emission' map")
        parsed_em: dict[str, float] = {}
        for k, v in raw_em.items():
            if isinstance(v, bool):
                raise FtaKernelError("SCHEMA_MISMATCH", f"viterbi step[{idx}].emission[{k!r}] cannot be bool")
            if v == "-Infinity":
                parsed_em[str(k)] = -math.inf
            else:
                fv = float(v)
                if math.isnan(fv):
                    raise FtaKernelError("SCHEMA_MISMATCH", f"viterbi step[{idx}].emission[{k!r}] cannot be NaN")
                parsed_em[str(k)] = fv
        steps.append(
            ViterbiStep(
                step_id=str(s.get("step_id", f"t{idx}")),
                states=tuple(str(st) for st in raw_states),
                emission=parsed_em,
            )
        )
    raw_trans = payload.get("transitions", {})
    if not isinstance(raw_trans, dict):
        raise FtaKernelError("SCHEMA_MISMATCH", "viterbi-solve 'transitions' must be an object")
    transitions: dict[str, float] = {
        str(k): (-math.inf if v == "-Infinity" else float(v))
        for k, v in raw_trans.items()
    }
    res = solve_viterbi_2best(
        steps,
        lambda u, v: transitions.get(f"{u}->{v}", 0.0),
    )
    ok = math.isfinite(res.primary.score) and len(res.primary.path) == len(steps)
    return (0 if ok else 2), {
        "schema": "fia_fta_core.cli_receipt.v1",
        "ok": ok,
        "primary": {
            "path": list(res.primary.path),
            "score": encode_wire_score(res.primary.score),
        },
        "runner_up": (
            {
                "path": list(res.runner_up.path),
                "score": encode_wire_score(res.runner_up.score),
            }
            if res.runner_up is not None
            else None
        ),
        "margin": encode_wire_score(res.margin),
    }


def _cmd_cauchy_solve(payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    anchors = [
        AnchorFactor(node=int(a["node"]), target=float(a["target"]), weight=float(a["weight"]))
        for a in payload.get("anchors", [])
    ]
    edges = [
        PairwiseFactor(
            i=int(e["i"]),
            j=int(e["j"]),
            delta=float(e["delta"]),
            weight=float(e["weight"]),
        )
        for e in payload.get("edges", [])
    ]
    node_count = int(payload["node_count"])
    if node_count <= 0:
        raise ValueError(f"node_count must be > 0, got {node_count}")
    for a in anchors:
        if a.node < 0 or a.node >= node_count:
            raise ValueError(f"anchor node index {a.node} out of range [0, {node_count})")
    for e in edges:
        if e.i < 0 or e.i >= node_count or e.j < 0 or e.j >= node_count:
            raise ValueError(f"edge ({e.i}, {e.j}) out of range [0, {node_count})")
    sol = CauchyFactorGraph.solve(
        node_count=node_count,
        anchors=anchors,
        edges=edges,
        scale_c=float(payload.get("scale_c", CAUCHY_PARITY_SCALE_C)),
        max_iter=int(payload.get("max_iter", 80)),
        tol=float(payload.get("tol", 1e-7)),
    )
    return 0, {"schema": "fia_fta_core.cli_receipt.v1", "ok": True, "solution": sol}


def _cmd_anti_lobotomy(target: str, is_diff: bool) -> tuple[int, dict[str, Any]]:
    if is_diff:
        diff_text = sys.stdin.read() if target == "-" else Path(target).read_text(encoding="utf-8")
        rep = audit_diff(diff_text)
    else:
        rep = audit_file(target)
    return (0 if rep.passed else 2), {
        "schema": "fia_fta_core.cli_receipt.v1",
        "ok": rep.passed,
        "passed": rep.passed,
        "hard_vetoes": list(rep.hard_vetoes),
        "finding_count": len(rep.findings),
        "findings": [
            {
                "rule_id": f.rule_id,
                "bypass_class": f.bypass_class,
                "veto_code": f.veto_code,
                "file": f.file,
                "line": f.line,
                "symbol": f.symbol,
                "message": f.message,
            }
            for f in rep.findings
        ],
    }


def _cmd_jesl_eval(payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    res = fta_eval(payload)
    return (0 if res.ok else 2), {
        "schema": "fia_fta_core.cli_receipt.v1",
        "ok": res.ok,
        "action": res.action,
        "score": encode_wire_score(res.score),
        "proof_class": res.proof_class,
        "hard_vetoes": list(res.hard_vetoes),
        "reason": res.reason,
        "exit_code": res.exit_code,
    }


def main(argv: Sequence[str] | None = None) -> int:
    """Execute fail-closed FIA/FTA CLI subcommands and emit JSON on stdout."""
    parser = argparse.ArgumentParser(prog="fia-fta-core", description="FIA/FTA core CLI")
    sub = parser.add_subparsers(dest="command", required=True)
    for name in ("tensor-check", "matrix-eval", "viterbi-solve", "cauchy-solve", "jesl-eval"):
        p = sub.add_parser(name)
        p.add_argument("input", help="Path to JSON input file or '-' for stdin")
    p_al = sub.add_parser("anti-lobotomy")
    p_al.add_argument("target", help="Python file path or diff path ('-' for stdin)")
    p_al.add_argument("--diff", action="store_true", help="Audit target as unified diff")

    args = parser.parse_args(list(argv) if argv is not None else None)
    try:
        if args.command == "anti-lobotomy":
            code, out = _cmd_anti_lobotomy(args.target, args.diff)
        else:
            payload = _read_json_arg(args.input)
            dispatch = {
                "tensor-check": _cmd_tensor_check,
                "matrix-eval": _cmd_matrix_eval,
                "viterbi-solve": _cmd_viterbi_solve,
                "cauchy-solve": _cmd_cauchy_solve,
                "jesl-eval": _cmd_jesl_eval,
            }
            code, out = dispatch[args.command](payload)
    except (
        FtaKernelError,
        JeslBridgeError,
        ValueError,
        TypeError,
        AttributeError,
        KeyError,
        IndexError,
        RuntimeError,
        OSError,
        json.JSONDecodeError,
    ) as exc:
        err_code = getattr(exc, "code", "FIA_CLI_ERROR")
        out = {
            "schema": "fia_fta_core.cli_receipt.v1",
            "ok": False,
            "error": err_code,
            "message": str(exc),
        }
        print(json.dumps(out))
        return 2

    print(json.dumps(out))
    return code
