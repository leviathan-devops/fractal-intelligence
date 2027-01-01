export interface RuleCard {
  readonly id: string
  readonly expr: unknown
  readonly expected: unknown
  readonly tolerance?: number
  readonly severity?: string
  readonly quote?: string
  readonly anchor?: { source: string; line: number; quote: string }
  readonly kind?: string
  readonly math?: string
  readonly oracleKey?: string
  readonly bornOff?: boolean
}

export interface MpseCard extends RuleCard {}

export interface OracleRule {
  readonly cardId: string
  readonly oracleKey: string
  readonly expected: unknown
  readonly expr: unknown
  readonly tolerance?: number
  readonly severity?: string
  readonly provenance: { source: string; line: number; quote: string }
  readonly computed?: unknown
}

export type DischargeStatus = "PASS" | "FAIL" | "CONTRADICTED" | "UNVERIFIABLE" | "EXCLUDED"

export interface DischargeResult {
  readonly status: DischargeStatus
  readonly ruleId: string
  readonly expected?: unknown
  readonly actual: unknown
  readonly reason?: string
}

export interface OracleRegistry {
  readonly rules: ReadonlyMap<string, OracleRule>
  readonly appendOnly: true
  get(ruleId: string): OracleRule | undefined
  has(ruleId: string): boolean
  size(): number
  discharge(ruleId: string, actual: unknown): DischargeResult
}

export class OracleConflictError extends Error {
  readonly code = "ORACLE_CONFLICT"
  constructor(public readonly ruleId: string) {
    super(`ORACLE_CONFLICT: oracle already registered for ${ruleId} — first registration wins, re-register is loud`)
    this.name = "OracleConflictError"
  }
}

const TAUTOLOGY_CMP_TAGS = new Set(["eq", "ge", "le", "gte", "lte", "gt", "lt", "ne", "neq"])
const REFLEXIVE_CMP_OPS = new Set(["eq", "ge", "le", "gte", "lte", "=", "==", "===", ">=", "<="])

function assertNoNulBytes(val: unknown, label = "expr"): void {
  if (typeof val === "string") {
    if (val.includes("\0")) {
      throw new Error(`ORACLE_NUL_BYTE: raw NUL byte forbidden in ${label}`)
    }
    return
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) assertNoNulBytes(val[i], `${label}[${i}]`)
    return
  }
  if (val !== null && typeof val === "object") {
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (k.includes("\0")) throw new Error(`ORACLE_NUL_BYTE: raw NUL byte forbidden in key ${label}`)
      assertNoNulBytes(v, `${label}.${k}`)
    }
  }
}

function hasFreeVar(expr: unknown): boolean {
  if (!expr || typeof expr !== "object") return false
  if (Array.isArray(expr)) return expr.some(hasFreeVar)
  const e = expr as Record<string, unknown>
  if (e["_tag"] === "var") return true
  return Object.values(e).some(hasFreeVar)
}

function isTautologyString(raw: string): boolean {
  const s = raw.replace(/\s+/g, "")
  const fnMatch = /^([a-zA-Z]+)\(([^,()]+),([^,()]+)\)$/.exec(s)
  if (fnMatch) {
    const fn = fnMatch[1]!.toLowerCase()
    const a = fnMatch[2]!
    const b = fnMatch[3]!
    if (REFLEXIVE_CMP_OPS.has(fn) && a === b) return true
    const numA = Number(a)
    const numB = Number(b)
    if (REFLEXIVE_CMP_OPS.has(fn) && Number.isFinite(numA) && Number.isFinite(numB) && numA === numB) {
      return true
    }
  }
  const binMatch = /^([^=<>!\s]+)(===|==|>=|<=|!=|=|>|<)([^=<>!\s]+)$/.exec(s)
  if (binMatch) {
    const a = binMatch[1]!
    const op = binMatch[2]!
    const b = binMatch[3]!
    if (REFLEXIVE_CMP_OPS.has(op) && a === b) return true
    const numA = Number(a)
    const numB = Number(b)
    if (REFLEXIVE_CMP_OPS.has(op) && Number.isFinite(numA) && Number.isFinite(numB) && numA === numB) {
      return true
    }
  }
  return false
}

