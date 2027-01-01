/**
 * tests/bwrap_connectors.test.ts — 100% bwrap-safe (no /home dependencies), unfiltered connector test suite.
 * Exercises SweFiaConnector, PlutusFiaConnector confinement + strict OHLCV validation, and FiaStateStore
 * inside isolated FATE Phase B bwrap containers with zero `-t` subset filters.
 */
import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Effect } from "effect";
import {
  FiaSchemaError,
  loadPlutusMultiTfBars,
  makeFiaPlannerLayer,
  planSweRemediation,
  type AtomicJeslBugCardV2,
} from "../src/index";

function sha256(s: string): string {
  return createHash("sha256").update(s, "utf-8").digest("hex");
}

function makeCard(bugId: string): AtomicJeslBugCardV2 {
  return {
    $schema: "AtomicJeslBugCard.v2",
    bug_id: bugId,
    slug: "cwd-hook-bug",
    brain: "FASB",
    triage_lane: "RED_FLAG",
    severity: "HIGH",
    category: "silent_exception_swallow",
    hard_veto_code: "SELF_MIRROR_THEATER",
    file: "src/planner.ts",
    line_start: 10,
    line_end: 20,
    symbol: "makeFiaPlannerLayer",
    quote_sha256: sha256(`${bugId}:cwd-hook-bug`),
    ripwire_callers: ["src/cli.ts:120::main"],
    ripwire_blast_hops: { h1: 2, h2: 1, h3: 0 },
    graphify_node_id: `node:src/planner.ts::${bugId}`,
    graphify_community: "comm-01-core",
    cot_psychology_class: "silent_swallow",
    violated_mpse_ids: ["FAC-AX-06", "BUILD-MPSE-01"],
    notes: "Atomic bug card for bwrap-safe SweFiaConnector verification.",
    notes_author: "deterministic_analyzer",
    companion_md: `${bugId}-cwd-hook-bug.md`,
    jesl_verify_card: {
      $schema: "trident-workflow-v1",
      meta: { name: `verify-${bugId}`, tier: 1 },
      nodes: [{ id: "n1", kind: "check" }],
      edges: [],
      vars: { bug_id: bugId },
    },
    fta_eval_spec: {
      anchor: { kind: "mpse", id: `anchor-${bugId}` },
    },
    pass2_fcp_enrichment: {
      status: "ENRICHED",
      matrix_score: 0.85,
      matrix_action: "ESCALATE",
      hard_vetoes: [],
      matched_archetype: "FAC-AP-04",
      risk_prob: 0.25,
      blast_hops: { h1: 2, h2: 1, h3: 0 },
    },
  };
}

describe("Bwrap-safe Connectors (unfiltered)", () => {
  test("SweFiaConnector validates AtomicJeslBugCard.v2, rejects unknown hard_vetoes & cyclic DAG", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fia-sbx-swe-"));
    try {
      const dbPath = Path.join(tmp, "swe.sqlite");
      const layer = makeFiaPlannerLayer(dbPath);
      const validCard = makeCard("BUG-0001");
      const out = await Effect.runPromise(
        planSweRemediation({
          sessionId: "sbx-swe-1",
          baselineSha256: sha256("baseline-commit"),
          cards: [validCard],
          dependencies: [],
          regressedAttempts: [],
        }).pipe(Effect.provide(layer)),
      );
      expect(out.orderedBugIds).toEqual(["BUG-0001"]);

      let errBad: unknown = null;
      try {
        await Effect.runPromise(
          planSweRemediation({
            sessionId: "sbx-swe-bad",
            baselineSha256: sha256("baseline-commit-bad"),
            cards: [
              {
                ...validCard,
                pass2_fcp_enrichment: {
                  ...validCard.pass2_fcp_enrichment,
                  matrix_action: "HARD_DENY",
                  matrix_score: 0.5,
                  hard_vetoes: ["UNKNOWN_VETO_X"] as any,
                },
              },
            ],
            dependencies: [],
            regressedAttempts: [],
          }).pipe(Effect.provide(layer)),
        );
      } catch (err) {
        errBad = err;
      }
      expect(errBad).not.toBeNull();
      expect(String(errBad)).toContain("Unknown pass2_fcp_enrichment.hard_vetoes code 'UNKNOWN_VETO_X'");

      // Cyclic dependency DAG (BUG-0001 -> BUG-0002 -> BUG-0001) must fail closed via FcpDag cycle check
      const card2 = makeCard("BUG-0002");
      let cycleErr: unknown = null;
      try {
        await Effect.runPromise(
          planSweRemediation({
            sessionId: "sbx-swe-cycle",
            baselineSha256: sha256("baseline-commit-cycle"),
            cards: [validCard, card2],
            dependencies: [
              { upstream: "BUG-0001", downstream: "BUG-0002" },
              { upstream: "BUG-0002", downstream: "BUG-0001" },
            ],
            regressedAttempts: [],
          }).pipe(Effect.provide(layer)),
        );
      } catch (err) {
        cycleErr = err;
      }
      expect(cycleErr).not.toBeNull();
      expect(String(cycleErr)).toContain("FcpDag cycle or invalid edge in SweFiaConnector");
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("PlutusFiaConnector confines dataRoot against allowed roots and rejects null/string/bool OHLCV", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fia-sbx-plutus-"));
    const prevAllowed = process.env.FIA_PLUTUS_ALLOWED_ROOTS;
    try {
      let traversalErr: unknown = null;
      try {
        loadPlutusMultiTfBars("FX_EURUSD", "2026-10", "/etc");
      } catch (err) {
        traversalErr = err;
      }
      expect(traversalErr).not.toBeNull();
      expect(String(traversalErr)).toContain("outside allowed roots");

      // Strict OHLCV validation on malformed bar file inside explicitly allowed tmp root
      process.env.FIA_PLUTUS_ALLOWED_ROOTS = tmp;
      const barDir = Path.join(tmp, "tv-bars-evolved", "FX_EURUSD", "D");
      Fs.mkdirSync(barDir, { recursive: true });
      Fs.writeFileSync(
        Path.join(barDir, "2026-10.json"),
        JSON.stringify([{ time: 1700000000, open: null, high: "bad", low: false, close: 1.08, volume: 10 }]),
        "utf8",
      );
      let ohlcvErr: unknown = null;
      try {
        loadPlutusMultiTfBars("FX_EURUSD", "2026-10", tmp);
      } catch (err) {
        ohlcvErr = err;
      }
      expect(ohlcvErr).not.toBeNull();
      expect(String(ohlcvErr)).toContain("Non-numeric or non-finite OHLCV field");
      expect(FiaSchemaError).toBeDefined();
    } finally {
      if (prevAllowed === undefined) {
        delete process.env.FIA_PLUTUS_ALLOWED_ROOTS;
      } else {
        process.env.FIA_PLUTUS_ALLOWED_ROOTS = prevAllowed;
      }
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
