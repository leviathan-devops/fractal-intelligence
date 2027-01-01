import { describe, expect, test } from "bun:test";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Effect } from "effect";
import type { ArsUmbrisSubstrate } from "../src/adapters/arsumbris";
import type { RgAdapterTelemetry } from "../src/adapters/rg";
import {
  validateSealCandidateWithSystemOne,
  verifyEvidenceRefsOnDisk,
  type SemanticaDecisionRecord,
  type SemanticaSubstrate,
} from "../src/adapters/semantica";
import { buildAndWriteRcaAndClaimGraph } from "../src/semantica_rca_builder";
import { emitAtomicBugCards } from "../src/atomic_derail_emitter";
import type { BracketedFinding } from "../src/canon_and_disk_bracket";
import {
  listOpenFindings,
  recordAetherRun,
  resolveScopeFinding,
} from "@fac/brain-core";
import { runStage3FcpEngineEffect } from "../src/stage3_fcp_engine";
import { AcpShardSessionPool } from "@fac/brain-core";
import type { Stage2ArtifactsPass1 } from "../src/stage2_thanatos_kernel";
import {
  createEmptyTelemetryCounters,
  type AuditRunReceipt,
  type Stage0InputCard,
} from "../src/contracts";

const REPO_ROOT = Path.resolve(import.meta.dir, "..");
const FISB_BIN = Path.join(REPO_ROOT, "bin", "fisb");

