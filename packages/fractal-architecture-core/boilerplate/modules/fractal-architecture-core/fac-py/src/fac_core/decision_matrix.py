"""Exhaustive discrete DecisionMatrix with unforgeable -Infinity hard vetoes & DualPolarityField."""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any, Literal, Sequence

from .solvers import DualPolarityField, DualPolarityResult, PolarityForce, evaluate_dual_polarity_field
from .tensor import FtaKernelError, StratifiedTensor

ProofClass = Literal["RUNTIME_PROVEN", "EXERCISED_EMPTY", "TEST_PROVEN_ONLY", "BROKEN"]

HardVetoCode = Literal[
    "EXERCISED_EMPTY",
    "TEST_PROVEN_ONLY",
    "ROW_AS_PROOF",
    "SELF_MIRROR_THEATER",
    "LOCK18_OVERHEAD_BREACH",
    "HOOK_CWD_DEFECT",
    "REPORT_GATE_FAIL",
    "UNTESTED_INFLUENCE_H1",
    "SCHEMA_MISMATCH",
    "POSITIVE_CONTROL_ZERO",
    "DEGENERATE_AXIS_VARIANCE",
    "UNANCHORED_FACTOR_GRAPH",
]

DecisionAction = Literal["ALLOW", "HARD_DENY", "RETRY", "ESCALATE"]

PROOF_CLASSES: tuple[ProofClass, ...] = (
    "RUNTIME_PROVEN",
    "EXERCISED_EMPTY",
    "TEST_PROVEN_ONLY",
    "BROKEN",
)

HARD_VETO_CODES: tuple[HardVetoCode, ...] = (
    "EXERCISED_EMPTY",
    "TEST_PROVEN_ONLY",
    "ROW_AS_PROOF",
    "SELF_MIRROR_THEATER",
    "LOCK18_OVERHEAD_BREACH",
    "HOOK_CWD_DEFECT",
    "REPORT_GATE_FAIL",
    "UNTESTED_INFLUENCE_H1",
    "SCHEMA_MISMATCH",
    "POSITIVE_CONTROL_ZERO",
    "DEGENERATE_AXIS_VARIANCE",
    "UNANCHORED_FACTOR_GRAPH",
)

_HARD_VETO_SET = frozenset(HARD_VETO_CODES)
_PROOF_CLASS_SET = frozenset(PROOF_CLASSES)


def encode_wire_score(score: float) -> float | str:
    """Encode IEEE-754 float64 score to tagged JSON wire contract (`"-Infinity"` sentinel)."""
    if score == -math.inf:
        return "-Infinity"
    if score == math.inf:
        return "Infinity"
    if not math.isfinite(score):
        raise FtaKernelError("SCHEMA_MISMATCH", "NaN score is forbidden on the FAC wire")
    return float(score)


def decode_wire_score(raw: float | int | str) -> float:
    """Decode tagged JSON wire score into Python float."""
    if raw == "-Infinity":
        return -math.inf
    if raw == "Infinity":
        return math.inf
    if isinstance(raw, (int, float)):
        val = float(raw)
        if math.isnan(val):
            raise FtaKernelError("SCHEMA_MISMATCH", "NaN score is forbidden on the FAC wire")
        return val
    raise FtaKernelError("SCHEMA_MISMATCH", f"Invalid wire score: {raw!r}")


@dataclass(frozen=True, slots=True)
class DecisionCell:
    """Result cell from DecisionMatrix evaluation; score is -inf on HARD_DENY."""

    action: DecisionAction
    score: float
    codes: tuple[HardVetoCode, ...]
    reason: str

    def to_wire_dict(self) -> dict[str, Any]:
        return {
            "action": self.action,
            "score": encode_wire_score(self.score),
            "codes": list(self.codes),
            "reason": self.reason,
        }


@dataclass(frozen=True, slots=True)
class DecisionMatrixInput:
    """Input specification for evaluate_decision_matrix."""

    proof_class: ProofClass
    hard_vetoes: Sequence[HardVetoCode]
    tensor: StratifiedTensor
    semantic_score: float | None = None
    semantic_floor: float | None = None
    deny_ceiling: float | None = None


