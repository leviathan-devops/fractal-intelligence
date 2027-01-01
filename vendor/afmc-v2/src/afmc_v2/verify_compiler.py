"""afmc-test Verification Sub-Library: lowers @VERIFY / @ORACLE / @PROOF_GATE / @MPSE / @JESL_CARD
directly into live JESL v3 GatewayAnchorSpec, trident-workflow-v1 WorkflowDoc, and durable Psychoscript JS.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Sequence

from afmc_v2.grammar import (
    AfmcVerifyError,
    JeslCardNode,
    ModuleNode,
    MpseNode,
    OracleNode,
    ProofGateNode,
    VerifyNode,
    expr_to_mpse_ast,
)
from afmc_v2.link_verifier import resolve_ref_path

def _resolve_repos_root() -> Path:
    env_repos = os.environ.get("FRACTAL_REPOS_DIR", "").strip()
    if env_repos:
        p = Path(env_repos).expanduser()
        if p.is_dir():
            return p
    env_home = os.environ.get("FRACTAL_HOME", "").strip()
    if env_home:
        p = Path(env_home).expanduser() / "repos"
        if p.is_dir():
            return p
    sibling_root = Path(__file__).resolve().parents[3]
    if (sibling_root / "fractal-architecture-core").is_dir():
        return sibling_root
    return Path.home() / "JARVIS_WORKSPACE" / "Antigravity" / "repos"


_REPOS_ROOT = _resolve_repos_root()
DEFAULT_JESL_CLI = _REPOS_ROOT / "jesl-v3-kernel" / "cli" / "main.ts"
DEFAULT_PSYCHOSCRIPT_DIR = _REPOS_ROOT / "psychoscript-runtime"
DEFAULT_FAC_PY_SRC = _REPOS_ROOT / "fractal-architecture-core" / "fac-py" / "src"


def _ensure_fac_core_importable() -> None:
    """Expose frozen FAC v1.0.2 Python SDK read-only when not pre-installed on sys.path."""
    if DEFAULT_FAC_PY_SRC.is_dir() and str(DEFAULT_FAC_PY_SRC) not in sys.path:
        sys.path.insert(0, str(DEFAULT_FAC_PY_SRC))


_ensure_fac_core_importable()

from fac_core import (  # noqa: E402
    HARD_VETO_CODES,
    DecisionCell,
    DecisionMatrix,
    DegenerateAxisVarianceError,
    HardVetoCode,
    ProofClass,
    StratifiedTensor,
    TensorCell,
    assert_axis_variance,
)


@dataclass(frozen=True)
class VerifyExecutionResult:
    ok: bool
    exit_code: int
    payload: dict[str, Any] | None
    stdout: str
    stderr: str


def build_bundle_verification_tensor(
    bundle: Any,
    *,
    extra_cells: Sequence[TensorCell] = (),
) -> StratifiedTensor:
    """Build a frozen fac_core StratifiedTensor from real compiled AFMC v2.1 metrics (zero infill)."""
    cap = max(1, int(bundle.budget_cap_bytes))
    headroom = max(0.0, min(1.0, (cap - int(bundle.l1_bytes)) / float(cap)))
    budget_utilization = max(0.0, min(1.0, int(bundle.l1_bytes) / float(cap)))

    links = bundle.links
    has_links = links is not None
    refs_total = len(links.details) if has_links else 0
    refs_broken = len(links.broken) if has_links else 0
    ref_ok_ratio = (refs_total - refs_broken) / float(refs_total) if refs_total > 0 else 0.0
    deep_ref_count = (
        len(links.deep_ref_cards) + len(links.approved_mailbox_cards)
        if has_links
        else 0
    )
    deep_ref_expected = sum(
        len(dr.cards) + len(dr.approved_cards) for dr in bundle.module.deep_refs
    )
    deep_ref_ratio = (
        deep_ref_count / float(deep_ref_expected)
        if deep_ref_expected > 0
        else 0.0
    )

    axes = ["L1_BUDGET", "REF_INTEGRITY", "DEEP_REF_COVERAGE"]
    scales = ["primary", "secondary"]
    cells: list[TensorCell] = [
        TensorCell(
            axis="L1_BUDGET",
            scale="primary",
            value=round(1.0 if int(bundle.l1_bytes) <= cap else 0.0, 6),
            valid=True,
            source="afmc:l1_bytes",
        ),
        TensorCell(
            axis="L1_BUDGET",
            scale="secondary",
            value=round(headroom, 6),
            valid=True,
            source="afmc:l1_headroom",
        ),
        TensorCell(
            axis="REF_INTEGRITY",
            scale="primary",
            value=round(ref_ok_ratio, 6),
            valid=has_links and refs_total > 0,
            source="afmc:link_verifier",
        ),
        TensorCell(
            axis="DEEP_REF_COVERAGE",
            scale="primary",
            value=round(deep_ref_ratio, 6),
            valid=has_links and deep_ref_expected > 0,
            source="afmc:deep_ref_cards",
        ),
        *extra_cells,
    ]
    return StratifiedTensor(axes=axes, scales=scales, cells=cells)


def evaluate_bundle_with_fac(
    bundle: Any,
    *,
    proof_class: ProofClass = "RUNTIME_PROVEN",
    hard_vetoes: Sequence[HardVetoCode] = (),
    semantic_score: float | None = None,
    semantic_floor: float = 0.75,
    deny_ceiling: float = 0.35,
    require_axis_spread: bool = True,
) -> dict[str, Any]:
    """Evaluate a compiled AFMC v2.1 bundle strictly via frozen fac_core (zero shadow classes)."""
    tensor = build_bundle_verification_tensor(bundle)
    vetoes: list[HardVetoCode] = list(hard_vetoes)
    if (
        getattr(bundle, "verify_links_bypassed", False)
        or not getattr(bundle, "verified", True)
        or (bundle.links is not None and not bundle.links.ok)
    ) and "SCHEMA_MISMATCH" not in vetoes:
        vetoes.append("SCHEMA_MISMATCH")

    # Enforce fac_core axis validity (skip absent DEEP_REF_COVERAGE if module declares no @DEEP_REF).
    present_axes = [
        ax
        for ax in tensor.axes
        if any(c.is_valid for c in tensor.cells if c.axis == ax)
    ]
    active_tensor = StratifiedTensor(
        axes=present_axes,
        scales=tensor.scales,
        cells=[c for c in tensor.cells if c.axis in present_axes],
    )
    spread_axes = present_axes if require_axis_spread else ()
    axis_stats: list[dict[str, Any]] = []
    try:
        stats = assert_axis_variance(active_tensor, required_spread_axes=spread_axes, eps=1e-6)
        axis_stats = [
            {
                "axis": s.axis,
                "valid_count": s.valid_count,
                "mean": round(s.mean, 6),
                "variance": round(s.variance, 6),
            }
            for s in stats
        ]
    except DegenerateAxisVarianceError:
        if "DEGENERATE_AXIS_VARIANCE" not in vetoes:
            vetoes.append("DEGENERATE_AXIS_VARIANCE")

    dm = DecisionMatrix(semantic_floor=semantic_floor, deny_ceiling=deny_ceiling)
    valid_vetoes: list[HardVetoCode] = [v for v in vetoes if v in HARD_VETO_CODES]
    if len(valid_vetoes) != len(vetoes):
        valid_vetoes.append("SCHEMA_MISMATCH")
    cell: DecisionCell = dm.evaluate(
        proof_class=proof_class,
        hard_vetoes=valid_vetoes,
        tensor=active_tensor,
        semantic_score=semantic_score,
    )
    return {
        "fac_sdk": "fac_core",
        "tensor": active_tensor.to_dict(),
        "axis_stats": axis_stats,
        "decision": cell.to_wire_dict(),
    }


def _resolve_bun_bin() -> str:
    cand = os.environ.get("BUN_BIN") or shutil.which("bun") or os.path.expanduser("~/.bun/bin/bun")
    if not Path(cand).is_file():
        raise AfmcVerifyError(f"BUN_UNAVAILABLE: bun binary not found at {cand!r}")
    return cand


def _resolve_ref_or_path(val: Any, ref_map: dict[str, str], base_dir: Path | None) -> str:
    s = str(val)
    if s in ref_map:
        return str(resolve_ref_path(ref_map[s], base_dir=base_dir))
    return str(resolve_ref_path(s, base_dir=base_dir))


def _build_ref_map(module: ModuleNode) -> dict[str, str]:
    return {r.name: r.path for r in module.refs}


def _mpse_node_to_anchor(node: MpseNode) -> dict[str, Any]:
    expr_node = node.raw_attrs.get("expr") or node.expr
    if expr_node is None:
        raise AfmcVerifyError(f"@MPSE '{node.name}' missing 'expr'", line=node.span.line, col=node.span.col)
    expr_ast = expr_to_mpse_ast(expr_node)
    expected = node.attrs.get("expected", True)
    bindings = node.attrs.get("bindings", {})
    if not isinstance(bindings, dict):
        raise AfmcVerifyError(f"@MPSE '{node.name}' bindings must be an object", line=node.span.line, col=node.span.col)
    spec: dict[str, Any] = {
        "kind": "mpse",
        "id": node.name,
        "expr": expr_ast,
        "expected": expected,
        "bindings": bindings,
    }
    if "tolerance" in node.attrs and node.attrs["tolerance"] is not None:
        spec["tolerance"] = float(node.attrs["tolerance"])
    return spec


def _verify_node_to_anchor(
    node: VerifyNode,
    *,
    verify_map: dict[str, VerifyNode],
    mpse_map: dict[str, MpseNode],
    ref_map: dict[str, str],
    base_dir: Path | None,
    seen: set[str],
) -> dict[str, Any]:
    if node.name in seen:
        raise AfmcVerifyError(f"Cycle detected in composite @VERIFY '{node.name}'", line=node.span.line, col=node.span.col)
    seen = seen | {node.name}

    kind = (node.kind or str(node.attrs.get("kind", ""))).lower()
    a = node.attrs
    anchor_id = str(a.get("id", node.name))

    if kind == "mpse":
        expr_raw = node.raw_attrs.get("expr")
        if expr_raw is None:
            raise AfmcVerifyError(f"@VERIFY '{node.name}' (mpse) missing 'expr'", line=node.span.line, col=node.span.col)
        expr_ast = expr_to_mpse_ast(expr_raw)
        bindings = a.get("bindings", {})
        if not isinstance(bindings, dict):
            raise AfmcVerifyError(f"@VERIFY '{node.name}' (mpse) bindings must be an object", line=node.span.line, col=node.span.col)
        spec: dict[str, Any] = {
            "kind": "mpse",
            "id": anchor_id,
            "expr": expr_ast,
            "expected": a.get("expected", True),
            "bindings": bindings,
        }
        if "tolerance" in a and a["tolerance"] is not None:
            spec["tolerance"] = float(a["tolerance"])
        return spec

    if kind == "afmc":
        spec = {"kind": "afmc", "id": anchor_id}
        if "source_path" in a or "sourcepath" in a:
            raw_sp = a.get("source_path", a.get("sourcepath"))
            spec["sourcePath"] = _resolve_ref_or_path(raw_sp, ref_map, base_dir)
        if "receipt_json" in a or "receiptjson" in a:
            spec["receiptJson"] = a.get("receipt_json", a.get("receiptjson"))
        req_ext = a.get("require_external_links_verified", a.get("requireexternallinksverified"))
        if req_ext is not None:
            spec["requireExternalLinksVerified"] = bool(req_ext)
        return spec

    if kind == "stdout":
        exit_code = int(a.get("exit_code", a.get("exitcode", 0)))
        stdout_txt = str(a.get("stdout", ""))
        spec = {
            "kind": "stdout",
            "id": anchor_id,
            "exitCode": exit_code,
            "stdout": stdout_txt,
        }
        if "stderr" in a and a["stderr"] is not None:
            spec["stderr"] = str(a["stderr"])
        req = a.get("required_substrings", a.get("requiredsubstrings", a.get("required")))
        if req is not None:
            spec["requiredSubstrings"] = [str(x) for x in req]
        forb = a.get("forbidden_substrings", a.get("forbiddensubstrings", a.get("forbidden")))
        if forb is not None:
            spec["forbiddenSubstrings"] = [str(x) for x in forb]
        mock = a.get("is_mocked_fixture", a.get("ismockedfixture"))
        if mock is not None:
            spec["isMockedFixture"] = bool(mock)
        return spec

    if kind == "sqlite_outcome":
        counters = a.get("outcome_counters", a.get("outcomecounters", a.get("counters")))
        minimums = a.get("required_minimums", a.get("requiredminimums", a.get("minimums")))
        if not isinstance(counters, dict) or not isinstance(minimums, dict):
            raise AfmcVerifyError(
                f"@VERIFY '{node.name}' (sqlite_outcome) requires dict 'outcome_counters' and 'required_minimums'",
                line=node.span.line,
                col=node.span.col,
            )
        spec = {
            "kind": "sqlite_outcome",
            "id": anchor_id,
            "outcomeCounters": {str(k): float(v) for k, v in counters.items()},
            "requiredMinimums": {str(k): float(v) for k, v in minimums.items()},
        }
        ov = a.get("transcript_overhead_pct", a.get("transcriptoverheadpct", a.get("overhead_pct")))
        if ov is not None:
            spec["transcriptOverheadPct"] = float(ov)
        max_ov = a.get("max_transcript_overhead_pct", a.get("maxtranscriptoverheadpct", a.get("max_overhead_pct")))
        if max_ov is not None:
            spec["maxTranscriptOverheadPct"] = float(max_ov)
        ex_only = a.get("existence_only_assertion", a.get("existenceonlyassertion", a.get("existence_only")))
        if ex_only is not None:
            spec["existenceOnlyAssertion"] = bool(ex_only)
        ign = a.get("ignored_return_calls", a.get("ignoredreturncalls", a.get("ignored_returns")))
        if ign is not None:
            spec["ignoredReturnCalls"] = [str(x) for x in ign]
        return spec

    if kind == "report_gate":
        rp = a.get("report_path", a.get("reportpath"))
        if not rp:
            raise AfmcVerifyError(f"@VERIFY '{node.name}' (report_gate) missing 'report_path'", line=node.span.line, col=node.span.col)
        spec = {
            "kind": "report_gate",
            "id": anchor_id,
            "reportPath": _resolve_ref_or_path(rp, ref_map, base_dir),
        }
        asp = a.get("auditor_script_path", a.get("auditorscriptpath"))
        if asp:
            spec["auditorScriptPath"] = _resolve_ref_or_path(asp, ref_map, base_dir)
        if "mode" in a and a["mode"] is not None:
            spec["mode"] = str(a["mode"])
        return spec

    if kind == "hook_cwd":
        sp = a.get("script_path", a.get("scriptpath"))
        if not sp:
            raise AfmcVerifyError(f"@VERIFY '{node.name}' (hook_cwd) missing 'script_path'", line=node.span.line, col=node.span.col)
        stdin_payload = a.get("stdin_payload", a.get("stdinpayload"))
        expected_dec = a.get("expected_decision", a.get("expecteddecision"))
        if not isinstance(stdin_payload, dict) or expected_dec not in ("allow", "deny"):
            raise AfmcVerifyError(
                f"@VERIFY '{node.name}' (hook_cwd) requires dict 'stdin_payload' and expected_decision ('allow'|'deny')",
                line=node.span.line,
                col=node.span.col,
            )
        spec = {
            "kind": "hook_cwd",
            "id": anchor_id,
            "scriptPath": _resolve_ref_or_path(sp, ref_map, base_dir),
            "stdinPayload": stdin_payload,
            "expectedDecision": str(expected_dec),
        }
        fcwd = a.get("foreign_cwd", a.get("foreigncwd"))
        if fcwd is not None:
            spec["foreignCwd"] = str(fcwd)
        env_ov = a.get("env_overrides", a.get("envoverrides"))
        if isinstance(env_ov, dict):
            spec["envOverrides"] = {str(k): str(v) for k, v in env_ov.items()}
        return spec

    if kind == "composite":
        raw_anchors = a.get("anchors")
        if not isinstance(raw_anchors, list) or not raw_anchors:
            raise AfmcVerifyError(
                f"@VERIFY '{node.name}' (composite) requires non-empty 'anchors' list",
                line=node.span.line,
                col=node.span.col,
            )
        sub_specs: list[dict[str, Any]] = []
        for item in raw_anchors:
            if isinstance(item, str):
                if item in verify_map:
                    sub_specs.append(
                        _verify_node_to_anchor(
                            verify_map[item],
                            verify_map=verify_map,
                            mpse_map=mpse_map,
                            ref_map=ref_map,
                            base_dir=base_dir,
                            seen=seen,
                        )
                    )
                elif item in mpse_map:
                    sub_specs.append(_mpse_node_to_anchor(mpse_map[item]))
                else:
                    raise AfmcVerifyError(
                        f"@VERIFY '{node.name}' references unknown anchor {item!r}",
                        line=node.span.line,
                        col=node.span.col,
                    )
            elif isinstance(item, dict):
                sub_specs.append(item)
            else:
                raise AfmcVerifyError(
                    f"@VERIFY '{node.name}' invalid composite anchor entry {item!r}",
                    line=node.span.line,
                    col=node.span.col,
                )
        return {"kind": "composite", "id": anchor_id, "anchors": sub_specs}

    raise AfmcVerifyError(
        f"Unsupported @VERIFY kind {kind!r} (expected mpse|afmc|stdout|sqlite_outcome|report_gate|hook_cwd|composite)",
        line=node.span.line,
        col=node.span.col,
    )


def _select_proof_gate(module: ModuleNode, target_id: str | None) -> ProofGateNode | None:
    if not module.proof_gates:
        return None
    if target_id is None:
        return module.proof_gates[0]
    for pg in module.proof_gates:
        if pg.name == target_id:
            return pg
    return None


def _resolve_jesl_card(module: ModuleNode, pg: ProofGateNode | None) -> JeslCardNode | None:
    if pg is not None and "jesl_card" in pg.attrs:
        cname = str(pg.attrs["jesl_card"])
        for c in module.jesl_cards:
            if c.name == cname:
                return c
        raise AfmcVerifyError(
            f"@PROOF_GATE '{pg.name}' references unknown @JESL_CARD {cname!r}",
            line=pg.span.line,
            col=pg.span.col,
        )
    if not module.jesl_cards:
        return None
    return module.jesl_cards[0]


def _resolve_oracle(module: ModuleNode, pg: ProofGateNode | None) -> OracleNode | None:
    if pg is not None and "oracle" in pg.attrs:
        oname = str(pg.attrs["oracle"])
        for o in module.oracles:
            if o.name == oname:
                return o
        raise AfmcVerifyError(
            f"@PROOF_GATE '{pg.name}' references unknown @ORACLE {oname!r}",
            line=pg.span.line,
            col=pg.span.col,
        )
    if not module.oracles:
        return None
    return module.oracles[0]


def _jesl_card_to_config(card: JeslCardNode) -> dict[str, Any]:
    questions: dict[str, Any] = {}
    for q in card.questions:
        qobj: dict[str, Any] = {"type": "noul", "instructions": q.instructions}
        if q.true_criteria or q.false_criteria:
            qobj["criteria"] = {
                "true": q.true_criteria or f"Satisfies expectation ({q.expect}).",
                "false": q.false_criteria or "Violates expectation or lacks concrete evidence.",
            }
        questions[q.qid] = qobj

    allow_floor = float(card.attrs.get("allow_floor", card.attrs.get("threshold", 0.75)))
    deny_ceiling = float(card.attrs.get("deny_ceiling", 0.35))
    required_true = card.attrs.get("required_true", list(questions.keys()))
    cfg: dict[str, Any] = {
        "id": card.name,
        "questions": questions,
        "policy": {
            "allow_floor": allow_floor,
            "deny_ceiling": deny_ceiling,
            "required_true": [str(x) for x in required_true],
        },
    }
    if "state" in card.attrs and card.attrs["state"] is not None:
        cfg["state"] = str(card.attrs["state"])
    return cfg


def compile_anchor_spec(
    module: ModuleNode,
    target_id: str | None = None,
    *,
    base_dir: Path | None = None,
) -> dict[str, Any]:
    """Compile @VERIFY / @MPSE / @PROOF_GATE directives into a JESL v3 GatewayAnchorSpec dict."""
    verify_map = {v.name: v for v in module.verifies}
    mpse_map = {m.name: m for m in module.mpses}
    ref_map = _build_ref_map(module)

    if target_id is not None:
        if target_id in verify_map:
            return _verify_node_to_anchor(
                verify_map[target_id],
                verify_map=verify_map,
                mpse_map=mpse_map,
                ref_map=ref_map,
                base_dir=base_dir,
                seen=set(),
            )
        if target_id in mpse_map:
            return _mpse_node_to_anchor(mpse_map[target_id])

    pg = _select_proof_gate(module, target_id)
    if target_id is not None and pg is None:
        raise AfmcVerifyError(
            f"AFMC_UNKNOWN_GATE: requested gate/target {target_id!r} not found in @PROOF_GATE, @VERIFY, or @MPSE of module '{module.name}'",
            line=module.span.line,
            col=module.span.col,
        )
    if pg is not None:
        anchor_names = pg.attrs.get("anchors") or pg.attrs.get("verify")
        if isinstance(anchor_names, list) and anchor_names:
            compiled_subs: list[dict[str, Any]] = []
            for item in anchor_names:
                name = str(item)
                if name in verify_map:
                    compiled_subs.append(
                        _verify_node_to_anchor(
                            verify_map[name],
                            verify_map=verify_map,
                            mpse_map=mpse_map,
                            ref_map=ref_map,
                            base_dir=base_dir,
                            seen=set(),
                        )
                    )
                elif name in mpse_map:
                    compiled_subs.append(_mpse_node_to_anchor(mpse_map[name]))
                else:
                    raise AfmcVerifyError(
                        f"@PROOF_GATE '{pg.name}' references unknown @VERIFY/@MPSE {name!r}",
                        line=pg.span.line,
                        col=pg.span.col,
                    )
            if len(compiled_subs) == 1:
                return compiled_subs[0]
            return {"kind": "composite", "id": pg.name, "anchors": compiled_subs}

    if len(module.verifies) == 1:
        return _verify_node_to_anchor(
            module.verifies[0],
            verify_map=verify_map,
            mpse_map=mpse_map,
            ref_map=ref_map,
            base_dir=base_dir,
            seen=set(),
        )
    if len(module.verifies) > 1:
        # Prefer any composite verify if present, else synthesize composite over all @VERIFY blocks
        for v in module.verifies:
            if (v.kind or "").lower() == "composite":
                return _verify_node_to_anchor(
                    v,
                    verify_map=verify_map,
                    mpse_map=mpse_map,
                    ref_map=ref_map,
                    base_dir=base_dir,
                    seen=set(),
                )
        return {
            "kind": "composite",
            "id": f"{module.name}-composite",
            "anchors": [
                _verify_node_to_anchor(
                    v,
                    verify_map=verify_map,
                    mpse_map=mpse_map,
                    ref_map=ref_map,
                    base_dir=base_dir,
                    seen=set(),
                )
                for v in module.verifies
            ],
        }
    if module.mpses:
        if len(module.mpses) == 1:
            return _mpse_node_to_anchor(module.mpses[0])
        return {
            "kind": "composite",
            "id": f"{module.name}-mpse-composite",
            "anchors": [_mpse_node_to_anchor(m) for m in module.mpses],
        }
    raise AfmcVerifyError(f"Module '{module.name}' has no @VERIFY, @MPSE, or @PROOF_GATE directives", line=module.span.line, col=module.span.col)


def compile_fta_payload(
    module: ModuleNode,
    gate_id: str | None = None,
    *,
    base_dir: Path | None = None,
    include_systemone: bool = False,
) -> dict[str, Any]:
    """Compile into the exact JSON payload accepted by `jesl fta-eval -`."""
    anchor = compile_anchor_spec(module, gate_id, base_dir=base_dir)
    pg = _select_proof_gate(module, gate_id)
    payload: dict[str, Any] = {"anchor": anchor}

    if pg is not None:
        if "semantic_floor" in pg.attrs:
            payload["semanticFloor"] = float(pg.attrs["semantic_floor"])
        if "deny_ceiling" in pg.attrs:
            payload["denyCeiling"] = float(pg.attrs["deny_ceiling"])

    oracle = _resolve_oracle(module, pg)
    if oracle is not None and "min_score" in oracle.attrs:
        min_score = float(oracle.attrs["min_score"])
        payload["semanticFloor"] = max(float(payload.get("semanticFloor", 0.0)), min_score)

    card_node = _resolve_jesl_card(module, pg)
    if include_systemone and card_node is not None:
        card_cfg = _jesl_card_to_config(card_node)
        payload["systemOneCard"] = card_cfg
        if "state" in card_cfg:
            payload["state"] = card_cfg["state"]

    return payload


def compile_workflow_doc(
    module: ModuleNode,
    gate_id: str | None = None,
    *,
    base_dir: Path | None = None,
    include_systemone: bool = True,
) -> dict[str, Any]:
    """Compile into an executable `trident-workflow-v1` WorkflowDoc JSON."""
    anchor = compile_anchor_spec(module, gate_id, base_dir=base_dir)
    pg = _select_proof_gate(module, gate_id)
    wf_name = pg.name if pg else f"{module.name}-verify"

    nodes: list[dict[str, Any]] = [
        {
            "id": "t_verify",
            "type": "fta-input-transformer",
            "config": {"anchor": anchor},
        }
    ]
    edges: list[dict[str, str]] = []

    card_node: JeslCardNode | None = _resolve_jesl_card(module, pg) if include_systemone else None

    gate_cfg: dict[str, Any] = {}
    if pg is not None:
        if "semantic_floor" in pg.attrs:
            gate_cfg["semanticFloor"] = float(pg.attrs["semantic_floor"])
        if "deny_ceiling" in pg.attrs:
            gate_cfg["denyCeiling"] = float(pg.attrs["deny_ceiling"])
    oracle = _resolve_oracle(module, pg)
    if oracle is not None and "min_score" in oracle.attrs:
        min_score = float(oracle.attrs["min_score"])
        gate_cfg["semanticFloor"] = max(float(gate_cfg.get("semanticFloor", 0.0)), min_score)

    if card_node is not None:
        card_cfg = _jesl_card_to_config(card_node)
        confidence_floor = max(0.55, float(card_cfg["policy"]["allow_floor"]))
        nodes.append(
            {
                "id": "judge",
                "type": "systemone-8090-judge",
                "bracket": {
                    "contract": f"jesl-systemone-card:{card_node.name}",
                    "repair": {"target": "t_verify", "max": 2},
                    "confidenceFloor": confidence_floor,
                },
                "config": card_cfg,
            }
        )
        nodes.append({"id": "gate", "type": "fta-decision-gate", "config": gate_cfg})
        edges.extend(
            [
                {"from": "t_verify", "to": "judge", "via": "transformed"},
                {"from": "t_verify", "to": "gate", "via": "signal"},
                {"from": "judge", "to": "gate", "via": "semantic"},
            ]
        )
    else:
        nodes.append({"id": "gate", "type": "fta-decision-gate", "config": gate_cfg})
        edges.append({"from": "t_verify", "to": "gate", "via": "signal"})

    return {
        "$schema": "trident-workflow-v1",
        "meta": {
            "name": wf_name,
            "tier": 2 if card_node is not None else 1,
            "description": f"Compiled by afmc-test from module {module.name}",
        },
        "nodes": nodes,
        "edges": edges,
    }


def compile_psychoscript_workflow(
    module: ModuleNode,
    gate_id: str | None = None,
    *,
    base_dir: Path | None = None,
    include_systemone: bool = False,
) -> str:
    """Compile @VERIFY / @ORACLE / @PROOF_GATE into durable Psychoscript JS invoking jesl.evalFta + gate.approve."""
    fta_payload = compile_fta_payload(module, gate_id, base_dir=base_dir, include_systemone=include_systemone)
    pg = _select_proof_gate(module, gate_id)
    oracle: OracleNode | None = _resolve_oracle(module, pg)

    gate_name = pg.name if pg else f"{module.name}_proof_gate"
    approval_title = str(pg.attrs.get("approval_title", f"Approve {gate_name}")) if pg else f"Approve {gate_name}"
    expect_action = str(oracle.attrs.get("expect_action", "ALLOW")) if oracle else "ALLOW"
    expect_proof = str(oracle.attrs.get("expect_proof_class", "RUNTIME_PROVEN")) if oracle else "RUNTIME_PROVEN"
    min_score_check = ""
    if oracle is not None and "min_score" in oracle.attrs:
        min_score_val = float(oracle.attrs["min_score"])
        min_score_check = f" || typeof fta.score !== 'number' || fta.score < {min_score_val}"

    payload_json = json.dumps(fta_payload, separators=(",", ":"))
    return (
        f"// Durable Psychoscript workflow compiled from AFMC v2 module '{module.name}'\n"
        f"const ftaSpec = {payload_json};\n"
        f"const fta = await jesl.evalFta(ftaSpec);\n"
        f"if (!fta.ok || fta.action !== {json.dumps(expect_action)} || fta.proofClass !== {json.dumps(expect_proof)}{min_score_check}) {{\n"
        f"  return {{\n"
        f"    ok: false,\n"
        f"    gate: {json.dumps(gate_name)},\n"
        f"    action: fta.action,\n"
        f"    proofClass: fta.proofClass,\n"
        f"    hardVetoes: fta.hardVetoes,\n"
        f"    score: fta.score,\n"
        f"    reason: fta.reason\n"
        f"  }};\n"
        f"}}\n"
        f"const approval = await gate.approve({json.dumps(approval_title)}, {{\n"
        f"  gate: {json.dumps(gate_name)},\n"
        f"  proofClass: fta.proofClass,\n"
        f"  action: fta.action,\n"
        f"  score: fta.score\n"
        f"}});\n"
        f"return {{\n"
        f"  ok: true,\n"
        f"  gate: {json.dumps(gate_name)},\n"
        f"  action: fta.action,\n"
        f"  proofClass: fta.proofClass,\n"
        f"  hardVetoes: fta.hardVetoes,\n"
        f"  score: fta.score,\n"
        f"  approval: approval\n"
        f"}};\n"
    )


def _run_idle_watched_cmd(
    argv: Sequence[str],
    *,
    input_text: str | None = None,
    idle_sec: float = 30.0,
    cwd: str | Path | None = None,
) -> tuple[int, str, str]:
    """Run a short-lived CLI subprocess guarded by activity-reset PyStreamWatchdog."""
    import threading
    from fac_core.stream_watchdog import (
        PyStreamWatchdog,
        PyStreamWatchdogError,
        terminate_process_group_cleanly,
    )

    proc = subprocess.Popen(
        list(argv),
        cwd=str(cwd) if cwd is not None else None,
        stdin=subprocess.PIPE if input_text is not None else subprocess.DEVNULL,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        start_new_session=True,
    )
    wd: PyStreamWatchdog[int] = PyStreamWatchdog(idle_sec=max(1.0, float(idle_sec)))
    out_chunks: list[str] = []
    err_chunks: list[str] = []

    def _read_pipe(pipe: Any, sink: list[str], stage: str) -> None:
        if pipe is None:
            return
        try:
            for chunk in iter(lambda: pipe.read(4096), ""):
                sink.append(chunk)
                wd.bump(stage=stage)
        except OSError as exc:
            sink.append(f"[pipe-read-error: {exc}]")

    t_out = threading.Thread(target=_read_pipe, args=(proc.stdout, out_chunks, "stdout"), daemon=True)
    t_err = threading.Thread(target=_read_pipe, args=(proc.stderr, err_chunks, "stderr"), daemon=True)
    t_out.start()
    t_err.start()

    if input_text is not None and proc.stdin is not None:
        try:
            proc.stdin.write(input_text)
            proc.stdin.close()
        except OSError as exc:
            err_chunks.append(f"[stdin-write-error: {exc}]")

    def _wait_exit() -> None:
        code = proc.wait()
        t_out.join(timeout=2.0)
        t_err.join(timeout=2.0)
        wd.complete(code)

    t_wait = threading.Thread(target=_wait_exit, daemon=True)
    t_wait.start()
    try:
        rc = wd.wait_for_result()
    except PyStreamWatchdogError as exc:
        terminate_process_group_cleanly(proc)
        t_out.join(timeout=1.0)
        t_err.join(timeout=1.0)
        raise AfmcVerifyError(f"AFMC_VERIFY_STREAM_IDLE_STALL: {exc}") from exc
    return rc, "".join(out_chunks), "".join(err_chunks)


def eval_jesl_fta(
    payload_or_anchor: dict[str, Any],
    *,
    jesl_cli: Path = DEFAULT_JESL_CLI,
    timeout_sec: float = 30.0,
) -> VerifyExecutionResult:
    """Execute `bun run jesl-v3-kernel/cli/main.ts fta-eval -` live on stdin."""
    if not jesl_cli.is_file():
        raise AfmcVerifyError(f"JESL_V3_UNAVAILABLE: CLI missing at {jesl_cli}")
    bun = _resolve_bun_bin()
    rc, raw_out, raw_err = _run_idle_watched_cmd(
        [bun, "run", str(jesl_cli), "fta-eval", "-"],
        input_text=json.dumps(payload_or_anchor),
        idle_sec=timeout_sec,
    )
    parsed: dict[str, Any] | None = None
    out = raw_out.strip()
    stderr_txt = raw_err.strip()
    if out:
        try:
            obj = json.loads(out)
            if isinstance(obj, dict):
                parsed = obj
        except json.JSONDecodeError as exc:
            diag = f"JESL_FTA_STDOUT_JSON_DECODE_ERROR: {exc}"
            sys.stderr.write(f"[afmc_v2.verify_compiler] {diag}\n")
            stderr_txt = f"{stderr_txt}\n{diag}".strip()
            parsed = None
    return VerifyExecutionResult(
        ok=rc == 0 and bool(parsed and parsed.get("ok")),
        exit_code=rc,
        payload=parsed,
        stdout=out,
        stderr=stderr_txt,
    )


def validate_jesl_workflow(
    doc: dict[str, Any],
    *,
    jesl_cli: Path = DEFAULT_JESL_CLI,
    timeout_sec: float = 30.0,
) -> VerifyExecutionResult:
    """Validate a `trident-workflow-v1` WorkflowDoc live via `jesl validate <doc>`."""
    if not jesl_cli.is_file():
        raise AfmcVerifyError(f"JESL_V3_UNAVAILABLE: CLI missing at {jesl_cli}")
    bun = _resolve_bun_bin()
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as fh:
        json.dump(doc, fh, indent=2)
        tmp_path = Path(fh.name)
    try:
        rc, raw_out, raw_err = _run_idle_watched_cmd(
            [bun, "run", str(jesl_cli), "validate", str(tmp_path)],
            idle_sec=timeout_sec,
        )
        return VerifyExecutionResult(
            ok=rc == 0 and raw_out.strip() == "ok",
            exit_code=rc,
            payload={"valid": rc == 0, "stdout": raw_out.strip()},
            stdout=raw_out.strip(),
            stderr=raw_err.strip(),
        )
    finally:
        tmp_path.unlink(missing_ok=True)


def run_psychoscript_verification(
    code: str,
    *,
    resolution: Any = None,
    psychoscript_dir: Path = DEFAULT_PSYCHOSCRIPT_DIR,
    jesl_cli: Path = DEFAULT_JESL_CLI,
    timeout_sec: float = 45.0,
) -> VerifyExecutionResult:
    """Execute a compiled Psychoscript workflow live via PsychoscriptEngine (`bun`), testing suspend + resume."""
    runtime_ts = psychoscript_dir / "src" / "runtime.ts"
    db_ts = psychoscript_dir / "src" / "db.ts"
    if not runtime_ts.is_file() or not db_ts.is_file():
        raise AfmcVerifyError(f"PSYCHOSCRIPT_UNAVAILABLE: missing runtime at {psychoscript_dir}")
    bun = _resolve_bun_bin()
    res_payload = resolution if resolution is not None else {"approvedBy": "afmc-test"}

    with tempfile.TemporaryDirectory(prefix="afmc_psycho_run_") as tmp:
        tmp_dir = Path(tmp)
        db_path = tmp_dir / "psycho.sqlite"
        code_path = tmp_dir / "workflow.psy.js"
        code_path.write_text(code, encoding="utf-8")

        runner_ts = tmp_dir / "run_verify.ts"
        runner_ts.write_text(
            f"""import {{ readFileSync }} from "node:fs";
