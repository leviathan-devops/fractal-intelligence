"""StratifiedTensor and IntervalTree composed directly from frozen fac_core SDK."""

from __future__ import annotations

import math
from typing import Any, Sequence

from fac_core.solvers import Interval
from fac_core.solvers import IntervalTree as _FacIntervalTree
from fac_core.tensor import (
    AxisStats,
    DegenerateAxisVarianceError,
    FtaKernelError,
    StratifiedTensor as _FacStratifiedTensor,
    TensorCell,
    compute_axis_stats,
)
from fac_core.tensor import assert_axis_variance as _fac_assert_axis_variance


DEFAULT_VARIANCE_EPS: float = 1e-6


def _stratified_tensor_assert_axis_variance(
    self: StratifiedTensor,
    required_spread_axes: Sequence[str] | None = None,
    eps: float = DEFAULT_VARIANCE_EPS,
) -> list[AxisStats]:
    """Enforce non-empty valid_mask, >=2 valid cells on spread-checked axes, and Var(axis) > eps."""
    return assert_axis_variance(self, required_spread_axes=required_spread_axes, eps=eps)


class StratifiedTensor(_FacStratifiedTensor):
    """StratifiedTensor composing frozen fac_core while enforcing >=2 valid cells on spread axes."""

    assert_axis_variance = _stratified_tensor_assert_axis_variance


def make_stratified_tensor(
    axes: Sequence[str],
    scales: Sequence[str],
    cells: Sequence[TensorCell],
    valid_mask: Sequence[bool] | None = None,
) -> StratifiedTensor:
    """Construct a StratifiedTensor preserving fac_core inheritance and >=2 valid-cell spread enforcement."""
    return StratifiedTensor(axes=axes, scales=scales, cells=cells, valid_mask=valid_mask)


def assert_axis_variance(
    tensor: _FacStratifiedTensor,
    required_spread_axes: Sequence[str] | None = None,
    eps: float = DEFAULT_VARIANCE_EPS,
) -> list[AxisStats]:
    """Enforce non-empty valid_mask, >=2 valid cells on spread-checked axes, and Var(axis) > eps."""
    out = _fac_assert_axis_variance(tensor, required_spread_axes=required_spread_axes, eps=eps)
    spread_axes_list = list(tensor.axes if required_spread_axes is None else required_spread_axes)
    present_by_axis = {st.axis: st for st in out}
    for req_axis in spread_axes_list:
        st = present_by_axis.get(req_axis)
        if st is None:
            raise DegenerateAxisVarianceError(
                "DEGENERATE_AXIS_VARIANCE",
                message=(
                    f"Required spread axis '{req_axis}' is absent from tensor (0 valid cells); "
                    f"spread-checked axes require >=2 valid cells with variance > {eps}"
                ),
                detail={
                    "axis": req_axis,
                    "validCount": 0,
                    "variance": 0.0,
                },
            )
        if st.valid_count < 2:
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

    def query(self, low: float, high: float | None = None) -> list[Interval]:
        """Return intervals overlapping point `low` or half-open `[low, high)`; raises ValueError on invalid range."""
        if not math.isfinite(low):
            raise ValueError(f"Invalid query bound low={low}: must be finite")
        if high is None:
            return super().query(low)
        if not math.isfinite(high) or low >= high:
            raise ValueError(f"Invalid half-open query range [{low}, {high}): require finite low < high")
        return super().query(low, high)


__all__ = [
    "AxisStats",
    "DEFAULT_VARIANCE_EPS",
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
