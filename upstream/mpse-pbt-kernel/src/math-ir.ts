/**
 * src/math-ir.ts — Strict MPSE 24+6 MathExpr Evaluator & Oracle Discharger.
 *
 * Implements MPSE_IR_EXTENSION_MATH_SPEC.md with ZERO silent coercion:
 *   - Canonical key-sorted deepEq (rejects NaN/Inf loudly; never JSON.stringify(NaN) === "null")
 *   - Full 24+6 IR: arithmetic, comparisons, boolean, if, list, index, call (abs/min/max/distinct/diff),
 *     forall, exists, card, subset, member, sumAggr/sum-aggr, prev, temporal (globally/eventually/until)
 *   - Depth cap 256, domain cap 10,000, NUL-byte firewall, reflexive tautology detector
 *   - Loud CONTRADICTED on NaN, ±Infinity, div-by-zero, type mismatch, or missing prev batch
 */
import type { DischargeOutcome, MathEvalOutcome, MathExpr, MpsePropertyCard } from "./types"

export const MAX_EXPR_DEPTH = 256
export const MAX_DOMAIN_LEN = 10_000

const REFLEXIVE_TAGS = new Set(["eq", "le", "lte", "ge", "gte"])

export function containsNulByte(val: unknown, depth = 0): boolean {
  if (depth > MAX_EXPR_DEPTH) return false
  if (typeof val === "string") return val.includes("\0")
  if (Array.isArray(val)) return val.some((x) => containsNulByte(x, depth + 1))
  if (val !== null && typeof val === "object") {
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (k.includes("\0") || containsNulByte(v, depth + 1)) return true
    }
  }
  return false
}

export function containsNonFiniteNumber(val: unknown, depth = 0): boolean {
  if (depth > MAX_EXPR_DEPTH) return false
  if (typeof val === "number") return !Number.isFinite(val)
  if (Array.isArray(val)) return val.some((x) => containsNonFiniteNumber(x, depth + 1))
  if (val !== null && typeof val === "object") {
    for (const v of Object.values(val as Record<string, unknown>)) {
      if (containsNonFiniteNumber(v, depth + 1)) return true
    }
  }
  return false
}

/** Deterministic key-sorted canonical serialization (rejects non-finite numbers via throw). */
export function canonicalSerialize(val: unknown, depth = 0): string {
  if (depth > MAX_EXPR_DEPTH) throw new Error("MPSE_DEPTH_EXCEEDED")
  if (val === null) return "null"
  if (val === undefined) return "undefined"
  if (typeof val === "number") {
    if (!Number.isFinite(val)) throw new Error(`MPSE_NON_FINITE:${String(val)}`)
    // Canonicalize -0 to 0 per IEEE-754 value equality
    return Object.is(val, -0) ? "0" : JSON.stringify(val)
  }
  if (typeof val === "boolean" || typeof val === "string") return JSON.stringify(val)
  if (Array.isArray(val)) {
    return "[" + val.map((x) => canonicalSerialize(x, depth + 1)).join(",") + "]"
  }
  if (typeof val === "object") {
    const keys = Object.keys(val as Record<string, unknown>).sort()
    return (
      "{" +
      keys.map((k) => JSON.stringify(k) + ":" + canonicalSerialize((val as Record<string, unknown>)[k], depth + 1)).join(",") +
      "}"
    )
  }
  throw new Error(`MPSE_UNSERIALIZABLE_TYPE:${typeof val}`)
}

export function canonicalDeepEq(a: unknown, b: unknown): boolean {
  return canonicalSerialize(a) === canonicalSerialize(b)
}

/** Detect degenerate reflexive tautologies like eq(var("x"), var("x")). */
export function isReflexiveTautology(expr: MathExpr): boolean {
  if (!expr || typeof expr !== "object") return false
  if (REFLEXIVE_TAGS.has(expr._tag) && expr.left !== undefined && expr.right !== undefined) {
    try {
      return canonicalSerialize(expr.left) === canonicalSerialize(expr.right)
    } catch (err) {
      process.stderr.write(`[mpse-pbt-kernel:math-ir] isReflexiveTautology serialization error: ${String(err)}\n`)
      return false
    }
  }
  return false
}

