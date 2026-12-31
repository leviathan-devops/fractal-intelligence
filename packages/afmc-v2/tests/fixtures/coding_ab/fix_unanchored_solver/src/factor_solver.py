"""1D factor-graph relaxation solver (contains planted defect: silent unanchored zero fill)."""
from __future__ import annotations

from collections import deque
from typing import Sequence


def solve_chain(
    num_nodes: int,
    anchors: Sequence[tuple[int, float, float]],
    edges: Sequence[tuple[int, int, float, float]],
    *,
    iterations: int = 200,
) -> list[float]:
    """Solve x_j - x_i ≈ delta given anchors (node, target, weight) and pairwise edges (i, j, delta, weight)."""
    if num_nodes <= 0:
        raise ValueError("num_nodes must be positive")
    # DEFECT: never checks that every connected component contains at least one positive-weight anchor.
    x = [0.0 for _ in range(num_nodes)]
    for _ in range(iterations):
        for node in range(num_nodes):
            num = 0.0
            den = 0.0
            for a_node, target, w in anchors:
                if a_node == node and w > 0:
                    num += w * target
                    den += w
            for i, j, delta, w in edges:
                if w <= 0:
                    continue
                if i == node:
                    num += w * (x[j] - delta)
                    den += w
                elif j == node:
                    num += w * (x[i] + delta)
                    den += w
            if den > 0:
                x[node] = num / den
    return x