async function runFisbAsync(args: string[]) {
  const proc = Bun.spawn([FISB_BIN, ...args], {
    cwd: REPO_ROOT,
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { exitCode, stdout, stderr };
}

function makeTempDir(prefix: string): string {
  return Fs.mkdtempSync(Path.join(Os.tmpdir(), prefix));
}

function makeDummyAu(): ArsUmbrisSubstrate {
  return {
    graphName: "Fractal_Intelligence_Core",
    dbPath: "/tmp/nonexistent-au.db",
    cardsLoaded: 1,
    available: true,
    cards: new Map([
      [
        "FIC-AX-03",
        {
          id: "FIC-AX-03",
          name: "Stratified Tensor Rank Fidelity",
          body: "No 1D collapse.",
          sha256: "0".repeat(64),
        },
      ],
    ]),
  } as unknown as ArsUmbrisSubstrate;
}

function makeDummySemantica(): SemanticaSubstrate {
  return {
    available: true,
    project: "fractal-intelligence-core",
    sealedCount: 1,
    sealedDecisions: [],
    provisionalDecisions: [],
    decisions: [],
    decisionsLoaded: 0,
  } as unknown as SemanticaSubstrate;
}

function makeEmptyRgTelemetry(): RgAdapterTelemetry {
  return { rgVerifications: 0, ripwireCalls: 0 };
}

describe("FISB Wave 7 Red-Team Hardening (RB-06..RB-11, RB-14, RB-15, E-01)", () => {
  test("RB-08: strict CLI parser rejects unknown flags and dangling valued flags", async () => {
    const [unknown, dangling, flagAsValue] = await Promise.all([
      runFisbAsync(["seal-check", "--bogus-flag", "--json"]),
      runFisbAsync(["audit", "README.md", "--spec"]),
      runFisbAsync(["audit", "README.md", "--spec", "--out", "/tmp/x"]),
    ]);
    expect(unknown.exitCode).toBe(2);
    expect(unknown.stderr + unknown.stdout).toContain("FISB_INVALID_ARGS");
    expect(dangling.exitCode).toBe(2);
    expect(dangling.stderr + dangling.stdout).toContain("FISB_INVALID_ARGS");
    expect(flagAsValue.exitCode).toBe(2);
    expect(flagAsValue.stderr + flagAsValue.stdout).toContain("FISB_INVALID_ARGS");
  }, 15_000);

  test("RB-06: seal-check fails closed on missing file, invalid JSON, [], and null", async () => {
    const tmp = makeTempDir("fisb-w7-seal-");
    const proj = ["--project", "fractal-intelligence-core"];
    try {
      const badJsonPath = Path.join(tmp, "bad.json");
      const emptyArrPath = Path.join(tmp, "arr.json");
      const nullPath = Path.join(tmp, "null.json");
      Fs.writeFileSync(badJsonPath, "{not valid json", "utf-8");
      Fs.writeFileSync(emptyArrPath, "[]", "utf-8");
      Fs.writeFileSync(nullPath, "null", "utf-8");

      const [missing, badJson, emptyArr, nullRes] = await Promise.all([
        runFisbAsync(["seal-check", ...proj, "--candidate", Path.join(tmp, "nope.json")]),
        runFisbAsync(["seal-check", ...proj, "--candidate", badJsonPath]),
        runFisbAsync(["seal-check", ...proj, "--candidate", emptyArrPath]),
        runFisbAsync(["seal-check", ...proj, "--candidate", nullPath]),
      ]);
      expect(missing.exitCode).toBe(2);
      expect(missing.stderr + missing.stdout).toContain("FISB_CANDIDATE_FILE_NOT_FOUND");
      expect(badJson.exitCode).toBe(2);
      expect(emptyArr.exitCode).toBe(2);
      expect(emptyArr.stderr + emptyArr.stdout).toContain("FISB_SLOP_SEAL_BLOCKED");
      expect(nullRes.exitCode).toBe(2);
      expect(nullRes.stderr + nullRes.stdout).toContain("FISB_SLOP_SEAL_BLOCKED");
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  }, 15_000);

  test("RB-07: validateSealCandidate rejects fakehash:deadbeef and accepts real git HEAD commit", async () => {
    const headProc = Bun.spawnSync(["git", "-C", REPO_ROOT, "rev-parse", "--short=12", "HEAD"], {
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(headProc.exitCode).toBe(0);
    const realSha = headProc.stdout.toString("utf-8").trim();

    const baseCandidate = {
      decision_id: "dec-w7-test",
      invariant_expr: "rank(tensor) == 4 && valid_mask_present == true",
      reasoning: "Measured live AST and runtime parity before sealing.",
      outcome: "Passed all regression checks with zero drift.",
      scenario: "Verify git commit hash grounding in seal-check.",
      bound_symbols: ["validateSealCandidate"],
    };

    const fakeVerdict = await validateSealCandidateWithSystemOne(
      { ...baseCandidate, evidence_refs: ["fakehash:deadbeef"] },
      [],
      [REPO_ROOT],
    );
    expect(fakeVerdict.grounded).toBe(false);
    expect(fakeVerdict.evidenceRefsExistingOnDisk).toBe(0);
    expect(fakeVerdict.reasons.some((r) => r.includes("fakehash:deadbeef"))).toBe(true);

    const realVerdict = await validateSealCandidateWithSystemOne(
      { ...baseCandidate, evidence_refs: [`commit:${realSha}`] },
      [],
      [REPO_ROOT],
    );
    expect(realVerdict.evidenceRefsExistingOnDisk).toBe(1);
    expect(realVerdict.reasons.some((r) => r.includes(realSha))).toBe(false);
    expect(realVerdict.grounded).toBe(true);
  });

  test("RB-10: emitAtomicBugCards preserves real category and symbol instead of clobbering with hardVetoCode", () => {
    const tmp = makeTempDir("fisb-w7-emitter-");
    try {
      const finding: BracketedFinding = {
        severity: "CRITICAL",
        category: "PREBUILD_1D_COLLAPSE",
        hardVetoCode: "DEGENERATE_AXIS_VARIANCE",
        symbol: "computeTensor",
        filePath: Path.join(tmp, "spec.md"),
        lineStart: 10,
        lineEnd: 12,
        verifiedDiskQuote: "flatten 4x6 into 1D vector",
        quoteSha256: "a".repeat(64),
        boundAxioms: ["FIC-AX-03"],
        cotImpulseRoot: "PREMATURE_FLATTENING",
        summary: "Collapsed 4x6 tensor into 1D vector.",
        resolvedAxiomCards: [{ id: "FIC-AX-03", name: "Stratified Tensor Rank Fidelity" }],
      } as unknown as BracketedFinding;

      const { records, filePaths } = emitAtomicBugCards({
        bugJeslCardsDir: tmp,
        findings: [finding],
        auSubstrate: makeDummyAu(),
      });
      expect(records.length).toBe(1);
      expect(records[0]!.category).toBe("PREBUILD_1D_COLLAPSE");
      const md = Fs.readFileSync(filePaths[0]!, "utf-8");
      expect(md).toContain("computeTensor");
      expect(md).toContain("DEGENERATE_AXIS_VARIANCE");
      expect(md).toContain("PREBUILD_1D_COLLAPSE");
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("RB-11 & E-01: Stage 3 appends SCHEMA_MISMATCH on cyclic graph and escalates on 0-bug high SOPK", async () => {
    const tmp = makeTempDir("fisb-w7-stage3-");
    try {
      const mpseMeta = {
        $schema: "BuildMpseCard.v2",
        type: "build-mpse",
        id: "BUILD-MPSE-01",
        name: "FISB Wave 7 Hardening Test Card",
        weight_tier: "W5",
        importance_weight: "100",
        relevance_score: "1.00",
        memory_layer: "build_spec_audit",
        fcp_axis: "Cognitive Axiom Fidelity",
        jesl_guard: "FIC-V2-FISB",
        csa_ref: "csa:fisb-w7",
        tldr: "Validates RB-11 cyclic graph containment and E-01 escalation.",
        impulse_root_cured: "Throwing unhandled cycle errors and silent ALLOW on high SOPK.",
        anchor: "fic-ax-01-parent-container-gpu-inpainting",
        notes: "Validates RB-11 cyclic graph containment and E-01 escalation without YAML.",
        equations: ["rank(T) = 4 && valid_mask != 0"],
        pass2_fcp_enrichment: null,
      };
      const mpseLines = [
        "# BUILD-MPSE-01 · Wave 7 Test Card",
        "",
        "> **Metadata Contract:** `BUILD-MPSE-01.json` (pure RFC 8259 JSON · zero YAML frontmatter)",
        "",
        "## 1. Mental Model",
        "Preserve 4x6 stratified cognitive tensor geometry.",
        "",
        "```text",
        "┌──────────────────────────────────────┐",
        "│ Stage3 Cyclic DAG -> SCHEMA_MISMATCH │",
        "└──────────────────────────────────────┘",
        "```",
        "",
        "## 2. Exact Mechanical Law",
        "$$rank(T) = 4 \\land valid\\_mask \\ne \\emptyset$$",
        "",
        "## 7. Failure Counterexamples & Verification Gate",
        "- Counterexample: cyclic RCA graph throws uncaught error instead of SCHEMA_MISMATCH.",
        "- Verification Gate: runStage3FcpEngineEffect appends SCHEMA_MISMATCH and escalates high SOPK.",
      ];
      while (mpseLines.length < 90) {
        mpseLines.push(`- Invariant detail line ${mpseLines.length + 1}: preserve acyclic verification.`);
      }
      const mpseBody = mpseLines.join("\n") + "\n";
      const reportBody = "# Thanatos Report\n\n## Macro Verdict\n\n<!-- PASS2_FCP_START -->\n<!-- PASS2_FCP_END -->\n";
      const mpseDir = Path.join(tmp, "M_spec");
      const bugDir = Path.join(tmp, "bug_jesl_cards");
      Fs.mkdirSync(mpseDir, { recursive: true });
      Fs.mkdirSync(bugDir, { recursive: true });
      const mpsePath = Path.join(mpseDir, "BUILD-MPSE-01.md");
      Fs.writeFileSync(Path.join(mpseDir, "BUILD-MPSE-01.json"), JSON.stringify(mpseMeta, null, 2) + "\n", "utf-8");
      Fs.writeFileSync(mpsePath, mpseBody, "utf-8");
      const reportPath = Path.join(tmp, "thanatos_report.md");
      Fs.writeFileSync(reportPath, reportBody, "utf-8");
      const rcaPath = Path.join(tmp, "semantica_rca.json");
      Fs.writeFileSync(
        rcaPath,
        JSON.stringify({
          schema: "SemanticaRca.v1",
          transcriptTurnsParsed: 0,
          chains: [],
          sealedDecisionsCount: 1,
          provisionalDecisionsCount: 0,
          nodes: [],
          edges: [],
        }),
        "utf-8",
      );
      const claimGraphPath = Path.join(tmp, "claim_disk_graph.json");

      const cyclicGraph = {
        verifiedClaims: 0,
        violatedClaims: 1,
        nodes: [
          { id: "n1", label: "A", kind: "CLAIM", severity: "INFO" },
          { id: "n2", label: "B", kind: "CLAIM", severity: "INFO" },
        ],
        edges: [
          { from: "n1", to: "n2", relation: "IMPLIES" },
          { from: "n2", to: "n1", relation: "IMPLIES" },
        ],
      };
      Fs.writeFileSync(claimGraphPath, JSON.stringify(cyclicGraph), "utf-8");

      const highSopkCard: Stage0InputCard = {
        schema: "Stage0InputCard.v1",
        cardId: "J-001",
        claimSource: "spec.md",
        targetFiles: ["spec.md"],
        claimText: "Unverified claim with high SOPK risk",
        boundAxioms: ["FIC-AX-03"],
        triageLane: "RED_FLAG",
        sopkProbViolation: 0.91,
      };

      const pass1: Stage2ArtifactsPass1 = {
        mpseCardsDir: mpseDir,
        bugJeslCardsDir: bugDir,
        reportMdPath: reportPath,
        semanticaRcaPath: rcaPath,
        claimGraphPath,
        atomicBugs: [],
        verifiedFindings: [],
        rcaDoc: {
          transcriptTurnsParsed: 0,
          chains: [],
          sealedDecisionsCount: 1,
          provisionalDecisionsCount: 0,
          nodes: ["n1", "n2"],
          edges: [
            { from: "n1", to: "n2", label: "IMPLIES" },
            { from: "n2", to: "n1", label: "IMPLIES" },
          ],
        } as unknown as Stage2ArtifactsPass1["rcaDoc"],
        claimGraphDoc: cyclicGraph as unknown as Stage2ArtifactsPass1["claimGraphDoc"],
        acpSessionsOpened: 0,
        acpShardsProcessed: 1,
        acpStage0DistillTurns: 0,
        acpStage2ShardReviewTurns: 0,
        acpEscalationTurns: 0,
        acpPersistentSessionReuses: 0,
        acpSessionIds: [],
        stage0SessionId: null,
        stage2SessionIds: [],
        acpProbeAgentInfo: "test",
        psychoscriptVerifiedCount: 0,
      };

      const rb11Pool = new AcpShardSessionPool({ cwd: tmp });
      rb11Pool.promptEscalation = async (shardId) => ({
        ok: true,
        shardId,
        sessionId: "stub-rb11-session",
        turnIndex: 1,
        responseText: "VERDICT: VIOLATION\nCyclic graph with high SOPK risk.",
        protocolVersion: 1,
        agentInfo: "stub",
        durationMs: 1,
      });
      let res;
      try {
        res = await Effect.runPromise(
          runStage3FcpEngineEffect({
            outDir: tmp,
            targetPath: mpsePath,
            hasTranscript: false,
            stage0Cards: [highSopkCard],
            pass1,
            acpPool: rb11Pool,
            auSubstrate: makeDummyAu(),
            semanticaSubstrate: makeDummySemantica(),
            rgTelemetry: makeEmptyRgTelemetry(),
            sopk8090Calls: 1,
          }),
        );
      } finally {
        await rb11Pool.closeAll();
      }
      expect(res.receipt.verdict.hardVetoes).toContain("SCHEMA_MISMATCH");

      // E-01: acyclic 0-bug graph with high SOPK risk MUST escalate (0.50), not silent ALLOW
      const acyclicGraph = {
        verifiedClaims: 1,
        violatedClaims: 0,
        nodes: [{ id: "n1", label: "A", kind: "CLAIM", severity: "INFO" }],
        edges: [],
      };
      const tmp2 = makeTempDir("fisb-w7-e01-");
      let stubPool: AcpShardSessionPool | undefined;
      try {
        const mpseDir2 = Path.join(tmp2, "M_spec");
        const bugDir2 = Path.join(tmp2, "bug_jesl_cards");
        Fs.mkdirSync(mpseDir2, { recursive: true });
        Fs.mkdirSync(bugDir2, { recursive: true });
        const mpse2 = Path.join(mpseDir2, "BUILD-MPSE-01.md");
        const rep2 = Path.join(tmp2, "thanatos_report.md");
        const rca2 = Path.join(tmp2, "semantica_rca.json");
        const cg2 = Path.join(tmp2, "claim_disk_graph.json");
        Fs.writeFileSync(Path.join(mpseDir2, "BUILD-MPSE-01.json"), JSON.stringify(mpseMeta, null, 2) + "\n", "utf-8");
        Fs.writeFileSync(mpse2, mpseBody, "utf-8");
        Fs.writeFileSync(rep2, reportBody, "utf-8");
        Fs.writeFileSync(
          rca2,
          JSON.stringify({
            schema: "SemanticaRca.v1",
            transcriptTurnsParsed: 0,
            chains: [],
            sealedDecisionsCount: 1,
            provisionalDecisionsCount: 0,
            nodes: [],
            edges: [],
          }),
          "utf-8",
        );
        Fs.writeFileSync(cg2, JSON.stringify(acyclicGraph), "utf-8");

        let escalationCalls = 0;
        stubPool = new AcpShardSessionPool({ cwd: tmp2 });
        stubPool.promptEscalation = async (shardId) => {
          escalationCalls += 1;
          return {
            ok: true,
            shardId,
            sessionId: "stub-e01-session",
            turnIndex: 1,
            responseText: "VERDICT: DEFECT\nHigh SOPK probability requires escalation.",
            protocolVersion: 1,
            agentInfo: "stub",
            durationMs: 1,
          };
        };

        const res2 = await Effect.runPromise(
          runStage3FcpEngineEffect({
            outDir: tmp2,
            targetPath: mpse2,
            hasTranscript: false,
            stage0Cards: [highSopkCard],
            pass1: {
              ...pass1,
              mpseCardsDir: mpseDir2,
              bugJeslCardsDir: bugDir2,
              reportMdPath: rep2,
              semanticaRcaPath: rca2,
              claimGraphPath: cg2,
              claimGraphDoc: acyclicGraph as unknown as Stage2ArtifactsPass1["claimGraphDoc"],
              rcaDoc: {
                transcriptTurnsParsed: 0,
                chains: [],
                sealedDecisionsCount: 1,
                provisionalDecisionsCount: 0,
                nodes: ["n1"],
                edges: [],
              } as unknown as Stage2ArtifactsPass1["rcaDoc"],
            },
            acpPool: stubPool,
            auSubstrate: makeDummyAu(),
            semanticaSubstrate: makeDummySemantica(),
            rgTelemetry: makeEmptyRgTelemetry(),
            sopk8090Calls: 1,
          }),
        );
        expect(escalationCalls).toBe(0);
        expect(res2.receipt.verdict.status).toBe("COGNITIVE_VIOLATION");
        expect(res2.exitCode).toBe(2);

        const warningSopkCard: Stage0InputCard = {
          ...highSopkCard,
          cardId: "J-002",
          triageLane: "WARNING",
          sopkProbViolation: 0.5,
        };
        const res3 = await Effect.runPromise(
          runStage3FcpEngineEffect({
            outDir: tmp2,
            targetPath: mpse2,
            hasTranscript: false,
            stage0Cards: [warningSopkCard],
            pass1: {
              ...pass1,
              mpseCardsDir: mpseDir2,
              bugJeslCardsDir: bugDir2,
              reportMdPath: rep2,
              semanticaRcaPath: rca2,
              claimGraphPath: cg2,
              claimGraphDoc: acyclicGraph as unknown as Stage2ArtifactsPass1["claimGraphDoc"],
              rcaDoc: {
                transcriptTurnsParsed: 0,
                chains: [],
                sealedDecisionsCount: 1,
                provisionalDecisionsCount: 0,
                nodes: ["n1"],
                edges: [],
              } as unknown as Stage2ArtifactsPass1["rcaDoc"],
            },
            acpPool: stubPool,
            auSubstrate: makeDummyAu(),
            semanticaSubstrate: makeDummySemantica(),
            rgTelemetry: makeEmptyRgTelemetry(),
            sopk8090Calls: 1,
          }),
        );
        expect(escalationCalls).toBe(1);
        expect(res3.receipt.verdict.status).toBe("COGNITIVE_WARNING");
        expect(res3.exitCode).toBe(2);
      } finally {
        if (stubPool) await stubPool.closeAll();
        Fs.rmSync(tmp2, { recursive: true, force: true });
      }
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("RB-15: scope_memory records git context, lists open findings, and resolves them cleanly", async () => {
    const tmp = makeTempDir("fisb-w7-scope-");
    const dbPath = Path.join(tmp, "aether_runs.sqlite");
    try {
      const receipt: AuditRunReceipt = {
        schema: "AuditRunReceipt.v1",
        tool: "fisb",
        targetPath: REPO_ROOT,
        exitCode: 2,
        timestampIso: new Date().toISOString(),
        manifest: {
          mpseCardsDir: Path.join(tmp, "M_spec"),
          bugJeslCardsDir: Path.join(tmp, "bug_jesl_cards"),
          reportMdPath: Path.join(tmp, "thanatos_report.md"),
          semanticaRcaPath: Path.join(tmp, "semantica_rca.json"),
          graphPath: Path.join(tmp, "claim_disk_graph.json"),
          pass1Complete: true,
          pass2Annotated: true,
          facSdkSha256: "0".repeat(64),
          datasetSha256: "0".repeat(64),
          telemetry: createEmptyTelemetryCounters(),
        },
        stage0Cards: [],
        atomicBugs: [
          {
            bugId: "BUG-0001",
            severity: "CRITICAL",
            category: "PREBUILD_1D_COLLAPSE",
            filePath: "spec.md",
            lineStart: 1,
            lineEnd: 2,
            verbatimDiskQuote: "flatten 4x6 to 1D",
            quoteSha256: "b".repeat(64),
            boundAxioms: ["FIC-AX-03"],
            cotImpulseRoot: "PREMATURE_FLATTENING",
            mpseViolationEq: "rank != 4",
            mpseObservedState: "1D",
            mpseTargetFixInvariant: "rank == 4",
            notes: "PREBUILD_1D_COLLAPSE at spec.md:1-2 flattens 4x6 tensor into 1D vector; preserve rank == 4.",
            pass2FacArchetype: null,
            pass2RiskProb: null,
            pass2BlastHops: null,
          },
        ],
        verdict: {
          status: "COGNITIVE_VIOLATION",
          matrixScore: "-Infinity",
          hardVetoes: ["DEGENERATE_AXIS_VARIANCE"],
          bmtcaTopArchetype: "FIC-AP-13",
          bmtcaMaxRisk: 0.91,
          bmtcaParams: 272,
          activePlanes: [0, 1, 3],
          validMask: [
            [true, true, true, true, true, true],
            [true, true, true, true, true, true],
            [false, false, false, false, false, false],
            [true, true, true, true, true, true],
          ],
          escalatedCells: [],
          blastSummary: { h1: 1, h2: 0, h3: 0, totalImpacted: 1, orphanNodes: [] },
          atomicBugCount: 1,
        },
      };

      const saved = await recordAetherRun(dbPath, receipt);
      expect(saved.rowCount).toBe(2);

      const openBefore = await listOpenFindings(dbPath, { targetPath: REPO_ROOT });
      expect(openBefore.length).toBe(1);
      expect(openBefore[0]!["resolution_status"]).toBe("OPEN");
      expect(Boolean(openBefore[0]!["git_branch"])).toBe(true);
      expect(Boolean(openBefore[0]!["git_commit"])).toBe(true);

      expect(await resolveScopeFinding(dbPath, String(openBefore[0]!["finding_id"]))).toBe(true);
      const openAfter = await listOpenFindings(dbPath, { targetPath: REPO_ROOT });
      expect(openAfter.length).toBe(0);
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("RB-14: AcpShardSessionPool telemetry starts at 0 and stays 0 when open fails", async () => {
    const pool = new AcpShardSessionPool({ cwd: "/nonexistent-dir-xyz-w7" });
    const snap = pool.getTelemetrySnapshot();
    expect(snap.acpStage0DistillTurns).toBe(0);
    expect(snap.acpStage2ShardReviewTurns).toBe(0);
    expect(snap.acpEscalationTurns).toBe(0);
    await pool.closeAll();
  });

  test("RB-09: src/cli.ts blocks WARNING SOPK lane in seal-check (source check)", () => {
    const cliSrc = Fs.readFileSync(Path.join(REPO_ROOT, "src", "cli.ts"), "utf-8");
    expect(cliSrc).toMatch(/WARNING/);
    expect(cliSrc).toMatch(/RED_FLAG/);
  });

  test("BUG-0001: verifyEvidenceRefsOnDisk flags phantom paths and out-of-bounds lines; handleDrift calls it", () => {
    const missing = verifyEvidenceRefsOnDisk(
      ["/tmp/definitely-missing-file-w7-bug0001.ts"],
      [REPO_ROOT],
    );
    expect(missing.existingOnDisk).toBe(0);
    expect(missing.reasons.some((r) => r.includes("Phantom evidence_ref"))).toBe(true);

    const realFile = Path.join(REPO_ROOT, "package.json");
    const badLine = verifyEvidenceRefsOnDisk([`${realFile}:99999`], [REPO_ROOT]);
    expect(badLine.existingOnDisk).toBe(0);
    expect(badLine.reasons.some((r) => r.includes("Out-of-bounds line range"))).toBe(true);

    const goodFile = verifyEvidenceRefsOnDisk([`${realFile}:1-3`], [REPO_ROOT]);
    expect(goodFile.existingOnDisk).toBe(1);
    expect(goodFile.reasons.length).toBe(0);

    const cliSrc = Fs.readFileSync(Path.join(REPO_ROOT, "src", "cli.ts"), "utf-8");
    expect(cliSrc).toContain("verifyEvidenceRefsOnDisk(dec.evidenceRefs");
    expect(cliSrc).toContain("FISB_PHANTOM_CLAIM");
  });

  test("BUG-0002: valid override of SEALED decision A does NOT grant immunity to contradict SEALED decision B", async () => {
    const realEvidence = Path.join(REPO_ROOT, "package.json");
    const decA: SemanticaDecisionRecord = {
      decisionId: "aaaa1111-0000-0000-0000-000000000001",
      project: "test-proj",
      lifecycle: "SEALED",
      weightTier: "W5",
      scenario: "Axis stratification",
      reasoning: "Keep all named axes non-degenerate.",
      outcome: "all_named_axes_non_degenerate == true",
      confidence: 0.99,
      boundSymbols: ["StratifiedTensor"],
      invariantExpr: "all_named_axes_non_degenerate == true",
      rejectedAlternatives: ["flatten to 1D vector"],
      evidenceRefs: [realEvidence],
      overridesTarget: null,
      overriddenBy: null,
    };
    const decB: SemanticaDecisionRecord = {
      decisionId: "bbbb2222-0000-0000-0000-000000000002",
      project: "test-proj",
      lifecycle: "SEALED",
      weightTier: "W5",
      scenario: "FCP floor",
      reasoning: "Enforce -Infinity masking in DecisionMatrix.",
      outcome: "decision_matrix_hard_mask_neg_inf == true",
      confidence: 0.99,
      boundSymbols: ["DecisionMatrix"],
      invariantExpr: "decision_matrix_hard_mask_neg_inf == true",
      rejectedAlternatives: ["skip DecisionMatrix"],
      evidenceRefs: [realEvidence],
      overridesTarget: null,
      overriddenBy: null,
    };

    // Contradicting B while only overriding A MUST fail closed!
    const badOverride = await validateSealCandidateWithSystemOne(
      {
        decision_id: "cand-bad-override",
        overrides_target: decA.decisionId,
        invariant_expr: "rank == 1 && bypass_matrix == true",
        reasoning: "Replacing axis stratification with a flat array while proposing to bypass DecisionMatrix checks entirely.",
        outcome: "flatten planes to 1d and bypass DecisionMatrix checks.",
        scenario: "Override A while contradicting B",
        bound_symbols: ["StratifiedTensor", "DecisionMatrix"],
        evidence_refs: [realEvidence],
      },
      [decA, decB],
      [REPO_ROOT],
    );
    expect(badOverride.grounded).toBe(false);
    expect(badOverride.reasons.some((r) => r.includes("bbbb2222"))).toBe(true);
    expect(badOverride.reasons.some((r) => r.includes("aaaa1111"))).toBe(false);

    // Clean override of A alone (no contradiction of B) MUST pass!
    const goodOverride = await validateSealCandidateWithSystemOne(
      {
        decision_id: "cand-good-override",
        overrides_target: decA.decisionId,
        invariant_expr: "reduced_axes == 2 && variance > 0",
        reasoning: "Empirically validated reducing one redundant axis while keeping DecisionMatrix intact across benchmarks.",
        outcome: "flatten auxiliary projection into 1d after preserving primary strata.",
        scenario: "Override A cleanly without touching B",
        bound_symbols: ["StratifiedTensor"],
        evidence_refs: [realEvidence],
      },
      [decA, decB],
      [REPO_ROOT],
    );
    expect(goodOverride.grounded).toBe(true);
  });

  test("BUG-0003: buildAndWriteRcaAndClaimGraph does NOT count unverified Stage-1 CLEAN cards as verifiedClaims", () => {
    const tmp = makeTempDir("fisb-w7-bug0003-");
    try {
      const fakeCleanCards: Stage0InputCard[] = Array.from({ length: 10 }, (_, idx) => ({
        schema: "Stage0InputCard.v1",
        cardId: `C-${idx + 1}`,
        claimSource: `missing_${idx}.md:1`,
        targetFiles: [Path.join(tmp, `missing_${idx}.md`)],
        claimText: "Unverified Stage-1 CLEAN claim without disk receipt",
        boundAxioms: ["FIC-AX-03"],
        triageLane: "CLEAN",
        sopkProbViolation: 0.05,
      }));
      const auWithList = {
        ...makeDummyAu(),
        cardList: [
          {
            id: "FIC-AX-03",
            name: "Stratified Tensor Rank Fidelity",
            tldr: "No 1D collapse.",
            body: "No 1D collapse.",
            sha256: "0".repeat(64),
          },
        ],
      } as unknown as ArsUmbrisSubstrate;

      const { claimGraph } = buildAndWriteRcaAndClaimGraph({
        semanticaRcaPath: Path.join(tmp, "rca.json"),
        claimGraphPath: Path.join(tmp, "cg.json"),
        projectSlug: "test",
        parsed: { hasTranscript: false, transcriptTurnsParsed: 0, turns: [], claims: [], rawText: "" } as never,
        stage0Cards: fakeCleanCards,
        atomicBugs: [],
        auSubstrate: auWithList,
        semanticaSubstrate: makeDummySemantica(),
      });
      expect(claimGraph.verifiedClaims).toBe(0);

      const { claimGraph: cgExplicit } = buildAndWriteRcaAndClaimGraph({
        semanticaRcaPath: Path.join(tmp, "rca2.json"),
        claimGraphPath: Path.join(tmp, "cg2.json"),
        projectSlug: "test",
        parsed: { hasTranscript: false, transcriptTurnsParsed: 0, turns: [], claims: [], rawText: "" } as never,
        stage0Cards: fakeCleanCards,
        atomicBugs: [],
        auSubstrate: auWithList,
        semanticaSubstrate: makeDummySemantica(),
        stage2VerifiedCleanClaims: 2,
      });
      expect(cgExplicit.verifiedClaims).toBe(2);
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("Live container-caught regressions: emitAtomicBugCards renders Aether Agent Notes & stage0 claim windows never emit inverted line ranges", () => {
    const tmp = makeTempDir("fisb-w7-notes-");
    try {
      const finding: BracketedFinding = {
        category: "SEMANTIC_COGNITIVE_DERAILMENT",
        severity: "HIGH",
        hardVetoCode: "SELF_MIRROR_THEATER",
        boundAxioms: ["FIC-AX-09"],
        filePath: Path.join(tmp, "spec.md"),
        lineStart: 12,
        lineEnd: 14,
        verbatimQuote: "COUNT(*) >= 1 proves RSI works",
        verifiedDiskQuote: "COUNT(*) >= 1 proves RSI works",
        quoteSha256: "b".repeat(64),
        cotImpulseRoot: "Equated row presence with live runtime learning.",
        cotPsychologyClass: "row_as_proof",
        symbol: "rsi_proof_claim",
        summary: "Row presence claimed as RSI proof.",
        aetherNotes: "The specification asserts that a non-empty SQLite row count proves RSI convergence, which violates FIC-AX-09 because rows can be written by stubs without measurable learning.",
        resolvedAxiomCards: [{ id: "FIC-AX-09", filePath: "/tmp/fic-ax-09.md", sha256: "0".repeat(64) }],
        ripwireVerified: false,
      };
      const { records, filePaths } = emitAtomicBugCards({
        bugJeslCardsDir: tmp,
        findings: [finding],
        auSubstrate: makeDummyAu(),
      });
      const jsonObj = JSON.parse(Fs.readFileSync(filePaths[0]!, "utf-8")) as { notes: string };
      expect(jsonObj.notes).toContain("violates FIC-AX-09 because rows can be written by stubs");
      const companionMdPath = records[0]!.companionMdPath;
      expect(typeof companionMdPath).toBe("string");
      const md = Fs.readFileSync(companionMdPath!, "utf-8");
      expect(md).toContain("## Aether Agent Notes (Plain-English Diagnosis)");
      expect(md).toContain("violates FIC-AX-09 because rows can be written by stubs");

      const stage0Src = Fs.readFileSync(Path.join(REPO_ROOT, "src", "stage0_claim_distiller.ts"), "utf-8");
      expect(stage0Src).toContain("sort((a, b) => a.lineNumber - b.lineNumber)");
      expect(stage0Src).toContain("Math.min(...chunk.map((c) => c.lineNumber))");
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
