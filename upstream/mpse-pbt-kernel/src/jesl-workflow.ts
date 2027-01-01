/**
 * src/jesl-workflow.ts — Real @jesl/kernel Effect-TS 3.22 + @fac/core FTA PBT Workflow Orchestrator.
 *
 * Registers append-only `mpse-pbt-fuzz` node into @jesl/kernel's live NodeRegistry,
 * compiles a real WorkflowDoc via `compileCard` (Law 2: construction != execution):
 *   [pbt-fuzz] --(pbt_signal)--> [fta-gate (fta-decision-gate)]
 * Executes via `runProgram`, enforces Erratum E4 (`contradictCount == 0`), FTA `-Infinity`
 * DecisionMatrix dominance, and emits a SHA-256 hash-chained `PbtReceipt`.
 */
import { writeFileSync, mkdirSync } from "node:fs"
import path from "node:path"
import { Clock, Effect } from "effect"
import {
  evaluateDecisionMatrix,
  makeStratifiedTensor,
  type DecisionCell,
  type HardVetoCode,
  type ProofClass,
  type StratifiedTensor,
} from "@fac/core"
// Load all 41 real JESL node implementations into globalRegistryStore
import "../../../packages/jesl-v3-kernel/nodes/index.ts"
import { compileCard, toRunContext } from "../../../packages/jesl-v3-kernel/core/compiler.ts"
import { runProgram, type NodeInput, type NodeResult } from "../../../packages/jesl-v3-kernel/core/executor.ts"
import {
  getRegisteredImplSync,
  NodeRegistryLive,
  register,
  type NodeImpl,
} from "../../../packages/jesl-v3-kernel/core/registry.ts"
import { extractBlueprintContract } from "./spec-extractor"
import {
  computeReceiptSha256,
  PbtJournalChain,
  runPropertySpec,
  runStatefulSpec,
  verifyPbtJournalChain,
  type EngineOptions,
} from "./pbt-engine"
import type {
  ExtractedBlueprintContract,
  PbtReceipt,
  PbtVetoCode,
  PropertyRunResult,
  PropertySpec,
  StatefulCommandSpec,
} from "./types"

export interface PbtSuiteInput {
  readonly runId?: string
  readonly specPath?: string
  readonly properties?: ReadonlyArray<PropertySpec<any>>
  readonly statefulSpecs?: ReadonlyArray<StatefulCommandSpec<any, any>>
  readonly seed?: number
  readonly regressionDir?: string
  readonly saveWitnesses?: boolean
  readonly receiptOutPath?: string
}

/** Map extended PBT veto codes into @fac/core HardVetoCode for strict DecisionMatrix dominance. */
function mapToFacHardVetoes(vetoes: ReadonlyArray<PbtVetoCode>): HardVetoCode[] {
  const out = new Set<HardVetoCode>()
  for (const v of vetoes) {
    if (
      v === "EXERCISED_EMPTY" ||
      v === "TEST_PROVEN_ONLY" ||
      v === "ROW_AS_PROOF" ||
      v === "SELF_MIRROR_THEATER" ||
      v === "LOCK18_OVERHEAD_BREACH" ||
      v === "HOOK_CWD_DEFECT" ||
      v === "REPORT_GATE_FAIL" ||
      v === "UNTESTED_INFLUENCE_H1" ||
      v === "SCHEMA_MISMATCH" ||
      v === "POSITIVE_CONTROL_ZERO" ||
      v === "DEGENERATE_AXIS_VARIANCE" ||
      v === "UNANCHORED_FACTOR_GRAPH"
    ) {
      out.add(v)
    } else if (v === "PBT_THEATRICAL_MUTANT_ESCAPED") {
      out.add("SELF_MIRROR_THEATER")
    } else if (v === "PBT_ORACLE_CONTRADICTED" || v === "PBT_JOURNAL_CHAIN_BROKEN") {
      out.add("SCHEMA_MISMATCH")
    } else {
      out.add("REPORT_GATE_FAIL")
    }
  }
  return [...out]
}

