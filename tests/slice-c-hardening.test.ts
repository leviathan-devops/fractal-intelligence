import { describe, it, expect } from "@effect/vitest"
import { Effect, Layer } from "effect"
import * as Fs from "node:fs"
import * as Os from "node:os"
import * as Path from "node:path"
import { makeBus, Bus } from "../core/bus"
import { Shell } from "../core/caps"
import { Journal } from "../core/journal"
import { JeslUnbracketedGeneration, JeslUnknownNode } from "../core/errors"
import { CliLive } from "../drivers/cli-live"
import { onToolExecuteBefore } from "../drivers/hook-bridge"
import { HostTransportTag, ScriptedTransport } from "../drivers/opencode-live"
import { makeSessionLive, Session } from "../drivers/session-live"
import { HostTransportTag as LeafTransportTag } from "../drivers/transport"
import { calibrate } from "../mpse/calibrate"
import { runDemoSync } from "../mpse/demo"
import { emitChain } from "../packager/chain"
import { isKnownKindSync, validatedDoc } from "../packager/shared"
import { LspCap } from "../scanners/lsp"
import { PBA_HIT_EVENT } from "../scanners/shared"
import { rebuildSummaryFromRows } from "../workflow/jesl-run"
import { makeArtifactGate } from "../wraps/artifact-gate"
import { BehaviorEngine, makeBehaviorEngine } from "../wraps/behavior-engine"
import { makeEffectLsp } from "../wraps/effect-lsp"
import { makeToolEngine, ToolEngine } from "../wraps/tool-engine"

