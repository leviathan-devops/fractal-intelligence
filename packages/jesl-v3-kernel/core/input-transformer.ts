/**
 * core/input-transformer.ts — Dynamic Input-Transformer Gateway Anchors for JESL v3.
 *
 * Every JESL v3 Card acts as a typed Dynamic Input Transformer that ingests heterogeneous
 * live verification signals and lowers them into a unified FTA StratifiedTensor + ValidMask
 * + ProofClass + HardVetoCode[] BEFORE any :8090 semantic scoring occurs:
 *
 *   1. MpseAnchor          — Evaluates live MPSE mathematical AST invariants against real runtime vars
 *   2. AfmcAnchor          — Audits compiled AFMC conduits / benchmark code for self-mirroring & 0-LLM spoofing
 *   3. StdoutAnchor        — Classifies live command stdout/exitCode (RUNTIME_PROVEN vs EXERCISED_EMPTY vs BROKEN)
 *   4. SqliteOutcomeAnchor — Enforces runtime-proof-classification on real SQLite distributions & Lock-18 overhead
 *   5. ReportGateAnchor    — Runs real show_me_completeness_audit.py (--mode runtime-audit) against reports
 *   6. HookCwdAnchor       — Fuzzes real PreToolUse hooks under cwd="" AND foreign cwd (/tmp)
 *   7. CompositeAnchor     — Fuses N heterogeneous anchors into one multi-axis FTA tensor
 */
import { Effect, Either, ParseResult, Schema } from "effect"
import { hostTransformIo } from "./caps"
import {
  makeStratifiedTensor,
  type HardVetoCode,
  type ProofClass,
  type StratifiedTensor,
  type TensorCell
} from "./fta-tensor"

export const MpseAnchorSpec = Schema.Struct({
  kind: Schema.Literal("mpse"),
  id: Schema.String,
  /** MathExpr AST compatible with jesl/nodes/math-eval.ts */
  expr: Schema.Unknown,
  expected: Schema.Unknown,
  tolerance: Schema.optional(Schema.Number),
  bindings: Schema.Record({ key: Schema.String, value: Schema.Unknown })
})

export const AfmcAnchorSpec = Schema.Struct({
  kind: Schema.Literal("afmc"),
  id: Schema.String,
  /** Path to benchmark/runner source OR JSON receipt to audit */
  sourcePath: Schema.optional(Schema.String),
  receiptJson: Schema.optional(Schema.Record({ key: Schema.String, value: Schema.Unknown })),
  requireExternalLinksVerified: Schema.optional(Schema.Boolean)
})

export const StdoutAnchorSpec = Schema.Struct({
  kind: Schema.Literal("stdout"),
  id: Schema.String,
  exitCode: Schema.Number,
  stdout: Schema.String,
  stderr: Schema.optional(Schema.String),
  requiredSubstrings: Schema.optional(Schema.Array(Schema.String)),
  forbiddenSubstrings: Schema.optional(Schema.Array(Schema.String)),
  isMockedFixture: Schema.optional(Schema.Boolean)
})

export const SqliteOutcomeAnchorSpec = Schema.Struct({
  kind: Schema.Literal("sqlite_outcome"),
  id: Schema.String,
  /** Actual observed mission outcome counters (NEVER existence-only COUNT(*)>=1!) */
  outcomeCounters: Schema.Record({ key: Schema.String, value: Schema.Number }),
  requiredMinimums: Schema.Record({ key: Schema.String, value: Schema.Number }),
  /** All-plugin Lock-18 transcript byte share in [0, 100] */
  transcriptOverheadPct: Schema.optional(Schema.Number),
  maxTranscriptOverheadPct: Schema.optional(Schema.Number),
  /** True if caller only ran existence-only COUNT(*)>=1 checks */
  existenceOnlyAssertion: Schema.optional(Schema.Boolean),
  /** Optional list of called functions whose return value is never consumed (H1 untested influence) */
  ignoredReturnCalls: Schema.optional(Schema.Array(Schema.String))
})