function isTautologyAst(expr: unknown): boolean {
  if (!expr || typeof expr !== "object") return false
  const e = expr as Record<string, unknown>
  const tag = typeof e["_tag"] === "string" ? e["_tag"].toLowerCase() : ""
  if (TAUTOLOGY_CMP_TAGS.has(tag) && e["left"] !== undefined && e["right"] !== undefined) {
    if (REFLEXIVE_CMP_OPS.has(tag) && JSON.stringify(e["left"]) === JSON.stringify(e["right"])) return true
    if (REFLEXIVE_CMP_OPS.has(tag) && !hasFreeVar(e["left"]) && !hasFreeVar(e["right"])) {
      const l = computeExprLocal(e["left"])
      const r = computeExprLocal(e["right"])
      if (typeof l === "number" && typeof r === "number" && Number.isFinite(l) && Number.isFinite(r) && l === r) {
        return true
      }
    }
  }
  if (tag === "call" && typeof e["fn"] === "string" && Array.isArray(e["args"]) && e["args"].length === 2) {
    const fn = e["fn"].toLowerCase()
    const [left, right] = e["args"]
    if (TAUTOLOGY_CMP_TAGS.has(fn)) {
      if (REFLEXIVE_CMP_OPS.has(fn) && JSON.stringify(left) === JSON.stringify(right)) return true
      if (REFLEXIVE_CMP_OPS.has(fn) && !hasFreeVar(left) && !hasFreeVar(right)) {
        const l = computeExprLocal(left)
        const r = computeExprLocal(right)
        if (typeof l === "number" && typeof r === "number" && Number.isFinite(l) && Number.isFinite(r) && l === r) {
          return true
        }
      }
    }
  }
  return false
}

function computeExprLocal(expr: unknown, env?: Record<string, unknown>): unknown {
  assertNoNulBytes(expr, "expr")
  if (typeof expr === "string" && isTautologyString(expr)) {
    throw new Error(`ORACLE_TAUTOLOGY: tautological oracle expression '${expr}' is forbidden`)
  }
  if (!expr || typeof expr !== "object") return expr
  if (isTautologyAst(expr)) {
    throw new Error("ORACLE_TAUTOLOGY: tautological comparison AST is forbidden")
  }
  const e = expr as Record<string, unknown>
  if (e["_tag"] === "literal") return e["value"]
  if (e["_tag"] === "var") {
    const name = typeof e["name"] === "string" ? e["name"] : typeof e["id"] === "string" ? e["id"] : ""
    return name && env && Object.prototype.hasOwnProperty.call(env, name) ? env[name] : undefined
  }
  if (e["_tag"] === "add" && e["left"] && e["right"]) {
    const l = computeExprLocal(e["left"], env) as number
    const r = computeExprLocal(e["right"], env) as number
    if (typeof l === "number" && typeof r === "number") return l + r
  }
  if (e["_tag"] === "mul" && e["left"] && e["right"]) {
    const l = computeExprLocal(e["left"], env) as number
    const r = computeExprLocal(e["right"], env) as number
    if (typeof l === "number" && typeof r === "number") return l * r
  }
  if (e["_tag"] === "sub" && e["left"] && e["right"]) {
    const l = computeExprLocal(e["left"], env) as number
    const r = computeExprLocal(e["right"], env) as number
    if (typeof l === "number" && typeof r === "number") return l - r
  }
  const tagLower = typeof e["_tag"] === "string" ? e["_tag"].toLowerCase() : ""
  if (TAUTOLOGY_CMP_TAGS.has(tagLower) && e["left"] !== undefined && e["right"] !== undefined) {
    const l = computeExprLocal(e["left"], env)
    const r = computeExprLocal(e["right"], env)
    if (l === undefined || r === undefined) return undefined
    if (tagLower === "eq") return Object.is(l, r)
    if (tagLower === "ne" || tagLower === "neq") return !Object.is(l, r)
    if (typeof l === "number" && typeof r === "number") {
      if (tagLower === "ge" || tagLower === "gte") return l >= r
      if (tagLower === "le" || tagLower === "lte") return l <= r
      if (tagLower === "gt") return l > r
      if (tagLower === "lt") return l < r
    }
    return undefined
  }
  // Wave A: the set-algebra kinds for static expected computation
  if (e["_tag"] === "card" && (e as any)["expr"]) {
    const s = computeExprLocal((e as any)["expr"], env)
    return Array.isArray(s) ? s.length : undefined
  }
  if (e["_tag"] === "subset" && e["left"] && e["right"]) {
    const a = computeExprLocal(e["left"], env)
    const b = computeExprLocal(e["right"], env)
    if (!Array.isArray(a) || !Array.isArray(b)) return undefined
    return a.every((x: unknown) => b.some((y: unknown) => JSON.stringify(x) === JSON.stringify(y)))
  }
  if (e["_tag"] === "member" && (e as any)["item"] && (e as any)["set"]) {
    const x = computeExprLocal((e as any)["item"], env)
    const s = computeExprLocal((e as any)["set"], env)
    if (!Array.isArray(s)) return undefined
    return s.some((y: unknown) => JSON.stringify(x) === JSON.stringify(y))
  }
  if (e["_tag"] === "sumAggr" && (e as any)["set"] && (e as any)["fn"]) {
    const s = computeExprLocal((e as any)["set"], env)
    if (!Array.isArray(s)) return undefined
    const elemVar = (e as any)["elemVar"] as string
    let acc = 0
    for (const x of s) {
      const nextEnv = { ...(env ?? {}), [elemVar]: x }
      const v = computeExprLocal((e as any)["fn"], nextEnv)
      if (typeof v !== "number") return undefined
      acc += v
    }
    return acc
  }
  if (e["_tag"] === "div" && e["left"] && e["right"]) {
    const l = computeExprLocal(e["left"], env) as number
    const r = computeExprLocal(e["right"], env) as number
    if (typeof l === "number" && typeof r === "number") return l / r
    return undefined
  }
  if (e["_tag"] === "mod" && e["left"] && e["right"]) {
    const l = computeExprLocal(e["left"], env) as number
    const r = computeExprLocal(e["right"], env) as number
    if (typeof l === "number" && typeof r === "number") return l % r
    return undefined
  }
  if (e["_tag"] === "neg" && e["expr"]) {
    const v = computeExprLocal(e["expr"], env)
    return typeof v === "number" ? -v : undefined
  }
  if (e["_tag"] === "and" || e["_tag"] === "or" || e["_tag"] === "not" || e["_tag"] === "if" || e["_tag"] === "list" || e["_tag"] === "call" || e["_tag"] === "index" || e["_tag"] === "forall" || e["_tag"] === "exists" || e["_tag"] === "temporal") {
    return undefined
  }
  throw new Error(`mpse/oracle computeExprLocal: unrecognized or malformed AST node (_tag=${String(e["_tag"])})`)
}

