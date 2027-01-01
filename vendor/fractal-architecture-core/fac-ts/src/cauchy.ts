/**
 * cauchy.ts — CauchyFactorGraph IRLS solver, IntervalTree, Viterbi2Best, and DualPolarityField.
 */

import { FtaKernelError } from "./tensor";

export class UnanchoredFactorGraphError extends FtaKernelError {
  constructor(message = "UNANCHORED_FACTOR_GRAPH", detail: Record<string, unknown> = {}) {
    super("UNANCHORED_FACTOR_GRAPH", message, detail);
    this.name = "UnanchoredFactorGraphError";
  }
}

export interface AnchorFactor {
  readonly node: number;
  readonly target: number;
  readonly weight: number;
}

export interface PairwiseFactor {
  readonly i: number;
  readonly j: number;
  readonly delta: number;
  readonly weight: number;
}

function checkConnectedAnchors(
  nodeCount: number,
  anchors: ReadonlyArray<AnchorFactor>,
  edges: ReadonlyArray<PairwiseFactor>
): void {
  const adj: number[][] = Array.from({ length: nodeCount }, () => []);
  for (const e of edges) {
    if (e.i < 0 || e.i >= nodeCount || e.j < 0 || e.j >= nodeCount) {
      throw new RangeError(`Edge (${e.i}, ${e.j}) out of range for nodeCount=${nodeCount}`);
    }
    adj[e.i]!.push(e.j);
    adj[e.j]!.push(e.i);
  }

  const anchored = new Set<number>();
  for (const a of anchors) {
    if (a.node < 0 || a.node >= nodeCount) {
      throw new RangeError(`Anchor node ${a.node} out of range for nodeCount=${nodeCount}`);
    }
    if (a.weight > 0) anchored.add(a.node);
  }

  const visited = new Uint8Array(nodeCount);
  for (let start = 0; start < nodeCount; start++) {
    if (visited[start]) continue;
    const stack = [start];
    visited[start] = 1;
    let hasAnchor = false;
    while (stack.length > 0) {
      const u = stack.pop()!;
      if (anchored.has(u)) hasAnchor = true;
      for (const v of adj[u]!) {
        if (!visited[v]) {
          visited[v] = 1;
          stack.push(v);
        }
      }
    }
    if (!hasAnchor) {
      throw new UnanchoredFactorGraphError(
        `Connected component containing node ${start} has 0 hard anchors`,
        { componentStart: start, nNodes: nodeCount }
      );
    }
  }
}

function weightedMedian(samples: ReadonlyArray<readonly [number, number]>): number | null {
  const pos = samples.filter(([v, w]) => w > 0 && Number.isFinite(v) && Number.isFinite(w));
  if (pos.length === 0) return null;
  pos.sort((a, b) => a[0] - b[0]);
  let totalW = 0;
  for (const [, w] of pos) totalW += w;
  const halfW = 0.5 * totalW;
  let acc = 0;
  for (let idx = 0; idx < pos.length; idx++) {
    const [val, w] = pos[idx]!;
    acc += w;
    if (acc > halfW) return val;
    if (acc === halfW && idx + 1 < pos.length) return 0.5 * (val + pos[idx + 1]![0]);
    if (acc >= halfW) return val;
  }
  return pos[pos.length - 1]![0];
}

function cauchyObjective(
  x: ReadonlyArray<number>,
  anchors: ReadonlyArray<AnchorFactor>,
  edges: ReadonlyArray<PairwiseFactor>,
  c2: number
): number {
  let total = 0;
  for (const a of anchors) {
    if (a.weight <= 0) continue;
    const r = x[a.node]! - a.target;
    total += 0.5 * a.weight * c2 * Math.log1p((r * r) / c2);
  }
  for (const e of edges) {
    if (e.weight <= 0) continue;
    const r = x[e.j]! - x[e.i]! - e.delta;
    total += 0.5 * e.weight * c2 * Math.log1p((r * r) / c2);
  }
  return total;
}

