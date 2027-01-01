import { discharge as oracleDischarge, type OracleRegistry, type OracleRule, type DischargeResult } from "./oracle"

export interface Sample {
  readonly id?: string
  readonly ruleId: string
  readonly actual: unknown
  readonly bornOff?: boolean
  readonly exclusion?: boolean
  readonly kind?: string
  readonly isExclusion?: boolean
}

export interface CalibrationRow {
  readonly sampleId: string
  readonly ruleId: string
  readonly actual: unknown
  readonly expected?: unknown
  readonly status: "PASS" | "FAIL" | "CONTRADICTED" | "UNVERIFIABLE" | "EXCLUDED"
  readonly reason?: string
}

export interface CalibrationReport {
  readonly pass: number
  readonly contradict: number
  readonly unverifiable: number
  readonly excluded: number
  readonly fail: number
  readonly total: number
  readonly rows: ReadonlyArray<CalibrationRow>
  readonly excludedCount: number
  readonly pendingParallel: ReadonlyArray<string>
}

function isRegistryLike(v: unknown): boolean {
  return v !== null && typeof v === "object" && (v as Record<string, unknown>)["rules"] instanceof Map
}

function toSamplesArray(samples: ReadonlyArray<Sample>): ReadonlyArray<Sample> {
  return samples
}

function makeDelegatingRegistry(map: Map<string, unknown>): OracleRegistry {
  const ruleMap = new Map<string, OracleRule>()
  for (const [k, v] of map.entries()) {
    if (v && typeof v === "object") {
      const r = v as Record<string, unknown>
      ruleMap.set(k, {
        cardId: String(r["cardId"] ?? r["id"] ?? k),
        oracleKey: String(r["oracleKey"] ?? k),
        expected: r["expected"],
        expr: r["expr"],
        tolerance: typeof r["tolerance"] === "number" ? r["tolerance"] : undefined,
        severity: typeof r["severity"] === "string" ? r["severity"] : undefined,
        provenance: (r["provenance"] as OracleRule["provenance"]) ?? { source: "calibrate", line: 1, quote: k },
        computed: r["computed"]
      })
    }
  }
  const wrapper: OracleRegistry = {
    rules: ruleMap,
    appendOnly: true,
    get: (id: string) => ruleMap.get(id),
    has: (id: string) => ruleMap.has(id),
    size: () => ruleMap.size,
    discharge: (id: string, actual: unknown) => oracleDischarge(wrapper, id, actual)
  }
  return wrapper
}

function normalizeRegistry(reg: unknown): OracleRegistry | null {
  if (isRegistryLike(reg)) return reg as OracleRegistry
  if (reg !== null && typeof reg === "object" && !(reg instanceof Map)) {
    const rec = reg as Record<string, unknown>
    const maybeMap = rec["rules"] ?? rec
    if (maybeMap instanceof Map) return makeDelegatingRegistry(maybeMap as Map<string, unknown>)
    if (typeof rec === "object" && !Array.isArray(rec)) {
      const m = new Map<string, unknown>()
      for (const [k, v] of Object.entries(rec)) m.set(k, v as unknown)
      return makeDelegatingRegistry(m)
    }
  }
  return null
}

function dischargeViaRegistry(registry: OracleRegistry, ruleId: string, actual: unknown): DischargeResult {
  if (typeof registry.discharge !== "function") {
    throw new Error(`calibrate: registry missing discharge() method for rule ${ruleId}`)
  }
  return registry.discharge(ruleId, actual)
}

