#!/usr/bin/env node
/**
 * src/cli.ts — `pbt` CLI entrypoint (sibling to `fate`).
 *
 * Verbs:
 *   pbt extract --spec <blueprint.md>                 Extract executable MPSE/FTA contracts from any Markdown blueprint
 *   pbt run --spec <blueprint.md> [--suite <mod.ts>]  Compile & execute full MPSE + JESL + FTA PBT workflow
 *   pbt meta-test [--out <receipt.json>]              Run self-hosting meta-verification of the PBT kernel on itself
 *   pbt verify-receipt --receipt <receipt.json>       Cryptographically verify SHA-256 journal chain of a PBT receipt
 */
import { readFileSync } from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { extractBlueprintContract } from "./spec-extractor"
import { runMpsePbtWorkflow } from "./jesl-workflow"
import { computeReceiptSha256, PbtJournalChain, PersistentJsonWorker, verifyPbtJournalChain } from "./pbt-engine"
import { dischargeMpseCard, evalMathExpr } from "./math-ir"
import { AdversarialArbs } from "./stratified-gen"
import { Arbitrary, FastCheck, Schema } from "effect"
import type { PbtReceipt, PropertySpec } from "./types"

function parseArgs(argv: string[]): { cmd: string; flags: Record<string, string | boolean> } {
  const cmd = argv[0] ?? "help"
  const flags: Record<string, string | boolean> = {}
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i]!
    if (a.startsWith("--")) {
      const k = a.slice(2)
      const next = argv[i + 1]
      if (next && !next.startsWith("--")) {
        flags[k] = next
        i++
      } else {
        flags[k] = true
      }
    }
  }
  return { cmd, flags }
}

function resolveCallerPath(p: string): string {
  const base = process.env.PBT_CALLER_CWD || process.cwd()
  return path.isAbsolute(p) ? p : path.resolve(base, p)
}

