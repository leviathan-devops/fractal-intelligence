import { Effect, Clock } from "effect"
import type { NodeImpl } from "../core/registry"
import { getRegisteredImplSync, replaceStubSync } from "../core/registry"
import type { NodeInput, NodeResult } from "./shared"
import { Subagent, requireCaps } from "../core/caps"
import { isValidTier2Bracket } from "../core/compiler"

export const subagentDispatchNode: NodeImpl = {
  kind: "subagent-dispatch",
  family: "generation",
  requiredCaps: ["Subagent"],
  invoke: (input: unknown, _ctx: unknown) =>
    Effect.gen(function* () {
      const inp = input as NodeInput
      const nodeId = inp.node.id
      const startMs = yield* Clock.currentTimeMillis
      const cfg = (inp.node.config ?? {}) as Record<string, unknown>
      const bracket = (cfg["bracket"] ?? (inp.node as { bracket?: unknown }).bracket) as unknown
      if (!isValidTier2Bracket(bracket)) {
        const endMs = yield* Clock.currentTimeMillis
        return {
          verdict: "FAIL" as const,
          evidence: { pattern: "subagent-dispatch.bracket", state: "FAIL", anchor: `${nodeId}:bracket-invalid` },
          timing: { startMs, endMs },
          error: {
            code: "[JESL UNBRACKETED-GENERATION]",
            node: nodeId,
            field: "bracket",
            expected: "{contract, repair<=2, confidenceFloor>=0.55}",
            actual: bracket == null ? "absent" : JSON.stringify(bracket),
            remedy: "declare valid bracket.contract, repair {target, max<=2}, and confidenceFloor in [0.55,1]"
          }
        } as unknown as NodeResult
      }
      yield* requireCaps([Subagent] as any, nodeId)
      const promptFile = String(
        cfg["promptFile"] ??
          (inp.inbound as Record<string, unknown> | undefined)?.["promptFile"] ??
          cfg["prompt"] ??
          ""
      ).trim()
      if (!promptFile) {
        const endMs = yield* Clock.currentTimeMillis
        return {
          verdict: "FAIL" as const,
          evidence: { pattern: "subagent-dispatch.missing-prompt", state: "FAIL", anchor: `${nodeId}:missing-promptFile` },
          timing: { startMs, endMs },
          error: { code: "[JESL CHANNEL-UNSET]", node: nodeId, field: "promptFile" }
        } as unknown as NodeResult
      }
      const subagent = yield* Subagent
      const res = yield* Effect.either(subagent.dispatch(promptFile))
      const endMs = yield* Clock.currentTimeMillis
      if (res._tag === "Left") {
        const err = res.left as any
        return {
          verdict: "FAIL" as const,
          evidence: { pattern: "subagent-dispatch.error", state: "FAIL", anchor: `${nodeId}:dispatch-error` },
          timing: { startMs, endMs },
          error: { code: err?.code ?? "SUBAGENT_DISPATCH_ERROR", message: err?.message ?? String(err) }
        } as unknown as NodeResult
      }
      const out = res.right
      return {
        verdict: "PASS" as const,
        evidence: { pattern: "subagent-dispatch.ok", state: "PASS", anchor: `${nodeId}:${promptFile.slice(0, 40)}` },
        timing: { startMs, endMs },
        outputs: { result: out, code: out, output: out, default: out }
      } as NodeResult
    })
}

if (getRegisteredImplSync("subagent-dispatch") !== subagentDispatchNode) {
  replaceStubSync("subagent-dispatch", subagentDispatchNode as any)
}
