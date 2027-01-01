/**
 * nodes/fta-transformer-gate.ts — First-class JESL v3 FTA Dynamic Input-Transformer & DecisionMatrix Nodes.
 *
 * Registers two append-only node kinds into core/registry.ts (zero mock-split):
 *   1. `fta-input-transformer` — executes a GatewayAnchorSpec (MPSE | AFMC | stdout | sqlite_outcome |
 *      report_gate | hook_cwd | composite) -> emits StratifiedTensor + ValidMask + ProofClass + HardVetoCode[].
 *   2. `fta-decision-gate`     — evaluates DecisionMatrix (-Infinity hard vetoes) + DualPolarityField
 *      + optional Viterbi2Best across upstream transformed signals -> PASS | FAIL | INCONCLUSIVE.
 */
import { Effect, Clock } from "effect"
import { getRegisteredImplSync, replaceStubSync, type NodeImpl } from "../core/registry"
import type { NodeInput, NodeResult } from "./shared"
import {
  evaluateDecisionMatrix,
  evaluateDualPolarityField,
  makeStratifiedTensor,
  solveViterbi2Best,
  type DecisionCell,
  type HardVetoCode,
  type PolarityForce,
  type ProofClass,
  type StratifiedTensor,
  type ViterbiStep
} from "../core/fta-tensor"
import {
  transformGatewayAnchor,
  type GatewayAnchorSpec,
  type TransformedSignal
} from "../core/input-transformer"

export const ftaInputTransformerNode: NodeImpl = {
  kind: "fta-input-transformer",
  family: "decision",
  requiredCaps: [],
  invoke: (input: unknown, ctx: unknown) =>
    Effect.gen(function* () {
      const inp = input as NodeInput
      const startMs = yield* Clock.currentTimeMillis
      const cfg = (inp.node.config ?? {}) as { anchor?: GatewayAnchorSpec }
      const varsAnchor = ((ctx as any)?.vars?.anchor ?? inp.inbound["anchor"]) as GatewayAnchorSpec | undefined
      const anchor = cfg.anchor ?? varsAnchor
      if (!anchor || typeof anchor !== "object" || !("kind" in anchor)) {
        const endMs = yield* Clock.currentTimeMillis
        return {
          verdict: "FAIL" as const,
          outputs: { proofClass: "BROKEN", hardVetoes: ["SCHEMA_MISMATCH"] },
          evidence: {
            pattern: "fta-input-transformer",
            state: "SCHEMA_MISMATCH",
            anchor: `${inp.node.id}:missing-anchor`
          },
          timing: { startMs, endMs }
        } as NodeResult
      }
      const transformed: TransformedSignal = yield* transformGatewayAnchor(anchor)
      const endMs = yield* Clock.currentTimeMillis
      const verdict = transformed.hardVetoes.length === 0 && transformed.proofClass === "RUNTIME_PROVEN" ? "PASS" : "FAIL"
      const payload = {
        transformed,
        tensor: transformed.tensor,
        proofClass: transformed.proofClass,
        hardVetoes: transformed.hardVetoes,
        diagnostics: transformed.diagnostics
      }
      return {
        verdict,
        outputs: { ...payload, default: payload },
        evidence: {
          pattern: `fta.transform.${transformed.anchorKind}`,
          state: `${transformed.proofClass}${transformed.hardVetoes.length ? ":" + transformed.hardVetoes.join(",") : ""}`,
          anchor: `${inp.node.id}:${transformed.anchorId}`
        },
        timing: { startMs, endMs }
      } as NodeResult
    })
}

