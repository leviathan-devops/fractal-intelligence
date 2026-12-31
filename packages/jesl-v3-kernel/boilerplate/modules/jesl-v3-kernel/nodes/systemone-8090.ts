/**
 * nodes/systemone-8090.ts — Fail-Closed Batched System One (:8090/v1/systemone) JESL Judge Node.
 *
 * Enforces:
 *   1. Respects AGY_SYSTEMONE_URL -> PARAGON_SYSTEMONE_URL -> http://127.0.0.1:8090/v1/systemone.
 *   2. Short-circuits cleanly (0 HTTP cost) if upstream FTA DecisionMatrix already issued -Infinity HARD_DENY.
 *   3. Zero silent fallback: network/HTTP/empty-answer failures return verdict=FAIL with SYSTEM_ONE_UNAVAILABLE.
 *   4. Handles gemini-decision-2 `noul` probability schema natively.
 */
import { Effect, Clock } from "effect"
import { Http, requireCaps } from "../core/caps"
import { getRegisteredImplSync, replaceStubSync, type NodeImpl } from "../core/registry"
import type { NodeInput, NodeResult } from "./shared"

export interface SystemOneQuestionSpec {
  readonly type: "noul" | "choice"
  readonly instructions: string
  readonly criteria?: Record<string, string>
  readonly choices?: ReadonlyArray<string>
}

export interface SystemOneCardConfig {
  readonly id: string
  readonly questions: Record<string, SystemOneQuestionSpec>
  readonly policy?: {
    readonly allow_floor?: number
    readonly deny_ceiling?: number
    readonly required_true?: ReadonlyArray<string>
    readonly required_choice?: Record<string, string>
  }
  readonly state?: string
  readonly timeoutMs?: number
  readonly systemOneUrl?: string
}

export function resolveSystemOneUrl(override?: string): string {
  const raw = (
    override ??
    process.env["AGY_SYSTEMONE_URL"] ??
    process.env["PARAGON_SYSTEMONE_URL"] ??
    "http://127.0.0.1:8090/v1/systemone"
  ).trim()
  if (raw.endsWith("/health")) return raw.slice(0, -"/health".length) + "/v1/systemone"
  if (!raw.endsWith("/v1/systemone")) return raw.replace(/\/+$/, "") + "/v1/systemone"
  return raw
}

function extractNoulProb(ans: Record<string, unknown>): number | null {
  if (typeof ans["noul"] === "number" && Number.isFinite(ans["noul"])) return ans["noul"]
  const probs = ans["probabilities"] as Record<string, unknown> | undefined
  if (probs && typeof probs === "object") {
    if (typeof probs["true"] === "number" && Number.isFinite(probs["true"])) return probs["true"]
    if (typeof probs["yes"] === "number" && Number.isFinite(probs["yes"])) return probs["yes"]
  }
  if (typeof ans["answer"] === "boolean") return ans["answer"] ? 1.0 : 0.0
  if (typeof ans["confidence"] === "number" && Number.isFinite(ans["confidence"])) return ans["confidence"]
  return null
}

export interface SystemOneEvalResult {
  readonly ok: boolean
  readonly cardId: string
  readonly verdict: "ALLOW" | "DENY" | "ESCALATE" | "SYSTEM_ONE_UNAVAILABLE"
  readonly weakestScore: number
  readonly weakestClause: string
  readonly clauseScores: Record<string, number>
  readonly choiceResults?: Record<string, string>
  readonly error?: string
}

const DEFAULT_ALLOW_FLOOR = 0.75
const DEFAULT_DENY_CEILING = 0.35

interface HttpCapResponse {
  readonly status: number
  readonly body: string
}

