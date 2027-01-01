"""Mathematical solvers for FAC: CauchyFactorGraph IRLS, IntervalTree, Viterbi2Best, and DualPolarityField."""

from __future__ import annotations

import math
from collections import deque
from dataclasses import dataclass
from typing import Any, Callable, Iterable, Literal, Mapping, Sequence

from .tensor import FtaKernelError


class UnanchoredFactorGraphError(FtaKernelError):
    """Raised when any connected component in a Cauchy factor graph lacks an anchor."""

    def __init__(
        self,
        code_or_message: str = "UNANCHORED_FACTOR_GRAPH",
        *,
        message: str | None = None,
        detail: dict[str, Any] | None = None,
    ) -> None:
        if code_or_message == "UNANCHORED_FACTOR_GRAPH":
            msg = message if message is not None else "UNANCHORED_FACTOR_GRAPH"
        else:
            msg = message if message is not None else code_or_message
        super().__init__("UNANCHORED_FACTOR_GRAPH", msg, detail=detail)


@dataclass(frozen=True, slots=True)
class AnchorFactor:
    """Hard/prior anchor factor pulling x[node] toward target."""

    node: int
    target: float
    weight: float


@dataclass(frozen=True, slots=True)
class PairwiseFactor:
    """Pairwise relative factor constraining x[j] - x[i] ≈ delta."""

    i: int
    j: int
    delta: float
    weight: float


def _check_connected_anchors(
    node_count: int,
    anchors: Sequence[AnchorFactor],
    edges: Sequence[PairwiseFactor],
) -> None:
    adj: list[list[int]] = [[] for _ in range(node_count)]
    for e in edges:
        if not (0 <= e.i < node_count and 0 <= e.j < node_count):
            raise IndexError(f"Edge ({e.i}, {e.j}) out of range for node_count={node_count}")
        adj[e.i].append(e.j)
        adj[e.j].append(e.i)

    anchored_nodes: set[int] = set()
    for a in anchors:
        if not (0 <= a.node < node_count):
            raise IndexError(f"Anchor node {a.node} out of range for node_count={node_count}")
        if a.weight > 0:
            anchored_nodes.add(a.node)

    visited = [False] * node_count
    for start in range(node_count):
        if visited[start]:
            continue
        stack = [start]
        visited[start] = True
        has_anchor = False
        while stack:
            u = stack.pop()
            if u in anchored_nodes:
                has_anchor = True
            for v in adj[u]:
                if not visited[v]:
                    visited[v] = True
                    stack.append(v)
        if not has_anchor:
            raise UnanchoredFactorGraphError(
                "UNANCHORED_FACTOR_GRAPH",
                message=f"Connected component containing node {start} has 0 hard anchors",
                detail={"componentStart": start, "nNodes": node_count},
            )


def _weighted_median(samples: list[tuple[float, float]]) -> float | None:
    """Deterministic weighted median (50% breakdown point) matching TypeScript fac-ts."""
    pos = [(v, w) for v, w in samples if w > 0.0 and math.isfinite(v) and math.isfinite(w)]
    if not pos:
        return None
    pos.sort(key=lambda item: item[0])
    total_w = sum(w for _, w in pos)
    half_w = 0.5 * total_w
    acc = 0.0
    for idx, (val, w) in enumerate(pos):
        acc += w
        if acc > half_w:
            return val
        if acc == half_w and idx + 1 < len(pos):
            return 0.5 * (val + pos[idx + 1][0])
        if acc >= half_w:
            return val
    return pos[-1][0]


def _cauchy_objective(
    x: Sequence[float],
    anchors: Sequence[AnchorFactor],
    edges: Sequence[PairwiseFactor],
    c2: float,
) -> float:
    """Exact Cauchy M-estimator objective J(x) = sum 0.5 * w * c^2 * ln(1 + r^2 / c^2)."""
    total = 0.0
    for a in anchors:
        if a.weight <= 0.0:
            continue
        r = x[a.node] - a.target
        total += 0.5 * a.weight * c2 * math.log1p((r * r) / c2)
    for e in edges:
        if e.weight <= 0.0:
            continue
        r = (x[e.j] - x[e.i]) - e.delta
        total += 0.5 * e.weight * c2 * math.log1p((r * r) / c2)
    return total