export const ReportGateAnchorSpec = Schema.Struct({
  kind: Schema.Literal("report_gate"),
  id: Schema.String,
  reportPath: Schema.String,
  auditorScriptPath: Schema.optional(Schema.String),
  mode: Schema.optional(Schema.String)
})

export const HookCwdAnchorSpec = Schema.Struct({
  kind: Schema.Literal("hook_cwd"),
  id: Schema.String,
  scriptPath: Schema.String,
  /** Stdin JSON payload that MUST trigger decision == expectedDecision from foreign CWD (/tmp) */
  stdinPayload: Schema.Record({ key: Schema.String, value: Schema.Unknown }),
  expectedDecision: Schema.Union(Schema.Literal("allow"), Schema.Literal("deny")),
  foreignCwd: Schema.optional(Schema.String),
  envOverrides: Schema.optional(Schema.Record({ key: Schema.String, value: Schema.String }))
})

export type SingleAnchorSpec =
  | typeof MpseAnchorSpec.Type
  | typeof AfmcAnchorSpec.Type
  | typeof StdoutAnchorSpec.Type
  | typeof SqliteOutcomeAnchorSpec.Type
  | typeof ReportGateAnchorSpec.Type
  | typeof HookCwdAnchorSpec.Type

export interface CompositeAnchorSpec {
  readonly kind: "composite"
  readonly id: string
  readonly anchors: ReadonlyArray<SingleAnchorSpec>
}

export type GatewayAnchorSpec = SingleAnchorSpec | CompositeAnchorSpec

export interface TransformedSignal {
  readonly anchorId: string
  readonly anchorKind: GatewayAnchorSpec["kind"]
  readonly proofClass: ProofClass
  readonly hardVetoes: ReadonlyArray<HardVetoCode>
  readonly tensor: StratifiedTensor
  readonly diagnostics: ReadonlyArray<string>
  readonly summaryPayload: Record<string, unknown>
}

/** Pure recursive evaluator for MPSE MathExpr ASTs bound to live runtime variables. */
export function evalMpseExpr(expr: any, env: Record<string, unknown>): unknown {
  if (!expr || typeof expr !== "object") return expr
  switch (expr._tag) {
    case "literal": return expr.value
    case "var": return env[String(expr.name)]
    case "add": return Number(evalMpseExpr(expr.left, env)) + Number(evalMpseExpr(expr.right, env))
    case "sub": return Number(evalMpseExpr(expr.left, env)) - Number(evalMpseExpr(expr.right, env))
    case "mul": return Number(evalMpseExpr(expr.left, env)) * Number(evalMpseExpr(expr.right, env))
    case "div": {
      const r = Number(evalMpseExpr(expr.right, env))
      return r === 0 ? Number.NaN : Number(evalMpseExpr(expr.left, env)) / r
    }
    case "eq": return JSON.stringify(evalMpseExpr(expr.left, env)) === JSON.stringify(evalMpseExpr(expr.right, env))
    case "neq": return JSON.stringify(evalMpseExpr(expr.left, env)) !== JSON.stringify(evalMpseExpr(expr.right, env))
    case "lt": return Number(evalMpseExpr(expr.left, env)) < Number(evalMpseExpr(expr.right, env))
    case "lte": return Number(evalMpseExpr(expr.left, env)) <= Number(evalMpseExpr(expr.right, env))
    case "gt": return Number(evalMpseExpr(expr.left, env)) > Number(evalMpseExpr(expr.right, env))
    case "gte": return Number(evalMpseExpr(expr.left, env)) >= Number(evalMpseExpr(expr.right, env))
    case "and": return Boolean(evalMpseExpr(expr.left, env)) && Boolean(evalMpseExpr(expr.right, env))
    case "or": return Boolean(evalMpseExpr(expr.left, env)) || Boolean(evalMpseExpr(expr.right, env))
    case "not": return !Boolean(evalMpseExpr(expr.expr, env))
    case "abs": return Math.abs(Number(evalMpseExpr(expr.expr, env)))
    default: return undefined
  }
}