function toOracleRule(card: RuleCard, docName: string): OracleRule {
  const cardRec = card as unknown as Record<string, unknown>
  const oracleKey = cardRec["oracleKey"] as string | undefined ?? cardRec["oracle"] as string | undefined ?? card.id
  const computed = card.expr !== undefined && card.expr !== null ? computeExprLocal(card.expr) : card.expected
  const provenance = card.anchor ?? { source: docName || "spec", line: 1, quote: String(cardRec["quote"] ?? cardRec["math"] ?? "").slice(0, 80) }
  return {
    cardId: card.id,
    oracleKey,
    expected: card.expected,
    expr: card.expr,
    tolerance: card.tolerance,
    severity: card.severity,
    provenance,
    computed
  }
}

function dischargeInternal(rules: ReadonlyMap<string, OracleRule>, ruleId: string, actual: unknown): DischargeResult {
  const rule = rules.get(ruleId)
  if (!rule) {
    return { status: "UNVERIFIABLE", ruleId, actual, reason: `no oracle registered for ${ruleId}` }
  }
  if (typeof actual === "number" && Number.isNaN(actual)) {
    return { status: "CONTRADICTED", ruleId, expected: rule.expected, actual, reason: "NaN actual — non-finite observed" }
  }
  if (typeof actual === "number" && !Number.isFinite(actual)) {
    return { status: "CONTRADICTED", ruleId, expected: rule.expected, actual, reason: "non-finite actual" }
  }
  const expected = rule.expected
  if (typeof expected === "number" && typeof actual === "number") {
    const expIsInt = Number.isInteger(expected)
    const actIsInt = Number.isInteger(actual)
    if (expIsInt && actIsInt) {
      return actual === expected
        ? { status: "PASS", ruleId, expected, actual }
        : { status: "FAIL", ruleId, expected, actual, reason: "integer equality mismatch — zero false positives" }
    }
    const eps = rule.tolerance
    if (eps === undefined) {
      return actual === expected
        ? { status: "PASS", ruleId, expected, actual }
        : { status: "FAIL", ruleId, expected, actual, reason: "float oracle without epsilon — strict equality required" }
    }
    if (typeof eps !== "number" || !Number.isFinite(eps) || eps <= 0) {
      return { status: "CONTRADICTED", ruleId, expected, actual, reason: `invalid non-finite or non-positive tolerance ${String(eps)}` }
    }
    const diff = Math.abs(actual - expected)
    return diff <= eps
      ? { status: "PASS", ruleId, expected, actual }
      : { status: "FAIL", ruleId, expected, actual, reason: `float outside epsilon ${eps} diff ${diff}` }
  }
  if (typeof expected === "boolean" && typeof actual === "boolean") {
    return actual === expected
      ? { status: "PASS", ruleId, expected, actual }
      : { status: "FAIL", ruleId, expected, actual, reason: "boolean mismatch" }
  }
  if (Array.isArray(expected) && Array.isArray(actual)) {
    const a = [...(expected as unknown[])].sort()
    const b = [...(actual as unknown[])].sort()
    const equal = a.length === b.length && a.every((v, i) => v === b[i])
    return equal
      ? { status: "PASS", ruleId, expected, actual }
      : { status: "FAIL", ruleId, expected, actual, reason: "set/array mismatch" }
  }
  return expected === actual
    ? { status: "PASS", ruleId, expected, actual }
    : { status: "FAIL", ruleId, expected, actual, reason: "value mismatch" }
}