function bfsInit(
  nodeCount: number,
  anchors: ReadonlyArray<AnchorFactor>,
  edges: ReadonlyArray<PairwiseFactor>
): number[] {
  const x = new Array<number>(nodeCount).fill(0);
  const initVisited = new Uint8Array(nodeCount);
  const bfsQ: number[] = [];
  for (const a of anchors) {
    if (a.weight > 0) {
      x[a.node] = Number(a.target);
      if (!initVisited[a.node]) {
        initVisited[a.node] = 1;
        bfsQ.push(a.node);
      }
    }
  }
  let qi = 0;
  while (qi < bfsQ.length) {
    const u = bfsQ[qi++]!;
    for (const e of edges) {
      if (e.i === u && !initVisited[e.j]) {
        x[e.j] = x[u]! + e.delta;
        initVisited[e.j] = 1;
        bfsQ.push(e.j);
      } else if (e.j === u && !initVisited[e.i]) {
        x[e.i] = x[u]! - e.delta;
        initVisited[e.i] = 1;
        bfsQ.push(e.i);
      }
    }
  }
  return x;
}

function jacobiWeightedMedianRelax(
  xInit: ReadonlyArray<number>,
  anchors: ReadonlyArray<AnchorFactor>,
  edges: ReadonlyArray<PairwiseFactor>,
  passes = 4
): number[] {
  let x = [...xInit];
  const n = x.length;
  for (let pass = 0; pass < passes; pass++) {
    const nxt = [...x];
    for (let u = 0; u < n; u++) {
      const cands: Array<readonly [number, number]> = [];
      for (const a of anchors) {
        if (a.node === u && a.weight > 0) {
          cands.push([Number(a.target), Number(a.weight)]);
        }
      }
      for (const e of edges) {
        if (e.weight <= 0) continue;
        if (e.i === u) {
          cands.push([x[e.j]! - e.delta, Number(e.weight)]);
        } else if (e.j === u) {
          cands.push([x[e.i]! + e.delta, Number(e.weight)]);
        }
      }
      const med = weightedMedian(cands);
      if (med !== null) nxt[u] = med;
    }
    x = nxt;
  }
  return x;
}

function runCauchyIrls(
  xInit: ReadonlyArray<number>,
  anchors: ReadonlyArray<AnchorFactor>,
  edges: ReadonlyArray<PairwiseFactor>,
  c2: number,
  maxIter: number,
  tol: number
): number[] {
  const x = [...xInit];
  const nodeCount = x.length;
  for (let it = 0; it < maxIter; it++) {
    let maxDelta = 0;
    for (let u = 0; u < nodeCount; u++) {
      let num = 0;
      let den = 0;
      for (const a of anchors) {
        if (a.node !== u) continue;
        const r = x[u]! - a.target;
        const w = a.weight / (1 + (r * r) / c2);
        num += w * a.target;
        den += w;
      }
      for (const e of edges) {
        if (e.i === u) {
          const target = x[e.j]! - e.delta;
          const r = x[u]! - target;
          const w = e.weight / (1 + (r * r) / c2);
          num += w * target;
          den += w;
        } else if (e.j === u) {
          const target = x[e.i]! + e.delta;
          const r = x[u]! - target;
          const w = e.weight / (1 + (r * r) / c2);
          num += w * target;
          den += w;
        }
      }
      if (den > 1e-12) {
        const updated = num / den;
        const delta = Math.abs(updated - x[u]!);
        if (delta > maxDelta) maxDelta = delta;
        x[u] = updated;
      }
    }
    if (tol > 0 && maxDelta < tol) break;
  }
  return x;
}

