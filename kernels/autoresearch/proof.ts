// Generated proof for kernels/autoresearch — run from jesl root:
//   bun run kernels/autoresearch/proof.ts
import * as Fs from "node:fs"
import * as Path from "node:path"
import { Effect } from "effect"
import { runProgram } from "../../core/executor"
import { verifyChain } from "../../core/journal"
import { compileCard, toRunContext } from "../../core/compiler"
import "../../nodes/index"
import { makeFaultInjectionFillLlmLayer, makeLiveAcpLlmLayer } from "../../drivers/opencode-live"

const rows: Array<[string, string, string, string]> = []
const record = (name: string, expected: string, observed: string, pass: boolean) =>
  rows.push([name, expected, observed, pass ? "PASS" : "FAIL"])

const CASES: ReadonlyArray<{ key: string; expect: string; at: string | null; vars: Record<string, unknown>; mock: string | null }> = [
  {
    "key": "golden",
    "expect": "PASS",
    "at": null,
    "vars": {
      "question": "What is the FINDING grammar contract?"
    },
    "mock": null
  },
  {
    "key": "empty-question",
    "expect": "FAIL",
    "at": "seed",
    "vars": {
      "question": ""
    },
    "mock": null
  },
  {
    "key": "fill-answer",
    "expect": "FAIL",
    "at": "verify",
    "vars": {
      "question": "What is the FINDING grammar contract?"
    },
    "mock": "llm-returns-[FILL]"
  }
]

