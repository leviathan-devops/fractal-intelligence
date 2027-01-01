// Test stub Llm helper for idea-to-bible unit tests.
import { Effect, Layer } from "effect"
import { Llm } from "../../core/caps"
import type { ExploreResult } from "../../kernels/idea-to-bible/activities"

const EXPLORE_ANGLES = ["domain", "constraints", "value"] as const

function stubExploreResult(angle: string, idea: string): ExploreResult {
  const base = idea.slice(0, 80).trim()
  if (angle === "domain") return { angle, findings: [`domain: ${base}`, "entity: WorkflowDoc", "entity: NodeImpl", "boundary: core purity zero host imports"], confidence: 0.92, anchor: `explore:${angle}:1` }
  if (angle === "constraints") return { angle, findings: [`constraint: Effect-native`, `constraint: schema-gate before fiber`, "constraint: journal sha256 chain", "constraint: parallel forEach concurrency 15"], confidence: 0.88, anchor: `explore:${angle}:1` }
  return { angle, findings: [`value: ${base}`, "acceptance: tsc 0", "acceptance: 275/275 green", "acceptance: journal chain intact"], confidence: 0.9, anchor: `explore:${angle}:1` }
}

export const makeStubLlmLayer = (scripted?: Record<string, ExploreResult>): Layer.Layer<Llm, never, never> =>
  Layer.succeed(Llm, {
    callModel: (req: { system: string; prompt: string; maxTokens: number }) =>
      Effect.sync(() => {
        const prompt = req.prompt ?? ""
        for (const angle of EXPLORE_ANGLES) {
          if (prompt.includes(angle) || prompt.includes(`explore-${angle}`)) {
            if (scripted?.[angle]) return scripted[angle] as any
            return stubExploreResult(angle, prompt.slice(-200)) as any
          }
        }
        const first = EXPLORE_ANGLES[0]!
        if (scripted?.[first]) return scripted[first] as any
        return stubExploreResult(first, prompt.slice(-200)) as any
      })
  } as any)

export const StubLlmLive = makeStubLlmLayer()
