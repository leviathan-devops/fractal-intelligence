import { Effect, Clock } from "effect"
import type { NodeImpl } from "../core/registry"
import type { NodeInput, NodeResult } from "./shared"
import { Journal } from "../core/journal"
import { rebuildSummaryFromRows } from "../workflow/jesl-run"

export const replaySourceNode: NodeImpl = {
  kind: "replay-source",
  family: "deterministic",
  requiredCaps: [],
  invoke: (input: unknown, ctx: unknown) =>
    Effect.gen(function* () {
      const inp = input as NodeInput
      const cfg = (inp.node.config ?? {}) as { runId?: string }
      const runId = (cfg.runId as string) ?? (inp.inbound["runId"] as string) ?? (Object.values(inp.inbound)[0] as string) ?? ""
      const startMs = yield* Clock.currentTimeMillis
      if (!runId) {
        const endMs = yield* Clock.currentTimeMillis
        return { verdict: "FAIL" as const, evidence: { pattern: "replay-source", state: "MISSING_RUNID", anchor: `${inp.node.id}:missing-runId` }, timing: { startMs, endMs }, outputs: { error: "missing runId" } } as NodeResult
      }
      let rows: ReadonlyArray<any> = []
      let journalErr: unknown | undefined
      const c = ctx as any
      if (c && c.journal && typeof c.journal.rows === "function") {
        const maybe = c.journal.rows(runId)
        if (maybe && typeof maybe.pipe === "function") {
          const res = yield* Effect.either(maybe)
          if (res._tag === "Right") rows = res.right as any
          else journalErr = res.left
        } else if (maybe && typeof maybe.then === "function") {
          const res = yield* Effect.either(Effect.promise(() => maybe as Promise<any>))
          if (res._tag === "Right") rows = res.right as any
          else journalErr = res.left
        } else if (Array.isArray(maybe)) {
          rows = maybe
        }
      }
      if (journalErr !== undefined) {
        const endMs = yield* Clock.currentTimeMillis
        return {
          verdict: "FAIL" as const,
          evidence: { pattern: "replay-source", state: "JOURNAL_ERROR", anchor: `${inp.node.id}:journal-error:${runId}` },
          timing: { startMs, endMs },
          outputs: { runId, error: String((journalErr as any)?.message ?? journalErr) }
        } as NodeResult
      }
      if (rows.length === 0) {
        const maybeJournal = yield* Effect.serviceOption(Journal)
        if (maybeJournal._tag === "Some") {
          const svc = maybeJournal.value
          const rRes = yield* Effect.either(svc.rows(runId))
          if (rRes._tag === "Left") {
            const endMs = yield* Clock.currentTimeMillis
            return {
              verdict: "FAIL" as const,
              evidence: { pattern: "replay-source", state: "JOURNAL_ERROR", anchor: `${inp.node.id}:journal-error:${runId}` },
              timing: { startMs, endMs },
              outputs: { runId, error: String((rRes.left as any)?.message ?? rRes.left) }
            } as NodeResult
          }
          rows = rRes.right as any
          if (rows.length === 0) {
            const allRes = yield* Effect.either(svc.allRows())
            if (allRes._tag === "Left") {
              const endMs = yield* Clock.currentTimeMillis
              return {
                verdict: "FAIL" as const,
                evidence: { pattern: "replay-source", state: "JOURNAL_ERROR", anchor: `${inp.node.id}:journal-error:${runId}` },
                timing: { startMs, endMs },
                outputs: { runId, error: String((allRes.left as any)?.message ?? allRes.left) }
              } as NodeResult
            }
            rows = (allRes.right as any[]).filter((r: any) => r.run === runId)
          }
        }
      }
      if (rows.length === 0) {
        const endMs = yield* Clock.currentTimeMillis
        return { verdict: "INCONCLUSIVE" as const, evidence: { pattern: "replay-source", state: "EMPTY", anchor: `${inp.node.id}:empty:${runId}` }, timing: { startMs, endMs }, outputs: { runId, rows: [], count: 0 } } as NodeResult
      }
      let rebuilt: any
      try {
        rebuilt = rebuildSummaryFromRows(rows as any, runId)
      } catch (e: any) {
        const endMs = yield* Clock.currentTimeMillis
        return { verdict: "FAIL" as const, evidence: { pattern: "replay-source", state: "REBUILD_FAIL", anchor: `${inp.node.id}:rebuild-fail` }, timing: { startMs, endMs }, outputs: { error: String(e?.message ?? e), runId } } as NodeResult
      }
      const endMs = yield* Clock.currentTimeMillis
      return {
        verdict: rebuilt.verdict as any,
        evidence: { pattern: "replay-source", state: rebuilt.verdict, anchor: `${inp.node.id}:replay:${runId}:${rebuilt.verdict}` },
        timing: { startMs, endMs },
        outputs: { runId, rows, summary: rebuilt.summary, verdict: rebuilt.verdict, count: rows.length }
      } as NodeResult
    })
}
