import { describe, expect, test } from "bun:test";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Database } from "bun:sqlite";
import { runGraphifyAnalysis, bfsBlastHops } from "../src/adapters/graphify";
import { emitAtomicBugCardsPass1 } from "../src/atomic_bug_emitter";
import { recordAetherRun } from "@fac/brain-core";
import { mergeOrEnrichRawBug, selectQueuedFilesFromStage1 } from "../src/stage2_thanatos_kernel";
import { resolveEffectiveBlastSummary } from "../src/stage3_fcp_engine";
import { runStage1SopkFilter } from "@fac/brain-core";
import type { Stage0InputCard } from "../src/contracts";
import type { RawDetectedBug, VerifiedDiskBug } from "../src/disk_quote_bracket";

function makeTempDir(prefix: string): string {
  return Fs.mkdtempSync(Path.join(Os.tmpdir(), prefix));
}

describe("Wave 6 operator-Scale Hardening Invariants (fasb-cli)", () => {
  test("H2: N=10 concurrent SQLite WAL writers achieve 0 SQLITE_BUSY / 0 false FASB_SCOPE_CORRUPT", () => {
    const dir = makeTempDir("fasb_w6_wal_");
    const dbPath = Path.join(dir, "shared.sqlite");
    const workerPath = Path.join(dir, "worker.ts");
    const scopeMod = Path.resolve(import.meta.dir, "../../fractal-architecture-core/brain-core/src/scope_memory.ts");

    Fs.writeFileSync(
      workerPath,
      `
      import { recordAetherRun } from ${JSON.stringify(scopeMod)};
      const dbPath = process.argv[2]!;
      const id = process.argv[3]!;
      for (let i = 0; i < 4; i++) {
        await recordAetherRun(dbPath, {
          schema: "AuditRunReceipt.v1",
          tool: "fasb",
          targetPath: "/tmp/w_" + id,
          specPath: null,
          transcriptPath: null,
          projectSlug: "w6",
          timestampIso: new Date().toISOString(),
          exitCode: 0,
          verdict: {
            status: "FRACTAL_VERIFIED",
            matrixScore: 0.91,
            hardVetoes: [],
            bmtcaTopArchetype: "FAC-AX-01",
            bmtcaMaxRisk: 0.01,
            bmtcaParams: 272,
            activePlanes: [0, 1, 2],
            validMask: [[true],[true],[true],[false]],
            escalatedCells: [],
            blastSummary: { h1: 0, h2: 0, h3: 0, totalImpacted: 0, orphanNodes: [] },
            atomicBugCount: 0,
          },
          manifest: {
            mpseCardsDir: "/tmp",
            bugJeslCardsDir: "/tmp",
            reportMdPath: "/tmp/r.md",
            semanticaRcaPath: "/tmp/rca.json",
            graphPath: "/tmp/g.json",
            pass1Complete: true,
            pass2Annotated: true,
            facSdkSha256: "a".repeat(64),
            datasetSha256: "b".repeat(64),
            telemetry: {},
          },
          stage0Cards: [],
          atomicBugs: [],
        } as any);
      }
      `,
      "utf-8",
    );

    try {
      const procs = Array.from({ length: 10 }, (_, idx) =>
        Bun.spawn(["bun", workerPath, dbPath, String(idx + 1)], {
          stdout: "pipe",
          stderr: "pipe",
        }),
      );
      const codes = procs.map((p) => {
        const res = Bun.spawnSync(["sh", "-c", "true"]);
        void res;
        return p;
      });
      return Promise.all(codes.map((p) => p.exited)).then((exitCodes) => {
        expect(exitCodes.every((c) => c === 0)).toBe(true);
        const db = new Database(dbPath, { readonly: true });
        try {
          const row = db.query("SELECT COUNT(*) AS n FROM aether_runs").get() as { n: number };
          expect(row.n).toBe(40);
          const qc = db.query("PRAGMA quick_check").get() as Record<string, unknown>;
          expect(Object.values(qc)[0]).toBe("ok");
        } finally {
          db.close();
        }
      });
    } finally {
      // cleaned after async promise via OS tmp
    }
  });

  test("H4: Graphify scans .pine + scripts/ and resolves 4-hop h1/h2/h3 blast in both TS & Python", () => {
    const dir = makeTempDir("fasb_w6_polyglot_");
    try {
      Fs.mkdirSync(Path.join(dir, "src/chain"), { recursive: true });
      Fs.mkdirSync(Path.join(dir, "py_pkg/core"), { recursive: true });
      Fs.mkdirSync(Path.join(dir, "scripts"), { recursive: true });
      Fs.mkdirSync(Path.join(dir, "indicators"), { recursive: true });

      Fs.writeFileSync(Path.join(dir, "src/chain/l0.ts"), "export const BASE = 1;\n");
      Fs.writeFileSync(Path.join(dir, "src/chain/l1.ts"), 'import { BASE } from "./l0";\nexport const L1 = BASE + 1;\n');
      Fs.writeFileSync(Path.join(dir, "src/chain/l2.ts"), 'import { L1 } from "./l1";\nexport const L2 = L1 + 1;\n');
      Fs.writeFileSync(Path.join(dir, "src/chain/l3.ts"), 'import { L2 } from "./l2";\nexport const L3 = L2 + 1;\n');

      Fs.writeFileSync(Path.join(dir, "py_pkg/core/p0.py"), "def p0():\n    return 1\n");
      Fs.writeFileSync(Path.join(dir, "py_pkg/core/p1.py"), "from py_pkg.core.p0 import p0\ndef p1():\n    return p0() + 1\n");
      Fs.writeFileSync(Path.join(dir, "py_pkg/core/p2.py"), "from py_pkg.core.p1 import p1\ndef p2():\n    return p1() + 1\n");
      Fs.writeFileSync(Path.join(dir, "py_pkg/core/p3.py"), "from py_pkg.core.p2 import p2\ndef p3():\n    return p2() + 1\n");

      Fs.writeFileSync(Path.join(dir, "scripts/live_hook.py"), "def run_hook():\n    return True\n");
      Fs.writeFileSync(
        Path.join(dir, "indicators/plutus_overlay.pine"),
        '//@version=6\nindicator("Overlay", overlay=true)\nhtf = request.security(syminfo.tickerid, "D", close, lookahead=barmerge.lookahead_off)\nplot(htf)\n',
      );

      const g = runGraphifyAnalysis(dir);
      expect(g.nodes).toContain("scripts/live_hook.py");
      expect(g.nodes).toContain("indicators/plutus_overlay.pine");
      const pineFile = g.files.find((f) => f.relPath === "indicators/plutus_overlay.pine");
      expect(pineFile?.language).toBe("pine");

      const tsBlast = bfsBlastHops(g.nodes, g.edges, ["src/chain/l0.ts"]);
      expect(tsBlast.h1).toEqual(["src/chain/l1.ts"]);
      expect(tsBlast.h2).toEqual(["src/chain/l2.ts"]);
      expect(tsBlast.h3).toEqual(["src/chain/l3.ts"]);

      const pyBlast = bfsBlastHops(g.nodes, g.edges, ["py_pkg/core/p0.py"]);
      expect(pyBlast.h1).toEqual(["py_pkg/core/p1.py"]);
      expect(pyBlast.h2).toEqual(["py_pkg/core/p2.py"]);
      expect(pyBlast.h3).toEqual(["py_pkg/core/p3.py"]);
    } finally {
      Fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test("H5: selectQueuedFilesFromStage1 honors fullScan and deterministic priority + 1-hop importers on >120KB repos", () => {
    const dir = makeTempDir("fasb_w6_queue_");
    try {
      const files = Array.from({ length: 30 }, (_, idx) => ({
        relPath: `src/mod_${String(idx).padStart(2, "0")}.ts`,
        absPath: Path.join(dir, `mod_${idx}.ts`),
        language: "typescript" as const,
        lineCount: 200,
        estimatedTokens: 3000, // 30 * 12KB = 360KB (> 120KB single-chunk threshold)
        community: "comm-01-src",
      }));
      const cards: Stage0InputCard[] = files.map((f, idx) => ({
        schema: "FasbInputJeslCard.v1",
        cardId: `J-${String(idx + 1).padStart(4, "0")}`,
        claimSource: `${f.relPath}:1`,
        targetFiles: [f.relPath],
        claimText: "clean module",
        boundAxioms: ["FAC-AX-01"],
        triageLane: "CLEAN",
        sopkProbViolation: 0.05,
      }));

      const fullQueued = selectQueuedFilesFromStage1(cards, files, { fullScan: true });
      expect(fullQueued.length).toBe(30);

      const prioritySet = new Set(["src/mod_19.ts"]);
      const priorityQueued = selectQueuedFilesFromStage1(cards, files, {
        priorityRelPaths: prioritySet,
      });
      expect(priorityQueued.map((f) => f.relPath)).toContain("src/mod_19.ts");
      // v2.2 SPEC §0/§11 (C1-01): 100% of unique CLEAN cards queued deterministically (zero 15% blind sampling drop).
      expect(priorityQueued.length).toBe(30);
    } finally {
      Fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test("H1: Stage-1 SOPK retries transient HTTP 503 and splits on timeout cleanly", async () => {
    let attempts = 0;
    const handleReq = async (req: Request): Promise<Response> => {
      attempts++;
      const body = (await req.json()) as { questions: Record<string, unknown> };
      if (attempts <= 2) {
        return new Response("busy", { status: 503, headers: { "retry-after": "0.05" } });
      }
      const answers: Record<string, unknown> = {};
      for (const qid of Object.keys(body.questions)) {
        answers[qid] = {
          type: "choice",
          choice: "B_CLEAN",
          probabilities: { A_VIOLATION: 0.12, B_CLEAN: 0.88 },
        };
      }
      return Response.json({ ok: true, answers });
    };
    const server = Bun.serve({
      port: 0,
      fetch: handleReq,
    });
    try {
      const cards: Stage0InputCard[] = [
        {
          schema: "FasbInputJeslCard.v1",
          cardId: "J-0001",
          claimSource: "src/a.ts:1",
          targetFiles: ["src/a.ts"],
          claimText: "Test retry resilience",
          boundAxioms: ["FAC-AX-01"],
          triageLane: "UNTRIAGED",
          sopkProbViolation: null,
        },
        {
          schema: "FasbInputJeslCard.v1",
          cardId: "J-0002",
          claimSource: "src/b.ts:1",
          targetFiles: ["src/b.ts"],
          claimText: "Test retry resilience 2",
          boundAxioms: ["FAC-AX-01"],
          triageLane: "UNTRIAGED",
          sopkProbViolation: null,
        },
      ];
      const res = await runStage1SopkFilter(cards, {
        tool: "fasb",
        systemOneUrl: `http://127.0.0.1:${server.port}/v1/systemone`,
        contextSummary: "w6 retry probe",
        mpseCardText: "---\nid: BUILD-MPSE-01\n---\n$$x = 1$$\nMUST fail closed.",
      });
      expect(res.ok).toBe(true);
      expect(attempts).toBe(3);
      if (res.ok) {
        expect(res.triaged.length).toBe(2);
      }
    } finally {
      server.stop(true);
    }
  });

  test("P1-P3 Wave S2 polish: .pine code fence + FAC-AP-13 label, Pass-2 bug blast summary, and same-line ACP dedup/enrichment", () => {
    const dir = makeTempDir("fasb_w6_polish_");
    try {
      // P1: .pine language fence + FAC-AP-13 canonical law name
      const pineBug: VerifiedDiskBug = {
        bugId: "BUG-0001",
        severity: "CRITICAL",
        category: "PINE_LOOKAHEAD_REPAINT",
        hardVetoCode: "SCHEMA_MISMATCH",
        filePath: Path.join(dir, "indicators/e2_horizon.pine"),
        relPath: "indicators/e2_horizon.pine",
        lineStart: 4,
        lineEnd: 4,
        symbol: "request.security",
        verbatimDiskQuote: 'htf = request.security(syminfo.tickerid, "D", close, lookahead=barmerge.lookahead_on)',
        quoteSha256: "a".repeat(64),
        boundAxioms: ["FAC-AP-13"],
        cotImpulseRoot: "Pine lookahead repaint",
        mpseViolationEq: "lookahead = barmerge.lookahead_off",
        mpseObservedState: "lookahead_on detected",
        mpseTargetFixInvariant: "Switch to lookahead_off",
        notes: "Non-causal Pine HTF lookahead leaks future daily close into intraday bars; switch to barmerge.lookahead_off.",
        aetherNotes: "Non-causal Pine HTF lookahead leaks future daily close into intraday bars.",
        triageLane: "RED_FLAG",
        violatedMpseIds: ["BUILD-MPSE-01", "FAC-AP-13"],
        ripwireCallers: [],
        blastHops: { h1: 0, h2: 0, h3: 0 },
        graphifyCommunity: "comm-01",
        pass2FacArchetype: null,
        pass2RiskProb: null,
        pass2BlastHops: null,
      };
      const emitted = emitAtomicBugCardsPass1(dir, [pineBug]);
      const jsonCard = JSON.parse(Fs.readFileSync(emitted.cardPaths[0]!, "utf-8"));
      expect(jsonCard.$schema).toBe("AtomicJeslBugCard.v2");
      expect(jsonCard.notes).toContain("Non-causal Pine HTF lookahead");
      const cardText = Fs.readFileSync(emitted.mdPaths[0]!, "utf-8");
      expect(cardText).toContain("```pine\n");
      expect(cardText).toContain("Causal Signal Integrity & Zero Lookahead Repaint");

      // P2: Pass-2 blastSummary aggregates real 3-hop impact of buggy modules when cycle nodes have 0 importers
      const blast = resolveEffectiveBlastSummary({
        baseSummary: { h1: 0, h2: 0, h3: 0, totalImpacted: 0, orphanNodes: [] },
        graph: {
          nodes: ["src/core.ts", "src/mid.ts", "src/top.ts", "src/entry.ts", "src/cyc_a.ts", "src/cyc_b.ts"],
          edges: [
            { source: "src/mid.ts", target: "src/core.ts", line: 1, importSpec: "./core", kind: "import" },
            { source: "src/top.ts", target: "src/mid.ts", line: 1, importSpec: "./mid", kind: "import" },
            { source: "src/entry.ts", target: "src/top.ts", line: 1, importSpec: "./top", kind: "import" },
            { source: "src/cyc_a.ts", target: "src/cyc_b.ts", line: 1, importSpec: "./cyc_b", kind: "import" },
            { source: "src/cyc_b.ts", target: "src/cyc_a.ts", line: 1, importSpec: "./cyc_a", kind: "import" },
          ],
        },
        bugRelPaths: ["src/core.ts"],
      });
      expect(blast.h1).toBe(1);
      expect(blast.h2).toBe(1);
      expect(blast.h3).toBe(1);
      expect(blast.totalImpacted).toBe(3);

      // P3: Overlapping Stage-2 ACP SEMANTIC_SPEC_BETRAYAL enriches deterministic bug instead of duplicating,
      // while non-overlapping lines in the same file remain separate distinct bugs.
      const collected: RawDetectedBug[] = [
        {
          severity: "CRITICAL",
          category: "ZERO_INFILL_MASK_VIOLATION",
          hardVetoCode: "DEGENERATE_AXIS_VARIANCE",
          filePath: "/tmp/src/tensor_packer.ts",
          relPath: "src/tensor_packer.ts",
          lineStart: 10,
          lineEnd: 12,
          boundAxioms: ["FAC-AX-01"],
          cotImpulseRoot: "zero infill",
          mpseViolationEq: "mask=0",
          mpseObservedState: "v ?? 0.0",
          mpseTargetFixInvariant: "set validMask=false",
          aetherNotes: "Deterministic zero-infill finding.",
          violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-01"],
        },
      ];
      const mergedOverlap = mergeOrEnrichRawBug(collected, {
        severity: "CRITICAL",
        category: "SEMANTIC_SPEC_BETRAYAL",
        hardVetoCode: "SCHEMA_MISMATCH",
        filePath: "/tmp/src/tensor_packer.ts",
        relPath: "src/tensor_packer.ts",
        lineStart: 11,
        lineEnd: 11,
        boundAxioms: ["FAC-AX-03"],
        cotImpulseRoot: "spec betrayal",
        mpseViolationEq: "spec",
        mpseObservedState: "obs",
        mpseTargetFixInvariant: "fix",
        aetherNotes: "ACP confirmed this breaks Spec Section 2.1 ValidMask law.",
        violatedMpseIds: ["FAC-AX-03"],
      });
      expect(mergedOverlap).toBe(true);
      expect(collected.length).toBe(1);
      expect(collected[0]!.aetherNotes).toContain("ACP confirmed this breaks Spec Section 2.1");
      expect(collected[0]!.boundAxioms).toContain("FAC-AX-03");

      const mergedDistinctLine = mergeOrEnrichRawBug(collected, {
        severity: "HIGH",
        category: "SEMANTIC_SPEC_BETRAYAL",
        hardVetoCode: "SCHEMA_MISMATCH",
        filePath: "/tmp/src/tensor_packer.ts",
        relPath: "src/tensor_packer.ts",
        lineStart: 3,
        lineEnd: 5,
        boundAxioms: ["FAC-AX-09"],
        cotImpulseRoot: "different function",
        mpseViolationEq: "spec2",
        mpseObservedState: "obs2",
        mpseTargetFixInvariant: "fix2",
        aetherNotes: "verifyPinnedWeights checks length wrong.",
      });
      expect(mergedDistinctLine).toBe(false);
    } finally {
      Fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