def evaluate_decision_matrix(inp: DecisionMatrixInput) -> DecisionCell:
    """
    Exhaustive discrete DecisionMatrix over (ProofClass x HardVetoes x SemanticScore).
    Any HardVetoCode OR non-RUNTIME_PROVEN ProofClass resolves to score = -inf (HARD_DENY)
    deterministically before any semantic score can rescue it.
    """
    if inp.proof_class not in _PROOF_CLASS_SET:
        raise FtaKernelError(
            "SCHEMA_MISMATCH",
            message=f"Unknown proof_class: {inp.proof_class!r}",
            detail={"proof_class": inp.proof_class},
        )
    for code in inp.hard_vetoes:
        if code not in _HARD_VETO_SET:
            raise FtaKernelError(
                "SCHEMA_MISMATCH",
                message=f"Unknown hard veto code: {code!r}",
                detail={"code": code},
            )

    vetoes: dict[HardVetoCode, None] = {code: None for code in inp.hard_vetoes}
    if inp.proof_class == "EXERCISED_EMPTY":
        vetoes["EXERCISED_EMPTY"] = None
    if inp.proof_class == "TEST_PROVEN_ONLY":
        vetoes["TEST_PROVEN_ONLY"] = None
    if inp.proof_class == "BROKEN" and not vetoes:
        vetoes["SCHEMA_MISMATCH"] = None

    if vetoes:
        codes = tuple(vetoes.keys())
        return DecisionCell(
            action="HARD_DENY",
            score=-math.inf,
            codes=codes,
            reason=f"FTA_DECISION_MATRIX_HARD_VETO (-Infinity): [{', '.join(codes)}] under proofClass={inp.proof_class}",
        )

    valid_cells = [c for c in inp.tensor.cells if c.is_valid]
    if not valid_cells:
        return DecisionCell(
            action="HARD_DENY",
            score=-math.inf,
            codes=("POSITIVE_CONTROL_ZERO",),
            reason="FTA_DECISION_MATRIX_HARD_VETO (-Infinity): tensor contains 0 valid finite evidence cells",
        )

    floor = 0.75 if inp.semantic_floor is None else float(inp.semantic_floor)
    ceiling = 0.35 if inp.deny_ceiling is None else float(inp.deny_ceiling)
    if not math.isfinite(floor) or not math.isfinite(ceiling) or not (ceiling < floor):
        return DecisionCell(
            action="HARD_DENY",
            score=-math.inf,
            codes=("SCHEMA_MISMATCH",),
            reason=f"INVALID_DECISION_BOUNDS: ceiling={ceiling}, floor={floor} must be finite with ceiling < floor",
        )
    tensor_mean = sum(c.value for c in valid_cells) / len(valid_cells)

    if inp.semantic_score is not None:
        sem = float(inp.semantic_score)
        if not math.isfinite(sem) or sem <= ceiling:
            return DecisionCell(
                action="HARD_DENY",
                score=-math.inf,
                codes=(),
                reason=f"SEMANTIC_8090_DENY: score={inp.semantic_score} <= ceiling={ceiling}",
            )
        if sem < floor:
            return DecisionCell(
                action="ESCALATE",
                score=0.5 * (tensor_mean + sem),
                codes=(),
                reason=f"SEMANTIC_8090_UNCERTAIN: score={inp.semantic_score} in ({ceiling}, {floor})",
            )
        return DecisionCell(
            action="ALLOW",
            score=0.5 * (tensor_mean + sem),
            codes=(),
            reason=f"RUNTIME_PROVEN_ALLOW: tensorMean={tensor_mean:.4f}, semantic8090={sem:.4f}",
        )

    if tensor_mean <= ceiling:
        return DecisionCell(
            action="HARD_DENY",
            score=-math.inf,
            codes=(),
            reason=f"TENSOR_ENERGY_DENY: tensorMean={tensor_mean:.4f} <= ceiling={ceiling}",
        )
    if tensor_mean < floor:
        return DecisionCell(
            action="ESCALATE",
            score=tensor_mean,
            codes=(),
            reason=f"TENSOR_ENERGY_ESCALATE: tensorMean={tensor_mean:.4f} < floor={floor}",
        )
    return DecisionCell(
        action="ALLOW",
        score=tensor_mean,
        codes=(),
        reason=f"RUNTIME_PROVEN_ALLOW: deterministic tensorMean={tensor_mean:.4f}",
    )


class DecisionMatrix:
    """Discrete DecisionMatrix evaluator enforcing -inf hard vetoes."""

    def __init__(
        self,
        semantic_floor: float = 0.75,
        deny_ceiling: float = 0.35,
    ) -> None:
        self.semantic_floor = semantic_floor
        self.deny_ceiling = deny_ceiling

    def evaluate(
        self,
        proof_class: ProofClass,
        hard_vetoes: Sequence[HardVetoCode],
        tensor: StratifiedTensor,
        semantic_score: float | None = None,
    ) -> DecisionCell:
        return evaluate_decision_matrix(
            DecisionMatrixInput(
                proof_class=proof_class,
                hard_vetoes=hard_vetoes,
                tensor=tensor,
                semantic_score=semantic_score,
                semantic_floor=self.semantic_floor,
                deny_ceiling=self.deny_ceiling,
            )
        )


__all__ = [
    "DecisionAction",
    "DecisionCell",
    "DecisionMatrix",
    "DecisionMatrixInput",
    "DualPolarityField",
    "DualPolarityResult",
    "HARD_VETO_CODES",
    "HardVetoCode",
    "PROOF_CLASSES",
    "PolarityForce",
    "ProofClass",
    "decode_wire_score",
    "encode_wire_score",
    "evaluate_decision_matrix",
    "evaluate_dual_polarity_field",
]