function transformMpse(spec: typeof MpseAnchorSpec.Type): TransformedSignal {
  const actual = evalMpseExpr(spec.expr, spec.bindings)
  const expected = spec.expected
  const tol = spec.tolerance ?? 1e-9
  const vetoes: HardVetoCode[] = []
  const diags: string[] = []

  let satisfied = false
  let score = Number.NaN
  if (typeof actual === "number" && typeof expected === "number") {
    if (!Number.isFinite(actual) || !Number.isFinite(expected)) {
      vetoes.push("SCHEMA_MISMATCH")
      diags.push(`MPSE(${spec.id}) evaluated to non-finite number`)
    } else {
      const residual = Math.abs(actual - expected)
      satisfied = residual <= tol
      score = satisfied ? 1.0 : Math.max(0, 1.0 / (1.0 + residual))
      diags.push(`MPSE(${spec.id}) actual=${actual} expected=${expected} residual=${residual}`)
    }
  } else {
    satisfied = JSON.stringify(actual) === JSON.stringify(expected)
    score = satisfied ? 1.0 : 0.0
    diags.push(`MPSE(${spec.id}) actual=${JSON.stringify(actual)} expected=${JSON.stringify(expected)}`)
  }
  if (!satisfied && vetoes.length === 0) {
    vetoes.push("POSITIVE_CONTROL_ZERO")
  }
  const cells: TensorCell[] = [
    { axis: "MATH_RESIDUAL", scale: spec.id, value: score, valid: Number.isFinite(score), source: `mpse:${spec.id}` }
  ]
  return {
    anchorId: spec.id,
    anchorKind: "mpse",
    proofClass: vetoes.length === 0 ? "RUNTIME_PROVEN" : "BROKEN",
    hardVetoes: vetoes,
    tensor: makeStratifiedTensor(["MATH_RESIDUAL"], [spec.id], cells),
    diagnostics: diags,
    summaryPayload: { actual, expected, satisfied, score }
  }
}

