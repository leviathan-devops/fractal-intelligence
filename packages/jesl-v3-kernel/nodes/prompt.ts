import { Effect, Clock, Option } from "effect"
import type { NodeImpl } from "../core/registry"
import type { NodeInput, NodeResult } from "./shared"
import { Llm, requireCaps } from "../core/caps"
import { Journal } from "../core/journal"
import { getRegisteredImplSync, replaceStubSync } from "../core/registry"
import { isValidTier2Bracket } from "../core/compiler"

function simpleHash(s: string): string {
  let h1 = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h1 ^= s.charCodeAt(i)
    h1 = Math.imul(h1, 0x01000193) >>> 0
  }
  return h1.toString(16).padStart(8, "0")
}

function formatTemplateValue(v: unknown): string {
  if (typeof v === "object" && v !== null) {
    try {
      return JSON.stringify(v)
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err)
      return `[unserializable:${reason}]`
    }
  }
  return String(v)
}

function interpolateTemplate(tpl: string, vars: Record<string, unknown>): string {
  let out = tpl
  out = out.replace(/\$\{([^}]+)\}/g, (_: string, k: string) => {
    const key = k.trim()
    const v = vars[key]
    if (v !== undefined) return formatTemplateValue(v)
    const dotParts = key.split(".")
    let cur: any = vars
    for (const p of dotParts) {
      if (cur == null) break
      cur = cur[p]
    }
    return cur !== undefined ? formatTemplateValue(cur) : ""
  })
  out = out.replace(/\{\{([^}]+)\}\}/g, (_: string, k: string) => {
    const key = k.trim()
    const v = vars[key]
    return v !== undefined ? formatTemplateValue(v) : ""
  })
  return out
}

function extractText(res: unknown): string {
  if (res == null) return ""
  if (typeof res === "string") return res
  const anyRes = res as any
  if (typeof anyRes.text === "string") return anyRes.text
  if (typeof anyRes.output === "string") return anyRes.output
  if (typeof anyRes.content === "string") return anyRes.content
  if (typeof anyRes.message === "string") return anyRes.message
  if (typeof anyRes.result === "string") return anyRes.result
  if (typeof anyRes.body === "string") return anyRes.body
  try { return JSON.stringify(anyRes) } catch { return String(anyRes) }
}

function extractConfidence(res: unknown): number | undefined {
  if (res == null || typeof res !== "object") return undefined
  const anyRes = res as any
  if (typeof anyRes.confidence === "number") return anyRes.confidence
  if (typeof anyRes.score === "number") return anyRes.score
  if (typeof anyRes.confidenceScore === "number") return anyRes.confidenceScore
  return undefined
}

function extractModel(res: unknown): string {
  if (res == null || typeof res !== "object") return "unknown"
  const anyRes = res as any
  if (typeof anyRes.model === "string") return anyRes.model
  if (typeof anyRes.modelId === "string") return anyRes.modelId
  return "llm"
}

function checkContractViolation(text: string, contract: string): string | null {
  if (!contract || contract.trim() === "") return null
  const c = contract.trim()
  const isPathLike = c.includes("/") || c.endsWith(".json") || c.includes(".schema") || c.startsWith("schema:")
  if (isPathLike) {
    try { JSON.parse(text); return null } catch (err) { return `contract violation: output is not valid JSON (${err instanceof Error ? err.message : String(err)}, contract: ${c})` }
  }
  if (c === "json") {
    try { JSON.parse(text); return null } catch (err) { return `contract violation: output is not valid JSON (${err instanceof Error ? err.message : String(err)}, contract: json)` }
  }
  if (text.includes(c)) return null
  const trimmed = text.trim()
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const obj = JSON.parse(trimmed)
      if (JSON.stringify(obj).includes(c)) return null
    } catch (err) {
      return `contract violation: output is malformed JSON and lacks '${c}' (${err instanceof Error ? err.message : String(err)})`
    }
  }
  return `contract violation: output does not satisfy contract '${c}' — got: ${text.slice(0, 120)}`
}