async function main(): Promise<void> {
  const { cmd, flags } = parseArgs(process.argv.slice(2))

  if (cmd === "extract") {
    const specPath = String(flags["spec"] ?? "")
    if (!specPath) {
      console.error("Usage: pbt extract --spec <blueprint.md>")
      process.exit(2)
    }
    const contract = extractBlueprintContract(resolveCallerPath(specPath))
    console.log(JSON.stringify(contract, null, 2))
    return
  }

  if (cmd === "verify-receipt") {
    const receiptPath = String(flags["receipt"] ?? "")
    if (!receiptPath) {
      console.error("Usage: pbt verify-receipt --receipt <receipt.json>")
      process.exit(2)
    }
    const resolved = resolveCallerPath(receiptPath)
    const raw = JSON.parse(readFileSync(resolved, "utf8")) as PbtReceipt & Record<string, unknown>
    const restoreWireNumbers = (v: unknown, fieldKey?: string): unknown => {
      // journalChain payloads already store literal wire strings (e.g. "-Infinity") before hashing — never mutate them!
      if (fieldKey === "journalChain") return v
      if (v === "-Infinity") return Number.NEGATIVE_INFINITY
      if (v === "Infinity") return Number.POSITIVE_INFINITY
      if (v === "NaN") return Number.NaN
      if (Array.isArray(v)) return v.map((item) => restoreWireNumbers(item))
      if (v && typeof v === "object") {
        const out: Record<string, unknown> = {}
        for (const [k, val] of Object.entries(v as Record<string, unknown>)) out[k] = restoreWireNumbers(val, k)
        return out
      }
      return v
    }
    const { receiptSha256, ...rest } = raw
    const expectedSha = computeReceiptSha256(restoreWireNumbers(rest) as Record<string, unknown>)
    const shaOk = typeof receiptSha256 === "string" && receiptSha256 === expectedSha
    const hasJournalEntries = Array.isArray(raw.journalChain) && raw.journalChain.length > 0
    const chainOk = hasJournalEntries && verifyPbtJournalChain(raw.journalChain)
    const declaredChainOk = raw.chainValid === true
    const hasRequiredFields =
      typeof raw.totalCounterexamples === "number" &&
      typeof raw.totalContradictions === "number" &&
      Array.isArray(raw.hardVetoes)
    const verdictConsistent =
      hasRequiredFields &&
      (raw.overallVerdict !== "PASS" ||
        (raw.totalCounterexamples === 0 && raw.totalContradictions === 0 && raw.hardVetoes.length === 0))
    const allOk = chainOk && declaredChainOk && shaOk && verdictConsistent
    console.log(
      JSON.stringify(
        {
          receiptPath: resolved,
          runId: raw.runId,
          overallVerdict: raw.overallVerdict,
          chainValid: chainOk && declaredChainOk,
          shaValid: shaOk,
          verdictConsistent,
          entries: raw.journalChain?.length ?? 0,
          receiptSha256: raw.receiptSha256,
          expectedReceiptSha256: expectedSha,
        },
        null,
        2
      )
    )
    process.exit(allOk ? 0 : 2)
  }

  if (cmd === "meta-test") {
    const outPath = flags["out"] ? resolveCallerPath(String(flags["out"])) : undefined
    const mod = await import(pathToFileURL(path.resolve(import.meta.dirname, "../scenarios/meta-self-test.ts")).href)
    if (typeof mod.runMetaSelfTest !== "function") {
      console.error("PBT_META_TEST_EXPORT_MISSING: scenarios/meta-self-test.ts does not export runMetaSelfTest")
      process.exit(2)
    }
    await mod.runMetaSelfTest(outPath)
    return
  }

  if (cmd === "run") {
    const specPath = flags["spec"] ? resolveCallerPath(String(flags["spec"])) : undefined
    const suitePath = flags["suite"] ? resolveCallerPath(String(flags["suite"])) : undefined
    const outPath = flags["out"] ? resolveCallerPath(String(flags["out"])) : undefined
    const regressionDir = flags["regression-dir"] ? resolveCallerPath(String(flags["regression-dir"])) : undefined
    const seed = flags["seed"] ? Number(flags["seed"]) : 20261223

    if (!specPath && !suitePath) {
      console.error("Usage: pbt run --spec <blueprint.md> [--suite <suite.ts>] [--out <receipt.json>] [--seed N]")
      process.exit(2)
    }

    let properties: PropertySpec<any>[] = []
    let statefulSpecs: any[] = []
    if (suitePath) {
      const mod = await import(pathToFileURL(suitePath).href)
      if (typeof mod.buildSuite === "function") {
        const built = await mod.buildSuite({
          specPath,
          seed,
          FastCheck,
          Schema,
          Arbitrary,
          PersistentJsonWorker,
          AdversarialArbs,
          evalMathExpr,
          dischargeMpseCard,
          PbtJournalChain,
          verifyPbtJournalChain,
        })
        properties = built.properties ?? []
        statefulSpecs = built.statefulSpecs ?? []
      } else {
        properties = mod.properties ?? []
        statefulSpecs = mod.statefulSpecs ?? []
      }
    } else if (specPath) {
      // Auto-synthesize executable MPSE card fuzzing directly from any plugged-in Blueprint .md!
      const contract = extractBlueprintContract(specPath)
      if (contract.extractedCards.length === 0) {
        console.error(`PBT_NO_EMBEDDED_CARDS: ${specPath} has 0 embedded JSON mpse_pbt_cards (pass --suite <adapter.ts> to bind target code)`)
        process.exit(2)
      }
      properties = contract.extractedCards.map((card) => ({
        id: `SPEC-AUTO-${card.id}`,
        description: card.description ?? `Auto-extracted MPSE card ${card.id} from ${path.basename(specPath)}`,
        boundaryCorpus: [
          { domain: [], counterexampleCount: 0, contradictCount: 0 },
          { domain: [1, 2, 3], counterexampleCount: 0, contradictCount: 0 },
        ],
        strataArbitraries: {
          L1_SESSION: FastCheck.record({
            domain: FastCheck.array(FastCheck.integer({ min: -100, max: 100 }), { minLength: 0, maxLength: 20 }),
            counterexampleCount: FastCheck.constant(0),
            contradictCount: FastCheck.constant(0),
          }),
        },
        extractAxes: (inp: any) => ({ domain_len: Array.isArray(inp?.domain) ? inp.domain.length : 0 }),
        requiredSpreadAxes: ["domain_len"],
        execute: (inp: any) => dischargeMpseCard(card, { env: inp }),
        invariant: (_inp: any, out: any) => (out?.status === "PASS" ? null : `Card ${card.id} returned ${out?.status}: ${out?.reason}`),
        seed,
      }))
    }

    const receipt = await runMpsePbtWorkflow({
      specPath,
      properties,
      statefulSpecs,
      seed,
      regressionDir,
      receiptOutPath: outPath,
    })

    console.log(
      JSON.stringify(
        {
          runId: receipt.runId,
          overallVerdict: receipt.overallVerdict,
          decisionScore: Number.isFinite(receipt.decisionCell.score) ? receipt.decisionCell.score : "-Infinity",
          proofClass: receipt.proofClass,
          hardVetoes: receipt.hardVetoes,
          totalTrials: receipt.totalTrials,
          totalCounterexamples: receipt.totalCounterexamples,
          totalContradictions: receipt.totalContradictions,
          mutantsCaught: `${receipt.totalMutantsCaught}/${receipt.totalMutantsTested}`,
          chainValid: receipt.chainValid,
          receiptSha256: receipt.receiptSha256,
        },
        null,
        2
      )
    )
    process.exit(receipt.overallVerdict === "PASS" ? 0 : 2)
  }

  console.log(`pbt — MPSE + JESL + FTA Property-Based Testing Kernel (sibling to FATE)

Usage:
  pbt extract --spec <blueprint.md>
  pbt run --spec <blueprint.md> [--suite <suite.ts>] [--out <receipt.json>] [--seed N]
  pbt verify-receipt --receipt <receipt.json>
`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
