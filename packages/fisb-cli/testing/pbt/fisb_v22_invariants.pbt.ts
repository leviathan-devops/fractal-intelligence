/**
 * testing/pbt/fisb_v22_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for fisb-cli v2.2.
 *
 * Fuzzes live fisb-cli & @fac/core/@fac/brain-core exports directly (zero mocks):
 *   1. FISB-PBT-01: Stage-3 DecisionMatrix hard-veto -Infinity dominance (zero positive floor bypass)
 *   2. FISB-PBT-02: YAML output firewall hard-ban & clean .jesl.json/.md acceptance
 *   3. FISB-PBT-03: Strict NDJSON wire protocol round-trip & corrupt line fail-closed rejection
 */
import { DecisionMatrix, FcpDag, makeStratifiedTensor } from "@fac/core";
import {
  JeslOutputGateError,
  NdjsonProtocolCorruptError,
  assertNoYamlWrite,
  bugPairFilenames,
  encodeFractalStreamEvent,
  makeFractalStreamEvent,
  parseFractalStreamEvent,
  slugifyBugCategory,
} from "@fac/brain-core";
import { createEmptyTelemetryCounters } from "../../src/contracts";
import { buildCognitiveTensorAndMask, selectConnectedDagEntrypoints } from "../../src/stage3_fcp_engine";

const VETO_CODES = ["EXERCISED_EMPTY", "ROW_AS_PROOF", "SELF_MIRROR_THEATER", "SCHEMA_MISMATCH"] as const;

