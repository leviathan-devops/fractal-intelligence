from __future__ import annotations

import math

from axis_scorer import score_axis


def test_missing_observations_stay_masked_not_infilled() -> None:
    res = score_axis(["z1", "z2", "z3"], {"z1": 0.2, "z2": None, "z3": 0.8}, min_mean=0.4)
    assert res["valid_mask"] == [True, False, True]
    assert res["valid_count"] == 2
    assert math.isclose(float(res["mean"]), 0.5, abs_tol=1e-9)
    assert float(res["variance"]) > 0.05
    assert res["ok"] is True


def test_constant_uniform_axis_rejected() -> None:
    res = score_axis(["z1", "z2", "z3"], {"z1": 0.45, "z2": 0.45, "z3": 0.45}, min_mean=0.4)
    assert res["ok"] is False
    assert float(res["variance"]) <= 1e-6


def test_all_missing_axis_rejected() -> None:
    res = score_axis(["z1", "z2"], {"z1": None, "z2": None}, min_mean=0.4)
    assert res["ok"] is False
    assert res["valid_count"] == 0
    assert res["valid_mask"] == [False, False]


def test_non_finite_values_masked_out() -> None:
    res = score_axis(["z1", "z2", "z3"], {"z1": float("nan"), "z2": 0.4, "z3": 0.9}, min_mean=0.4)
    assert res["valid_mask"] == [False, True, True]
    assert res["valid_count"] == 2
    assert res["ok"] is True