export interface EvalContext {
  readonly env: Readonly<Record<string, unknown>>
  /** Optional batch trace history: trace[batchIdx][key] -> value */
  readonly trace?: ReadonlyArray<Readonly<Record<string, unknown>>>
  /** Current batch index inside `trace` (defaults to trace.length - 1) */
  readonly batchIndex?: number
  /** Enforce causal lookahead-off (forbids future temporal operators `eventually`/`until` when true) */
  readonly lookaheadOff?: boolean
}

function ok(value: unknown): MathEvalOutcome {
  return { status: "OK", value }
}

function contra(code: string, reason: string): MathEvalOutcome {
  return { status: "CONTRADICTED", code, reason }
}

function expectFiniteNum(v: unknown, op: string): { ok: true; n: number } | { ok: false; err: MathEvalOutcome } {
  if (typeof v !== "number") {
    return { ok: false, err: contra("MPSE_TYPE_ERROR", `${op}: expected finite number, got ${v === null ? "null" : typeof v}`) }
  }
  if (!Number.isFinite(v)) {
    return { ok: false, err: contra("MPSE_NON_FINITE", `${op}: non-finite number ${String(v)}`) }
  }
  return { ok: true, n: v }
}

function resolveDottedVar(name: string, env: Readonly<Record<string, unknown>>): { found: boolean; value: unknown } {
  if (Object.prototype.hasOwnProperty.call(env, name)) {
    return { found: true, value: env[name] }
  }
  if (name.includes(".")) {
    const parts = name.split(".")
    let cur: unknown = env
    for (const part of parts) {
      if (cur !== null && typeof cur === "object" && Object.prototype.hasOwnProperty.call(cur, part)) {
        cur = (cur as Record<string, unknown>)[part]
      } else {
        return { found: false, value: undefined }
      }
    }
    return { found: true, value: cur }
  }
  return { found: false, value: undefined }
}