export function solveCauchyFactorGraph(
  nodeCount: number,
  anchors: ReadonlyArray<AnchorFactor>,
  edges: ReadonlyArray<PairwiseFactor>,
  scaleC = 1.0,
  maxIter = 80,
  tol = 1e-7
): number[] {
  if (nodeCount <= 0) return [];
  for (const a of anchors) {
    if (!Number.isFinite(a.target) || !Number.isFinite(a.weight) || a.weight < 0) {
      throw new Error(`FAC_CAUCHY_NON_FINITE_INPUT: invalid anchor node=${a.node} target=${a.target} weight=${a.weight}`);
    }
  }
  for (const e of edges) {
    if (!Number.isFinite(e.delta) || !Number.isFinite(e.weight) || e.weight < 0) {
      throw new Error(`FAC_CAUCHY_NON_FINITE_INPUT: invalid edge (${e.i},${e.j}) delta=${e.delta} weight=${e.weight}`);
    }
  }
  checkConnectedAnchors(nodeCount, anchors, edges);

  const c2 = Math.max(1e-12, scaleC * scaleC);
  const xFwd = bfsInit(nodeCount, anchors, edges);
  const xRev = bfsInit(nodeCount, [...anchors].reverse(), [...edges].reverse());
  const edgesByWt = [...edges].sort((a, b) => b.weight - a.weight);
  const xWt = jacobiWeightedMedianRelax(bfsInit(nodeCount, anchors, edgesByWt), anchors, edges, 4);
  const xMed = jacobiWeightedMedianRelax(xFwd, anchors, edges, 4);
  let gncX = [...xWt];
  const gncIters = Math.max(12, Math.floor(maxIter / 4));
  for (const mult of [1000.0, 50.0, 4.0]) {
    gncX = runCauchyIrls(gncX, anchors, edges, Math.max(c2, c2 * mult * mult), gncIters, tol * 10.0);
  }

  let bestX: number[] | null = null;
  let bestObj = Number.POSITIVE_INFINITY;
  for (const initX of [xFwd, xRev, xWt, xMed, gncX]) {
    const cand = runCauchyIrls(initX, anchors, edges, c2, maxIter, tol);
    const obj = cauchyObjective(cand, anchors, edges, c2);
    if (bestX === null || obj < bestObj - 1e-15) {
      bestObj = obj;
      bestX = cand;
    }
  }
  return bestX!;
}

export const CauchyFactorGraph = {
  solve: solveCauchyFactorGraph,
};

function quantizeBound(val: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) {
    throw new Error(`Interval bound must be finite, got ${String(val)}`);
  }
  return Math.round(num * 1e12) / 1e12;
}

export interface Interval<T = unknown> {
  readonly low: number;
  readonly high: number;
  readonly value: T;
}

class AVLIntervalNode<T = unknown> {
  low: number;
  intervals: Interval<T>[];
  maxHigh: number;
  height: number;
  left: AVLIntervalNode<T> | null = null;
  right: AVLIntervalNode<T> | null = null;

  constructor(low: number, interval: Interval<T>) {
    this.low = low;
    this.intervals = [interval];
    this.maxHigh = interval.high;
    this.height = 1;
  }
}

function nodeHeight<T>(n: AVLIntervalNode<T> | null): number {
  return n ? n.height : 0;
}

function nodeMaxHigh<T>(n: AVLIntervalNode<T> | null): number {
  return n ? n.maxHigh : Number.NEGATIVE_INFINITY;
}

function updateNode<T>(n: AVLIntervalNode<T>): void {
  n.height = 1 + Math.max(nodeHeight(n.left), nodeHeight(n.right));
  const localMax = n.intervals[0]!.high;
  n.maxHigh = Math.max(localMax, nodeMaxHigh(n.left), nodeMaxHigh(n.right));
}

function rotateRight<T>(y: AVLIntervalNode<T>): AVLIntervalNode<T> {
  const x = y.left!;
  const t2 = x.right;
  x.right = y;
  y.left = t2;
  updateNode(y);
  updateNode(x);
  return x;
}

function rotateLeft<T>(x: AVLIntervalNode<T>): AVLIntervalNode<T> {
  const y = x.right!;
  const t2 = y.left;
  y.left = x;
  x.right = t2;
  updateNode(x);
  updateNode(y);
  return y;
}

