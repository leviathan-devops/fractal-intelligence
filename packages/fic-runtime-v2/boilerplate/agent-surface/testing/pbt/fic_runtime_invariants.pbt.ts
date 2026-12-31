/**
 * testing/pbt/fic_runtime_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for fic-runtime-v2.
 *
 * Fuzzes live fic_v2 Python modules via PersistentJsonWorker (`fic_pbt_oracle.py`):
 *   1. FIC-PBT-01: _is_valid_sha256_hex enforces strict lowercase 64-hex (rejects uppercase/short/non-hex)
 *   2. FIC-PBT-02: boot_injector.evaluate_hook withholds context on malformed/subagent/dedup & stays non-bricking
 *   3. FIC-PBT-03: conduit_compiler.verify_manifest fails closed on spoofed schema/compiler/cap fields
 */
import path from "node:path";

const ORACLE_PY = path.resolve(import.meta.dirname, "fic_pbt_oracle.py");

export function buildSuite(ctx: any): { properties: any[] } {
  const { FastCheck, PersistentJsonWorker } = ctx;
  const worker = new PersistentJsonWorker("python3", [ORACLE_PY], { timeoutMs: 10_000 });

  const properties: any[] = [
    {
      id: "FIC-PBT-01-STRICT-LOWERCASE-SHA256-HEX",
      description: "_is_valid_sha256_hex accepts strict lowercase 64-char hex and rejects uppercase or wrong lengths",
      boundaryCorpus: [
        { s: "a".repeat(64), expectValid: true },
        { s: "A".repeat(64), expectValid: false },
        { s: "a".repeat(63), expectValid: false },
        { s: "g".repeat(64), expectValid: false },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.stringMatching(/^[0-9a-f]{16}$/).map((x: string) => ({ s: x.repeat(4), expectValid: true })),
          FastCheck.stringMatching(/^[0-9A-F]{16}$/)
            .filter((x: string) => /[A-F]/.test(x))
            .map((x: string) => ({ s: x.repeat(4), expectValid: false })),
          FastCheck.stringMatching(/^[0-9a-f]{10,50}$/).map((x: string) => ({ s: x, expectValid: false })),
        ),
      },
      extractAxes: (inp: { s: string; expectValid: boolean }) => ({
        len: inp.s.length,
        valid: inp.expectValid ? 1 : 0,
      }),
      requiredSpreadAxes: ["len", "valid"],
      execute: async (inp: { s: string }) => worker.call({ op: "sha_strict", s: inp.s }),
      invariant: (inp: { s: string; expectValid: boolean }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (out.valid !== inp.expectValid) return `sha '${inp.s.slice(0, 16)}' valid=${out.valid} != ${inp.expectValid}`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ACCEPT-UPPERCASE-SHA",
          description: "Legacy lenient bug accepting uppercase SHA-256 hex",
          mutantFn: (inp: { s: string }) => ({ ok: true, valid: /^[0-9a-fA-F]{64}$/.test(inp.s) }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
    },
    {
      id: "FIC-PBT-02-BOOT-INJECTOR-FAIL-CLOSED-NON-BRICKING",
      description: "boot_injector injects once on valid SessionStart, withholds on malformed/subagent/dedup, always allows",
      boundaryCorpus: [
        { kind: "valid", conv_id: "conv-a" },
        { kind: "malformed_json", conv_id: "conv-b" },
        { kind: "subagent", conv_id: "conv-c" },
        { kind: "dedup", conv_id: "conv-d" },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          kind: FastCheck.constantFrom("valid", "malformed_json", "subagent", "dedup"),
          conv_id: FastCheck.stringMatching(/^conv-[a-z0-9]{4,12}$/),
        }),
      },
      extractAxes: (inp: { kind: string; conv_id: string }) => ({
        kind_len: inp.kind.length,
        cid_len: inp.conv_id.length,
      }),
      requiredSpreadAxes: ["kind_len", "cid_len"],
      execute: async (inp: { kind: string; conv_id: string }) =>
        worker.call({ op: "hook_eval", kind: inp.kind, conv_id: inp.conv_id }),
      invariant: (inp: { kind: string }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (inp.kind === "dedup") {
          if (!out.first_injected || out.second_injected) return `dedup broken: ${JSON.stringify(out)}`;
          if (JSON.stringify(out.keys1) !== '["injectSteps"]' || JSON.stringify(out.keys2) !== "[]") {
            return `protojson schema violation on dedup: ${JSON.stringify(out)}`;
          }
          return null;
        }
        const allowedKeys = inp.kind === "valid" ? '["injectSteps"]' : "[]";
        if (JSON.stringify(out.keys) !== allowedKeys) {
          return `strict protojson SessionStart key violation: got ${JSON.stringify(out.keys)} expected ${allowedKeys}`;
        }
        if (inp.kind === "valid" && (!out.injected || out.ctx_len <= 0 || out.ctx_len > 950)) {
          return `valid SessionStart failed to inject <=950B conduit: ${JSON.stringify(out)}`;
        }
        if ((inp.kind === "malformed_json" || inp.kind === "subagent") && out.injected) {
          return `${inp.kind} leaked injectSteps`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-LEAK-ON-MALFORMED-JSON",
          description: "Legacy K-02 bug injecting on malformed stdin JSON",
          mutantFn: (inp: { kind: string }) =>
            inp.kind === "dedup"
              ? { ok: true, first_injected: true, second_injected: false, keys1: ["injectSteps"], keys2: [] }
              : { ok: true, injected: true, keys: ["injectSteps"], ctx_len: 553 },
        },
        {
          id: "MUT-UNRECOGNIZED-PROTOJSON-KEY",
          description: "Legacy Claude-Code bug emitting decision+additionalContext that breaks Antigravity protojson",
          mutantFn: (inp: { kind: string }) =>
            inp.kind === "dedup"
              ? { ok: true, first_injected: true, second_injected: false, keys1: ["additionalContext", "decision"], keys2: ["decision"] }
              : { ok: true, injected: inp.kind === "valid", keys: ["additionalContext", "decision"], ctx_len: 553 },
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
    },
    {
      id: "FIC-PBT-03-MANIFEST-TAMPER-REFUSAL",
      description: "conduit_compiler.verify_manifest rejects spoofed schema, compiler, target_cap_bytes, and hard_cap_bytes",
      boundaryCorpus: [
        { field: "schema", bad_val: "spoofed-v1" },
        { field: "compiler", bad_val: "fake.compiler" },
        { field: "target_cap_bytes", bad_val: 4096 },
        { field: "hard_cap_bytes", bad_val: true },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.record({ field: FastCheck.constant("schema"), bad_val: FastCheck.stringMatching(/^bad-[a-z]{3,8}$/) }),
          FastCheck.record({ field: FastCheck.constant("compiler"), bad_val: FastCheck.stringMatching(/^evil\.[a-z]{3,8}$/) }),
          FastCheck.record({ field: FastCheck.constant("target_cap_bytes"), bad_val: FastCheck.integer({ min: 951, max: 8192 }) }),
          FastCheck.record({ field: FastCheck.constant("hard_cap_bytes"), bad_val: FastCheck.oneof(FastCheck.boolean(), FastCheck.integer({ min: 1025, max: 8192 })) }),
        ),
      },
      extractAxes: (inp: { field: string; bad_val: any }) => ({
        field_len: inp.field.length,
        val_len: String(inp.bad_val).length,
      }),
      requiredSpreadAxes: ["field_len", "val_len"],
      execute: async (inp: { field: string; bad_val: any }) =>
        worker.call({ op: "manifest_tamper", field: inp.field, bad_val: inp.bad_val }),
      invariant: (inp: { field: string; bad_val: any }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (!out.rejected) return `manifest tamper ${inp.field}=${JSON.stringify(inp.bad_val)} was not rejected`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ACCEPT-SPOOFED-MANIFEST",
          description: "Mutant trusting manifest-supplied cap/schema values",
          mutantFn: () => ({ ok: true, rejected: false }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
    },
  ];

  return { properties };
}
