import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Effect } from "effect";
import {
  DEFAULT_PLUTUS_DATA_ROOT,
  FiaSchemaError,
  evaluatePlutusMultiTf,
  makeFiaPlannerLayer,
  planSweRemediation,
  queryRipwireCallerCount,
  type AtomicJeslBugCardV2,
} from "../src/index";

function sha256(s: string): string {
  return createHash("sha256").update(s, "utf-8").digest("hex");
}

function makeFasbBugCard(overrides: Partial<AtomicJeslBugCardV2> & { bug_id: string; slug: string }): AtomicJeslBugCardV2 {
  const { bug_id, slug, ...rest } = overrides;
  return {
    $schema: "AtomicJeslBugCard.v2",
    bug_id,
    slug,
    brain: "FASB",
    triage_lane: "RED_FLAG",
    severity: "HIGH",
    category: "silent_exception_swallow",
    hard_veto_code: "SELF_MIRROR_THEATER",
    file: "src/planner.ts",
    line_start: 10,
    line_end: 20,
    symbol: "makeFiaPlannerLayer",
    quote_sha256: sha256(`${bug_id}:${slug}`),
    ripwire_callers: ["src/cli.ts:120::main"],
    ripwire_blast_hops: { h1: 2, h2: 1, h3: 0 },
    graphify_node_id: `node:src/planner.ts::${bug_id}`,
    graphify_community: "comm-01-core",
    cot_psychology_class: "silent_swallow",
    violated_mpse_ids: ["FAC-AX-06", "BUILD-MPSE-01"],
    notes: "Verified atomic bug card derived from FASB AtomicJeslBugCard.v2 schema for live connector integration testing.",
    notes_author: "deterministic_analyzer",
    companion_md: `${bug_id}-${slug}.md`,
    jesl_verify_card: {
      $schema: "trident-workflow-v1",
      meta: { name: `verify-${bug_id}`, tier: 1 },
      nodes: [{ id: "n1", kind: "check" }],
      edges: [],
      vars: { bug_id },
    },
    fta_eval_spec: {
      anchor: { kind: "mpse", id: `anchor-${bug_id}` },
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
    ...rest,
  };
}

describe("SweFiaConnector & read-only PlutusFiaConnector & /tmp CLI", () => {
  let tmpDir: string;
  let dbPath: string;

  beforeEach(() => {
    tmpDir = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fia-conn-test-"));
    dbPath = Path.join(tmpDir, "fia_state.sqlite");
  });

  afterEach(() => {
    Fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test("SweFiaConnector validates AtomicJeslBugCard.v2, runs FcpDag order, and blocks regressed patch with -1 wall", async () => {
    const cards: AtomicJeslBugCardV2[] = [
      makeFasbBugCard({
        bug_id: "BUG-0001",
        slug: "root-schema-gap",
        severity: "CRITICAL",
        ripwire_callers: ["src/planner.ts:1::a", "src/cli.ts:1::b", "src/store.ts:1::c"],
        ripwire_blast_hops: { h1: 3, h2: 2, h3: 1 },
        pass2_fcp_enrichment: {
          status: "ENRICHED",
          matrix_score: 0.92,
          matrix_action: "ALLOW",
          hard_vetoes: [],
          matched_archetype: "FAC-AP-01",
          risk_prob: 0.12,
          blast_hops: { h1: 3, h2: 2, h3: 1 },
        },
      }),
      makeFasbBugCard({
        bug_id: "BUG-0002",
        slug: "regressed-wrapper",
        severity: "HIGH",
        ripwire_callers: ["src/cli.ts:5::c"],
        ripwire_blast_hops: { h1: 1, h2: 0, h3: 0 },
        pass2_fcp_enrichment: null, // verifies ValidMask leaves absent optional enrichment masked false
      }),
      makeFasbBugCard({
        bug_id: "BUG-0003",
        slug: "leaf-format-bug",
        severity: "MEDIUM",
        ripwire_callers: [],
        ripwire_blast_hops: { h1: 0, h2: 0, h3: 0 },
        pass2_fcp_enrichment: {
          status: "ENRICHED",
          matrix_score: 0.35,
          matrix_action: "ESCALATE",
          hard_vetoes: [],
          matched_archetype: "FAC-AP-09",
          risk_prob: 0.42,
          blast_hops: { h1: 0, h2: 0, h3: 0 },
        },
      }),
    ];

    const layer = makeFiaPlannerLayer(dbPath);
    const result = await Effect.runPromise(
      planSweRemediation({
        sessionId: "swe-audit-1",
        baselineSha256: sha256("baseline-commit"),
        cards,
        dependencies: [
          { upstream: "BUG-0001", downstream: "BUG-0002" },
          { upstream: "BUG-0002", downstream: "BUG-0003" },
        ],
        regressedAttempts: [
          { id: "wall:BUG-0002:attempt1", weight: 2.0, reason: "broke parity test on attempt 1" },
        ],
        semanticScore: 0.86,
      }).pipe(Effect.provide(layer))
    );

    expect(result.cardCount).toBe(3);
    expect(result.orderedBugIds).toEqual(["BUG-0001", "BUG-0002", "BUG-0003"]);
    expect(result.repulsionWallCount).toBe(1);
    expect(result.step.factorSolution?.length).toBe(3);
    expect(result.step.trajectory?.primary.path[0]).toBe("FIX_FIRST");
    // BUG-0002 had a -1 repulsion wall -> FIX_FIRST was masked to -Infinity!
    expect(result.step.trajectory?.primary.path[1]).not.toBe("FIX_FIRST");
    expect(result.state.parentAnchors.length).toBe(2);
    expect(result.state.polarityField.maxWeightDrift).toBe(0);
  });

  test("SweFiaConnector propagates real FASB v2.1.2 '-Infinity' and hard_vetoes fail-closed", async () => {
    const fixturesDir = Path.resolve(import.meta.dir, "fixtures");
    const card1 = JSON.parse(
      Fs.readFileSync(Path.join(fixturesDir, "BUG-0001-missing-valid-mask.jesl.json"), "utf-8")
    ) as unknown;
    const card2 = JSON.parse(
      Fs.readFileSync(Path.join(fixturesDir, "BUG-0002-semantic-spec-betrayal.jesl.json"), "utf-8")
    ) as unknown;

    const layer = makeFiaPlannerLayer(dbPath);
    const result = await Effect.runPromise(
      planSweRemediation({
        sessionId: "swe-real-fasb",
        baselineSha256: sha256("real-fasb-fixture"),
        cards: [card1, card2],
        dependencies: [{ upstream: "BUG-0001", downstream: "BUG-0002" }],
        semanticScore: 0.85,
      }).pipe(Effect.provide(layer))
    );

    expect(result.cardCount).toBe(2);
    expect(result.orderedBugIds).toEqual(["BUG-0001", "BUG-0002"]);
    expect(result.step.action).toBe("HARD_VETO");
    expect(result.step.decision.action).toBe("HARD_DENY");
    expect(result.step.decision.score).toBe(Number.NEGATIVE_INFINITY);
    expect(result.step.decision.codes).toContain("DEGENERATE_AXIS_VARIANCE");
    expect(result.step.decision.codes).toContain("SCHEMA_MISMATCH");
    expect(result.step.factorSolution).toBeNull();
    expect(result.step.trajectory).toBeNull();
  });

  test("F-03: SweFiaConnector wall matching avoids BUG-0001 vs BUG-00010 substring collision", async () => {
    const cards: AtomicJeslBugCardV2[] = [
      makeFasbBugCard({
        bug_id: "BUG-0001",
        slug: "first-bug",
        severity: "CRITICAL",
        ripwire_blast_hops: { h1: 2, h2: 1, h3: 0 },
      }),
      makeFasbBugCard({
        bug_id: "BUG-00010",
        slug: "tenth-bug",
        severity: "HIGH",
        ripwire_blast_hops: { h1: 1, h2: 0, h3: 0 },
      }),
    ];

    const layer = makeFiaPlannerLayer(dbPath);
    const result = await Effect.runPromise(
      planSweRemediation({
        sessionId: "swe-token-boundary",
        baselineSha256: sha256("token-boundary"),
        cards,
        dependencies: [{ upstream: "BUG-0001", downstream: "BUG-00010" }],
        regressedAttempts: [
          { id: "wall:BUG-00010", weight: 2.0, reason: "regressed only BUG-00010" },
        ],
        semanticScore: 0.88,
      }).pipe(Effect.provide(layer))
    );

    expect(result.orderedBugIds).toEqual(["BUG-0001", "BUG-00010"]);
    expect(result.step.trajectory?.primary.path[0]).toBe("FIX_FIRST");
    expect(result.step.trajectory?.primary.path[1]).not.toBe("FIX_FIRST");
  });

  test("F-05: PlutusFiaConnector blocks directory traversal tokens before filesystem access", async () => {
    const layer = makeFiaPlannerLayer(dbPath);
    const travErr = await Effect.runPromise(
      Effect.flip(
        evaluatePlutusMultiTf({
          sessionId: "plutus-trav",
          pair: "../../etc",
          month: "passwd",
        }).pipe(Effect.provide(layer))
      )
    );
    expect(travErr).toBeInstanceOf(FiaSchemaError);
    expect(travErr.code).toBe("SCHEMA_MISMATCH");

    const p3Err = await Effect.runPromise(
      Effect.flip(
        evaluatePlutusMultiTf({
          sessionId: "plutus-p3-trav",
          pair: "FX_EURUSD",
          month: "2026-10",
          p3P4PairPrefix: "../../etc",
          p3P4Monday: "2026-01-05",
        }).pipe(Effect.provide(layer))
      )
    );
    expect(p3Err).toBeInstanceOf(FiaSchemaError);
    expect(p3Err.code).toBe("SCHEMA_MISMATCH");
  });

  test("SweFiaConnector rejects malformed cards and cyclic dependency DAGs fail-closed", async () => {
    const layer = makeFiaPlannerLayer(dbPath);
    const badErr = await Effect.runPromise(
      Effect.flip(
        planSweRemediation({
          sessionId: "swe-bad",
          baselineSha256: sha256("x"),
          cards: [{ $schema: "WrongSchema" }],
        }).pipe(Effect.provide(layer))
      )
    );
    expect(badErr).toBeInstanceOf(FiaSchemaError);

    const cycleErr = await Effect.runPromise(
      Effect.flip(
        planSweRemediation({
          sessionId: "swe-cycle",
          baselineSha256: sha256("y"),
          cards: [
            makeFasbBugCard({ bug_id: "BUG-0001", slug: "a" }),
            makeFasbBugCard({ bug_id: "BUG-0002", slug: "b", ripwire_blast_hops: { h1: 0, h2: 0, h3: 0 } }),
          ],
          dependencies: [
            { upstream: "BUG-0001", downstream: "BUG-0002" },
            { upstream: "BUG-0002", downstream: "BUG-0001" },
          ],
        }).pipe(Effect.provide(layer))
      )
    );
    expect(cycleErr).toBeInstanceOf(FiaSchemaError);
  });

  test("live ripwire caller probe returns > 0 real callers in fia-engine", async () => {
    const repoRoot = Path.resolve(import.meta.dir, "..");
    const count = await queryRipwireCallerCount(repoRoot, "makeFiaPlannerLayer");
    expect(count).toBeGreaterThan(0);
  });

  test("PlutusFiaConnector runs READ-ONLY over real FX_EURUSD 4-TF bars and p3_p4_live status", async () => {
    const plutusRepo = Path.resolve(DEFAULT_PLUTUS_DATA_ROOT, "..");
    const statusBefore = Buffer.from(
      Bun.spawnSync(["git", "-C", plutusRepo, "status", "--short"], {
        stdout: "pipe",
        stderr: "pipe",
      }).stdout
    ).toString("utf-8");

    const layer = makeFiaPlannerLayer(dbPath);
    const res = await Effect.runPromise(
      evaluatePlutusMultiTf({
        sessionId: "plutus-eurusd-2026-10",
        pair: "FX_EURUSD",
        month: "2026-10",
        p3P4Monday: "2026-01-05",
        p3P4PairPrefix: "EURUSD",
        windowBars: 16,
      }).pipe(Effect.provide(layer))
    );

    expect(res.barCounts["1D"]).toBeGreaterThan(0);
    expect(res.barCounts["4H"]).toBeGreaterThan(0);
    expect(res.barCounts["1H"]).toBeGreaterThan(0);
    expect(res.barCounts["30m"]).toBeGreaterThan(0);
    expect(res.catalystStatus?.p3).toBe("FEED_P3_UNAVAILABLE");
    expect(res.sourceSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(res.step.factorSolution?.length).toBe(4);
    for (const v of res.step.factorSolution!) {
      expect(v).toBeGreaterThan(1.0);
      expect(v).toBeLessThan(1.4);
    }
    expect(res.step.trajectory?.primary.path.length).toBe(4);
    expect(res.step.trajectory?.runnerUp).not.toBeNull();
    expect(Number.isFinite(res.step.trajectory!.margin)).toBe(true);
    expect(res.state.parentAnchors.length).toBe(2);

    const statusAfter = Buffer.from(
      Bun.spawnSync(["git", "-C", plutusRepo, "status", "--short"], {
        stdout: "pipe",
        stderr: "pipe",
      }).stdout
    ).toString("utf-8");
    expect(statusAfter).toBe(statusBefore);
  });

  test("live ~/.local/bin/fia-engine CLI executes cleanly from /tmp and fails closed on unanchored step", () => {
    const bin = Path.join(Os.homedir(), ".local", "bin", "fia-engine");

    const helpProc = Bun.spawnSync([bin, "--help"], {
      cwd: "/tmp",
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(helpProc.exitCode).toBe(0);

    const parityProc = Bun.spawnSync([bin, "parity-check"], {
      cwd: "/tmp",
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(parityProc.exitCode).toBe(0);
    const parityJson = JSON.parse(Buffer.from(parityProc.stdout).toString("utf-8")) as {
      ok: boolean;
      maxAbsDiff: number;
    };
    expect(parityJson.ok).toBe(true);
    expect(parityJson.maxAbsDiff).toBeLessThan(1e-6);

    const cliDb = Path.join(tmpDir, "cli_state.sqlite");
    const badStep = Bun.spawnSync([bin, "step", "-", "--db", cliDb], {
      cwd: "/tmp",
      stdin: new TextEncoder().encode(
        JSON.stringify({
          sessionId: "cli-unanchored",
          evidenceTensor: {
            axes: ["A"],
            scales: ["s1", "s2"],
            cells: [
              { axis: "A", scale: "s1", value: 0.7, valid: true, source: "t" },
              { axis: "A", scale: "s2", value: 0.9, valid: true, source: "t" },
            ],
          },
          hardVetoes: [],
          candidateActions: [],
          transitions: {},
          anchorConstraints: [],
          pairwiseEdges: [],
        })
      ),
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(badStep.exitCode).toBe(2);
    const badJson = JSON.parse(Buffer.from(badStep.stdout).toString("utf-8")) as {
      ok: boolean;
      error: string;
    };
    expect(badJson.ok).toBe(false);
    expect(badJson.error).toBe("UNANCHORED_FACTOR_GRAPH");

    const plutusProc = Bun.spawnSync([bin, "plutus-eval", "-", "--db", cliDb], {
      cwd: "/tmp",
      stdin: new TextEncoder().encode(
        JSON.stringify({
          sessionId: "cli-plutus",
          pair: "FX_EURUSD",
          month: "2026-10",
          p3P4Monday: "2026-01-05",
          p3P4PairPrefix: "EURUSD",
        })
      ),
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(plutusProc.exitCode).toBe(0);
    const plutusJson = JSON.parse(Buffer.from(plutusProc.stdout).toString("utf-8")) as {
      ok: boolean;
      barCounts: Record<string, number>;
    };
    expect(plutusJson.ok).toBe(true);
    expect(plutusJson.barCounts["1D"]).toBeGreaterThan(0);

    const inspectProc = Bun.spawnSync([bin, "inspect", "cli-plutus", "--db", cliDb], {
      cwd: "/tmp",
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(inspectProc.exitCode).toBe(0);
    const inspectJson = JSON.parse(Buffer.from(inspectProc.stdout).toString("utf-8")) as {
      ok: boolean;
      state: { sessionId: string; epoch: number; polarityField: { maxWeightDrift: number } };
    };
    expect(inspectJson.ok).toBe(true);
    expect(inspectJson.state.sessionId).toBe("cli-plutus");
    expect(inspectJson.state.epoch).toBe(1);
    expect(inspectJson.state.polarityField.maxWeightDrift).toBe(0);

    const malformedJsonProc = Bun.spawnSync([bin, "step", "-", "--db", cliDb], {
      cwd: "/tmp",
      stdin: new TextEncoder().encode("{not valid json"),
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(malformedJsonProc.exitCode).toBe(2);
    const malformedJson = JSON.parse(Buffer.from(malformedJsonProc.stdout).toString("utf-8")) as {
      ok: boolean;
      error: string;
    };
    expect(malformedJson.ok).toBe(false);
    expect(malformedJson.error).toBe("SCHEMA_MISMATCH");

    const missingTensorProc = Bun.spawnSync([bin, "step", "-", "--db", cliDb], {
      cwd: "/tmp",
      stdin: new TextEncoder().encode(JSON.stringify({ sessionId: "cli-plutus" })),
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(missingTensorProc.exitCode).toBe(2);
    const missingTensorJson = JSON.parse(Buffer.from(missingTensorProc.stdout).toString("utf-8")) as {
      ok: boolean;
      error: string;
      message: string;
    };
    expect(missingTensorJson.ok).toBe(false);
    expect(missingTensorJson.error).toBe("SCHEMA_MISMATCH");
    expect(missingTensorJson.message).toContain("evidenceTensor");
  });

  test("FE-01: SweFiaConnector fails closed on non-array/unknown hard_vetoes and HARD_DENY finite score", async () => {
    const layer = makeFiaPlannerLayer(dbPath);
    for (const badVetoes of ["not-an-array", ["BOGUS_VETO"], 123]) {
      const badCard = {
        ...makeFasbBugCard({ bug_id: "BUG-0001", slug: "bad-vetoes" }),
        pass2_fcp_enrichment: {
          status: "ENRICHED",
          matrix_score: 0.9,
          matrix_action: "ALLOW",
          hard_vetoes: badVetoes,
          matched_archetype: "FAC-AP-01",
          risk_prob: 0.1,
          blast_hops: { h1: 1, h2: 0, h3: 0 },
        },
      };
      const err = await Effect.runPromise(
        Effect.flip(
          planSweRemediation({
            sessionId: `swe-fe01-${String(badVetoes)}`,
            baselineSha256: sha256("fe01"),
            cards: [badCard],
          }).pipe(Effect.provide(layer))
        )
      );
      expect(err).toBeInstanceOf(FiaSchemaError);
      expect(err.code).toBe("SCHEMA_MISMATCH");
    }

    const hardDenyFinite = makeFasbBugCard({
      bug_id: "BUG-0001",
      slug: "hard-deny-finite",
      pass2_fcp_enrichment: {
        status: "SHIP_BLOCKED",
        matrix_score: 0.9,
        matrix_action: "HARD_DENY",
        hard_vetoes: [],
        matched_archetype: "FAC-AP-01",
        risk_prob: 0.9,
        blast_hops: { h1: 1, h2: 0, h3: 0 },
      },
    });
    const denyRes = await Effect.runPromise(
      planSweRemediation({
        sessionId: "swe-fe01-hard-deny",
        baselineSha256: sha256("fe01-hd"),
        cards: [hardDenyFinite],
        semanticScore: 0.9,
      }).pipe(Effect.provide(layer))
    );
    expect(denyRes.step.action).toBe("HARD_VETO");
    expect(denyRes.step.decision.action).toBe("HARD_DENY");
    expect(denyRes.step.decision.score).toBe(Number.NEGATIVE_INFINITY);
    expect(denyRes.step.decision.codes).toContain("SCHEMA_MISMATCH");

    const posInfCard = makeFasbBugCard({
      bug_id: "BUG-0001",
      slug: "pos-inf-score",
      pass2_fcp_enrichment: {
        status: "ENRICHED",
        matrix_score: "Infinity",
        matrix_action: "ALLOW",
        hard_vetoes: [],
        matched_archetype: "FAC-AP-01",
        risk_prob: 0.1,
        blast_hops: { h1: 1, h2: 0, h3: 0 },
      },
    });
    const infRes = await Effect.runPromise(
      planSweRemediation({
        sessionId: "swe-fe01-pos-inf",
        baselineSha256: sha256("fe01-pos-inf"),
        cards: [posInfCard],
        semanticScore: 0.9,
      }).pipe(Effect.provide(layer))
    );
    expect(infRes.step.action).toBe("HARD_VETO");
    expect(infRes.step.decision.action).toBe("HARD_DENY");
    expect(infRes.step.decision.score).toBe(Number.NEGATIVE_INFINITY);
    expect(infRes.step.decision.codes).toContain("SCHEMA_MISMATCH");
  });

  test("FE-02: PlutusFiaConnector confines dataRoot against allowed roots before FS access", async () => {
    const layer = makeFiaPlannerLayer(dbPath);
    const err = await Effect.runPromise(
      Effect.flip(
        evaluatePlutusMultiTf({
          sessionId: "plutus-fe02-etc",
          pair: "FX_EURUSD",
          month: "2026-12",
          dataRoot: "/etc",
        }).pipe(Effect.provide(layer))
      )
    );
    expect(err).toBeInstanceOf(FiaSchemaError);
    expect(err.code).toBe("SCHEMA_MISMATCH");
    expect(err.message).toContain("outside allowed roots");
  });

  test("BUG-0002 (fasb): PlutusFiaConnector rejects null/string/boolean OHLCV values instead of coercing to 0", async () => {
    const fakeRoot = Path.join(tmpDir, "fake_plutus");
    for (const tfDir of ["D", "240", "60", "30"]) {
      const dir = Path.join(fakeRoot, "tv-bars-evolved", "FX_TEST", tfDir);
      Fs.mkdirSync(dir, { recursive: true });
      const badVal = tfDir === "D" ? null : tfDir === "240" ? "" : tfDir === "60" ? false : 1.1;
      Fs.writeFileSync(
        Path.join(dir, "2026-10.json"),
        JSON.stringify([
          { time: 1700000000, open: 1.0, high: 1.2, low: 0.9, close: badVal, volume: 100 },
        ]),
        "utf-8"
      );
    }
    const prevAllowed = process.env.FIA_PLUTUS_ALLOWED_ROOTS;
    process.env.FIA_PLUTUS_ALLOWED_ROOTS = fakeRoot;
    try {
      const layer = makeFiaPlannerLayer(dbPath);
      const err = await Effect.runPromise(
        Effect.flip(
          evaluatePlutusMultiTf({
            sessionId: "plutus-bad-ohlcv",
            pair: "FX_TEST",
            month: "2026-10",
            dataRoot: fakeRoot,
          }).pipe(Effect.provide(layer))
        )
      );
      expect(err).toBeInstanceOf(FiaSchemaError);
      expect(err.code).toBe("SCHEMA_MISMATCH");
      expect(err.message).toContain("close");
    } finally {
      if (prevAllowed === undefined) {
        delete process.env.FIA_PLUTUS_ALLOWED_ROOTS;
      } else {
        process.env.FIA_PLUTUS_ALLOWED_ROOTS = prevAllowed;
      }
    }
  });
});