let pbtNodeRegistered = false

/** Append-only registration of `mpse-pbt-fuzz` into live @jesl/kernel NodeRegistry. */
export function ensureMpsePbtNodeRegistered(): void {
  if (pbtNodeRegistered || getRegisteredImplSync("mpse-pbt-fuzz")) {
    pbtNodeRegistered = true
    return
  }
  const mpsePbtFuzzNode: NodeImpl = {
    kind: "mpse-pbt-fuzz",
    family: "decision",
    requiredCaps: [],
    invoke: (input: unknown, ctx: unknown) =>
      Effect.gen(function* () {
        const inp = input as NodeInput
        const startMs = yield* Clock.currentTimeMillis
        const vars = ((ctx as any)?.vars ?? {}) as {
          suite?: PbtSuiteInput
          engineOpts?: EngineOptions
        }
        const suite = vars.suite
        const engineOpts = vars.engineOpts ?? {}
        if (!suite) {
          const endMs = yield* Clock.currentTimeMillis
          return {
            verdict: "FAIL" as const,
            outputs: {
              proofClass: "BROKEN" as ProofClass,
              tensor: makeStratifiedTensor(["trials"], ["empty"], []),
              hardVetoes: ["POSITIVE_CONTROL_ZERO"] as HardVetoCode[],
            },
            evidence: { pattern: "mpse-pbt-fuzz", state: "MISSING_SUITE", anchor: `${inp.node.id}:no-suite` },
            timing: { startMs, endMs },
          } as NodeResult
        }

        const results: PropertyRunResult[] = yield* Effect.promise(async () => {
          const acc: PropertyRunResult[] = []
          for (const prop of suite.properties ?? []) {
            acc.push(await runPropertySpec(prop, engineOpts))
          }
          for (const st of suite.statefulSpecs ?? []) {
            acc.push(await runStatefulSpec(st, engineOpts))
          }
          return acc
        })

        const allCells = results.flatMap((r) => r.coverageTensor.cells)
        const fusedTensor: StratifiedTensor = makeStratifiedTensor(
          [...new Set(allCells.map((c) => c.axis))],
          [...new Set(allCells.map((c) => c.scale))],
          allCells
        )
        const allVetoes = [...new Set(results.flatMap((r) => r.hardVetoes))]
        const totalContradictions = results.reduce((s, r) => s + r.contradictCount, 0)
        if (totalContradictions > 0 && !allVetoes.includes("PBT_ORACLE_CONTRADICTED")) {
          allVetoes.push("PBT_ORACLE_CONTRADICTED")
        }
        if (results.length === 0) allVetoes.push("POSITIVE_CONTROL_ZERO")

        const facVetoes = mapToFacHardVetoes(allVetoes)
        const proofClass: ProofClass =
          results.length === 0
            ? "EXERCISED_EMPTY"
            : allVetoes.length === 0
              ? "RUNTIME_PROVEN"
              : "BROKEN"

        const transformed = {
          anchorId: inp.node.id,
          anchorKind: "mpse-pbt",
          proofClass,
          tensor: fusedTensor,
          hardVetoes: facVetoes,
          rawPbtVetoes: allVetoes,
          results,
          diagnostics: results.map((r) => `${r.propertyId}:${r.status}(trials=${r.totalTrials},wit=${r.witnesses.length})`),
        }

        const endMs = yield* Clock.currentTimeMillis
        const verdict = allVetoes.length === 0 && results.length > 0 ? ("PASS" as const) : ("FAIL" as const)
        return {
          verdict,
          outputs: { transformed, default: transformed, results, rawPbtVetoes: allVetoes },
          evidence: {
            pattern: "mpse-pbt-fuzz",
            state: `${verdict}:props=${results.length}:vetoes=${allVetoes.length}`,
            anchor: `${inp.node.id}:seed=${suite.seed ?? 20261223}`,
          },
          timing: { startMs, endMs },
        } as NodeResult
      }),
  }

  Effect.runSync(Effect.provide(register(mpsePbtFuzzNode), NodeRegistryLive))
  pbtNodeRegistered = true
}