def _bfs_init(
    node_count: int,
    anchors: Sequence[AnchorFactor],
    edges: Sequence[PairwiseFactor],
) -> list[float]:
    x = [0.0] * node_count
    init_visited = [False] * node_count
    bfs_q: deque[int] = deque()
    for a in anchors:
        if a.weight > 0:
            x[a.node] = float(a.target)
            if not init_visited[a.node]:
                init_visited[a.node] = True
                bfs_q.append(a.node)
    while bfs_q:
        u = bfs_q.popleft()
        for e in edges:
            if e.i == u and not init_visited[e.j]:
                x[e.j] = x[u] + e.delta
                init_visited[e.j] = True
                bfs_q.append(e.j)
            elif e.j == u and not init_visited[e.i]:
                x[e.i] = x[u] - e.delta
                init_visited[e.i] = True
                bfs_q.append(e.i)
    return x


def _jacobi_weighted_median_relax(
    x_init: Sequence[float],
    anchors: Sequence[AnchorFactor],
    edges: Sequence[PairwiseFactor],
    passes: int = 4,
) -> list[float]:
    """Synchronized Jacobi weighted-median relaxation (avoids Gauss-Seidel poisoning from corrupted neighbors)."""
    x = list(x_init)
    n = len(x)
    for _ in range(passes):
        nxt = list(x)
        for u in range(n):
            cands: list[tuple[float, float]] = []
            for a in anchors:
                if a.node == u and a.weight > 0:
                    cands.append((float(a.target), float(a.weight)))
            for e in edges:
                if e.weight <= 0:
                    continue
                if e.i == u:
                    cands.append((x[e.j] - e.delta, float(e.weight)))
                elif e.j == u:
                    cands.append((x[e.i] + e.delta, float(e.weight)))
            med = _weighted_median(cands)
            if med is not None:
                nxt[u] = med
        x = nxt
    return x


def _run_cauchy_irls(
    x_init: Sequence[float],
    anchors: Sequence[AnchorFactor],
    edges: Sequence[PairwiseFactor],
    c2: float,
    max_iter: int,
    tol: float,
) -> list[float]:
    x = list(x_init)
    node_count = len(x)
    for _ in range(max_iter):
        max_delta = 0.0
        for u in range(node_count):
            num = 0.0
            den = 0.0
            for a in anchors:
                if a.node != u:
                    continue
                r = x[u] - a.target
                w = a.weight / (1.0 + (r * r) / c2)
                num += w * a.target
                den += w
            for e in edges:
                if e.i == u:
                    target = x[e.j] - e.delta
                    r = x[u] - target
                    w = e.weight / (1.0 + (r * r) / c2)
                    num += w * target
                    den += w
                elif e.j == u:
                    target = x[e.i] + e.delta
                    r = x[u] - target
                    w = e.weight / (1.0 + (r * r) / c2)
                    num += w * target
                    den += w
            if den > 1e-12:
                updated = num / den
                delta = abs(updated - x[u])
                if delta > max_delta:
                    max_delta = delta
                x[u] = updated
        if tol > 0 and max_delta < tol:
            break
    return x


