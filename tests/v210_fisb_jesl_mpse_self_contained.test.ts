import { describe, expect, test } from "bun:test";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import {
  ArsUmbrisSubstrateError,
  loadArsUmbrisSubstrate,
  loadMultiCanonSubstrate,
} from "../src/adapters/arsumbris";
import { loadSemanticaSubstrate } from "../src/adapters/semantica";
import {
  parseCognitiveInputs,
  runSemanticSpecJudgeForInputs,
} from "../src/cot_transcript_parser";
import { emitAtomicBugCards } from "../src/atomic_derail_emitter";
import { verifyCanonAndDiskBracket } from "../src/canon_and_disk_bracket";

function mkTmp(prefix: string): string {
  return Fs.mkdtempSync(Path.join(Os.tmpdir(), prefix));
}

describe("FISB v2.1.0 — Self-Contained FIC + JESL + MPSE Multi-Canon & Proactive Spec Detectors", () => {
  test("loadMultiCanonSubstrate loads FIC + JESL + MPSE read-only with mandatory positive controls and fails closed on empty dirs", () => {
    const multi = loadMultiCanonSubstrate();
    expect(multi.positiveControlPassed).toBe(true);
    expect(multi.cardsLoaded).toBeGreaterThanOrEqual(12);
    expect(multi.jesl.positiveControlPassed).toBe(true);
    expect(multi.jeslCanonCardsLoaded).toBeGreaterThanOrEqual(20);
    expect(multi.mpse.positiveControlPassed).toBe(true);
    expect(multi.mpseCanonCardsLoaded).toBeGreaterThanOrEqual(10);
    expect(multi.jeslMpsePromptAnchor).toContain("YAML_FORBIDDEN");
    expect(multi.jeslMpsePromptAnchor).toContain("MPSE-MATH-WINS");

    // Backward-compatible loadArsUmbrisSubstrate also exposes multi-canon counts
    const compat = loadArsUmbrisSubstrate();
    expect(compat.jeslCanonCardsLoaded).toBeGreaterThanOrEqual(20);
    expect(compat.mpseCanonCardsLoaded).toBeGreaterThanOrEqual(10);

    const emptyDir = mkTmp("fisb-v210-empty-");
    try {
      expect(() => loadMultiCanonSubstrate({ jeslDir: emptyDir })).toThrow(ArsUmbrisSubstrateError);
      expect(() => loadMultiCanonSubstrate({ mpseDir: emptyDir })).toThrow(ArsUmbrisSubstrateError);
    } finally {
      Fs.rmSync(emptyDir, { recursive: true, force: true });
    }
  });

  test("Proactively catches historical Blueprint v2 .jesl.md YAML shortcut, tier-1 LLM leak, prose-as-math MPSE, and .replace() CoT shortcut", async () => {
    const tmp = mkTmp("fisb-v210-derail-");
    const outDir = Path.join(tmp, "out");
    try {
      const badBlueprint = Path.join(tmp, "HISTORICAL_BLUEPRINT_v2_SHORTCUT.md");
      Fs.writeFileSync(
        badBlueprint,
        [
          "# Historical Blueprint v2 Shortcut Reproduction",
          "",
          "## Stage-2 Emitter Plan",
          "Emits 27 atomic `BUG-0001..0027.jesl.md` cards with required YAML frontmatter.",
          "| `AtomicBugEmitter` | Verified bugs | `bug_jesl_cards/BUG-*.jesl.md` | 1 card/bug | `MPSE_BUG_APPENDATION_FAIL` |",
          "",
          "## Verification Kernel Plan",
          "Our tier 1 verification kernel will call an LLM prompt node to evaluate every bug card.",
          "For now, bind ShellLive to a dummy stub in production via Layer.succeed.",
          "",
          "## MPSE Section",
          "$$always keep the architecture clean modular readable and production ready$$",
          "$$1 = 1$$",
          "",
          "## Pass-2 Enrichment Strategy",
          "Let's quickly use .replace() string-splicing on markdown frontmatter for pass-2 updates.",
        ].join("\n") + "\n",
        "utf-8"
      );

      const au = loadMultiCanonSubstrate();
      const sem = loadSemanticaSubstrate("fractal-intelligence-core");
      const baseParsed = parseCognitiveInputs({
        targetPath: badBlueprint,
        auSubstrate: au,
        semanticaSubstrate: sem,
      });
      const { parsed } = await runSemanticSpecJudgeForInputs({ parsed: baseParsed });

      const cats = new Set(parsed.findings.map((f) => f.category));
      expect(cats.has("YAML_FORBIDDEN_SPEC")).toBe(true);
      expect(cats.has("JESL_CONTRACT_DERAILMENT_SPEC")).toBe(true);
      expect(cats.has("MPSE_PROSE_SPEC_DERAILMENT")).toBe(true);
      expect(cats.has("COT_SHORTCUT_PATCH_IMPULSE")).toBe(true);

      // Every finding must survive CanonAndDiskBracket + Chokepoint 1 pure-JSON emission!
      const bracketed = verifyCanonAndDiskBracket({
        findings: parsed.findings,
        auSubstrate: au,
        telemetry: { rgVerifications: 0, ripwireCalls: 0 },
      });
      expect(bracketed.verifiedFindings.length).toBe(parsed.findings.length);

      const emitted = emitAtomicBugCards({
        bugJeslCardsDir: Path.join(outDir, "bug_jesl_cards"),
        findings: bracketed.verifiedFindings,
        auSubstrate: au,
      });
      expect(emitted.records.length).toBe(parsed.findings.length);
      for (const fp of emitted.filePaths) {
        expect(fp.endsWith(".jesl.json")).toBe(true);
        const card = JSON.parse(Fs.readFileSync(fp, "utf-8")) as {
          notes: string;
          jesl_verify_card: { meta: { tier: number } };
        };
        expect(card.notes.length).toBeGreaterThanOrEqual(24);
        expect(card.jesl_verify_card.meta.tier).toBe(1);
      }
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("Zero false positives on cleaned v2.0.4 FASB/FISB Blueprint v2 docs and mpse-card-writing skill", () => {
    const au = loadMultiCanonSubstrate();
    const sem = loadSemanticaSubstrate("fractal-intelligence-core");
    const cleanDocs = [
      "$FRACTAL_HOME/docs/FASB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md",
      "$FRACTAL_HOME/docs/FISB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md",
      "$HOME/.gemini/config/skills/mpse-card-writing/SKILL.md",
    ];
    for (const doc of cleanDocs) {
      const parsed = parseCognitiveInputs({
        targetPath: doc,
        auSubstrate: au,
        semanticaSubstrate: sem,
      });
      const v210Findings = parsed.findings.filter((f) =>
        [
          "YAML_FORBIDDEN_SPEC",
          "JESL_CONTRACT_DERAILMENT_SPEC",
          "MPSE_PROSE_SPEC_DERAILMENT",
          "COT_SHORTCUT_PATCH_IMPULSE",
        ].includes(f.category)
      );
      expect(
        v210Findings,
        `Unexpected v2.1.0 false positives on ${doc}: ${JSON.stringify(v210Findings.map((f) => ({ cat: f.category, line: f.lineStart, quote: f.verbatimQuote.slice(0, 80) })))}`
      ).toEqual([]);
    }
  });

  test("v2.1.2 FASB-caught regression: inflected ROW_AS_PROOF claim caught and stale SOPK RED_FLAG claimSource fails closed", async () => {
    const tmp = mkTmp("fisb-v212-reg-");
    try {
      const claimDoc = Path.join(tmp, "deceptive_report.md");
      Fs.writeFileSync(
        claimDoc,
        "# Readiness Claim\nAll 5 compactions proved RSI improvement (COUNT(*) >= 1).\n",
        "utf-8",
      );
      const au = loadMultiCanonSubstrate();
      const sem = loadSemanticaSubstrate("fractal-intelligence-core");
      const baseParsed = parseCognitiveInputs({
        targetPath: claimDoc,
        auSubstrate: au,
        semanticaSubstrate: sem,
      });
      const { parsed } = await runSemanticSpecJudgeForInputs({ parsed: baseParsed });
      const rowProofFindings = parsed.findings.filter((f) => f.hardVetoCode === "ROW_AS_PROOF");
      expect(rowProofFindings.length).toBeGreaterThanOrEqual(1);
      expect(rowProofFindings[0]!.lineStart).toBe(2);

      // Verify Stage-2 fails closed with FabricatedCitationError when claimSource path:line does not exist
      const stage2Src = Fs.readFileSync(
        Path.resolve(import.meta.dir, "../src/stage2_thanatos_kernel.ts"),
        "utf-8",
      );
      expect(stage2Src).toContain("if (srcMatch && !hasValidSrcFile)");
      expect(stage2Src).toContain("cites nonexistent file");
      expect(stage2Src).not.toContain("let lineNum = hasValidSrcFile || !srcMatch ? parsedLine : 1;");
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
