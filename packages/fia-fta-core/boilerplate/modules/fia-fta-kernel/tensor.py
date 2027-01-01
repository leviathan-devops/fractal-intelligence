"""StratifiedTensor and IntervalTree composed directly from frozen fac_core SDK."""

from __future__ import annotations

from typing import Any, Sequence

from fac_core.solvers import Interval
from fac_core.solvers import IntervalTree as _FacIntervalTree
from fac_core.tensor import (
    AxisStats,
    DegenerateAxisVarianceError,
    FtaKernelError,
    StratifiedTensor,
    TensorCell,
    compute_axis_stats,
    make_stratified_tensor,
)
from fac_core.tensor import assert_axis_variance as _fac_assert_axis_variance


def assert_axis_variance(
    tensor: StratifiedTensor,
    required_spread_axes: Sequence[str] | None = None,
    eps: float = 1e-6,
) -> list[AxisStats]:
    """Enforce non-empty valid_mask, >=2 valid cells on spread-checked axes, and Var(axis) > eps."""
    out = _fac_assert_axis_variance(tensor, required_spread_axes=required_spread_axes, eps=eps)
    spread_set = set(tensor.axes if required_spread_axes is None else required_spread_axes)
    for st in out:
        if st.axis in spread_set and st.valid_count < 2:
            raise DegenerateAxisVarianceError(
                "DEGENERATE_AXIS_VARIANCE",
                message=(
                    f"Axis '{st.axis}' has only {st.valid_count} valid cell(s); "
                    f"spread-checked axes require >=2 valid cells with variance > {eps}"
                ),
                detail={
                    "axis": st.axis,
                    "validCount": st.valid_count,
                    "variance": st.variance,
                },
            )
    return out


class IntervalTree(_FacIntervalTree):
    """AVL-augmented half-open interval tree preserving ValueError contract on invalid [low, high)."""

    def insert(self, low: float, high: float, value: Any = None) -> Interval:
        """Insert a non-empty half-open interval [low, high) in O(log n)."""
        try:
            return super().insert(low, high, value)
        except FtaKernelError as exc:
            if exc.code == "FAC_INTERVAL_INVALID":
                raise ValueError(exc.message) from exc
            raise


__all__ = [
    "AxisStats",
    "DegenerateAxisVarianceError",
    "FtaKernelError",
    "Interval",
    "IntervalTree",
    "StratifiedTensor",
    "TensorCell",
    "assert_axis_variance",
    "compute_axis_stats",
    "make_stratified_tensor",
]