const main = Effect.gen(function* () {
  const here = Path.dirname(process.argv[1] ?? ".")
  const wfPath = Path.join(here, "workflow.json")
  const raw = JSON.parse(Fs.readFileSync(wfPath, "utf-8"))
  const schemaPath = Path.join(here, "schema.ts")
  const schemaMod = yield* Effect.promise(() => import(schemaPath))
  const schemaOk = Boolean(typeof schemaMod?.KERNEL_KIND === "string" && Array.isArray(schemaMod?.KERNEL_CAPS) && schemaMod?.KernelName)
  record("pinout.schema.ts", "valid schema exports", String(schemaMod?.KERNEL_KIND ?? "missing"), schemaOk)
  const driverPath = Path.join(here, "driver.ts")
  const driverMod = yield* Effect.promise(() => import(driverPath))
  const driverOk = Boolean(typeof driverMod?.DRIVER_NAME === "string" && typeof driverMod?.hasLlm === "boolean" && Array.isArray(driverMod?.KERNEL_CAPS))
  record("pinout.driver.ts", "valid driver exports", String(driverMod?.DRIVER_NAME ?? "missing"), driverOk)
  const circuitPath = Path.join(here, "circuit.json")
  const circuitDoc = Fs.existsSync(circuitPath) ? JSON.parse(Fs.readFileSync(circuitPath, "utf-8")) : null
  const circuitOk = Boolean(
    circuitDoc &&
    circuitDoc.schema === "jesl-netlist-v1" &&
    Array.isArray(circuitDoc.components) &&
    circuitDoc.components.length === (raw.nodes?.length ?? -1) &&
    Array.isArray(circuitDoc.nets) &&
    circuitDoc.nets.length === (raw.edges?.length ?? -1) &&
    Array.isArray(circuitDoc.erc?.openPins) && circuitDoc.erc.openPins.length === 0 &&
    Array.isArray(circuitDoc.erc?.cycles) && circuitDoc.erc.cycles.length === 0 &&
    Array.isArray(circuitDoc.erc?.unpowered) && circuitDoc.erc.unpowered.length === 0
  )
  record("pinout.circuit.json", `components=${String(raw.nodes?.length ?? 0)},nets=${String(raw.edges?.length ?? 0)},erc=0`, circuitDoc ? `components=${String(circuitDoc.components?.length ?? "?")},nets=${String(circuitDoc.nets?.length ?? "?")}` : "missing", circuitOk)
  const effectPath = Path.join(here, "effect-program.ts")
  const effMod = yield* Effect.promise(() => import(effectPath))
  record("pinout.effect-program.ts", "exports program()", typeof effMod?.program, typeof effMod?.program === "function")
  const aetherPath = Path.join(here, "aether-machine.ts")
  const aetherMod = yield* Effect.promise(() => import(aetherPath))
  const aetherOk = Boolean(aetherMod?.AETHER_MACHINE?.kernel === raw.meta?.name && Array.isArray(aetherMod?.AETHER_MACHINE?.nodes) && aetherMod.AETHER_MACHINE.nodes.length === (raw.nodes?.length ?? -1))
  record("pinout.aether-machine.ts", `kernel=${String(raw.meta?.name ?? "")}`, String(aetherMod?.AETHER_MACHINE?.kernel ?? "missing"), aetherOk)

  for (const c of CASES) {
    const compiled = yield* Effect.either(compileCard(raw, { vars: c.vars as Record<string, unknown> }))
    if (compiled._tag === "Left") {
      const token = String((compiled.left as any)?.code ?? compiled.left)
      const wantCompileFail = c.expect === "FAIL" && !c.at && token.startsWith("[JESL ")
      record(`fixture.${c.key}.compile`, c.expect, token, wantCompileFail)
      continue
    }
    const ctx = toRunContext(compiled.right, new Set(["Shell","Fs","Http","Llm"]))
    const llmLayer = c.mock === "llm-returns-[FILL]"
      ? makeFaultInjectionFillLlmLayer()
      : makeLiveAcpLlmLayer({ cwd: here })
    const ran = yield* Effect.either(runProgram(compiled.right.doc, ctx).pipe(Effect.provide(llmLayer) as any))
    if (ran._tag === "Left") {
      const token = String((ran.left as any)?.code ?? ran.left)
      const wantRunFail = c.expect === "FAIL" && !c.at && token.startsWith("[JESL ")
      record(`fixture.${c.key}.run`, c.expect, token, wantRunFail)
      continue
    }
    const summary = ran.right as any
    const vals = Object.values(summary.results ?? {}) as any[]
    const verdict = vals.some((r) => r.verdict === "FAIL") ? "FAIL"
      : vals.some((r) => r.verdict === "INCONCLUSIVE") ? "INCONCLUSIVE" : "PASS"
    record(`fixture.${c.key}.verdict`, c.expect, verdict, verdict === c.expect)
    const chain = verifyChain(summary.rows)
    record(`fixture.${c.key}.chain`, "verified", String(chain), chain === true)
    if (c.at && c.expect === "FAIL") {
      const nodeV = summary.results?.[c.at]?.verdict
      record(`fixture.${c.key}.at`, `FAIL@${c.at}`, String(nodeV), nodeV === "FAIL")
    }
    const invokeLie = (summary.rows ?? []).some((row: any) => row?.evidence?.pattern === "executor.invoke")
    record(`fixture.${c.key}.no-invoke-lie`, "false", String(invokeLie), invokeLie === false)
  }

  console.log("| name | expected | observed | verdict |")
  console.log("|---|---|---|---|")
  let allPass = true
  for (const [name, expected, observed, v] of rows) {
    if (v !== "PASS") allPass = false
    console.log(`| ${name} | ${expected} | ${observed} | ${v} |`)
  }
  console.log(`\nTOTAL: ${rows.length} rows, ${rows.filter((r) => r[3] === "PASS").length} PASS, ${rows.filter((r) => r[3] !== "PASS").length} FAIL`)
  if (!allPass) return yield* Effect.fail(new Error("proof failed"))
})

export const proofProgram = main

if (import.meta.main) {
  Effect.runPromise(main as any).then(
    () => process.exit(0),
    (e) => { console.error("PROOF DEFECT:", String((e as any)?.message ?? e)); process.exit(1) }
  )
}