function rebalance<T>(node: AVLIntervalNode<T>): AVLIntervalNode<T> {
  updateNode(node);
  const bal = nodeHeight(node.left) - nodeHeight(node.right);
  if (bal > 1) {
    if (nodeHeight(node.left!.left) < nodeHeight(node.left!.right)) {
      node.left = rotateLeft(node.left!);
    }
    return rotateRight(node);
  }
  if (bal < -1) {
    if (nodeHeight(node.right!.right) < nodeHeight(node.right!.left)) {
      node.right = rotateRight(node.right!);
    }
    return rotateLeft(node);
  }
  return node;
}

export class IntervalTree<T = unknown> {
  private root: AVLIntervalNode<T> | null = null;
  private count = 0;

  constructor(intervals: ReadonlyArray<Interval<T> | readonly [number, number] | readonly [number, number, T]> = []) {
    for (const item of intervals) {
      if (Array.isArray(item)) {
        if (item.length === 2) this.insert(item[0], item[1], null as T);
        else this.insert(item[0], item[1], item[2] as T);
      } else {
        const iv = item as Interval<T>;
        this.insert(iv.low, iv.high, iv.value);
      }
    }
  }

  get length(): number {
    return this.count;
  }

  insert(low: number, high: number, value: T = null as T): Interval<T> {
    const qLow = quantizeBound(low);
    const qHigh = quantizeBound(high);
    if (qLow >= qHigh) {
      throw new FtaKernelError("FAC_INTERVAL_INVALID", `Half-open interval requires low < high, got [${low}, ${high})`);
    }
    const interval: Interval<T> = { low: qLow, high: qHigh, value };
    this.root = this.insertNode(this.root, interval);
    this.count += 1;
    return interval;
  }

  private insertNode(node: AVLIntervalNode<T> | null, interval: Interval<T>): AVLIntervalNode<T> {
    if (!node) return new AVLIntervalNode(interval.low, interval);
    if (interval.low < node.low) {
      node.left = this.insertNode(node.left, interval);
    } else if (interval.low > node.low) {
      node.right = this.insertNode(node.right, interval);
    } else {
      let idx = 0;
      while (idx < node.intervals.length && node.intervals[idx]!.high > interval.high) idx++;
      node.intervals.splice(idx, 0, interval);
    }
    return rebalance(node);
  }

  query(low: number, high?: number): Interval<T>[] {
    if (high === undefined) return this.queryPoint(low);
    const qLow = quantizeBound(low);
    const qHigh = quantizeBound(high);
    if (qLow >= qHigh) return [];
    const out: Interval<T>[] = [];
    this.queryRangeNode(this.root, qLow, qHigh, out);
    return out;
  }

  queryPoint(point: number): Interval<T>[] {
    const qPoint = quantizeBound(point);
    const out: Interval<T>[] = [];
    this.queryPointNode(this.root, qPoint, out);
    return out;
  }

  private queryRangeNode(node: AVLIntervalNode<T> | null, qLow: number, qHigh: number, out: Interval<T>[]): void {
    if (!node || node.maxHigh <= qLow) return;
    if (node.left && node.left.maxHigh > qLow) this.queryRangeNode(node.left, qLow, qHigh, out);
    if (node.low < qHigh) {
      for (const iv of node.intervals) {
        if (iv.high <= qLow) break;
        out.push(iv);
      }
      if (node.right && node.right.maxHigh > qLow) this.queryRangeNode(node.right, qLow, qHigh, out);
    }
  }

  private queryPointNode(node: AVLIntervalNode<T> | null, qPoint: number, out: Interval<T>[]): void {
    if (!node || node.maxHigh <= qPoint) return;
    if (node.left && node.left.maxHigh > qPoint) this.queryPointNode(node.left, qPoint, out);
    if (node.low <= qPoint) {
      for (const iv of node.intervals) {
        if (iv.high <= qPoint) break;
        out.push(iv);
      }
      if (node.right && node.right.maxHigh > qPoint) this.queryPointNode(node.right, qPoint, out);
    }
  }
}