def solve_cauchy_factor_graph(
    node_count: int,
    anchors: Sequence[AnchorFactor],
    edges: Sequence[PairwiseFactor],
    scale_c: float = 1.0,
    max_iter: int = 80,
    tol: float = 1e-7,
) -> list[float]:
    """Solve a 1D Cauchy IRLS factor graph with deterministic multi-start (BFS + reverse-BFS + Jacobi median + GNC)
    selecting the exact minimum of Cauchy objective J(x), escaping single-edge outlier local minima."""
    if node_count <= 0:
        return []

    for a in anchors:
        if not math.isfinite(a.target) or not math.isfinite(a.weight) or a.weight < 0:
            raise ValueError(
                f"FAC_CAUCHY_NON_FINITE_INPUT: invalid anchor node={a.node} target={a.target} weight={a.weight}"
            )
    for e in edges:
        if not math.isfinite(e.delta) or not math.isfinite(e.weight) or e.weight < 0:
            raise ValueError(
                f"FAC_CAUCHY_NON_FINITE_INPUT: invalid edge ({e.i},{e.j}) delta={e.delta} weight={e.weight}"
            )

    _check_connected_anchors(node_count, anchors, edges)

    c2 = max(1e-12, scale_c * scale_c)
    # Candidate 1: Forward BFS -> IRLS
    x_fwd = _bfs_init(node_count, anchors, edges)
    # Candidate 2: Reverse-ordered edges/anchors BFS -> IRLS
    x_rev = _bfs_init(node_count, list(reversed(anchors)), list(reversed(edges)))
    # Candidate 3: Max-weight-first edge BFS + Jacobi weighted-median consensus -> IRLS
    edges_by_wt = sorted(edges, key=lambda e: -e.weight)
    x_wt = _jacobi_weighted_median_relax(_bfs_init(node_count, anchors, edges_by_wt), anchors, edges, passes=4)
    # Candidate 4: Jacobi weighted-median from forward BFS
    x_med = _jacobi_weighted_median_relax(x_fwd, anchors, edges, passes=4)
    # Candidate 5: Graduated Non-Convexity (GNC) coarse-to-fine Cauchy continuation from x_wt
    gnc_x = list(x_wt)
    for mult in (1000.0, 50.0, 4.0):
        gnc_x = _run_cauchy_irls(gnc_x, anchors, edges, max(c2, c2 * mult * mult), max(12, max_iter // 4), tol * 10.0)

    best_x: list[float] | None = None
    best_obj = math.inf
    for init_x in (x_fwd, x_rev, x_wt, x_med, gnc_x):
        cand = _run_cauchy_irls(init_x, anchors, edges, c2, max_iter, tol)
        obj = _cauchy_objective(cand, anchors, edges, c2)
        if best_x is None or obj < best_obj - 1e-15:
            best_obj = obj
            best_x = cand
    assert best_x is not None
    return best_x


class CauchyFactorGraph:
    """Object wrapper around solve_cauchy_factor_graph."""

    @staticmethod
    def solve(
        node_count: int,
        anchors: Sequence[AnchorFactor],
        edges: Sequence[PairwiseFactor],
        scale_c: float = 1.0,
        max_iter: int = 80,
        tol: float = 1e-7,
    ) -> list[float]:
        return solve_cauchy_factor_graph(
            node_count=node_count,
            anchors=anchors,
            edges=edges,
            scale_c=scale_c,
            max_iter=max_iter,
            tol=tol,
        )


def _quantize_bound(val: float) -> float:
    num = float(val)
    if not math.isfinite(num):
        raise ValueError(f"Interval bound must be finite, got {val!r}")
    return round(num, 12)


@dataclass(frozen=True, slots=True)
class Interval:
    """Half-open interval [low, high) with optional payload."""

    low: float
    high: float
    value: Any = None


class _AVLIntervalNode:
    __slots__ = ("low", "intervals", "max_high", "height", "left", "right")

    def __init__(self, low: float, interval: Interval) -> None:
        self.low = low
        self.intervals: list[Interval] = [interval]
        self.max_high = interval.high
        self.height = 1
        self.left: _AVLIntervalNode | None = None
        self.right: _AVLIntervalNode | None = None


def _node_height(node: _AVLIntervalNode | None) -> int:
    return node.height if node is not None else 0


def _node_max_high(node: _AVLIntervalNode | None) -> float:
    return node.max_high if node is not None else -math.inf


def _update_node(node: _AVLIntervalNode) -> None:
    node.height = 1 + max(_node_height(node.left), _node_height(node.right))
    local_max = node.intervals[0].high
    node.max_high = max(local_max, _node_max_high(node.left), _node_max_high(node.right))


def _rotate_right(y: _AVLIntervalNode) -> _AVLIntervalNode:
    x = y.left
    assert x is not None
    t2 = x.right
    x.right = y
    y.left = t2
    _update_node(y)
    _update_node(x)
    return x


def _rotate_left(x: _AVLIntervalNode) -> _AVLIntervalNode:
    y = x.right
    assert y is not None
    t2 = y.left
    y.left = x
    x.right = t2
    _update_node(x)
    _update_node(y)
    return y


def _rebalance(node: _AVLIntervalNode) -> _AVLIntervalNode:
    _update_node(node)
    balance = _node_height(node.left) - _node_height(node.right)
    if balance > 1:
        assert node.left is not None
        if _node_height(node.left.left) < _node_height(node.left.right):
            node.left = _rotate_left(node.left)
        return _rotate_right(node)
    if balance < -1:
        assert node.right is not None
        if _node_height(node.right.right) < _node_height(node.right.left):
            node.right = _rotate_right(node.right)
        return _rotate_left(node)
    return node


class IntervalTree:
    """AVL-augmented half-open interval tree supporting O(log n + k) overlap queries."""

    def __init__(self, intervals: Iterable[Interval | tuple[float, float] | tuple[float, float, Any]] = ()) -> None:
        self._root: _AVLIntervalNode | None = None
        self._count = 0
        for item in intervals:
            if isinstance(item, Interval):
                self.insert(item.low, item.high, item.value)
            elif len(item) == 2:
                self.insert(item[0], item[1])
            else:
                self.insert(item[0], item[1], item[2])

    def __len__(self) -> int:
        return self._count

    def insert(self, low: float, high: float, value: Any = None) -> Interval:
        """Insert a non-empty half-open interval [low, high) in O(log n)."""
        q_low = _quantize_bound(low)
        q_high = _quantize_bound(high)
        if q_low >= q_high:
            raise FtaKernelError("FAC_INTERVAL_INVALID", f"Half-open interval requires low < high, got [{low}, {high})")
        interval = Interval(low=q_low, high=q_high, value=value)
        self._root = self._insert_node(self._root, interval)
        self._count += 1
        return interval

    def _insert_node(self, node: _AVLIntervalNode | None, interval: Interval) -> _AVLIntervalNode:
        if node is None:
            return _AVLIntervalNode(interval.low, interval)
        if interval.low < node.low:
            node.left = self._insert_node(node.left, interval)
        elif interval.low > node.low:
            node.right = self._insert_node(node.right, interval)
        else:
            idx = 0
            while idx < len(node.intervals) and node.intervals[idx].high > interval.high:
                idx += 1
            node.intervals.insert(idx, interval)
        return _rebalance(node)

    def query(self, low: float, high: float | None = None) -> list[Interval]:
        """Query point (low <= p < high) or half-open interval [low, high) overlap in O(log n + k)."""
        if high is None:
            return self.query_point(low)
        q_low = _quantize_bound(low)
        q_high = _quantize_bound(high)
        if q_low >= q_high:
            return []
        out: list[Interval] = []
        self._query_range(self._root, q_low, q_high, out)
        return out

    def query_point(self, point: float) -> list[Interval]:
        """Return all half-open intervals [low, high) containing point (low <= point < high)."""
        q_point = _quantize_bound(point)
        out: list[Interval] = []
        self._query_point_node(self._root, q_point, out)
        return out

    def _query_range(
        self,
        node: _AVLIntervalNode | None,
        q_low: float,
        q_high: float,
        out: list[Interval],
    ) -> None:
        if node is None or node.max_high <= q_low:
            return
        if node.left is not None and node.left.max_high > q_low:
            self._query_range(node.left, q_low, q_high, out)
        if node.low < q_high:
            for iv in node.intervals:
                if iv.high <= q_low:
                    break
                out.append(iv)
            if node.right is not None and node.right.max_high > q_low:
                self._query_range(node.right, q_low, q_high, out)

    def _query_point_node(
        self,
        node: _AVLIntervalNode | None,
        q_point: float,
        out: list[Interval],
    ) -> None:
        if node is None or node.max_high <= q_point:
            return
        if node.left is not None and node.left.max_high > q_point:
            self._query_point_node(node.left, q_point, out)
        if node.low <= q_point:
            for iv in node.intervals:
                if iv.high <= q_point:
                    break
                out.append(iv)
            if node.right is not None and node.right.max_high > q_point:
                self._query_point_node(node.right, q_point, out)


@dataclass(frozen=True, slots=True)
class ViterbiStep:
    """Single lattice slice for 2-best Viterbi decoding."""

    step_id: str
    states: tuple[str, ...]
    emission: Mapping[str, float]


@dataclass(frozen=True, slots=True)
class ViterbiCandidate:
    """Decoded trajectory and cumulative score."""

    path: tuple[str, ...]
    score: float


@dataclass(frozen=True, slots=True)
class Viterbi2BestResult:
    """Optimal primary trajectory, runner-up trajectory, and structural margin."""

    primary: ViterbiCandidate
    runner_up: ViterbiCandidate | None
    margin: float


def solve_viterbi_2best(
    steps: Sequence[ViterbiStep],
    transition_fn: Callable[[str, str], float],
) -> Viterbi2BestResult:
    """Exact 2-best Viterbi decoder preserving -inf barrier masks."""
    if not steps:
        return Viterbi2BestResult(
            primary=ViterbiCandidate(path=(), score=0.0),
            runner_up=None,
            margin=math.inf,
        )

    beam: dict[str, list[ViterbiCandidate]] = {}
    first = steps[0]
    for st in first.states:
        em = float(first.emission.get(st, -math.inf))
        if math.isfinite(em):
            beam[st] = [ViterbiCandidate(path=(st,), score=em)]

    for t in range(1, len(steps)):
        step = steps[t]
        next_beam: dict[str, list[ViterbiCandidate]] = {}
        for to_st in step.states:
            em = float(step.emission.get(to_st, -math.inf))
            if not math.isfinite(em):
                continue
            cands: list[ViterbiCandidate] = []
            for from_st, prev_list in beam.items():
                tr = float(transition_fn(from_st, to_st))
                if not math.isfinite(tr):
                    continue
                for prev in prev_list:
                    cands.append(
                        ViterbiCandidate(
                            path=prev.path + (to_st,),
                            score=prev.score + tr + em,
                        )
                    )
            cands.sort(key=lambda c: c.score, reverse=True)
            if cands:
                next_beam[to_st] = cands[:2]
        beam = next_beam

    all_cands: list[ViterbiCandidate] = []
    for lst in beam.values():
        all_cands.extend(lst)
    all_cands.sort(key=lambda c: c.score, reverse=True)

    if not all_cands:
        return Viterbi2BestResult(
            primary=ViterbiCandidate(path=(), score=-math.inf),
            runner_up=None,
            margin=0.0,
        )

    primary = all_cands[0]
    runner_up = all_cands[1] if len(all_cands) > 1 else None
    margin = primary.score - runner_up.score if runner_up is not None else math.inf
    return Viterbi2BestResult(primary=primary, runner_up=runner_up, margin=margin)


@dataclass(frozen=True, slots=True)
class PolarityForce:
    """Time-invariant +1 anchor / -1 repulsion force (∂w/∂epoch ≡ 0)."""

    id: str
    polarity: Literal[1, -1]
    weight: float
    activation: float


@dataclass(frozen=True, slots=True)
class DualPolarityResult:
    """Aggregated dual-polarity energy field."""

    anchor_energy: float
    repulsion_energy: float
    net_field: float
    dominant_polarity: Literal[1, -1, 0]


def evaluate_dual_polarity_field(terms: Sequence[PolarityForce]) -> DualPolarityResult:
    """Evaluate exact +1 attract / -1 repel field with strict zero-epoch-decay invariance."""
    anchor_energy = 0.0
    repulsion_energy = 0.0
    for f in terms:
        if f.polarity not in (1, -1):
            raise ValueError(f"PolarityForce polarity must be 1 or -1, got {f.polarity!r}")
        w = max(0.0, float(f.weight) if math.isfinite(f.weight) else 0.0)
        a = max(0.0, min(1.0, float(f.activation) if math.isfinite(f.activation) else 0.0))
        if f.polarity == 1:
            anchor_energy += w * a
        else:
            repulsion_energy += w * a
    net_field = anchor_energy - repulsion_energy
    if net_field > 1e-9:
        dominant: Literal[1, -1, 0] = 1
    elif net_field < -1e-9:
        dominant = -1
    else:
        dominant = 0
    return DualPolarityResult(
        anchor_energy=anchor_energy,
        repulsion_energy=repulsion_energy,
        net_field=net_field,
        dominant_polarity=dominant,
    )


class DualPolarityField:
    """Object wrapper around evaluate_dual_polarity_field."""

    @staticmethod
    def score(terms: Sequence[PolarityForce]) -> DualPolarityResult:
        return evaluate_dual_polarity_field(terms)
