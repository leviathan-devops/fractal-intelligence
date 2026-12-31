"""Python 3.12 FIA/FTA core library composing fac_core with TS parity to jesl-v3-kernel/core/fta-tensor.ts."""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path


def _ensure_fac_core_on_path() -> None:
    if importlib.util.find_spec("fac_core") is not None:
        return
    repo_fac_src = Path(__file__).resolve().parents[3] / "fractal-architecture-core" / "fac-py" / "src"
    if repo_fac_src.is_dir():
        repo_fac_str = str(repo_fac_src)
        if repo_fac_str not in sys.path:
            sys.path.insert(0, repo_fac_str)


_ensure_fac_core_on_path()

from .anti_lobotomy import (  # noqa: E402
    AntiLobotomyFinding,
    AntiLobotomyReport,
    audit_diff,
    audit_file,
    audit_source,
    detect_constant_returns,
    detect_guard_deletions,
    detect_tautological_assertions,
    detect_untested_influence,
)
from .decision_matrix import (  # noqa: E402
    DEFAULT_DENY_CEILING,
    DEFAULT_SEMANTIC_FLOOR,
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
from .jesl_bridge import (  # noqa: E402
    DEFAULT_JESL_TIMEOUT_SEC,
    DEFAULT_JESL_V3_CLI_PATH,
    JeslBridgeError,
    JeslEvalResult,
    TransformedSignal,
    fta_eval,
    resolve_jesl_cli_path,
    transform_gateway_anchor,
)
from .solvers import (  # noqa: E402
    CAUCHY_PARITY_SCALE_C,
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
from .tensor import (  # noqa: E402
    DEFAULT_VARIANCE_EPS,
    AxisStats,
    DegenerateAxisVarianceError,
    FtaKernelError,
    Interval,
    IntervalTree,
    StratifiedTensor,
    TensorCell,
    assert_axis_variance,
    compute_axis_stats,
    make_stratified_tensor,
)

__version__ = "0.1.0"

__all__ = [
    "__version__",
    "AnchorFactor",
    "AntiLobotomyFinding",
    "AntiLobotomyReport",
    "AxisStats",
    "CAUCHY_PARITY_SCALE_C",
    "CauchyFactorGraph",
    "DEFAULT_DENY_CEILING",
    "DEFAULT_JESL_TIMEOUT_SEC",
    "DEFAULT_JESL_V3_CLI_PATH",
    "DEFAULT_SEMANTIC_FLOOR",
    "DEFAULT_VARIANCE_EPS",
    "DecisionAction",
    "DecisionCell",
    "DecisionMatrix",
    "DecisionMatrixInput",
    "DegenerateAxisVarianceError",
    "DualPolarityField",
    "DualPolarityResult",
    "FtaKernelError",
    "HARD_VETO_CODES",
    "HardVetoCode",
    "Interval",
    "IntervalTree",
    "JeslBridgeError",
    "JeslEvalResult",
    "PROOF_CLASSES",
    "PairwiseFactor",
    "PolarityForce",
    "ProofClass",
    "StratifiedTensor",
    "TensorCell",
    "TransformedSignal",
    "UnanchoredFactorGraphError",
    "Viterbi2BestResult",
    "ViterbiCandidate",
    "ViterbiStep",
    "assert_axis_variance",
    "audit_diff",
    "audit_file",
    "audit_source",
    "compute_axis_stats",
    "decode_wire_score",
    "detect_constant_returns",
    "detect_guard_deletions",
    "detect_tautological_assertions",
    "detect_untested_influence",
    "encode_wire_score",
    "evaluate_decision_matrix",
    "evaluate_dual_polarity_field",
    "fta_eval",
    "make_stratified_tensor",
    "resolve_jesl_cli_path",
    "solve_cauchy_factor_graph",
    "solve_viterbi_2best",
    "transform_gateway_anchor",
]
