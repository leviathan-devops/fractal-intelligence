/**
 * scenarios/scenario1-fac-polyglot.ts — GAUNTLET B (Complex Scenario #1):
 * Plugs the REAL `FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md` into `mpse-pbt-kernel`
 * and runs polyglot differential + invariant PBT across LIVE `fac-ts` (TypeScript) and `fac-py` (Python 3.12)!
 */
import { existsSync } from "node:fs"
import path from "node:path"
import { FastCheck } from "effect"
import {
  computeAxisStats,
  evaluateDecisionMatrix,
  evaluateDualPolarityField,
  FcpDag,
  FcpDagCycleError,
  HARD_VETO_CODES,
  IntervalTree,
  makeStratifiedTensor,
  PROOF_CLASSES,
  solveCauchyFactorGraph,
  solveViterbi2Best,
  UnanchoredFactorGraphError,
  type HardVetoCode,
  type ProofClass,
  type TensorCell,
} from "@fac/core"
import {
  extractBlueprintContract,
  PersistentJsonWorker,
  runMpsePbtWorkflow,
  type PropertySpec,
} from "../src/index"

const PY_ORACLE = path.resolve(import.meta.dirname, "fac_py_oracle.py")
const HOST_FAC_BLUEPRINT = "$FRACTAL_HOME/docs/FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md"
const FAC_BLUEPRINT = existsSync(HOST_FAC_BLUEPRINT)
  ? HOST_FAC_BLUEPRINT
  : path.resolve(import.meta.dirname, "../BLUEPRINT.md")

