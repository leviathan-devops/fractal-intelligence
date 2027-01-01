/**
 * v204_jesl_output_gate_firewall.test.ts — Track 1 (v2.0.4) Mechanical Firewall,
 * Global YAML_FORBIDDEN Ban, Pass-2 Idempotency, and Live Zero-LLM `jesl-v3-kernel` Execution Suite.
 */

import { describe, expect, test } from "bun:test";
import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { YAML_BANNED_MESSAGE } from "@fac/core";
import { emitAtomicBugCardsPass1, enrichAtomicBugCardsPass2 } from "../src/atomic_bug_emitter";
import { writeReconciledStage0CardsPostSopk, enrichMpseCardsPass2 } from "../src/stage0_distiller";
import type { VerifiedDiskBug } from "../src/disk_quote_bracket";
import type { FcpPhase2Verdict, Stage0InputCard } from "../src/contracts";
import {
  JeslOutputGateError,
  PASS2_FCP_END,
  PASS2_FCP_START,
  assertNoYamlWrite,
  atomicWriteFileChecked,
  emitValidatedJeslBugPair,
  renderPass2FooterBlock,
  validateAtomicBugCardJson,
  validateJeslVerifyCardTier1,
  verifyOutputBundleBeforeExit,
} from "@fac/brain-core";

const JESL_CLI = "$FRACTAL_HOME/packages/jesl-v3-kernel/cli/main.ts";

function makeTempDir(prefix: string): string {
  return Fs.mkdtempSync(Path.join(Os.tmpdir(), prefix));
}

function makeSampleBug(dir: string): VerifiedDiskBug {
  const quote = 'pb_obj = {"status": "PASS", "rows": 1}';
  const sha = Crypto.createHash("sha256").update(quote, "utf-8").digest("hex");
  return {
    bugId: "BUG-0005",
    slug: "row-as-proof-theater",
    severity: "CRITICAL",
    category: "ROW_AS_PROOF_THEATER",
    hardVetoCode: "ROW_AS_PROOF",
    filePath: Path.join(dir, "src/fate_crash_test.py"),
    relPath: "src/fate_crash_test.py",
    lineStart: 617,
    lineEnd: 647,
    symbol: "run_proof_gate",
    verbatimDiskQuote: quote,
    quoteSha256: sha,
    boundAxioms: ["FAC-AX-07"],
    cotImpulseRoot: "Substituted hardcoded pb_obj row count for live execution.",
    mpseViolationEq: "I_live > 0 \\land MockDepth = 0",
    mpseObservedState: "Hardcoded pb_obj dict returned without invoking live runtime.",
    mpseTargetFixInvariant: "Delete pb_obj stub and hash live subprocess stdout/exit receipt.",
    notes: "run_proof_gate() fabricates a hardcoded pb_obj dict with rows=1 and returns PASS without executing the live runtime. Remove the stub and verify live stdout receipts.",
    notesAuthor: "aether_acp",
    aetherNotes: "run_proof_gate() fabricates a hardcoded pb_obj dict with rows=1 and returns PASS without executing the live runtime.\n\nDetailed Aether analysis: downstream callers in cli/main.py::run_suite trust this synthetic return value as a passing proof gate.",
    triageLane: "RED_FLAG",
    violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-07"],
    ripwireCallers: ["cli/main.py::run_suite"],
    blastHops: { h1: 0, h2: 0, h3: 0 },
    graphifyCommunity: "proof-gates",
    pass2FacArchetype: null,
    pass2RiskProb: null,
    pass2BlastHops: null,
  };
}

function makeSampleVerdict(): FcpPhase2Verdict {
  return {
    status: "SHIP_BLOCKED",
    matrixScore: "-Infinity",
    hardVetoes: ["ROW_AS_PROOF"],
    bmtcaTopArchetype: "FAC-AX-07",
    bmtcaMaxRisk: 0.9612,
    bmtcaParams: 272,
    activePlanes: [0, 1, 2],
    validMask: [
      [true, true, true, true, true, true],
      [true, true, true, true, true, true],
      [true, true, true, true, true, true],
      [false, false, false, false, false, false],
    ],
    escalatedCells: [],
    blastSummary: { h1: 2, h2: 5, h3: 11, totalImpacted: 18, orphanNodes: [] },
    atomicBugCount: 1,
  };
}