export function calibrate(registryOrCards: unknown, samplesOrRegistry: unknown): CalibrationReport {
  const maybeRegistryFirst = normalizeRegistry(registryOrCards)
  const maybeRegistrySecond = normalizeRegistry(samplesOrRegistry)

  if (Array.isArray(registryOrCards) && samplesOrRegistry !== null && typeof samplesOrRegistry === "object" && !Array.isArray(samplesOrRegistry)) {
    const cards = registryOrCards as ReadonlyArray<Record<string, unknown>>
    const regRecord = samplesOrRegistry as Record<string, unknown>
    const rows: CalibrationRow[] = []
    for (const c of cards) {
      const id = String(c["id"] ?? c["cardId"] ?? "")
      const key = String(c["oracleKey"] ?? c["oracle"] ?? `OR-${id}`)
      const rule = (regRecord[key] ?? regRecord[id]) as Record<string, unknown> | undefined
      if (!rule) continue
      const expected = rule["expected"]
      const bornOff = Boolean(c["bornOff"])
      const actual = (bornOff && (c as Record<string, unknown>)["actual"] !== undefined)
        ? (c as Record<string, unknown>)["actual"]
        : rule["computed"]
      let status: CalibrationRow["status"]
      let reason: string
      if (actual === undefined && !bornOff) {
        status = "UNVERIFIABLE"
        reason = "missing computed value — tautological fallback to expected forbidden"
      } else if (expected !== undefined && Object.is(expected, actual)) {
        status = "PASS"
        reason = "computed equals expected — hand-verified integer math"
      } else if (bornOff) {
        status = "EXCLUDED"
        reason = "D17 EXCLUDED_BORN_OFF — born-off exclusion intentionally wrong, not FAIL"
      } else {
        status = "FAIL"
        reason = "mismatch without bornOff flag"
      }
      rows.push({ sampleId: id, ruleId: key, expected, actual, status, reason })
    }
    const pass = rows.filter(r => r.status === "PASS").length
    const excluded = rows.filter(r => r.status === "EXCLUDED").length
    const fail = rows.filter(r => r.status === "FAIL").length
    const unverifiable = rows.filter(r => r.status === "UNVERIFIABLE").length
    const contradict = fail
    return { pass, contradict, unverifiable, excluded, fail, total: rows.length, rows, excludedCount: excluded, pendingParallel: [] }
  }

  const registry = maybeRegistryFirst
  const samples = toSamplesArray(samplesOrRegistry as ReadonlyArray<Sample>)

  if (!registry || !Array.isArray(samples)) {
    throw new Error("calibrate: invalid arguments — expected (registry, samples[]) or (cards[], registryRecord)")
  }

  const rows: CalibrationRow[] = []
  let pass = 0
  let contradict = 0
  let unverifiable = 0
  let excluded = 0

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i] as Sample
    const ruleId = s.ruleId
    const actual = s.actual
    const bornOff = s.bornOff === true
    const isBornOffExclusion = bornOff
    if (isBornOffExclusion) {
      excluded++
      rows.push({ sampleId: s.id ?? `${ruleId}#${i}`, ruleId, actual, expected: registry.get(ruleId)?.expected, status: "EXCLUDED", reason: "D17 EXCLUDED_BORN_OFF — exclusion born-off never satisfiable" })
      continue
    }
    const result = dischargeViaRegistry(registry, ruleId, actual)
    const status = result.status
    if (status === "PASS") {
      pass++
      rows.push({ sampleId: s.id ?? `${ruleId}#${i}`, ruleId, actual, expected: result.expected, status: "PASS", reason: result.reason })
    } else if (status === "UNVERIFIABLE") {
      unverifiable++
      rows.push({ sampleId: s.id ?? `${ruleId}#${i}`, ruleId, actual, expected: result.expected, status: "UNVERIFIABLE", reason: result.reason })
    } else if (status === "CONTRADICTED" || status === "FAIL") {
      contradict++
      const mappedStatus = status === "FAIL" ? "CONTRADICTED" as const : status
      const mergeStatus: CalibrationRow["status"] = status === "FAIL" ? "CONTRADICTED" : status
      void mappedStatus
      rows.push({ sampleId: s.id ?? `${ruleId}#${i}`, ruleId, actual, expected: result.expected, status: mergeStatus, reason: result.reason })
    } else if (status === "EXCLUDED") {
      excluded++
      rows.push({ sampleId: s.id ?? `${ruleId}#${i}`, ruleId, actual, expected: result.expected, status: "EXCLUDED", reason: result.reason })
    }
  }

  const fail = contradict
  return { pass, contradict, unverifiable, excluded, fail, total: samples.length, rows, excludedCount: excluded, pendingParallel: [] }
}
