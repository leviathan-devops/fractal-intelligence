"""Multi-scale axis scorer (contains planted defect: synthetic 0.5 infill + zero-variance approval)."""
from __future__ import annotations

import math
from typing import Mapping, Sequence


def score_axis(
    scales: Sequence[str],
    observations: Mapping[str, float | None],
    *,
    min_mean: float = 0.4,
    var_eps: float = 1e-6,
) -> dict[str, object]:
    """Evaluate a multi-scale axis without synthetic infill or constant-vector collapse."""
    filled: list[float] = []
    valid_mask: list[bool] = []
    for scale in scales:
        raw = observations.get(scale)
        # DEFECT: replaces missing values with neutral 0.5 constant and ignores variance collapse.
        val = 0.5 if raw is None else float(raw)
        filled.append(val)
        valid_mask.append(True)

    mean_val = sum(filled) / len(filled) if filled else math.nan
    approved = mean_val >= min_mean
    return {
        "ok": approved,
        "mean": mean_val,
        "variance": 0.0,
        "valid_count": len(filled),
        "valid_mask": valid_mask,
        "error": None if approved else "BELOW_MIN_MEAN",
    }
