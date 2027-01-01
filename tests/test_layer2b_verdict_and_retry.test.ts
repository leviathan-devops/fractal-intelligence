import { describe, expect, test } from "bun:test";
import * as Fs from "node:fs";
import * as Path from "node:path";
import {
  deriveStage3SemanticScore,
  parseLayer2BEscalationVerdict,
} from "../src/stage3_fcp_engine";

describe("Layer-2B escalation parser, Stage-1/3 band alignment, & Stage-2 transport retry invariants", () => {
  test("Stage-1 WARNING [0.35, 0.65) maps into DecisionMatrix ESCALATE (0.35, 0.75) while CLEAN <0.35 ALLOWs and RED_FLAG >=0.65 HARD_DENYs", () => {
    expect(deriveStage3SemanticScore(0.64, false)).toBe(0.38);
    expect(deriveStage3SemanticScore(0.5, false)).toBe(0.5);
    expect(deriveStage3SemanticScore(0.35, false)).toBe(0.65);
    expect(deriveStage3SemanticScore(0.34, false)).toBe(0.83);
    expect(deriveStage3SemanticScore(0.65, false)).toBe(0.35);
    expect(deriveStage3SemanticScore(0.6536, false)).toBe(0.3464);
    expect(deriveStage3SemanticScore(0.75, false)).toBe(0.25);
    expect(deriveStage3SemanticScore(0.9, false)).toBe(0.1);
    expect(deriveStage3SemanticScore(0.1, false)).toBe(0.95);
    expect(deriveStage3SemanticScore(0.05, true)).toBe(0.1);
  });
  test("parses plain and markdown-formatted VERDICT: CLEAN and DEFECT", () => {
    expect(parseLayer2BEscalationVerdict("VERDICT: CLEAN\nZero defects.")).toBe("CLEAN");
    expect(parseLayer2BEscalationVerdict("VERDICT: **CLEAN** — compliant.")).toBe("CLEAN");
    expect(parseLayer2BEscalationVerdict("**VERDICT:** `CLEAN`")).toBe("CLEAN");
    expect(parseLayer2BEscalationVerdict("`VERDICT: CLEAN`")).toBe("CLEAN");
    expect(parseLayer2BEscalationVerdict("VERDICT: **DEFECT**\nMissing mask.")).toBe("DEFECT");
    expect(parseLayer2BEscalationVerdict("VERDICT: CLEAN\nWait actually VERDICT: DEFECT")).toBe(
      "DEFECT",
    );
    expect(parseLayer2BEscalationVerdict("I reviewed the cards and have thoughts.")).toBe(
      "AMBIGUOUS",
    );
  });

  test("Stage-2 transport failure resends full self-contained prompt (never contextless stub)", () => {
    const src = Fs.readFileSync(
      Path.resolve(import.meta.dir, "../src/stage2_thanatos_kernel.ts"),
      "utf-8",
    );
    expect(src).toContain("if (!turnRes.ok)");
    expect(src).toContain("isTransportRetry: true");
    expect(src).toContain("promptStage2(workerSlotId, fullRetryPrompt, 360_000)");
    expect(src).toContain("(params.chunk.chunkIndex === 1 || params.isTransportRetry === true || isParallelChunk) &&");
    expect(src).toContain("params.promptText");
    expect(src).toContain("params.shipText");
    expect(src).toContain("const MAX_CHUNK_SOURCE_CHARS = 120_000;");
  });
});