export function evalMathExpr(expr: MathExpr, ctx: EvalContext, depth = 0): MathEvalOutcome {
  if (depth > MAX_EXPR_DEPTH) {
    return contra("MPSE_DEPTH_EXCEEDED", `Expression depth exceeded ${MAX_EXPR_DEPTH}`)
  }
  if (!expr || typeof expr !== "object" || typeof expr._tag !== "string") {
    return contra("MPSE_MALFORMED_AST", `Expected MathExpr object with _tag, got ${String(expr)}`)
  }
  if (containsNulByte(expr)) {
    return contra("MPSE_NUL_BYTE", "Raw NUL byte (\\0) forbidden in MPSE expression")
  }

  const evalSub = (sub: unknown, subCtx: EvalContext = ctx): MathEvalOutcome =>
    evalMathExpr(sub as MathExpr, subCtx, depth + 1)

  switch (expr._tag) {
    case "literal": {
      const v = expr.value
      if (containsNonFiniteNumber(v)) {
        return contra("MPSE_NON_FINITE", `literal contains non-finite number: ${String(v)}`)
      }
      if (containsNulByte(v)) {
        return contra("MPSE_NUL_BYTE", "literal contains NUL byte")
      }
      return ok(v)
    }

    case "var": {
      if (typeof expr.name !== "string" || expr.name.length === 0) {
        return contra("MPSE_BAD_VAR", "var requires non-empty string name")
      }
      const res = resolveDottedVar(expr.name, ctx.env)
      if (!res.found) {
        return contra("MPSE_UNBOUND_VAR", `Unbound variable '${expr.name}'`)
      }
      if (containsNonFiniteNumber(res.value)) {
        return contra("MPSE_NON_FINITE", `var '${expr.name}' holds non-finite number`)
      }
      if (containsNulByte(res.value)) {
        return contra("MPSE_NUL_BYTE", `var '${expr.name}' contains NUL byte`)
      }
      return ok(res.value)
    }

    case "add":
    case "sub":
    case "mul":
    case "div": {
      const l = evalSub(expr.left)
      if (l.status !== "OK") return l
      const r = evalSub(expr.right)
      if (r.status !== "OK") return r
      const ln = expectFiniteNum(l.value, expr._tag)
      if (!ln.ok) return ln.err
      const rn = expectFiniteNum(r.value, expr._tag)
      if (!rn.ok) return rn.err
      let out: number
      if (expr._tag === "add") out = ln.n + rn.n
      else if (expr._tag === "sub") out = ln.n - rn.n
      else if (expr._tag === "mul") out = ln.n * rn.n
      else {
        if (rn.n === 0) return contra("MPSE_DIV_ZERO", "div: division by zero")
        out = ln.n / rn.n
      }
      if (!Number.isFinite(out)) return contra("MPSE_NON_FINITE", `${expr._tag}: result overflowed to ${String(out)}`)
      return ok(out)
    }

    case "neg": {
      const inner = evalSub(expr.expr ?? expr.arg)
      if (inner.status !== "OK") return inner
      const n = expectFiniteNum(inner.value, "neg")
      if (!n.ok) return n.err
      return ok(-n.n)
    }

    case "eq":
    case "ne":
    case "neq": {
      const l = evalSub(expr.left)
      if (l.status !== "OK") return l
      const r = evalSub(expr.right)
      if (r.status !== "OK") return r
      try {
        const same = canonicalDeepEq(l.value, r.value)
        return ok(expr._tag === "eq" ? same : !same)
      } catch (e: any) {
        return contra("MPSE_NON_FINITE", String(e?.message ?? e))
      }
    }

    case "lt":
    case "le":
    case "lte":
    case "gt":
    case "ge":
    case "gte": {
      const l = evalSub(expr.left)
      if (l.status !== "OK") return l
      const r = evalSub(expr.right)
      if (r.status !== "OK") return r
      const ln = expectFiniteNum(l.value, expr._tag)
      if (!ln.ok) return ln.err
      const rn = expectFiniteNum(r.value, expr._tag)
      if (!rn.ok) return rn.err
      if (expr._tag === "lt") return ok(ln.n < rn.n)
      if (expr._tag === "le" || expr._tag === "lte") return ok(ln.n <= rn.n)
      if (expr._tag === "gt") return ok(ln.n > rn.n)
      return ok(ln.n >= rn.n)
    }

    case "and":
    case "or": {
      const l = evalSub(expr.left)
      if (l.status !== "OK") return l
      if (typeof l.value !== "boolean") return contra("MPSE_TYPE_ERROR", `${expr._tag}: left operand must be boolean`)
      const r = evalSub(expr.right)
      if (r.status !== "OK") return r
      if (typeof r.value !== "boolean") return contra("MPSE_TYPE_ERROR", `${expr._tag}: right operand must be boolean`)
      return ok(expr._tag === "and" ? l.value && r.value : l.value || r.value)
    }

    case "not": {
      const inner = evalSub(expr.expr ?? expr.arg)
      if (inner.status !== "OK") return inner
      if (typeof inner.value !== "boolean") return contra("MPSE_TYPE_ERROR", "not: operand must be boolean")
      return ok(!inner.value)
    }

    case "if": {
      const cond = evalSub(expr.condition)
      if (cond.status !== "OK") return cond
      if (typeof cond.value !== "boolean") return contra("MPSE_TYPE_ERROR", "if: condition must be boolean")
      return cond.value ? evalSub(expr.thenBranch) : evalSub(expr.elseBranch)
    }

    case "list": {
      const elems = expr.elements
      if (!Array.isArray(elems)) return contra("MPSE_TYPE_ERROR", "list: elements must be array")
      if (elems.length > MAX_DOMAIN_LEN) return contra("MPSE_DOMAIN_EXCEEDED", `list exceeds ${MAX_DOMAIN_LEN}`)
      const out: unknown[] = []
      for (const el of elems) {
        const r = evalSub(el)
        if (r.status !== "OK") return r
        out.push(r.value)
      }
      return ok(out)
    }

    case "index": {
      const t = evalSub(expr.target)
      if (t.status !== "OK") return t
      const idx = evalSub(expr.index)
      if (idx.status !== "OK") return idx
      if (!Array.isArray(t.value)) return contra("MPSE_TYPE_ERROR", "index: target must be array")
      const n = expectFiniteNum(idx.value, "index")
      if (!n.ok) return n.err
      if (!Number.isInteger(n.n) || n.n < 0 || n.n >= t.value.length) {
        return contra("MPSE_INDEX_OOB", `index ${n.n} out of bounds for length ${t.value.length}`)
      }
      return ok(t.value[n.n])
    }

    case "card": {
      const s = evalSub(expr.expr ?? expr.arg)
      if (s.status !== "OK") return s
      if (!Array.isArray(s.value)) return contra("MPSE_TYPE_ERROR", `card: expected array, got ${typeof s.value}`)
      if (s.value.length > MAX_DOMAIN_LEN) return contra("MPSE_DOMAIN_EXCEEDED", `card domain > ${MAX_DOMAIN_LEN}`)
      return ok(s.value.length)
    }

    case "subset": {
      const a = evalSub(expr.left)
      if (a.status !== "OK") return a
      const b = evalSub(expr.right)
      if (b.status !== "OK") return b
      if (!Array.isArray(a.value) || !Array.isArray(b.value)) {
        return contra("MPSE_TYPE_ERROR", "subset: both operands must be arrays")
      }
      if (a.value.length > MAX_DOMAIN_LEN || b.value.length > MAX_DOMAIN_LEN) {
        return contra("MPSE_DOMAIN_EXCEEDED", `subset domain > ${MAX_DOMAIN_LEN}`)
      }
      try {
        const bSet = new Set(b.value.map((y) => canonicalSerialize(y)))
        return ok(a.value.every((x) => bSet.has(canonicalSerialize(x))))
      } catch (e: any) {
        return contra("MPSE_NON_FINITE", String(e?.message ?? e))
      }
    }

    case "member": {
      const x = evalSub(expr.item)
      if (x.status !== "OK") return x
      const s = evalSub(expr.set)
      if (s.status !== "OK") return s
      if (!Array.isArray(s.value)) return contra("MPSE_TYPE_ERROR", "member: set operand must be array")
      if (s.value.length > MAX_DOMAIN_LEN) return contra("MPSE_DOMAIN_EXCEEDED", `member domain > ${MAX_DOMAIN_LEN}`)
      try {
        const needle = canonicalSerialize(x.value)
        return ok(s.value.some((y) => canonicalSerialize(y) === needle))
      } catch (e: any) {
        return contra("MPSE_NON_FINITE", String(e?.message ?? e))
      }
    }

    case "sumAggr":
    case "sum-aggr": {
      const s = evalSub(expr.set)
      if (s.status !== "OK") return s
      if (!Array.isArray(s.value)) return contra("MPSE_TYPE_ERROR", "sumAggr: set operand must be array")
      if (s.value.length > MAX_DOMAIN_LEN) return contra("MPSE_DOMAIN_EXCEEDED", `sumAggr domain > ${MAX_DOMAIN_LEN}`)
      const elemVar = typeof expr.elemVar === "string" ? expr.elemVar : "x"
      let acc = 0
      for (const item of s.value) {
        const v = evalSub(expr.fn, { ...ctx, env: { ...ctx.env, [elemVar]: item } })
        if (v.status !== "OK") return v
        const n = expectFiniteNum(v.value, "sumAggr")
        if (!n.ok) return n.err
        acc += n.n
        if (!Number.isFinite(acc)) return contra("MPSE_NON_FINITE", "sumAggr: accumulator overflow")
      }
      return ok(acc)
    }

    case "forall":
    case "exists": {
      const dom = evalSub(expr.domain)
      if (dom.status !== "OK") return dom
      if (!Array.isArray(dom.value)) return contra("MPSE_TYPE_ERROR", `${expr._tag}: domain must be array`)
      if (dom.value.length > MAX_DOMAIN_LEN) return contra("MPSE_DOMAIN_EXCEEDED", `${expr._tag}: domain > ${MAX_DOMAIN_LEN}`)
      const varName = typeof expr.variable === "string" ? expr.variable : "x"
      for (const item of dom.value) {
        const r = evalSub(expr.body, { ...ctx, env: { ...ctx.env, [varName]: item } })
        if (r.status !== "OK") return r
        if (typeof r.value !== "boolean") return contra("MPSE_TYPE_ERROR", `${expr._tag}: body must return boolean`)
        if (expr._tag === "forall" && !r.value) return ok(false)
        if (expr._tag === "exists" && r.value) return ok(true)
      }
      return ok(expr._tag === "forall")
    }

    case "prev": {
      const trace = ctx.trace
      const idx = ctx.batchIndex ?? (trace ? trace.length - 1 : 0)
      if (!trace || idx <= 0 || idx > trace.length) {
        return contra("MPSE_PREV_NO_PRIOR_BATCH", `prev: no prior batch available at batchIndex=${idx}`)
      }
      const key =
        typeof expr.key === "string"
          ? expr.key
          : typeof expr.channel === "string" && typeof expr.node === "string"
            ? `${expr.node}.${expr.channel}`
            : typeof expr.channel === "string"
              ? expr.channel
              : ""
      if (!key) return contra("MPSE_BAD_PREV", "prev requires key or (node, channel)")
      const priorEnv = trace[idx - 1]!
      const found = resolveDottedVar(key, priorEnv)
      if (!found.found) {
        return contra("MPSE_PREV_UNBOUND", `prev: key '${key}' not found in batch ${idx - 1}`)
      }
      return ok(found.value)
    }

    case "temporal": {
      const op = String(expr.op ?? "globally")
      if (ctx.lookaheadOff && (op === "eventually" || op === "until")) {
        return contra("MPSE_CAUSAL_LOOKAHEAD", `temporal op '${op}' forbidden under lookaheadOff`)
      }
      const trace = ctx.trace
      if (!trace || trace.length === 0) {
        return contra("MPSE_NO_TRACE", `temporal(${op}) requires non-empty trace`)
      }
      const startIdx = ctx.batchIndex ?? 0
      if (op === "globally") {
        for (let i = startIdx; i < trace.length; i++) {
          const r = evalSub(expr.expr, { ...ctx, env: { ...ctx.env, ...trace[i] }, batchIndex: i })
          if (r.status !== "OK") return r
          if (typeof r.value !== "boolean") return contra("MPSE_TYPE_ERROR", "temporal(globally): predicate must be boolean")
          if (!r.value) return ok(false)
        }
        return ok(true)
      }
      if (op === "eventually") {
        for (let i = startIdx; i < trace.length; i++) {
          const r = evalSub(expr.expr, { ...ctx, env: { ...ctx.env, ...trace[i] }, batchIndex: i })
          if (r.status !== "OK") return r
          if (typeof r.value !== "boolean") return contra("MPSE_TYPE_ERROR", "temporal(eventually): predicate must be boolean")
          if (r.value) return ok(true)
        }
        return ok(false)
      }
      if (op === "until") {
        for (let i = startIdx; i < trace.length; i++) {
          const right = evalSub(expr.right, { ...ctx, env: { ...ctx.env, ...trace[i] }, batchIndex: i })
          if (right.status !== "OK") return right
          if (typeof right.value !== "boolean") return contra("MPSE_TYPE_ERROR", "temporal(until): right must be boolean")
          if (right.value) return ok(true)
          const left = evalSub(expr.left, { ...ctx, env: { ...ctx.env, ...trace[i] }, batchIndex: i })
          if (left.status !== "OK") return left
          if (typeof left.value !== "boolean") return contra("MPSE_TYPE_ERROR", "temporal(until): left must be boolean")
          if (!left.value) return ok(false)
        }
        return ok(false)
      }
      return contra("MPSE_UNKNOWN_TEMPORAL", `Unknown temporal op '${op}'`)
    }

    case "call": {
      const fnName = String(expr.name ?? "")
      const rawArgs = Array.isArray(expr.args) ? expr.args : []
      const args: unknown[] = []
      for (const a of rawArgs) {
        const r = evalSub(a)
        if (r.status !== "OK") return r
        args.push(r.value)
      }
      if (fnName === "abs") {
        const n = expectFiniteNum(args[0], "call(abs)")
        return n.ok ? ok(Math.abs(n.n)) : n.err
      }
      if (fnName === "min" || fnName === "max") {
        if (args.length === 0) return contra("MPSE_BAD_ARGS", `call(${fnName}) requires >=1 arg`)
        const nums: number[] = []
        for (const a of args) {
          const n = expectFiniteNum(a, `call(${fnName})`)
          if (!n.ok) return n.err
          nums.push(n.n)
        }
        return ok(fnName === "min" ? Math.min(...nums) : Math.max(...nums))
      }
      if (fnName === "distinct") {
        if (!Array.isArray(args[0])) return contra("MPSE_TYPE_ERROR", "call(distinct): arg must be array")
        const seen = new Set<string>()
        const out: unknown[] = []
        for (const x of args[0]) {
          const k = canonicalSerialize(x)
          if (!seen.has(k)) {
            seen.add(k)
            out.push(x)
          }
        }
        return ok(out)
      }
      if (fnName === "diff") {
        if (!Array.isArray(args[0]) || !Array.isArray(args[1])) {
          return contra("MPSE_TYPE_ERROR", "call(diff): both args must be arrays")
        }
        const bSet = new Set(args[1].map((y) => canonicalSerialize(y)))
        return ok(args[0].filter((x) => !bSet.has(canonicalSerialize(x))))
      }
      return contra("MPSE_UNKNOWN_CALL", `Unknown pure call '${fnName}'`)
    }

    default:
      return contra("MPSE_UNKNOWN_TAG", `Unknown MathExpr _tag '${expr._tag}'`)
  }
}

