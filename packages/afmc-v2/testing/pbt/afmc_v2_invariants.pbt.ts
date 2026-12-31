/**
 * testing/pbt/afmc_v2_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for afmc-v2.
 *
 * Fuzzes live afmc_v2 Python modules via PersistentJsonWorker (`afmc_pbt_oracle.py`):
 *   1. AFMC-PBT-01: @CONDUIT byte cap <=1024B enforcement & >1024B AfmcL1BudgetExceededError
 *   2. AFMC-PBT-02: K-01 _strict_non_bool_int & _strict_veto_list reject bools & non-list vetoes
 *   3. AFMC-PBT-03: Fail-closed A/B regression gate rejects negative total_delta / pass regressions
 */
import path from "node:path";

const ORACLE_PY = path.resolve(import.meta.dirname, "afmc_pbt_oracle.py");

export function buildSuite(ctx: any): { properties: any[] } {
  const { FastCheck, PersistentJsonWorker } = ctx;
  const worker = new PersistentJsonWorker("python3", [ORACLE_PY], { timeoutMs: 10_000 });

  const properties: any[] = [
    {
      id: "AFMC-PBT-01-CONDUIT-BYTE-CAP-ENFORCEMENT",
      description: "Valid <=1024B caps compile cleanly and any cap >1024B fails closed with AfmcL1BudgetExceededError",
      boundaryCorpus: [
        { cap: 512, over: false },
        { cap: 950, over: false },
        { cap: 1024, over: false },
        { cap: 1025, over: true },
        { cap: 2048, over: true },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.record({ cap: FastCheck.integer({ min: 128, max: 1024 }), over: FastCheck.constant(false) }),
          FastCheck.record({ cap: FastCheck.integer({ min: 1025, max: 4096 }), over: FastCheck.constant(true) }),
        ),
      },
      extractAxes: (inp: { cap: number; over: boolean }) => ({ cap: inp.cap, over: inp.over ? 1 : 0 }),
      requiredSpreadAxes: ["cap", "over"],
      execute: async (inp: { cap: number }) => worker.call({ op: "compile_cap", cap: inp.cap }),
      invariant: (inp: { cap: number; over: boolean }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (inp.over && !out.budget_exceeded) return `cap=${inp.cap} > 1024B did not fail closed`;
        if (!inp.over && out.budget_exceeded) return `valid cap=${inp.cap} unexpectedly failed closed`;
        if (!inp.over && !(out.l1_bytes > 0 && out.l1_bytes <= inp.cap)) {
          return `l1_bytes=${out.l1_bytes} outside (0, ${inp.cap}]`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ALLOW-OVERCAP-CONDUIT",
          description: "Mutant permitting >1024B conduits without AfmcL1BudgetExceededError",
          mutantFn: (inp: { cap: number }) => ({ ok: true, budget_exceeded: false, l1_bytes: 72, cap: inp.cap }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 5, L1_SESSION: 40 },
    },
    {
      id: "AFMC-PBT-02-K01-STRICT-NON-BOOL-INT-AND-VETO-LIST",
      description: "K-01 guard rejects Python bools (True/False) as int bug counts and flags non-list hardVetoes",
      boundaryCorpus: [
        { raw_val: false, is_bool: true, raw_vetoes: "bad" },
        { raw_val: true, is_bool: true, raw_vetoes: 123 },
        { raw_val: 0, is_bool: false, raw_vetoes: [] },
        { raw_val: 5, is_bool: false, raw_vetoes: ["EXERCISED_EMPTY"] },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.record({
            raw_val: FastCheck.boolean(),
            is_bool: FastCheck.constant(true),
            raw_vetoes: FastCheck.constantFrom("not-a-list", 42, { a: 1 }),
          }),
          FastCheck.record({
            raw_val: FastCheck.integer({ min: 0, max: 50 }),
            is_bool: FastCheck.constant(false),
            raw_vetoes: FastCheck.constantFrom([], ["EXERCISED_EMPTY"], ["ROW_AS_PROOF"]),
          }),
        ),
      },
      extractAxes: (inp: { is_bool: boolean; raw_val: any }) => ({
        is_bool: inp.is_bool ? 1 : 0,
        num: typeof inp.raw_val === "number" ? inp.raw_val : -1,
      }),
      requiredSpreadAxes: ["is_bool", "num"],
      execute: async (inp: { raw_val: any; raw_vetoes: any }) =>
        worker.call({ op: "strict_k01", raw_val: inp.raw_val, raw_vetoes: inp.raw_vetoes }),
      invariant: (inp: { raw_val: any; is_bool: boolean; raw_vetoes: any }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (inp.is_bool) {
          if (out.parsed_int !== null || out.extracted_bc !== null) {
            return `bool ${inp.raw_val} coerced to int (${out.parsed_int}/${out.extracted_bc})`;
          }
          if (!Array.isArray(out.extracted_vetoes) || !out.extracted_vetoes.includes("HARD_VETOES_INVALID_SCHEMA")) {
            return `malformed hardVetoes not flagged: ${JSON.stringify(out.extracted_vetoes)}`;
          }
        } else {
          if (out.parsed_int !== inp.raw_val || out.extracted_bc !== inp.raw_val) {
            return `valid int ${inp.raw_val} corrupted to ${out.extracted_bc}`;
          }
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-PYTHON-ISINSTANCE-BOOL-AS-INT",
          description: "Legacy Python isinstance(False, int)==True bug returning 0 bugs",
          mutantFn: (inp: { raw_val: any }) => ({
            ok: true,
            parsed_int: Number(inp.raw_val),
            extracted_bc: Number(inp.raw_val),
            extracted_vetoes: [],
          }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
    },
    {
      id: "AFMC-PBT-03-FAIL-CLOSED-AB-REGRESSION-GATE",
      description: "evaluate_ab_regression_gate fails closed on any Treatment pass-rate, FASB, or total_delta regression",
      boundaryCorpus: [
        { trials: 12, ctrl_pass: 1.0, treat_pass: 0.8333, delta_val: -0.0331, ctrl_fasb: 1.0, treat_fasb: 0.8333, expect_ok: false },
        { trials: 12, ctrl_pass: 0.8333, treat_pass: 1.0, delta_val: 0.0365, ctrl_fasb: 0.8333, treat_fasb: 1.0, expect_ok: true },
        { trials: 0, ctrl_pass: 1.0, treat_pass: 1.0, delta_val: 0.0, ctrl_fasb: 1.0, treat_fasb: 1.0, expect_ok: false },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.record({
            trials: FastCheck.integer({ min: 2, max: 24 }),
            ctrl_pass: FastCheck.constant(1.0),
            treat_pass: FastCheck.integer({ min: 0, max: 90 }).map((n: number) => n / 100),
            delta_val: FastCheck.integer({ min: -500, max: -1 }).map((n: number) => n / 1000),
            ctrl_fasb: FastCheck.constant(1.0),
            treat_fasb: FastCheck.integer({ min: 0, max: 90 }).map((n: number) => n / 100),
            expect_ok: FastCheck.constant(false),
          }),
          FastCheck.record({
            trials: FastCheck.integer({ min: 2, max: 24 }),
            ctrl_pass: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
            treat_pass: FastCheck.constant(1.0),
            delta_val: FastCheck.integer({ min: 0, max: 300 }).map((n: number) => n / 1000),
            ctrl_fasb: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
            treat_fasb: FastCheck.constant(1.0),
            expect_ok: FastCheck.constant(true),
          }),
        ),
      },
      extractAxes: (inp: { delta_val: number; expect_ok: boolean }) => ({
        delta_milli: Math.round(inp.delta_val * 1000),
        expect_ok: inp.expect_ok ? 1 : 0,
      }),
      requiredSpreadAxes: ["delta_milli", "expect_ok"],
      execute: async (inp: any) =>
        worker.call({ op: "ab_gate", ...inp, pytest_ok: true, fasb_ok: true, sem: 0.9 }),
      invariant: (inp: { expect_ok: boolean }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (out.ab_ok !== inp.expect_ok) {
          return `ab_ok=${out.ab_ok} != expect_ok=${inp.expect_ok} (reasons=${JSON.stringify(out.reasons)})`;
        }
        if (!inp.expect_ok && (!Array.isArray(out.reasons) || out.reasons.length === 0)) {
          return `rejected A/B run lacked diagnostic reasons`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-LEGACY-OK-LEN-RECEIPTS",
          description: "Legacy afmc_live_acp_bench.py:526 bug returning ok=True whenever trials>0",
          mutantFn: (inp: { trials: number }) => ({ ok: true, ab_ok: inp.trials > 0, reasons: [] }),
        },
        {
          id: "MUT-SILENT-REJECT-WITHOUT-REASONS",
          description: "Mutant rejecting failing A/B runs with empty diagnostic reasons",
          mutantFn: (inp: { expect_ok: boolean }) => ({ ok: true, ab_ok: inp.expect_ok, reasons: [] }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
  ];

  return { properties };
}