export function callSystemOne8090(
  cfg: SystemOneCardConfig,
  stateText: string
): Effect.Effect<SystemOneEvalResult, never, Http> {
  return Effect.gen(function* () {
    const http = yield* Http
    const url = resolveSystemOneUrl(cfg.systemOneUrl)
    const idleTimeoutMs = cfg.timeoutMs ?? 20_000
    const timeoutMs = cfg.timeoutMs ?? 20_000
    const rawRes = yield* Effect.either(
      http.request({
        method: "POST",
        url,
        headers: { "Content-Type": "application/json" },
        body: {
          state: (stateText || "").slice(0, 400_000),
          questions: cfg.questions
        },
        idleTimeoutMs,
        timeoutMs
      })
    )
    if (rawRes._tag === "Left") {
      return {
        ok: false,
        cardId: cfg.id,
        verdict: "SYSTEM_ONE_UNAVAILABLE" as const,
        weakestScore: Number.NaN,
        weakestClause: "",
        clauseScores: {},
        error: `SYSTEM_ONE_UNAVAILABLE: ${String(rawRes.left)}`
      }
    }
    const resp = rawRes.right as HttpCapResponse
    const httpRes: HttpCapResponse = {
      status: typeof resp?.status === "number" ? resp.status : 0,
      body: typeof resp?.body === "string" ? resp.body : JSON.stringify(resp?.body ?? "")
    }
    if (httpRes.status < 200 || httpRes.status >= 300) {
      const txt = (httpRes.body || "").slice(0, 240)
      return {
        ok: false,
        cardId: cfg.id,
        verdict: "SYSTEM_ONE_UNAVAILABLE" as const,
        weakestScore: Number.NaN,
        weakestClause: "",
        clauseScores: {},
        error: `SYSTEM_ONE_UNAVAILABLE: HTTP ${httpRes.status} from ${url}: ${txt}`
      }
    }
    let raw: { answers?: Record<string, Record<string, unknown>> }
    try {
      raw = JSON.parse(httpRes.body) as { answers?: Record<string, Record<string, unknown>> }
    } catch (err) {
      return {
        ok: false,
        cardId: cfg.id,
        verdict: "SYSTEM_ONE_UNAVAILABLE" as const,
        weakestScore: Number.NaN,
        weakestClause: "",
        clauseScores: {},
        error: `SYSTEM_ONE_UNAVAILABLE: invalid JSON from ${url}: ${String(err)}`
      }
    }
    const answers = raw?.answers
    if (!answers || typeof answers !== "object" || Object.keys(answers).length === 0) {
      return {
        ok: false,
        cardId: cfg.id,
        verdict: "SYSTEM_ONE_UNAVAILABLE" as const,
        weakestScore: Number.NaN,
        weakestClause: "",
        clauseScores: {},
        error: `SYSTEM_ONE_UNAVAILABLE: empty answers payload from ${url}`
      }
    }
    const policy = cfg.policy
    let allowFloor = DEFAULT_ALLOW_FLOOR
    if (policy !== undefined && policy.allow_floor !== undefined) {
      if (typeof policy.allow_floor !== "number" || !Number.isFinite(policy.allow_floor)) {
        return {
          ok: false,
          cardId: cfg.id,
          verdict: "SYSTEM_ONE_UNAVAILABLE" as const,
          weakestScore: Number.NaN,
          weakestClause: "",
          clauseScores: {},
          error: "SYSTEM_ONE_UNAVAILABLE: non-finite policy.allow_floor"
        }
      }
      allowFloor = policy.allow_floor
    }
    let denyCeiling = DEFAULT_DENY_CEILING
    if (policy !== undefined && policy.deny_ceiling !== undefined) {
      if (typeof policy.deny_ceiling !== "number" || !Number.isFinite(policy.deny_ceiling)) {
        return {
          ok: false,
          cardId: cfg.id,
          verdict: "SYSTEM_ONE_UNAVAILABLE" as const,
          weakestScore: Number.NaN,
          weakestClause: "",
          clauseScores: {},
          error: "SYSTEM_ONE_UNAVAILABLE: non-finite policy.deny_ceiling"
        }
      }
      denyCeiling = policy.deny_ceiling
    }

    const clauseScores: Record<string, number> = {}
    const choiceResults: Record<string, string> = {}
    const mismatchDetails: string[] = []
    let abstained = false

    const requiredChoice =
      policy !== undefined && policy.required_choice && typeof policy.required_choice === "object"
        ? policy.required_choice
        : {}
    for (const [qid, expectedChoice] of Object.entries(requiredChoice)) {
      const ans = answers[qid]
      if (!ans || typeof ans !== "object") {
        return {
          ok: false,
          cardId: cfg.id,
          verdict: "SYSTEM_ONE_UNAVAILABLE" as const,
          weakestScore: Number.NaN,
          weakestClause: qid,
          clauseScores,
          choiceResults,
          error: `SYSTEM_ONE_UNAVAILABLE: missing answer for choice clause '${qid}'`
        }
      }
      if (ans["abstained"]) abstained = true
      const actualChoice =
        typeof ans["choice"] === "string"
          ? ans["choice"]
          : typeof ans["answer"] === "string"
            ? ans["answer"]
            : null
      if (actualChoice === null) {
        return {
          ok: false,
          cardId: cfg.id,
          verdict: "SYSTEM_ONE_UNAVAILABLE" as const,
          weakestScore: Number.NaN,
          weakestClause: qid,
          clauseScores,
          choiceResults,
          error: `SYSTEM_ONE_UNAVAILABLE: missing choice value for clause '${qid}'`
        }
      }
      choiceResults[qid] = actualChoice
      if (actualChoice !== expectedChoice) {
        clauseScores[qid] = 0
        mismatchDetails.push(`${qid}:expected=${expectedChoice},actual=${actualChoice}`)
      } else {
        clauseScores[qid] = 1
      }
    }

    const requiredTrue =
      policy !== undefined && Array.isArray(policy.required_true)
        ? policy.required_true
        : Object.keys(cfg.questions).filter(
            (qid) => !Object.prototype.hasOwnProperty.call(requiredChoice, qid)
          )
    for (const qid of requiredTrue) {
      const ans = answers[qid]
      if (!ans || typeof ans !== "object") {
        return {
          ok: false,
          cardId: cfg.id,
          verdict: "SYSTEM_ONE_UNAVAILABLE" as const,
          weakestScore: Number.NaN,
          weakestClause: qid,
          clauseScores,
          choiceResults,
          error: `SYSTEM_ONE_UNAVAILABLE: missing answer for clause '${qid}'`
        }
      }
      if (ans["abstained"]) abstained = true
      const prob = extractNoulProb(ans)
      if (prob === null) {
        return {
          ok: false,
          cardId: cfg.id,
          verdict: "SYSTEM_ONE_UNAVAILABLE" as const,
          weakestScore: Number.NaN,
          weakestClause: qid,
          clauseScores,
          choiceResults,
          error: `SYSTEM_ONE_UNAVAILABLE: missing or non-finite probability for clause '${qid}'`
        }
      }
      clauseScores[qid] = Math.round(prob * 10_000) / 10_000
    }

    const entries = Object.entries(clauseScores)
    if (entries.length === 0) {
      return {
        ok: false,
        cardId: cfg.id,
        verdict: "SYSTEM_ONE_UNAVAILABLE" as const,
        weakestScore: Number.NaN,
        weakestClause: "",
        clauseScores,
        choiceResults,
        error: "SYSTEM_ONE_UNAVAILABLE: zero required clauses evaluated"
      }
    }
    const weakest = entries.reduce((min, cur) => (cur[1] < min[1] ? cur : min), entries[0]!)
    const choiceMismatch = mismatchDetails.length > 0
    const verdict = abstained
      ? ("ESCALATE" as const)
      : choiceMismatch
        ? ("DENY" as const)
        : weakest[1] >= allowFloor
          ? ("ALLOW" as const)
          : weakest[1] <= denyCeiling
            ? ("DENY" as const)
            : ("ESCALATE" as const)
    return {
      ok: true,
      cardId: cfg.id,
      verdict,
      weakestScore: weakest[1],
      weakestClause: weakest[0],
      clauseScores,
      ...(Object.keys(choiceResults).length > 0 ? { choiceResults } : {}),
      ...(choiceMismatch ? { error: `REQUIRED_CHOICE_MISMATCH: ${mismatchDetails.join("; ")}` } : {})
    }
  })
}

