"""Mathematical solvers re-exported directly from frozen fac_core SDK."""

from __future__ import annotations

from fac_core.solvers import (
    AnchorFactor,
    CauchyFactorGraph,
    DualPolarityField,
    DualPolarityResult,
    PairwiseFactor,
    PolarityForce,
    UnanchoredFactorGraphError,
    Viterbi2BestResult,
    ViterbiCandidate,
    ViterbiStep,
    evaluate_dual_polarity_field,
    solve_cauchy_factor_graph,
    solve_viterbi_2best,
)

CAUCHY_PARITY_SCALE_C: float = 1.0

__all__ = [
    "AnchorFactor",
    "CAUCHY_PARITY_SCALE_C",
    "CauchyFactorGraph",
    "DualPolarityField",
    "DualPolarityResult",
    "PairwiseFactor",
    "PolarityForce",
    "UnanchoredFactorGraphError",
    "Viterbi2BestResult",
    "ViterbiCandidate",
    "ViterbiStep",
    "evaluate_dual_polarity_field",
    "solve_cauchy_factor_graph",
    "solve_viterbi_2best",
]