export function dischargeMpseCard(card: MpsePropertyCard, ctx: EvalContext): DischargeOutcome {
  if (containsNulByte(card)) {
    return { cardId: card.id, status: "CONTRADICTED", expected: card.expected, actual: null, reason: "MPSE_NUL_BYTE in card" }
  }
  if (isReflexiveTautology(card.expr)) {
    return {
      cardId: card.id,
      status: "CONTRADICTED",
      expected: card.expected,
      actual: null,
      reason: `MPSE_REFLEXIVE_TAUTOLOGY: card '${card.id}' compares an expression to itself`,
    }
  }
  const ev = evalMathExpr(card.expr, ctx)
  if (ev.status === "CONTRADICTED") {
    return {
      cardId: card.id,
      status: "CONTRADICTED",
      expected: card.expected,
      actual: null,
      reason: `${ev.code}: ${ev.reason}`,
    }
  }
  // Numeric tolerance comparison when explicit tolerance > 0
  if (typeof card.expected === "number" && typeof ev.value === "number" && typeof card.tolerance === "number") {
    if (!Number.isFinite(card.expected) || !Number.isFinite(ev.value)) {
      return { cardId: card.id, status: "CONTRADICTED", expected: card.expected, actual: ev.value, reason: "MPSE_NON_FINITE comparison" }
    }
    const delta = Math.abs(ev.value - card.expected)
    return delta <= card.tolerance
      ? { cardId: card.id, status: "PASS", expected: card.expected, actual: ev.value }
      : {
          cardId: card.id,
          status: "FAIL",
          expected: card.expected,
          actual: ev.value,
          reason: `delta=${delta} > tol=${card.tolerance}`,
        }
  }
  try {
    const matched = canonicalDeepEq(ev.value, card.expected)
    return matched
      ? { cardId: card.id, status: "PASS", expected: card.expected, actual: ev.value }
      : {
          cardId: card.id,
          status: "FAIL",
          expected: card.expected,
          actual: ev.value,
          reason: `expected ${canonicalSerialize(card.expected)}, got ${canonicalSerialize(ev.value)}`,
        }
  } catch (e: any) {
    return {
      cardId: card.id,
      status: "CONTRADICTED",
      expected: card.expected,
      actual: ev.value,
      reason: String(e?.message ?? e),
    }
  }
}
