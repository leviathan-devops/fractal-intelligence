import { Effect, Clock, Context } from "effect"
import * as Fs from "node:fs"
import * as Path from "node:path"
import Database from "better-sqlite3"
import { decodeDoc, validateDoc } from "../core/schema"
import { checkUnbracketed } from "../core/compiler"
import { buildGraph } from "../core/graph"
import { JESL_TOKENS } from "../core/errors"
import { verifyChain } from "../core/journal"
import { runProgram, type RunContext, type NodeHandle } from "../core/executor"
import { HttpLive, Shell } from "../core/caps"
import { getRegisteredImplSync } from "../core/registry"
// Importing nodes/index triggers every node module's replaceStubSync registration —
// the registry is the SINGLE SOURCE OF TRUTH for kind→impl resolution. The CLI must
// resolve handles from the registry, never from a local kind map: a forked map is the
// mock-split defect (real impls on the test path, silent PASS-stubs on the live path).
import "../nodes/index"
import { helpText, type ParsedArgs } from "./args"
import { diagnose as diagnoseCard } from "../sdk/lsp"
import { transformGatewayAnchor, type GatewayAnchorSpec } from "../core/input-transformer"
import { evaluateDecisionMatrix } from "../core/fta-tensor"
import { callSystemOne8090, type SystemOneCardConfig } from "../nodes/systemone-8090"

export interface HandlerResult {
  code: number
  stdout: string
  stderr: string
}

function formatJeslError(e: any): string {
  const code = e?.code ?? e?.message ?? String(e)
  const node = e?.node ?? "workflow"
  const field = e?.field ?? ""
  const actual = e?.actual ?? ""
  const remedy = e?.remedy ?? ""
  return `${code} node=${node} field=${field} actual=${actual} remedy=${remedy}`
}

async function readJsonFile(p: string): Promise<unknown> {
  const txt = p === "-"
    ? Fs.readFileSync(0, "utf-8")
    : await Fs.promises.readFile(p, "utf-8")
  return JSON.parse(txt)
}

interface JeslRunAuditRow {
  command: string
  docPath?: string
  runId?: string
  verdict: string
  exitCode: number
  journalTail?: string
  detail?: unknown
}