export const promptNode: NodeImpl = {
  kind: "prompt",
  family: "generation",
  requiredCaps: ["Llm"],
  invoke: (input: unknown, ctx: unknown) =>
    Effect.gen(function* () {
      const inp = input as NodeInput
      const c = ctx as any
      const cfg = (inp.node.config ?? {}) as Record<string, unknown>
      const rawMode = (cfg.mode as string) ?? (cfg.callMode as string) ?? (inp.inbound as any)?.mode ?? "llm"
      const mode = rawMode === "call-model" ? "llm" : rawMode === "ask-launcher" ? "template" : rawMode
      const nodeId = inp.node.id
      const startMs = yield* Clock.currentTimeMillis
      const inboundVars: Record<string, unknown> = { ...(inp.inbound as Record<string, unknown>), ...(c?.vars as Record<string, unknown> ?? {}) }
      const appendJournalRow = (draft: any) =>
        Effect.gen(function* () {
          if (c?.journal?.append) {
            yield* c.journal.append(draft)
            return
          }
          const maybeJournal = yield* Effect.serviceOption(Journal)
          if (Option.isSome(maybeJournal)) {
            yield* maybeJournal.value.append(draft)
          }
        })
      if (mode === "template") {
        const tpl = (cfg.template as string) ?? (cfg.prompt as string) ?? (cfg.text as string) ?? (inp.inbound as any)?.template ?? (inp.inbound as any)?.prompt ?? ""
        const filled = interpolateTemplate(String(tpl), inboundVars)
        const endMs = yield* Clock.currentTimeMillis
        const runId = c?.runId ?? "test-run"
        const docName = c?.doc?.meta?.name ?? "wf"
        yield* appendJournalRow({ run: runId, node: nodeId, kind: "invoke" as const, ts: startMs, source: `workflow/${docName}/${nodeId}`, evidence: { pattern: "prompt.template.invoke", state: "INVOKE", anchor: `${nodeId}:template` } })
        yield* appendJournalRow({ run: runId, node: nodeId, kind: "verdict" as const, verdict: "PASS" as const, ts: endMs, source: `workflow/${docName}/${nodeId}`, evidence: { pattern: "prompt.template", state: "PASS", anchor: `${nodeId}:template` } })
        return { verdict: "PASS" as const, evidence: { pattern: "prompt.template", state: "PASS", anchor: `${nodeId}:template` }, timing: { startMs, endMs }, outputs: { output: filled, text: filled, result: filled, synth: filled, default: filled } } as NodeResult
      }
      yield* requireCaps([Llm] as any, nodeId)
      const nodeBracket = (inp.node as { bracket?: unknown }).bracket
      const bracket = (cfg.bracket as any) ?? nodeBracket ?? undefined
      if (!isValidTier2Bracket(bracket)) {
        const endMs = yield* Clock.currentTimeMillis
        return { verdict: "FAIL" as const, evidence: { pattern: "prompt.bracket", state: "FAIL", anchor: `${nodeId}:bracket-invalid` }, timing: { startMs, endMs }, error: { code: "[JESL UNBRACKETED-GENERATION]", node: nodeId, field: "bracket", expected: "{contract, repair<=2, confidenceFloor>=0.55}", actual: bracket == null ? "absent" : JSON.stringify(bracket), remedy: "declare valid bracket.contract, repair {target, max<=2}, and confidenceFloor in [0.55,1]" } } as unknown as NodeResult
      }
      const rawFloor = typeof (bracket as any)?.confidenceFloor === "number" ? (bracket as any).confidenceFloor : typeof cfg.confidenceFloor === "number" ? cfg.confidenceFloor as number : 0.55
      if (!Number.isFinite(rawFloor) || rawFloor < 0.55 || rawFloor > 1) {
        const endMs = yield* Clock.currentTimeMillis
        return { verdict: "FAIL" as const, evidence: { pattern: "prompt.bracket", state: "FAIL", anchor: `${nodeId}:confidence-floor-invalid` }, timing: { startMs, endMs }, error: { code: "[JESL UNBRACKETED-GENERATION]", node: nodeId, field: "confidenceFloor", expected: "finite number in [0.55, 1]", actual: String(rawFloor), remedy: "set confidenceFloor >= 0.55 and <= 1" } } as unknown as NodeResult
      }
      const systemTpl = (cfg.system as string) ?? ""
      const promptTpl = (cfg.prompt as string) ?? (cfg.template as string) ?? (inp.inbound as any)?.prompt ?? (inp.inbound as any)?.input ?? ""
      const system = interpolateTemplate(String(systemTpl), inboundVars)
      let currentPrompt = interpolateTemplate(String(promptTpl), inboundVars)
      const maxTokens = typeof cfg.maxTokens === "number" ? cfg.maxTokens : typeof (cfg as any).max_tokens === "number" ? (cfg as any).max_tokens : 1024
      const thinking = (cfg as any).thinking as { budgetTokens?: number } | undefined
      const confidenceFloor = rawFloor
      const contractStr: string | undefined = bracket?.contract as string | undefined
      const llm = yield* Llm
      const runId = c?.runId ?? "test-run"
      const docName = c?.doc?.meta?.name ?? "wf"
      let lastText = ""
      let lastConfidence: number | undefined = undefined
      let lastModel = "llm"
      let lastViolation: string | null = null
      const journalPre = (promptHash: string, modelHint: string, ts: number) =>
        appendJournalRow({ run: runId, node: nodeId, kind: "invoke" as const, ts, source: `workflow/${docName}/${nodeId}`, evidence: { pattern: "prompt.call-model", state: "INVOKE", anchor: `${nodeId}:${modelHint}:${promptHash}` } })
      const journalVerdict = (verdict: string, outputHash: string, ts: number, confidence?: number) =>
        appendJournalRow({ run: runId, node: nodeId, kind: "verdict" as const, verdict: verdict as any, ts, source: `workflow/${docName}/${nodeId}`, evidence: { pattern: "prompt.call-model", state: verdict, anchor: `${nodeId}:${outputHash}${confidence !== undefined ? ":" + confidence : ""}` } })
      const repairMax = typeof (bracket as any)?.repair?.max === "number" ? Math.min(2, Math.max(0, (bracket as any).repair.max)) : 2
      for (let attempt = 0; attempt <= repairMax; attempt++) {
        const promptHash = simpleHash(currentPrompt).slice(0, 8)
        const preModel = attempt === 0 ? "llm" : `llm-repair-${attempt}`
        const preTs = yield* Clock.currentTimeMillis
        yield* journalPre(promptHash, preModel, preTs)
        const req: any = { system, prompt: currentPrompt, maxTokens }
        if (thinking) req.thinking = thinking
        const rawRes = yield* Effect.either(llm.callModel(req))
        if (rawRes._tag === "Left") {
          const err: any = rawRes.left
          const msg = err?.message ?? err?.code ?? String(err)
          const endMs = yield* Clock.currentTimeMillis
          const outputHash = simpleHash(String(msg)).slice(0, 8)
          yield* journalVerdict("FAIL", outputHash, endMs)
          return { verdict: "FAIL" as const, evidence: { pattern: "prompt.call-model", state: "FAIL", anchor: `${nodeId}:transport:${msg.slice(0, 40)}` }, timing: { startMs, endMs }, error: { code: "LLM_TRANSPORT", message: msg, cause: err } } as NodeResult
        }
        const res: any = rawRes.right
        const text = extractText(res)
        const conf = extractConfidence(res)
        const model = extractModel(res)
        lastText = text
        lastConfidence = conf
        lastModel = model
        const violation = contractStr ? checkContractViolation(text, contractStr) : null
        lastViolation = violation
        if (violation) {
          if (attempt === repairMax) break
          currentPrompt = currentPrompt + `\n\n[Repair] Previous output violated contract: ${violation}\nPlease correct the output to satisfy the contract.`
          continue
        }
        const outputHash = simpleHash(text).slice(0, 12)
        if (conf === undefined) {
          const endMs = yield* Clock.currentTimeMillis
          yield* journalVerdict("INCONCLUSIVE", outputHash, endMs)
          return { verdict: "INCONCLUSIVE" as const, evidence: { pattern: "prompt.call-model", state: "UNCLEAR", anchor: `${nodeId}:llm:${model}:no-confidence:${outputHash}` }, timing: { startMs, endMs }, outputs: { output: text, text, confidence: null, model } } as unknown as NodeResult
        }
        if (typeof conf !== "number" || !Number.isFinite(conf) || conf < 0 || conf > 1) {
          const endMs = yield* Clock.currentTimeMillis
          yield* journalVerdict("FAIL", outputHash, endMs)
          return {
            verdict: "FAIL" as const,
            evidence: { pattern: "prompt.call-model", state: "INVALID_CONFIDENCE", anchor: `${nodeId}:llm:${model}:invalid-confidence:${outputHash}` },
            timing: { startMs, endMs },
            outputs: { output: text, text, confidence: Number.isFinite(conf) ? conf : null, model },
            error: { code: "INVALID_CONFIDENCE", message: `non-finite or out-of-range confidence ${String(conf)}` }
          } as unknown as NodeResult
        }
        if (conf < confidenceFloor) {
          const endMs = yield* Clock.currentTimeMillis
          yield* journalVerdict("INCONCLUSIVE", outputHash, endMs, conf)
          return { verdict: "INCONCLUSIVE" as const, evidence: { pattern: "prompt.call-model", state: "UNCLEAR", anchor: `${nodeId}:llm:${model}:${outputHash}` }, timing: { startMs, endMs }, outputs: { output: text, text, confidence: conf, model } } as unknown as NodeResult
        }
        {
          const endMs = yield* Clock.currentTimeMillis
          yield* journalVerdict("PASS", outputHash, endMs, conf)
          return { verdict: "PASS" as const, evidence: { pattern: "prompt.call-model", state: "PASS", anchor: `${nodeId}:llm:${model}:${outputHash}` }, timing: { startMs, endMs }, outputs: { output: text, text, result: text, synth: text, default: text, confidence: conf, model } } as NodeResult
        }
      }
      {
        const endMs = yield* Clock.currentTimeMillis
        const outputHash = simpleHash(lastText).slice(0, 12)
        yield* journalVerdict("FAIL", outputHash, endMs, lastConfidence)
        return { verdict: "FAIL" as const, evidence: { pattern: "prompt.call-model", state: "FAIL", anchor: `${nodeId}:contract:${String(lastViolation).slice(0, 80)}` }, timing: { startMs, endMs }, outputs: { output: lastText, text: lastText, confidence: lastConfidence, model: lastModel }, error: { code: "CONTRACT_VIOLATION", message: lastViolation ?? "contract violation", contract: contractStr, output: lastText } } as unknown as NodeResult
      }
    })
}

if (getRegisteredImplSync("prompt") !== promptNode) {
  replaceStubSync("prompt", promptNode as any)
}
