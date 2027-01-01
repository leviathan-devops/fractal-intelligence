"""FcpDag: Kahn topological sort, deterministic cycle refusal, 1/2/3-hop blast propagation."""

from __future__ import annotations

import heapq
from dataclasses import dataclass
from typing import Any, Iterable, Sequence

from .tensor import FtaKernelError


class FcpDagCycleError(FtaKernelError):
    """Raised when FcpDag detects a dependency cycle during Kahn topological sorting."""

    def __init__(self, cycle_nodes: Sequence[str], message: str | None = None) -> None:
        nodes = tuple(sorted(set(cycle_nodes)))
        msg = message or f"FAC_DAG_CYCLE: cycle detected involving nodes [{', '.join(nodes)}]"
        super().__init__("FAC_DAG_CYCLE", msg, detail={"cycle_nodes": list(nodes)})
        self.cycle_nodes = nodes


@dataclass(frozen=True, slots=True)
class DagEdge:
    """Directed edge source -> target in the FCP dependency/impact DAG."""

    source: str
    target: str
    kind: str = "depends_on"


@dataclass(frozen=True, slots=True)
class FcpBlastResult:
    """Topological order, 1/2/3-hop blast sets, and orphan reachability audit."""

    topological_order: tuple[str, ...]
    seeds: tuple[str, ...]
    h1: tuple[str, ...]
    h2: tuple[str, ...]
    h3: tuple[str, ...]
    total_impacted: int
    orphan_nodes: tuple[str, ...]

    def to_dict(self) -> dict[str, Any]:
        return {
            "topological_order": list(self.topological_order),
            "seeds": list(self.seeds),
            "blast_hops": {
                "h1": list(self.h1),
                "h2": list(self.h2),
                "h3": list(self.h3),
                "counts": {
                    "h1": len(self.h1),
                    "h2": len(self.h2),
                    "h3": len(self.h3),
                    "total": self.total_impacted,
                },
            },
            "orphan_nodes": list(self.orphan_nodes),
        }


class FcpDag:
    """Directed acyclic graph with deterministic Kahn sort and 3-hop blast propagation."""

    def __init__(
        self,
        nodes: Iterable[str],
        edges: Iterable[DagEdge | tuple[str, str]],
        entrypoints: Iterable[str] = (),
    ) -> None:
        node_set: set[str] = set()
        for n in nodes:
            node_set.add(str(n))
        norm_edges: list[DagEdge] = []
        for e in edges:
            edge = e if isinstance(e, DagEdge) else DagEdge(source=str(e[0]), target=str(e[1]))
            node_set.add(edge.source)
            node_set.add(edge.target)
            norm_edges.append(edge)

        self.nodes: tuple[str, ...] = tuple(sorted(node_set))
        self.edges: tuple[DagEdge, ...] = tuple(
            sorted(set(norm_edges), key=lambda e: (e.source, e.target, e.kind))
        )
        self.entrypoints: tuple[str, ...] = tuple(sorted(set(str(x) for x in entrypoints if str(x) in node_set)))
        self._adj: dict[str, list[str]] = {n: [] for n in self.nodes}
        for e in self.edges:
            if e.target not in self._adj[e.source]:
                self._adj[e.source].append(e.target)
        for n in self.nodes:
            self._adj[n].sort()

    def topological_sort(self) -> tuple[str, ...]:
        """Deterministic Kahn topological sort; raises FcpDagCycleError on any cycle."""
        indegree: dict[str, int] = {n: 0 for n in self.nodes}
        for u in self.nodes:
            for v in self._adj[u]:
                indegree[v] += 1

        heap: list[str] = [n for n in self.nodes if indegree[n] == 0]
        heapq.heapify(heap)
        order: list[str] = []

        while heap:
            u = heapq.heappop(heap)
            order.append(u)
            for v in self._adj[u]:
                indegree[v] -= 1
                if indegree[v] == 0:
                    heapq.heappush(heap, v)

        if len(order) != len(self.nodes):
            remaining = [n for n in self.nodes if n not in set(order)]
            raise FcpDagCycleError(remaining)
        return tuple(order)

    def reachable_from_entrypoints(self) -> tuple[str, ...]:
        """Return sorted nodes reachable from declared entrypoints."""
        if not self.entrypoints:
            return self.nodes
        visited: set[str] = set()
        stack = list(self.entrypoints)
        for ep in stack:
            visited.add(ep)
        while stack:
            u = stack.pop()
            for v in self._adj[u]:
                if v not in visited:
                    visited.add(v)
                    stack.append(v)
        return tuple(sorted(visited))

    def propagate_blast(self, seeds: Sequence[str], max_hops: int = 3) -> FcpBlastResult:
        """Compute acyclic Kahn order + disjoint 1/2/3-hop blast sets from seed nodes."""
        if max_hops < 1 or max_hops > 3:
            raise FtaKernelError("SCHEMA_MISMATCH", f"max_hops must be in [1, 3], got {max_hops}")
        topo = self.topological_sort()
        node_set = set(self.nodes)
        for s in seeds:
            if s not in node_set:
                raise FtaKernelError("SCHEMA_MISMATCH", f"Blast seed '{s}' not found in FcpDag nodes")

        seed_tuple = tuple(sorted(set(seeds)))
        seen: set[str] = set(seed_tuple)
        frontier: set[str] = set(seed_tuple)
        hops: list[tuple[str, ...]] = []

        for _ in range(max_hops):
            next_layer: set[str] = set()
            for u in frontier:
                for v in self._adj[u]:
                    if v not in seen:
                        next_layer.add(v)
            seen.update(next_layer)
            hops.append(tuple(sorted(next_layer)))
            frontier = next_layer

        while len(hops) < 3:
            hops.append(())

        reachable = set(self.reachable_from_entrypoints())
        orphans = tuple(sorted(n for n in self.nodes if n not in reachable))
        total_impacted = len(hops[0]) + len(hops[1]) + len(hops[2])
        return FcpBlastResult(
            topological_order=topo,
            seeds=seed_tuple,
            h1=hops[0],
            h2=hops[1],
            h3=hops[2],
            total_impacted=total_impacted,
            orphan_nodes=orphans,
        )
