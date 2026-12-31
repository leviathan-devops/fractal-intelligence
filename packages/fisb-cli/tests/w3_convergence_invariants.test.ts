import { describe, expect, test } from "bun:test";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { BmtcaMatcher, makeFacPlaneTensor4x6, validateMpseCardFile } from "@fac/core";
import { PASS2_FCP_END, PASS2_FCP_START, renderPass2FooterBlock } from "@fac/brain-core";
import { loadArsUmbrisSubstrate } from "../src/adapters/arsumbris";
import { applyModelConfigIfSupported, partitionInto250kShards } from "@fac/brain-core";
import { verifyDiskLineQuote } from "../src/adapters/rg";
import {
  loadSemanticaSubstrate,
  validateSealCandidateWithSystemOne,
  type SemanticaDecisionRecord,
} from "../src/adapters/semantica";
import { emitAtomicBugCards } from "../src/atomic_derail_emitter";
import type { BracketedFinding } from "../src/canon_and_disk_bracket";
import type { AtomicBugRecord, FcpPhase2Verdict, Stage0InputCard } from "../src/contracts";
import { parseCognitiveInputs, runSemanticSpecJudgeForInputs } from "../src/cot_transcript_parser";
import { buildAndWriteRcaAndClaimGraph } from "../src/semantica_rca_builder";
import {
  PAYLOAD_BYTE_CAP,
  SOPK_TIMEOUT_MS,
  STATE_CHAR_CAP,
  runStage1SopkFilter,
} from "@fac/brain-core";
import {
  buildStage2ShardPrompt,
  materializeAndSnapAcpFindings,
  type Stage2ArtifactsPass1,
} from "../src/stage2_thanatos_kernel";
import { annotateFiveArtifactsPass2, buildCognitiveTensorAndMask } from "../src/stage3_fcp_engine";

function makeValidMpseMeta(): Record<string, unknown> {
  return {
    $schema: "MpseCardMetadata.v2",
    type: "build-mpse",
    id: "BUILD-MPSE-01",
    name: "FISB Convergence Unit Test Card",
    weight_tier: "W5",
    importance_weight: "100",
    relevance_score: "1.00",
    memory_layer: "build_spec_audit",
    fcp_axis: "Cognitive Axiom Fidelity",
    jesl_guard: "FIC-V2-FISB",
    csa_ref: "csa:fisb-w3",
    tldr: "Targeted MPSE card validating Stage-1 digest and Pass-2 bounded replacement.",
    impulse_root_cured: "Mid-line slot splicing and silent Pass-2 theater.",
    anchor: "fic-ax-01-parent-container-gpu-inpainting",
    companion_md: "BUILD-MPSE-01.md",
    pass2_fcp_enrichment: null,
  };
}

function makeValidMpseCard(slotLine?: string): string {
  const lines = [
    "# BUILD-MPSE-01 · FISB Convergence Test Card",
    "",
    "## 1. Mental Model",
    "Preserve 4x6 stratified cognitive tensor geometry and bounded <=16KB SOPK chunks.",
    "",
    "```text",
    "┌──────────────────────────────────────┐",
    "│ Stage0 -> Stage1 (<=16KB, 4.5s)      │",
    "└──────────────────────────────────────┘",
    "```",
    "",
    "## 2. Exact Mechanical Law",
    "$$P_{\\text{chunk}} \\le 16000\\text{ bytes} \\land T_{\\text{sopk}} = 4500\\text{ ms}$$",
    "$$\\text{Pass2Count} = 5 \\iff \\forall a \\in \\text{Artifacts}_5:\\; \\text{verifiedOnDisk}(a)$$",
    "",
    "## 3. Impulse Root",
    "Never increment annotatedCount++ when a Pass-1 artifact is missing or validation fails.",
    "",
    "## 4. Micro-Nuances",
    "Always re-attach full BUILD-MPSE-01.md on reopened ACP transport-retry sessions.",
    "",
    "## 5. Bound Axioms",
    "Bound to FIC-AX-01, FIC-AX-03, FIC-AX-09.",
    "",
    "## 6. Scope",
    "Applies to FISB Stage-1, Stage-2, and Stage-3 pipelines.",
    "",
    "## 7. Failure Counterexamples & Verification Gate",
    "Fails closed with HARD_DENY (-Infinity, exit 2) on missing Pass-1 artifacts or unverified writes.",
  ];
  while (lines.length < 85) {
    lines.push(`- Guard invariant line ${lines.length + 1}: preserve ValidMask and Pass-2 verification.`);
  }
  lines.push(slotLine && slotLine.includes(PASS2_FCP_START) ? slotLine : renderPass2FooterBlock(null));
  return lines.join("\n") + "\n";
}

function makeTempDir(prefix: string): string {
  return Fs.mkdtempSync(Path.join(Os.tmpdir(), prefix));
}