function writeCleanMpsePair(mpseDir: string): void {
  Fs.mkdirSync(mpseDir, { recursive: true });
  const meta = {
    $schema: "MpseCardMetadata.v2",
    type: "build-mpse",
    id: "BUILD-MPSE-01",
    name: "Live Verification Non-Circularity",
    weight_tier: "W5",
    importance_weight: "100",
    relevance_score: "1.00",
    memory_layer: "build_spec_audit",
    fcp_axis: "ProofIntegrity",
    jesl_guard: "ROW_AS_PROOF",
    csa_ref: "test-repo",
    tldr: "Never accept hardcoded row dicts as live runtime proof.",
    impulse_root_cured: "Row-as-proof theater",
    anchor: "src/fate_crash_test.py:617",
    companion_md: "BUILD-MPSE-01.md",
    pass2_fcp_enrichment: null,
  };
  const lines = [
    "# BUILD-MPSE-01 · Live Verification Non-Circularity",
    "",
    "```text",
    "┌──────────────────────────┐    ┌──────────────────────────┐",
    "│ BROKEN: pb_obj = PASS    │───►│ CANON: Live Runtime Gate │",
    "└──────────────────────────┘    └──────────────────────────┘",
    "```",
    "",
    "## 2. Exact Mechanical Law & Formal Mathematical Equations",
    "$$I_{\\text{live}} > 0 \\land \\text{MockDepth} = 0$$",
    "",
    "## 7. Failure Counterexamples & Verification Gate",
    "Returning synthetic pb_obj fails with `HARD_DENY` (`exit 2`).",
    "",
    renderPass2FooterBlock(null),
  ];
  while (lines.length < 86) {
    lines.splice(lines.length - 4, 0, `- Invariant line ${lines.length} enforcing live non-circular runtime proof.`);
  }
  atomicWriteFileChecked(Path.join(mpseDir, "BUILD-MPSE-01.json"), `${JSON.stringify(meta, null, 2)}\n`);
  atomicWriteFileChecked(Path.join(mpseDir, "BUILD-MPSE-01.md"), `${lines.join("\n")}\n`);
}

