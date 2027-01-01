import { Schema, Effect, Context } from "effect"
import { Shell, Fs, Http, ToolClient, Subagent, Llm, Journal, ClockTag, EmitCap } from "../core/caps"
import { Bus } from "../core/bus"
import { Session } from "../drivers/session-live"
import { isValidTier2Bracket } from "../core/compiler"

export interface LegacyBracketSpec {
  readonly contract: string
  readonly repair: number
  readonly floor: number
}

export interface CanonicalBracketSpec {
  readonly contract: string
  readonly repair: { readonly target: string; readonly max: number }
  readonly confidenceFloor: number
}

export type BracketSpec = LegacyBracketSpec | CanonicalBracketSpec

export interface DomainModule {
  readonly name: string
  readonly caps: ReadonlyArray<Context.Tag<any, any>>
  readonly kinds: ReadonlyArray<string>
  readonly defaultTier: 1 | 2
  readonly brackets: Readonly<Record<string, BracketSpec>>
}

export const LegacyBracketSpecSchema = Schema.Struct({
  contract: Schema.String,
  repair: Schema.Number,
  floor: Schema.Number
})

export const CanonicalBracketSpecSchema = Schema.Struct({
  contract: Schema.String,
  repair: Schema.Struct({ target: Schema.String, max: Schema.Number }),
  confidenceFloor: Schema.Number
})

export const BracketSpecSchema = Schema.Union(LegacyBracketSpecSchema, CanonicalBracketSpecSchema)

export const DomainModuleSchema = Schema.Struct({
  name: Schema.String,
  caps: Schema.Array(Schema.Unknown),
  kinds: Schema.Array(Schema.String),
  defaultTier: Schema.Union(Schema.Literal(1), Schema.Literal(2)),
  brackets: Schema.Record({ key: Schema.String, value: BracketSpecSchema })
})

const KNOWN_TAGS: ReadonlyArray<Context.Tag<any, any>> = [Shell, Fs, Http, ToolClient, Subagent, Llm, Journal, ClockTag, EmitCap, Bus, Session] as const

const isRealTag = (v: unknown): boolean => {
  const t = v as any
  return t !== null && (typeof t === "object" || typeof t === "function") && (typeof t.key === "string" || typeof t.identifier === "string" || typeof t._id === "string")
}

const isKnownTag = (v: unknown): boolean => KNOWN_TAGS.includes(v as any)

export const validateDomainModule = (m: DomainModule): ReadonlyArray<string> => {
  const errs: string[] = []
  if (typeof m.name !== "string" || m.name.length === 0) errs.push("name must be non-empty string")
  if (!Array.isArray(m.caps)) errs.push("caps must be array")
  else {
    for (const c of m.caps) {
      if (!isRealTag(c)) errs.push(`cap is not a Context.Tag: ${String(c)}`)
      else if (!isKnownTag(c)) errs.push(`cap is not a known ServiceTag: ${String((c as any).key ?? (c as any).identifier ?? c)}`)
    }
  }
  if (!Array.isArray(m.kinds) || m.kinds.length === 0) errs.push("kinds must be non-empty array")
  else {
    for (const k of m.kinds) {
      if (typeof k !== "string" || k.length === 0) errs.push(`kind must be non-empty string: ${String(k)}`)
    }
  }
  if (m.defaultTier !== 1 && m.defaultTier !== 2) errs.push("defaultTier must be 1 or 2")
  if (typeof m.brackets !== "object" || m.brackets === null) errs.push("brackets must be record")
  else {
    for (const [key, b] of Object.entries(m.brackets as Record<string, unknown>)) {
      if (b == null || typeof b !== "object") {
        errs.push(`bracket ${key} must be object`)
        continue
      }
      const obj = b as Record<string, unknown>
      if (typeof obj.repair === "object" || obj.confidenceFloor !== undefined) {
        if (!isValidTier2Bracket(obj)) {
          errs.push(`bracket ${key} must satisfy tier-2 {contract, repair:{target,max<=2}, confidenceFloor in 0.55..1}`)
        }
      } else {
        if (typeof obj.contract !== "string" || obj.contract.length === 0) errs.push(`bracket ${key}.contract must be non-empty string`)
        if (typeof obj.repair !== "number" || !Number.isFinite(obj.repair) || !Number.isInteger(obj.repair) || obj.repair < 0 || obj.repair > 2) errs.push(`bracket ${key}.repair must be integer 0..2`)
        if (typeof obj.floor !== "number" || !Number.isFinite(obj.floor) || obj.floor < 0.55 || obj.floor > 1) errs.push(`bracket ${key}.floor must be 0.55..1`)
      }
    }
  }
  return errs
}

export const validateDomainModuleEffect = (m: DomainModule): Effect.Effect<void, Error> =>
  Effect.gen(function* () {
    const e = validateDomainModule(m)
    if (e.length > 0) return yield* Effect.fail(new Error(e.join("; ")))
  })

export const isValidDomainModule = (m: DomainModule): boolean => validateDomainModule(m).length === 0

export const decodeDomainModule = Schema.decodeUnknown(DomainModuleSchema)