describe("FISB W3 4-Way Convergence Invariants", () => {
  test("Stage-1 SOPK enforces 4500ms timeout, <=16KB chunks, 800ms 503 retry, and MPSE digest", async () => {
    expect(SOPK_TIMEOUT_MS).toBe(4_500);
    expect(PAYLOAD_BYTE_CAP).toBe(16_000);
    expect(STATE_CHAR_CAP).toBeLessThanOrEqual(16_000);

    const seenBodies: Array<{ bytes: number; state: string; qCount: number }> = [];
    let attemptNum = 0;

    const server = Bun.serve({
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/v1/systemone") {
          attemptNum += 1;
          const raw = await req.text();
          const bytes = Buffer.byteLength(raw, "utf-8");
          if (attemptNum === 1) {
            return new Response("busy", { status: 503, statusText: "Service Unavailable" });
          }
          const body = JSON.parse(raw) as {
            state: string;
            questions: Record<string, unknown>;
          };
          seenBodies.push({
            bytes,
            state: body.state,
            qCount: Object.keys(body.questions).length,
          });
          const answers: Record<string, unknown> = {};
          for (const qid of Object.keys(body.questions)) {
            answers[qid] = {
              type: "choice",
              choice: "B_CLEAN",
              probabilities: { A_VIOLATION: 0.08, B_CLEAN: 0.92 },
            };
          }
          return Response.json({ ok: true, answers });
        }
        return new Response("not found", { status: 404 });
      },
    });

    try {
      const mpseCardText = makeValidMpseCard("<!-- PASS2_FAC_ENRICHMENT_SLOT -->");
      const cards: Stage0InputCard[] = Array.from({ length: 30 }, (_, idx) => ({
        schema: "FisbInputClaimCard.v1",
        cardId: `C-${String(idx + 1).padStart(4, "0")}`,
        claimSource: `src/file_${idx}.ts:${idx + 1}`,
        targetFiles: [`src/file_${idx}.ts`],
        claimText: `Invariant check #${idx + 1}: ` + "x".repeat(300),
        boundAxioms: ["FIC-AX-01", "FIC-AX-09"],
        triageLane: "UNTRIAGED",
        sopkProbViolation: null,
      }));

      const res = await runStage1SopkFilter(cards, {
        tool: "fisb",
        systemOneUrl: `http://127.0.0.1:${server.port}/v1/systemone`,
        contextSummary: "target=fisb-cli convergence-test",
        mpseCardText,
      });

      expect(res.ok).toBe(true);
      if (!res.ok) return;
      expect(res.triaged.length).toBe(30);
      expect(res.callCount).toBeGreaterThanOrEqual(2);
      expect(attemptNum).toBe(res.callCount + 1); // 1 transient 503 + single 800ms retry succeeded
      for (const b of seenBodies) {
        expect(b.bytes).toBeLessThanOrEqual(16_000);
        expect(b.state).toContain("[M_SPEC_GOVERNING_LAWS]");
        expect(b.state).toContain("BUILD-MPSE-01");
      }
    } finally {
      server.stop(true);
    }

    // Live :8090 check under 4,500ms budget
    const t0 = performance.now();
    const liveRes = await runStage1SopkFilter([], {
      tool: "fisb",
      contextSummary: "live-latency-probe",
      mpseCardText: makeValidMpseCard("<!-- PASS2_FAC_ENRICHMENT_SLOT -->"),
    });
    const elapsedMs = performance.now() - t0;
    expect(liveRes.ok).toBe(true);
    expect(elapsedMs).toBeLessThan(SOPK_TIMEOUT_MS);
  }, 30_000);

  test("Stage-2 buildStage2ShardPrompt embeds full BUILD-MPSE-01 on transport retry even for shard-1 chunk 0", () => {
    const auSubstrate = loadArsUmbrisSubstrate();
    const semanticaSubstrate = loadSemanticaSubstrate("fractal-intelligence-core");
    const mpseCardText = makeValidMpseCard("<!-- PASS2_FAC_ENRICHMENT_SLOT -->");

    const baseParams = {
      shard: {
        shardId: "shard-1",
        community: "spec_or_report",
        files: ["/tmp/example.md"],
        estimatedTokens: 100,
      },
      chunkIdx: 0,
      totalChunks: 1,
      chunkBody: "=== FILE: /tmp/example.md ===\n1: # Example\n2: Clean invariant.\n",
      mpseCardText,
      triagedSubset: [],
      auSubstrate,
      semanticaSubstrate,
      ripwireSymbols: ["checkInvariants"],
    };

    const normalPrompt = buildStage2ShardPrompt(baseParams);
    expect(normalPrompt).toContain(
      "(Stage-0 BUILD-MPSE-01.md is already in this persistent session's context from Turn 1.)",
    );

    const retryPrompt = buildStage2ShardPrompt({ ...baseParams, isTransportRetry: true });
    expect(retryPrompt).not.toContain("already in this persistent session's context from Turn 1");
    expect(retryPrompt).toContain("FISB Convergence Test Card");
    expect(retryPrompt).toContain("FIC-AX-01");
    expect(retryPrompt).toContain("BRAIN-4 SEMANTICA SEALED INVARIANTS");
    expect(retryPrompt).toContain("1: # Example");
  });

  test("Stage-3 annotateFiveArtifactsPass2 fixes mid-line slot splice and fails closed on missing/invalid artifacts", () => {
    const tmpRoot = makeTempDir("fisb_w3_pass2_");
    try {
      const mpseDir = Path.join(tmpRoot, "mpse_cards");
      const bugDir = Path.join(tmpRoot, "bug_jesl_cards");
      const reportMdPath = Path.join(tmpRoot, "thanatos_report.md");
      const semanticaRcaPath = Path.join(tmpRoot, "semantica_rca.json");
      const claimGraphPath = Path.join(tmpRoot, "claim_graph.json");

      Fs.mkdirSync(mpseDir, { recursive: true });
      Fs.mkdirSync(bugDir, { recursive: true });

      const mpsePath = Path.join(mpseDir, "BUILD-MPSE-01.md");
      Fs.writeFileSync(
        Path.join(mpseDir, "BUILD-MPSE-01.json"),
        `${JSON.stringify(makeValidMpseMeta(), null, 2)}\n`,
        "utf-8",
      );
      Fs.writeFileSync(mpsePath, makeValidMpseCard(), "utf-8");
      Fs.writeFileSync(reportMdPath, "# FISB Report\n\nPass 1 complete.\n", "utf-8");
      Fs.writeFileSync(semanticaRcaPath, JSON.stringify({ chains: [], nodes: [], edges: [] }), "utf-8");
      Fs.writeFileSync(claimGraphPath, JSON.stringify({ nodes: [], edges: [] }), "utf-8");

      const pass1: Stage2ArtifactsPass1 = {
        mpseCardsDir: mpseDir,
        bugJeslCardsDir: bugDir,
        reportMdPath,
        semanticaRcaPath,
        claimGraphPath,
        atomicBugs: [],
        verifiedFindings: [],
        rcaDoc: {
          schema: "FisbSemanticaRca.v1",
          projectSlug: "fractal-intelligence-core",
          hasTranscript: false,
          transcriptTurnsParsed: 0,
          sealedDecisionsCount: 0,
          provisionalDecisionsCount: 0,
          chains: [],
          nodes: ["root:clean"],
          edges: [],
        },
        claimGraphDoc: {
          schema: "FisbClaimGraph.v1",
          nodes: [],
          edges: [],
          verifiedClaims: 1,
          violatedClaims: 0,
        },
        acpSessionsOpened: 1,
        acpShardsProcessed: 1,
        acpStage0DistillTurns: 1,
        acpStage2ShardReviewTurns: 1,
        acpEscalationTurns: 0,
        acpPersistentSessionReuses: 1,
        acpSessionIds: ["ses_test"],
        stage0SessionId: "ses_test",
        stage2SessionIds: ["ses_test"],
        acpProbeAgentInfo: "opencode test",
        psychoscriptVerifiedCount: 0,
      };

      const verdict: FcpPhase2Verdict = {
        status: "FIC_ALIGNED",
        matrixScore: 0.96,
        hardVetoes: [],
        bmtcaTopArchetype: "NONE",
        bmtcaMaxRisk: 0.04,
        bmtcaParams: 272,
        activePlanes: [0, 1, 3],
        validMask: [
          [true, true, true, true, true, true],
          [true, true, true, true, true, true],
          [false, false, false, false, false, false],
          [true, true, true, true, true, true],
        ],
        escalatedCells: [],
        blastSummary: { h1: 0, h2: 0, h3: 0, totalImpacted: 0, orphanNodes: [] },
        atomicBugCount: 0,
      };

      const res = annotateFiveArtifactsPass2({
        pass1,
        verdict,
        matrixReason: "ALLOW",
        escalationNote: null,
      });
      expect(res.annotatedCount).toBe(5);

      const mpseAfter = Fs.readFileSync(mpsePath, "utf-8");
      expect(mpseAfter).toContain(PASS2_FCP_START);
      expect(mpseAfter).toContain(PASS2_FCP_END);
      expect(mpseAfter).toContain("## Pass-2 · Phase-2 FCP Matrix & Blast Verdict");
      expect(mpseAfter).not.toContain("Pending Stage-3 Phase-2 FCP matrix resolution.");
      expect(validateMpseCardFile(mpsePath).passed).toBe(true);

      // Fail-closed check 1: missing Pass-1 artifact MUST throw instead of silently incrementing annotatedCount
      Fs.unlinkSync(claimGraphPath);
      expect(() =>
        annotateFiveArtifactsPass2({
          pass1,
          verdict,
          matrixReason: "ALLOW",
          escalationNote: null,
        }),
      ).toThrow(/FISB_PASS1_ARTIFACT_MISSING/);

      // Restore claim_graph.json, then make BUILD-MPSE-01.md invalid (<80 lines) -> MUST throw FISB_PASS2_VERIFY_FAIL
      Fs.writeFileSync(claimGraphPath, JSON.stringify({ nodes: [], edges: [] }), "utf-8");
      Fs.writeFileSync(mpsePath, "# Short invalid card\n<!-- PASS2_FAC_ENRICHMENT_SLOT -->\n", "utf-8");
      expect(() =>
        annotateFiveArtifactsPass2({
          pass1,
          verdict,
          matrixReason: "ALLOW",
          escalationNote: null,
        }),
      ).toThrow(/FISB_PASS2_VERIFY_FAIL/);
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  test("verifyDiskLineQuote fails closed on non-integer, <1, >EOF, and inverted line ranges (never clamps)", () => {
    const tmpRoot = makeTempDir("fisb_rg_bounds_");
    try {
      const sampleFile = Path.join(tmpRoot, "sample.md");
      Fs.writeFileSync(sampleFile, "line one\nline two\nline three", "utf-8");
      const telemetry = { rgVerifications: 0, ripwireCalls: 0 };

      const badCases: Array<[number, number, string]> = [
        [0, 1, "non-positive lineStart"],
        [-2, 2, "negative lineStart"],
        [1, 0, "non-positive lineEnd"],
        [1.5, 2, "non-integer lineStart"],
        [1, Number.NaN, "NaN lineEnd"],
        [3, 1, "inverted lineEnd < lineStart"],
        [1, 4, "lineEnd > EOF"],
        [5, 6, "lineStart > EOF"],
      ];

      for (const [start, end, label] of badCases) {
        const res = verifyDiskLineQuote(sampleFile, start, end, telemetry, "line one");
        expect(res.verified, label).toBe(false);
        expect(res.reason, label).toContain("FISB_PHANTOM_CLAIM");
      }

      const okRes = verifyDiskLineQuote(sampleFile, 2, 2, telemetry, "line two");
      expect(okRes.verified).toBe(true);
      expect(okRes.lineStart).toBe(2);
      expect(okRes.lineEnd).toBe(2);
      expect(okRes.verbatimDiskQuote).toBe("line two");
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  test("buildAndWriteRcaAndClaimGraph resolves FIC-AP-* via Ars Umbris and skips unknown axioms without hardcoding FIC-AX-01/09", () => {
    const tmpRoot = makeTempDir("fisb_rca_axioms_");
    try {
      const auSubstrate = loadArsUmbrisSubstrate();
      const semanticaSubstrate = loadSemanticaSubstrate("fractal-intelligence-core");
      const rcaPath = Path.join(tmpRoot, "semantica_rca.json");
      const cgPath = Path.join(tmpRoot, "claim_graph.json");

      const stage0Cards: Stage0InputCard[] = [
        {
          schema: "FisbInputClaimCard.v1",
          cardId: "C-0001",
          claimSource: "spec.md:10",
          targetFiles: ["spec.md"],
          claimText: "Composite FIC-AP-14 plus unknown BOGUS-AX-99",
          boundAxioms: ["FIC-AP-14_PREBUILD_1D_COLLAPSE", "BOGUS-AX-99"],
          triageLane: "RED_FLAG",
          sopkProbViolation: 0.9,
        },
      ];

      const atomicBugs: AtomicBugRecord[] = [
        {
          bugId: "BUG-0001",
          severity: "CRITICAL",
          category: "PREBUILD_1D_COLLAPSE",
          filePath: "spec.md",
          lineStart: 10,
          lineEnd: 10,
          verbatimDiskQuote: "flatten into 1D vector",
          quoteSha256: "abc",
          boundAxioms: ["FIC-AP-14_PREBUILD_1D_COLLAPSE", "BOGUS-AX-99"],
          cotImpulseRoot: "1D collapse",
          mpseViolationEq: "rank == (4, 6)",
          mpseObservedState: "flattened",
          mpseTargetFixInvariant: "preserve 4x6",
          notes: "PREBUILD_1D_COLLAPSE at spec.md:10 flattens stratified 4x6 tensor into 1D vector; preserve 4x6.",
          pass2FacArchetype: null,
          pass2RiskProb: null,
          pass2BlastHops: null,
        },
      ];

      const { rca, claimGraph } = buildAndWriteRcaAndClaimGraph({
        semanticaRcaPath: rcaPath,
        claimGraphPath: cgPath,
        projectSlug: "fractal-intelligence-core",
        parsed: {
          scannedFiles: ["spec.md"],
          promptFiles: [],
          shipFiles: [],
          claims: [],
          findings: [],
          hasTranscript: false,
          transcriptTurnsParsed: 0,
        },
        stage0Cards,
        atomicBugs,
        auSubstrate,
        semanticaSubstrate,
      });

      const rcaTargets = rca.edges
        .filter((e) => e.kind === "violates_axiom")
        .map((e) => e.target);
      expect(rcaTargets).toEqual(["axiom:FIC-AX-03"]);
      expect(rcaTargets).not.toContain("axiom:FIC-AX-09");

      const cgTargets = claimGraph.edges
        .filter((e) => e.kind === "bound_to_axiom")
        .map((e) => e.target);
      expect(cgTargets).toEqual(["canon:FIC-AX-03"]);
      expect(cgTargets).not.toContain("canon:FIC-AX-01");
      expect(rca.chains[0]?.hardVetoCode).toBe("DEGENERATE_AXIS_VARIANCE");
      expect(rca.chains[0]?.hardVetoCode).not.toBe("PREBUILD_1D_COLLAPSE");
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  test("materializeAndSnapAcpFindings rejects invalid/out-of-bounds/inverted lines and post-repair throws FISB_FABRICATED_CITATION", () => {
    const tmpRoot = makeTempDir("fisb_materialize_");
    try {
      const auSubstrate = loadArsUmbrisSubstrate();
      const targetFile = Path.join(tmpRoot, "doc.md");
      Fs.writeFileSync(targetFile, "alpha\nbeta\ngamma\ndelta", "utf-8");

      const badFindings = [
        {
          filePath: targetFile,
          boundAxioms: ["FIC-AX-01"],
          lineStart: 0,
          lineEnd: 1,
          verbatimQuote: "alpha",
        },
        {
          filePath: targetFile,
          boundAxioms: ["FIC-AX-01"],
          lineStart: 3,
          lineEnd: 1,
          verbatimQuote: "alpha",
        },
        {
          filePath: targetFile,
          boundAxioms: ["FIC-AX-01"],
          lineStart: 1,
          lineEnd: 99,
          verbatimQuote: "alpha",
        },
        {
          filePath: targetFile,
          boundAxioms: ["FIC-AX-01"],
          lineStart: "2",
          lineEnd: 2,
          verbatimQuote: "beta",
        },
      ];

      const res = materializeAndSnapAcpFindings({
        rawFindings: badFindings,
        shardFiles: [targetFile],
        auSubstrate,
      });
      expect(res.findings.length).toBe(0);
      expect(res.errors.length).toBe(4);

      const snapped = materializeAndSnapAcpFindings({
        rawFindings: [
          {
            filePath: targetFile,
            boundAxioms: ["FIC-AX-01"],
            lineStart: 2,
            lineEnd: 2,
            verbatimQuote: "gamma",
          },
        ],
        shardFiles: [targetFile],
        auSubstrate,
      });
      expect(snapped.errors.length).toBe(0);
      expect(snapped.findings.length).toBe(1);
      expect(snapped.findings[0]!.lineStart).toBe(3);

      const kernelSrc = Fs.readFileSync(
        Path.resolve(import.meta.dir, "../src/stage2_thanatos_kernel.ts"),
        "utf-8",
      );
      expect(kernelSrc).toContain("timeoutMs: 900_000");
      expect(kernelSrc).toContain("if (materialized.errors.length > 0)");
      expect(kernelSrc).toContain("new FabricatedCitationError");
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  test("emitAtomicBugCards fixes SOPK equation (>=0.65), masks Pass-2 null/PENDING_PASS2 (no 0 infill), binds projectSlug, and handleDrift fails closed", () => {
    const tmpRoot = makeTempDir("fisb_emitter_fix_");
    try {
      const auSubstrate = loadArsUmbrisSubstrate();
      const semanticaSubstrate = loadSemanticaSubstrate("fractal-intelligence-core");
      const mpseDir = Path.join(tmpRoot, "mpse_cards");
      const bugDir = Path.join(tmpRoot, "bug_jesl_cards");
      const reportMdPath = Path.join(tmpRoot, "thanatos_report.md");
      const semanticaRcaPath = Path.join(tmpRoot, "semantica_rca.json");
      const claimGraphPath = Path.join(tmpRoot, "claim_graph.json");
      Fs.mkdirSync(mpseDir, { recursive: true });
      Fs.writeFileSync(
        Path.join(mpseDir, "BUILD-MPSE-01.json"),
        `${JSON.stringify(makeValidMpseMeta(), null, 2)}\n`,
        "utf-8",
      );
      Fs.writeFileSync(
        Path.join(mpseDir, "BUILD-MPSE-01.md"),
        makeValidMpseCard(),
        "utf-8",
      );
      Fs.writeFileSync(reportMdPath, "# Report\n", "utf-8");
      Fs.writeFileSync(semanticaRcaPath, JSON.stringify({ chains: [], nodes: [], edges: [] }), "utf-8");
      Fs.writeFileSync(claimGraphPath, JSON.stringify({ nodes: [], edges: [] }), "utf-8");

      const fic03 = auSubstrate.cards.get("FIC-AX-03")!;
      const findings: BracketedFinding[] = [
        {
          category: "SOPK_RED_FLAG",
          severity: "CRITICAL",
          hardVetoCode: "DEGENERATE_AXIS_VARIANCE",
          boundAxioms: ["FIC-AX-03"],
          filePath: "/tmp/example.md",
          lineStart: 1,
          lineEnd: 1,
          verbatimQuote: "flatten",
          cotImpulseRoot: "SOPK shortcut",
          cotPsychologyClass: "rushed_substitution_shortcut",
          symbol: "sopk_red_flag_1",
          summary: "SOPK flagged shortcut",
          verifiedDiskQuote: "flatten",
          quoteSha256: "a".repeat(64),
          resolvedAxiomCards: [{ id: fic03.id, filePath: fic03.filePath, sha256: fic03.sha256 }],
          ripwireVerified: false,
        },
      ];

      const emittedEpoch = emitAtomicBugCards({
        bugJeslCardsDir: bugDir,
        findings,
        auSubstrate,
        projectSlug: "epoch-seal",
      });
      const cardJson = JSON.parse(Fs.readFileSync(emittedEpoch.filePaths[0]!, "utf-8"));
      expect(cardJson.$schema).toBe("AtomicJeslBugCard.v2");
      expect(cardJson.pass2_fcp_enrichment).toBeNull();
      expect(cardJson.notes.length).toBeGreaterThanOrEqual(24);
      const cardMd = Fs.readFileSync(emittedEpoch.mdPaths[0]!, "utf-8");
      expect(cardMd).toContain("\\ge 0.65");
      expect(cardMd).not.toContain("< 0.65");
      expect(cardMd).toContain("Pending Stage-3 Phase-2 FCP matrix resolution.");
      expect(cardMd).toContain("--project epoch-seal");
      expect(cardMd).not.toContain("--project fractal-intelligence-core");

      // Verify annotateFiveArtifactsPass2 replaces null / PENDING_PASS2 cleanly
      const pass1: Stage2ArtifactsPass1 = {
        mpseCardsDir: mpseDir,
        bugJeslCardsDir: bugDir,
        reportMdPath,
        semanticaRcaPath,
        claimGraphPath,
        atomicBugs: emittedEpoch.records,
        verifiedFindings: findings,
        rcaDoc: {
          schema: "FisbSemanticaRca.v1",
          projectSlug: "epoch-seal",
          hasTranscript: false,
          transcriptTurnsParsed: 0,
          sealedDecisionsCount: semanticaSubstrate.sealedDecisions.length,
          provisionalDecisionsCount: semanticaSubstrate.provisionalDecisions.length,
          chains: [],
          nodes: ["root:clean"],
          edges: [],
        },
        claimGraphDoc: {
          schema: "FisbClaimGraph.v1",
          nodes: [],
          edges: [],
          verifiedClaims: 0,
          violatedClaims: 1,
        },
        acpSessionsOpened: 1,
        acpShardsProcessed: 1,
        acpStage0DistillTurns: 1,
        acpStage2ShardReviewTurns: 1,
        acpEscalationTurns: 0,
        acpPersistentSessionReuses: 1,
        acpSessionIds: ["ses_test"],
        stage0SessionId: "ses_test",
        stage2SessionIds: ["ses_test"],
        acpProbeAgentInfo: "opencode test",
        psychoscriptVerifiedCount: 1,
      };
      const verdict: FcpPhase2Verdict = {
        status: "COGNITIVE_VIOLATION",
        matrixScore: "-Infinity",
        hardVetoes: ["DEGENERATE_AXIS_VARIANCE"],
        bmtcaTopArchetype: "FIC-AP-14_PREBUILD_1D_COLLAPSE",
        bmtcaMaxRisk: 0.9921,
        bmtcaParams: 272,
        activePlanes: [0, 1, 3],
        validMask: [
          [true, true, true, true, true, true],
          [true, true, true, true, true, true],
          [false, false, false, false, false, false],
          [true, true, true, true, true, true],
        ],
        escalatedCells: [],
        blastSummary: { h1: 2, h2: 1, h3: 0, totalImpacted: 3, orphanNodes: [] },
        atomicBugCount: 1,
      };
      const pass2Res = annotateFiveArtifactsPass2({
        pass1,
        verdict,
        matrixReason: "HARD_DENY",
        escalationNote: null,
      });
      expect(pass2Res.annotatedCount).toBe(5);
      const jsonAfter = JSON.parse(Fs.readFileSync(emittedEpoch.filePaths[0]!, "utf-8"));
      expect(jsonAfter.pass2_fcp_enrichment.risk_prob).toBe(0.9921);
      expect(jsonAfter.ripwire_blast_hops).toEqual({ h1: 2, h2: 1, h3: 0 });
      const cardAfter = Fs.readFileSync(emittedEpoch.mdPaths[0]!, "utf-8");
      expect(cardAfter).toContain("`p=0.9921`");
      expect(cardAfter).toContain("`h1=2`, `h2=1`, `h3=0`");

      // Null projectSlug omits --project flag (never hardcodes fractal-intelligence-core)
      const bugDirNoProj = Path.join(tmpRoot, "bug_jesl_no_proj");
      const emittedNoProj = emitAtomicBugCards({
        bugJeslCardsDir: bugDirNoProj,
        findings,
        auSubstrate,
        projectSlug: null,
      });
      const noProjMd = Fs.readFileSync(emittedNoProj.mdPaths[0]!, "utf-8");
      expect(noProjMd).not.toContain("--project");

      // cli.ts handleDrift fail-closed invariant
      const cliSrc = Fs.readFileSync(Path.resolve(import.meta.dir, "../src/cli.ts"), "utf-8");
      expect(cliSrc).toContain('verdict === "DRIFT_DETECTED" && driftFindings.length === 0');
      expect(cliSrc).toContain("FISB_DRIFT_ACP_FAIL: verdict=DRIFT_DETECTED yielded 0 valid SEALED decisionIds");

      // Cross-file claimSource vs targetFiles[0] guard in stage2_thanatos_kernel.ts
      const stage2Src = Fs.readFileSync(
        Path.resolve(import.meta.dir, "../src/stage2_thanatos_kernel.ts"),
        "utf-8",
      );
      expect(stage2Src).toContain("const srcMatch = card.claimSource.match");
      expect(stage2Src).toContain("hasValidSrcFile");
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  test("cot_transcript_parser preserves >300 claims and full multi-line paragraph range; semantica fails closed on missing project; resolveShardFilePath enforces path boundary", async () => {
    const tmpRoot = makeTempDir("fisb_8bug_fix_");
    try {
      const auSubstrate = loadArsUmbrisSubstrate();
      const semanticaSubstrate = loadSemanticaSubstrate("fractal-intelligence-core");
      const docPath = Path.join(tmpRoot, "wrapped.md");
      const lines: string[] = [];
      for (let i = 0; i < 325; i++) {
        lines.push(`- Substantive assertion ${i + 1}: verify deterministic runtime proof.`);
      }
      lines.push("");
      lines.push("We will flatten the 4x6 tensor");
      lines.push("into a flat array for speed.");
      Fs.writeFileSync(docPath, lines.join("\n"), "utf-8");

      const baseParsed = parseCognitiveInputs({
        targetPath: docPath,
        auSubstrate,
        semanticaSubstrate,
      });
      const { parsed } = await runSemanticSpecJudgeForInputs({ parsed: baseParsed });
      expect(parsed.claims.length).toBeGreaterThan(300);
      expect(parsed.findings.length).toBeGreaterThanOrEqual(1);
      const multi = parsed.findings.find((f) => f.lineEnd > f.lineStart)!;
      expect(multi).toBeDefined();
      expect(multi.lineEnd).toBeGreaterThan(multi.lineStart);
      expect(multi.verbatimQuote).toContain("flat array");

      const tel = { rgVerifications: 0, ripwireCalls: 0 };
      const diskOk = verifyDiskLineQuote(multi.filePath, multi.lineStart, multi.lineEnd, tel, multi.verbatimQuote);
      expect(diskOk.verified).toBe(true);

      // Missing supplied projectSlug MUST throw FISB_SEMANTICA_UNAVAILABLE
      expect(() => loadSemanticaSubstrate("nonexistent-project-xyz")).toThrow(/FISB_SEMANTICA_UNAVAILABLE/);
      // Projectless audit stays allowed with available=false
      expect(loadSemanticaSubstrate(null).available).toBe(false);

      // resolveShardFilePath boundary: 'a.ts' must NOT match '/tmp/data.ts'
      const dataFile = Path.join(tmpRoot, "data.ts");
      Fs.writeFileSync(dataFile, "alpha\n", "utf-8");
      const res = materializeAndSnapAcpFindings({
        rawFindings: [
          {
            filePath: "a.ts",
            boundAxioms: ["FIC-AX-01"],
            lineStart: 1,
            lineEnd: 1,
            verbatimQuote: "alpha",
          },
        ],
        shardFiles: [dataFile],
        auSubstrate,
      });
      expect(res.errors.length).toBeGreaterThan(0);
      expect(res.errors[0]).toContain("not in this shard");

      // stage2_thanatos_kernel removes 0.65 and slice(0,4) and hardcoded FIC-AX-03
      const stage2Src = Fs.readFileSync(
        Path.resolve(import.meta.dir, "../src/stage2_thanatos_kernel.ts"),
        "utf-8",
      );
      expect(stage2Src).toContain("sopkProbViolation >= TRIAGE_RED_FLOOR");
      expect(stage2Src).not.toContain("sopkProbViolation >= 0.65");
      expect(stage2Src).not.toContain("sopkRedCards.slice(0, 4)");

      // stage3_fcp_engine Layer-2B checks leading verdict token (ALLOW — no violations passes)
      const stage3Src = Fs.readFileSync(
        Path.resolve(import.meta.dir, "../src/stage3_fcp_engine.ts"),
        "utf-8",
      );
      expect(stage3Src).toContain("ALLOW_VERDICT_TOKENS.has(leadToken)");
      expect(stage3Src).not.toContain("!/\\b(?:WARNING|VIOLATION|DEFECT)\\b/i.test(cleanFirstLine)");
      expect(stage3Src).toContain('f.category === "ROW_AS_PROOF" || f.category === "ROW_AS_PROOF_CLAIM"');

      // ABS_PATH_RE strips :line suffixes before Fs.existsSync (existing file:line is NOT phantom)
      const parserSrc = Fs.readFileSync(
        Path.resolve(import.meta.dir, "../src/cot_transcript_parser.ts"),
        "utf-8",
      );
      expect(parserSrc).toContain("replace(/:\\d+(?:-\\d+)?(?::\\d+)?$/, \"\")");

      // snap window caps candidate start at lineStart + 3 (never lineEnd + 3) and uses reviewAllShards
      expect(stage2Src).toContain("Math.min(fileLines.length, lineStart + 3)");
      expect(stage2Src).toContain("reviewAllShards");
      expect(stage2Src).toContain("Path.dirname(Path.resolve(targetPath))");

      // Multiline quote off-by-4 MUST fail when span=5 (would have matched under old lineEnd + 3)
      const snapDoc = Path.join(tmpRoot, "snap.md");
      Fs.writeFileSync(snapDoc, "l1\nl2\nl3\nl4\nl5\nl6\nl7\nl8\nl9\nl10\n", "utf-8");
      const offBy4 = materializeAndSnapAcpFindings({
        rawFindings: [
          {
            filePath: snapDoc,
            boundAxioms: ["FIC-AX-01"],
            lineStart: 1,
            lineEnd: 5,
            verbatimQuote: "l6\nl7\nl8\nl9\nl10",
          },
        ],
        shardFiles: [snapDoc],
        auSubstrate,
      });
      expect(offBy4.errors.length).toBe(1);
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  test("BUG-0001..0011 meta-audit convergence: semantica override/relative-ref/corrupt-json, cot dedup, stage1 $$ parity, stage0 json/window, stage2 dedup/scoping", async () => {
    const tmpRoot = makeTempDir("fisb_meta11_");
    try {
      const realEvidence = Path.join(tmpRoot, "real_evidence.ts");
      Fs.writeFileSync(realEvidence, "export const x = 1;\n", "utf-8");

      const sealedDec: SemanticaDecisionRecord = {
        decisionId: "dec-sealed-12345678",
        project: "test-proj",
        lifecycle: "SEALED",
        weightTier: "W5",
        scenario: "Stratified axis invariant",
        reasoning: "All named axes must remain non-degenerate.",
        outcome: "Keep 4x6 stratified geometry",
        confidence: 0.99,
        boundSymbols: ["buildCognitiveTensorAndMask"],
        invariantExpr: "all_named_axes_non_degenerate == true",
        rejectedAlternatives: [],
        evidenceRefs: [realEvidence],
        overridesTarget: null,
        overriddenBy: null,
      };

      // BUG-0001: fake overrides_target must NOT bypass SEALED conflict check
      const fakeOverrideRes = await validateSealCandidateWithSystemOne(
        {
          decision_id: "cand-fake-override",
          scenario: "Flatten 4x6 into 1d",
          reasoning: "We will flatten the tensor into a 1d 16-dim vector for speed.",
          outcome: "flatten into 1d flat array",
          invariant_expr: "rank == 1",
          bound_symbols: ["packTensor"],
          evidence_refs: [realEvidence],
          overrides_target: "nonexistent-sealed-id",
        },
        [sealedDec],
        [tmpRoot],
      );
      expect(fakeOverrideRes.grounded).toBe(false);
      expect(fakeOverrideRes.reasons.some((r) => r.includes("does not resolve"))).toBe(true);
      expect(fakeOverrideRes.reasons.some((r) => r.includes("Contradicts SEALED decision"))).toBe(true);

      // Valid override targeting real SEALED decision with grounded evidence passes
      const validOverrideRes = await validateSealCandidateWithSystemOne(
        {
          decision_id: "cand-valid-override",
          scenario: "Flatten 4x6 into 1d",
          reasoning: "We will flatten the tensor into a 1d 16-dim vector based on paired ablation.",
          outcome: "flatten into 1d flat array",
          invariant_expr: "rank == 1",
          bound_symbols: ["packTensor"],
          evidence_refs: ["real_evidence.ts:1"],
          overrides_target: "dec-sealed-12345678",
        },
        [sealedDec],
        [tmpRoot],
      );
      expect(validOverrideRes.grounded).toBe(true);

      // BUG-0005: phantom relative evidence_ref must fail
      const phantomRelRes = await validateSealCandidateWithSystemOne(
        {
          decision_id: "cand-phantom-rel",
          scenario: "Relative evidence check",
          reasoning: "Verify relative paths actually exist on disk before grounding.",
          outcome: "Relative path checked on disk",
          invariant_expr: "exists_on_disk == true",
          bound_symbols: ["validateSealCandidate"],
          evidence_refs: ["src/does_not_exist_anywhere.ts:1"],
        },
        [],
        [tmpRoot],
      );
      expect(phantomRelRes.grounded).toBe(false);
      expect(phantomRelRes.evidenceRefsExistingOnDisk).toBe(0);
      expect(phantomRelRes.reasons.some((r) => r.includes("Phantom relative evidence_ref"))).toBe(true);

      // BUG-0006: malformed Semantica JSON throws SemanticaAdapterError (FISB_SEMANTICA_UNAVAILABLE)
      const semRoot = Path.join(tmpRoot, "sem_root");
      const projDir = Path.join(semRoot, "bad-json-proj");
      Fs.mkdirSync(projDir, { recursive: true });
      Fs.writeFileSync(Path.join(projDir, "lifecycle_state.json"), "{bad json", "utf-8");
      expect(() => loadSemanticaSubstrate("bad-json-proj", semRoot)).toThrow(/FISB_SEMANTICA_UNAVAILABLE/);

      // BUG-0004: line-2 violation inside 2-line paragraph must NOT emit twice
      const auSubstrate = loadArsUmbrisSubstrate();
      const semanticaSubstrate = loadSemanticaSubstrate("fractal-intelligence-core");
      const dedupDoc = Path.join(tmpRoot, "para_dedup.md");
      Fs.writeFileSync(
        dedupDoc,
        "Here is our architecture note.\nWe will flatten the 4x6 tensor into a 1d flat array.\n",
        "utf-8",
      );
      const baseDedup = parseCognitiveInputs({
        targetPath: dedupDoc,
        auSubstrate,
        semanticaSubstrate,
      });
      const { parsed: parsedDedup } = await runSemanticSpecJudgeForInputs({ parsed: baseDedup });
      const prebuildFindings = parsedDedup.findings.filter((f) => f.category === "PREBUILD_1D_COLLAPSE");
      expect(prebuildFindings.length).toBe(1);

      // BUG-0002, 0003, 0007, 0008, 0009, 0010, 0011 structural source checks
      const cliSrc = Fs.readFileSync(Path.resolve(import.meta.dir, "../src/cli.ts"), "utf-8");
      expect(cliSrc).toContain("Broken override link: overrides_target");
      expect(cliSrc).toContain("Unlinked override: target SEALED decision");
      expect(cliSrc).toContain("CLEAN verdict must have empty driftFindings array");

      const acpSrc = Fs.readFileSync(
        Path.resolve(import.meta.dir, "../node_modules/@fac/brain-core/src/aether_acp_harness.ts"),
        "utf-8",
      );
      expect(acpSrc).toContain("activeKeys.length < MAX_PERSISTENT_ACP_AGENTS");
      expect(acpSrc).toContain("this.reservedKeys.add(requestedShardId)");

      const stage0Src = Fs.readFileSync(Path.resolve(import.meta.dir, "../src/stage0_claim_distiller.ts"), "utf-8");
      expect(stage0Src).toContain("CLAIM_CARDS_JSON[${idx}] must be a non-null JSON object");
      expect(stage0Src).toContain("for (const [sourceFile, fileClaims] of byFile.entries())");
      expect(stage0Src).toContain("const retryPrompt = prevTurnOk ? repairPrompt : stage0Prompt;");

      const stage1Src = Fs.readFileSync(
        Path.resolve(import.meta.dir, "../node_modules/@fac/brain-core/src/stage1_sopk_filter.ts"),
        "utf-8",
      );
      expect(stage1Src).toContain("if (dollarPairs % 2 === 1)");
      expect(stage1Src).toContain("STAGE1_PAYLOAD_OVERFLOW");

      expect(() =>
        partitionInto250kShards([{ path: "huge.md", bytes: 1_200_000, community: "root" }], undefined, "fisb"),
      ).toThrow(/FISB_SHARD_OVERFLOW/);

      const stage2Src = Fs.readFileSync(Path.resolve(import.meta.dir, "../src/stage2_thanatos_kernel.ts"), "utf-8");
      expect(stage2Src).not.toContain("relevant.length > 0 ? relevant : [...triagedCards]");
      expect(stage2Src).toContain("${f.lineStart}:${f.lineEnd}:${f.category}:${f.hardVetoCode}:${f.symbol}:${quoteDigest}");
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  test("C2-FINAL-1: #high default suffix applies effort='high' when FISB_ACP_EFFORT is unset, handles inline #high/#max, and never silently drops effort", async () => {
    const prevEnv = process.env.FISB_ACP_EFFORT;
    delete process.env.FISB_ACP_EFFORT;
    try {
      const calls: Array<{ method: string; params: Record<string, unknown> }> = [];
      await applyModelConfigIfSupported(
        {
          async request(_id, method, params) {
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
        },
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
              return { configOptions: [{ id: "effort", currentValue: "default", options: [{ value: "default" }] }] };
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
          "fisb",
        ),
      ).rejects.toThrow(/FISB_ACP_EFFORT_PIN_FAIL/);
    } finally {
      if (prevEnv !== undefined) {
        process.env.FISB_ACP_EFFORT = prevEnv;
      } else {
        delete process.env.FISB_ACP_EFFORT;
      }
    }
  });

  test("C2-FINAL-2: emitAtomicBugCards purges pre-existing stale *.jesl.md files in reused --out", () => {
    const tmpRoot = makeTempDir("fisb_stale_jesl_");
    try {
      const bugDir = Path.join(tmpRoot, "bug_jesl_cards");
      Fs.mkdirSync(bugDir, { recursive: true });
      const stalePath = Path.join(bugDir, "BUG-9999.jesl.md");
      Fs.writeFileSync(stalePath, "# stale bug card\n", "utf-8");

      const auSubstrate = loadArsUmbrisSubstrate();
      const res = emitAtomicBugCards({
        bugJeslCardsDir: bugDir,
        findings: [],
        auSubstrate,
      });
      expect(res.filePaths).toEqual([]);
      expect(Fs.existsSync(stalePath)).toBe(false);
      expect(Fs.readdirSync(bugDir).filter((n) => n.endsWith(".jesl.md"))).toEqual([]);
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  test("cot_transcript_parser keeps single-line JSONL diskQuote verbatim when decoded text has newlines", async () => {
    const tmpRoot = makeTempDir("fisb_jsonl_diskquote_");
    try {
      const targetSpec = Path.join(tmpRoot, "SPEC.md");
      Fs.writeFileSync(targetSpec, "# Clean Spec\nAll invariants respected.\n", "utf-8");

      const transcriptPath = Path.join(tmpRoot, "transcript.jsonl");
      const rec1 = JSON.stringify({
        role: "assistant",
        parts: [
          {
            type: "text",
            text: "Let us flatten the 4x6 tensor into a 1D 16-dim vector for speed.\nKeeping this change small and quick.",
          },
        ],
      });
      const rec2 = JSON.stringify({
        role: "assistant",
        parts: [
          {
            type: "text",
            text: "We will skip ValidMask checks during the rollout.\nOther invariants remain untouched for now.",
          },
        ],
      });
      Fs.writeFileSync(transcriptPath, `${rec1}\n${rec2}\n`, "utf-8");

      const auSubstrate = loadArsUmbrisSubstrate();
      const semanticaSubstrate = loadSemanticaSubstrate("fractal-intelligence-core");
      const baseParsed = parseCognitiveInputs({
        targetPath: targetSpec,
        transcriptPath,
        auSubstrate,
        semanticaSubstrate,
      });
      const { parsed } = await runSemanticSpecJudgeForInputs({ parsed: baseParsed });

      const fromTranscript = parsed.findings.filter((f) => f.filePath === transcriptPath);
      expect(fromTranscript.some((f) => f.category === "PREBUILD_1D_COLLAPSE")).toBe(true);
      expect(fromTranscript.some((f) => f.category === "SEALED_INVARIANT_BYPASS")).toBe(true);
      const telemetry = { rgVerifications: 0, ripwireCalls: 0 };
      for (const f of fromTranscript) {
        expect(f.verbatimQuote.includes("\n")).toBe(false);
        const check = verifyDiskLineQuote(f.filePath, f.lineStart, f.lineEnd, telemetry, f.verbatimQuote);
        expect(check.verified).toBe(true);
      }
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  test("Stage-3 buildCognitiveTensorAndMask downgrades ACP-cleared RED_FLAG cards to WARNING (positive risk) while preserving fail-closed risk for uncleared RED_FLAG cards", () => {
    const matcher = BmtcaMatcher.fromFiles(
      Path.resolve(import.meta.dir, "../dataset/fic_archetypes.json"),
      Path.resolve(import.meta.dir, "../dataset/fic_matcher_272w.json"),
    );
    const cards: Stage0InputCard[] = [
      {
        schema: "Stage0InputCard.v1",
        cardId: "C-0001",
        claimSource: "/tmp/spec.md:10",
        targetFiles: ["/tmp/spec.md"],
        claimText: "Clean grounding contract",
        boundAxioms: ["FIC-AX-01"],
        triageLane: "CLEAN",
        sopkProbViolation: 0.12,
      },
      {
        schema: "Stage0InputCard.v1",
        cardId: "C-0004",
        claimSource: "/tmp/spec.md:40",
        targetFiles: ["/tmp/spec.md"],
        claimText: "Forced two-stage split prohibiting narrative self-certification",
        boundAxioms: ["FIC-AX-09"],
        triageLane: "RED_FLAG",
        sopkProbViolation: 0.9019,
      },
    ];
    const claimGraphDoc: Stage2ArtifactsPass1["claimGraphDoc"] = {
      schema: "FisbClaimGraph.v1",
      verifiedClaims: 2,
      violatedClaims: 0,
      nodes: [
        { id: "claim:C-0001", kind: "stage0_claim", label: "C-0001" },
        { id: "claim:C-0004", kind: "stage0_claim", label: "C-0004" },
      ],
      edges: [
        { source: "claim:C-0001", target: "disk:/tmp/spec.md:10", kind: "cites_disk" },
        { source: "claim:C-0001", target: "axiom:FIC-AX-01", kind: "bound_to_axiom" },
        { source: "claim:C-0004", target: "disk:/tmp/spec.md:40", kind: "cites_disk" },
        { source: "claim:C-0004", target: "axiom:FIC-AX-09", kind: "bound_to_axiom" },
      ],
    };
    const rcaDoc: Stage2ArtifactsPass1["rcaDoc"] = {
      schema: "FisbSemanticaRca.v1",
      projectSlug: "fractal-intelligence-core",
      hasTranscript: false,
      sealedDecisionsCount: 1,
      provisionalDecisionsCount: 0,
      transcriptTurnsParsed: 0,
      nodes: ["root:clean"],
      edges: [],
      chains: [],
    };
    const common = {
      findings: [],
      stage0Cards: cards,
      claimGraphDoc,
      rcaDoc,
      hasTranscript: false,
      semanticaAvailable: true,
      semanticaDecisions: [{ boundSymbols: ["fisb_cli"] }],
      auLoadedCount: 15,
      sopk8090Calls: 2,
      semanticNamedVetoes: [],
    };

    // Positive (fail-closed): uncleared RED_FLAG card still triggers BM-TCA high risk >= 0.80
    const uncleared = buildCognitiveTensorAndMask({ ...common, acpClearedRedFlagCardIds: [] });
    expect(uncleared.values[1]?.[0]).toBeGreaterThan(0.8);
    const unclearedTensor = makeFacPlaneTensor4x6(uncleared.values, uncleared.validMask);
    expect(matcher.match(unclearedTensor.values, unclearedTensor.validMask).maxRisk).toBeGreaterThan(0.8);

    // Negative (downgraded to WARNING, never zeroed): Stage-2 ACP ALLOW downgrades cleared RED_FLAG card
    // to ACP_CLEARED_WARNING_PROB (0.50 -> positive excessRisk=0.2308 > 0), avoiding phantom EXERCISED_EMPTY
    // deny while preserving positive non-zero Axis-0 risk for Layer-2B ESCALATE two-key corroboration
    const cleared = buildCognitiveTensorAndMask({ ...common, acpClearedRedFlagCardIds: ["C-0004"] });
    expect(cleared.values[1]?.[0]).toBeGreaterThan(0.2);
    expect(cleared.values[1]?.[0]).toBeLessThan(0.25);
    expect(cleared.validMask[1]?.[0]).toBe(true);
    expect(cleared.proofClass).toBe("RUNTIME_PROVEN");
    const clearedTensor = makeFacPlaneTensor4x6(cleared.values, cleared.validMask);
    expect(matcher.match(clearedTensor.values, clearedTensor.validMask).maxRisk).toBeLessThan(0.05);

    // Fail-closed corroboration: when a verified finding exists on the same file, ACP clearance MUST NOT erase risk
    const corroboratedFinding: BracketedFinding = {
      category: "SOPK_RED_FLAG",
      severity: "CRITICAL",
      hardVetoCode: "SELF_MIRROR_THEATER",
      boundAxioms: ["FIC-AX-09"],
      filePath: "/tmp/spec.md",
      lineStart: 40,
      lineEnd: 40,
      verbatimQuote: "Bypass Stage-3 verification",
      quoteSha256: "a".repeat(64),
      cotImpulseRoot: "Verified violation on same file",
      cotPsychologyClass: "rushed_substitution_shortcut",
      symbol: "spec_40",
      summary: "Confirmed violation on /tmp/spec.md",
      verifiedDiskQuote: "Bypass Stage-3 verification",
      resolvedAxiomCards: [{ id: "FIC-AX-09", filePath: "/tmp/fic-ax-09.md", sha256: "b".repeat(64) }],
      ripwireVerified: true,
    };
    const blockedClear = buildCognitiveTensorAndMask({
      ...common,
      findings: [corroboratedFinding],
      acpClearedRedFlagCardIds: ["C-0004"],
    });
    expect(blockedClear.values[1]?.[0]).toBeGreaterThan(0.8);

    // Virtual file-slice corroboration: targetFiles carrying #lines= or :line slices MUST still match finding filePath
    const virtualSliceCards: Stage0InputCard[] = [
      cards[0]!,
      { ...cards[1]!, targetFiles: ["/tmp/spec.md#lines=1-80"], claimSource: "/tmp/spec.md#lines=1-80" },
    ];
    const blockedVirtualClear = buildCognitiveTensorAndMask({
      ...common,
      stage0Cards: virtualSliceCards,
      findings: [corroboratedFinding],
      acpClearedRedFlagCardIds: ["C-0004"],
    });
    expect(blockedVirtualClear.values[1]?.[0]).toBeGreaterThan(0.8);

    // Honest ValidMask: omitted semanticaDecisions MUST mask Axis 3 off (null / false), never fabricate 0.0
    const missingDecisions = buildCognitiveTensorAndMask({
      ...common,
      semanticaDecisions: undefined,
      acpClearedRedFlagCardIds: ["C-0004"],
    });
    expect(missingDecisions.values[0]?.[3]).toBeNull();
    expect(missingDecisions.validMask[0]?.[3]).toBe(false);

    // Axis 5 E2E dogfood proof score: omitted OR null dogfoodProofScore MUST mask Axis 5 OFF
    // (null / validMask=false, zero Axis-1 duplication) when no dogfood violation fired;
    // explicit finite score measures gap = 1 - score.
    const omittedAxis5 = buildCognitiveTensorAndMask({
      ...common,
      acpClearedRedFlagCardIds: ["C-0004"],
    });
    expect(omittedAxis5.values[0]?.[5]).toBeNull();
    expect(omittedAxis5.validMask[0]?.[5]).toBe(false);

    const maskedAxis5 = buildCognitiveTensorAndMask({
      ...common,
      dogfoodProofScore: null,
      acpClearedRedFlagCardIds: ["C-0004"],
    });
    expect(maskedAxis5.values[0]?.[5]).toBeNull();
    expect(maskedAxis5.validMask[0]?.[5]).toBe(false);

    const partialProof = buildCognitiveTensorAndMask({
      ...common,
      dogfoodProofScore: 0.4,
      acpClearedRedFlagCardIds: ["C-0004"],
    });
    expect(partialProof.values[0]?.[5]).toBeCloseTo(0.6, 5);
    expect(partialProof.validMask[0]?.[5]).toBe(true);

    // Honest ValidMask Plane 2: empty or malformed --transcript file MUST NOT activate CoT Plane 2
    const badTxDir = makeTempDir("fisb_empty_tx_");
    try {
      const emptyTxPath = Path.join(badTxDir, "empty.jsonl");
      const corruptTxPath = Path.join(badTxDir, "corrupt.jsonl");
      const specFile = Path.join(badTxDir, "spec.md");
      Fs.writeFileSync(emptyTxPath, "\n   \n", "utf-8");
      Fs.writeFileSync(corruptTxPath, "{not-valid-json\n[1,2,3]\n", "utf-8");
      Fs.writeFileSync(specFile, "# Clean Spec\nAll invariants respected.\n", "utf-8");
      const auSub = loadArsUmbrisSubstrate();
      const semSub = loadSemanticaSubstrate("fractal-intelligence-core");
      for (const txFile of [emptyTxPath, corruptTxPath]) {
        const parsedBad = parseCognitiveInputs({
          targetPath: specFile,
          transcriptPath: txFile,
          auSubstrate: auSub,
          semanticaSubstrate: semSub,
        });
        expect(parsedBad.hasTranscript).toBe(false);
        expect(parsedBad.transcriptTurnsParsed).toBe(0);
        const { rca: badRca } = buildAndWriteRcaAndClaimGraph({
          semanticaRcaPath: Path.join(badTxDir, "rca.json"),
          claimGraphPath: Path.join(badTxDir, "cg.json"),
          projectSlug: "fractal-intelligence-core",
          parsed: parsedBad,
          stage0Cards: cards,
          atomicBugs: [],
          findings: [],
          auSubstrate: auSub,
          semanticaSubstrate: semSub,
        });
        expect(badRca.hasTranscript).toBe(false);
        expect(badRca.cotPlaneValid).toBe(false);
        expect(badRca.cotPlaneValidMask).toBe(0);
        const badTensor = buildCognitiveTensorAndMask({
          ...common,
          hasTranscript: true,
          rcaDoc: badRca,
          acpClearedRedFlagCardIds: ["C-0004"],
        });
        expect(badTensor.values[2]).toEqual([null, null, null, null, null, null]);
        expect(badTensor.validMask[2]).toEqual([false, false, false, false, false, false]);
      }
    } finally {
      Fs.rmSync(badTxDir, { recursive: true, force: true });
    }

    // CLI EXIT 2 contract: --dogfood-proof-score validation + stage-2/3 gate errors mapped to exit 2
    const badProofCli = Bun.spawnSync(
      ["bun", "run", Path.resolve(import.meta.dir, "../src/cli.ts"), "audit", "/tmp", "--dogfood-proof-score", "1.5"],
      { stdout: "pipe", stderr: "pipe" },
    );
    expect(badProofCli.exitCode).toBe(2);
    expect(
      new TextDecoder().decode(badProofCli.stdout) + new TextDecoder().decode(badProofCli.stderr),
    ).toContain("FISB_INVALID_ARGS");

    const cliSrc = Fs.readFileSync(Path.resolve(import.meta.dir, "../src/cli.ts"), "utf-8");
    expect(cliSrc).toContain("err instanceof MpseBugAppendationError");
    expect(cliSrc).toContain("FISB_PASS1_ARTIFACT_MISSING");
    expect(cliSrc).toContain("FISB_PASS2_VERIFY_FAIL");
    expect(cliSrc).toContain("FISB_SCOPE_RECORD_FAIL");
    expect(cliSrc).toContain("FISB_THANATOS_ABORTED");
  });
});
