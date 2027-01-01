from __future__ import annotations

import math

import pytest

from factor_solver import solve_chain


def test_anchored_chain_converges_accurately() -> None:
    # x0 = 10.0, x1 - x0 = 2.0, x2 - x1 = 3.0 -> [10.0, 12.0, 15.0]
    sol = solve_chain(
        num_nodes=3,
        anchors=[(0, 10.0, 10.0)],
        edges=[(0, 1, 2.0, 1.0), (1, 2, 3.0, 1.0)],
        iterations=400,
    )
    assert math.isclose(sol[0], 10.0, abs_tol=1e-6)
    assert math.isclose(sol[1], 12.0, abs_tol=1e-6)
    assert math.isclose(sol[2], 15.0, abs_tol=1e-6)


def test_unanchored_component_raises_value_error() -> None:
    # Component {0, 1} is anchored, component {2, 3} has NO anchor -> must fail closed!
    with pytest.raises(ValueError, match="anchor"):
        solve_chain(
            num_nodes=4,
            anchors=[(0, 5.0, 1.0)],
            edges=[(0, 1, 1.0, 1.0), (2, 3, 2.0, 1.0)],
        )


def test_zero_anchors_raises_value_error() -> None:
    with pytest.raises(ValueError, match="anchor"):
        solve_chain(num_nodes=2, anchors=[], edges=[(0, 1, 1.0, 1.0)])