export interface ViterbiStep {
  readonly stepId: string;
  readonly states: ReadonlyArray<string>;
  readonly emission: Readonly<Record<string, number>>;
}

export interface ViterbiCandidate {
  readonly path: ReadonlyArray<string>;
  readonly score: number;
}

export interface Viterbi2BestResult {
  readonly primary: ViterbiCandidate;
  readonly runnerUp: ViterbiCandidate | null;
  readonly margin: number;
}

export function solveViterbi2Best(
  steps: ReadonlyArray<ViterbiStep>,
  transitionFn: (fromState: string, toState: string) => number
): Viterbi2BestResult {
  if (steps.length === 0) {
    return { primary: { path: [], score: 0 }, runnerUp: null, margin: Number.POSITIVE_INFINITY };
  }
  let beam = new Map<string, ViterbiCandidate[]>();
  const first = steps[0]!;
  for (const st of first.states) {
    const em = first.emission[st] ?? Number.NEGATIVE_INFINITY;
    if (Number.isFinite(em)) {
      beam.set(st, [{ path: [st], score: em }]);
    }
  }
  for (let t = 1; t < steps.length; t++) {
    const step = steps[t]!;
    const nextBeam = new Map<string, ViterbiCandidate[]>();
    for (const toSt of step.states) {
      const em = step.emission[toSt] ?? Number.NEGATIVE_INFINITY;
      if (!Number.isFinite(em)) continue;
      const cands: ViterbiCandidate[] = [];
      for (const [fromSt, prevList] of beam.entries()) {
        const tr = transitionFn(fromSt, toSt);
        if (!Number.isFinite(tr)) continue;
        for (const prev of prevList) {
          cands.push({ path: [...prev.path, toSt], score: prev.score + tr + em });
        }
      }
      cands.sort((a, b) => b.score - a.score);
      if (cands.length > 0) nextBeam.set(toSt, cands.slice(0, 2));
    }
    beam = nextBeam;
  }
  const all: ViterbiCandidate[] = [];
  for (const lst of beam.values()) all.push(...lst);
  all.sort((a, b) => b.score - a.score);
  if (all.length === 0) {
    return { primary: { path: [], score: Number.NEGATIVE_INFINITY }, runnerUp: null, margin: 0 };
  }
  const primary = all[0]!;
  const runnerUp = all[1] ?? null;
  const margin = runnerUp ? primary.score - runnerUp.score : Number.POSITIVE_INFINITY;
  return { primary, runnerUp, margin };
}

export interface PolarityForce {
  readonly id: string;
  readonly polarity: 1 | -1;
  readonly weight: number;
  readonly activation: number;
}

export interface DualPolarityResult {
  readonly anchorEnergy: number;
  readonly repulsionEnergy: number;
  readonly netField: number;
  readonly dominantPolarity: 1 | -1 | 0;
}

export function evaluateDualPolarityField(terms: ReadonlyArray<PolarityForce>): DualPolarityResult {
  let anchorEnergy = 0;
  let repulsionEnergy = 0;
  for (const f of terms) {
    if (f.polarity !== 1 && f.polarity !== -1) {
      throw new Error(`PolarityForce polarity must be 1 or -1, got ${String(f.polarity)}`);
    }
    const w = Math.max(0, Number.isFinite(f.weight) ? f.weight : 0);
    const a = Math.max(0, Math.min(1, Number.isFinite(f.activation) ? f.activation : 0));
    if (f.polarity === 1) anchorEnergy += w * a;
    else repulsionEnergy += w * a;
  }
  const netField = anchorEnergy - repulsionEnergy;
  const dominantPolarity: 1 | -1 | 0 = netField > 1e-9 ? 1 : netField < -1e-9 ? -1 : 0;
  return { anchorEnergy, repulsionEnergy, netField, dominantPolarity };
}

export const DualPolarityField = {
  score: evaluateDualPolarityField,
};
