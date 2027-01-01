import { Effect, Clock, Layer, Context } from "effect"
import type { NodeImpl } from "../core/registry"
import { JeslCapUnbound } from "../core/errors"
import { ClockLive, InMemoryLive, TestLive, CliLive } from "../core/caps"
import type { NodeInput, NodeResult } from "./shared"

const loadedLayers = new Map<string, Layer.Layer<any>>()

const knownLayers: Record<string, Layer.Layer<any>> = {}

function ensureKnown() {
  if (Object.keys(knownLayers).length > 0) return
  const DummyTag = Context.GenericTag<{ v: string }>("jesl/DummyLayer")
  knownLayers["dummy"] = Layer.succeed(DummyTag, { v: "dummy" })
  knownLayers["clock"] = ClockLive
  knownLayers["inMemory"] = InMemoryLive
  knownLayers["test"] = TestLive
  knownLayers["cli"] = CliLive
}

export const layerLoaderNode: NodeImpl = {
  kind: "layer-loader",
  family: "decision",
  requiredCaps: [],
  invoke: (input: unknown, _ctx: unknown) =>
    Effect.gen(function* () {
      const inp = input as NodeInput
      const cfg = (inp.node.config ?? {}) as { layerName?: string; layer?: string; name?: string }
      const layerName = cfg.layerName ?? cfg.layer ?? cfg.name ?? (inp.inbound["layerName"] as string | undefined) ?? (inp.inbound["layer"] as string | undefined)
      const startMs = yield* Clock.currentTimeMillis
      if (!layerName) {
        const endMs = yield* Clock.currentTimeMillis
        return { verdict: "READY_FALSE" as const, evidence: { pattern: "layer-loader", state: "NO_NAME", anchor: `${inp.node.id}:no-layerName` }, timing: { startMs, endMs } } as NodeResult
      }
      ensureKnown()
      const layer = Object.prototype.hasOwnProperty.call(knownLayers, layerName) ? knownLayers[layerName] : undefined
      if (!layer) {
        const endMs = yield* Clock.currentTimeMillis
        const err = new JeslCapUnbound({
          code: "[JESL CAP-UNBOUND]",
          node: inp.node.id,
          field: "layerName",
          expected: `registered layer (${Object.keys(knownLayers).join(", ")})`,
          actual: layerName,
          remedy: "provide a registered layer name or register it explicitly in knownLayers"
        })
        return { verdict: "FAIL" as const, evidence: { pattern: "layer-loader", state: "NOT_FOUND", anchor: `${inp.node.id}:not-found:${layerName}` }, timing: { startMs, endMs }, error: err } as NodeResult
      }
      loadedLayers.set(layerName, layer)
      loadedLayers.set(inp.node.id, layer)
      const endMs = yield* Clock.currentTimeMillis
      return { verdict: "PASS" as const, evidence: { pattern: "layer-loader", state: "PROVIDED", anchor: `${inp.node.id}:${layerName}` }, timing: { startMs, endMs }, outputs: { layerName, provided: true, layer, default: layer } } as NodeResult
    })
}

export const _layerStore = loadedLayers
export const _knownLayers = knownLayers
export const _resetLayers = (key?: string) => {
  if (key) loadedLayers.delete(key)
  else loadedLayers.clear()
}
