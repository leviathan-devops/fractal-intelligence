import { Effect, Clock, Cause, Option, Context, Exit } from "effect"
import { JeslCapUnbound, JeslChannelUnset, JeslUnknownNode, type JeslError } from "./errors"
import type { WorkflowDoc } from "./schema"
import { Journal, simpleHashExport, canonicalSerializeExport } from "./journal"
import { getRegisteredImplSync } from "./registry"
import { buildGraph } from "./graph"

export type Verdict = "PASS" | "FAIL" | "INCONCLUSIVE" | "READY_FALSE"

export interface Triplet {
  readonly pattern: string
  readonly state: string
  readonly anchor: string
}

export interface NodeResult {
  readonly verdict: Verdict
  readonly outputs?: Record<string, unknown>
  readonly error?: JeslError
  readonly evidence: Triplet
  readonly timing: { startMs: number; endMs: number }
}

export interface JournalRow {
  readonly seq: number
  readonly ts: number
  readonly run: string
  readonly node: string
  readonly kind: "invoke" | "verdict" | "bus.event" | "bus.handler.error" | "run.open" | "run.close"
  readonly verdict?: Verdict
  readonly evidence?: Triplet
  readonly source: string
  readonly prev: string
  readonly self: string
}

export interface RunBudget {
  readonly startedAt: number
  readonly deadlineMs: number
  readonly maxNodesFiring: number
}

export interface ChannelsView {
  readonly write: (name: string, value: unknown) => Effect.Effect<void>
  readonly isWritten?: (name: string) => Effect.Effect<boolean>
}

export interface JournalView {
  readonly append: (draft: { run: string; node: string; kind: "invoke" | "verdict"; verdict?: Verdict; evidence?: Triplet; source: string; ts: number }) => Effect.Effect<JournalRow>
}

export interface NodeInput {
  readonly node: Readonly<{ id: string; type: string }>
  readonly inbound: Readonly<Record<string, unknown>>
}

export interface NodeHandle {
  readonly invoke: (input: NodeInput, ctx: RunContext) => Effect.Effect<NodeResult, JeslError>
  readonly requiredCaps?: ReadonlyArray<string>
}

export interface RunContext {
  readonly runId: string
  readonly doc: WorkflowDoc
  readonly channels?: ChannelsView
  readonly journal?: JournalView
  readonly bus?: unknown
  readonly caps: Context.Context<any>
  readonly clock: Clock.Clock
  readonly budget: RunBudget
  readonly vars: Readonly<Record<string, unknown>>
  readonly nodeHandles: Record<string, NodeHandle>
  readonly boundCaps?: ReadonlySet<string>
  readonly capsRequirements?: Record<string, ReadonlyArray<string>>
}

export interface RunSummary {
  readonly results: Record<string, NodeResult>
  readonly batches: ReadonlyArray<ReadonlyArray<string>>
  readonly rows: ReadonlyArray<JournalRow>
  readonly verdict?: Verdict
}

