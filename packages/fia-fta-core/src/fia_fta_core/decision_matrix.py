"""Exhaustive discrete DecisionMatrix re-exported directly from frozen fac_core SDK."""

from __future__ import annotations

from fac_core.decision_matrix import (
    HARD_VETO_CODES,
    PROOF_CLASSES,
    DecisionAction,
    DecisionCell,
    DecisionMatrix,
    DecisionMatrixInput,
    HardVetoCode,
    ProofClass,
    decode_wire_score,
    encode_wire_score,
    evaluate_decision_matrix,
)

DEFAULT_SEMANTIC_FLOOR: float = 0.75
DEFAULT_DENY_CEILING: float = 0.35

__all__ = [
    "DEFAULT_DENY_CEILING",
    "DEFAULT_SEMANTIC_FLOOR",
    "DecisionAction",
    "DecisionCell",
    "DecisionMatrix",
    "DecisionMatrixInput",
    "HARD_VETO_CODES",
    "HardVetoCode",
    "PROOF_CLASSES",
    "ProofClass",
    "decode_wire_score",
    "encode_wire_score",
    "evaluate_decision_matrix",
]
