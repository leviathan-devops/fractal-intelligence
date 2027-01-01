/**
 * testing/pbt/fia_fta_core_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for fia-fta-core.
 *
 * Fuzzes real fia_fta_core Python modules via PersistentJsonWorker (zero mocks):
 *   1. FTA-PBT-01: DecisionMatrix -Infinity dominance & DEGENERATE_AXIS_VARIANCE anti-clone
 *   2. FTA-PBT-02: solve_viterbi_2best primary >= runnerUp, margin >= 0, -Infinity exclusion
 *   3. FTA-PBT-03: CauchyFactorGraph anchored convergence bounded within anchor hull
 */
import path from "node:path";

const ORACLE_PY = path.resolve(import.meta.dirname, "fia_fta_pbt_oracle.py");
const VETO_CODES = ["EXERCISED_EMPTY", "ROW_AS_PROOF", "SELF_MIRROR_THEATER", "SCHEMA_MISMATCH"] as const;

export function buildSuite(ctx: any): { properties: any[] } {
  const { FastCheck, PersistentJsonWorker } = ctx;
  const worker = new PersistentJsonWorker("python3", [ORACLE_PY], { timeoutMs: 10_000 });

  const properties: any[] = [
    {
      id: "FTA-PBT-01-VETO-DOMINANCE-AND-ANTI-CLONE",
      description: "Hard vetoes always yield -Infinity HARD_DENY and constant tensors raise DEGENERATE_AXIS_VARIANCE",
      boundaryCorpus: [
        { veto: "EXERCISED_EMPTY", constantVal: 0.0, sem: 1.0 },
        { veto: "ROW_AS_PROOF", constantVal: 0.5, sem: 0.99 },
        { veto: "SCHEMA_MISMATCH", constantVal: 1.0, sem: 0.8 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          veto: FastCheck.constantFrom(...VETO_CODES),
          constantVal: FastCheck.integer({ min: 0, max: 100 }).map((n: number) => n / 100),
          sem: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
        }),
      },
      extractAxes: (inp: { constantVal: number; sem: number }) => ({
        cval: Math.round(inp.constantVal * 100),
        sem: Math.round(inp.sem * 100),
      }),
      requiredSpreadAxes: ["cval", "sem"],
      execute: async (inp: { veto: string; constantVal: number; sem: number }) =>
        worker.call({ op: "anti_clone_and_veto", veto: inp.veto, constant_val: inp.constantVal, sem: inp.sem }),
      invariant: (_inp: any, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (out.action !== "HARD_DENY") return `expected HARD_DENY, got ${out.action}`;
        if (!out.is_neg_inf) return "expected -Infinity score";
        if (!out.caught_clone) return "constant axis escaped DEGENERATE_AXIS_VARIANCE";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-FINITE-VETO",
          description: "Mutant returning finite ALLOW on hard veto",
          mutantFn: () => ({ ok: true, action: "ALLOW", is_neg_inf: false, caught_clone: true }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FTA-PBT-02-VITERBI-2BEST-MARGIN-AND-VETO-EXCLUSION",
      description: "2-best Viterbi always maintains best >= runnerUp, margin >= 0, and excludes -Infinity states",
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
      execute: async (inp: { s0: number; s1: number }) =>
        worker.call({ op: "viterbi_2best", scores: [inp.s0, inp.s1] }),
      invariant: (_inp: any, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (!out.primary_ge_runner) return "best_score < runner_up_score";
        if (!out.margin_non_neg) return "negative Viterbi margin";
        if (!out.veto_excluded) return "-Infinity VETO state entered best path";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ALLOW-VETO-PATH",
          description: "Mutant permitting -Infinity state into best Viterbi path",
          mutantFn: () => ({ ok: true, primary_ge_runner: true, margin_non_neg: true, veto_excluded: false }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FTA-PBT-03-CAUCHY-ANCHOR-HULL-CONVERGENCE",
      description: "Anchored CauchyFactorGraph converges with solved values bounded inside [min(a0,a1), max(a0,a1)]",
      boundaryCorpus: [
        { a0: 0.0, a1: 1.0 },
        { a0: -5.0, a1: 5.0 },
        { a0: 2.5, a1: 2.5 },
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
      execute: async (inp: { a0: number; a1: number }) =>
        worker.call({ op: "cauchy_anchor", a0: inp.a0, a1: inp.a1 }),
      invariant: (_inp: any, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (!out.converged) return "anchored CauchyFactorGraph failed to converge";
        if (!out.bounded) return "Cauchy solution escaped anchor convex hull";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-CAUCHY-DIVERGE",
          description: "Mutant reporting diverged Cauchy solve outside hull",
          mutantFn: () => ({ ok: true, converged: false, bounded: false }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FTA-PBT-04-ANTI-LOBOTOMY-AND-CLI-FAIL-CLOSED",
      description: "audit_diff catches assert True tautology and masked comparator weakening; CLI cauchy-solve fails closed exit 2 on out-of-range node",
      boundaryCorpus: [
        { varName: "var_score", threshold: 0, oobNode: 2 },
        { varName: "margin_x", threshold: 10, oobNode: 99 },
        { varName: "eps_val", threshold: 1, oobNode: -1 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          varName: FastCheck.constantFrom("var_score", "margin_x", "eps_val", "spread_k"),
          threshold: FastCheck.integer({ min: 0, max: 50 }),
          oobNode: FastCheck.integer({ min: 2, max: 50 }),
        }),
      },
      extractAxes: (inp: { threshold: number; oobNode: number }) => ({
        threshold: inp.threshold,
        oobNode: inp.oobNode,
      }),
      requiredSpreadAxes: ["threshold", "oobNode"],
      execute: async (inp: { varName: string; threshold: number; oobNode: number }) =>
        worker.call({
          op: "anti_lobotomy_and_cli_fail_closed",
          var_name: inp.varName,
          threshold: inp.threshold,
          oob_node: inp.oobNode,
        }),
      invariant: (_inp: any, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (!out.caught_tautology) return "assert True tautology escaped audit_diff";
        if (!out.caught_masked_cmp) return "masked comparator weakening escaped audit_diff";
        if (!out.cli_exit_2) return "out-of-range cauchy node escaped fail-closed CLI exit 2";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ESCAPE-TAUTOLOGY-OR-CRASH",
          description: "Mutant allowing assert True replacement or non-exit-2 crash",
          mutantFn: () => ({ ok: true, caught_tautology: false, caught_masked_cmp: true, cli_exit_2: true }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 30 },
    },
    {
      id: "FTA-PBT-05-VITERBI-CLI-FAIL-CLOSED-MALFORMED-STEPS",
      description: "fia-fta-core viterbi-solve CLI fails closed (exit 2, SCHEMA_MISMATCH) on empty/malformed steps and succeeds on valid steps",
      boundaryCorpus: [
        { mode: "empty_obj", scoreA: 0.5 },
        { mode: "empty_steps", scoreA: 0.6 },
        { mode: "empty_states", scoreA: 0.7 },
        { mode: "bool_emission", scoreA: 0.8 },
        { mode: "bad_type", scoreA: 0.9 },
        { mode: "valid", scoreA: 0.85 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          mode: FastCheck.constantFrom("empty_obj", "empty_steps", "empty_states", "bool_emission", "bad_type", "valid"),
          scoreA: FastCheck.integer({ min: 10, max: 100 }).map((n: number) => n / 100),
        }),
      },
      extractAxes: (inp: { mode: string; scoreA: number }) => ({
        isValid: inp.mode === "valid" ? 1 : 0,
        scoreA: Math.round(inp.scoreA * 100),
      }),
      requiredSpreadAxes: ["isValid", "scoreA"],
      execute: async (inp: { mode: string; scoreA: number }) =>
        worker.call({ op: "viterbi_cli_fail_closed", mode: inp.mode, score_a: inp.scoreA }),
      invariant: (inp: { mode: string }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (inp.mode === "valid") {
          if (out.rc !== 0 || out.cli_ok !== true) return `valid viterbi rejected: ${JSON.stringify(out)}`;
        } else {
          if (out.rc !== 2 || out.cli_ok !== false || out.cli_error !== "SCHEMA_MISMATCH") {
            return `malformed viterbi mode=${inp.mode} escaped SCHEMA_MISMATCH: ${JSON.stringify(out)}`;
          }
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-VITERBI-ALLOW-EMPTY",
          description: "Mutant returning ok=true rc=0 on empty {} viterbi payload",
          mutantFn: () => ({ ok: true, rc: 0, cli_ok: true, cli_error: "" }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 6, L1_SESSION: 36 },
    },
  ];

  return { properties };
}