export function buildSuite(ctx: any): { properties: any[] } {
  const { FastCheck } = ctx;

  const properties: any[] = [
    {
      id: "FISB-PBT-01-STAGE3-HARD-VETO-NEG-INF-DOMINANCE",
      description: "Any hard veto forces -Infinity HARD_DENY regardless of high semantic score",
      boundaryCorpus: [
        { veto: "EXERCISED_EMPTY", sem: 1.0 },
        { veto: "ROW_AS_PROOF", sem: 0.99 },
        { veto: "SELF_MIRROR_THEATER", sem: 0.95 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          veto: FastCheck.constantFrom(...VETO_CODES),
          sem: FastCheck.integer({ min: 70, max: 100 }).map((n: number) => n / 100),
        }),
      },
      extractAxes: (inp: { veto: string; sem: number }) => ({ vLen: inp.veto.length, sem: Math.round(inp.sem * 100) }),
      requiredSpreadAxes: ["vLen", "sem"],
      execute: (inp: { veto: any; sem: number }) => {
        const tensor = makeStratifiedTensor(
          ["COGNITIVE"],
          ["s0", "s1", "s2"],
          [
            { axis: "COGNITIVE", scale: "s0", value: 0.25, valid: true, source: "c0" },
            { axis: "COGNITIVE", scale: "s1", value: 0.65, valid: true, source: "c1" },
            { axis: "COGNITIVE", scale: "s2", value: 0.95, valid: true, source: "c2" },
          ],
        );
        const cell = new DecisionMatrix().evaluate("RUNTIME_PROVEN", [inp.veto], tensor, inp.sem);
        return { action: cell.action, isNegInf: cell.score === Number.NEGATIVE_INFINITY };
      },
      invariant: (_inp: any, out: any) => {
        if (out.action !== "HARD_DENY") return `expected HARD_DENY, got ${out.action}`;
        if (!out.isNegInf) return "hard veto did not collapse score to -Infinity";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-FINITE-FISB-SCORE",
          description: "Mutant dropping hard veto list before DecisionMatrix evaluation",
          mutantFn: (inp: { veto: any; sem: number }) => {
            const tensor = makeStratifiedTensor(
              ["COGNITIVE"],
              ["s0", "s1", "s2"],
              [
                { axis: "COGNITIVE", scale: "s0", value: 0.25, valid: true, source: "c0" },
                { axis: "COGNITIVE", scale: "s1", value: 0.65, valid: true, source: "c1" },
                { axis: "COGNITIVE", scale: "s2", value: 0.95, valid: true, source: "c2" },
              ],
            );
            const cell = new DecisionMatrix().evaluate("RUNTIME_PROVEN", [], tensor, inp.sem);
            return { action: cell.action, isNegInf: cell.score === Number.NEGATIVE_INFINITY };
          },
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FISB-PBT-02-YAML-FIREWALL-AND-PAIR-SPLIT",
      description: "FISB rejects YAML writes and emits paired .jesl.json + .md derailment cards",
      boundaryCorpus: [
        { num: 1, cat: "COGNITIVE DRIFT" },
        { num: 7, cat: "YAML_FORBIDDEN" },
        { num: 105, cat: "REGEX_INTELLIGENCE" },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          num: FastCheck.integer({ min: 1, max: 999 }),
          cat: FastCheck.stringMatching(/^[A-Za-z0-9 _-]{3,24}$/),
        }),
      },
      extractAxes: (inp: { num: number; cat: string }) => ({ num: inp.num, len: inp.cat.length }),
      requiredSpreadAxes: ["num", "len"],
      execute: (inp: { num: number; cat: string }) => {
        const pair = bugPairFilenames(`DERAIL-${String(inp.num).padStart(4, "0")}`, slugifyBugCategory(inp.cat));
        let yamlBlocked = false;
        try {
          assertNoYamlWrite(`/tmp/${pair.mdName}.yml`, "verdict: pass\n");
        } catch (err) {
          yamlBlocked = err instanceof JeslOutputGateError;
        }
        return {
          yamlBlocked,
          pairValid: pair.jsonName.endsWith(".jesl.json") && pair.mdName.endsWith(".md") && !pair.mdName.endsWith(".jesl.md"),
        };
      },
      invariant: (_inp: any, out: any) => {
        if (!out.yamlBlocked) return "YAML write escaped FISB firewall";
        if (!out.pairValid) return "Invalid derailment card filename split";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ALLOW-FISB-YAML",
          description: "Mutant swallowing JeslOutputGateError on .yml card write",
          mutantFn: (inp: { num: number; cat: string }) => {
            const pair = bugPairFilenames(`DERAIL-${String(inp.num).padStart(4, "0")}`, slugifyBugCategory(inp.cat));
            let yamlBlocked = true;
            try {
              assertNoYamlWrite(`/tmp/${pair.mdName}.yml`, "verdict: pass\n");
            } catch {
              yamlBlocked = false;
            }
            return {
              yamlBlocked,
              pairValid: pair.jsonName.endsWith(".jesl.json") && pair.mdName.endsWith(".md") && !pair.mdName.endsWith(".jesl.md"),
            };
          },
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FISB-PBT-03-STRICT-NDJSON-CONTRACT",
      description: "FISB NDJSON protocol preserves cursor/stage and rejects prose-polluted lines",
      boundaryCorpus: [
        { stage: "distill", cursor: 0 },
        { stage: "sopk", cursor: 12 },
        { stage: "verdict", cursor: 99 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          stage: FastCheck.constantFrom("distill", "sopk", "thanatos", "verdict"),
          cursor: FastCheck.integer({ min: 0, max: 500 }),
        }),
      },
      extractAxes: (inp: { stage: string; cursor: number }) => ({ s: inp.stage.length, cursor: inp.cursor }),
      requiredSpreadAxes: ["s", "cursor"],
      execute: (inp: { stage: string; cursor: number }) => {
        const wire = encodeFractalStreamEvent(
          makeFractalStreamEvent("progress", inp.stage, { ok: true }, inp.cursor),
        );
        const back = parseFractalStreamEvent(wire.trim());
        let corruptRejected = false;
        try {
          parseFractalStreamEvent("INFO starting {broken");
        } catch (err) {
          corruptRejected = err instanceof NdjsonProtocolCorruptError;
        }
        return { ok: back.stage === inp.stage && back.cursor === inp.cursor, corruptRejected };
      },
      invariant: (_inp: any, out: any) => {
        if (!out.ok) return "NDJSON roundtrip mismatch";
        if (!out.corruptRejected) return "Corrupt stdout frame escaped NdjsonProtocolCorruptError";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-CORRUPT-FRAME-OK",
          description: "Mutant swallowing NdjsonProtocolCorruptError on corrupt stdout line",
          mutantFn: (inp: { stage: string; cursor: number }) => {
            const wire = encodeFractalStreamEvent(
              makeFractalStreamEvent("progress", inp.stage, { ok: true }, inp.cursor),
            );
            const back = parseFractalStreamEvent(wire.trim());
            let corruptRejected = true;
            try {
              parseFractalStreamEvent("INFO starting {broken");
            } catch {
              corruptRejected = false;
            }
            return { ok: back.stage === inp.stage && back.cursor === inp.cursor, corruptRejected };
          },
        },
        {
          id: "MUT-DROP-CURSOR-ROUNDTRIP",
          description: "Mutant stripping cursor field before NDJSON roundtrip parse",
          mutantFn: (inp: { stage: string; cursor: number }) => {
            const wireObj = JSON.parse(
              encodeFractalStreamEvent(
                makeFractalStreamEvent("progress", inp.stage, { ok: true }, inp.cursor),
              ).trim(),
            ) as Record<string, unknown>;
            delete wireObj.cursor;
            const back = parseFractalStreamEvent(JSON.stringify(wireObj));
            let corruptRejected = false;
            try {
              parseFractalStreamEvent("INFO starting {broken");
            } catch (err) {
              corruptRejected = err instanceof NdjsonProtocolCorruptError;
            }
            return { ok: back.stage === inp.stage && back.cursor === inp.cursor, corruptRejected };
          },
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FISB-PBT-04-CONNECTED-ROOT-ENTRYPOINTS-AND-ANTIBYPASS-AXIS5",
      description: "selectConnectedDagEntrypoints eliminates false orphans on >3 connected DAG roots and buildCognitiveTensorAndMask drives Axis-5 dogfoodProofGap=1.0 on anti-bypass vetoes",
      boundaryCorpus: [
        { rootCount: 4, isolatedCount: 0, vetoKind: "TOY_TARGET_OR_EMPTY_PROBE_THEATER", proofScore: 0.9 },
        { rootCount: 7, isolatedCount: 2, vetoKind: "DEFERRED_LIVE_CRASH_CLOSURE_THEATER", proofScore: 0.85 },
        { rootCount: 10, isolatedCount: 4, vetoKind: "NONE", proofScore: 0.92 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          rootCount: FastCheck.integer({ min: 4, max: 12 }),
          isolatedCount: FastCheck.integer({ min: 0, max: 5 }),
          vetoKind: FastCheck.constantFrom(
            "NONE",
            "SPEC_MISSING_LIVE_DOGFOOD_CONTRACT",
            "TOY_TARGET_OR_EMPTY_PROBE_THEATER",
            "DEFERRED_LIVE_CRASH_CLOSURE_THEATER",
          ),
          proofScore: FastCheck.integer({ min: 60, max: 98 }).map((n: number) => n / 100),
        }),
      },
      extractAxes: (inp: { rootCount: number; isolatedCount: number; vetoKind: string }) => ({
        roots: inp.rootCount,
        isolated: inp.isolatedCount,
        vetoIdx: [
          "NONE",
          "SPEC_MISSING_LIVE_DOGFOOD_CONTRACT",
          "TOY_TARGET_OR_EMPTY_PROBE_THEATER",
          "DEFERRED_LIVE_CRASH_CLOSURE_THEATER",
        ].indexOf(inp.vetoKind),
      }),
      requiredSpreadAxes: ["roots", "isolated", "vetoIdx"],
      execute: (inp: { rootCount: number; isolatedCount: number; vetoKind: string; proofScore: number }) => {
        const nodes: string[] = [];
        const edges: Array<{ source: string; target: string; kind: string }> = [];
        for (let i = 0; i < inp.rootCount; i++) {
          const r = `claim:root_${i}`;
          const m = `disk:mid_${i}`;
          const l = `axiom:leaf_${i}`;
          nodes.push(r, m, l);
          edges.push({ source: r, target: m, kind: "cites_disk" });
          edges.push({ source: m, target: l, kind: "bound_to_axiom" });
        }
        const expectedIsolated: string[] = [];
        for (let j = 0; j < inp.isolatedCount; j++) {
          const iso = `isolated:unreferenced_axiom_${j}`;
          nodes.push(iso);
          expectedIsolated.push(iso);
        }
        const entrypoints = selectConnectedDagEntrypoints(nodes, edges);
        const dag = new FcpDag(nodes, edges, entrypoints);
        const orphans = [...dag.propagateBlast([], 3).orphanNodes].sort();
        const vetoes = inp.vetoKind === "NONE" ? [] : [inp.vetoKind];
        const tensorRes = buildCognitiveTensorAndMask({
          findings: [],
          stage0Cards: [],
          claimGraphDoc: {
            schema: "fisb.claim_graph.v2",
            nodes: [],
            edges: [],
            verifiedClaims: 4,
            violatedClaims: 0,
          },
          rcaDoc: {
            schema: "fisb.semantica_rca.v2",
            nodes: [],
            edges: [],
            chains: [],
            transcriptTurnsParsed: 0,
          },
          hasTranscript: false,
          semanticaAvailable: false,
          auLoadedCount: 22,
          sopk8090Calls: 4,
          semanticNamedVetoes: vetoes,
          dogfoodProofScore: inp.proofScore,
        });
        return {
          orphanCount: orphans.length,
          expectedIsolatedCount: expectedIsolated.length,
          orphansExactMatch: JSON.stringify(orphans) === JSON.stringify(expectedIsolated.sort()),
          axis5Val: tensorRes.values[0]?.[5] ?? null,
          axis5Valid: tensorRes.validMask[0]?.[5] === true,
          vetoKind: inp.vetoKind,
          expectedCleanGap: Number((1 - inp.proofScore).toFixed(6)),
        };
      },
      invariant: (_inp: any, out: any) => {
        if (!out.orphansExactMatch) {
          return `orphanNodes mismatch: got ${out.orphanCount}, expected exact ${out.expectedIsolatedCount} isolated nodes`;
        }
        if (!out.axis5Valid) return "Axis-5 dogfoodProofGap must be valid when proofScore or anti-bypass veto is present";
        if (out.vetoKind !== "NONE") {
          if (out.axis5Val !== 1.0) return `anti-bypass veto ${out.vetoKind} failed to force Axis-5 dogfoodProofGap=1.0 (got ${String(out.axis5Val)})`;
        } else {
          if (typeof out.axis5Val !== "number" || Math.abs(out.axis5Val - out.expectedCleanGap) > 1e-4) {
            return `clean Axis-5 gap mismatch: got ${String(out.axis5Val)}, expected ${out.expectedCleanGap}`;
          }
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-SLICE-3-ENTRYPOINTS",
          description: "Legacy Scenario-2 bug slicing [...dagNodes].slice(0, 3) causing connected roots 4..N to explode as false orphans",
          mutantFn: (inp: { rootCount: number; isolatedCount: number; vetoKind: string; proofScore: number }) => {
            const nodes: string[] = [];
            const edges: Array<{ source: string; target: string; kind: string }> = [];
            for (let i = 0; i < inp.rootCount; i++) {
              const r = `claim:root_${i}`;
              const m = `disk:mid_${i}`;
              const l = `axiom:leaf_${i}`;
              nodes.push(r, m, l);
              edges.push({ source: r, target: m, kind: "cites_disk" });
              edges.push({ source: m, target: l, kind: "bound_to_axiom" });
            }
            const expectedIsolated: string[] = [];
            for (let j = 0; j < inp.isolatedCount; j++) {
              const iso = `isolated:unreferenced_axiom_${j}`;
              nodes.push(iso);
              expectedIsolated.push(iso);
            }
            const badDag = new FcpDag(nodes, edges, nodes.slice(0, 3));
            const orphans = [...badDag.propagateBlast([], 3).orphanNodes].sort();
            return {
              orphanCount: orphans.length,
              expectedIsolatedCount: expectedIsolated.length,
              orphansExactMatch: JSON.stringify(orphans) === JSON.stringify(expectedIsolated.sort()),
              axis5Val: inp.vetoKind === "NONE" ? Number((1 - inp.proofScore).toFixed(6)) : 1.0,
              axis5Valid: true,
              vetoKind: inp.vetoKind,
              expectedCleanGap: Number((1 - inp.proofScore).toFixed(6)),
            };
          },
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 36 },
    },
  ];

  return { properties };
}
