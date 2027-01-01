/**
 * MK-1 — compileCard: the one-call typed compiler boundary.
 * decode → validate → unbracketed → handles → CompiledProgram VALUE.
 * NOTHING RUNS. runProgram consumes the program.
 */
import { Effect, Clock, Context } from "effect"
import { decodeDoc, validateDoc, type WorkflowDoc } from "./schema"
import { getRegisteredImplSync } from "./registry"
import { buildLiveCapContext } from "./caps"
import { buildGraph } from "./graph"
import {
  JeslUnknownNode,
  JeslUnbracketedGeneration,
  type JeslError
} from "./errors"
import type { NodeHandle, RunBudget, RunContext } from "./executor"

const GENERATION_KINDS = new Set(["prompt", "shadow-agent", "subagent-dispatch", "generation"])

export interface CompiledProgram {
  readonly doc: WorkflowDoc
  readonly handles: Record<string, NodeHandle>
  readonly capsRequirements: Record<string, ReadonlyArray<string>>
  readonly r: ReadonlySet<string>
  readonly budget: RunBudget
  readonly runId: string
  readonly vars: Readonly<Record<string, unknown>>
}

export interface CompileOpts {
  readonly vars?: Readonly<Record<string, unknown>>
  readonly runId?: string
  readonly deadlineMs?: number
  readonly maxNodesFiring?: number
}

function isKnownKind(kind: string): boolean {
  return getRegisteredImplSync(kind) !== undefined
}

export function isValidTier2Bracket(bracket: unknown): boolean {
  if (bracket == null || typeof bracket !== "object") return false
  const b = bracket as {
    contract?: unknown
    repair?: { target?: unknown; max?: unknown }
    confidenceFloor?: unknown
  }
  const hasValidContract = typeof b.contract === "string" && b.contract.trim().length > 0
  const hasValidRepair =
    b.repair != null &&
    typeof b.repair === "object" &&
    typeof b.repair.target === "string" &&
    b.repair.target.trim().length > 0 &&
    typeof b.repair.max === "number" &&
    Number.isFinite(b.repair.max) &&
    b.repair.max >= 0 &&
    b.repair.max <= 2
  const hasValidFloor =
    typeof b.confidenceFloor === "number" &&
    Number.isFinite(b.confidenceFloor) &&
    b.confidenceFloor >= 0.55 &&
    b.confidenceFloor <= 1
  return hasValidContract && hasValidRepair && hasValidFloor
}

export function checkUnbracketed(doc: WorkflowDoc): JeslError | null {
  if (doc.meta.tier !== 2) return null
  for (const n of doc.nodes) {
    const isGen = GENERATION_KINDS.has(n.type) || n.class === "generation"
    if (isGen) {
      if (!isValidTier2Bracket(n.bracket)) {
        return new JeslUnbracketedGeneration({
          code: "[JESL UNBRACKETED-GENERATION]",
          node: n.id,
          field: "bracket",
          expected: "{contract, repair≤2, confidenceFloor≥0.55}",
          actual: n.bracket == null ? "absent" : JSON.stringify(n.bracket),
          remedy: "declare bracket.contract (output schema), repair {target, max<=2}, and confidenceFloor in [0.55,1] — generation is never unbracketed"
        })
      }
    }
  }
  return null
}

function buildHandles(doc: WorkflowDoc): {
  handles: Record<string, NodeHandle>
  capsRequirements: Record<string, ReadonlyArray<string>>
  r: Set<string>
} {
  const handles: Record<string, NodeHandle> = {}
  const capsRequirements: Record<string, ReadonlyArray<string>> = {}
  const r = new Set<string>()
  for (const n of doc.nodes) {
    const impl = getRegisteredImplSync(n.type)
    if (!impl) {
      throw new JeslUnknownNode({
        code: "[JESL UNKNOWN-NODE]",
        node: n.id,
        field: "type",
        expected: "registry kind",
        actual: n.type,
        remedy: "append-only registry — fix the typo or register the kind"
      })
    }
    handles[n.id] = impl as unknown as NodeHandle
    const caps = (impl.requiredCaps ?? []) as string[]
    capsRequirements[n.id] = caps
    for (const c of caps) r.add(c)
  }
  return { handles, capsRequirements, r }
}

export const compileCard = (
  raw: unknown,
  opts: CompileOpts = {}
): Effect.Effect<CompiledProgram, JeslError> =>
  Effect.gen(function* () {
    const doc = yield* decodeDoc(raw)
    yield* validateDoc(doc, isKnownKind)
    yield* buildGraph(doc)
    const unb = checkUnbracketed(doc)
    if (unb) return yield* Effect.fail(unb)
    const { handles, capsRequirements, r } = buildHandles(doc)
    const now = yield* Clock.currentTimeMillis
    const runId = opts.runId ?? `compile-${now}`
    const vars: Record<string, unknown> = {
      ...(doc.vars ?? {}),
      ...(opts.vars ?? {})
    }
    return {
      doc,
      handles,
      capsRequirements,
      r,
      budget: {
        startedAt: now,
        deadlineMs: opts.deadlineMs ?? 600_000,
        maxNodesFiring: opts.maxNodesFiring ?? 15
      },
      runId,
      vars
    } satisfies CompiledProgram
  })

/** Lift a CompiledProgram into a RunContext. Still does not execute. */
export const toRunContext = (
  program: CompiledProgram,
  boundCaps: ReadonlySet<string>,
  caps?: Context.Context<any>
): RunContext => {
  const resolvedCaps = buildLiveCapContext(boundCaps, caps)
  return {
    runId: program.runId,
    doc: program.doc,
    caps: resolvedCaps as any,
    clock: Clock as any,
    budget: program.budget,
    vars: program.vars,
    nodeHandles: program.handles,
    boundCaps,
    capsRequirements: program.capsRequirements
  }
}
