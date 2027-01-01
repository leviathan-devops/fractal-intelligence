import { describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { bfsBlastHops, runGraphifyAnalysis } from "../src/adapters/graphify";
import {
  listAetherRuns,
  listOpenFindings,
  recordAetherRun,
  resolveGitContext,
  resolveScopeFinding,
} from "@fac/brain-core";
import { analyzeTranscriptJsonl, enrichSemanticaRcaPass2 } from "../src/semantica_rca_builder";
import { verifySingleDiskQuote } from "../src/disk_quote_bracket";
import { AcpShardSessionPool, applyModelConfigIfSupported, partitionInto250kShards } from "@fac/brain-core";
import { emitAtomicBugCardsPass1 } from "../src/atomic_bug_emitter";
import { extractDiskSlice } from "../src/stage2_thanatos_kernel";
import { runStage1SopkFilter } from "@fac/brain-core";
import { createEmptyTelemetryCounters, type AuditRunReceipt } from "../src/contracts";

const FASB_REPO = Path.resolve(import.meta.dir, "..");

function makeTmp(prefix: string): string {
  return Fs.mkdtempSync(Path.join(Os.tmpdir(), prefix));
}

describe("W5-FIX8 8-bug convergence tests", () => {
  test("BUG-0001: bfsBlastHops traverses reverse import edges (target -> importers) in h1/h2", () => {
    const nodes = ["a.ts", "b.ts", "c.ts", "d.ts"];
    const edges = [
      { source: "a.ts", target: "b.ts", line: 1, importSpec: "./b", kind: "imports" },
      { source: "b.ts", target: "c.ts", line: 1, importSpec: "./c", kind: "imports" },
      { source: "c.ts", target: "d.ts", line: 1, importSpec: "./d", kind: "imports" },
    ];
    const blast = bfsBlastHops(nodes, edges, ["c.ts"]);
    expect(blast.h1).toEqual(["b.ts"]);
    expect(blast.h2).toEqual(["a.ts"]);
    expect(blast.h3).toEqual([]);
    expect(blast.totalImpacted).toBe(2);

    const graph = runGraphifyAnalysis(FASB_REPO);
    const contractsBlast = bfsBlastHops(graph.nodes, graph.edges, ["src/contracts.ts"]);
    expect(contractsBlast.h1).toContain("src/cli.ts");
    expect(contractsBlast.h1).toContain("src/stage0_distiller.ts");
    expect(contractsBlast.h1).toContain("src/stage2_thanatos_kernel.ts");
    expect(contractsBlast.h1).toContain("src/stage3_fcp_engine.ts");
  });

  test("BUG-0002: Graphify positive control fails closed on 0-symbol or unresolved-relative-import repos", () => {
    const tmp = makeTmp("fasb_bug2_");
    try {
      const commentOnly = Path.join(tmp, "comment_only");
      Fs.mkdirSync(Path.join(commentOnly, "src"), { recursive: true });
      Fs.writeFileSync(Path.join(commentOnly, "src", "empty.ts"), "// no declarations here\n", "utf-8");
      expect(() => runGraphifyAnalysis(commentOnly)).toThrow(/FASB_GRAPH_POSITIVE_ZERO/);

      const brokenRel = Path.join(tmp, "broken_rel");
      Fs.mkdirSync(Path.join(brokenRel, "src"), { recursive: true });
      Fs.writeFileSync(
        Path.join(brokenRel, "src", "a.ts"),
        'import { missing } from "./nonexistent";\nexport const x = missing();\n',
        "utf-8"
      );
      expect(() => runGraphifyAnalysis(brokenRel)).toThrow(/FASB_GRAPH_POSITIVE_ZERO/);

      const singleFile = Path.join(tmp, "single_file");
      Fs.mkdirSync(Path.join(singleFile, "src"), { recursive: true });
      Fs.writeFileSync(
        Path.join(singleFile, "src", "ok.ts"),
        'import { join } from "node:path";\n// import { fake } from "./missing";\n/* import { fake2 } from "./missing"; */\nexport function joinOk(a: string, b: string): string { return join(a, b); }\n',
        "utf-8"
      );
      const res = runGraphifyAnalysis(singleFile);
      expect(res.symbolCount).toBeGreaterThan(0);
      expect(res.edges.length).toBe(0);
      expect(res.positiveControlPassed).toBe(true);
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("BUG-0003 & BUG-0005: Stage-1 fails closed on empty M_spec and conditions :8090 state on M_spec <= 16KB", async () => {
    await expect(
      runStage1SopkFilter([], {
        tool: "fasb",
        contextSummary: "test",
        mpseCardText: "   ",
      })
    ).rejects.toThrow(/FASB_STAGE1_MISSING_MSPEC/);

    const cliSrc = Fs.readFileSync(Path.join(FASB_REPO, "src", "cli.ts"), "utf-8");
    const cmdAuditSlice = cliSrc.slice(cliSrc.indexOf("async function cmdAudit"), cliSrc.indexOf("async function cmdTriage"));
    expect(cmdAuditSlice.indexOf("validateDistilledMpseCards")).toBeLessThan(
      cmdAuditSlice.indexOf("runStage1SopkFilter")
    );
    const cmdTriageSlice = cliSrc.slice(cliSrc.indexOf("async function cmdTriage"), cliSrc.indexOf("function cmdBlast"));
    expect(cmdTriageSlice.indexOf("validateDistilledMpseCards")).toBeLessThan(
      cmdTriageSlice.indexOf("runStage1SopkFilter")
    );
  });

  test("BUG-0004: ScopeMemory migrates legacy WAL DB, rejects corrupt schema, tracks git + resolution", async () => {
    const tmp = makeTmp("fasb_bug4_");
    try {
      // 1) Legacy WAL DB migration
      const legacyDbPath = Path.join(tmp, "legacy.sqlite");
      const legacyDb = new Database(legacyDbPath);
      legacyDb.exec(`
        CREATE TABLE aether_runs (
          run_id TEXT PRIMARY KEY, tool TEXT NOT NULL, target_path TEXT NOT NULL,
          spec_path TEXT, transcript_path TEXT, project_slug TEXT,
          verdict_status TEXT NOT NULL, matrix_score TEXT NOT NULL, exit_code INTEGER NOT NULL,
          atomic_bug_count INTEGER NOT NULL, timestamp_iso TEXT NOT NULL, receipt_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE TABLE scope_findings (
          finding_id TEXT PRIMARY KEY, run_id TEXT NOT NULL, tool TEXT NOT NULL, bug_id TEXT NOT NULL,
          severity TEXT NOT NULL, category TEXT NOT NULL, file_path TEXT NOT NULL,
          line_start INTEGER NOT NULL, line_end INTEGER NOT NULL, quote_sha256 TEXT NOT NULL,
          cot_impulse_root TEXT NOT NULL, mpse_violation_eq TEXT NOT NULL,
          pass2_fac_archetype TEXT, pass2_risk_prob REAL, created_at TEXT NOT NULL
        );
      `);
      legacyDb.close();

      const nonGitTarget = Path.join(tmp, "non_git_repo");
      Fs.mkdirSync(nonGitTarget, { recursive: true });
      expect(await resolveGitContext(nonGitTarget)).toEqual({ gitBranch: "", gitCommit: "" });

      const fasbGit = await resolveGitContext(FASB_REPO);
      expect(fasbGit.gitBranch.length).toBeGreaterThan(0);
      expect(fasbGit.gitCommit.length).toBe(40);

      const receipt: AuditRunReceipt = {
        schema: "AuditRunReceipt.v1",
        tool: "fasb",
        targetPath: FASB_REPO,
        exitCode: 2,
        timestampIso: new Date().toISOString(),
        manifest: {
          mpseCardsDir: "/tmp/m",
          bugJeslCardsDir: "/tmp/b",
          reportMdPath: "/tmp/r.md",
          semanticaRcaPath: "/tmp/s.json",
          graphPath: "/tmp/g.json",
          pass1Complete: true,
          pass2Annotated: true,
          facSdkSha256: "a".repeat(64),
          datasetSha256: "b".repeat(64),
          telemetry: createEmptyTelemetryCounters(),
        },
        stage0Cards: [],
        atomicBugs: [
          {
            bugId: "BUG-0001",
            severity: "HIGH",
            category: "SEMANTIC_SPEC_BETRAYAL",
            filePath: "src/cli.ts",
            lineStart: 1,
            lineEnd: 2,
            verbatimDiskQuote: "x",
            quoteSha256: "c".repeat(64),
            boundAxioms: ["FAC-AX-01"],
            cotImpulseRoot: "root",
            mpseViolationEq: "eq",
            mpseObservedState: "obs",
            mpseTargetFixInvariant: "fix",
            notes: "Semantic spec betrayal confirmed at src/cli.ts:1-2; enforce spec contract.",
            pass2FacArchetype: "FAC-AP-16",
            pass2RiskProb: 0.99,
            pass2BlastHops: { h1: 1, h2: 0, h3: 0 },
          },
        ],
        verdict: {
          status: "SHIP_BLOCKED",
          matrixScore: "-Infinity",
          hardVetoes: ["SCHEMA_MISMATCH"],
          bmtcaTopArchetype: "FAC-AP-16",
          bmtcaMaxRisk: 0.99,
          bmtcaParams: 272,
          activePlanes: [0, 1, 2],
          validMask: [[true], [true], [true], [false]],
          escalatedCells: [],
          blastSummary: { h1: 1, h2: 0, h3: 0, totalImpacted: 1, orphanNodes: [] },
          atomicBugCount: 1,
        },
      };

      const rec = await recordAetherRun(legacyDbPath, receipt);
      expect(rec.rowCount).toBe(2);
      const runs = await listAetherRuns(legacyDbPath, 5);
      expect(runs.length).toBe(1);
      expect(runs[0]!["git_branch"]).toBe(fasbGit.gitBranch);

      const openBefore = await listOpenFindings(legacyDbPath, { targetPath: FASB_REPO });
      expect(openBefore.length).toBe(1);
      const fid = String(openBefore[0]!["finding_id"]);
      expect(await resolveScopeFinding(legacyDbPath, fid)).toBe(true);
      expect((await listOpenFindings(legacyDbPath, { targetPath: FASB_REPO })).length).toBe(0);
      // Re-recording an identical resolved defect on the same repo/branch preserves RESOLVED status
      await recordAetherRun(legacyDbPath, receipt);
      expect((await listOpenFindings(legacyDbPath, { targetPath: FASB_REPO })).length).toBe(0);

      // 2) Truncated schema missing required core columns throws FASB_SCOPE_CORRUPT (zero invented columns)
      const corruptDbPath = Path.join(tmp, "corrupt.sqlite");
      const corruptDb = new Database(corruptDbPath);
      corruptDb.exec("CREATE TABLE scope_findings (finding_id TEXT);");
      corruptDb.close();
      await expect(listOpenFindings(corruptDbPath)).rejects.toThrow(/FASB_SCOPE_CORRUPT/);

      // 3) Raw non-SQLite byte corruption throws FASB_SCOPE_CORRUPT
      const junkDbPath = Path.join(tmp, "junk.sqlite");
      Fs.writeFileSync(junkDbPath, "NOT_A_VALID_SQLITE_DATABASE_HEADER", "utf-8");
      await expect(listOpenFindings(junkDbPath)).rejects.toThrow(/FASB_SCOPE_CORRUPT/);
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("BUG-0006: analyzeTranscriptJsonl captures bounded <=4KB raw CoT excerpt and Stage-2 prompt includes it", async () => {
    const emptyTx = await analyzeTranscriptJsonl(null);
    expect(emptyTx.transcriptPresent).toBe(false);
    expect(emptyTx.rawCotExcerpt).toBe("");
    expect(emptyTx.cotDefectScores).toEqual({
      selfMirrorSubstitution: null,
      silentFallbackDegradation: null,
      proseOverMathRatio: null,
      linearCpuGuessing: null,
      meanRegressionMush: null,
      unsealedInvariantDrift: null,
    });

    const tmp = makeTmp("fasb_bug6_");
    try {
      const txPath = Path.join(tmp, "tx.jsonl");
      const bigThought = "Thinking about flattening 1d matrix instead of 4x6. ".repeat(150);
      Fs.writeFileSync(
        txPath,
        JSON.stringify({ role: "assistant", thinking: bigThought, content: "Done." }) + "\n",
        "utf-8"
      );
      const analysis = await analyzeTranscriptJsonl(txPath);
      expect(analysis.transcriptPresent).toBe(true);
      expect(analysis.rawCotExcerpt.length).toBeGreaterThan(100);
      expect(analysis.rawCotExcerpt.length).toBeLessThanOrEqual(4096);
      expect(analysis.rawCotExcerpt).toContain("flattening 1d matrix");
      expect(analysis.cotDefectScores.linearCpuGuessing).toBeGreaterThan(0.5);
      expect(analysis.cotDefectScores.selfMirrorSubstitution).toBeLessThan(0.05);

      const stage2Src = Fs.readFileSync(Path.join(FASB_REPO, "src", "stage2_thanatos_kernel.ts"), "utf-8");
      expect(stage2Src).toContain("params.chunk.chunkIndex === 1 || params.isTransportRetry === true");
      expect(stage2Src).toContain("params.transcript.rawCotExcerpt");
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("BUG-0007 & BUG-0008: Stage-3 rethrows non-cycle errors, checks Pass-1/2 artifacts fail-closed, >=339 lines", () => {
    const stage3Path = Path.join(FASB_REPO, "src", "stage3_fcp_engine.ts");
    const stage3Src = Fs.readFileSync(stage3Path, "utf-8");
    expect(stage3Src.split(/\r?\n/).length).toBeGreaterThanOrEqual(339);
    expect(stage3Src).toContain("else {\n        throw err;\n      }");
    expect(stage3Src).not.toContain("sha256FileIfPresent");
    expect(stage3Src).toContain("requireFileSha256");

      expect(() =>
        enrichSemanticaRcaPass2("/tmp/definitely_missing_rca_w5_fix8.json", {
          status: "FRACTAL_VERIFIED",
          matrixScore: 0.9,
          hardVetoes: [],
          bmtcaTopArchetype: "NONE",
          bmtcaMaxRisk: 0.02,
          bmtcaParams: 272,
          activePlanes: [0, 1, 2],
          validMask: [[true], [true], [true], [false]],
          escalatedCells: [],
          blastSummary: { h1: 0, h2: 0, h3: 0, totalImpacted: 0, orphanNodes: [] },
          atomicBugCount: 0,
        })
      ).toThrow(/FASB_PASS2_ARTIFACT_MISSING/);

      const tmpDisk = makeTmp("fasb_relpath_");
      try {
        const f = Path.join(tmpDisk, "mod.ts");
        Fs.writeFileSync(f, "export const v = 1;\n", "utf-8");
        expect(() =>
          verifySingleDiskQuote(
            {
              severity: "HIGH",
              category: "SEMANTIC_SPEC_BETRAYAL",
              hardVetoCode: "SCHEMA_MISMATCH",
              filePath: f,
              relPath: "../../etc/passwd",
              lineStart: 1,
              lineEnd: 1,
              boundAxioms: ["FAC-AX-01"],
              cotImpulseRoot: "x",
              mpseViolationEq: "x",
              mpseObservedState: "x",
              mpseTargetFixInvariant: "x",
            },
            tmpDisk,
            1
          )
        ).toThrow(/FASB_FABRICATED_CITATION/);
      } finally {
        Fs.rmSync(tmpDisk, { recursive: true, force: true });
      }
  });

  test("extractDiskSlice fails closed on out-of-bounds, inverted, or non-integer line ranges", () => {
    const sample = ["alpha", "beta", "gamma"];
    expect(extractDiskSlice(sample, 1, 2)).toBe("alpha\nbeta");
    expect(() => extractDiskSlice(sample, 0, 1)).toThrow(/FASB_FABRICATED_CITATION/);
    expect(() => extractDiskSlice(sample, 2, 1)).toThrow(/FASB_FABRICATED_CITATION/);
    expect(() => extractDiskSlice(sample, 1, 4)).toThrow(/FASB_FABRICATED_CITATION/);
    expect(() => extractDiskSlice(sample, 1.5, 2)).toThrow(/FASB_FABRICATED_CITATION/);
  });

  test("graphify resolves Python multi-dot relative imports (from ..pkg) and stage1 bounds single-card payloads <= 16KB", async () => {
    const tmp = makeTmp("fasb_py_rel_");
    try {
      Fs.mkdirSync(Path.join(tmp, "pkg", "sub"), { recursive: true });
      Fs.writeFileSync(Path.join(tmp, "pkg", "__init__.py"), "", "utf-8");
      Fs.writeFileSync(Path.join(tmp, "pkg", "shared.py"), "def helper():\n    return 1\n", "utf-8");
      Fs.writeFileSync(Path.join(tmp, "pkg", "sub", "__init__.py"), "", "utf-8");
      Fs.writeFileSync(
        Path.join(tmp, "pkg", "sub", "worker.py"),
        "from ..shared import helper\n\ndef run():\n    return helper()\n",
        "utf-8",
      );
      const graph = runGraphifyAnalysis(tmp);
      expect(
        graph.edges.some(
          (e) => e.source === "pkg/sub/worker.py" && e.target === "pkg/shared.py",
        ),
      ).toBe(true);

      const stage1Src = Fs.readFileSync(
        Path.resolve(FASB_REPO, "../fractal-architecture-core/brain-core/src/stage1_sopk_filter.ts"),
        "utf-8",
      );
      expect(stage1Src).toContain("function buildBoundedPayload");
      expect(stage1Src).toContain("STAGE1_PAYLOAD_OVERFLOW");
      expect(stage1Src).toContain("if (bodyLen > PAYLOAD_BYTE_CAP)");

      expect(() =>
        partitionInto250kShards([{ path: "src/huge.ts", bytes: 1_200_000, community: "root" }]),
      ).toThrow(/FASB_SHARD_OVERFLOW/);
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("C2-FINAL-1: #high default suffix applies effort='high' when FASB_ACP_EFFORT is unset, handles inline #high/#max, and never silently drops effort", async () => {
    const prevEnv = process.env.FASB_ACP_EFFORT;
    delete process.env.FASB_ACP_EFFORT;
    try {
      const calls: Array<{ method: string; params: Record<string, unknown> }> = [];
      const mockClient = {
        async request(_id: number, method: string, params: Record<string, unknown>) {
          calls.push({ method, params });
          if (params.configId === "model") {
            return {
              configOptions: [
                { id: "model", currentValue: "opencode-go/deepseek-v4.1-flash", options: [{ value: "opencode-go/deepseek-v4.1-flash" }] },
                { id: "effort", currentValue: "default", options: [{ value: "low" }, { value: "high" }, { value: "max" }, { value: "default" }] },
              ],
            };
          }
          return { configOptions: [] };
        },
      };

      await applyModelConfigIfSupported(
        mockClient,
        "ses_1",
        {
          configOptions: [
            { id: "model", currentValue: "opencode-go/mimo-v2.6-flash", options: [{ value: "opencode-go/deepseek-v4.1-flash" }] },
            { id: "effort", currentValue: "default", options: [{ value: "medium" }, { value: "default" }] },
          ],
        },
        "opencode-go/deepseek-v4.1-flash#high",
        { idleTimeoutMs: 5_000 },
      );
      expect(calls).toEqual([
        { method: "session/set_config_option", params: { sessionId: "ses_1", configId: "model", value: "opencode-go/deepseek-v4.1-flash" } },
        { method: "session/set_config_option", params: { sessionId: "ses_1", configId: "effort", value: "high" } },
      ]);

      // Inline #high model ID without separate effort option succeeds gracefully
      const inlineCalls: Array<{ method: string; params: Record<string, unknown> }> = [];
      await applyModelConfigIfSupported(
        {
          async request(_id, method, params) {
            inlineCalls.push({ method, params });
            return { configOptions: [] };
          },
        },
        "ses_2",
        {
          configOptions: [
            { id: "model", currentValue: "opencode-go/mimo-v2.6-flash", options: [{ value: "opencode-go/deepseek-v4.1-flash#high" }] },
          ],
        },
        "opencode-go/deepseek-v4.1-flash#high",
        { idleTimeoutMs: 5_000 },
      );
      expect(inlineCalls.length).toBe(1);
      expect(inlineCalls[0]?.params.value).toBe("opencode-go/deepseek-v4.1-flash#high");

      // Stripped #high with unsupported effort fails closed instead of silently dropping
      await expect(
        applyModelConfigIfSupported(
          {
            async request() {
              return { configOptions: [{ id: "effort", currentValue: "default", options: [{ value: "default" }, { value: "medium" }] }] };
            },
          },
          "ses_3",
          {
            configOptions: [
              { id: "model", currentValue: "opencode-go/mimo-v2.6-flash", options: [{ value: "opencode-go/deepseek-v4.1-flash" }] },
            ],
          },
          "opencode-go/deepseek-v4.1-flash#high",
          { idleTimeoutMs: 5_000 },
        ),
      ).rejects.toThrow(/FASB_ACP_EFFORT_PIN_FAIL/);
    } finally {
      if (prevEnv !== undefined) {
        process.env.FASB_ACP_EFFORT = prevEnv;
      } else {
        delete process.env.FASB_ACP_EFFORT;
      }
    }
  });

  test("C2-FINAL-2: emitAtomicBugCardsPass1 purges pre-existing stale *.jesl.md files in reused --out", () => {
    const tmp = makeTmp("fasb_stale_jesl_");
    try {
      const cardsDir = Path.join(tmp, "bug_jesl_cards");
      Fs.mkdirSync(cardsDir, { recursive: true });
      const stalePath = Path.join(cardsDir, "BUG-9999.jesl.md");
      Fs.writeFileSync(stalePath, "# stale bug card\n", "utf-8");

      const res = emitAtomicBugCardsPass1(tmp, []);
      expect(res.cardPaths).toEqual([]);
      expect(Fs.existsSync(stalePath)).toBe(false);
      expect(Fs.readdirSync(cardsDir).filter((n) => n.endsWith(".jesl.md"))).toEqual([]);
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("AcpShardSessionPool synchronously caps reserved shard keys at MAX_PERSISTENT_ACP_AGENTS=4 before async open", () => {
    const pool = new AcpShardSessionPool() as unknown as {
      mapShardKey(id: string): string;
    };
    const mapped = ["shard-1", "shard-2", "shard-3", "shard-4", "shard-5", "shard-6"].map((s) =>
      pool.mapShardKey(s),
    );
    expect(new Set(mapped).size).toBe(4);
    expect(mapped.slice(0, 4)).toEqual(["shard-1", "shard-2", "shard-3", "shard-4"]);
    expect(mapped[4]).toBe("shard-1");
    expect(mapped[5]).toBe("shard-2");
  });
});