describe("slice-c hardening — fail-closed & single-source-of-truth contracts", () => {
  it.effect("1. transport leaf breaks DAG cycle and preserves HostTransportTag identity", () =>
    Effect.gen(function* () {
      expect(HostTransportTag).toBe(LeafTransportTag)
      const transport = new ScriptedTransport({ answers: ["leaf-ok"] })
      const ans = yield* Effect.flatMap(Session, (s) => s.ask("ping")).pipe(Effect.provide(makeSessionLive(transport)))
      expect(ans).toBe("leaf-ok")
    }))

  it.effect("2. cli-live Shell timeout rejects with TIMEOUT code", () =>
    Effect.gen(function* () {
      const res = yield* Effect.flatMap(Shell, (s) =>
        s.exec("sleep 2", { timeoutMs: 50, maxOutputBytes: 1024 })
      ).pipe(Effect.provide(CliLive as Layer.Layer<Shell>), Effect.either)
      expect(res._tag).toBe("Left")
      if (res._tag === "Left") {
        expect((res.left as any).code).toBe("TIMEOUT")
      }
    }))

  it.effect("3. hook-bridge fails closed if ToolEngine.intercept fails", () =>
    Effect.gen(function* () {
      const bus = yield* makeBus
      const failingEngine = Layer.succeed(ToolEngine, {
        intercept: () => Effect.fail(new Error("engine exploded"))
      })
      const layer = Layer.mergeAll(Layer.succeed(Bus, bus), failingEngine)
      const verdict = yield* onToolExecuteBefore({ tool: "bash", args: {}, runId: "r-fail" }).pipe(Effect.provide(layer))
      expect(verdict.allow).toBe(false)
      if (!verdict.allow) {
        expect((verdict.reason as any).code).toBe("TOOL_ENGINE_INTERCEPT_ERROR")
      }
    }))

  it("4. mpse/calibrate propagates registry.discharge exceptions instead of swallowing", () => {
    const brokenRegistry: any = {
      rules: new Map([["R1", { cardId: "R1", oracleKey: "R1", expected: 1, expr: null, provenance: { source: "test", line: 1, quote: "" } }]]),
      appendOnly: true as const,
      get: (id: string) => brokenRegistry.rules.get(id),
      has: (id: string) => brokenRegistry.rules.has(id),
      size: () => brokenRegistry.rules.size,
      discharge: () => {
        throw new Error("ORACLE_INTERNAL_FAULT")
      }
    }
    expect(() => calibrate(brokenRegistry, [{ ruleId: "R1", actual: 1 }])).toThrow("ORACLE_INTERNAL_FAULT")
  })

  it("5a. mpse/demo computeExpr fails closed on unrecognized _tag instead of returning 42", () => {
    const dir = Fs.mkdtempSync(Path.join(Os.tmpdir(), "jesl-demo-bad-"))
    const docPath = Path.join(dir, "bad-expr.json")
    Fs.writeFileSync(
      docPath,
      JSON.stringify({
        $schema: "trident-workflow-v1",
        meta: { name: "bad-expr", tier: 1 },
        nodes: [
          {
            id: "n1",
            type: "math-eval",
            config: {
              math: "unknown",
              expr: { _tag: "nonexistentOp", left: { _tag: "literal", value: 1 } },
              expected: 42
            }
          }
        ],
        edges: []
      })
    )
    try {
      expect(() => runDemoSync(docPath)).toThrow(/unrecognized or malformed AST node/)
    } finally {
      Fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  it("5b. mpse/demo & packager/shared delegate isKnownKindSync to core/registry", () => {
    expect(isKnownKindSync("fta-input-transformer")).toBe(true)
    expect(isKnownKindSync("systemone-8090-judge")).toBe(true)
    expect(isKnownKindSync("nonexistent-kind-xyz")).toBe(false)
  })

  it.effect("6. packager emits real JeslUnbracketedGeneration & JeslUnknownNode instances", () =>
    Effect.gen(function* () {
      const badUnbracketedDoc = {
        $schema: "trident-workflow-v1",
        meta: { name: "unbracketed-test", tier: 2 },
        nodes: [{ id: "p1", type: "prompt", class: "generation", bracket: { contract: "   " } }],
        edges: []
      }
      const resUnb = yield* validatedDoc(badUnbracketedDoc).pipe(Effect.either)
      expect(resUnb._tag).toBe("Left")
      if (resUnb._tag === "Left") {
        expect(resUnb.left).toBeInstanceOf(JeslUnbracketedGeneration)
      }

      const badFloorDoc = {
        $schema: "trident-workflow-v1",
        meta: { name: "bad-floor", tier: 2 },
        nodes: [{ id: "p1", type: "prompt", class: "generation", bracket: { contract: "schema.json", confidenceFloor: 1.5 } }],
        edges: []
      }
      const resFloor = yield* validatedDoc(badFloorDoc).pipe(Effect.either)
      expect(resFloor._tag).toBe("Left")
      if (resFloor._tag === "Left") {
        expect(resFloor.left).toBeInstanceOf(JeslUnbracketedGeneration)
      }

      const unknownDoc = {
        $schema: "trident-workflow-v1",
        meta: { name: "unknown-test", tier: 1 },
        nodes: [{ id: "u1", type: "bogus-node-kind" }],
        edges: []
      }
      const resUnknown = yield* emitChain(unknownDoc).pipe(Effect.either)
      expect(resUnknown._tag).toBe("Left")
      if (resUnknown._tag === "Left") {
        expect(resUnknown.left).toBeInstanceOf(JeslUnknownNode)
      }
    }))

  it("7. workflow rebuildSummaryFromRows returns INCONCLUSIVE when no verdict rows exist", () => {
    const invokeOnlyRows = [
      { seq: 0, ts: 1, run: "r1", node: "A", kind: "invoke", source: "workflow/JeslRun/node:A", prev: "genesis", self: "s1" }
    ]
    const rebuilt = rebuildSummaryFromRows(invokeOnlyRows, "r1")
    expect(rebuilt.verdict).toBe("INCONCLUSIVE")
    const emptyRebuilt = rebuildSummaryFromRows([], "r2")
    expect(emptyRebuilt.verdict).toBe("INCONCLUSIVE")
  })

  it.effect("8. wraps/artifact-gate propagates Journal.append and LspCap.diagnose failures", () =>
    Effect.gen(function* () {
      const bus = yield* makeBus
      const failingJournal = Layer.succeed(Journal, {
        append: () => Effect.die(new Error("JOURNAL_DISK_FULL")),
        rows: () => Effect.succeed([])
      } as any)
      const okLsp = Layer.succeed(LspCap, { diagnose: () => Effect.succeed([]) })
      const gate1: any = yield* (makeArtifactGate as Effect.Effect<any, never, any>).pipe(
        Effect.provide(Layer.mergeAll(Layer.succeed(Bus, bus), failingJournal, okLsp))
      )
      const resJournalFail = yield* Effect.exit(
        (gate1.handleWrite("foo.ts", "r-jfail") as Effect.Effect<unknown, unknown>).pipe(
          Effect.provide(Layer.mergeAll(Layer.succeed(Bus, bus), failingJournal, okLsp))
        )
      )
      expect(resJournalFail._tag).toBe("Failure")

      const failingLsp = Layer.succeed(LspCap, {
        diagnose: () => Effect.fail(new Error("LSP_CRASHED"))
      })
      const gate2: any = yield* (makeArtifactGate as Effect.Effect<any, never, any>).pipe(
        Effect.provide(Layer.mergeAll(Layer.succeed(Bus, bus), failingLsp))
      )
      const resLspFail = yield* Effect.either(
        (gate2.handleWrite("foo.ts", "r-lfail") as Effect.Effect<unknown, unknown>).pipe(
          Effect.provide(Layer.mergeAll(Layer.succeed(Bus, bus), failingLsp))
        )
      )
      expect(resLspFail._tag).toBe("Left")
    }))

  it.effect("9. wraps/behavior-engine poisons state loudly when pbaHandler fails", () =>
    Effect.gen(function* () {
      const bus = yield* makeBus
      const behavior = yield* makeBehaviorEngine.pipe(Effect.provideService(Bus, bus))
      const { Ref } = yield* Effect.promise(() => import("effect"))
      yield* Ref.update(behavior._stateRef, (m) => {
        const nm = new Map(m)
        nm.set("TEST_EVASION", {
          family: "TEST_EVASION",
          armedAtSeq: 0,
          armedUntilSeq: 5,
          escalationCount: -1,
          deadlineWindow: 5,
          skipTier: 0
        })
        return nm
      })
      yield* bus.emit(PBA_HIT_EVENT, { family: "TEST_EVASION" }, "r-bad")
      const exitArmed = yield* Effect.exit(behavior.isArmed("TEST_EVASION"))
      expect(exitArmed._tag).toBe("Failure")
    }))

  it.effect("10. wraps/effect-lsp fails closed on malformed or empty CLI output", () =>
    Effect.gen(function* () {
      const dir = Fs.mkdtempSync(Path.join(Os.tmpdir(), "jesl-lsp-bad-"))
      const badJsonScript = Path.join(dir, "bad-json.sh")
      const emptyScript = Path.join(dir, "empty.sh")
      Fs.writeFileSync(badJsonScript, "#!/bin/sh\necho 'not valid json'\n", { mode: 0o755 })
      Fs.writeFileSync(emptyScript, "#!/bin/sh\nexit 1\n", { mode: 0o755 })
      try {
        const lspBad = makeEffectLsp({ cliPath: badJsonScript })
        expect(lspBad.isAvailable()).toBe(true)
        const resBad = yield* Effect.either(lspBad.diagnose("sample.ts"))
        expect(resBad._tag).toBe("Left")

        const lspEmpty = makeEffectLsp({ cliPath: emptyScript })
        expect(lspEmpty.isAvailable()).toBe(true)
        const resEmpty = yield* Effect.either(lspEmpty.diagnose("sample.ts"))
        expect(resEmpty._tag).toBe("Left")
      } finally {
        Fs.rmSync(dir, { recursive: true, force: true })
      }
    }))

  it.effect("11. wraps/tool-engine fails loudly when behaviorEngine defects instead of defaulting to unarmed", () =>
    Effect.gen(function* () {
      const bus = yield* makeBus
      const brokenBehavior = Layer.succeed(BehaviorEngine, {
        isArmed: () => Effect.die(new Error("BEHAVIOR_DEFECT")),
        isArmedForTool: () => Effect.die(new Error("BEHAVIOR_DEFECT")),
        armedFamilyForTool: () => Effect.die(new Error("BEHAVIOR_DEFECT")),
        getState: () => Effect.succeed(null),
        getAllArmed: () => Effect.die(new Error("BEHAVIOR_DEFECT")),
        getSeq: () => Effect.succeed(0),
        advanceSeq: () => Effect.void,
        _seqRef: null as any,
        _stateRef: null as any
      })
      const tool = yield* makeToolEngine.pipe(
        Effect.provide(Layer.mergeAll(Layer.succeed(Bus, bus), brokenBehavior))
      )
      const res = yield* Effect.either(tool.intercept({ tool: "read", run: "r-defect" }))
      expect(res._tag).toBe("Left")
      if (res._tag === "Left") {
        expect(String((res.left as Error).message)).toContain("ToolEngine intercept failed loudly")
      }
    }))
})