describe("FASB v2.0.4 — 3-Chokepoint JESL Output-Gate Firewall & YAML_FORBIDDEN", () => {
  test("Binary YAML write ban rejects .yaml/.yml, .jesl.md, and YAML frontmatter with exact message", () => {
    expect(() => assertNoYamlWrite("/tmp/config.yaml", "a: 1\n")).toThrow(YAML_BANNED_MESSAGE);
    expect(() => assertNoYamlWrite("/tmp/config.yml", "a: 1\n")).toThrow(YAML_BANNED_MESSAGE);
    expect(() => assertNoYamlWrite("/tmp/BUG-0001.jesl.md", "# hi\n")).toThrow(/JESL_OUTPUT_GATE_FIREWALL_BLOCKED/);
    expect(() =>
      assertNoYamlWrite("/tmp/BUILD-MPSE-01.md", "---\nid: BUILD-MPSE-01\n---\n# Title\n"),
    ).toThrow(YAML_BANNED_MESSAGE);
    // Pure JSON and pure Markdown pass cleanly
    expect(() => assertNoYamlWrite("/tmp/card.jesl.json", '{"ok":true}\n')).not.toThrow();
    expect(() => assertNoYamlWrite("/tmp/card.md", "# Pure Markdown\n\n---\n\nHorizontal rule OK.\n")).not.toThrow();
  });

  test("Chokepoint 1+2 emit lean .jesl.json + dense .md pair, execute live on jesl-v3-kernel w/ 0 LLM, and are byte-idempotent on Pass-2 rerun", () => {
    const tmp = makeTempDir("fasb_v204_fw_");
    try {
      const bug = makeSampleBug(tmp);
      const verdict = makeSampleVerdict();
      const { bugJeslCardsDir, cardPaths, mdPaths } = emitAtomicBugCardsPass1(tmp, [bug]);
      expect(cardPaths.length).toBe(1);
      expect(mdPaths.length).toBe(1);
      expect(cardPaths[0]!.endsWith("BUG-0005-row-as-proof-theater.jesl.json")).toBe(true);
      expect(mdPaths[0]!.endsWith("BUG-0005-row-as-proof-theater.md")).toBe(true);

      // Zero .jesl.md files exist
      expect(Fs.readdirSync(bugJeslCardsDir).filter((f) => f.endsWith(".jesl.md"))).toEqual([]);

      // Pass 2 run #1
      const pass2Run1 = enrichAtomicBugCardsPass2(bugJeslCardsDir, [bug], verdict, {
        "src/fate_crash_test.py": { h1: 2, h2: 5, h3: 11 },
      });
      expect(pass2Run1.pass2Verified).toBe(true);
      expect(pass2Run1.enriched[0]!.notes).toContain("run_proof_gate()");
      const jsonAfter1 = Fs.readFileSync(cardPaths[0]!, "utf-8");
      const mdAfter1 = Fs.readFileSync(mdPaths[0]!, "utf-8");

      // Lean JSON carries 1-paragraph notes (not dense multi-section MD!) & live blast hops
      const parsed = JSON.parse(jsonAfter1);
      expect(parsed.$schema).toBe("AtomicJeslBugCard.v2");
      expect(parsed.notes.length).toBeGreaterThanOrEqual(24);
      expect(parsed.notes.length).toBeLessThanOrEqual(1600);
      expect(parsed.ripwire_blast_hops).toEqual({ h1: 2, h2: 5, h3: 11 });
      expect(parsed.pass2_fcp_enrichment.matched_archetype).toBe("FAC-AX-07");
      expect(parsed.pass2_fcp_enrichment.matrix_score).toBe("-Infinity");
      expect(mdAfter1.startsWith("---")).toBe(false);
      expect(mdAfter1).toContain("Detailed Aether analysis:");
      expect(mdAfter1).toContain("h1=2`, `h2=5`, `h3=11`");

      // Pass 2 run #2 — MUST be 100% byte-identical (zero duplicate sections!)
      enrichAtomicBugCardsPass2(bugJeslCardsDir, [bug], verdict, {
        "src/fate_crash_test.py": { h1: 2, h2: 5, h3: 11 },
      });
      expect(Fs.readFileSync(cardPaths[0]!, "utf-8")).toBe(jsonAfter1);
      expect(Fs.readFileSync(mdPaths[0]!, "utf-8")).toBe(mdAfter1);

      // LIVE ZERO-LLM PROOF against real jesl-v3-kernel (`validate` + `fta-eval`)
      if (Fs.existsSync(JESL_CLI)) {
        const wfPath = Path.join(tmp, "verify_wf.json");
        const ftaPath = Path.join(tmp, "fta_spec.json");
        Fs.writeFileSync(wfPath, JSON.stringify(parsed.jesl_verify_card, null, 2), "utf-8");
        Fs.writeFileSync(ftaPath, JSON.stringify(parsed.fta_eval_spec, null, 2), "utf-8");

        const valProc = Bun.spawnSync(["bun", "run", JESL_CLI, "validate", wfPath], {
          stdout: "pipe",
          stderr: "pipe",
        });
        expect(valProc.exitCode).toBe(0);

        const ftaProc = Bun.spawnSync(["bun", "run", JESL_CLI, "fta-eval", ftaPath], {
          stdout: "pipe",
          stderr: "pipe",
        });
        expect(ftaProc.exitCode).toBe(1); // HARD_DENY on unfixed bug!
        const ftaOut = JSON.parse(new TextDecoder().decode(ftaProc.stdout));
        expect(ftaOut.action).toBe("HARD_DENY");
        expect(ftaOut.systemOne8090).toBeNull(); // Proven 0-LLM execution!
      }
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("Firewall hard-blocks tier-2 generative leak, missing/bloated notes, and Chokepoint 3 blocks YAML or stale UNTRIAGED leaks", () => {
    // Rejects generative node inside tier=1 jesl_verify_card
    expect(() =>
      validateJeslVerifyCardTier1(
        {
          $schema: "trident-workflow-v1",
          meta: { name: "bad-tier1", tier: 1 },
          nodes: [{ id: "n1", type: "prompt" }],
          edges: [],
          vars: {},
        },
        "test",
      ),
    ).toThrow(/JESL TIER-VIOLATION/);

    // Rejects bloated Markdown stuffed into .jesl.json `notes`
    const tmp = makeTempDir("fasb_v204_neg_");
    try {
      const bug = makeSampleBug(tmp);
      const { cardPaths } = emitAtomicBugCardsPass1(tmp, [bug]);
      const base = JSON.parse(Fs.readFileSync(cardPaths[0]!, "utf-8"));
      expect(() =>
        validateAtomicBugCardJson({ ...base, notes: "" }, "empty-notes"),
      ).toThrow(/JESL_OUTPUT_GATE_FIREWALL_BLOCKED/);
      expect(() =>
        validateAtomicBugCardJson({ ...base, notes: "# Heading\n```ts\nfull md stuffed in json\n```" }, "md-in-json"),
      ).toThrow(/JESL_OUTPUT_GATE_FIREWALL_BLOCKED/);

      // Build complete valid bundle and verify Chokepoint 3 passes, then poison & verify hard fail
      const mpseDir = Path.join(tmp, "mpse_cards");
      writeCleanMpsePair(mpseDir);
      const verdict = makeSampleVerdict();
      enrichMpseCardsPass2(mpseDir, verdict);
      const triaged: Stage0InputCard[] = [
        {
          schema: "FasbInputJeslCard.v1",
          cardId: "J-0001",
          claimSource: "src/fate_crash_test.py:617",
          targetFiles: ["src/fate_crash_test.py"],
          claimText: "Verify live proof execution",
          boundAxioms: ["FAC-AX-07"],
          triageLane: "RED_FLAG",
          sopkProbViolation: 0.92,
        },
      ];
      writeReconciledStage0CardsPostSopk(mpseDir, triaged);
      expect(Fs.existsSync(Path.join(mpseDir, "j_in", "J-0001.jesl.json"))).toBe(true);

      const pass2 = enrichAtomicBugCardsPass2(Path.join(tmp, "bug_jesl_cards"), [bug], verdict, {
        "src/fate_crash_test.py": { h1: 2, h2: 5, h3: 11 },
      });
      Fs.writeFileSync(Path.join(tmp, "thanatos_report.md"), `# Report\n${PASS2_FCP_START}\n## Pass-2\n${PASS2_FCP_END}\n`);
      Fs.writeFileSync(Path.join(tmp, "semantica_rca.json"), JSON.stringify({ pass2_fcp_enrichment: { status: "SHIP_BLOCKED" } }));
      Fs.writeFileSync(Path.join(tmp, "graphify_bugs.json"), JSON.stringify({ pass2_fcp_enrichment: { status: "SHIP_BLOCKED" } }));

      const ok = verifyOutputBundleBeforeExit({
        outDir: tmp,
        tool: "fasb",
        expectedBugs: pass2.enriched,
        requirePass2: true,
        graphFilename: "graphify_bugs.json",
        requireTriagedStage0: true,
      });
      expect(ok.checkedBugPairs).toBe(1);
      expect(ok.zeroYamlVerified).toBe(true);

      // Poison with a .yaml file -> Chokepoint 3 MUST throw YAML_FORBIDDEN
      Fs.writeFileSync(Path.join(tmp, "sneaky.yaml"), "foo: bar\n");
      expect(() =>
        verifyOutputBundleBeforeExit({
          outDir: tmp,
          tool: "fasb",
          expectedBugs: pass2.enriched,
          requirePass2: true,
          graphFilename: "graphify_bugs.json",
        }),
      ).toThrow(/YAML_FORBIDDEN/);
      Fs.unlinkSync(Path.join(tmp, "sneaky.yaml"));

      // Poison with stale UNTRIAGED Stage-0 card -> Chokepoint 3 MUST throw
      Fs.writeFileSync(
        Path.join(mpseDir, "input_jesl_cards.json"),
        JSON.stringify([{ ...triaged[0], triageLane: "UNTRIAGED", sopkProbViolation: null }]),
      );
      expect(() =>
        verifyOutputBundleBeforeExit({
          outDir: tmp,
          tool: "fasb",
          expectedBugs: pass2.enriched,
          requirePass2: true,
          graphFilename: "graphify_bugs.json",
        }),
      ).toThrow(/JESL_OUTPUT_GATE_FIREWALL_BLOCKED/);
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
