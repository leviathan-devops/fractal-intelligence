import { Effect, Clock, Option } from "effect"
import type { NodeImpl } from "../core/registry"
import type { NodeInput, NodeResult } from "./shared"
import { Journal } from "../core/journal"

export const tripletWriterNode: NodeImpl = {
  kind: "triplet-writer",
  family: "deterministic",
  requiredCaps: [],
  invoke: (input: unknown, ctx: unknown) =>
    Effect.gen(function* () {
      const inp = input as NodeInput
      const c = ctx as any
      const cfg = (inp.node.config ?? {}) as { triplet?: { pattern: string; state: string; anchor: string }; pattern?: string; state?: string; anchor?: string }
      const triplet = cfg.triplet ?? (cfg.pattern ? { pattern: cfg.pattern, state: cfg.state ?? "FIRED", anchor: cfg.anchor ?? `${inp.node.id}:1` } : (inp.inbound["triplet"] as any) ?? (Object.values(inp.inbound)[0] as any))
      const startMs = yield* Clock.currentTimeMillis
      if (!triplet || !triplet.pattern || !triplet.state || !triplet.anchor) {
        const endMs = yield* Clock.currentTimeMillis
        return { verdict: "INCONCLUSIVE" as const, evidence: { pattern: "triplet-writer", state: "INCONCLUSIVE", anchor: `${inp.node.id}:no-triplet` }, timing: { startMs, endMs } } as NodeResult
      }
      const runId = typeof c?.runId === "string" && c.runId.length > 0 ? c.runId : "triplet-run"
      const docName = c?.doc?.meta?.name ?? "wf"
      const maybeJournal = yield* Effect.serviceOption(Journal)
      if (Option.isSome(maybeJournal)) {
        const svc = maybeJournal.value
        const draft = { run: runId, node: inp.node.id, kind: "verdict" as const, verdict: "PASS" as const, evidence: triplet, source: `workflow/${docName}/${inp.node.id}`, ts: startMs }
        const res = yield* Effect.either(svc.append(draft))
        if (res._tag === "Left") {
          const endMs = yield* Clock.currentTimeMillis
          return { verdict: "FAIL" as const, evidence: { pattern: "triplet-writer", state: "FAIL", anchor: `${inp.node.id}:append-error` }, timing: { startMs, endMs }, outputs: { error: String(res.left), triplet }, error: res.left } as NodeResult
        }
      }
      const endMs = yield* Clock.currentTimeMillis
      return { verdict: "PASS" as const, evidence: triplet, timing: { startMs, endMs }, outputs: { triplet, default: triplet } } as NodeResult
    })
}
