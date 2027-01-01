import { Effect, Clock, Option } from "effect"
import type { NodeImpl } from "../core/registry"
import type { NodeInput, NodeResult } from "./shared"
import { Journal } from "../core/journal"

export const journalSinkNode: NodeImpl = {
  kind: "journal-sink",
  family: "deterministic",
  requiredCaps: [],
  invoke: (input: unknown, ctx: unknown) =>
    Effect.gen(function* () {
      const inp = input as NodeInput
      const c = ctx as any
      const startMs = yield* Clock.currentTimeMillis
      const payload = inp.inbound["data"] ?? inp.inbound["payload"] ?? inp.inbound["input"] ?? Object.values(inp.inbound)[0] ?? {}
      const runId = typeof c?.runId === "string" && c.runId.length > 0 ? c.runId : "test-run"
      const docName = c?.doc?.meta?.name ?? "wf"
      const draft = {
        run: runId,
        node: inp.node.id,
        kind: "verdict" as const,
        verdict: "PASS" as const,
        evidence: { pattern: "journal-sink", state: "WRITTEN", anchor: `${inp.node.id}:1` },
        source: `workflow/${docName}/${inp.node.id}`,
        ts: startMs
      }
      let row: unknown = undefined
      if (c && c.journal && typeof c.journal.append === "function") {
        const journal = c.journal as { append: (d: any) => Effect.Effect<any, unknown> }
        const res = yield* Effect.either(journal.append(draft))
        if (res._tag === "Left") {
          const endMs = yield* Clock.currentTimeMillis
          return { verdict: "FAIL" as const, evidence: { pattern: "journal-sink", state: "FAIL", anchor: `${inp.node.id}:append-error` }, timing: { startMs, endMs }, outputs: { error: String(res.left), written: payload }, error: res.left } as NodeResult
        }
        row = res.right
      } else {
        const maybeJournal = yield* Effect.serviceOption(Journal)
        if (Option.isNone(maybeJournal)) {
          const endMs = yield* Clock.currentTimeMillis
          return {
            verdict: "FAIL" as const,
            evidence: { pattern: "journal-sink", state: "JOURNAL_UNBOUND", anchor: `${inp.node.id}:journal-unbound` },
            timing: { startMs, endMs },
            outputs: { error: "journal-sink requires Journal service or ctx.journal", written: payload },
            error: "JOURNAL_UNBOUND: no Journal service or ctx.journal bound"
          } as NodeResult
        }
        const svc = maybeJournal.value
        const res = yield* Effect.either(svc.append(draft))
        if (res._tag === "Left") {
          const endMs = yield* Clock.currentTimeMillis
          return { verdict: "FAIL" as const, evidence: { pattern: "journal-sink", state: "FAIL", anchor: `${inp.node.id}:append-error` }, timing: { startMs, endMs }, outputs: { error: String(res.left), written: payload }, error: res.left } as NodeResult
        }
        row = res.right
      }
      if (row === undefined) {
        const endMs = yield* Clock.currentTimeMillis
        return {
          verdict: "FAIL" as const,
          evidence: { pattern: "journal-sink", state: "JOURNAL_ROW_MISSING", anchor: `${inp.node.id}:row-missing` },
          timing: { startMs, endMs },
          outputs: { error: "journal.append returned undefined", written: payload },
          error: "JOURNAL_ROW_MISSING: append did not produce a JournalRow"
        } as NodeResult
      }
      const endMs = yield* Clock.currentTimeMillis
      const outPayload = { written: payload, row }
      return { verdict: "PASS" as const, evidence: { pattern: "journal-sink", state: "WRITTEN", anchor: `${inp.node.id}:written` }, timing: { startMs, endMs }, outputs: { ...outPayload, default: outPayload } } as NodeResult
    })
}
