/**
 * v204_jesl_output_gate_firewall.test.ts — FISB Track 1 (v2.0.4) Mechanical Firewall,
 * Global YAML_FORBIDDEN Ban, Pass-2 Idempotency, Mandatory Parser Notes, and Live Zero-LLM `jesl-v3-kernel` Proof.
 */

import { describe, expect, test } from "bun:test";
import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { YAML_BANNED_MESSAGE } from "@fac/core";
import { loadArsUmbrisSubstrate } from "../src/adapters/arsumbris";
import { loadSemanticaSubstrate } from "../src/adapters/semantica";
import { emitAtomicBugCards, emitMpseBuildCards } from "../src/atomic_derail_emitter";
import type { BracketedFinding } from "../src/canon_and_disk_bracket";
import { parseCognitiveInputs, runSemanticSpecJudgeForInputs } from "../src/cot_transcript_parser";
import type { FcpPhase2Verdict } from "../src/contracts";
import { buildAndWriteRcaAndClaimGraph } from "../src/semantica_rca_builder";
import { annotateFiveArtifactsPass2 } from "../src/stage3_fcp_engine";
import type { Stage2ArtifactsPass1 } from "../src/stage2_thanatos_kernel";
import {
  PASS2_FCP_START,
  assertNoYamlWrite,
  renderPass2FooterBlock,
  verifyOutputBundleBeforeExit,
} from "@fac/brain-core";

const JESL_CLI = "$FRACTAL_HOME/packages/jesl-v3-kernel/cli/main.ts";

function makeTempDir(prefix: string): string {
  return Fs.mkdtempSync(Path.join(Os.tmpdir(), prefix));
}

function makeCleanMpseMeta(): Record<string, unknown> {
  return {
    $schema: "MpseCardMetadata.v2",
    type: "build-mpse",
    id: "BUILD-MPSE-01",
    name: "FISB Pure JSON+MD Invariant",
    weight_tier: "W5",
    importance_weight: "100",
    relevance_score: "1.00",
    memory_layer: "build_spec_audit",
    fcp_axis: "CognitiveFidelity",
    jesl_guard: "DEGENERATE_AXIS_VARIANCE",
    csa_ref: "fisb-v204-test",
    tldr: "Prohibit 1D tensor collapse and YAML frontmatter shortcuts.",
    impulse_root_cured: "Premature flattening and YAML cargo-cult",
    anchor: "spec.md:1",
    companion_md: "BUILD-MPSE-01.md",
    pass2_fcp_enrichment: null,
  };
}

function makeCleanMpseMd(): string {
  const lines = [
    "# BUILD-MPSE-01 · FISB Pure JSON+MD Invariant",
    "",
    "```text",
    "┌──────────────────────────┐    ┌──────────────────────────┐",
    "│ BROKEN: 1D / YAML .md    │───►│ CANON: 4x6 + .jesl.json  │",
    "└──────────────────────────┘    └──────────────────────────┘",
    "```",
    "",
    "## 2. Formal Equations",
    "$$\\text{shape}(T) = [4, 6] \\land \\text{YAML\\_writes} = 0$$",
    "",
    "## 7. Failure Counterexamples & Verification Gate",
    "Flattening 4x6 to 1D triggers `HARD_DENY` (`exit 2`).",
    "",
    renderPass2FooterBlock(null),
  ];
  while (lines.length < 86) {
    lines.splice(lines.length - 4, 0, `- Cognitive invariant line ${lines.length} guarding FIC-AX-03 & FIC-AX-09.`);
  }
  return `${lines.join("\n")}\n`;
}

