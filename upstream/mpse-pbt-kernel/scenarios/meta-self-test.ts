/**
 * scenarios/meta-self-test.ts — GAUNTLET A: Self-Hosting Meta-PBT of @antigravity/mpse-pbt-kernel.
 *
 * Feeds BLUEPRINT.md into `runMpsePbtWorkflow` and uses the PBT kernel itself to fuzz-test
 * EVERY load-bearing mechanism of the PBT kernel (Math IR, Set/Monoid algebra, Temporal/Prev,
 * Anti-Generator-Cosplay, -Infinity DecisionMatrix, Shrinker, Theatrical-Mutant Catcher,
 * Regression-Witness Replay Lock, and SHA-256 Receipt Tamper Detection).
 */
import { mkdtempSync, rmSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { FastCheck } from "effect"
import {
  AdversarialArbs,
  dischargeMpseCard,
  evalMathExpr,
  extractBlueprintContract,
  PbtJournalChain,
  runMpsePbtWorkflow,
  runPropertySpec,
  verifyPbtJournalChain,
  type PropertySpec,
  type StatefulCommandSpec,
} from "../src/index"

function shuffleKeys(obj: Record<string, unknown>): Record<string, unknown> {
  const entries = Object.entries(obj).reverse()
  return Object.fromEntries(entries)
}

export async function runMetaSelfTest(receiptOutPath = "/tmp/pbt_meta_self_test_receipt.json") {
  const blueprintPath = path.resolve(import.meta.dirname, "../BLUEPRINT.md")
  const contract = extractBlueprintContract(blueprintPath)
  const tmpRegDir = mkdtempSync(path.join(os.tmpdir(), "pbt-meta-reg-"))

  try {
    const properties: PropertySpec<any>[] = [
      // META-01: Canonical deep equality under key permutation + loud poison refusal
      {
        id: "META-01-CANONICAL-EQ-AND-POISON",
        description: "Key-permuted objects satisfy eq/subset/member; NaN/Inf/NUL emit loud CONTRADICTED",
        boundaryCorpus: [
          { a: 0, b: -0, c: "" },
          { z: 1, a: 2 },
          { k1: -1e6, k2: 1e6, k3: 0 },
        ],
        strataArbitraries: {
          L0_BOUNDARY: FastCheck.record({
            a: AdversarialArbs.finiteNumber(),
            b: AdversarialArbs.finiteNumber(),
            c: AdversarialArbs.safeString(),
          }),
          L1_SESSION: FastCheck.dictionary(
            FastCheck.string({ minLength: 1, maxLength: 8 }).filter((s) => !s.includes("\0") && s !== "__proto__"),
            FastCheck.oneof(
              FastCheck.integer({ min: -1000, max: 1000 }),
              FastCheck.boolean(),
              FastCheck.string({ maxLength: 12 }).filter((s) => !s.includes("\0"))
            ),
            { minKeys: 2, maxKeys: 8 }
          ),
        },
        extractAxes: (inp: Record<string, unknown>) => ({
          key_count: Object.keys(inp).length,
          serialized_len: JSON.stringify(inp).length,
        }),
        requiredSpreadAxes: ["key_count", "serialized_len"],
        execute: (inp: Record<string, unknown>) => {
          const rev = shuffleKeys(inp)
          const eqRes = evalMathExpr(
            { _tag: "eq", left: { _tag: "var", name: "x" }, right: { _tag: "var", name: "y" } },
            { env: { x: inp, y: rev } }
          )
          const subRes = evalMathExpr(
            { _tag: "subset", left: { _tag: "var", name: "a" }, right: { _tag: "var", name: "b" } },
            { env: { a: [inp], b: [rev] } }
          )
          // Poison controls: NaN eq null & NUL byte MUST return CONTRADICTED
          const nanNull = evalMathExpr(
            { _tag: "eq", left: { _tag: "var", name: "n" }, right: { _tag: "literal", value: null } },
            { env: { n: Number.NaN } }
          )
          const nulCheck = evalMathExpr(
            { _tag: "eq", left: { _tag: "var", name: "s" }, right: { _tag: "literal", value: "ok" } },
            { env: { s: "bad\0str" } }
          )
          return { eqRes, subRes, nanNull, nulCheck }
        },
        invariant: (_inp, out: any) => {
          if (out.eqRes.status !== "OK" || out.eqRes.value !== true) return `eq failed under key shuffle: ${JSON.stringify(out.eqRes)}`
          if (out.subRes.status !== "OK" || out.subRes.value !== true) return `subset failed under key shuffle`
          if (out.nanNull.status !== "CONTRADICTED") return `NaN eq null was NOT refused loudly: ${JSON.stringify(out.nanNull)}`
          if (out.nulCheck.status !== "CONTRADICTED") return `NUL byte was NOT refused loudly: ${JSON.stringify(out.nulCheck)}`
          return null
        },
        mutationProbes: [
          {
            id: "MUT-NAIVE-JSON-STRINGIFY-EQ",
            description: "Mutant using naive JSON.stringify equality (the exact real bug in legacy math-eval!)",
            mutantFn: (inp: Record<string, unknown>) => {
              const rev = shuffleKeys(inp)
              return {
                eqRes: { status: "OK", value: JSON.stringify(inp) === JSON.stringify(rev) },
                subRes: { status: "OK", value: true },
                nanNull: { status: "CONTRADICTED" },
                nulCheck: { status: "CONTRADICTED" },
              }
            },
          },
        ],
        runsPerStratum: { L0_BOUNDARY: 40, L1_SESSION: 120 },
      },

      // META-02: Set-algebra & monoid homomorphism laws across L0..L2
      {
        id: "META-02-SET-MONOID-LAWS",
        description: "sumAggr(A++B) == sumAggr(A)+sumAggr(B), subset <=> card(diff)==0, card(distinct)<=card",
        boundaryCorpus: [
          { a: [], b: [] },
          { a: [0], b: [] },
          { a: [-1, 1], b: [1, -1] },
        ],
        strataArbitraries: {
          L0_BOUNDARY: FastCheck.record({
            a: FastCheck.array(FastCheck.integer({ min: -5, max: 5 }), { minLength: 0, maxLength: 4 }),
            b: FastCheck.array(FastCheck.integer({ min: -5, max: 5 }), { minLength: 0, maxLength: 4 }),
          }),
          L1_SESSION: FastCheck.record({
            a: FastCheck.array(FastCheck.integer({ min: -1000, max: 1000 }), { minLength: 0, maxLength: 40 }),
            b: FastCheck.array(FastCheck.integer({ min: -1000, max: 1000 }), { minLength: 0, maxLength: 40 }),
          }),
          L2_AGED_SCALE: FastCheck.record({
            a: FastCheck.array(FastCheck.integer({ min: -500, max: 500 }), { minLength: 100, maxLength: 400 }),
            b: FastCheck.array(FastCheck.integer({ min: -500, max: 500 }), { minLength: 100, maxLength: 400 }),
          }),
        },
        extractAxes: (inp: { a: number[]; b: number[] }) => ({
          len_a: inp.a.length,
          len_b: inp.b.length,
          sum_a: inp.a.reduce((s, x) => s + x, 0),
        }),
        requiredSpreadAxes: ["len_a", "len_b", "sum_a"],
        execute: (inp: { a: number[]; b: number[] }) => {
          const ab = [...inp.a, ...inp.b]
          const sA = evalMathExpr({ _tag: "sumAggr", set: { _tag: "var", name: "a" }, elemVar: "x", fn: { _tag: "var", name: "x" } }, { env: inp })
          const sB = evalMathExpr({ _tag: "sumAggr", set: { _tag: "var", name: "b" }, elemVar: "x", fn: { _tag: "var", name: "x" } }, { env: inp })
          const sAB = evalMathExpr({ _tag: "sumAggr", set: { _tag: "var", name: "ab" }, elemVar: "x", fn: { _tag: "var", name: "x" } }, { env: { ab } })
          const sub = evalMathExpr({ _tag: "subset", left: { _tag: "var", name: "a" }, right: { _tag: "var", name: "b" } }, { env: inp })
          const diffCard = evalMathExpr(
            { _tag: "card", expr: { _tag: "call", name: "diff", args: [{ _tag: "var", name: "a" }, { _tag: "var", name: "b" }] } },
            { env: inp }
          )
          const distCard = evalMathExpr(
            { _tag: "card", expr: { _tag: "call", name: "distinct", args: [{ _tag: "var", name: "a" }] } },
            { env: inp }
          )
          return { sA, sB, sAB, sub, diffCard, distCard }
        },
        invariant: (inp, out: any) => {
          if (out.sA.status !== "OK" || out.sB.status !== "OK" || out.sAB.status !== "OK") return "sumAggr contradicted"
          if (out.sAB.value !== out.sA.value + out.sB.value) return `monoid split mismatch: ${out.sAB.value} != ${out.sA.value + out.sB.value}`
          if (out.sub.status !== "OK" || out.diffCard.status !== "OK") return "set algebra contradicted"
          if (out.sub.value !== (out.diffCard.value === 0)) return `subset=${out.sub.value} disagreed with card(diff)=${out.diffCard.value}`
          if (out.distCard.status !== "OK" || out.distCard.value > inp.a.length) return "card(distinct) > card"
          return null
        },
        mutationProbes: [
          {
            id: "MUT-DROP-LAST-ELEM-SUM",
            description: "Mutant dropping the last element in sumAggr(A++B)",
            mutantFn: (inp: { a: number[]; b: number[] }) => {
              const ab = [...inp.a, ...inp.b]
              const sum = (arr: number[]) => arr.reduce((s, x) => s + x, 0)
              return {
                sA: { status: "OK", value: sum(inp.a) },
                sB: { status: "OK", value: sum(inp.b) },
                sAB: { status: "OK", value: sum(ab.slice(0, Math.max(0, ab.length - 1))) },
                sub: { status: "OK", value: inp.a.every((x) => inp.b.includes(x)) },
                diffCard: { status: "OK", value: inp.a.filter((x) => !inp.b.includes(x)).length },
                distCard: { status: "OK", value: new Set(inp.a).size },
              }
            },
          },
        ],
        runsPerStratum: { L0_BOUNDARY: 40, L1_SESSION: 120, L2_AGED_SCALE: 25 },
      },

      // META-03: Temporal `prev` + LTL `globally` + causal `lookaheadOff` enforcement
      {
        id: "META-03-TEMPORAL-PREV-CAUSALITY",
        description: "prev fails loudly at batch 0; monotonic traces satisfy globally(v >= prev(v)); lookaheadOff blocks eventually",
        boundaryCorpus: [[0], [0, 1], [-10, -10, 0, 5]],
        strataArbitraries: {
          L1_SESSION: FastCheck.array(FastCheck.integer({ min: 0, max: 50 }), { minLength: 2, maxLength: 25 }).map((deltas) => {
            const out: number[] = []
            let acc = 0
            for (const d of deltas) {
              acc += d
              out.push(acc)
            }
            return out
          }),
        },
        extractAxes: (seq: number[]) => ({
          seq_len: seq.length,
          max_val: seq.length ? Math.max(...seq) : 0,
        }),
        requiredSpreadAxes: ["seq_len", "max_val"],
        execute: (seq: number[]) => {
          const trace = seq.map((v, i) => ({ v, step: i }))
          // Batch 0 prev MUST return CONTRADICTED
          const prev0 = evalMathExpr({ _tag: "prev", key: "v" }, { env: trace[0]!, trace, batchIndex: 0 })
          // Causal lookaheadOff MUST reject eventually
          const lookahead = evalMathExpr(
            { _tag: "temporal", op: "eventually", expr: { _tag: "ge", left: { _tag: "var", name: "v" }, right: { _tag: "literal", value: 0 } } },
            { env: trace[0]!, trace, batchIndex: 0, lookaheadOff: true }
          )
          // For batch >= 1, globally(v >= prev(v)) MUST hold for every monotonic sequence
          const mono =
            trace.length >= 2
              ? evalMathExpr(
                  {
                    _tag: "temporal",
                    op: "globally",
                    expr: { _tag: "ge", left: { _tag: "var", name: "v" }, right: { _tag: "prev", key: "v" } },
                  },
                  { env: trace[1]!, trace, batchIndex: 1, lookaheadOff: true }
                )
              : { status: "OK", value: true }
          return { prev0, lookahead, mono }
        },
        invariant: (_seq, out: any) => {
          if (out.prev0.status !== "CONTRADICTED") return `prev at batch 0 did not fail loudly`
          if (out.lookahead.status !== "CONTRADICTED") return `lookaheadOff failed to reject eventually`
          if (out.mono.status !== "OK" || out.mono.value !== true) return `monotonic globally(v>=prev(v)) failed: ${JSON.stringify(out.mono)}`
          return null
        },
        runsPerStratum: { L1_SESSION: 100 },
      },

      // META-04: Anti-Generator-Cosplay + Unforgeable -Infinity + Theatrical-Mutant Catcher + Regression Lock
      {
        id: "META-04-ANTI-COSPLAY-AND-VETO-DOMINANCE",
        description: "Constant generator triggers DEGENERATE_AXIS_VARIANCE (-Inf); theatrical oracle triggers PBT_THEATRICAL_MUTANT_ESCAPED (-Inf); shrunk witness persists & replays",
        boundaryCorpus: [1, 7, 42],
        strataArbitraries: {
          L1_SESSION: FastCheck.integer({ min: 1, max: 500 }),
        },
        extractAxes: (k: number) => ({ threshold: k }),
        requiredSpreadAxes: ["threshold"],
        execute: async (threshold: number) => {
          // Sub-check A: Lazy constant generator MUST be rejected with DEGENERATE_AXIS_VARIANCE
          const cosplayRes = await runPropertySpec({
            id: "INNER-COSPLAY",
            description: "Constant generator cosplay probe",
            strataArbitraries: { L1_SESSION: FastCheck.constant(42) },
            extractAxes: (x: number) => ({ x }),
            requiredSpreadAxes: ["x"],
            execute: (x: number) => x,
            invariant: () => null,
            runsPerStratum: { L1_SESSION: 10 },
          })

          // Sub-check B: Broken target (`x < threshold`) MUST fail, shrink to exact `threshold`, and return -Infinity
          const regSubDir = path.join(tmpRegDir, `t_${threshold}`)
          const brokenReceipt = await runMpsePbtWorkflow({
            runId: `inner-broken-${threshold}`,
            regressionDir: regSubDir,
            saveWitnesses: true,
            properties: [
              {
                id: "INNER-SHRINK",
                description: "Must shrink counterexample down to exact threshold",
                strataArbitraries: { L1_SESSION: FastCheck.integer({ min: 0, max: threshold + 200 }) },
                extractAxes: (x: number) => ({ x }),
                requiredSpreadAxes: ["x"],
                execute: (x: number) => x,
                invariant: (x: number) => (x < threshold ? null : `exceeded ${threshold}`),
                runsPerStratum: { L1_SESSION: 60 },
                seed: 100 + threshold,
              },
            ],
          })

          // Sub-check C: Replaying on the SAME broken target hits saved regression witness on trial 1
          const replayRes = await runPropertySpec(
            {
              id: "INNER-SHRINK",
              description: "Replay saved witness first",
              strataArbitraries: { L1_SESSION: FastCheck.integer({ min: 0, max: Math.max(0, threshold - 1) }) },
              extractAxes: (x: number) => ({ x }),
              requiredSpreadAxes: ["x"],
              execute: (x: number) => x,
              invariant: (x: number) => (x < threshold ? null : `exceeded ${threshold}`),
              runsPerStratum: { L1_SESSION: 10 },
            },
            { regressionDir: regSubDir, saveWitnesses: false }
          )

          // Sub-check D: Theatrical oracle (returns null even for broken mutant) MUST be caught!
          const theatricalRes = await runPropertySpec({
            id: "INNER-THEATRICAL",
            description: "Theatrical always-pass oracle must fail mutation probe",
            strataArbitraries: { L1_SESSION: FastCheck.integer({ min: 0, max: 100 }) },
            extractAxes: (x: number) => ({ x }),
            requiredSpreadAxes: ["x"],
            execute: (x: number) => x,
            invariant: () => null, // theatrical no-op check!
            mutationProbes: [{ id: "MUT-ALWAYS-WRONG", description: "returns -999", mutantFn: () => -999 }],
            runsPerStratum: { L1_SESSION: 15 },
          })

          return { cosplayRes, brokenReceipt, replayRes, theatricalRes }
        },
        invariant: (threshold: number, out: any) => {
          if (!out.cosplayRes.hardVetoes.includes("DEGENERATE_AXIS_VARIANCE")) {
            return `Constant generator was NOT caught by DEGENERATE_AXIS_VARIANCE`
          }
          if (out.brokenReceipt.overallVerdict !== "HARD_DENY") return `Broken receipt did not return HARD_DENY`
          if (out.brokenReceipt.decisionCell.score !== Number.NEGATIVE_INFINITY) return `DecisionMatrix score was not -Infinity`
          const shrunkVal = out.brokenReceipt.propertyResults[0]?.witnesses[0]?.minimalInput
          if (shrunkVal !== threshold) return `Shrinker did not minimize to exact boundary ${threshold}, got ${shrunkVal}`
          if (!out.replayRes.hardVetoes.includes("PBT_REGRESSION_WITNESS_FAILED")) {
            return `Saved regression witness did not catch bug when fuzz range excluded threshold!`
          }
          if (!out.theatricalRes.hardVetoes.includes("PBT_THEATRICAL_MUTANT_ESCAPED")) {
            return `Theatrical always-pass oracle was NOT caught by PBT_THEATRICAL_MUTANT_ESCAPED`
          }
          return null
        },
        runsPerStratum: { L1_SESSION: 12 },
      },

      // META-05: SHA-256 Hash-Chained Journal Tamper Detection
      {
        id: "META-05-JOURNAL-TAMPER-PROOF",
        description: "Any mutated seq/payload/hash breaks verifyPbtJournalChain() == false",
        boundaryCorpus: [{ n: 2, tamperIdx: 0, salt: "a" }],
        strataArbitraries: {
          L1_SESSION: FastCheck.record({
            n: FastCheck.integer({ min: 2, max: 12 }),
            tamperIdx: FastCheck.integer({ min: 0, max: 11 }),
            salt: FastCheck.string({ minLength: 1, maxLength: 16 }),
          }),
        },
        extractAxes: (inp: { n: number; tamperIdx: number; salt: string }) => ({
          chain_len: inp.n,
          tamper_idx: inp.tamperIdx % inp.n,
        }),
        requiredSpreadAxes: ["chain_len", "tamper_idx"],
        execute: (inp: { n: number; tamperIdx: number; salt: string }) => {
          const chain = new PbtJournalChain()
          for (let i = 0; i < inp.n; i++) {
            chain.append("PROPERTY_RESULT", { i, salt: inp.salt })
          }
          const orig = chain.getEntries()
          const validBefore = verifyPbtJournalChain(orig)
          const idx = inp.tamperIdx % inp.n
          const tampered = orig.map((e, i) =>
            i === idx ? { ...e, payload: { ...e.payload, injected: "TAMPER" } } : e
          )
          const validAfter = verifyPbtJournalChain(tampered)
          return { validBefore, validAfter }
        },
        invariant: (_inp, out: any) => {
          if (!out.validBefore) return "Untampered journal chain failed verification"
          if (out.validAfter) return "TAMPERED journal chain falsely verified true!"
          return null
        },
        runsPerStratum: { L1_SESSION: 80 },
      },

      // META-06: Reflexive Tautology Rejection in MPSE Oracle Discharger
      {
        id: "META-06-TAUTOLOGY-FIREWALL",
        description: "Reflexive tautologies eq(var(x), var(x)) emit CONTRADICTED, never PASS",
        boundaryCorpus: ["x", "outputs", "score"],
        strataArbitraries: {
          L1_SESSION: FastCheck.string({ minLength: 1, maxLength: 14 }).filter((s) => !s.includes("\0") && /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(s)),
        },
        extractAxes: (name: string) => ({ name_len: name.length }),
        requiredSpreadAxes: ["name_len"],
        execute: (name: string) =>
          dischargeMpseCard(
            {
              id: `TAUT-${name}`,
              expr: { _tag: "eq", left: { _tag: "var", name }, right: { _tag: "var", name } },
              expected: true,
            },
            { env: { [name]: 123 } }
          ),
        invariant: (_name, out: any) => (out.status === "CONTRADICTED" ? null : `Tautology was NOT rejected: ${JSON.stringify(out)}`),
        runsPerStratum: { L1_SESSION: 40 },
      },
    ]

    // META-07: Stateful L3_STATEFUL_CHAOS Model-Checking of PbtJournalChain
    interface JournalModel {
      count: number
      tampered: boolean
    }
    interface JournalReal {
      chain: PbtJournalChain
      entriesOverride: any[] | null
    }
    const statefulSpecs: StatefulCommandSpec<JournalModel, JournalReal>[] = [
      {
        id: "META-07-STATEFUL-JOURNAL-MODEL",
        description: "FastCheck.commands stateful model checking of PbtJournalChain append/verify/tamper sequences",
        initialModel: () => ({ count: 0, tampered: false }),
        createReal: () => ({ chain: new PbtJournalChain(), entriesOverride: null }),
        commandsArb: FastCheck.commands(
          [
            FastCheck.string({ minLength: 1, maxLength: 12 }).map((msg) => ({
              check: (m: JournalModel) => !m.tampered,
              run: async (m: JournalModel, r: JournalReal) => {
                r.chain.append("PROPERTY_RESULT", { msg })
                m.count++
                const ok = verifyPbtJournalChain(r.chain.getEntries())
                if (!ok) throw new Error("Untampered chain returned false after append")
                if (r.chain.getEntries().length !== m.count) throw new Error("Length mismatch")
              },
              toString: () => `Append(${msg})`,
            })),
            FastCheck.constant({
              check: (m: JournalModel) => m.count > 0 && !m.tampered,
              run: async (m: JournalModel, r: JournalReal) => {
                const copy = r.chain.getEntries().map((e, i) => (i === 0 ? { ...e, payload: { hacked: true } } : e))
                r.entriesOverride = copy
                m.tampered = true
                if (verifyPbtJournalChain(r.entriesOverride)) throw new Error("Tampered chain passed verification!")
              },
              toString: () => "Tamper(0)",
            }),
          ],
          { maxCommands: 20 }
        ),
        runs: 40,
      },
    ]

    const receipt = await runMpsePbtWorkflow({
      runId: "meta-self-test-v1",
      specPath: blueprintPath,
      properties,
      statefulSpecs,
      seed: 20261223,
      receiptOutPath,
    })

    console.log(
      JSON.stringify(
        {
          gauntlet: "A_META_SELF_TEST",
          specTitle: contract.title,
          extractedCards: contract.extractedCards.length,
          extractedVetoes: contract.hardVetoCodes.length,
          overallVerdict: receipt.overallVerdict,
          decisionScore: Number.isFinite(receipt.decisionCell.score) ? receipt.decisionCell.score : "-Infinity",
          proofClass: receipt.proofClass,
          hardVetoes: receipt.hardVetoes,
          totalTrials: receipt.totalTrials,
          totalCounterexamples: receipt.totalCounterexamples,
          totalContradictions: receipt.totalContradictions,
          mutantsCaught: `${receipt.totalMutantsCaught}/${receipt.totalMutantsTested}`,
          jeslCompiledNodes: receipt.jeslRunSummary.compiledNodes,
          jeslBatches: receipt.jeslRunSummary.executedBatches,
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
      console.error("META-TEST FAILED WITNESSES:", JSON.stringify(receipt.propertyResults.flatMap((r) => r.witnesses), null, 2))
      process.exit(2)
    }
  } finally {
    rmSync(tmpRegDir, { recursive: true, force: true })
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("meta-self-test.ts")) {
  runMetaSelfTest().catch((e) => {
    console.error(e)
    process.exit(1)
  })
}
