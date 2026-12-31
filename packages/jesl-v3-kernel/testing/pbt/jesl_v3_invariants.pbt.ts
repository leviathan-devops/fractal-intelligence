/**
 * testing/pbt/jesl_v3_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for jesl-v3-kernel.
 *
 * Fuzzes real Effect-TS core/fta-tensor.ts kernel primitives directly (zero mocks):
 *   1. JESL-PBT-01: evaluateDecisionMatrix -Infinity dominance & assertAxisVariance anti-clone
 *   2. JESL-PBT-02: solveViterbi2Best primary >= runnerUp, margin >= 0, -Infinity exclusion
 *   3. JESL-PBT-03: solveCauchyFactorGraph rejects unanchored components fail-closed
 */
import { Effect, Exit } from "effect";
import {
  assertAxisVariance,
  evaluateDecisionMatrix,
  makeStratifiedTensor,
  solveCauchyFactorGraph,
  solveViterbi2Best,
} from "../../core/fta-tensor";
import { transformGatewayAnchor } from "../../core/input-transformer";

const VETO_CODES = ["EXERCISED_EMPTY", "ROW_AS_PROOF", "SELF_MIRROR_THEATER", "SCHEMA_MISMATCH"] as const;

export function buildSuite(ctx: any): { properties: any[] } {
  const { FastCheck } = ctx;

  const properties: any[] = [
    {
      id: "JESL-PBT-01-FTA-DECISION-VETO-AND-ANTI-CLONE",
      description: "JESL FTA DecisionMatrix collapses to -Infinity HARD_DENY on hard veto and rejects constant uniform axes",
      boundaryCorpus: [
        { veto: "SCHEMA_MISMATCH", cval: 0.5, sem: 1.0 },
        { veto: "ROW_AS_PROOF", cval: 0.0, sem: 0.98 },
        { veto: "EXERCISED_EMPTY", cval: 0.9, sem: 0.85 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          veto: FastCheck.constantFrom(...VETO_CODES),
          cval: FastCheck.integer({ min: 0, max: 100 }).map((n: number) => n / 100),
          sem: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
        }),
      },
      extractAxes: (inp: { cval: number; sem: number }) => ({
        cval: Math.round(inp.cval * 100),
        sem: Math.round(inp.sem * 100),
      }),
      requiredSpreadAxes: ["cval", "sem"],
      execute: (inp: { veto: any; cval: number; sem: number }) => {
        const good = makeStratifiedTensor(
          ["EVIDENCE"],
          ["s0", "s1", "s2"],
          [
            { axis: "EVIDENCE", scale: "s0", value: 0.15, valid: true, source: "e0" },
            { axis: "EVIDENCE", scale: "s1", value: 0.55, valid: true, source: "e1" },
            { axis: "EVIDENCE", scale: "s2", value: 0.95, valid: true, source: "e2" },
          ],
        );
        const cell = evaluateDecisionMatrix({
          proofClass: "RUNTIME_PROVEN",
          hardVetoes: [inp.veto],
          tensor: good,
          semanticScore: inp.sem,
        });
        const cloned = makeStratifiedTensor(
          ["EVIDENCE"],
          ["s0", "s1", "s2"],
          [
            { axis: "EVIDENCE", scale: "s0", value: inp.cval, valid: true, source: "c0" },
            { axis: "EVIDENCE", scale: "s1", value: inp.cval, valid: true, source: "c1" },
            { axis: "EVIDENCE", scale: "s2", value: inp.cval, valid: true, source: "c2" },
          ],
        );
        const exit = Effect.runSyncExit(assertAxisVariance(cloned, ["EVIDENCE"], 1e-6));
        return {
          action: cell.action,
          isNegInf: cell.score === Number.NEGATIVE_INFINITY,
          cloneRejected: Exit.isFailure(exit),
        };
      },
      invariant: (_inp: any, out: any) => {
        if (out.action !== "HARD_DENY") return `expected HARD_DENY, got ${out.action}`;
        if (!out.isNegInf) return "expected -Infinity score";
        if (!out.cloneRejected) return "constant axis escaped assertAxisVariance";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-JESL-ALLOW-VETO",
          description: "Mutant allowing finite score on SCHEMA_MISMATCH veto",
          mutantFn: () => ({ action: "ALLOW", isNegInf: false, cloneRejected: true }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "JESL-PBT-02-VITERBI-2BEST-INVARIANTS",
      description: "JESL 2-best Viterbi maintains best >= runnerUp, non-negative margin, and excludes -Infinity states",
      boundaryCorpus: [
        { s0: 0.2, s1: 0.8 },
        { s0: 0.9, s1: 0.1 },
        { s0: 0.5, s1: 0.5 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          s0: FastCheck.integer({ min: 1, max: 100 }).map((n: number) => n / 100),
          s1: FastCheck.integer({ min: 1, max: 100 }).map((n: number) => n / 100),
        }),
      },
      extractAxes: (inp: { s0: number; s1: number }) => ({
        s0: Math.round(inp.s0 * 100),
        s1: Math.round(inp.s1 * 100),
      }),
      requiredSpreadAxes: ["s0", "s1"],
      execute: (inp: { s0: number; s1: number }) => {
        const res = solveViterbi2Best(
          [
            { stepId: "t0", states: ["A", "B", "VETO"], emission: { A: inp.s0, B: inp.s0 - 0.3, VETO: Number.NEGATIVE_INFINITY } },
            { stepId: "t1", states: ["A", "B", "VETO"], emission: { A: inp.s1, B: inp.s1 - 0.3, VETO: Number.NEGATIVE_INFINITY } },
          ],
          () => 0,
        );
        return {
          geRunner: res.primary.score >= (res.runnerUp?.score ?? Number.NEGATIVE_INFINITY),
          marginOk: res.margin >= 0,
          noVeto: !res.primary.path.includes("VETO"),
        };
      },
      invariant: (_inp: any, out: any) => {
        if (!out.geRunner) return "best < runnerUp";
        if (!out.marginOk) return "negative Viterbi margin";
        if (!out.noVeto) return "-Infinity VETO entered best path";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-JESL-VETO-IN-PATH",
          description: "Mutant permitting -Infinity state into Viterbi best path",
          mutantFn: () => ({ geRunner: true, marginOk: true, noVeto: false }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "JESL-PBT-03-CAUCHY-UNANCHORED-COMPONENT-REJECTED",
      description: "solveCauchyFactorGraph converges on anchored graphs and fails closed on unanchored disconnected components",
      boundaryCorpus: [
        { a0: 0.0, a1: 2.0 },
        { a0: -3.0, a1: 3.0 },
        { a0: 1.5, a1: 1.5 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          a0: FastCheck.integer({ min: -50, max: 50 }).map((n: number) => n / 10),
          a1: FastCheck.integer({ min: -50, max: 50 }).map((n: number) => n / 10),
        }),
      },
      extractAxes: (inp: { a0: number; a1: number }) => ({
        a0: Math.round(inp.a0 * 10),
        a1: Math.round(inp.a1 * 10),
      }),
      requiredSpreadAxes: ["a0", "a1"],
      execute: (inp: { a0: number; a1: number }) => {
        const goodExit = Effect.runSyncExit(
          solveCauchyFactorGraph(
            2,
            [
              { node: 0, target: inp.a0, weight: 2.0 },
              { node: 1, target: inp.a1, weight: 2.0 },
            ],
            [{ i: 0, j: 1, delta: 0, weight: 1.0 }],
          ),
        );
        const badExit = Effect.runSyncExit(
          solveCauchyFactorGraph(3, [{ node: 0, target: inp.a0, weight: 2.0 }], [{ i: 1, j: 2, delta: 0, weight: 1.0 }]),
        );
        return { goodOk: Exit.isSuccess(goodExit), unanchoredRejected: Exit.isFailure(badExit) };
      },
      invariant: (_inp: any, out: any) => {
        if (!out.goodOk) return "Anchored Cauchy graph failed to solve";
        if (!out.unanchoredRejected) return "Disconnected unanchored component escaped rejection";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ALLOW-UNANCHORED",
          description: "Mutant silently damping unanchored disconnected graph component",
          mutantFn: () => ({ goodOk: true, unanchoredRejected: false }),
        },
        {
          id: "MUT-FAIL-ANCHORED",
          description: "Mutant failing valid anchored Cauchy factor graphs",
          mutantFn: () => ({ goodOk: false, unanchoredRejected: true }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "JESL-PBT-04-GATEWAY-ANCHOR-RUNTIME-SCHEMA-FAIL-CLOSED",
      description: "transformGatewayAnchor enforces Effect.Schema runtime decoding across all 7 anchor kinds — never throws TypeError or silently ALLOWs malformed payloads",
      boundaryCorpus: [
        { kind: "stdout", valid: false, variant: 0 },
        { kind: "composite", valid: false, variant: 1 },
        { kind: "sqlite_outcome", valid: false, variant: 2 },
        { kind: "mpse", valid: false, variant: 3 },
        { kind: "report_gate", valid: false, variant: 4 },
        { kind: "hook_cwd", valid: false, variant: 5 },
        { kind: "afmc", valid: false, variant: 6 },
        { kind: "stdout", valid: true, variant: 7 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          kind: FastCheck.constantFrom("stdout", "composite", "sqlite_outcome", "mpse", "report_gate", "hook_cwd", "afmc"),
          valid: FastCheck.boolean(),
          variant: FastCheck.integer({ min: 0, max: 12 }),
        }),
      },
      extractAxes: (inp: { kind: string; valid: boolean; variant: number }) => ({
        isValid: inp.valid ? 1 : 0,
        variant: inp.variant,
      }),
      requiredSpreadAxes: ["isValid", "variant"],
      execute: (inp: { kind: string; valid: boolean; variant: number }) => {
        let payload: any;
        if (inp.valid) {
          payload =
            inp.variant % 2 === 0
              ? { kind: "stdout", id: `ok-${inp.variant}`, exitCode: 0, stdout: "PASS_OK" }
              : { kind: "mpse", id: `mpse-${inp.variant}`, expr: { _tag: "literal", value: inp.variant }, expected: inp.variant, bindings: {} };
        } else {
          switch (inp.kind) {
            case "stdout":
              payload = { kind: "stdout", checks: [{ name: "x" }] };
              break;
            case "composite":
              payload = inp.variant % 2 === 0 ? { kind: "composite" } : { kind: "composite", id: "c0", anchors: [] };
              break;
            case "sqlite_outcome":
              payload = inp.variant % 2 === 0 ? { kind: "sqlite_outcome" } : { kind: "sqlite_outcome", id: "s0", outcomeCounters: {}, requiredMinimums: {} };
              break;
            case "mpse":
              payload = { kind: "mpse" };
              break;
            case "report_gate":
              payload = { kind: "report_gate" };
              break;
            case "hook_cwd":
              payload = { kind: "hook_cwd" };
              break;
            default:
              payload = { kind: "afmc" };
              break;
          }
        }
        try {
          const sig = Effect.runSync(transformGatewayAnchor(payload));
          const cell = evaluateDecisionMatrix({
            proofClass: sig.proofClass,
            hardVetoes: sig.hardVetoes,
            tensor: sig.tensor,
            semanticScore: 1.0,
          });
          return {
            threw: false,
            action: cell.action,
            isNegInf: cell.score === Number.NEGATIVE_INFINITY,
            hasSchemaMismatch: sig.hardVetoes.includes("SCHEMA_MISMATCH"),
          };
        } catch (err) {
          return { threw: true, error: String(err), action: "CRASH", isNegInf: false, hasSchemaMismatch: false };
        }
      },
      invariant: (inp: { valid: boolean; kind: string }, out: any) => {
        if (out.threw) return `transformGatewayAnchor threw unguarded error on kind=${inp.kind}: ${out.error}`;
        if (inp.valid) {
          if (out.action !== "ALLOW" || out.isNegInf) return `valid anchor rejected: ${JSON.stringify(out)}`;
        } else {
          if (out.action !== "HARD_DENY" || !out.isNegInf) return `malformed kind=${inp.kind} escaped HARD_DENY: ${JSON.stringify(out)}`;
          if (!out.hasSchemaMismatch) return `malformed kind=${inp.kind} missing SCHEMA_MISMATCH veto: ${JSON.stringify(out)}`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-JESL-ALLOW-MALFORMED-MPSE",
          description: "Mutant silently allowing malformed {kind:'mpse'} without runtime Schema decoding",
          mutantFn: (inp: { valid: boolean }) =>
            inp.valid
              ? { threw: false, action: "ALLOW", isNegInf: false, hasSchemaMismatch: false }
              : { threw: false, action: "ALLOW", isNegInf: false, hasSchemaMismatch: false },
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 8, L1_SESSION: 42 },
    },
  ];

  return { properties };
}