import {{ PsychoscriptEngine }} from {json.dumps(str(runtime_ts))};
import {{ PsychoStore }} from {json.dumps(str(db_ts))};

const code = readFileSync({json.dumps(str(code_path))}, "utf8");
const engine = new PsychoscriptEngine(new PsychoStore({json.dumps(str(db_path))}));
try {{
  const emit = (type: string, stage: string, payload: Record<string, unknown>) => {{
    console.log(JSON.stringify({{ schema: "fractal.stream.v1", type, tsMs: Date.now(), stage, payload }}));
  }};
  emit("heartbeat", "psychoscript_start", {{}});
  const hb = setInterval(() => emit("heartbeat", "psychoscript_running", {{}}), 5000);
  try {{
    const first: any = await engine.run({{ code, label: "afmc-test-verify", timeoutMs: 30000 }});
    if (first.ok === "suspended") {{
      const resumed: any = await engine.resume({{
        runId: first.runId,
        resolution: {json.dumps(res_payload)},
        timeoutMs: 30000,
      }});
      emit("result", "done", {{
        suspendedFirst: true,
        snapshotBytes: first.snapshotBytes,
        gateTitle: first.gate?.title ?? null,
        final: resumed,
      }});
    }} else {{
      emit("result", "done", {{
        suspendedFirst: false,
        final: first,
      }});
    }}
  }} finally {{
    clearInterval(hb);
  }}
}} finally {{
  engine.store.close();
}}
""",
            encoding="utf-8",
        )
        env = dict(os.environ)
        env["JESL_V3_CLI_PATH"] = str(jesl_cli)
        _ensure_fac_core_importable()
        from fac_core.stream_watchdog import PyStreamWatchdogError, run_watched_ndjson_subprocess

        idle_sec = max(5.0, min(float(timeout_sec), 60.0))
        try:
            watched = run_watched_ndjson_subprocess(
                [bun, "run", str(runner_ts)],
                idle_sec=idle_sec,
                cwd=str(psychoscript_dir),
                env=env,
            )
        except PyStreamWatchdogError as exc:
            return VerifyExecutionResult(
                ok=False,
                exit_code=-1,
                payload=None,
                stdout="",
                stderr=f"{exc.code}: {exc}",
            )
        parsed: dict[str, Any] | None = next(
            (ev.get("payload") for ev in reversed(watched.events) if ev.get("type") == "result" and isinstance(ev.get("payload"), dict)),
            None,
        )
        out = "\n".join(json.dumps(ev) for ev in watched.events)
        stderr_txt = watched.stderr_tail.strip()
        rc = watched.exit_code if watched.exit_code is not None else -1
        final_ok = bool(
            rc == 0
            and parsed
            and isinstance(parsed.get("final"), dict)
            and parsed["final"].get("ok") is True
            and isinstance(parsed["final"].get("value"), dict)
            and parsed["final"]["value"].get("ok") is True
        )
        return VerifyExecutionResult(
            ok=final_ok,
            exit_code=rc,
            payload=parsed,
            stdout=out,
            stderr=stderr_txt,
        )
