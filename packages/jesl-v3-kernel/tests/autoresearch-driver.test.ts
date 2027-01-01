import { describe, it, expect } from "@effect/vitest"
import { Effect } from "effect"
import { Llm } from "../core/caps"
import { DRIVER_NAME, KERNEL_CAPS, ResearchDriverLive, hasLlm, makeResearchDriverLive } from "../kernels/autoresearch/driver"

describe("autoresearch production driver", () => {
  it.effect("exports live ACP Llm driver and fails closed with [JESL CAP-UNBOUND] when host ACP/:8090 is unavailable", () =>
    Effect.gen(function* () {
      expect(hasLlm).toBe(true)
      expect(DRIVER_NAME).toBe("research-live")
      expect(KERNEL_CAPS).toContain("Llm")
      expect(ResearchDriverLive).toBeDefined()
      const llm = yield* Llm
      const res = yield* llm.callModel({ system: "s", prompt: "p", maxTokens: 32 }).pipe(Effect.either)
      expect(res._tag).toBe("Left")
      if (res._tag === "Left") {
        expect((res.left as any).code).toBe("[JESL CAP-UNBOUND]")
      }
    }).pipe(
      Effect.provide(
        makeResearchDriverLive({
          opencodeBin: "/nonexistent/opencode-unavailable",
          systemOneUrl: "http://127.0.0.1:19999/v1/systemone",
        })
      )
    ))
})
