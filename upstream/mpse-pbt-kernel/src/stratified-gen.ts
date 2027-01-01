/**
 * src/stratified-gen.ts — Scale-Stratified Effect/FastCheck Generators + FTA Anti-Cosplay Coverage Tensor.
 *
 * Implements FIC-AX-03:
 *   - Derives typed generators from Effect Schema (`Arbitrary.make`) or explicit per-stratum arbitraries
 *   - Stratifies trials across L0_BOUNDARY, L1_SESSION, L2_AGED_SCALE, L3_STATEFUL_CHAOS
 *   - Accumulates every generated trial's numeric feature projection into an FTA `StratifiedTensor + ValidMask`
 *   - Enforces `assertAxisVariance(tensor, requiredSpreadAxes, eps)` so a weak/constant generator fails loudly
 *     with `DEGENERATE_AXIS_VARIANCE` (-Infinity HARD_DENY) instead of passing vacuously!
 */
import { Arbitrary, FastCheck, type Schema } from "effect"
import {
  assertAxisVariance,
  makeStratifiedTensor,
  type AxisStats,
  type StratifiedTensor,
  type TensorCell,
} from "@fac/core"
import type { StratumId } from "./types"

export class StratifiedCoverageAccumulator {
  private readonly axesSet = new Set<string>()
  private readonly scalesSet = new Set<string>()
  private readonly cells: TensorCell[] = []

  record(stratum: StratumId, sampleIdx: number, features: Record<string, number | null | undefined>): void {
    this.scalesSet.add(stratum)
    for (const [axis, rawVal] of Object.entries(features)) {
      this.axesSet.add(axis)
      const isValid = typeof rawVal === "number" && Number.isFinite(rawVal)
      this.cells.push({
        axis,
        scale: `${stratum}#${sampleIdx}`,
        value: isValid ? rawVal : Number.NaN,
        valid: isValid,
        source: `pbt:${stratum}`,
      })
    }
  }

  build(): StratifiedTensor {
    return makeStratifiedTensor([...this.axesSet], [...this.scalesSet], this.cells)
  }

  auditAntiCosplay(
    requiredSpreadAxes: ReadonlyArray<string>,
    eps = 1e-9
  ): { ok: true; tensor: StratifiedTensor; stats: ReadonlyArray<AxisStats> } | { ok: false; tensor: StratifiedTensor; reason: string } {
    const tensor = this.build()
    if (this.cells.length === 0) {
      return { ok: false, tensor, reason: "DEGENERATE_AXIS_VARIANCE: 0 generated trials recorded" }
    }
    try {
      const stats = assertAxisVariance(tensor, requiredSpreadAxes, eps)
      return { ok: true, tensor, stats }
    } catch (e: any) {
      return {
        ok: false,
        tensor,
        reason: String(e?.message ?? e),
      }
    }
  }
}

/** Derive an Effect FastCheck Arbitrary directly from an Effect Schema. */
export function arbitraryFromSchema<A, I>(schema: Schema.Schema<A, I, never>): FastCheck.Arbitrary<A> {
  return Arbitrary.make(schema)
}

/** Built-in adversarial boundary generators for common primitive shapes (L0_BOUNDARY). */
export const AdversarialArbs = {
  /** Edge-case finite numbers: 0, -0, 1, -1, tiny eps, large finite, ints & floats */
  finiteNumber: (): FastCheck.Arbitrary<number> =>
    FastCheck.oneof(
      FastCheck.constantFrom(0, -0, 1, -1, 1e-9, -1e-9, 1e-6, 1e6, -1e6, Number.MAX_SAFE_INTEGER, Number.MIN_SAFE_INTEGER),
      FastCheck.double({ noNaN: true, noDefaultInfinity: true, min: -1e6, max: 1e6 }),
      FastCheck.integer({ min: -10000, max: 10000 })
    ),

  /** Adversarial numbers INCLUDING NaN and ±Infinity (for negative-control refusal testing!) */
  poisonNumber: (): FastCheck.Arbitrary<number> =>
    FastCheck.oneof(
      FastCheck.constantFrom(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, 0, -0),
      FastCheck.double({ noNaN: false, noDefaultInfinity: false })
    ),

  /** Strings including empty, whitespace, unicode, quotes, and JSON control characters */
  safeString: (): FastCheck.Arbitrary<string> =>
    FastCheck.oneof(
      FastCheck.constantFrom("", " ", "0", "true", "null", "__proto__", "constructor", "αβγ", "a\nb"),
      FastCheck.string({ minLength: 0, maxLength: 32 })
    ),

  /** Strings including NUL bytes (for NUL-firewall negative controls) */
  poisonString: (): FastCheck.Arbitrary<string> =>
    FastCheck.oneof(
      FastCheck.constantFrom("\0", "abc\0def", "\0\0"),
      FastCheck.string({ minLength: 1, maxLength: 16 }).map((s) => `${s}\0`)
    ),
}
