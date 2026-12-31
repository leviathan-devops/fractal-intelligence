import type { OracleRegistry, OracleRule } from "./oracle"
import { getRegisteredImplSync } from "../core/registry"
import { JeslUnknownNode, JeslUnbracketedGeneration } from "../core/errors"
import { isValidTier2Bracket } from "../core/compiler"

const GENERATION_OR_LLM_KINDS = new Set(["prompt", "shadow-agent", "subagent-dispatch", "generation", "systemone-8090-judge"])

export interface DocNode {
  readonly id: string
  readonly type: string
  readonly class?: string
  readonly bracket?: unknown
  readonly config?: Record<string, unknown> & { expr?: unknown; math?: unknown; expected?: unknown; oracle?: string; bracket?: unknown }
  readonly oracle?: string
}

export interface WorkflowDocLite {
  readonly nodes: ReadonlyArray<DocNode>
  readonly edges?: ReadonlyArray<unknown>
  readonly meta?: { name?: string; tier?: number }
}

export interface KernelProto {
  readonly id: string
  readonly kind: string
  readonly expr: unknown
  readonly exprSource: string
  readonly oracleRules: ReadonlyArray<OracleRule>
  readonly activitySkeleton: string
  readonly workflow: unknown
  readonly nodeId: string
}

function hasMathContract(node: DocNode): boolean {
  const cfg = node.config ?? {}
  if (cfg["expr"] !== undefined && cfg["expr"] !== null) return true
  if (cfg["math"] !== undefined && cfg["math"] !== null && String(cfg["math"]).length > 0) return true
  if (node.oracle !== undefined && String(node.oracle).length > 0) return true
  if ((cfg as Record<string, unknown>)["oracle"] !== undefined) return true
  if (node.type === "math-eval" || node.type === "oracle-discharge" || node.type === "oracle-gate" || node.type === "mpse-discharge") return true
  return false
}

function exprSourceOf(expr: unknown): string {
  if (expr === null || expr === undefined) return "null"
  try { return JSON.stringify(expr) } catch { return String(expr) }
}

function activitySkeletonFor(node: DocNode, expr: unknown, exprSource: string, oracleRules: ReadonlyArray<OracleRule>): string {
  const oracleIds = oracleRules.map(r => r.oracleKey).join(", ") || "none"
  const primaryOracle = oracleRules[0]?.oracleKey ?? ""
  const hasExpr = expr !== null && expr !== undefined
  return [
    `// Macro kernel prototype — ${node.id} (${node.type})`,
    `// MathExpr: ${exprSource.slice(0, 120)}`,
    `// Oracle rules: ${oracleIds}`,
    `// Provenance: ${oracleRules[0]?.provenance.source ?? "spec"}:${oracleRules[0]?.provenance.line ?? 1}`,
    `import { Effect } from "effect"`,
    `import { Activity } from "@effect/workflow"`,
    `import { evalExpr } from "../mpse/parser"`,
    `import { discharge, type OracleRegistry } from "../mpse/oracle"`,
    ``,
    `export const ${node.id}Activity = Activity.make({`,
    `  name: "node:${node.id}",`,
    `  success: "NodeResult",`,
    `  error: "JeslError",`,
    `  execute: Effect.fn(function* (input: { env?: Record<string, unknown>; registry?: OracleRegistry; actual?: unknown }) {`,
    hasExpr
      ? `    const computed = evalExpr(${exprSource} as any, input?.env ?? {})`
      : primaryOracle
        ? `    const computed = input?.actual`
        : `    return yield* Effect.fail(new Error("ACTIVITY_CONTRACT_MISSING: ${node.id} has neither expr nor oracleRule"))`,
    primaryOracle
      ? [
          `    if (!input?.registry) return yield* Effect.fail(new Error("ORACLE_REGISTRY_MISSING: ${primaryOracle}"))`,
          `    const dr = discharge(input.registry, ${JSON.stringify(primaryOracle)}, computed)`,
          `    const verdict = dr.status === "PASS" ? "PASS" : "FAIL"`,
          `    return { verdict, outputs: { result: computed, discharge: dr }, evidence: { pattern: "${node.type}", state: dr.status, anchor: "${node.id}:${primaryOracle}" } }`
        ].join("\n")
      : hasExpr
        ? [
            `    if (computed === undefined) return yield* Effect.fail(new Error("EXPR_EVAL_UNDEFINED: ${node.id}"))`,
            `    const verdict = computed === false ? "FAIL" : "PASS"`,
            `    return { verdict, outputs: { result: computed }, evidence: { pattern: "${node.type}", state: verdict, anchor: "${node.id}:expr" } }`
          ].join("\n")
        : `    return { verdict: "FAIL", evidence: { pattern: "${node.type}", state: "MISSING_CONTRACT", anchor: "${node.id}:0" } }`,
    `  })`,
    `})`,
    ``
  ].join("\n")
}

