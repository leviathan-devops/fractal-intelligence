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

__all__ = [
    "AnchorFactor",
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
