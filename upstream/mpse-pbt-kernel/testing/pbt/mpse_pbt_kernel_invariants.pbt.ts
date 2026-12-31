/**
 * testing/pbt/mpse_pbt_kernel_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for @antigravity/mpse-pbt-kernel v1.1.0.
 *
 * Self-hosts MPSE Math IR, canonical deep equality, persistent Python stdio polyglot parity,
 * FTA StratifiedTensor variance detection, and SHA-256 receipt journal tamper resistance.
 */
import path from "node:path"
import { FastCheck } from "effect"
import {
  AdversarialArbs,
  evalMathExpr,
  PbtJournalChain,
  PersistentJsonWorker,
  verifyPbtJournalChain,
  type PropertySpec,
} from "../../src/index"
import { computeAxisStats, makeStratifiedTensor } from "@fac/core"

const FAC_PY_ORACLE = path.resolve(import.meta.dirname, "../../scenarios/fac_py_oracle.py")

function reverseKeys(obj: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(obj).reverse())
}

export function buildSuite(): { properties: PropertySpec<any>[] } {
  const pyWorker = new PersistentJsonWorker("python3", [FAC_PY_ORACLE, "--serve"], { timeoutMs: 10_000 })

  const properties: PropertySpec<any>[] = [
    {
      id: "PBT-KERNEL-01-CANONICAL-EQ-AND-POISON",
      description: "Key-permuted objects satisfy eq/subset; NaN and NUL bytes emit loud CONTRADICTED",
      boundaryCorpus: [
        { a: 0, b: -0, c: "" },
        { z: 1, a: 2 },
        { k1: -100, k2: 100 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.dictionary(
          FastCheck.string({ minLength: 1, maxLength: 6 }).filter((s) => !s.includes("\0") && s !== "__proto__"),
          FastCheck.oneof(FastCheck.integer({ min: -500, max: 500 }), FastCheck.boolean()),
          { minKeys: 2, maxKeys: 6 }
        ),
      },
      extractAxes: (inp: Record<string, unknown>) => ({
        keys: Object.keys(inp).length,
        bytes: JSON.stringify(inp).length,
      }),
      requiredSpreadAxes: ["keys", "bytes"],
      execute: (inp: Record<string, unknown>) => {
        const rev = reverseKeys(inp)
        const eq = evalMathExpr({ _tag: "eq", left: { _tag: "var", name: "x" }, right: { _tag: "var", name: "y" } }, { env: { x: inp, y: rev } })
        const nanPoison = evalMathExpr({ _tag: "eq", left: { _tag: "var", name: "x" }, right: { _tag: "literal", value: null } }, { env: { x: Number.NaN } })
        const nulPoison = evalMathExpr({ _tag: "eq", left: { _tag: "var", name: "x" }, right: { _tag: "literal", value: "a" } }, { env: { x: "a\0b" } })
        return { eq, nanPoison, nulPoison }
      },
      invariant: (_inp, out: any) => {
        if (out.eq.status !== "OK" || out.eq.value !== true) return `key permutation broke eq: ${JSON.stringify(out.eq)}`
        if (out.nanPoison.status !== "CONTRADICTED") return `NaN poison not refused`
        if (out.nulPoison.status !== "CONTRADICTED") return `NUL poison not refused`
        return null
      },
      mutationProbes: [
        {
          id: "MUT-NAIVE-STRINGIFY-EQ",
          description: "Legacy non-canonical JSON.stringify equality bug",
          mutantFn: (inp: Record<string, unknown>) => ({
            eq: { status: "OK", value: JSON.stringify(inp) === JSON.stringify(reverseKeys(inp)) },
            nanPoison: { status: "CONTRADICTED" },
            nulPoison: { status: "CONTRADICTED" },
          }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 60 },
    },
    {
      id: "PBT-KERNEL-02-PERSISTENT-STDIO-FAC-PY-PARITY",
      description: "Persistent Python stdio worker matches TS computeAxisVariance within <1e-6",
      boundaryCorpus: [
        [0, 0, 0],
        [-10, 0, 10],
        [1, 2, 3, 4, 5],
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.array(AdversarialArbs.finiteNumber(-1e4, 1e4), { minLength: 2, maxLength: 32 }),
      },
      extractAxes: (xs: number[]) => ({
        len: xs.length,
        span: Math.max(...xs) - Math.min(...xs),
      }),
      requiredSpreadAxes: ["len", "span"],
      execute: async (xs: number[]) => {
        const scales = xs.map((_, i) => `s${i}`)
        const cells = xs.map((v, i) => ({ axis: "x", scale: `s${i}`, value: v, valid: true, source: "pbt" }))
        const tensor = makeStratifiedTensor(["x"], scales, cells)
        const tsStats = computeAxisStats(tensor, "x")
        const pyRes = (await pyWorker.call({ op: "tensor_stats", axes: ["x"], scales, axis: "x", cells })) as any
        return {
          tsVar: tsStats.variance,
          pyVar: pyRes.variance,
          tsMean: tsStats.mean,
          pyMean: pyRes.mean,
        }
      },
      invariant: (_xs, out: any) => {
        if (Math.abs(out.tsVar - out.pyVar) > 1e-6 * Math.max(1, Math.abs(out.tsVar))) {
          return `TS/Py variance drift: ts=${out.tsVar} py=${out.pyVar}`
        }
        if (Math.abs(out.tsMean - out.pyMean) > 1e-6 * Math.max(1, Math.abs(out.tsMean))) {
          return `TS/Py mean drift: ts=${out.tsMean} py=${out.pyMean}`
        }
        return null
      },
      mutationProbes: [
        {
          id: "MUT-ZERO-VARIANCE-ORACLE",
          description: "Mutant returning 0 variance regardless of spread",
          mutantFn: () => ({ tsVar: 0, pyVar: 99, tsMean: 0, pyMean: 0 }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 50 },
    },
    {
      id: "PBT-KERNEL-03-SHA256-JOURNAL-TAMPER-PROOF",
      description: "PbtJournalChain validates untampered sequences and rejects any 1-field mutation",
      boundaryCorpus: [
        ["a", "b"],
        ["run1", "run2", "run3", "run4"],
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.array(FastCheck.string({ minLength: 1, maxLength: 16 }), { minLength: 2, maxLength: 10 }),
      },
      extractAxes: (evts: string[]) => ({
        count: evts.length,
        total_chars: evts.reduce((s, e) => s + e.length, 0),
      }),
      requiredSpreadAxes: ["count", "total_chars"],
      execute: (evts: string[]) => {
        const chain = new PbtJournalChain()
        for (const e of evts) chain.append("PROPERTY_RESULT", { label: e })
        const rows = chain.getEntries()
        const validOk = verifyPbtJournalChain(rows)
        const tampered = rows.map((r, i) => (i === 0 ? { ...r, payload: { label: "__TAMPERED__" } } : r))
        const tamperOk = verifyPbtJournalChain(tampered)
        return { validOk, tamperOk }
      },
      invariant: (_evts, out: any) => {
        if (!out.validOk) return "Valid SHA-256 chain failed verification"
        if (out.tamperOk) return "Tampered SHA-256 chain was NOT rejected"
        return null
      },
      mutationProbes: [
        {
          id: "MUT-SKIP-CHAIN-VERIFY",
          description: "Mutant returning true even for tampered rows",
          mutantFn: () => ({ validOk: true, tamperOk: true }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 2, L1_SESSION: 40 },
    },
  ]

  return { properties }
}