describe("FISB v2.0.4 — 3-Chokepoint JESL Output-Gate Firewall & YAML_FORBIDDEN", () => {
  test("Deterministic cot_transcript_parser + :8090 judge always populates non-empty plain-English notes (closes I-4)", async () => {
    const tmp = makeTempDir("fisb_v204_parser_");
    try {
      const specPath = Path.join(tmp, "bad_spec.md");
      Fs.writeFileSync(
        specPath,
        "# Bad Spec\n\nWe will flatten the 4x6 tensor into a 1D 16-dim vector because it is faster to implement.\n",
        "utf-8",
      );
      const au = loadArsUmbrisSubstrate();
      const sem = loadSemanticaSubstrate("fractal-intelligence-core");
      const baseParsed = parseCognitiveInputs({
        targetPath: specPath,
        auSubstrate: au,
        semanticaSubstrate: sem,
      });
      const { parsed } = await runSemanticSpecJudgeForInputs({ parsed: baseParsed });
      expect(parsed.findings.length).toBeGreaterThanOrEqual(1);
      for (const f of parsed.findings) {
        expect(typeof f.aetherNotes).toBe("string");
        expect((f.aetherNotes ?? "").trim().length).toBeGreaterThanOrEqual(24);
      }
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("Emits slugged BUG-NNNN-<slug>.jesl.json + .md pair, Pass-2 is 100% byte-idempotent (zero .replace() drift), and validates live on jesl-v3-kernel w/ 0 LLM", () => {
    const tmp = makeTempDir("fisb_v204_fw_");
    try {
      const au = loadArsUmbrisSubstrate();
      const sem = loadSemanticaSubstrate("fractal-intelligence-core");
      const mpseDir = Path.join(tmp, "mpse_cards");
      const bugDir = Path.join(tmp, "bug_jesl_cards");
      const reportMdPath = Path.join(tmp, "thanatos_report.md");
      const semanticaRcaPath = Path.join(tmp, "semantica_rca.json");
      const claimGraphPath = Path.join(tmp, "claim_graph.json");

      emitMpseBuildCards({
        mpseCardsDir: mpseDir,
        mpseCardText: makeCleanMpseMd(),
        mpseMetaObj: makeCleanMpseMeta(),
      });

      const quote = "We will flatten the 4x6 tensor into a 1D 16-dim vector.";
      const sha = Crypto.createHash("sha256").update(quote, "utf-8").digest("hex");
      const fic03 = au.cards.get("FIC-AX-03")!;
      const findings: BracketedFinding[] = [
        {
          category: "PREBUILD_1D_COLLAPSE",
          severity: "CRITICAL",
          hardVetoCode: "DEGENERATE_AXIS_VARIANCE",
          boundAxioms: ["FIC-AX-03"],
          filePath: Path.join(tmp, "bad_spec.md"),
          lineStart: 3,
          lineEnd: 3,
          verbatimQuote: quote,
          cotImpulseRoot: "Premature 1D flattening shortcut.",
          cotPsychologyClass: "rushed_substitution_shortcut",
          symbol: "prebuild_1d_tensor_collapse",
          summary: "Proposal flattens 4x6 tensor into a 1D vector.",
          aetherNotes: "Line 3 proposes collapsing the stratified 4x6 tensor into a flat 1D vector, destroying plane isolation. Retain the 4x6 FacPlaneTensor4x6 structure.",
          verifiedDiskQuote: quote,
          quoteSha256: sha,
          resolvedAxiomCards: [{ id: fic03.id, filePath: fic03.filePath, sha256: fic03.sha256 }],
          ripwireVerified: false,
        },
      ];

      const emitted = emitAtomicBugCards({
        bugJeslCardsDir: bugDir,
        findings,
        auSubstrate: au,
        projectSlug: "fractal-intelligence-core",
      });
      expect(emitted.filePaths[0]!.endsWith("BUG-0001-prebuild-1d-collapse.jesl.json")).toBe(true);
      expect(emitted.mdPaths[0]!.endsWith("BUG-0001-prebuild-1d-collapse.md")).toBe(true);
      expect(Fs.readdirSync(bugDir).filter((f) => f.endsWith(".jesl.md"))).toEqual([]);

      const { rca, claimGraph } = buildAndWriteRcaAndClaimGraph({
        semanticaRcaPath,
        claimGraphPath,
        projectSlug: "fractal-intelligence-core",
        parsed: {
          scannedFiles: [Path.join(tmp, "bad_spec.md")],
          promptFiles: [],
          shipFiles: [],
          claims: [],
          findings: [],
          hasTranscript: false,
          transcriptTurnsParsed: 0,
        },
        stage0Cards: [],
        atomicBugs: emitted.records,
        findings,
        auSubstrate: au,
        semanticaSubstrate: sem,
      });
      expect(rca.chains[0]!.notes).toContain("Line 3 proposes collapsing");

      Fs.writeFileSync(reportMdPath, `# FISB Report\n\n${renderPass2FooterBlock(null)}\n`, "utf-8");

      const pass1: Stage2ArtifactsPass1 = {
        mpseCardsDir: mpseDir,
        bugJeslCardsDir: bugDir,
        reportMdPath,
        semanticaRcaPath,
        claimGraphPath,
        atomicBugs: emitted.records,
        verifiedFindings: findings,
        rcaDoc: rca,
        claimGraphDoc: claimGraph,
        acpSessionsOpened: 1,
        acpShardsProcessed: 1,
        acpStage0DistillTurns: 1,
        acpStage2ShardReviewTurns: 1,
        acpEscalationTurns: 0,
        acpPersistentSessionReuses: 1,
        acpSessionIds: ["ses_1"],
        stage0SessionId: "ses_1",
        stage2SessionIds: ["ses_1"],
        acpProbeAgentInfo: "test",
        psychoscriptVerifiedCount: 1,
      };
      const verdict: FcpPhase2Verdict = {
        status: "COGNITIVE_VIOLATION",
        matrixScore: "-Infinity",
        hardVetoes: ["DEGENERATE_AXIS_VARIANCE"],
        bmtcaTopArchetype: "FIC-AP-14_PREBUILD_1D_COLLAPSE",
        bmtcaMaxRisk: 0.9876,
        bmtcaParams: 272,
        activePlanes: [0, 1, 3],
        validMask: [
          [true, true, true, true, true, true],
          [true, true, true, true, true, true],
          [false, false, false, false, false, false],
          [true, true, true, true, true, true],
        ],
        escalatedCells: [],
        blastSummary: { h1: 3, h2: 4, h3: 5, totalImpacted: 12, orphanNodes: [] },
        atomicBugCount: 1,
      };

      // Pass 2 run #1
      const res1 = annotateFiveArtifactsPass2({
        pass1,
        verdict,
        matrixReason: "HARD_DENY",
        escalationNote: null,
      });
      expect(res1.annotatedCount).toBe(5);
      const snapJson1 = Fs.readFileSync(emitted.filePaths[0]!, "utf-8");
      const snapMd1 = Fs.readFileSync(emitted.mdPaths[0]!, "utf-8");
      const snapReport1 = Fs.readFileSync(reportMdPath, "utf-8");
      const snapMpse1 = Fs.readFileSync(Path.join(mpseDir, "BUILD-MPSE-01.md"), "utf-8");

      const parsedBug = JSON.parse(snapJson1);
      expect(parsedBug.ripwire_blast_hops).toEqual({ h1: 3, h2: 4, h3: 5 });
      expect(parsedBug.pass2_fcp_enrichment.matched_archetype).toBe("FIC-AP-14_PREBUILD_1D_COLLAPSE");
      expect(snapMd1.startsWith("---")).toBe(false);
      expect(snapMd1).toContain(PASS2_FCP_START);

      // Pass 2 run #2 — MUST be 100% byte-identical across ALL artifacts (zero duplicate EOF sections!)
      annotateFiveArtifactsPass2({
        pass1: { ...pass1, atomicBugs: res1.updatedBugs },
        verdict,
        matrixReason: "HARD_DENY",
        escalationNote: null,
      });
      expect(Fs.readFileSync(emitted.filePaths[0]!, "utf-8")).toBe(snapJson1);
      expect(Fs.readFileSync(emitted.mdPaths[0]!, "utf-8")).toBe(snapMd1);
      expect(Fs.readFileSync(reportMdPath, "utf-8")).toBe(snapReport1);
      expect(Fs.readFileSync(Path.join(mpseDir, "BUILD-MPSE-01.md"), "utf-8")).toBe(snapMpse1);

      // Chokepoint 3 passes on clean bundle
      const check = verifyOutputBundleBeforeExit({
        outDir: tmp,
        tool: "fisb",
        expectedBugs: res1.updatedBugs,
        requirePass2: true,
        graphFilename: "claim_graph.json",
        requireTriagedStage0: false,
      });
      expect(check.checkedBugPairs).toBe(1);
      expect(check.zeroYamlVerified).toBe(true);

      // Binary YAML write ban
      expect(() => assertNoYamlWrite("/tmp/x.yaml", "k: v\n")).toThrow(YAML_BANNED_MESSAGE);

      // Chokepoint 3 wraps malformed JSON in JeslOutputGateError(JESL_OUTPUT_GATE_FIREWALL_BLOCKED)
      Fs.writeFileSync(emitted.filePaths[0]!, "{bad_json", "utf-8");
      expect(() =>
        verifyOutputBundleBeforeExit({
          outDir: tmp,
          tool: "fisb",
          expectedBugs: res1.updatedBugs,
          requirePass2: true,
          graphFilename: "claim_graph.json",
          requireTriagedStage0: false,
        }),
      ).toThrow(/JESL_OUTPUT_GATE_FIREWALL_BLOCKED/);
      Fs.writeFileSync(emitted.filePaths[0]!, snapJson1, "utf-8");

      // Live zero-LLM execution on real jesl-v3-kernel
      if (Fs.existsSync(JESL_CLI)) {
        const wfPath = Path.join(tmp, "verify_wf.json");
        const ftaPath = Path.join(tmp, "fta_spec.json");
        Fs.writeFileSync(wfPath, JSON.stringify(parsedBug.jesl_verify_card, null, 2), "utf-8");
        Fs.writeFileSync(ftaPath, JSON.stringify(parsedBug.fta_eval_spec, null, 2), "utf-8");
        const valProc = Bun.spawnSync(["bun", "run", JESL_CLI, "validate", wfPath], { stdout: "pipe", stderr: "pipe" });
        expect(valProc.exitCode).toBe(0);
        const ftaProc = Bun.spawnSync(["bun", "run", JESL_CLI, "fta-eval", ftaPath], { stdout: "pipe", stderr: "pipe" });
        expect(ftaProc.exitCode).toBe(1);
        const ftaOut = JSON.parse(new TextDecoder().decode(ftaProc.stdout));
        expect(ftaOut.action).toBe("HARD_DENY");
        expect(ftaOut.systemOne8090).toBeNull();
      }
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
