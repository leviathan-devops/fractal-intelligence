// Generated Effect program for kernels/scope-check.
// This is a translation of the card, not a second runtime.
import * as Fs from "node:fs"
import * as Path from "node:path"
import { fileURLToPath } from "node:url"
import { Effect } from "effect"
import { compileCard, toRunContext } from "../../core/compiler"
import { runProgram } from "../../core/executor"
import "../../nodes/index"

const workflow = JSON.parse(
  Fs.readFileSync(Path.join(Path.dirname(fileURLToPath(import.meta.url)), "workflow.json"), "utf-8")
)

// batch 0: seed
// batch 1: scope
// batch 2: assert-scope
// batch 3: receipt
// batch 4: sink

export const KERNEL_NAME = "scope-check" as const
export const KERNEL_CAPS = ["Shell","Fs"] as const

export const program = (vars: Record<string, string> = {}) =>
  Effect.gen(function* () {
    const compiled = yield* compileCard(workflow, { vars })
    const ctx = toRunContext(compiled, new Set(["Shell","Fs"]))
    return yield* runProgram(compiled.doc, ctx)
  })
