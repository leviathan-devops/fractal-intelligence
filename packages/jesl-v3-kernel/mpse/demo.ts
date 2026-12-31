import * as Fs from "node:fs"
import * as Path from "node:path"
import { Effect } from "effect"
import { decodeDoc, validateDoc } from "../core/schema"
import type { WorkflowDoc } from "../core/schema"
import { getRegisteredImplSync } from "../core/registry"
import "../nodes/index"
import { compileOracle as compileCanonicalOracle, type RuleCard as CanonicalRuleCard, type OracleRule as CanonicalOracleRule } from "./oracle"
import { calibrate as canonicalCalibrate, type CalibrationRow } from "./calibrate"
import { emitKernelProto as canonicalEmitKernelProto } from "./kernel-emit"
import { emitStubs as canonicalEmitStubs } from "./stub-emit"

export interface MpseCard {
  readonly id: string
  readonly kind: string
  readonly nodeType?: string
  readonly math: string
  readonly expr: unknown
  readonly expected: unknown
  readonly oracleKey?: string
  readonly bornOff: boolean
  readonly actual?: unknown
}

export interface OracleRule {
  readonly cardId: string
  readonly oracleKey: string
  readonly expected: unknown
  readonly computed: unknown
  readonly provenance: { source: string; line: number; quote: string }
}

export interface CalibrateRow {
  readonly nodeId: string
  readonly ruleId: string
  readonly expected: unknown
  readonly actual: unknown
  readonly status: "PASS" | "EXCLUDED" | "FAIL" | "CONTRADICTED" | "UNVERIFIABLE"
  readonly reason: string
}

export interface CalibrateReport {
  readonly pass: number
  readonly excluded: number
  readonly fail: number
  readonly rows: ReadonlyArray<CalibrateRow>
  readonly pendingParallel: ReadonlyArray<string>
}

export interface KernelProto {
  readonly nodeId: string
  readonly workflow: unknown
  readonly activity: string
}

export interface DemoResult {
  readonly cards: ReadonlyArray<MpseCard>
  readonly registry: Record<string, OracleRule>
  readonly report: CalibrateReport
  readonly kernel: Record<string, KernelProto>
  readonly stubs: Record<string, string>
  readonly doc: WorkflowDoc
}

function isKnownKindSync(kind: string): boolean {
  return getRegisteredImplSync(kind) !== undefined
}

function detectPendingParallel(baseDir: string): string[] {
  const pending: string[] = []
  const candidates: Array<[string, string]> = [
    [Path.join(baseDir, "mpse/parser.ts"), "mpse/parser.ts (parseMathExpr, compileDoc)"],
    [Path.join(baseDir, "mpse/rule-cards.ts"), "mpse/rule-cards.ts (compileRule)"],
    [Path.join(baseDir, "mpse/oracle.ts"), "mpse/oracle.ts (compileOracle, discharge)"],
    [Path.join(baseDir, "mpse/calibrate.ts"), "mpse/calibrate.ts (calibrate)"],
    [Path.join(baseDir, "mpse/kernel-emit.ts"), "mpse/kernel-emit.ts (emitKernelProto)"],
    [Path.join(baseDir, "mpse/stub-emit.ts"), "mpse/stub-emit.ts (emitStubs)"],
  ]
  for (const [p, label] of candidates) {
    if (!Fs.existsSync(p)) pending.push(`PENDING-PARALLEL: ${label} absent — canonical module missing`)
  }
  return pending
}

export function compileDoc(doc: WorkflowDoc): MpseCard[] {
  const cards: MpseCard[] = []
  for (const n of doc.nodes) {
    const cfg = (n.config ?? {}) as any
    if (cfg.expr !== undefined && cfg.expr !== null) {
      cards.push({
        id: n.id,
        kind: (cfg.kind as string) ?? n.type,
        nodeType: n.type,
        math: String(cfg.math ?? ""),
        expr: cfg.expr,
        expected: cfg.expected,
        oracleKey: cfg.oracle as string | undefined,
        bornOff: Boolean(cfg.bornOff),
        ...(cfg.actual !== undefined ? { actual: cfg.actual } : {})
      })
    }
  }
  return cards
}

