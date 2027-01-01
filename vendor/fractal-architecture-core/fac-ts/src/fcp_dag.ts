/**
 * fcp_dag.ts — Deterministic Kahn topological sort, cycle refusal, and 1/2/3-hop blast propagation.
 */

import { FtaKernelError } from "./tensor";

export class FcpDagCycleError extends FtaKernelError {
  readonly cycleNodes: ReadonlyArray<string>;

  constructor(cycleNodes: ReadonlyArray<string>, message?: string) {
    const sorted = [...new Set(cycleNodes)].sort();
    super(
      "FAC_DAG_CYCLE",
      message ?? `FAC_DAG_CYCLE: cycle detected involving nodes [${sorted.join(", ")}]`,
      { cycle_nodes: sorted }
    );
    this.name = "FcpDagCycleError";
    this.cycleNodes = sorted;
  }
}

export interface DagEdge {
  readonly source: string;
  readonly target: string;
  readonly kind?: string;
}

export interface FcpBlastResult {
  readonly topologicalOrder: ReadonlyArray<string>;
  readonly seeds: ReadonlyArray<string>;
  readonly h1: ReadonlyArray<string>;
  readonly h2: ReadonlyArray<string>;
  readonly h3: ReadonlyArray<string>;
  readonly totalImpacted: number;
  readonly orphanNodes: ReadonlyArray<string>;
}

export class FcpDag {
  readonly nodes: ReadonlyArray<string>;
  readonly edges: ReadonlyArray<Required<DagEdge>>;
  readonly entrypoints: ReadonlyArray<string>;
  private readonly adj: Map<string, string[]>;

  constructor(
    nodes: Iterable<string>,
    edges: Iterable<DagEdge | readonly [string, string]>,
    entrypoints: Iterable<string> = []
  ) {
    const nodeSet = new Set<string>();
    for (const n of nodes) nodeSet.add(String(n));

    const edgeMap = new Map<string, Required<DagEdge>>();
    for (const e of edges) {
      const edge: Required<DagEdge> = Array.isArray(e)
        ? { source: String(e[0]), target: String(e[1]), kind: "depends_on" }
        : { source: String((e as DagEdge).source), target: String((e as DagEdge).target), kind: (e as DagEdge).kind ?? "depends_on" };
      nodeSet.add(edge.source);
      nodeSet.add(edge.target);
      edgeMap.set(`${edge.source}\0${edge.target}\0${edge.kind}`, edge);
    }

    this.nodes = [...nodeSet].sort();
    this.edges = [...edgeMap.values()].sort((a, b) =>
      a.source !== b.source
        ? a.source < b.source ? -1 : 1
        : a.target !== b.target
          ? a.target < b.target ? -1 : 1
          : a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0
    );
    this.entrypoints = [...new Set([...entrypoints].map(String).filter((x) => nodeSet.has(x)))].sort();

    this.adj = new Map<string, string[]>();
    for (const n of this.nodes) this.adj.set(n, []);
    for (const e of this.edges) {
      const list = this.adj.get(e.source)!;
      if (!list.includes(e.target)) list.push(e.target);
    }
    for (const list of this.adj.values()) list.sort();
  }

  topologicalSort(): string[] {
    const indegree = new Map<string, number>();
    for (const n of this.nodes) indegree.set(n, 0);
    for (const n of this.nodes) {
      for (const v of this.adj.get(n)!) {
        indegree.set(v, (indegree.get(v) ?? 0) + 1);
      }
    }

    const ready = this.nodes.filter((n) => indegree.get(n) === 0).sort();
    const order: string[] = [];

    while (ready.length > 0) {
      const u = ready.shift()!;
      order.push(u);
      for (const v of this.adj.get(u)!) {
        const nextDeg = (indegree.get(v) ?? 0) - 1;
        indegree.set(v, nextDeg);
        if (nextDeg === 0) {
          ready.push(v);
          ready.sort();
        }
      }
    }

    if (order.length !== this.nodes.length) {
      const done = new Set(order);
      const remaining = this.nodes.filter((n) => !done.has(n));
      throw new FcpDagCycleError(remaining);
    }
    return order;
  }

  reachableFromEntrypoints(): string[] {
    if (this.entrypoints.length === 0) return [...this.nodes];
    const visited = new Set<string>(this.entrypoints);
    const stack = [...this.entrypoints];
    while (stack.length > 0) {
      const u = stack.pop()!;
      for (const v of this.adj.get(u)!) {
        if (!visited.has(v)) {
          visited.add(v);
          stack.push(v);
        }
      }
    }
    return [...visited].sort();
  }

  propagateBlast(seeds: ReadonlyArray<string>, maxHops = 3): FcpBlastResult {
    if (maxHops < 1 || maxHops > 3) {
      throw new FtaKernelError("SCHEMA_MISMATCH", `maxHops must be in [1, 3], got ${maxHops}`);
    }
    const topo = this.topologicalSort();
    const nodeSet = new Set(this.nodes);
    for (const s of seeds) {
      if (!nodeSet.has(s)) {
        throw new FtaKernelError("SCHEMA_MISMATCH", `Blast seed '${s}' not found in FcpDag nodes`);
      }
    }

    const seedSorted = [...new Set(seeds)].sort();
    const seen = new Set<string>(seedSorted);
    let frontier = new Set<string>(seedSorted);
    const hops: string[][] = [];

    for (let h = 0; h < maxHops; h++) {
      const nextLayer = new Set<string>();
      for (const u of frontier) {
        for (const v of this.adj.get(u)!) {
          if (!seen.has(v)) nextLayer.add(v);
        }
      }
      for (const v of nextLayer) seen.add(v);
      hops.push([...nextLayer].sort());
      frontier = nextLayer;
    }
    while (hops.length < 3) hops.push([]);

    const reachable = new Set(this.reachableFromEntrypoints());
    const orphanNodes = this.nodes.filter((n) => !reachable.has(n));
    const totalImpacted = hops[0]!.length + hops[1]!.length + hops[2]!.length;
    return {
      topologicalOrder: topo,
      seeds: seedSorted,
      h1: hops[0]!,
      h2: hops[1]!,
      h3: hops[2]!,
      totalImpacted,
      orphanNodes,
    };
  }
}
