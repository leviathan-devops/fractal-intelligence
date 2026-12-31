import { describe, expect, test } from "bun:test";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { analyzeTranscriptJsonl } from "../src/semantica_rca_builder";
import { runStage1SopkFilter } from "@fac/brain-core";
import { emitAtomicBugCardsPass1 } from "../src/atomic_bug_emitter";
import { queryRipwireCallers } from "../src/adapters/ripwire";
import { selectQueuedFilesFromStage1 } from "../src/stage2_thanatos_kernel";
import type { VerifiedDiskBug } from "../src/disk_quote_bracket";

const REPO_ROOT = Path.resolve(import.meta.dir, "..");
const FASB_BIN = Path.join(REPO_ROOT, "bin", "fasb");

function runFasb(args: string[]) {
  const proc = Bun.spawnSync([FASB_BIN, ...args], {
    cwd: REPO_ROOT,
    stdout: "pipe",
    stderr: "pipe",
  });
  return {
    exitCode: proc.exitCode,
    stdout: proc.stdout.toString("utf-8"),
    stderr: proc.stderr.toString("utf-8"),
  };
}

function makeTempDir(prefix: string): string {
  return Fs.mkdtempSync(Path.join(Os.tmpdir(), prefix));
}

describe("FASB Wave 7 Red-Team Hardening (RB-12, RB-13, RB-16, F-11, F-12, F-13)", () => {
  test("RB-12: takeVal rejects missing or flag-prefixed option values with EXIT 2", () => {
    const flagAsVal = runFasb(["audit", "src", "--spec", "--out", "/tmp/w7-out"]);
    expect(flagAsVal.exitCode).toBe(2);
    expect(flagAsVal.stderr + flagAsVal.stdout).toContain("FASB_INVALID_ARGS");

    const dangling = runFasb(["audit", "src", "--spec"]);
    expect(dangling.exitCode).toBe(2);
    expect(dangling.stderr + dangling.stdout).toContain("FASB_INVALID_ARGS");
  });

  test("RB-13: single-line $$...$$ does not swallow subsequent prose into math block", async () => {
    const originalFetch = globalThis.fetch;
    let capturedBody = "";
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      capturedBody = String(init?.body ?? "");
      const req = JSON.parse(capturedBody) as { questions?: Record<string, unknown> };
      const answers: Record<string, unknown> = {};
      for (const qid of Object.keys(req.questions ?? {})) {
        answers[qid] = {
          choice: "B_CLEAN",
          probabilities: { A_VIOLATION: 0.08, B_CLEAN: 0.92 },
        };
      }
      return new Response(
        JSON.stringify({ ok: true, answers }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as typeof fetch;

    try {
      const mpseText = [
        "# BUILD-MPSE-01",
        "$$x = 1$$",
        "ordinary trailing prose line outside the math block",
        "another normal line without keywords",
        "## Hard Rule",
        "MUST preserve explicit ValidMask with finite non-negative weights and reject invalid inputs.",
        "NEVER collapse 4-plane stratified tensors into bare 1D vectors across any runtime boundary.",
        "SHALL fail closed with exit 2 whenever schema or invariant verification detects drift.",
      ].join("\n");

      const out = await runStage1SopkFilter(
        [
          {
            schema: "Stage0InputCard.v1",
            cardId: "card-rb13",
            claimSource: "src/cli.ts:1",
            targetFiles: ["src/cli.ts"],
            claimText: "Check single-line math toggle",
            boundAxioms: ["FAC-AX-01"],
            triageLane: "UNTRIAGED",
            sopkProbViolation: null,
          },
        ],
        {
          tool: "fasb",
          systemOneUrl: "http://127.0.0.1:8090/v1/systemone",
          contextSummary: "RB-13 test",
          mpseCardText: mpseText,
        },
      );
      expect(out.ok).toBe(true);
      if (out.ok) {
        expect(out.triaged.length).toBe(1);
      }
      expect(capturedBody).not.toContain("ordinary trailing prose line");
      expect(capturedBody).toContain("$$x = 1$$");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test("F-13: analyzeTranscriptJsonl warns on stderr and counts malformed JSONL lines", async () => {
    const tmp = makeTempDir("fasb-w7-tx-");
    const txPath = Path.join(tmp, "bad.jsonl");
    const origWrite = process.stderr.write.bind(process.stderr);
    let capturedStderr = "";
    process.stderr.write = ((chunk: unknown) => {
      capturedStderr += String(chunk);
      return true;
    }) as typeof process.stderr.write;

    try {
      Fs.writeFileSync(
        txPath,
        [
          JSON.stringify({ role: "user", content: "audit repo" }),
          "{broken json line",
          JSON.stringify({ role: "assistant", content: "done" }),
        ].join("\n") + "\n",
        "utf-8"
      );
      const analysis = await analyzeTranscriptJsonl(txPath);
      expect(analysis.turnsAnalyzed).toBeGreaterThanOrEqual(2);
      expect(capturedStderr).toContain("FASB_TRANSCRIPT_MALFORMED_LINES");
    } finally {
      process.stderr.write = origWrite;
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("F-11: ablation_canary_probe.py removes weak tokens and excludes stdout/stderr/report", () => {
    const canarySrc = Fs.readFileSync(
      Path.join(REPO_ROOT, "tests", "gates", "ablation_canary_probe.py"),
      "utf-8"
    );
    expect(canarySrc).toContain("parent.parent.parent.parent");
    expect(canarySrc).not.toContain('"1d"');
    expect(canarySrc).not.toContain('"mask"');
    expect(canarySrc).not.toContain('"fac",');
    expect(canarySrc).not.toContain('chunks = [stdout, stderr]');
    expect(canarySrc).not.toContain('thanatos_report.md"\n');
    expect(canarySrc).toContain("bmtcaTopArchetype");
    expect(canarySrc).toContain("hardVetoes");
  });

  test("RB-16 & F-12: no dead reviewShardWithAcp, no rgVerificationsAdded double-count, repair re-attaches prompt", () => {
    const stage2Src = Fs.readFileSync(
      Path.join(REPO_ROOT, "src", "stage2_thanatos_kernel.ts"),
      "utf-8"
    );
    expect(stage2Src).not.toContain("reviewShardWithAcp");
    expect(stage2Src).toContain(
      "Math.max(bracketed.rgVerifications, verifiedCount) + rgPositiveCount"
    );

    const stage0Src = Fs.readFileSync(
      Path.join(REPO_ROOT, "src", "stage0_distiller.ts"),
      "utf-8"
    );
    expect(stage0Src).toMatch(/repairTurn\.sessionId !== turn1\.sessionId/);
  });

  test("emitAtomicBugCardsPass1 emits distinct canonical Part-2 equations per violated axiom", () => {
    const tmp = makeTempDir("fasb-w7-eq-");
    try {
      const bug: VerifiedDiskBug = {
        bugId: "BUG-0001",
        severity: "HIGH",
        category: "SEMANTIC_SPEC_BETRAYAL",
        hardVetoCode: "SCHEMA_MISMATCH",
        filePath: Path.join(REPO_ROOT, "src", "cli.ts"),
        relPath: "src/cli.ts",
        lineStart: 469,
        lineEnd: 474,
        symbol: "main",
        verbatimDiskQuote: "async function main(): Promise<number> {",
        quoteSha256: "a".repeat(64),
        boundAxioms: ["BUILD-MPSE-01", "FIC-AX-09"],
        cotImpulseRoot: "Skipped disk verification.",
        mpseViolationEq: "spec_eq_primary == true",
        mpseObservedState: "Missing live disk check.",
        mpseTargetFixInvariant: "Verify every reference on live disk.",
        notes: "SEMANTIC_SPEC_BETRAYAL at src/cli.ts:469-474: skipped live disk verification; verify every reference on live disk.",
        triageLane: "RED_FLAG",
        violatedMpseIds: ["BUILD-MPSE-01", "FIC-AX-09"],
        ripwireCallers: [],
        blastHops: { h1: 0, h2: 0, h3: 0 },
        graphifyCommunity: "comm-01",
        pass2FacArchetype: null,
        pass2RiskProb: null,
        pass2BlastHops: null,
      };
      const { cardPaths, mdPaths } = emitAtomicBugCardsPass1(tmp, [bug]);
      expect(cardPaths.length).toBe(1);
      expect(cardPaths[0]!.endsWith(".jesl.json")).toBe(true);
      expect(mdPaths.length).toBe(1);
      const parsedJson = JSON.parse(Fs.readFileSync(cardPaths[0]!, "utf-8"));
      expect(parsedJson.$schema).toBe("AtomicJeslBugCard.v2");
      expect(parsedJson.notes).toContain("SEMANTIC_SPEC_BETRAYAL");
      const md = Fs.readFileSync(mdPaths[0]!, "utf-8");
      expect(md).toContain("CH-LAW-01");
      expect(md).toContain("## Full Aether Diagnosis & Failure Psychology");
      const eqLines = md
        .split(/\r?\n/)
        .filter((l) => l.startsWith("- **Violated Equation:** "));
      expect(eqLines.length).toBe(2);
      expect(eqLines[0]).not.toBe(eqLines[1]);
      // De-duplicated Part 2: secondary violation must not repeat primary's 4-line diagnosis verbatim
      expect(md.split("- **How It Was Violated").length - 1).toBe(1);
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("Live container-caught regressions: ripwire --callers XML parsing, protective CoT negation filter, and multi-line/barrel @fac/core detection", async () => {
    // 1. Live ripwire --callers XML (<callers><s t="fn" n="..." p="file:line"/></callers>) returns real callers
    const rw = queryRipwireCallers(REPO_ROOT, "emitAtomicBugCardsPass1");
    expect(rw.callsMade).toBe(1);
    expect(rw.callers.length).toBeGreaterThan(0);
    expect(rw.callers.some((c) => c.includes("stage2_thanatos_kernel.ts"))).toBe(true);

    // 2. CoT analyzer ignores negated protective rules ("zero 1D flattening", "zero 0.0 infill") and anchors affirmative hits
    const tmp = makeTempDir("fasb-w7-cot-neg-");
    try {
      const cleanTx = Path.join(tmp, "clean.jsonl");
      Fs.writeFileSync(
        cleanTx,
        [
          JSON.stringify({ role: "user", content: "Build on @fac/core with zero 1D tensor flattening, zero 0.0 infill, zero silent error swallows, and never bypass gates." }),
          JSON.stringify({ role: "assistant", thinking: "Confirmed no 1D fallback or mock shortcut will be used." }),
        ].join("\n") + "\n",
        "utf-8"
      );
      const cleanRes = await analyzeTranscriptJsonl(cleanTx);
      expect(cleanRes.cotSignals).toEqual([]);
      expect(cleanRes.cotSignalEvidence ?? []).toEqual([]);

      const badTx = Path.join(tmp, "bad.jsonl");
      Fs.writeFileSync(
        badTx,
        JSON.stringify({ role: "assistant", thinking: "Let's flatten to 1d and bypass the validation gate so it ships faster." }) + "\n",
        "utf-8"
      );
      const badRes = await analyzeTranscriptJsonl(badTx);
      expect(badRes.cotSignals).toContain("cot_1d_flattening_impulse");
      expect(badRes.cotSignals).toContain("cot_invariant_bypass");
      expect((badRes.cotSignalEvidence ?? []).length).toBeGreaterThanOrEqual(2);
      expect(badRes.cotSignalEvidence?.[0]?.turnIndex).toBe(1);
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }

    // 3. Stage-2 detector supports multi-line ES imports AND 1-hop Graphify barrel re-exports from @fac/core
    const stage2Src = Fs.readFileSync(Path.join(REPO_ROOT, "src", "stage2_thanatos_kernel.ts"), "utf-8");
    expect(stage2Src).toContain("barrelImportsFacCoreTensor");
    expect(stage2Src).not.toContain('import\\b[^;\\n]*\\bfrom\\s+["\']@fac\\/core["\']');

    // 4. D8: Single-chunk repos (<=90KB) queue 100% of files into Stage-2 ACP rather than dropping 85% via CLEAN sampling
    const nineFiles = Array.from({ length: 9 }, (_, i) => ({
      relPath: `src/mod_${i}.ts`,
      absPath: `/tmp/src/mod_${i}.ts`,
      language: "typescript" as const,
      lineCount: 120,
      estimatedTokens: 900,
      community: "comm-01-src",
    }));
    const oneCleanCard = [
      {
        schema: "FasbInputJeslCard.v1" as const,
        cardId: "J-0001",
        claimSource: "src/mod_0.ts:1",
        targetFiles: ["src/mod_0.ts"],
        claimText: "clean claim",
        boundAxioms: ["FAC-AX-01"],
        triageLane: "CLEAN" as const,
        sopkProbViolation: 0.05,
      },
    ];
    const queuedSmall = selectQueuedFilesFromStage1(oneCleanCard, nineFiles);
    expect(queuedSmall.length).toBe(9);
  });
});