export const runProgram = (doc: WorkflowDoc, ctx: RunContext): Effect.Effect<RunSummary, JeslError> =>
  Effect.gen(function* () {
    yield* buildGraph(doc)
    const inbound = new Map<string, Set<string>>()
    const outbound = new Map<string, Array<{ to: string; via: string }>>()
    for (const n of doc.nodes) {
      inbound.set(n.id, new Set())
      outbound.set(n.id, [])
    }
    for (const e of doc.edges) {
      inbound.get(e.to)?.add(e.via)
      outbound.get(e.from)?.push({ to: e.to, via: e.via })
    }
    const nodeMap = new Map(doc.nodes.map((n) => [n.id, n] as const))
    const written = new Set<string>()
    const channelData = new Map<string, unknown>()
    for (const k of Object.keys(ctx.vars ?? {})) { written.add(k); channelData.set(k, (ctx.vars as any)[k]) }
    if ((doc as any).vars) {
      for (const k of Object.keys((doc as any).vars)) { written.add(k); if (!channelData.has(k)) channelData.set(k, (doc as any).vars[k]) }
    }
    const completed = new Set<string>()
    const results: Record<string, NodeResult> = {}
    const batches: string[][] = []
    const internalRows: JournalRow[] = []
    let seq = 0
    let prevSelf = "genesis"
    const journalAppend = (draft: { run: string; node: string; kind: "invoke" | "verdict"; verdict?: Verdict; evidence?: Triplet; source: string; ts: number }): Effect.Effect<JournalRow> => {
      if (ctx.journal?.append) {
        return Effect.gen(function* () {
          const row = yield* ctx.journal!.append(draft as any)
          internalRows.push(row)
          return row
        })
      }
      return Effect.gen(function* () {
        const row: JournalRow = {
          seq: seq++,
          ts: draft.ts,
          run: draft.run,
          node: draft.node,
          kind: draft.kind as any,
          verdict: draft.verdict,
          evidence: draft.evidence,
          source: draft.source,
          prev: prevSelf,
          self: ""
        } as JournalRow
        // The fallback path must produce rows the journal's verifyChain can verify — same canonical+hash algorithm ( Law 6: the chain is THE proof ).
        const base: Omit<JournalRow, "self"> = {
          seq: row.seq, ts: row.ts, run: row.run, node: row.node, kind: row.kind as any,
          verdict: row.verdict as any, evidence: row.evidence, source: row.source, prev: row.prev
        }
        const self = simpleHashExport(canonicalSerializeExport(base as unknown) + "\x00" + row.prev)
        const finalRow = { ...row, self } as JournalRow
        prevSelf = self
        internalRows.push(finalRow)
        return finalRow
      })
    }
    const maxFiring = ctx.budget?.maxNodesFiring ?? 15
    const deadlineMs = ctx.budget?.deadlineMs ?? 600000
    const rawStartedAt = ctx.budget?.startedAt ?? 0
    const startedAt = rawStartedAt > 0 ? rawStartedAt : (yield* Clock.currentTimeMillis)
    while (completed.size < doc.nodes.length) {
      const now = yield* Clock.currentTimeMillis
      if (now - startedAt > deadlineMs) {
        return yield* Effect.fail(new JeslChannelUnset({
          code: "[JESL CHANNEL-UNSET]",
          node: "executor",
          field: "budget.deadlineMs",
          expected: `complete all ${doc.nodes.length} nodes within ${deadlineMs}ms`,
          actual: `expired after ${now - startedAt}ms (${completed.size}/${doc.nodes.length} completed)`,
          remedy: "increase budget.deadlineMs or reduce node latency"
        }) as unknown as JeslError)
      }
      const ready: string[] = []
      for (const n of doc.nodes) {
        if (completed.has(n.id)) continue
        const req = inbound.get(n.id) ?? new Set()
        let ok = true
        for (const ch of req) {
          if (!written.has(ch)) { ok = false; break }
        }
        if (ok) ready.push(n.id)
      }
      if (ready.length === 0) {
        const hasBlocker = Object.values(results).some((r) => r.verdict === "FAIL" || r.verdict === "READY_FALSE" || r.verdict === "INCONCLUSIVE")
        if (hasBlocker) break
        return yield* Effect.fail(new JeslChannelUnset({
          code: "[JESL CHANNEL-UNSET]",
          node: "executor",
          field: "channels",
          expected: `all ${doc.nodes.length} nodes ready and executed`,
          actual: `stalled at ${completed.size}/${doc.nodes.length} completed nodes with no ready nodes`,
          remedy: "ensure upstream nodes emit declared outbound channel keys"
        }) as unknown as JeslError)
      }
      const batch = ready.slice(0, maxFiring)
      batches.push([...batch])
      for (const nodeId of batch) {
        const nodeType = nodeMap.get(nodeId)?.type
        const handle =
          (ctx.nodeHandles?.[nodeId] as NodeHandle | undefined) ??
          (nodeType ? (getRegisteredImplSync(nodeType) as unknown as NodeHandle | undefined) : undefined)
        if (!handle) {
          return yield* Effect.fail(new JeslUnknownNode({
            code: "[JESL UNKNOWN-NODE]",
            node: nodeId,
            field: "nodeHandles",
            expected: "registered NodeHandle for node",
            actual: `missing handle for node '${nodeId}' (type=${nodeType ?? "unknown"})`,
            remedy: "compile via compileCard() or supply a registered NodeHandle in ctx.nodeHandles"
          }) as unknown as JeslError)
        }
        const reqCaps: ReadonlyArray<string> = (handle as any)?.requiredCaps ?? (ctx as any).capsRequirements?.[nodeId] ?? []
        if (reqCaps.length > 0) {
          const bound: ReadonlySet<string> = (ctx as any).boundCaps ?? new Set<string>()
          for (const cap of reqCaps) {
            const isBound = bound instanceof Set ? bound.has(cap) : false
            if (!isBound) {
              return yield* Effect.fail(new JeslCapUnbound({
                code: "[JESL CAP-UNBOUND]",
                node: nodeId,
                field: "caps",
                expected: `driver Layer providing ${cap}`,
                actual: cap,
                remedy: "run under a driver that binds the cap, or drop the node"
              }) as unknown as JeslError)
            }
          }
        }
      }
      const perNode = (nodeId: string): Effect.Effect<NodeResult, JeslError> =>
        Effect.gen(function* () {
          const nodeDecl = nodeMap.get(nodeId)
          const handle =
            (ctx.nodeHandles?.[nodeId] as NodeHandle | undefined) ??
            (nodeDecl ? (getRegisteredImplSync(nodeDecl.type) as unknown as NodeHandle | undefined) : undefined)
          if (!handle) {
            return yield* Effect.fail(new JeslUnknownNode({
              code: "[JESL UNKNOWN-NODE]",
              node: nodeId,
              field: "nodeHandles",
              expected: "registered NodeHandle for node",
              actual: `missing handle for node '${nodeId}' (type=${nodeDecl?.type ?? "unknown"})`,
              remedy: "compile via compileCard() or supply a registered NodeHandle in ctx.nodeHandles"
            }) as unknown as JeslError)
          }
          const startMs = yield* Clock.currentTimeMillis
          yield* journalAppend({ run: ctx.runId, node: nodeId, kind: "invoke", source: `workflow/${(doc as any).meta?.name ?? "wf"}/${nodeId}`, ts: startMs })
          const req = inbound.get(nodeId) ?? new Set()
          // The node's REAL inbound: channel name → the written value (node outputs first, seeded vars as the fallback) — nodes read their inputs through this (Law: dataflow readiness over named channels).
          const inboundData: Record<string, unknown> = {}
          for (const ch of req) inboundData[ch] = channelData.has(ch) ? channelData.get(ch) : (ctx.vars as any)?.[ch]
          const input: NodeInput = { node: nodeDecl as any, inbound: inboundData }
          const ambientCtx = yield* (Effect.context<any>() as Effect.Effect<Context.Context<any>>)
          const runCaps = (ctx as any).caps
          const mergedCtx = runCaps ? Context.merge(runCaps as Context.Context<any>, ambientCtx) : ambientCtx
          const hasAmbientJournal = Option.isSome(Context.getOption(mergedCtx, Journal as any))
          const effectiveCtx =
            ctx.journal?.append || hasAmbientJournal
              ? ctx
              : ({ ...ctx, journal: { append: journalAppend } } as RunContext)
          const invokeEffect = handle.invoke(input, effectiveCtx as any).pipe(Effect.provide(mergedCtx)) as Effect.Effect<NodeResult, JeslError>
          const exit = yield* Effect.exit(invokeEffect)
          const endMs = yield* Clock.currentTimeMillis
          let nr: NodeResult
          if (Exit.isSuccess(exit)) {
            const v = exit.value as NodeResult
            const rawEv = (v as any).evidence
            if (!rawEv || typeof rawEv !== "object" || typeof rawEv.pattern !== "string" || !rawEv.pattern) {
              nr = {
                verdict: "FAIL",
                outputs: (v as any).outputs,
                evidence: { pattern: "executor.missing-evidence", state: "FAIL", anchor: `workflow/${(doc as any).meta?.name ?? "wf"}/${nodeId}` },
                timing: { startMs, endMs }
              }
            } else {
              nr = { verdict: v.verdict, outputs: (v as any).outputs, error: (v as any).error, evidence: rawEv, timing: { startMs, endMs } }
            }
          } else {
            const cause = exit.cause
            const failureOpt = Cause.failureOption(cause)
            if (Option.isSome(failureOpt)) {
              const err: any = failureOpt.value as JeslError
              const errCode = typeof err?.code === "string" ? err.code : ""
              const isWholeRunRefusal =
                err?._tag === "JeslCapUnbound" ||
                err?._tag === "JeslUnknownNode" ||
                err?._tag === "JeslCycle" ||
                err?._tag === "JeslTierViolation" ||
                err?._tag === "JeslUnbracketedGeneration" ||
                err?._tag === "JeslOracleMissing" ||
                err?._tag === "JeslNoSeed" ||
                (errCode.startsWith("[JESL ") && errCode !== "[JESL CHANNEL-UNSET]")
              if (isWholeRunRefusal) {
                return yield* Effect.fail(err as JeslError)
              }
              nr = { verdict: "FAIL", error: err, evidence: { pattern: "executor.failure", state: "FAIL", anchor: `workflow/${(doc as any).meta?.name ?? "wf"}/${nodeId}` }, timing: { startMs, endMs } }
            } else {
              nr = { verdict: "INCONCLUSIVE", evidence: { pattern: "executor.defect", state: "INCONCLUSIVE", anchor: `workflow/${(doc as any).meta?.name ?? "wf"}/${nodeId}` }, timing: { startMs, endMs } }
            }
          }
          yield* journalAppend({ run: ctx.runId, node: nodeId, kind: "verdict", verdict: nr.verdict, evidence: nr.evidence, source: `workflow/${(doc as any).meta?.name ?? "wf"}/${nodeId}`, ts: endMs })
          const outs = outbound.get(nodeId) ?? []
          for (const e of outs) {
            const outputsObj = nr.outputs as Record<string, unknown> | undefined
            const hasVia = outputsObj !== undefined && Object.prototype.hasOwnProperty.call(outputsObj, e.via) && outputsObj[e.via] !== undefined
            const hasDefault = outputsObj !== undefined && Object.prototype.hasOwnProperty.call(outputsObj, "default") && outputsObj["default"] !== undefined
            if (hasVia || hasDefault) {
              const val = hasVia ? outputsObj![e.via] : outputsObj!["default"]
              written.add(e.via)
              channelData.set(e.via, val)
              if (ctx.channels?.write) {
                yield* (ctx.channels.write(e.via, val) as Effect.Effect<void, JeslError>)
              }
            } else if (nr.verdict === "PASS") {
              return yield* Effect.fail(new JeslChannelUnset({
                code: "[JESL CHANNEL-UNSET]",
                node: nodeId,
                field: e.via,
                expected: `outputs.${e.via} or outputs.default from node ${nodeId}`,
                actual: "undefined",
                remedy: `emit outputs['${e.via}'] or outputs.default from ${nodeId}`
              }) as unknown as JeslError)
            }
          }
          return nr
        })
      const nodeResults = yield* Effect.forEach(batch, perNode, { concurrency: maxFiring })
      batch.forEach((id, idx) => {
        const nr = nodeResults[idx]!
        results[id] = nr
        completed.add(id)
      })
    }
    const rows = internalRows
    const vals = Object.values(results)
    const verdict: Verdict =
      vals.length < doc.nodes.length || vals.some((r) => r.verdict === "FAIL")
        ? "FAIL"
        : vals.some((r) => r.verdict === "READY_FALSE")
          ? "READY_FALSE"
          : vals.some((r) => r.verdict === "INCONCLUSIVE")
            ? "INCONCLUSIVE"
            : "PASS"
    const summary: RunSummary = { results, batches, rows, verdict }
    return summary
  })
