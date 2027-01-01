import { describe, expect, test } from "bun:test";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { runGraphifyAnalysis } from "../src/adapters/graphify";
import {
  JeslMpseCanonError,
  loadJeslMpseCanonSubstrate,
} from "../src/adapters/jesl_mpse_canon";
import { verifyDiskQuoteBracket } from "../src/disk_quote_bracket";
import { emitAtomicBugCardsPass1 } from "../src/atomic_bug_emitter";
import { scanRepoForJeslMpseFoundationBugs } from "../src/detectors/jesl_mpse_foundation_detectors";

function mkTmp(prefix: string): string {
  return Fs.mkdtempSync(Path.join(Os.tmpdir(), prefix));
}

describe("FASB v2.1.0 — Additive JESL + MPSE + YAML + NUL Foundation Detectors", () => {
  test("Read-only AU: JESL + AU: MPSE canon loader passes positive controls and fails closed on empty dir", () => {
    const canon = loadJeslMpseCanonSubstrate();
    expect(canon.jeslPositiveControlPassed).toBe(true);
    expect(canon.mpsePositiveControlPassed).toBe(true);
    expect(canon.jeslCardsLoaded).toBeGreaterThanOrEqual(20);
    expect(canon.mpseCardsLoaded).toBeGreaterThanOrEqual(10);
    expect(canon.compactPromptAnchor).toContain("YAML_FORBIDDEN");
    expect(canon.compactPromptAnchor).toContain("MPSE-MATH-WINS");

    const emptyDir = mkTmp("fasb-v210-empty-canon-");
    try {
      expect(() =>
        loadJeslMpseCanonSubstrate({ jeslDir: emptyDir, mpseDir: emptyDir })
      ).toThrow(JeslMpseCanonError);
    } finally {
      Fs.rmSync(emptyDir, { recursive: true, force: true });
    }
  });

  test("All 8 foundation detectors catch planted defects, pass DiskQuoteBracket, and emit valid pure-JSON .jesl.json + .md pairs", () => {
    const tmp = mkTmp("fasb-v210-planted-");
    const outDir = Path.join(tmp, "out");
    const repoDir = Path.join(tmp, "repo");
    Fs.mkdirSync(Path.join(repoDir, "src"), { recursive: true });
    try {
      // Seed a clean baseline TS file so Graphify positive control > 0
      Fs.writeFileSync(
        Path.join(repoDir, "src", "index.ts"),
        `export function bootstrap(): number { return 42; }\n`,
        "utf-8"
      );

      // 1. YAML_FORBIDDEN (.yaml file + YAML frontmatter .md)
      Fs.writeFileSync(Path.join(repoDir, "config.yaml"), "mode: broken\n", "utf-8");
      Fs.writeFileSync(
        Path.join(repoDir, "REPORT.md"),
        "---\ntitle: bad\n---\n# Report\n",
        "utf-8"
      );

      // 2. JESL_NON_JSON_OR_INVALID_WORKFLOW (.jesl.md + cyclic workflow)
      Fs.writeFileSync(Path.join(repoDir, "BUG-0001.jesl.md"), "---\nbug: 1\n---\n", "utf-8");
      Fs.writeFileSync(
        Path.join(repoDir, "bad_cycle.jesl.json"),
        JSON.stringify(
          {
            $schema: "trident-workflow-v1",
            meta: { name: "cyclic-wf", tier: 1 },
            nodes: [
              { id: "a", type: "math-eval" },
              { id: "b", type: "fta-decision-gate" },
            ],
            edges: [
              { from: "a", to: "b", via: "x" },
              { from: "b", to: "a", via: "y" },
            ],
          },
          null,
          2
        ),
        "utf-8"
      );

      // 3. JESL_TIER1_LLM_LEAK (tier=1 with prompt node)
      Fs.writeFileSync(
        Path.join(repoDir, "tier1_leak.jesl.json"),
        JSON.stringify(
          {
            $schema: "trident-workflow-v1",
            meta: { name: "tier1-leak", tier: 1 },
            nodes: [{ id: "n_bad", type: "prompt", config: { text: "cheat" } }],
            edges: [],
          },
          null,
          2
        ),
        "utf-8"
      );

      // 4. JESL_STUB_CAPABILITY_LIVE (real jesl-v3-kernel/core/caps.ts pattern)
      Fs.writeFileSync(
        Path.join(repoDir, "src", "caps.ts"),
        [
          'import { Layer, Effect } from "effect";',
          "const dummyShell = { exec: () => Effect.succeed({ stdout: '', stderr: '', exitCode: 0 }) };",
          "export const ShellLive = Layer.succeed(Shell, dummyShell);",
        ].join("\n") + "\n",
        "utf-8"
      );

      // 5. JESL_CHANNEL_SWALLOW_OR_ZERO_INFILL (real jesl-v3-kernel/core/executor.ts pattern)
      Fs.writeFileSync(
        Path.join(repoDir, "src", "executor.ts"),
        [
          "export function runNode(ctx: any, nr: any, e: any) {",
          "  const val = (nr.outputs as any)?.[e.via] ?? { ok: 1 };",
          "  return ctx.channels.write(e.via, val).pipe(Effect.catchAll(() => Effect.void));",
          "}",
        ].join("\n") + "\n",
        "utf-8"
      );

      // 6. JESL_UNHASHED_JOURNAL_OR_UNBOUND_CAP (real jesl-v3-kernel/core/journal.ts pattern)
      Fs.writeFileSync(
        Path.join(repoDir, "src", "journal.ts"),
        [
          "export interface JournalRow { seq: number; ts: number; prev: string; self: string; }",
          "export function canonicalSerialize(obj: Record<string, unknown>) {",
          "  const out: string[] = [];",
          "  for (const k of Object.keys(obj).sort()) {",
          '    if (k === "self") continue;',
          '    if (k === "ts") continue;',
          "    out.push(k);",
          "  }",
          "  return out.join(',');",
          "}",
        ].join("\n") + "\n",
        "utf-8"
      );

      // 7. MPSE_PROSE_AS_MATH_OR_VACUOUS (prose stuffed inside $$...$$ + vacuous tautology)
      Fs.writeFileSync(
        Path.join(repoDir, "BUILD-MPSE-99-bad.md"),
        [
          "# BUILD-MPSE-99 · Bad Card",
          "",
          "$$always write clean maintainable modular production code without bugs$$",
          "",
          "$$x = x$$",
        ].join("\n") + "\n",
        "utf-8"
      );

      // 8. BINARY_NUL_IN_SOURCE (real jesl-v3-kernel/kernels/plan-weaver/activities.ts:270 pattern)
      Fs.writeFileSync(
        Path.join(repoDir, "src", "activities.ts"),
        Buffer.concat([
          Buffer.from("export function weavePlan(): string {\n  const ok = 'clean';\n  const bad = 'corrupt"),
          Buffer.from([0x00]),
          Buffer.from("tail';\n  return ok + bad;\n}\n"),
        ])
      );

      const graph = runGraphifyAnalysis(repoDir);
      const rawBugs = scanRepoForJeslMpseFoundationBugs({ targetDir: repoDir, graph });
      const categories = new Set(rawBugs.map((b) => b.category));

      expect(categories.has("YAML_FORBIDDEN")).toBe(true);
      expect(categories.has("JESL_NON_JSON_OR_INVALID_WORKFLOW")).toBe(true);
      expect(categories.has("JESL_TIER1_LLM_LEAK")).toBe(true);
      expect(categories.has("JESL_STUB_CAPABILITY_LIVE")).toBe(true);
      expect(categories.has("JESL_CHANNEL_SWALLOW_OR_ZERO_INFILL")).toBe(true);
      expect(categories.has("JESL_UNHASHED_JOURNAL_OR_UNBOUND_CAP")).toBe(true);
      expect(categories.has("MPSE_PROSE_AS_MATH_OR_VACUOUS")).toBe(true);
      expect(categories.has("BINARY_NUL_IN_SOURCE")).toBe(true);

      // Every raw bug MUST pass DiskQuoteBracket AND Chokepoint 1 emission cleanly!
      const bracketed = verifyDiskQuoteBracket(rawBugs, repoDir);
      expect(bracketed.verified.length).toBe(rawBugs.length);

      const emitted = emitAtomicBugCardsPass1(outDir, bracketed.verified);
      expect(emitted.cardPaths.length).toBe(rawBugs.length);
      for (const p of emitted.cardPaths) {
        expect(p.endsWith(".jesl.json")).toBe(true);
        const obj = JSON.parse(Fs.readFileSync(p, "utf-8")) as { notes: string; jesl_verify_card: { meta: { tier: number } } };
        expect(obj.notes.length).toBeGreaterThanOrEqual(24);
        expect(obj.jesl_verify_card.meta.tier).toBe(1);
      }
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("Zero false positives on clean fasb-cli, fisb-cli, and fractal-architecture-core repos, while catching real jesl-v3-kernel defects", () => {
    const cleanRepos = [
      "$FRACTAL_HOME/packages/fasb-cli",
      "$FRACTAL_HOME/packages/fisb-cli",
      "$FRACTAL_HOME/packages/fractal-architecture-core",
    ];
    for (const repo of cleanRepos) {
      const graph = runGraphifyAnalysis(repo);
      const bugs = scanRepoForJeslMpseFoundationBugs({ targetDir: repo, graph });
      expect(
        bugs,
        `Unexpected false positives on ${repo}: ${JSON.stringify(bugs.map((b) => ({ cat: b.category, file: b.relPath, line: b.lineStart })))}`
      ).toEqual([]);
    }

    // Positive control on frozen pre-overhaul jesl-v3-kernel@e42c66b (immune to Wave 1A live repo fixes)!
    const jeslRepo = "$FRACTAL_HOME/packages/jesl-v3-kernel";
    const jeslTmp = mkTmp("fasb-v210-jesl-e42c66b-");
    try {
      const arch = Bun.spawnSync(
        ["bash", "-lc", `git -C "${jeslRepo}" archive e42c66b | tar -x -C "${jeslTmp}"`],
        { stdout: "pipe", stderr: "pipe" }
      );
      expect(arch.exitCode, `git archive e42c66b failed: ${arch.stderr.toString()}`).toBe(0);
      const jeslGraph = runGraphifyAnalysis(jeslTmp);
      const jeslBugs = scanRepoForJeslMpseFoundationBugs({ targetDir: jeslTmp, graph: jeslGraph });
      const jeslCats = new Set(jeslBugs.map((b) => b.category));
      expect(jeslCats.has("JESL_STUB_CAPABILITY_LIVE")).toBe(true);
      expect(jeslCats.has("JESL_CHANNEL_SWALLOW_OR_ZERO_INFILL")).toBe(true);
      expect(jeslCats.has("JESL_UNHASHED_JOURNAL_OR_UNBOUND_CAP")).toBe(true);
      expect(jeslCats.has("BINARY_NUL_IN_SOURCE")).toBe(true);
      expect(jeslBugs.some((b) => b.relPath === "core/caps.ts")).toBe(true);
      expect(jeslBugs.some((b) => b.relPath === "core/executor.ts")).toBe(true);
      expect(jeslBugs.some((b) => b.relPath === "core/journal.ts")).toBe(true);
      expect(jeslBugs.some((b) => b.relPath === "kernels/plan-weaver/activities.ts")).toBe(true);
    } finally {
      Fs.rmSync(jeslTmp, { recursive: true, force: true });
    }
  });
});