/**
 * Compile and execute a full MPSE + JESL + FTA PBT Workflow and return a cryptographically
 * hash-chained `PbtReceipt`.
 */
export async function runMpsePbtWorkflow(suite: PbtSuiteInput): Promise<PbtReceipt> {
  ensureMpsePbtNodeRegistered()
  const seed = suite.seed ?? 20261223
  const runId = suite.runId ?? `pbt-${Date.now()}-${seed}`
  const journal = new PbtJournalChain()

  journal.append("RUN_START", {
    runId,
    seed,
    specPath: suite.specPath ?? null,
    propertyCount: (suite.properties?.length ?? 0) + (suite.statefulSpecs?.length ?? 0),
  })

  let extractedContract: ExtractedBlueprintContract | undefined
  if (suite.specPath) {
    extractedContract = extractBlueprintContract(suite.specPath)
    journal.append("SPEC_EXTRACTED", {
      sourcePath: extractedContract.sourcePath,
      title: extractedContract.title,
      cards: extractedContract.extractedCards.length,
      vetoCodes: extractedContract.hardVetoCodes.length,
      fsmTransitions: extractedContract.fsmTransitions.length,
      numericBounds: extractedContract.numericBounds.length,
    })
  }

  // Build real JESL WorkflowDoc: mpse-pbt-fuzz -> fta-decision-gate
  const workflowDoc = {
    $schema: "trident-workflow-v1" as const,
    meta: {
      name: `mpse-pbt-${runId}`,
      tier: 1 as const,
      description: "MPSE + JESL + FTA Property-Based Testing Execution & Anti-Theater Gate",
    },
    nodes: [
      { id: "pbt_fuzz", type: "mpse-pbt-fuzz", config: {} },
      { id: "fta_gate", type: "fta-decision-gate", config: {} },
    ],
    edges: [{ from: "pbt_fuzz", to: "fta_gate", via: "pbt_signal" }],
  }

  const engineOpts: EngineOptions = {
    regressionDir: suite.regressionDir,
    defaultSeed: seed,
    saveWitnesses: suite.saveWitnesses ?? true,
  }

  const compiled = await Effect.runPromise(
    compileCard(workflowDoc, {
      runId,
      vars: { suite, engineOpts },
    })
  )
  const runCtx = toRunContext(compiled, new Set<string>())
  const jeslSummary = await Effect.runPromise(runProgram(compiled.doc, runCtx))

  const fuzzOut = (jeslSummary.results["pbt_fuzz"]?.outputs ?? {}) as Record<string, any>
  const gateOut = (jeslSummary.results["fta_gate"]?.outputs ?? {}) as Record<string, any>
  const propertyResults: ReadonlyArray<PropertyRunResult> = fuzzOut.results ?? []
  const rawVetoes: PbtVetoCode[] = [...(fuzzOut.rawPbtVetoes ?? [])]

  for (const r of propertyResults) {
    journal.append("PROPERTY_RESULT", {
      propertyId: r.propertyId,
      status: r.status,
      totalTrials: r.totalTrials,
      regressionReplays: r.regressionReplays,
      contradictCount: r.contradictCount,
      witnessCount: r.witnesses.length,
      mutantsCaught: r.mutationResults.filter((m) => m.caught).length,
      mutantsTotal: r.mutationResults.length,
      hardVetoes: r.hardVetoes,
      durationMs: r.durationMs,
    })
    for (const w of r.witnesses) {
      journal.append("WITNESS_FROZEN", {
        propertyId: w.propertyId,
        stratum: w.stratum,
        seed: w.seed,
        path: w.path,
        numShrinks: w.numShrinks,
        errorMessage: w.errorMessage,
      })
    }
  }

  const totalTrials = propertyResults.reduce((s, r) => s + r.totalTrials, 0)
  const totalCounterexamples = propertyResults.reduce((s, r) => s + r.witnesses.length, 0)
  const totalContradictions = propertyResults.reduce((s, r) => s + r.contradictCount, 0)
  const totalMutantsTested = propertyResults.reduce((s, r) => s + r.mutationResults.length, 0)
  const totalMutantsCaught = propertyResults.reduce((s, r) => s + r.mutationResults.filter((m) => m.caught).length, 0)

  // Compute authoritative FTA DecisionCell directly over fused tensor + hardVetoes
  const fusedTensor: StratifiedTensor =
    fuzzOut.transformed?.tensor ?? makeStratifiedTensor(["trials"], ["empty"], [])
  const proofClass: ProofClass =
    fuzzOut.transformed?.proofClass ?? (rawVetoes.length === 0 && totalTrials > 0 ? "RUNTIME_PROVEN" : "BROKEN")
  const decisionCell: DecisionCell = evaluateDecisionMatrix({
    proofClass,
    hardVetoes: mapToFacHardVetoes(rawVetoes),
    tensor: fusedTensor,
  })

  // Also ensure JESL fta_gate agreed with DecisionMatrix
  if (gateOut.action === "HARD_DENY" && decisionCell.action !== "HARD_DENY") {
    rawVetoes.push("REPORT_GATE_FAIL")
  }

  journal.append("FTA_DECISION", {
    action: decisionCell.action,
    score: Number.isFinite(decisionCell.score) ? decisionCell.score : "-Infinity",
    proofClass,
    hardVetoes: rawVetoes,
    jeslGateVerdict: jeslSummary.results["fta_gate"]?.verdict ?? "UNKNOWN",
  })

  const overallVerdict: "PASS" | "HARD_DENY" =
    decisionCell.action === "ALLOW" &&
    rawVetoes.length === 0 &&
    totalCounterexamples === 0 &&
    totalContradictions === 0 &&
    jeslSummary.results["fta_gate"]?.verdict === "PASS"
      ? "PASS"
      : "HARD_DENY"

  journal.append("RUN_CLOSE", { overallVerdict, totalTrials, totalCounterexamples, totalContradictions })

  const journalChain = journal.getEntries()
  const chainValid = verifyPbtJournalChain(journalChain)
  if (!chainValid) rawVetoes.push("PBT_JOURNAL_CHAIN_BROKEN")

  const baseReceipt = {
    receiptVersion: "mpse-pbt-v1" as const,
    runId,
    timestampIso: new Date().toISOString(),
    specPath: suite.specPath,
    extractedContract,
    seed,
    overallVerdict: chainValid ? overallVerdict : ("HARD_DENY" as const),
    decisionCell,
    proofClass,
    hardVetoes: [...new Set(rawVetoes)],
    totalTrials,
    totalCounterexamples,
    totalContradictions,
    totalMutantsTested,
    totalMutantsCaught,
    propertyResults,
    jeslRunSummary: {
      compiledNodes: compiled.doc.nodes.map((n) => `${n.id}:${n.type}`),
      executedBatches: jeslSummary.batches,
      jeslVerdict: jeslSummary.verdict ?? jeslSummary.results["fta_gate"]?.verdict ?? "FAIL",
      journalRowsCount: jeslSummary.rows.length,
    },
    journalChain,
    chainValid,
  }

  const receipt: PbtReceipt = {
    ...baseReceipt,
    receiptSha256: computeReceiptSha256(baseReceipt as unknown as Record<string, unknown>),
  }

  if (suite.receiptOutPath) {
    mkdirSync(path.dirname(suite.receiptOutPath), { recursive: true })
    writeFileSync(
      suite.receiptOutPath,
      JSON.stringify(
        receipt,
        (_k, v) => (v === Number.NEGATIVE_INFINITY ? "-Infinity" : v === Number.POSITIVE_INFINITY ? "Infinity" : Number.isNaN(v) ? "NaN" : v),
        2
      ) + "\n",
      "utf8"
    )
  }

  return receipt
}