function persistRunAuditRow(dbPath: string | undefined, row: JeslRunAuditRow): void {
  const target = (dbPath ?? process.env["JESL_RUNS_DB"] ?? "").trim()
  if (!target) return
  Fs.mkdirSync(Path.dirname(Path.resolve(target)), { recursive: true })
  const db = new Database(target)
  try {
    // H2 strict SQLite pragma order: busy_timeout -> WAL -> quick_check
    db.pragma("busy_timeout = 15000")
    db.pragma("journal_mode = WAL")
    const qc = db.pragma("quick_check", { simple: true })
    if (qc !== "ok") {
      throw new Error(`JESL_SQLITE_QUICK_CHECK_FAILED: ${String(qc)} (${target})`)
    }
    db.exec(`
      CREATE TABLE IF NOT EXISTS jesl_runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts INTEGER NOT NULL,
        command TEXT NOT NULL,
        doc_path TEXT,
        run_id TEXT,
        verdict TEXT NOT NULL,
        exit_code INTEGER NOT NULL,
        journal_tail TEXT,
        detail_json TEXT
      )
    `)
    db.prepare(
      `INSERT INTO jesl_runs (ts, command, doc_path, run_id, verdict, exit_code, journal_tail, detail_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      Date.now(),
      row.command,
      row.docPath ?? null,
      row.runId ?? null,
      row.verdict,
      row.exitCode,
      row.journalTail ?? null,
      row.detail !== undefined ? JSON.stringify(row.detail) : null
    )
  } finally {
    db.close()
  }
}

function isKnownKindSync(kind: string): boolean {
  return getRegisteredImplSync(kind) !== undefined
}

function buildNodeHandles(doc: any): { handles: Record<string, NodeHandle>, capsRequirements: Record<string, string[]>, boundCapsFor: (driver: string) => Set<string> } {
  const handles: Record<string, NodeHandle> = {}
  const capsReq: Record<string, string[]> = {}
  for (const n of doc.nodes) {
    const impl = getRegisteredImplSync(n.type)
    if (!impl) {
      // Unknown kind reaching handle-build = the schema validator's known-set drifted from
      // the registry. LOUD fail with the frozen token — a silent PASS-stub here is a lie.
      const err: any = new Error(JESL_TOKENS.UNKNOWN_NODE)
      err.code = JESL_TOKENS.UNKNOWN_NODE
      err.node = n.id
      err.field = "type"
      err.actual = n.type
      err.remedy = "use a kind from core/registry.ts ALL_KINDS"
      throw err
    }
    handles[n.id] = impl as unknown as NodeHandle
    capsReq[n.id] = (impl.requiredCaps ?? []) as string[]
  }
  const boundCapsFor = (driver: string): Set<string> => {
    if (driver === "opencode") return new Set(["Shell", "Fs", "Http", "Journal", "ToolClient", "Subagent", "Llm", "Clock", "EmitCap", "mpse:calibrate"])
    if (driver === "cli") return new Set(["Shell", "Fs", "Http", "Journal"])
    if (driver === "test") return new Set(["Shell", "Fs", "Http", "Journal"])
    return new Set(["Shell", "Fs", "Http", "Journal"])
  }
  return { handles, capsRequirements: capsReq, boundCapsFor }
}

function buildRunContext(doc: any, vars: Record<string, unknown>, driver: string): RunContext {
  const { handles, capsRequirements, boundCapsFor } = buildNodeHandles(doc)
  const runId = `wf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  return {
    runId,
    doc,
    caps: Context.empty() as any,
    clock: Clock as any,
    budget: { startedAt: Date.now(), deadlineMs: 600000, maxNodesFiring: 15 },
    vars,
    nodeHandles: handles as any,
    boundCaps: boundCapsFor(driver) as any,
    capsRequirements: capsRequirements as any,
  } as unknown as RunContext
}

export function handleValidate(parsed: ParsedArgs): Effect.Effect<HandlerResult> {
  return Effect.gen(function* () {
    if (!parsed.docPath) {
      return { code: 2, stdout: "", stderr: `${JESL_TOKENS.UNKNOWN_NODE} node=workflow field=docPath actual=missing remedy=provide a doc path` }
    }
    const docPath = parsed.docPath!
    let raw: unknown
    try {
      raw = yield* Effect.tryPromise({ try: () => readJsonFile(docPath), catch: (e: any) => e })
    } catch (e: any) {
      const msg = e?.message ?? String(e)
      return { code: 2, stdout: "", stderr: `${JESL_TOKENS.UNKNOWN_NODE} node=workflow field=file actual=${msg} remedy=check file exists` }
    }
    const docEff = decodeDoc(raw).pipe(Effect.either)
    const docRes: any = yield* docEff
    if (docRes._tag === "Left") {
      const err: any = docRes.left
      const token = err?.code ?? JESL_TOKENS.UNKNOWN_NODE
      return { code: 2, stdout: "", stderr: formatJeslError(err) + "\n" + token }
    }
    const doc: any = docRes.right ?? docRes.value ?? docRes
    const actualDoc = docRes.right ? docRes.right : (docRes.value ?? doc)
    const vEff = validateDoc(actualDoc, isKnownKindSync).pipe(Effect.either)
    const vRes: any = yield* vEff
    if (vRes._tag === "Left") {
      const err: any = vRes.left
      const token = err?.code ?? JESL_TOKENS.UNKNOWN_NODE
      return { code: 2, stdout: "", stderr: formatJeslError(err) + "\n" + token }
    }
    const gRes: any = yield* buildGraph(actualDoc).pipe(Effect.either)
    if (gRes._tag === "Left") {
      const err: any = gRes.left
      const token = err?.code ?? JESL_TOKENS.CYCLE
      return { code: 2, stdout: "", stderr: formatJeslError(err) + "\n" + token }
    }
    const unbracketed = checkUnbracketed(actualDoc)
    if (unbracketed) {
      persistRunAuditRow(parsed.dbPath, { command: "validate", docPath, verdict: "FAIL", exitCode: 2, detail: { token: JESL_TOKENS.UNBRACKETED_GENERATION } })
      return { code: 2, stdout: "", stderr: formatJeslError(unbracketed) + "\n" + JESL_TOKENS.UNBRACKETED_GENERATION }
    }
    persistRunAuditRow(parsed.dbPath, { command: "validate", docPath, verdict: "PASS", exitCode: 0, detail: { nodes: actualDoc.nodes.length, edges: actualDoc.edges.length } })
    return { code: 0, stdout: "ok\n", stderr: "" }
  }).pipe(Effect.catchAllDefect((e: any) => Effect.succeed({ code: 2, stdout: "", stderr: formatJeslError(e) }))) as Effect.Effect<HandlerResult>
}

export function handleRun(parsed: ParsedArgs): Effect.Effect<HandlerResult> {
  return Effect.gen(function* () {
    if (!parsed.docPath) {
      return { code: 2, stdout: "", stderr: `${JESL_TOKENS.UNKNOWN_NODE} node=workflow field=docPath actual=missing remedy=provide doc path` }
    }
    const docPath = parsed.docPath!
    let raw: unknown
    try {
      raw = yield* Effect.tryPromise({ try: () => readJsonFile(docPath), catch: (e: any) => e })
    } catch (e: any) {
      const msg = e?.message ?? String(e)
      return { code: 2, stdout: "", stderr: `${JESL_TOKENS.UNKNOWN_NODE} node=workflow field=file actual=${msg} remedy=check file exists` }
    }
    const docRes: any = yield* decodeDoc(raw).pipe(Effect.either)
    if (docRes._tag === "Left") {
      const err: any = docRes.left
      return { code: 2, stdout: "", stderr: formatJeslError(err) + "\n" + (err?.code ?? "") }
    }
    const doc: any = docRes.right ?? docRes.value ?? docRes
    const actualDoc: any = docRes.right ? docRes.right : (docRes.value ?? doc)
    const vRes: any = yield* validateDoc(actualDoc, isKnownKindSync).pipe(Effect.either)
    if (vRes._tag === "Left") {
      const err: any = vRes.left
      return { code: 2, stdout: "", stderr: formatJeslError(err) + "\n" + (err?.code ?? "") }
    }
    const unbracketed = checkUnbracketed(actualDoc)
    if (unbracketed) {
      return { code: 2, stdout: "", stderr: formatJeslError(unbracketed) + "\n" + JESL_TOKENS.UNBRACKETED_GENERATION }
    }
    let vars: Record<string, unknown> = {}
    if (actualDoc.vars && typeof actualDoc.vars === "object") {
      vars = { ...vars, ...(actualDoc.vars as Record<string, unknown>) }
    }
    if (parsed.varsPath) {
      try {
        const vraw: any = yield* Effect.tryPromise({ try: () => readJsonFile(parsed.varsPath!), catch: (e: any) => e })
        if (vraw && typeof vraw === "object" && !Array.isArray(vraw)) {
          vars = { ...vars, ...(vraw as Record<string, unknown>) }
        } else {
          vars = { ...vars, value: vraw }
        }
      } catch (e: any) {
        const msg = e?.message ?? String(e)
        return { code: 2, stdout: "", stderr: `${JESL_TOKENS.UNKNOWN_NODE} node=workflow field=vars actual=${msg} remedy=check vars file` }
      }
    }
    const driver = parsed.driver ?? "cli"
    const ctx = buildRunContext(actualDoc, vars, driver)
    const runEff = runProgram(actualDoc, ctx).pipe(Effect.either)
    let driverLayer: any = Context.empty()
    if (driver === "cli") {
      const cliMod: any = yield* Effect.tryPromise({ try: async () => await import("../drivers/cli-live"), catch: (e) => e })
      if (!cliMod || !cliMod.CliLive) {
        return { code: 2, stdout: "", stderr: `${JESL_TOKENS.CAP_UNBOUND} node=driver field=CliLive actual=missing remedy=ensure drivers/cli-live exports CliLive` }
      }
      driverLayer = cliMod.CliLive
    } else if (driver === "test") {
      const capsMod: any = yield* Effect.tryPromise({ try: async () => await import("../core/caps"), catch: (e) => e })
      if (!capsMod || !capsMod.InMemoryLive) {
        return { code: 2, stdout: "", stderr: `${JESL_TOKENS.CAP_UNBOUND} node=driver field=InMemoryLive actual=missing remedy=ensure core/caps exports InMemoryLive` }
      }
      driverLayer = capsMod.InMemoryLive
    }
    const runRes: any = yield* runEff.pipe(Effect.provide(driverLayer))
    if (runRes._tag === "Left") {
      const err: any = runRes.left
      const token = err?.code ?? ""
      const isCapUnbound = String(token).includes("CAP-UNBOUND") || String(err?.message ?? "").includes("CAP-UNBOUND")
      if (isCapUnbound || token === JESL_TOKENS.CAP_UNBOUND) {
        return { code: 2, stdout: "", stderr: formatJeslError(err) + "\n" + JESL_TOKENS.CAP_UNBOUND }
      }
      const isJesl = typeof token === "string" && token.startsWith("[JESL")
      if (isJesl) {
        return { code: 2, stdout: "", stderr: formatJeslError(err) + "\n" + token }
      }
      return { code: 1, stdout: JSON.stringify({ verdict: "FAIL", error: formatJeslError(err), rows: [] }), stderr: formatJeslError(err) }
    }
    const summary: any = runRes._tag === "Right" ? runRes.right : (runRes as any).value ?? runRes
    const verdict = (() => {
      const vals = Object.values(summary.results ?? {}) as any[]
      if (vals.length < actualDoc.nodes.length) return "FAIL"
      if (vals.some((r: any) => r.verdict === "FAIL")) return "FAIL"
      if (vals.some((r: any) => r.verdict === "READY_FALSE")) return "READY_FALSE"
      if (vals.some((r: any) => r.verdict === "INCONCLUSIVE")) return "INCONCLUSIVE"
      return "PASS"
    })()
    const out = {
      verdict,
      results: summary.results,
      batches: summary.batches,
      rows: summary.rows,
      journal: summary.rows
    }
    const stdout = JSON.stringify(out, null, 2)
    const rowsArr = Array.isArray(summary.rows) ? summary.rows : []
    const tail = rowsArr.length > 0 ? String(rowsArr[rowsArr.length - 1]?.self ?? "") : undefined
    const exitCode = verdict !== "PASS" ? 1 : 0
    persistRunAuditRow(parsed.dbPath, { command: "run", docPath, runId: ctx.runId, verdict, exitCode, journalTail: tail, detail: { nodes: actualDoc.nodes.length, rows: rowsArr.length } })
    if (verdict !== "PASS") return { code: 1, stdout, stderr: "" }
    return { code: 0, stdout, stderr: "" }
  }).pipe(Effect.catchAllDefect((e: any) => {
    const token = e?.code ?? ""
    if (typeof token === "string" && token.startsWith("[JESL")) {
      const isCap = token === JESL_TOKENS.CAP_UNBOUND
      return Effect.succeed({ code: isCap ? 2 : 2, stdout: "", stderr: formatJeslError(e) + "\n" + token })
    }
    return Effect.succeed({ code: 2, stdout: "", stderr: formatJeslError(e) + "\n" + (token ?? "") })
  })) as Effect.Effect<HandlerResult>
}

export function handleDiagnose(parsed: ParsedArgs): Effect.Effect<HandlerResult> {
  return Effect.gen(function* () {
    if (!parsed.docPath) {
      return { code: 2, stdout: "", stderr: "error: missing doc path — usage: jesl diagnose <doc.json>" }
    }
    let txt: string
    try {
      txt = yield* Effect.tryPromise({ try: () => Fs.promises.readFile(parsed.docPath!, "utf-8"), catch: (e: any) => e })
    } catch (e: any) {
      const msg = e?.message ?? String(e)
      return { code: 2, stdout: "", stderr: `error: cannot read ${parsed.docPath}: ${msg}` }
    }
    const diags = diagnoseCard(txt)
    const esc = (s: unknown) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ")
    const lines = [
      "| severity | code | node | field | message | expected | actual | remedy |",
      "|---|---|---|---|---|---|---|---|"
    ]
    for (const d of diags) {
      lines.push(`| ${esc(d.severity)} | ${esc(d.code)} | ${esc(d.node)} | ${esc(d.field)} | ${esc(d.message)} | ${esc(d.expected)} | ${esc(d.actual)} | ${esc(d.remedy)} |`)
    }
    if (diags.length === 0) lines.push("| — | — | — | — | 0 diagnostics | — | — | — |")
    const hasError = diags.some((d) => d.severity === "Error" || String(d.severity).toLowerCase() === "error")
    return { code: hasError ? 1 : 0, stdout: lines.join("\n") + "\n", stderr: "" }
  }).pipe(Effect.catchAllDefect((e: any) => Effect.succeed({ code: 2, stdout: "", stderr: formatJeslError(e) }))) as Effect.Effect<HandlerResult>
}

export function handleReplay(parsed: ParsedArgs): Effect.Effect<HandlerResult> {
  return Effect.gen(function* () {
    const p = parsed.journalPath
    if (!p) return { code: 2, stdout: "", stderr: `${JESL_TOKENS.UNKNOWN_NODE} node=journal field=path actual=missing remedy=provide journal file` }
    let txt: string
    try {
      txt = yield* Effect.tryPromise({ try: () => Fs.promises.readFile(p, "utf-8"), catch: (e: any) => e })
    } catch (e: any) {
      const msg = e?.message ?? String(e)
      return { code: 2, stdout: "", stderr: `${JESL_TOKENS.UNKNOWN_NODE} node=journal field=file actual=${msg} remedy=check file` }
    }
    let rows: any[]
    try {
      const parsedJson = JSON.parse(txt)
      if (Array.isArray(parsedJson)) rows = parsedJson
      else if (parsedJson && Array.isArray(parsedJson.rows)) rows = parsedJson.rows
      else if (parsedJson && Array.isArray(parsedJson.journal)) rows = parsedJson.journal
      else rows = [parsedJson]
    } catch (e: any) {
      return { code: 2, stdout: "", stderr: `${JESL_TOKENS.UNKNOWN_NODE} node=journal field=parse actual=${e?.message ?? String(e)} remedy=valid JSON` }
    }
    const verified = verifyChain(rows as any)
    const verdict = (() => {
      const verdictRows = rows.filter((r: any) => r.verdict)
      if (verdictRows.length === 0) return "PASS"
      if (verdictRows.some((r: any) => r.verdict === "FAIL")) return "FAIL"
      if (verdictRows.some((r: any) => r.verdict === "READY_FALSE")) return "READY_FALSE"
      if (verdictRows.some((r: any) => r.verdict === "INCONCLUSIVE")) return "INCONCLUSIVE"
      return "PASS"
    })()
    const out = { verdict, verified, rows, count: rows.length }
    // Law 7 loud-fail: a replay of an unverifiable chain is a FAILURE signal — exit non-zero, never a silent zero.
    return { code: verified ? 0 : 1, stdout: JSON.stringify(out, null, 2), stderr: verified ? "" : "chain invalid" }
  }).pipe(Effect.catchAllDefect((e: any) => Effect.succeed({ code: 2, stdout: "", stderr: formatJeslError(e) }))) as Effect.Effect<HandlerResult>
}

export function handleFtaEval(parsed: ParsedArgs): Effect.Effect<HandlerResult> {
  return Effect.gen(function* () {
    const p = parsed.docPath
    if (!p) {
      return { code: 2, stdout: "", stderr: "error: missing spec path — usage: jesl fta-eval <spec.json>" }
    }
    let raw: any
    try {
      raw = yield* Effect.tryPromise({ try: () => readJsonFile(p), catch: (e: any) => e })
    } catch (e: any) {
      return { code: 2, stdout: "", stderr: `FTA_SPEC_PARSE_ERROR: ${e?.message ?? String(e)}` }
    }
    const anchor: GatewayAnchorSpec = raw.anchor ?? raw
    const transformed = yield* transformGatewayAnchor(anchor)
    let semanticRes: any = null
    if (transformed.hardVetoes.length === 0 && raw.systemOneCard) {
      const card = raw.systemOneCard as SystemOneCardConfig
      const stateText = String(raw.state ?? JSON.stringify(transformed.summaryPayload))
      const semEither = yield* Effect.either(
        callSystemOne8090(card, stateText).pipe(Effect.provide(HttpLive))
      )
      semanticRes =
        semEither._tag === "Right"
          ? semEither.right
          : {
              ok: false,
              cardId: card?.id ?? "unknown",
              verdict: "SYSTEM_ONE_UNAVAILABLE",
              weakestScore: Number.NaN,
              weakestClause: "",
              clauseScores: {},
              error: `SYSTEM_ONE_UNAVAILABLE: ${String(semEither.left)}`
            }
    }
    const semanticFailed = semanticRes !== null && semanticRes.ok === false
    const semanticScore =
      semanticRes !== null && semanticRes.ok === true && typeof semanticRes.weakestScore === "number" && Number.isFinite(semanticRes.weakestScore)
        ? semanticRes.weakestScore
        : undefined
    const decision = evaluateDecisionMatrix({
      proofClass: transformed.proofClass,
      hardVetoes: transformed.hardVetoes,
      tensor: transformed.tensor,
      semanticScore,
      semanticFloor: raw.semanticFloor,
      denyCeiling: raw.denyCeiling
    })
    const finalOk = decision.action === "ALLOW" && !semanticFailed
    const finalAction = semanticFailed && decision.action === "ALLOW" ? "ESCALATE" : decision.action
    const finalReason = semanticFailed ? (semanticRes.error ?? "SYSTEM_ONE_UNAVAILABLE") : decision.reason
    const out = {
      ok: finalOk,
      action: finalAction,
      score: Number.isFinite(decision.score) ? decision.score : "-Infinity",
      proofClass: transformed.proofClass,
      hardVetoes: decision.codes,
      reason: finalReason,
      diagnostics: semanticFailed ? [...transformed.diagnostics, String(semanticRes.error ?? "SYSTEM_ONE_UNAVAILABLE")] : transformed.diagnostics,
      tensor: transformed.tensor,
      systemOne8090: semanticRes
    }
    const exitCode = finalOk ? 0 : 1
    persistRunAuditRow(parsed.dbPath, { command: "fta-eval", docPath: p, verdict: finalAction, exitCode, detail: { proofClass: transformed.proofClass, hardVetoes: decision.codes, score: out.score } })
    return { code: exitCode, stdout: JSON.stringify(out, null, 2), stderr: "" }
  }).pipe(Effect.catchAllDefect((e: any) => Effect.succeed({ code: 2, stdout: "", stderr: formatJeslError(e) }))) as Effect.Effect<HandlerResult>
}

export function dispatch(parsed: ParsedArgs): Effect.Effect<HandlerResult> {
  switch (parsed.command) {
    case "run": return handleRun(parsed)
    case "fta-eval": return handleFtaEval(parsed)
    case "validate": return handleValidate(parsed)
    case "diagnose": return handleDiagnose(parsed)
    case "replay": return handleReplay(parsed)
    case "help": return Effect.succeed({ code: 0, stdout: helpText(), stderr: "" })
    default: return Effect.succeed({ code: 0, stdout: helpText(), stderr: "" })
  }
}