export const ftaDecisionGateNode: NodeImpl = {
  kind: "fta-decision-gate",
  family: "decision",
  requiredCaps: [],
  invoke: (input: unknown, _ctx: unknown) =>
    Effect.gen(function* () {
      const inp = input as NodeInput
      const startMs = yield* Clock.currentTimeMillis
      const cfg = (inp.node.config ?? {}) as {
        semanticFloor?: number
        denyCeiling?: number
        forces?: ReadonlyArray<PolarityForce>
        viterbiSteps?: ReadonlyArray<ViterbiStep>
      }

      // Collect TransformedSignal(s) from inbound channels (supports fan-in from multiple transformer nodes!)
      const signals: TransformedSignal[] = []
      let semanticScore: number | undefined
      for (const val of Object.values(inp.inbound ?? {})) {
        if (!val || typeof val !== "object") continue
        const obj = val as Record<string, unknown>
        if ("transformed" in obj && obj["transformed"] && typeof obj["transformed"] === "object") {
          signals.push(obj["transformed"] as TransformedSignal)
        } else if ("proofClass" in obj && "tensor" in obj && "hardVetoes" in obj) {
          signals.push(obj as unknown as TransformedSignal)
        }
        if (typeof obj["weakestScore"] === "number") {
          semanticScore =
            semanticScore === undefined ? (obj["weakestScore"] as number) : Math.min(semanticScore, obj["weakestScore"] as number)
        }
      }

      if (signals.length === 0) {
        const endMs = yield* Clock.currentTimeMillis
        return {
          verdict: "FAIL" as const,
          outputs: { action: "HARD_DENY", score: Number.NEGATIVE_INFINITY, codes: ["POSITIVE_CONTROL_ZERO"] },
          evidence: {
            pattern: "fta-decision-gate",
            state: "HARD_DENY:POSITIVE_CONTROL_ZERO",
            anchor: `${inp.node.id}:empty-inbound`
          },
          timing: { startMs, endMs }
        } as NodeResult
      }

      const allVetoes: HardVetoCode[] = [...new Set(signals.flatMap((s) => s.hardVetoes))]
      const allCells = signals.flatMap((s) => s.tensor.cells)
      const fusedTensor: StratifiedTensor = makeStratifiedTensor(
        [...new Set(allCells.map((c) => c.axis))],
        [...new Set(allCells.map((c) => c.scale))],
        allCells
      )
      const worstProof: ProofClass =
        signals.some((s) => s.proofClass === "BROKEN")
          ? "BROKEN"
          : signals.some((s) => s.proofClass === "EXERCISED_EMPTY") || allVetoes.includes("EXERCISED_EMPTY")
            ? "EXERCISED_EMPTY"
            : signals.some((s) => s.proofClass === "TEST_PROVEN_ONLY") || allVetoes.includes("TEST_PROVEN_ONLY")
              ? "TEST_PROVEN_ONLY"
              : allVetoes.length === 0 && signals.every((s) => s.proofClass === "RUNTIME_PROVEN")
                ? "RUNTIME_PROVEN"
                : "BROKEN"

      const decision: DecisionCell = evaluateDecisionMatrix({
        proofClass: worstProof,
        hardVetoes: allVetoes,
        tensor: fusedTensor,
        semanticScore,
        semanticFloor: cfg.semanticFloor,
        denyCeiling: cfg.denyCeiling
      })

      const forces: PolarityForce[] = cfg.forces
        ? [...cfg.forces]
        : [
            ...allCells.map((c) => ({
              id: c.source,
              polarity: (c.valid && c.value >= 0.75 ? 1 : -1) as 1 | -1,
              weight: 1.0,
              activation: c.valid ? (c.value >= 0.75 ? c.value : 1.0 - c.value) : 1.0
            })),
            ...allVetoes.map((v) => ({
              id: `veto:${v}`,
              polarity: -1 as const,
              weight: 10.0,
              activation: 1.0
            }))
          ]
      const polarity = evaluateDualPolarityField(forces)

      const viterbi = cfg.viterbiSteps
        ? solveViterbi2Best(cfg.viterbiSteps, () => 0)
        : solveViterbi2Best(
            signals.map((s) => ({
              stepId: s.anchorId,
              states: ["RUNTIME_PROVEN", "HARD_DENY"],
              emission: {
                RUNTIME_PROVEN:
                  s.hardVetoes.length === 0 && s.proofClass === "RUNTIME_PROVEN" ? 1.0 : Number.NEGATIVE_INFINITY,
                HARD_DENY: s.hardVetoes.length > 0 ? 1.0 : -1.0
              }
            })),
            (a, b) => (a === "HARD_DENY" && b === "RUNTIME_PROVEN" ? Number.NEGATIVE_INFINITY : 0)
          )

      const endMs = yield* Clock.currentTimeMillis
      const verdict = decision.action === "ALLOW" ? "PASS" : decision.action === "ESCALATE" ? "INCONCLUSIVE" : "FAIL"
      const outPayload = {
        decision,
        polarity,
        viterbi,
        proofClass: worstProof,
        hardVetoes: decision.codes,
        diagnostics: signals.flatMap((s) => s.diagnostics)
      }
      return {
        verdict,
        outputs: { ...outPayload, default: outPayload },
        evidence: {
          pattern: "fta.decision_matrix",
          state: `${decision.action}${decision.codes.length ? ":" + decision.codes.join(",") : ""}`,
          anchor: `${inp.node.id}:score=${Number.isFinite(decision.score) ? decision.score.toFixed(4) : "-Infinity"}`
        },
        timing: { startMs, endMs }
      } as NodeResult
    })
}

if (getRegisteredImplSync("fta-input-transformer") !== ftaInputTransformerNode) {
  replaceStubSync("fta-input-transformer", ftaInputTransformerNode)
}
if (getRegisteredImplSync("fta-decision-gate") !== ftaDecisionGateNode) {
  replaceStubSync("fta-decision-gate", ftaDecisionGateNode)
}