export function compileOracle(cards: ReadonlyArray<MpseCard>, docName: string): Record<string, OracleRule> {
  const ruleCards: CanonicalRuleCard[] = cards.map((c) => ({
    id: c.id,
    expr: c.expr,
    expected: c.expected,
    kind: c.kind,
    math: c.math,
    oracleKey: c.oracleKey ?? `OR-${c.id}`,
    bornOff: c.bornOff
  }))
  const reg = compileCanonicalOracle(ruleCards, docName)
  const out: Record<string, OracleRule> = {}
  for (const [k, r] of reg.rules.entries()) {
    out[k] = {
      cardId: r.cardId,
      oracleKey: r.oracleKey,
      expected: r.expected,
      computed: r.computed,
      provenance: r.provenance
    }
  }
  return out
}

function toCalibrateRows(rows: ReadonlyArray<CalibrationRow>): CalibrateRow[] {
  return rows.map((r) => ({
    nodeId: r.sampleId,
    ruleId: r.ruleId,
    expected: r.expected,
    actual: r.actual,
    status: r.status,
    reason: r.reason ?? ""
  }))
}

export function calibrate(cards: ReadonlyArray<MpseCard>, registry: Record<string, OracleRule>): CalibrateReport {
  const report = canonicalCalibrate(cards as unknown as ReadonlyArray<Record<string, unknown>>, registry)
  return {
    pass: report.pass,
    excluded: report.excluded,
    fail: report.fail,
    rows: toCalibrateRows(report.rows),
    pendingParallel: report.pendingParallel
  }
}

export function emitKernelProto(cards: ReadonlyArray<MpseCard>, registry?: Record<string, OracleRule>): Record<string, KernelProto> {
  const canonical = canonicalEmitKernelProto(
    cards as unknown as ReadonlyArray<Record<string, unknown>>,
    registry as Record<string, CanonicalOracleRule> | undefined
  ) as Record<string, { nodeId: string; workflow: unknown; activitySkeleton: string }>
  const out: Record<string, KernelProto> = {}
  for (const [k, v] of Object.entries(canonical)) {
    out[k] = {
      nodeId: v.nodeId,
      workflow: v.workflow,
      activity: v.activitySkeleton
    }
  }
  return out
}

function resolveDocPath(inputPath: string): string {
  if (Path.isAbsolute(inputPath)) return inputPath
  const cwdGuess = process.cwd()
  const a = Path.resolve(cwdGuess, inputPath)
  if (Fs.existsSync(a)) return a
  const b = Path.resolve(Path.dirname(new URL(import.meta.url).pathname), "..", inputPath)
  if (Fs.existsSync(b)) return b
  return a
}

export function runDemoSync(docPath: string): DemoResult {
  const resolved = resolveDocPath(docPath)
  const raw = JSON.parse(Fs.readFileSync(resolved, "utf-8"))
  const doc = Effect.runSync(decodeDoc(raw) as any) as WorkflowDoc
  const v = Effect.runSync(Effect.either(validateDoc(doc, isKnownKindSync)) as any) as any
  if (v._tag === "Left") throw v.left
  const baseDir = Path.resolve(Path.dirname(resolved), "..")
  const pending = detectPendingParallel(baseDir)
  const cards = compileDoc(doc)
  const registry = compileOracle(cards, doc.meta.name)
  const cal = calibrate(cards, registry)
  const kernel = emitKernelProto(cards, registry)
  const stubs = canonicalEmitStubs(
    cards as unknown as ReadonlyArray<Record<string, unknown>>,
    registry as Record<string, CanonicalOracleRule>
  ) as Record<string, string>
  return {
    cards,
    registry,
    report: { pass: cal.pass, excluded: cal.excluded, fail: cal.fail, rows: cal.rows, pendingParallel: pending },
    kernel,
    stubs,
    doc
  }
}

export async function runDemo(docPath: string): Promise<DemoResult> {
  return runDemoSync(docPath)
}

export function emitStubs(cards: ReadonlyArray<MpseCard>, registry?: Record<string, OracleRule>): Record<string, string> {
  return canonicalEmitStubs(
    cards as unknown as ReadonlyArray<Record<string, unknown>>,
    registry as Record<string, CanonicalOracleRule> | undefined
  ) as Record<string, string>
}