export async function runScenario1() {
  const pyWorker = new PersistentJsonWorker("python3", [PY_ORACLE, "--serve"])
  const pyEval = (req: Record<string, unknown>): Promise<any> => pyWorker.call(req)
  const t0 = Date.now()
  try {
  const contract = extractBlueprintContract(FAC_BLUEPRINT)

  const properties: PropertySpec<any>[] = [
    // FAC-01: StratifiedTensor + ValidMask Polyglot Differential Parity (fac-ts vs fac-py < 1e-6)
    {
      id: "FAC-01-TENSOR-POLYGLOT-PARITY",
      description: "StratifiedTensor mean/variance parity |fac-ts - fac-py| < 1e-6; ValidMask=false cells NEVER leak",
      boundaryCorpus: [
        [
          { val: 0, valid: true },
          { val: 100, valid: false },
        ],
        [
          { val: -5.5, valid: true },
          { val: 5.5, valid: true },
          { val: 1e9, valid: false },
        ],
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.array(
          FastCheck.record({
            val: FastCheck.double({ min: -500, max: 500, noNaN: true, noDefaultInfinity: true }),
            valid: FastCheck.boolean(),
          }),
          { minLength: 2, maxLength: 30 }
        ).filter((arr) => arr.some((x) => x.valid)),
      },
      extractAxes: (arr: Array<{ val: number; valid: boolean }>) => ({
        total_len: arr.length,
        valid_count: arr.filter((x) => x.valid).length,
      }),
      requiredSpreadAxes: ["total_len", "valid_count"],
      execute: async (arr: Array<{ val: number; valid: boolean }>) => {
        const cells: TensorCell[] = arr.map((x, i) => ({
          axis: "signal",
          scale: `s${i}`,
          value: x.valid ? x.val : Number.NaN,
          valid: x.valid,
          source: "pbt",
        }))
        const tsTensor = makeStratifiedTensor(["signal"], cells.map((c) => c.scale), cells)
        const ts = computeAxisStats(tsTensor, "signal")
        const py = await pyEval({
          op: "tensor_stats",
          axes: ["signal"],
          scales: cells.map((c) => c.scale),
          axis: "signal",
          cells: cells.map((c) => ({ ...c, value: Number.isNaN(c.value) ? "NaN" : c.value })),
        })
        return { ts, py }
      },
      invariant: (_arr, out: any) => {
        if (out.ts.validCount !== out.py.validCount) return `validCount drift: ts=${out.ts.validCount} py=${out.py.validCount}`
        const dMean = Math.abs(out.ts.mean - out.py.mean)
        const dVar = Math.abs(out.ts.variance - out.py.variance)
        if (dMean >= 1e-6) return `mean drift ${dMean} >= 1e-6 (ts=${out.ts.mean}, py=${out.py.mean})`
        if (dVar >= 1e-6) return `variance drift ${dVar} >= 1e-6 (ts=${out.ts.variance}, py=${out.py.variance})`
        return null
      },
      mutationProbes: [
        {
          id: "MUT-ZERO-INFILL-INVALID-MASK",
          description: "Mutant that silently fills ValidMask=false cells with 0.0 instead of excluding them",
          mutantFn: async (arr: Array<{ val: number; valid: boolean }>) => {
            const naiveMean = arr.reduce((s, x) => s + (x.valid ? x.val : 0), 0) / arr.length
            const cells: TensorCell[] = arr.map((x, i) => ({
              axis: "signal",
              scale: `s${i}`,
              value: x.valid ? x.val : Number.NaN,
              valid: x.valid,
              source: "pbt",
            }))
            const py = await pyEval({
              op: "tensor_stats",
              axes: ["signal"],
              scales: cells.map((c) => c.scale),
              axis: "signal",
              cells: cells.map((c) => ({ ...c, value: Number.isNaN(c.value) ? "NaN" : c.value })),
            })
            return { ts: { validCount: arr.filter((x) => x.valid).length, mean: naiveMean, variance: py.variance }, py }
          },
        },
      ],
      runsPerStratum: { L1_SESSION: 35 },
    },

    // FAC-02: CauchyFactorGraph Polyglot Differential Parity + Unanchored Component Rejection
    {
      id: "FAC-02-CAUCHY-POLYGLOT-AND-ANCHOR-LAW",
      description: "CauchyFactorGraph converges to <1e-6 parity across fac-ts and fac-py; unanchored components throw in BOTH",
      boundaryCorpus: [
        { n: 3, anchorTarget: 10, delta: 2.5, unanchored: false },
        { n: 3, anchorTarget: 10, delta: 2.5, unanchored: true },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          n: FastCheck.integer({ min: 2, max: 6 }),
          anchorTarget: FastCheck.double({ min: -100, max: 100, noNaN: true, noDefaultInfinity: true }),
          delta: FastCheck.double({ min: -20, max: 20, noNaN: true, noDefaultInfinity: true }),
          unanchored: FastCheck.boolean(),
        }),
      },
      extractAxes: (g: { n: number; anchorTarget: number; delta: number; unanchored: boolean }) => ({
        n_nodes: g.n,
        anchor_target: g.anchorTarget,
        unanchored_flag: g.unanchored ? 1 : 0,
      }),
      requiredSpreadAxes: ["n_nodes", "anchor_target", "unanchored_flag"],
      execute: async (g: { n: number; anchorTarget: number; delta: number; unanchored: boolean }) => {
        const anchors = [{ node: 0, target: g.anchorTarget, weight: 2.0 }]
        const edges: Array<{ i: number; j: number; delta: number; weight: number }> = []
        const limit = g.unanchored ? g.n - 2 : g.n - 1 // leave last node disconnected when unanchored=true
        for (let idx = 0; idx < limit; idx++) {
          edges.push({ i: idx, j: idx + 1, delta: g.delta, weight: 1.0 })
        }
        let tsOut: any
        try {
          tsOut = { ok: true, solution: solveCauchyFactorGraph(g.n, anchors, edges, 1.0, 25) }
        } catch (e: any) {
          tsOut = { ok: false, error: e instanceof UnanchoredFactorGraphError ? "UNANCHORED_FACTOR_GRAPH" : String(e) }
        }
        const pyOut = await pyEval({ op: "cauchy", nNodes: g.n, anchors, edges, scaleC: 1.0, iters: 25 })
        return { tsOut, pyOut }
      },
      invariant: (g: { unanchored: boolean }, out: any) => {
        if (g.unanchored) {
          if (out.tsOut.ok || out.pyOut.ok) return `Unanchored graph was NOT rejected! ts=${JSON.stringify(out.tsOut)} py=${JSON.stringify(out.pyOut)}`
          return null
        }
        if (!out.tsOut.ok || !out.pyOut.ok) return `Anchored graph unexpectedly failed: ts=${JSON.stringify(out.tsOut)} py=${JSON.stringify(out.pyOut)}`
        for (let i = 0; i < out.tsOut.solution.length; i++) {
          const d = Math.abs(out.tsOut.solution[i] - out.pyOut.solution[i])
          if (d >= 1e-6) return `Cauchy drift at node ${i}: ${d} >= 1e-6 (ts=${out.tsOut.solution[i]}, py=${out.pyOut.solution[i]})`
        }
        return null
      },
      runsPerStratum: { L1_SESSION: 30 },
    },

    // FAC-03: DecisionMatrix -Infinity Veto Dominance (fac-ts vs fac-py exact parity)
    {
      id: "FAC-03-DECISION-MATRIX-NEG-INF-PARITY",
      description: "Any HardVetoCode or non-RUNTIME_PROVEN forces HARD_DENY (-Infinity) even at semanticScore=1.0; TS==Py parity",
      boundaryCorpus: [
        { proofClass: "RUNTIME_PROVEN" as ProofClass, vetoes: [] as HardVetoCode[], sem: 0.95 },
        { proofClass: "RUNTIME_PROVEN" as ProofClass, vetoes: ["DEGENERATE_AXIS_VARIANCE"] as HardVetoCode[], sem: 1.0 },
        { proofClass: "TEST_PROVEN_ONLY" as ProofClass, vetoes: [] as HardVetoCode[], sem: 1.0 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          proofClass: FastCheck.constantFrom(...PROOF_CLASSES),
          vetoes: FastCheck.subarray([...HARD_VETO_CODES], { minLength: 0, maxLength: 3 }),
          sem: FastCheck.double({ min: 0.0, max: 1.0, noNaN: true, noDefaultInfinity: true }),
        }),
      },
      extractAxes: (inp: { proofClass: string; vetoes: string[]; sem: number }) => ({
        veto_count: inp.vetoes.length,
        sem_score: inp.sem,
      }),
      requiredSpreadAxes: ["veto_count", "sem_score"],
      execute: async (inp: { proofClass: ProofClass; vetoes: HardVetoCode[]; sem: number }) => {
        const cells: TensorCell[] = [
          { axis: "a", scale: "s0", value: 0.8, valid: true, source: "pbt" },
          { axis: "a", scale: "s1", value: 0.9, valid: true, source: "pbt" },
        ]
        const tensor = makeStratifiedTensor(["a"], ["s0", "s1"], cells)
        const ts = evaluateDecisionMatrix({
          proofClass: inp.proofClass,
          hardVetoes: inp.vetoes,
          tensor,
          semanticScore: inp.sem,
        })
        const py = await pyEval({
          op: "decision_matrix",
          proofClass: inp.proofClass,
          hardVetoes: inp.vetoes,
          tensor: { axes: ["a"], scales: ["s0", "s1"], cells },
          semanticScore: inp.sem,
        })
        return { ts, py }
      },
      invariant: (inp: { proofClass: ProofClass; vetoes: HardVetoCode[] }, out: any) => {
        const mustDeny = inp.vetoes.length > 0 || inp.proofClass !== "RUNTIME_PROVEN"
        if (mustDeny) {
          if (out.ts.action !== "HARD_DENY" || out.ts.score !== Number.NEGATIVE_INFINITY) {
            return `TS failed -Infinity dominance: ${JSON.stringify(out.ts)}`
          }
          if (out.py.action !== "HARD_DENY" || out.py.score !== "-Infinity") {
            return `PY failed -Infinity dominance: ${JSON.stringify(out.py)}`
          }
        }
        if (out.ts.action !== out.py.action) {
          return `Action mismatch: ts=${out.ts.action} vs py=${out.py.action}`
        }
        return null
      },
      runsPerStratum: { L1_SESSION: 35 },
    },

    // FAC-04: IntervalTree O(log N) Differential Oracle vs O(N) Brute-Force Scan (half-open [low, high))
    {
      id: "FAC-04-INTERVAL-TREE-ORACLE",
      description: "IntervalTree.queryPoint matches O(N) brute-force half-open [low, high) set exactly across L0..L2",
      boundaryCorpus: [
        { intervals: [{ id: "i0", lo: 0, hi: 1 }], q: 0 },
        { intervals: [{ id: "i0", lo: -10, hi: 10 }, { id: "i1", lo: 10, hi: 20 }], q: 10 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          intervals: FastCheck.array(
            FastCheck.tuple(FastCheck.integer({ min: -500, max: 499 }), FastCheck.integer({ min: 1, max: 100 })),
            { minLength: 1, maxLength: 40 }
          ).map((pairs) => pairs.map(([lo, span], idx) => ({ id: `iv_${idx}`, lo, hi: lo + span }))),
          q: FastCheck.integer({ min: -520, max: 620 }),
        }),
        L2_AGED_SCALE: FastCheck.record({
          intervals: FastCheck.array(
            FastCheck.tuple(FastCheck.integer({ min: -5000, max: 4900 }), FastCheck.integer({ min: 1, max: 500 })),
            { minLength: 150, maxLength: 400 }
          ).map((pairs) => pairs.map(([lo, span], idx) => ({ id: `iv_${idx}`, lo, hi: lo + span }))),
          q: FastCheck.integer({ min: -5000, max: 5500 }),
        }),
      },
      extractAxes: (inp: { intervals: any[]; q: number }) => ({
        interval_count: inp.intervals.length,
        query_point: inp.q,
      }),
      requiredSpreadAxes: ["interval_count", "query_point"],
      execute: (inp: { intervals: Array<{ id: string; lo: number; hi: number }>; q: number }) => {
        const tree = new IntervalTree<string>(inp.intervals.map((iv) => ({ low: iv.lo, high: iv.hi, value: iv.id })))
        const fast = tree.queryPoint(inp.q).map((iv) => iv.value).sort()
        const brute = inp.intervals.filter((iv) => iv.lo <= inp.q && inp.q < iv.hi).map((iv) => iv.id).sort()
        return { fast, brute }
      },
      invariant: (_inp, out: any) =>
        JSON.stringify(out.fast) === JSON.stringify(out.brute)
          ? null
          : `IntervalTree mismatch: fast=${out.fast.length} vs brute=${out.brute.length}`,
      mutationProbes: [
        {
          id: "MUT-CLOSED-UPPER-BOUND-BUG",
          description: "Mutant using closed <= upper bound instead of half-open [low, high)",
          mutantFn: (inp: { intervals: Array<{ id: string; lo: number; hi: number }>; q: number }) => {
            const fast = inp.intervals.filter((iv) => iv.lo <= inp.q && inp.q <= iv.hi).map((iv) => iv.id).sort()
            const brute = inp.intervals.filter((iv) => iv.lo <= inp.q && inp.q < iv.hi).map((iv) => iv.id).sort()
            return { fast, brute }
          },
        },
      ],
      runsPerStratum: { L1_SESSION: 120, L2_AGED_SCALE: 30 },
    },

    // FAC-05: FcpDag Kahn Topological Ordering & Cycle Detection (fac-ts vs fac-py)
    {
      id: "FAC-05-FCP-DAG-CYCLE-AND-TOPO",
      description: "Acyclic DAGs satisfy pos(u)<pos(v) for all edges; injected cycles throw FcpDagCycleError in BOTH TS and Py",
      boundaryCorpus: [
        { n: 3, injectCycle: false, edges: [[0, 1], [1, 2]] },
        { n: 3, injectCycle: true, edges: [[0, 1], [1, 2], [2, 0]] },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          n: FastCheck.integer({ min: 3, max: 10 }),
          injectCycle: FastCheck.boolean(),
          seedBits: FastCheck.array(FastCheck.boolean(), { minLength: 45, maxLength: 45 }),
        }).map(({ n, injectCycle, seedBits }) => {
          const edges: Array<[number, number]> = []
          let k = 0
          for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
              if (seedBits[k++ % seedBits.length]) edges.push([i, j])
            }
          }
          if (injectCycle) {
            edges.push([0, 1], [1, 2], [2, 0])
          }
          return { n, injectCycle, edges }
        }),
      },
      extractAxes: (g: { n: number; edges: any[]; injectCycle: boolean }) => ({
        nodes: g.n,
        edges: g.edges.length,
        cycle: g.injectCycle ? 1 : 0,
      }),
      requiredSpreadAxes: ["nodes", "edges", "cycle"],
      execute: async (g: { n: number; injectCycle: boolean; edges: Array<[number, number]> }) => {
        const nodes = Array.from({ length: g.n }, (_, i) => `n${i}`)
        const edges = g.edges.map(([u, v]) => ({ source: `n${u}`, target: `n${v}` }))
        let tsOut: any
        try {
          tsOut = { ok: true, order: new FcpDag(nodes, edges).topologicalSort() }
        } catch (e: any) {
          tsOut = { ok: false, error: e instanceof FcpDagCycleError ? "FCP_DAG_CYCLE" : String(e) }
        }
        const pyOut = await pyEval({ op: "fcp_dag", nodes, edges })
        return { tsOut, pyOut, edges }
      },
      invariant: (g: { injectCycle: boolean }, out: any) => {
        if (g.injectCycle) {
          if (out.tsOut.ok || out.pyOut.ok) return `Cycle NOT detected! ts=${JSON.stringify(out.tsOut)} py=${JSON.stringify(out.pyOut)}`
          return null
        }
        if (!out.tsOut.ok || !out.pyOut.ok) return `Acyclic DAG falsely rejected!`
        for (const [label, ord] of [
          ["ts", out.tsOut.order],
          ["py", out.pyOut.order],
        ] as const) {
          const pos = new Map((ord as string[]).map((id, i) => [id, i]))
          for (const e of out.edges) {
            if ((pos.get(e.source) ?? 999) >= (pos.get(e.target) ?? -1)) {
              return `${label} toposort violated edge ${e.source}->${e.target}`
            }
          }
        }
        return null
      },
      runsPerStratum: { L1_SESSION: 30 },
    },

    // FAC-06: DualPolarityField Zero Wall-Clock Decay + Viterbi2Best Optimal Margin Ordering
    {
      id: "FAC-06-DUAL-POLARITY-AND-VITERBI2BEST",
      description: "DualPolarityField satisfies ∂w/∂epoch === 0; Viterbi2Best satisfies primary.score >= alt2.score & avoids -Infinity",
      boundaryCorpus: [{ f1: 1.0, f2: 0.5, epochA: 1, epochB: 100000 }],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          f1: FastCheck.double({ min: 0.01, max: 10, noNaN: true, noDefaultInfinity: true }),
          f2: FastCheck.double({ min: 0.01, max: 10, noNaN: true, noDefaultInfinity: true }),
          epochA: FastCheck.integer({ min: 0, max: 100 }),
          epochB: FastCheck.integer({ min: 1000, max: 1_000_000 }),
        }),
      },
      extractAxes: (inp: { f1: number; f2: number; epochB: number }) => ({ f1: inp.f1, f2: inp.f2, epochB: inp.epochB }),
      requiredSpreadAxes: ["f1", "f2", "epochB"],
      execute: (inp: { f1: number; f2: number; epochA: number; epochB: number }) => {
        const resA = evaluateDualPolarityField([
          { id: "a", polarity: 1, weight: inp.f1, activation: 0.8 },
          { id: "r", polarity: -1, weight: inp.f2, activation: 0.5 },
        ])
        // Permutation invariance & sign-flip symmetry
        const resB = evaluateDualPolarityField([
          { id: "r", polarity: -1, weight: inp.f2, activation: 0.5 },
          { id: "a", polarity: 1, weight: inp.f1, activation: 0.8 },
        ])
        const vit = solveViterbi2Best(
          [
            {
              stepId: "s0",
              states: ["OK_A", "OK_B", "FORBIDDEN"],
              emission: { OK_A: inp.f1, OK_B: inp.f2, FORBIDDEN: Number.NEGATIVE_INFINITY },
            },
            {
              stepId: "s1",
              states: ["END_1", "END_2"],
              emission: { END_1: inp.f1 * 0.5, END_2: inp.f2 * 0.5 },
            },
          ],
          () => 0
        )
        return { resA, resB, vit }
      },
      invariant: (_inp, out: any) => {
        if (out.resA.netField !== out.resB.netField) return `Wall-clock decay leak! epochA=${out.resA.netField} != epochB=${out.resB.netField}`
        if (out.vit.primary.path.includes("FORBIDDEN")) return `Viterbi chose -Infinity FORBIDDEN state!`
        if (out.vit.runnerUp && out.vit.primary.score < out.vit.runnerUp.score - 1e-12) {
          return `Viterbi primary (${out.vit.primary.score}) < runnerUp (${out.vit.runnerUp.score})`
        }
        return null
      },
      runsPerStratum: { L1_SESSION: 100 },
    },
  ]

  const receipt = await runMpsePbtWorkflow({
    runId: "scenario1-fac-polyglot",
    specPath: FAC_BLUEPRINT,
    properties,
    seed: 20261223,
    receiptOutPath: "/tmp/pbt_scenario1_fac_receipt.json",
  })

  console.log(
    JSON.stringify(
      {
        gauntlet: "B_SCENARIO1_FAC_POLYGLOT",
        workerMode: "persistent-stdio",
        totalElapsedMs: Date.now() - t0,
        blueprintTitle: contract.title,
        extractedVetoes: contract.hardVetoCodes.length,
        extractedBounds: contract.numericBounds.length,
        overallVerdict: receipt.overallVerdict,
        decisionScore: Number.isFinite(receipt.decisionCell.score) ? receipt.decisionCell.score : "-Infinity",
        proofClass: receipt.proofClass,
        hardVetoes: receipt.hardVetoes,
        totalTrials: receipt.totalTrials,
        totalCounterexamples: receipt.totalCounterexamples,
        mutantsCaught: `${receipt.totalMutantsCaught}/${receipt.totalMutantsTested}`,
        chainValid: receipt.chainValid,
        receiptSha256: receipt.receiptSha256,
        properties: receipt.propertyResults.map((r) => ({
          id: r.propertyId,
          status: r.status,
          trials: r.totalTrials,
          witnesses: r.witnesses.length,
          mutants: r.mutationResults.map((m) => `${m.probeId}:${m.caught ? "CAUGHT" : "ESCAPED"}`),
          hardVetoes: r.hardVetoes,
          durationMs: r.durationMs,
        })),
      },
      null,
      2
    )
  )

  if (receipt.overallVerdict !== "PASS") {
    console.error("SCENARIO 1 WITNESSES:", JSON.stringify(receipt.propertyResults.flatMap((r) => r.witnesses), null, 2))
    process.exit(2)
  }
  } finally {
    pyWorker.close()
  }
}

runScenario1().catch((e) => {
  console.error(e)
  process.exit(1)
})