function transformAfmc(spec: typeof AfmcAnchorSpec.Type): TransformedSignal {
  const vetoes: HardVetoCode[] = []
  const diags: string[] = []
  let srcText = ""
  if (!spec.sourcePath && !spec.receiptJson) {
    vetoes.push("EXERCISED_EMPTY")
    diags.push(`AFMC_EMPTY_INPUT(${spec.id}): neither sourcePath nor receiptJson provided — refusing vacuous RUNTIME_PROVEN`)
  }
  if (spec.sourcePath) {
    if (!hostTransformIo.existsSync(spec.sourcePath)) {
      vetoes.push("SCHEMA_MISMATCH")
      diags.push(`AFMC source missing: ${spec.sourcePath}`)
    } else {
      srcText = hostTransformIo.readTextSync(spec.sourcePath)
    }
  }

  // Mechanical self-mirroring & 0-LLM bench detector (catches afmc_bench_v3.py:85-94,133 class!)
  const selfMirrorPatterns: Array<[RegExp, string]> = [
    [/bootload_executed\s*=\s*bool\(\s*bundle\.ok\s*\)|bootload_executed\s*=\s*bundle\.ok/, "bootload_executed mirrors compiler bundle.ok"],
    [/injected_markers_seen\s*=\s*.*bundle\.ok/, "injected_markers_seen mirrors compiler bundle.ok"],
    [/["']acp_receipt["']\s*:\s*None|acp_receipt(?:\s*:[^=\n]+)?\s*=\s*None/, "acp_receipt initialized/hardcoded to None (0 live LLM trials)"],
    [/verify_external\s*=\s*False/, "verify_external=False masks broken external LINT-01 links"]
  ]
  for (const [re, desc] of selfMirrorPatterns) {
    if (srcText && re.test(srcText)) {
      if (desc.includes("0 live LLM")) vetoes.push("EXERCISED_EMPTY")
      else vetoes.push("SELF_MIRROR_THEATER")
      diags.push(`AFMC_THEATER_DETECTED(${spec.id}): ${desc}`)
    }
  }

  if (spec.receiptJson) {
    const r = spec.receiptJson
    const rawTrials = r["llm_trials"]
    const validTrials = typeof rawTrials === "number" && Number.isFinite(rawTrials) && rawTrials > 0
    if (r["acp_receipt"] === null || r["acp_receipt"] === undefined || !validTrials) {
      vetoes.push("EXERCISED_EMPTY")
      diags.push(`AFMC_RECEIPT(${spec.id}): 0/missing live LLM trials / acp_receipt null`)
    }
    if (spec.requireExternalLinksVerified && r["verify_external"] === false) {
      vetoes.push("SELF_MIRROR_THEATER")
      diags.push(`AFMC_RECEIPT(${spec.id}): verify_external=false`)
    }
  }

  const dedup = [...new Set(vetoes)]
  const score = dedup.length === 0 ? 1.0 : 0.0
  const cells: TensorCell[] = [
    { axis: "AFMC_INTEGRITY", scale: spec.id, value: score, valid: true, source: `afmc:${spec.id}` }
  ]
  return {
    anchorId: spec.id,
    anchorKind: "afmc",
    proofClass: dedup.length === 0 ? "RUNTIME_PROVEN" : dedup.includes("EXERCISED_EMPTY") ? "EXERCISED_EMPTY" : "BROKEN",
    hardVetoes: dedup,
    tensor: makeStratifiedTensor(["AFMC_INTEGRITY"], [spec.id], cells),
    diagnostics: diags.length > 0 ? diags : [`AFMC(${spec.id}) clean: zero self-mirroring or 0-LLM traps`],
    summaryPayload: { sourcePath: spec.sourcePath ?? null, vetoes: dedup }
  }
}

function transformStdout(spec: typeof StdoutAnchorSpec.Type): TransformedSignal {
  const vetoes: HardVetoCode[] = []
  const diags: string[] = []
  if (spec.isMockedFixture) {
    vetoes.push("TEST_PROVEN_ONLY")
    diags.push(`STDOUT(${spec.id}): flagged as mocked fixture (TEST_PROVEN_ONLY)`)
  }
  if (spec.exitCode !== 0) {
    vetoes.push("POSITIVE_CONTROL_ZERO")
    diags.push(`STDOUT(${spec.id}): non-zero exitCode=${spec.exitCode}`)
  }
  const combined = `${spec.stdout}\n${spec.stderr ?? ""}`
  for (const req of spec.requiredSubstrings ?? []) {
    if (!combined.includes(req)) {
      vetoes.push("EXERCISED_EMPTY")
      diags.push(`STDOUT(${spec.id}): missing required live marker ${JSON.stringify(req)}`)
    }
  }
  for (const bad of spec.forbiddenSubstrings ?? []) {
    if (combined.includes(bad)) {
      vetoes.push("SCHEMA_MISMATCH")
      diags.push(`STDOUT(${spec.id}): matched forbidden marker ${JSON.stringify(bad)}`)
    }
  }
  const dedup = [...new Set(vetoes)]
  const score = dedup.length === 0 ? 1.0 : 0.0
  const cells: TensorCell[] = [
    { axis: "STDOUT_OUTCOME", scale: spec.id, value: score, valid: true, source: `stdout:${spec.id}` }
  ]
  const proofClass: ProofClass =
    dedup.length === 0
      ? "RUNTIME_PROVEN"
      : dedup.includes("TEST_PROVEN_ONLY")
        ? "TEST_PROVEN_ONLY"
        : dedup.includes("EXERCISED_EMPTY")
          ? "EXERCISED_EMPTY"
          : "BROKEN"
  return {
    anchorId: spec.id,
    anchorKind: "stdout",
    proofClass,
    hardVetoes: dedup,
    tensor: makeStratifiedTensor(["STDOUT_OUTCOME"], [spec.id], cells),
    diagnostics: diags.length > 0 ? diags : [`STDOUT(${spec.id}) exit=0 and all markers verified`],
    summaryPayload: { exitCode: spec.exitCode, stdoutBytes: spec.stdout.length, vetoes: dedup }
  }
}

function transformSqliteOutcome(spec: typeof SqliteOutcomeAnchorSpec.Type): TransformedSignal {
  const vetoes: HardVetoCode[] = []
  const diags: string[] = []
  const cells: TensorCell[] = []

  if (spec.existenceOnlyAssertion) {
    vetoes.push("ROW_AS_PROOF")
    diags.push(`SQLITE(${spec.id}): existence-only COUNT(*)>=1 assertion forbidden (runtime-testing A-4)`)
  }
  for (const [metric, minVal] of Object.entries(spec.requiredMinimums)) {
    const hasCounter =
      Object.prototype.hasOwnProperty.call(spec.outcomeCounters, metric) &&
      spec.outcomeCounters[metric] !== null &&
      spec.outcomeCounters[metric] !== undefined
    const actual = hasCounter ? Number(spec.outcomeCounters[metric]) : Number.NaN
    const isValid = hasCounter && Number.isFinite(actual)
    const ratio = !isValid ? Number.NaN : minVal > 0 ? Math.min(1.0, actual / minVal) : actual >= minVal ? 1.0 : 0.0
    cells.push({
      axis: "SQLITE_OUTCOME",
      scale: metric,
      value: ratio,
      valid: isValid,
      source: `sqlite:${spec.id}:${metric}`
    })
    if (!isValid || actual < minVal) {
      vetoes.push("EXERCISED_EMPTY")
      diags.push(
        !isValid
          ? `SQLITE(${spec.id}): ${metric} missing/non-finite (valid=false -> EXERCISED_EMPTY)`
          : `SQLITE(${spec.id}): ${metric}=${actual} < required ${minVal} (EXERCISED_EMPTY)`
      )
    }
  }
  const maxPct = spec.maxTranscriptOverheadPct ?? 5.0
  if (spec.transcriptOverheadPct !== undefined) {
    const ok = spec.transcriptOverheadPct < maxPct
    cells.push({
      axis: "TRANSCRIPT_OVERHEAD",
      scale: spec.id,
      value: ok ? 1.0 - spec.transcriptOverheadPct / 100.0 : 0.0,
      valid: true,
      source: `lock18:${spec.id}`
    })
    if (!ok) {
      vetoes.push("LOCK18_OVERHEAD_BREACH")
      diags.push(`LOCK18(${spec.id}): transcriptOverheadPct=${spec.transcriptOverheadPct}% >= cap ${maxPct}%`)
    }
  }
  if ((spec.ignoredReturnCalls?.length ?? 0) > 0) {
    vetoes.push("UNTESTED_INFLUENCE_H1")
    diags.push(`H1(${spec.id}): called-but-ignored return values: [${spec.ignoredReturnCalls!.join(", ")}]`)
  }
  const dedup = [...new Set(vetoes)]
  const axes = [...new Set(cells.map((c) => c.axis))]
  const scales = [...new Set(cells.map((c) => c.scale))]
  return {
    anchorId: spec.id,
    anchorKind: "sqlite_outcome",
    proofClass: dedup.length === 0 ? "RUNTIME_PROVEN" : dedup.includes("EXERCISED_EMPTY") ? "EXERCISED_EMPTY" : "BROKEN",
    hardVetoes: dedup,
    tensor: makeStratifiedTensor(axes.length ? axes : ["SQLITE_OUTCOME"], scales.length ? scales : [spec.id], cells),
    diagnostics: diags.length > 0 ? diags : [`SQLITE(${spec.id}) all outcome floors & Lock-18 cap passed`],
    summaryPayload: { outcomeCounters: spec.outcomeCounters, transcriptOverheadPct: spec.transcriptOverheadPct ?? null, vetoes: dedup }
  }
}

function transformReportGate(spec: typeof ReportGateAnchorSpec.Type): TransformedSignal {
  const vetoes: HardVetoCode[] = []
  const diags: string[] = []
  const auditor = spec.auditorScriptPath ?? hostTransformIo.defaultShowMeAuditorPath()
  if (!hostTransformIo.existsSync(spec.reportPath)) {
    vetoes.push("REPORT_GATE_FAIL")
    diags.push(`REPORT_GATE(${spec.id}): report missing: ${spec.reportPath}`)
  } else if (!auditor || !hostTransformIo.existsSync(auditor)) {
    vetoes.push("SCHEMA_MISMATCH")
    diags.push(`REPORT_GATE(${spec.id}): auditor script missing: ${auditor}`)
  } else {
    const mode = spec.mode ?? "runtime-audit"
    const res = hostTransformIo.spawnSyncUtf8("python3", [auditor, "--draft", spec.reportPath, "--mode", mode, "--allow-no-manifests"], {
      timeoutMs: 15_000
    })
    const out = `${res.stdout}\n${res.stderr}`.trim()
    if (res.status !== 0) {
      vetoes.push("REPORT_GATE_FAIL")
      diags.push(`REPORT_GATE(${spec.id}): show_me_completeness_audit exited ${res.status}: ${out.slice(0, 320)}`)
    } else {
      diags.push(`REPORT_GATE(${spec.id}): PASS exit=0 (${out.slice(0, 160)})`)
    }
  }
  const score = vetoes.length === 0 ? 1.0 : 0.0
  return {
    anchorId: spec.id,
    anchorKind: "report_gate",
    proofClass: vetoes.length === 0 ? "RUNTIME_PROVEN" : "BROKEN",
    hardVetoes: vetoes,
    tensor: makeStratifiedTensor(["REPORT_QUALITY"], [spec.id], [
      { axis: "REPORT_QUALITY", scale: spec.id, value: score, valid: true, source: `report:${spec.id}` }
    ]),
    diagnostics: diags,
    summaryPayload: { reportPath: spec.reportPath, vetoes }
  }
}

function transformHookCwd(spec: typeof HookCwdAnchorSpec.Type): TransformedSignal {
  const vetoes: HardVetoCode[] = []
  const diags: string[] = []
  const cwd = spec.foreignCwd ?? "/tmp"
  if (!hostTransformIo.existsSync(spec.scriptPath)) {
    vetoes.push("HOOK_CWD_DEFECT")
    diags.push(`HOOK_CWD(${spec.id}): hook script missing: ${spec.scriptPath}`)
  } else {
    const isBash = spec.scriptPath.endsWith(".sh")
    const cmd = isBash ? "bash" : "python3"
    const res = hostTransformIo.spawnSyncUtf8(cmd, [spec.scriptPath], {
      input: JSON.stringify(spec.stdinPayload),
      cwd,
      env: { ...process.env, ...(spec.envOverrides ?? {}) },
      timeoutMs: 10_000
    })
    if (res.status !== 0) {
      vetoes.push("HOOK_CWD_DEFECT")
      diags.push(`HOOK_CWD(${spec.id}): crashed from cwd=${cwd} rc=${res.status} stderr=${(res.stderr ?? "").trim().slice(0, 240)}`)
    } else {
      try {
        const parsed = JSON.parse((res.stdout ?? "").trim())
        const actualDec = parsed?.decision
        if (actualDec !== spec.expectedDecision) {
          vetoes.push("HOOK_CWD_DEFECT")
          diags.push(`HOOK_CWD(${spec.id}): decision=${String(actualDec)} != expected=${spec.expectedDecision} from cwd=${cwd}`)
        } else {
          diags.push(`HOOK_CWD(${spec.id}): PASS decision=${actualDec} from cwd=${cwd}`)
        }
      } catch (err) {
        vetoes.push("HOOK_CWD_DEFECT")
        diags.push(`HOOK_CWD(${spec.id}): invalid JSON stdout from cwd=${cwd}: ${String(err)}`)
      }
    }
  }
  const score = vetoes.length === 0 ? 1.0 : 0.0
  return {
    anchorId: spec.id,
    anchorKind: "hook_cwd",
    proofClass: vetoes.length === 0 ? "RUNTIME_PROVEN" : "BROKEN",
    hardVetoes: vetoes,
    tensor: makeStratifiedTensor(["HOOK_CWD_RESILIENCE"], [spec.id], [
      { axis: "HOOK_CWD_RESILIENCE", scale: spec.id, value: score, valid: true, source: `hook_cwd:${spec.id}` }
    ]),
    diagnostics: diags,
    summaryPayload: { scriptPath: spec.scriptPath, cwd, vetoes }
  }
}

export const SingleAnchorSpecSchema = Schema.Union(
  MpseAnchorSpec,
  AfmcAnchorSpec,
  StdoutAnchorSpec,
  SqliteOutcomeAnchorSpec,
  ReportGateAnchorSpec,
  HookCwdAnchorSpec
)

export const CompositeAnchorSpecSchema = Schema.Struct({
  kind: Schema.Literal("composite"),
  id: Schema.String,
  anchors: Schema.NonEmptyArray(SingleAnchorSpecSchema)
})

function makeSchemaMismatchSignal(anchorId: string, anchorKind: GatewayAnchorSpec["kind"], detail: string, rawSpec: unknown): TransformedSignal {
  return {
    anchorId,
    anchorKind,
    proofClass: "BROKEN" as ProofClass,
    hardVetoes: ["SCHEMA_MISMATCH"] as HardVetoCode[],
    tensor: makeStratifiedTensor(["SCHEMA_INTEGRITY"], [anchorId], [
      { axis: "SCHEMA_INTEGRITY", scale: anchorId, value: 0.0, valid: true, source: `anchor:${anchorKind}` }
    ]),
    diagnostics: [detail],
    summaryPayload: { kind: anchorKind, id: anchorId, rawSpec: rawSpec ?? null }
  }
}

function decodeStrictAnchor<A>(
  schema: Schema.Schema<A, any, never>,
  raw: unknown,
  fallbackKind: GatewayAnchorSpec["kind"]
): Either.Either<A, TransformedSignal> {
  const res = Schema.decodeUnknownEither(schema)(raw)
  if (Either.isLeft(res)) {
    const badId = typeof (raw as any)?.id === "string" && (raw as any).id.trim() ? (raw as any).id : "invalid-anchor"
    const msg = ParseResult.TreeFormatter.formatErrorSync(res.left).replace(/\s+/g, " ").slice(0, 360)
    return Either.left(
      makeSchemaMismatchSignal(
        badId,
        fallbackKind,
        `SCHEMA_MISMATCH: invalid '${fallbackKind}' gateway anchor payload (${msg})`,
        raw
      )
    )
  }
  return Either.right(res.right)
}

export const transformGatewayAnchor = (
  spec: GatewayAnchorSpec
): Effect.Effect<TransformedSignal, never> =>
  Effect.sync(() => {
    if (!spec || typeof spec !== "object" || Array.isArray(spec)) {
      return makeSchemaMismatchSignal(
        "invalid-anchor",
        "stdout",
        "SCHEMA_MISMATCH: anchor spec must be a non-null JSON object with a valid `kind`",
        spec
      )
    }
    const rawKind = (spec as any).kind
    const rawId = typeof (spec as any).id === "string" && (spec as any).id.trim() ? (spec as any).id : "invalid-anchor"
    if (rawKind === "composite") {
      const dec = decodeStrictAnchor(CompositeAnchorSpecSchema, spec, "composite")
      if (Either.isLeft(dec)) return dec.left
      const valid = dec.right
      if (!valid.id.trim()) {
        return makeSchemaMismatchSignal(rawId, "composite", "SCHEMA_MISMATCH: composite anchor `id` must be non-empty", spec)
      }
      const subSignals = valid.anchors.map((a) => Effect.runSync(transformGatewayAnchor(a)))
      const allVetoes = [...new Set(subSignals.flatMap((s) => s.hardVetoes))]
      const allCells = subSignals.flatMap((s) => s.tensor.cells)
      const allAxes = [...new Set(allCells.map((c) => c.axis))]
      const allScales = [...new Set(allCells.map((c) => c.scale))]
      const allDiags = subSignals.flatMap((s) => s.diagnostics)
      const proofClass: ProofClass =
        allVetoes.length === 0
          ? "RUNTIME_PROVEN"
          : allVetoes.includes("EXERCISED_EMPTY")
            ? "EXERCISED_EMPTY"
            : allVetoes.includes("TEST_PROVEN_ONLY")
              ? "TEST_PROVEN_ONLY"
              : "BROKEN"
      return {
        anchorId: valid.id,
        anchorKind: "composite",
        proofClass,
        hardVetoes: allVetoes,
        tensor: makeStratifiedTensor(allAxes, allScales, allCells),
        diagnostics: allDiags,
        summaryPayload: {
          subAnchors: subSignals.map((s) => ({
            id: s.anchorId,
            kind: s.anchorKind,
            proofClass: s.proofClass,
            vetoes: s.hardVetoes
          }))
        }
      }
    }
    switch (rawKind) {
      case "mpse": {
        const dec = decodeStrictAnchor(MpseAnchorSpec, spec, "mpse")
        if (Either.isLeft(dec)) return dec.left
        const v = dec.right
        if (!v.id.trim() || v.expr === undefined || v.expected === undefined) {
          return makeSchemaMismatchSignal(rawId, "mpse", "SCHEMA_MISMATCH: mpse anchor requires non-empty `id`, `expr`, and `expected`", spec)
        }
        if (v.tolerance !== undefined && (!Number.isFinite(v.tolerance) || v.tolerance < 0)) {
          return makeSchemaMismatchSignal(v.id, "mpse", `SCHEMA_MISMATCH: mpse tolerance must be finite >= 0 (got ${String(v.tolerance)})`, spec)
        }
        return transformMpse(v)
      }
      case "afmc": {
        const dec = decodeStrictAnchor(AfmcAnchorSpec, spec, "afmc")
        if (Either.isLeft(dec)) return dec.left
        if (!dec.right.id.trim()) {
          return makeSchemaMismatchSignal(rawId, "afmc", "SCHEMA_MISMATCH: afmc anchor `id` must be non-empty", spec)
        }
        return transformAfmc(dec.right)
      }
      case "stdout": {
        const dec = decodeStrictAnchor(StdoutAnchorSpec, spec, "stdout")
        if (Either.isLeft(dec)) return dec.left
        const v = dec.right
        if (!v.id.trim() || !Number.isFinite(v.exitCode)) {
          return makeSchemaMismatchSignal(rawId, "stdout", "SCHEMA_MISMATCH: stdout anchor requires non-empty `id` and finite `exitCode`", spec)
        }
        return transformStdout(v)
      }
      case "sqlite_outcome": {
        const dec = decodeStrictAnchor(SqliteOutcomeAnchorSpec, spec, "sqlite_outcome")
        if (Either.isLeft(dec)) return dec.left
        const v = dec.right
        if (!v.id.trim() || Object.keys(v.requiredMinimums).length === 0) {
          return makeSchemaMismatchSignal(rawId, "sqlite_outcome", "SCHEMA_MISMATCH: sqlite_outcome anchor requires non-empty `id` and non-empty `requiredMinimums`", spec)
        }
        return transformSqliteOutcome(v)
      }
      case "report_gate": {
        const dec = decodeStrictAnchor(ReportGateAnchorSpec, spec, "report_gate")
        if (Either.isLeft(dec)) return dec.left
        const v = dec.right
        if (!v.id.trim() || !v.reportPath.trim()) {
          return makeSchemaMismatchSignal(rawId, "report_gate", "SCHEMA_MISMATCH: report_gate anchor requires non-empty `id` and `reportPath`", spec)
        }
        return transformReportGate(v)
      }
      case "hook_cwd": {
        const dec = decodeStrictAnchor(HookCwdAnchorSpec, spec, "hook_cwd")
        if (Either.isLeft(dec)) return dec.left
        const v = dec.right
        if (!v.id.trim() || !v.scriptPath.trim()) {
          return makeSchemaMismatchSignal(rawId, "hook_cwd", "SCHEMA_MISMATCH: hook_cwd anchor requires non-empty `id` and `scriptPath`", spec)
        }
        return transformHookCwd(v)
      }
      default: {
        const badKind = String(rawKind ?? "missing")
        const badId = String((spec as any)?.id ?? "unknown-anchor")
        return makeSchemaMismatchSignal(
          badId,
          "stdout",
          `SCHEMA_MISMATCH: unsupported gateway anchor kind '${badKind}' (expected mpse|afmc|stdout|sqlite_outcome|report_gate|hook_cwd|composite)`,
          { kind: badKind, id: badId }
        )
      }
    }
  })