function buildProto(node: DocNode, registry: OracleRegistry | Record<string, OracleRule> | undefined): KernelProto {
  const cfg = node.config ?? {}
  const expr: unknown = (cfg["expr"] ?? cfg["math"] ?? null) as unknown
  const exprSource = exprSourceOf(expr)
  const oracleKey = node.oracle ?? (cfg as Record<string, unknown>)["oracle"] as string | undefined
  let oracleRules: OracleRule[] = []
  if (registry) {
    if ((registry as OracleRegistry).rules instanceof Map) {
      const reg = registry as OracleRegistry
      if (oracleKey) {
        const r = reg.get(oracleKey)
        if (r) oracleRules = [r]
        else {
          const alt = reg.get(node.id)
          if (alt) oracleRules = [alt]
        }
      } else {
        const r = reg.get(node.id)
        if (r) oracleRules = [r]
      }
      if (oracleRules.length === 0) {
        for (const [, v] of reg.rules) {
          if ((v as OracleRule).cardId === node.id) { oracleRules = [v as OracleRule]; break }
        }
      }
    } else {
      const rec = registry as Record<string, OracleRule>
      if (oracleKey && rec[oracleKey]) oracleRules = [rec[oracleKey]!]
      else if (rec[node.id]) oracleRules = [rec[node.id]!]
      else {
        for (const v of Object.values(rec)) {
          if ((v as OracleRule).cardId === node.id) { oracleRules = [v as OracleRule]; break }
        }
      }
    }
  }
  const skeleton = activitySkeletonFor(node, expr, exprSource, oracleRules)
  const isGenOrLlm = GENERATION_OR_LLM_KINDS.has(node.type) || node.class === "generation"
  const bracket = node.bracket ?? (cfg as Record<string, unknown>)["bracket"]
  if (isGenOrLlm && !isValidTier2Bracket(bracket)) {
    throw new JeslUnbracketedGeneration({
      code: "[JESL UNBRACKETED-GENERATION]",
      node: node.id,
      field: "bracket",
      expected: "{contract, repair<=2, confidenceFloor>=0.55}",
      actual: bracket == null ? "absent" : JSON.stringify(bracket),
      remedy: "tier-2 generation nodes emitted via kernel-emit must declare a valid bracket"
    })
  }
  const tier: 1 | 2 = isGenOrLlm ? 2 : 1
  const emittedNode: Record<string, unknown> = { id: node.id, type: node.type }
  if (isGenOrLlm) emittedNode["class"] = "generation"
  if (bracket !== undefined) emittedNode["bracket"] = bracket
  const workflow = {
    $schema: "trident-workflow-v1" as const,
    meta: { name: `kernel-${node.id}`, tier },
    nodes: [emittedNode],
    edges: []
  }
  return {
    id: node.id,
    kind: node.type,
    expr,
    exprSource,
    oracleRules,
    activitySkeleton: skeleton,
    workflow,
    nodeId: node.id
  }
}

export function emitKernelProto(docOrCards: WorkflowDocLite | ReadonlyArray<Record<string, unknown>>, registry?: OracleRegistry | Record<string, OracleRule>): ReadonlyArray<KernelProto> | Record<string, KernelProto> {
  if (Array.isArray(docOrCards)) {
    const cards = docOrCards as ReadonlyArray<Record<string, unknown>>
    const out: Record<string, KernelProto> = {}
    const reg = registry as OracleRegistry | Record<string, OracleRule> | undefined
    for (const c of cards) {
      const id = String(c["id"] ?? c["nodeId"] ?? c["cardId"] ?? "")
      if (!id) continue
      const rawKind = String(c["nodeType"] ?? c["type"] ?? c["kind"] ?? "")
      if (!rawKind || getRegisteredImplSync(rawKind) === undefined) {
        throw new JeslUnknownNode({
          code: "[JESL UNKNOWN-NODE]",
          node: id,
          field: "kind",
          expected: "registered node kind in core/registry",
          actual: rawKind || "missing",
          remedy: "use a registered node kind in ALL_KINDS (never substitute unknown kinds)"
        })
      }
      const kind = rawKind
      const node: DocNode = { id, type: kind, bracket: c["bracket"], class: c["class"] as string | undefined, config: { expr: (c["expr"] as unknown) ?? (c["math"] as unknown), oracle: (c["oracleKey"] as string) ?? (c["oracle"] as string), bracket: c["bracket"] } }
      const proto = buildProto(node, reg)
      out[id] = proto
    }
    return out
  }
  const doc = docOrCards as WorkflowDocLite
  const nodes = doc.nodes ?? []
  const out: KernelProto[] = []
  for (const n of nodes) {
    if (!hasMathContract(n)) continue
    out.push(buildProto(n, registry))
  }
  if (out.length === 0 && nodes.length > 0) {
    for (const n of nodes) out.push(buildProto(n, registry))
  }
  return out
}