export const callSystemOne8090Effect = callSystemOne8090

export const systemOne8090JudgeNode: NodeImpl = {
  kind: "systemone-8090-judge",
  family: "decision",
  requiredCaps: ["Http"],
  invoke: (input: unknown, ctx: unknown) =>
    Effect.gen(function* () {
      const inp = input as NodeInput
      const startMs = yield* Clock.currentTimeMillis
      const cfg = (inp.node.config ?? {}) as unknown as SystemOneCardConfig

      // Deterministic-first short-circuit: NEVER waste :8090 call if upstream FTA already issued HARD_DENY!
      for (const val of Object.values(inp.inbound ?? {})) {
        const obj = val as Record<string, unknown> | undefined
        if (obj && Array.isArray(obj["hardVetoes"]) && (obj["hardVetoes"] as unknown[]).length > 0) {
          const endMs = yield* Clock.currentTimeMillis
          return {
            verdict: "FAIL" as const,
            outputs: {
              skipped8090DueToHardVeto: true,
              hardVetoes: obj["hardVetoes"],
              weakestScore: Number.NaN
            },
            evidence: {
              pattern: "systemone-8090.short_circuit",
              state: `SKIPPED_HARD_VETO:${(obj["hardVetoes"] as string[]).join(",")}`,
              anchor: `${inp.node.id}:0-http-veto`
            },
            timing: { startMs, endMs }
          } as NodeResult
        }
      }

      yield* requireCaps([Http] as any, inp.node.id)
      const ctxState = (ctx as any)?.vars?.state
      const stateText =
        cfg.state ??
        (typeof ctxState === "string" && ctxState.length > 0 ? ctxState : JSON.stringify(inp.inbound))
      const res = yield* callSystemOne8090(cfg, stateText || JSON.stringify(inp.inbound))
      const endMs = yield* Clock.currentTimeMillis
      const verdict = res.verdict === "ALLOW" ? "PASS" : res.verdict === "ESCALATE" ? "INCONCLUSIVE" : "FAIL"
      return {
        verdict,
        outputs: { ...res, default: res },
        evidence: {
          pattern: `systemone-8090.${cfg.id ?? "card"}`,
          state: `${res.verdict}(min=${Number.isFinite(res.weakestScore) ? res.weakestScore.toFixed(4) : "NaN"})`,
          anchor: `${inp.node.id}:${res.weakestClause || "none"}`
        },
        timing: { startMs, endMs }
      } as NodeResult
    })
}

if (getRegisteredImplSync("systemone-8090-judge") !== systemOne8090JudgeNode) {
  replaceStubSync("systemone-8090-judge", systemOne8090JudgeNode)
}