export function compileOracle(cards: ReadonlyArray<RuleCard>, docNameOrSecond?: string): OracleRegistry {
  const docName = typeof docNameOrSecond === "string" ? docNameOrSecond : "spec"
  const map = new Map<string, OracleRule>()
  for (const card of cards) {
    if (!card.id) throw new Error(`ORACLE_CONFLICT: card without id cannot be registered`)
    assertNoNulBytes(card, `card(${card.id})`)
    if (typeof card.math === "string" && isTautologyString(card.math)) {
      throw new Error(`ORACLE_TAUTOLOGY: card ${card.id} math '${card.math}' is a tautology`)
    }
    if (typeof card.quote === "string" && isTautologyString(card.quote)) {
      throw new Error(`ORACLE_TAUTOLOGY: card ${card.id} quote '${card.quote}' is a tautology`)
    }
    if (isTautologyAst(card.expr)) {
      throw new Error(`ORACLE_TAUTOLOGY: card ${card.id} expr is a tautology`)
    }
    if (card.tolerance !== undefined && (typeof card.tolerance !== "number" || !Number.isFinite(card.tolerance) || card.tolerance <= 0)) {
      throw new Error(`ORACLE_INVALID_TOLERANCE: card ${card.id} tolerance '${String(card.tolerance)}' must be a positive finite number`)
    }
    const rule = toOracleRule(card, docName)
    const key = rule.oracleKey
    const existing = map.get(key)
    if (existing !== undefined) {
      const sameExpected = Object.is(existing.expected, rule.expected)
      const sameTolerance = existing.tolerance === rule.tolerance
      const sameExpr = JSON.stringify(existing.expr) === JSON.stringify(rule.expr)
      if (!sameExpected || !sameTolerance || !sameExpr) {
        throw new OracleConflictError(key)
      }
      throw new OracleConflictError(key)
    }
    const altExisting = map.get(card.id)
    if (altExisting !== undefined && key !== card.id) {
      throw new OracleConflictError(card.id)
    }
    map.set(key, rule)
    if (key !== card.id) {
      if (map.has(card.id) && map.get(card.id) !== rule) throw new OracleConflictError(card.id)
    }
  }
  const rules: ReadonlyMap<string, OracleRule> = map
  const registry: OracleRegistry = {
    rules,
    appendOnly: true as const,
    get(ruleId: string) { return rules.get(ruleId) },
    has(ruleId: string) { return rules.has(ruleId) },
    size() { return rules.size },
    discharge(ruleId: string, actual: unknown): DischargeResult {
      return dischargeInternal(rules, ruleId, actual)
    }
  }
  return registry
}

export function discharge(registry: OracleRegistry, ruleId: string, actual: unknown): DischargeResult
export function discharge(ruleId: string, actual: unknown, registry: OracleRegistry): DischargeResult
export function discharge(a: unknown, b: unknown, c?: unknown): DischargeResult {
  if (c !== undefined && typeof a === "string") {
    return dischargeInternal((c as OracleRegistry).rules, a as string, b)
  }
  if (a !== null && typeof a === "object" && (a as OracleRegistry).rules !== undefined) {
    return dischargeInternal((a as OracleRegistry).rules, b as string, c)
  }
  if (typeof a === "string" && c !== undefined) {
    return dischargeInternal((c as OracleRegistry).rules, a, b)
  }
  throw new Error("discharge: invalid arguments — use discharge(registry, ruleId, actual) or discharge(ruleId, actual, registry)")
}

export function dischargeRule(registry: OracleRegistry, ruleId: string, actual: unknown): DischargeResult {
  return dischargeInternal(registry.rules, ruleId, actual)
}
