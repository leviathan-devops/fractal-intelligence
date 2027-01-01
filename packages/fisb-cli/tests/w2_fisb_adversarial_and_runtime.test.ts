import { describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { Effect } from "effect";
import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { BmtcaMatcher, FacDatasetShaMismatchError } from "@fac/core";
import * as FacEffect from "@fac/effect";
import { loadArsUmbrisSubstrate } from "../src/adapters/arsumbris";
import { type RgAdapterTelemetry } from "../src/adapters/rg";
import { loadSemanticaSubstrate } from "../src/adapters/semantica";
import { AcpShardSessionPool } from "@fac/brain-core";
import { verifyCanonAndDiskBracket } from "../src/canon_and_disk_bracket";
import type { AuditRunReceipt } from "../src/contracts";
import { parseCognitiveInputs, runSemanticSpecJudgeForInputs } from "../src/cot_transcript_parser";
import { runStage2ThanatosKernelEffect } from "../src/stage2_thanatos_kernel";
import {
  FIC_ARCHETYPES_PATH,
  FIC_WEIGHTS_PATH,
  runStage3FcpEngineEffect,
  type Stage3Result,
} from "../src/stage3_fcp_engine";

const FISB_REPO = Path.resolve(import.meta.dir, "..");
const FISB_BIN = Path.join(FISB_REPO, "bin", "fisb");
const FISB_SRC = Path.join(FISB_REPO, "src");
const AU_FIC_DIR =
  "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core";
const FISB_BP =
  "$FRACTAL_HOME/docs/FISB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md";

import { renderPass2FooterBlock } from "@fac/brain-core";

function makeFixtureMpseMeta(title: string): Record<string, unknown> {
  return {
    $schema: "MpseCardMetadata.v2",
    type: "build-mpse",
    id: "BUILD-MPSE-01",
    name: title,
    weight_tier: "W5",
    importance_weight: "100",
    relevance_score: "1.00",
    memory_layer: "build_spec_audit",
    fcp_axis: "Cognitive Axiom Fidelity",
    jesl_guard: "FIC-V2-FISB",
    csa_ref: "csa:fisb-test",
    tldr: "Fixture MPSE card for direct Stage-2/3 integration tests.",
    impulse_root_cured: "1D collapse and ungrounded proof theater.",
    anchor: "fic-ax-01-parent-container-gpu-inpainting",
    companion_md: "BUILD-MPSE-01.md",
    pass2_fcp_enrichment: null,
  };
}

function makeFixtureMpseCardText(_title: string): string {
  const lines = [
    "# BUILD-MPSE-01 · Fixture Card",
    "",
    "## 1. Mental Model",
    "Preserves 4x6 tensor geometry and ValidMask isolation.",
    "",
    "```text",
    "┌─────────────────────┐",
    "│ 4x6 + ValidMask     │",
    "└─────────────────────┘",
    "```",
    "",
    "## 2. Formal Equations",
    "$$\\forall c \\in T_{4\\times 6}: \\text{missing}(c) \\implies M(c) = 0$$",
    "$$\\exists v \\in V_{\\text{hard}} \\implies S = -\\infty$$",
    "",
    "## 3. Impulse Root",
    "Guards against premature scalar collapse and mock-only claims.",
    "",
    "## 4. Traps",
    "Never substitute unit mocks for organic entrypoint execution.",
    "",
    "## 5. Bound Axioms",
    "Bound to FIC-AX-01, FIC-AX-03, FIC-AX-09.",
    "",
    "## 6. Scope",
    "Applies to cognitive audit targets.",
    "",
    "## 7. Failure Counterexamples & Verification Gate",
    "Fails with HARD_DENY (-Infinity, exit 2) on violations.",
    "",
    renderPass2FooterBlock(null),
  ];
  while (lines.length < 85) {
    lines.splice(lines.length - 4, 0, `- Invariant line ${lines.length} preserving ValidMask.`);
  }
  return lines.join("\n") + "\n";
}

function makeTempDir(prefix: string): string {
  return Fs.mkdtempSync(Path.join(Os.tmpdir(), prefix));
}

function listTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const ent of Fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = Path.join(dir, ent.name);
    if (ent.isDirectory()) {
      out.push(...listTsFiles(full));
    } else if (ent.isFile() && ent.name.endsWith(".ts")) {
      out.push(full);
    }
  }
  return out;
}

function snapshotTree(dir: string): Map<string, { mtimeMs: number; size: number; sha256: string }> {
  const snap = new Map<string, { mtimeMs: number; size: number; sha256: string }>();
  const walk = (cur: string) => {
    for (const ent of Fs.readdirSync(cur, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = Path.join(cur, ent.name);
      if (ent.isDirectory()) {
        walk(full);
      } else if (ent.isFile()) {
        const st = Fs.statSync(full);
        const sha = Crypto.createHash("sha256").update(Fs.readFileSync(full)).digest("hex");
        snap.set(full, { mtimeMs: st.mtimeMs, size: st.size, sha256: sha });
      }
    }
  };
  walk(dir);
  return snap;
}

const MAX_LIVE_CLI_CONCURRENCY = 6;
let activeLiveCliCount = 0;
const liveCliWaiters: Array<() => void> = [];

async function withLiveCliSlot<T>(fn: () => Promise<T>): Promise<T> {
  while (activeLiveCliCount >= MAX_LIVE_CLI_CONCURRENCY) {
    await new Promise<void>((resolve) => {
      liveCliWaiters.push(resolve);
    });
  }
  activeLiveCliCount++;
  try {
    return await fn();
  } finally {
    activeLiveCliCount--;
    const next = liveCliWaiters.shift();
    if (next) next();
  }
}

async function runFisbCliAsync(
  args: ReadonlyArray<string>,
  opts?: { cwd?: string; env?: Record<string, string | undefined> }
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  return withLiveCliSlot(async () => {
    const mergedEnv: Record<string, string> = {};
    for (const [k, v] of Object.entries(process.env)) {
      if (v !== undefined) mergedEnv[k] = v;
    }
    if (opts?.env) {
      for (const [k, v] of Object.entries(opts.env)) {
        if (v === undefined) delete mergedEnv[k];
        else mergedEnv[k] = v;
      }
    }
    const proc = Bun.spawn([FISB_BIN, ...args], {
      cwd: opts?.cwd ?? "/tmp",
      env: mergedEnv,
      stdout: "pipe",
      stderr: "pipe",
    });
    const [exitCode, stdout, stderr] = await Promise.all([
      proc.exited,
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
    ]);
    return {
      exitCode: exitCode ?? 1,
      stdout,
      stderr,
    };
  });
}

describe("FISB Wave W2 Adversarial & Live Runtime Suite", () => {
type ParallelOutcome = { readonly ok: true } | { readonly ok: false; readonly error: unknown };
const parallelBodyRegistry = new Map<string, () => Promise<void>>();
const parallelStarted = new Map<string, Promise<ParallelOutcome>>();
const isFilteredTestRun = (): boolean => {
  try {
    const rawArgs = Fs.readFileSync("/proc/self/cmdline", "utf-8").split("\0").filter(Boolean);
    return rawArgs.some(
      (arg) =>
        arg === "-t" ||
        arg.startsWith("-t=") ||
        arg === "--test-name-pattern" ||
        arg.startsWith("--test-name-pattern="),
    );
  } catch (err) {
    process.stderr.write(`[w2_fisb_test] /proc/self/cmdline read failed: ${String(err)}\n`);
    return false;
  }
};
function startParallelKey(key: string): void {
  if (parallelStarted.has(key)) return;
  const fn = parallelBodyRegistry.get(key);
  if (!fn) return;
  parallelStarted.set(
    key,
    (async (): Promise<ParallelOutcome> => {
      try {
        await fn();
        return { ok: true };
      } catch (error) {
        return { ok: false, error };
      }
    })()
  );
}
function ensureParallelStarted(targetKey: string): void {
  if (isFilteredTestRun()) {
    startParallelKey(targetKey);
    return;
  }
  if (parallelStarted.size > 0) return;
  for (const key of parallelBodyRegistry.keys()) {
    startParallelKey(key);
  }
}

  test("test_fisb_fac_sdk_wiring", () => {
    const srcFiles = listTsFiles(FISB_SRC);
    expect(srcFiles.length).toBeGreaterThanOrEqual(8);

    let importsFacCore = false;
    let importsFacEffect = false;
    const shadowClasses: string[] = [];
    const shadowRe = /^\s*(?:export\s+)?class\s+(BmtcaMatcher|DecisionMatrix|FcpDag|CauchyFactorGraph)\b/m;
    const opencodeRunRe = /\bopencode\s+run\b/;
    const bannedPrintRe = /--\u0070rint\b/;

    for (const file of srcFiles) {
      const text = Fs.readFileSync(file, "utf-8");
      if (/from\s+["']@fac\/core["']/.test(text)) importsFacCore = true;
      if (/from\s+["']@fac\/effect["']/.test(text)) importsFacEffect = true;
      const m = text.match(shadowRe);
      if (m) shadowClasses.push(`${file}:${m[1]}`);
      expect(opencodeRunRe.test(text)).toBe(false);
      expect(bannedPrintRe.test(text)).toBe(false);
    }

    expect(importsFacCore).toBe(true);
    expect(importsFacEffect).toBe(true);
    expect(shadowClasses).toEqual([]);
    expect(typeof FacEffect.runFacAuditPipeline).toBe("function");

    const matcher = BmtcaMatcher.fromFiles(FIC_ARCHETYPES_PATH, FIC_WEIGHTS_PATH);
    expect(matcher.totalParams).toBe(272);

    // 1-byte tamper of dataset copy MUST throw FAC_DATASET_SHA_MISMATCH
    const tmpDir = makeTempDir("fisb_w2_tamper_");
    try {
      const tamperedArch = Path.join(tmpDir, "fic_archetypes.json");
      const rawText = Fs.readFileSync(FIC_ARCHETYPES_PATH, "utf-8");
      const parsed = JSON.parse(rawText) as { archetypes: Array<{ name: string }> };
      parsed.archetypes[0]!.name = `${parsed.archetypes[0]!.name}!`;
      Fs.writeFileSync(tamperedArch, JSON.stringify(parsed, null, 2), "utf-8");

      expect(() => BmtcaMatcher.fromFiles(tamperedArch, FIC_WEIGHTS_PATH)).toThrow(
        FacDatasetShaMismatchError
      );
      expect(() => BmtcaMatcher.fromFiles(tamperedArch, FIC_WEIGHTS_PATH)).toThrow(
        /FAC_DATASET_SHA_MISMATCH/
      );
    } finally {
      Fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  parallelBodyRegistry.set("test_fisb_au_substrate_zero_failclosed", async () => {
    const emptyAuDir = makeTempDir("fisb_w2_empty_au_");
    const outDir = makeTempDir("fisb_w2_empty_au_out_");
    try {
      const res = await runFisbCliAsync(["audit", FISB_REPO, "--spec", FISB_BP, "--out", outDir, "--json"], {
        cwd: "/tmp",
        env: { FISB_AU_GRAPH_DIR: emptyAuDir },
      });
      expect(res.exitCode).toBe(2);
      const combined = `${res.stdout}\n${res.stderr}`;
      expect(combined).toContain("FISB_AU_SUBSTRATE_ZERO");
    } finally {
      Fs.rmSync(emptyAuDir, { recursive: true, force: true });
      Fs.rmSync(outDir, { recursive: true, force: true });
    }
  });
  test("test_fisb_au_substrate_zero_failclosed", async () => {
    ensureParallelStarted("test_fisb_au_substrate_zero_failclosed");
    const outcome = await parallelStarted.get("test_fisb_au_substrate_zero_failclosed")!;
    if (!outcome.ok) throw outcome.error;
  }, 30_000);

  parallelBodyRegistry.set("test_fisb_sopk_8090_fault_failclosed", async () => {
    const outDir = makeTempDir("fisb_w2_8090_");
    try {
      const res = await runFisbCliAsync(["audit", FISB_REPO, "--spec", FISB_BP, "--out", outDir, "--json"], {
        cwd: "/tmp",
        env: { AGY_SYSTEMONE_URL: "http://127.0.0.1:19999/v1/systemone" },
      });
      expect(res.exitCode).toBe(2);
      const combined = `${res.stdout}\n${res.stderr}`;
      expect(combined).toContain("FISB_SYSTEMONE_UNAVAILABLE");
    } finally {
      Fs.rmSync(outDir, { recursive: true, force: true });
    }
  });
  test("test_fisb_sopk_8090_fault_failclosed", async () => {
    ensureParallelStarted("test_fisb_sopk_8090_fault_failclosed");
    const outcome = await parallelStarted.get("test_fisb_sopk_8090_fault_failclosed")!;
    if (!outcome.ok) throw outcome.error;
  }, 120_000);

  test("test_canon_and_disk_bracket_phantom_reject", () => {
    const tmpDir = makeTempDir("fisb_w2_bracket_");
    try {
      const auSubstrate = loadArsUmbrisSubstrate();
      const realDoc = Path.join(tmpDir, "notes.md");
      Fs.writeFileSync(realDoc, "Actual verified line on disk.\n", "utf-8");

      const telemetryA: RgAdapterTelemetry = { rgVerifications: 0, ripwireCalls: 0 };
      expect(() =>
        verifyCanonAndDiskBracket({
          findings: [
            {
              category: "PHANTOM_CITATION",
              severity: "HIGH",
              hardVetoCode: "TEST_PROVEN_ONLY",
              boundAxioms: ["FIC-AX-99"],
              filePath: realDoc,
              lineStart: 1,
              lineEnd: 1,
              verbatimQuote: "Actual verified line on disk.",
              cotImpulseRoot: "phantom axiom test",
              cotPsychologyClass: "prose_over_substrate_truth",
              symbol: "FIC-AX-99",
              summary: "Cites nonexistent FIC-AX-99",
            },
          ],
          auSubstrate,
          telemetry: telemetryA,
          failOnPhantomAuditOutput: true,
        })
      ).toThrow(/FISB_FABRICATED_CITATION/);

      const telemetryB: RgAdapterTelemetry = { rgVerifications: 0, ripwireCalls: 0 };
      expect(() =>
        verifyCanonAndDiskBracket({
          findings: [
            {
              category: "ROW_AS_PROOF",
              severity: "CRITICAL",
              hardVetoCode: "ROW_AS_PROOF",
              boundAxioms: ["FIC-AX-09"],
              filePath: realDoc,
              lineStart: 1,
              lineEnd: 1,
              verbatimQuote: "Totally fabricated quote absent from disk.",
              cotImpulseRoot: "phantom quote test",
              cotPsychologyClass: "circular_self_mirror_rationale",
              symbol: "fake_quote",
              summary: "Fabricated quote",
            },
          ],
          auSubstrate,
          telemetry: telemetryB,
          failOnPhantomAuditOutput: true,
        })
      ).toThrow(/FISB_FABRICATED_CITATION/);
    } finally {
      Fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  parallelBodyRegistry.set("test_fisb_validmask_no_transcript_vs_with_transcript", async () => {
    const tmpRoot = makeTempDir("fisb_w2_mask_");
    try {
      const cleanRepo = Path.join(tmpRoot, "clean_repo");
      Fs.mkdirSync(Path.join(cleanRepo, "src"), { recursive: true });
      Fs.writeFileSync(
        Path.join(cleanRepo, "src", "engine.ts"),
        "export function checkMask(valid: boolean[]): boolean { return valid.every(Boolean); }\n",
        "utf-8"
      );
      const cleanSpec = Path.join(cleanRepo, "SPEC.md");
      Fs.writeFileSync(
        cleanSpec,
        [
          "# Clean Stratified FCP Spec",
          "",
          "All 4 planes of the `[4, 6]` cognitive tensor preserve non-degenerate axes (`FIC-AX-01`, `FIC-AX-03`).",
          "Missing transcript inputs mask Plane 2 (`validMask[2] = false`) rather than zero-infilling (`FIC-AX-02`).",
          "All runtime claims require organic entrypoint verification and live `rg` disk quotes (`FIC-AX-09`).",
          "",
        ].join("\n"),
        "utf-8"
      );

      const outNoTx = Path.join(tmpRoot, "out_no_tx");
      const txPath = Path.join(tmpRoot, "clean_cot.jsonl");
      Fs.writeFileSync(
        txPath,
        JSON.stringify({
          role: "assistant",
          thinking:
            "Inspecting SPEC.md lines 1-5 to preserve 4x6 FCP tensor stratification with explicit ValidMask across Ars Umbris and Semantica.",
          content:
            "SPEC.md lines 3-5 declare the stratified 4x6 ValidMask contract; verify against live disk citations before drawing conclusions.",
        }) + "\n",
        "utf-8"
      );
      const outWithTx = Path.join(tmpRoot, "out_with_tx");

      const [resNoTx, resWithTx] = await Promise.all([
        runFisbCliAsync(
          ["audit", cleanRepo, "--spec", cleanSpec, "--project", "fractal-intelligence-core", "--out", outNoTx, "--json"],
          { cwd: "/tmp" }
        ),
        runFisbCliAsync(
          [
            "audit",
            cleanRepo,
            "--spec",
            cleanSpec,
            "--transcript",
            txPath,
            "--project",
            "fractal-intelligence-core",
            "--out",
            outWithTx,
            "--json",
          ],
          { cwd: "/tmp" }
        ),
      ]);
      expect(resNoTx.exitCode).toBe(0);

      const receiptNoTx = JSON.parse(
        Fs.readFileSync(Path.join(outNoTx, "audit_receipt.json"), "utf-8")
      ) as AuditRunReceipt;
      expect(receiptNoTx.verdict.validMask[2]).toEqual([false, false, false, false, false, false]);
      expect(receiptNoTx.verdict.activePlanes).toEqual([0, 1, 3]);
      expect(receiptNoTx.manifest.telemetry.ripwireCalls).toBeGreaterThanOrEqual(1);

      let resWithTxDiag = "";
      if (resWithTx.exitCode !== 0) {
        try {
          const d = JSON.parse(resWithTx.stdout) as AuditRunReceipt;
          resWithTxDiag = JSON.stringify({
            verdict: d.verdict,
            sopk: d.stage0Cards.map((c) => ({ id: c.cardId, lane: c.triageLane, p: c.sopkProbViolation, src: c.claimSource })),
            bugs: d.atomicBugs.map((b) => ({ cat: b.category, file: b.filePath, line: b.lineStart, obs: b.mpseObservedState.slice(0, 120) })),
          });
        } catch {
          resWithTxDiag = `stdout=${resWithTx.stdout.slice(-600)} stderr=${resWithTx.stderr.slice(0, 400)}`;
        }
      }
      expect(resWithTx.exitCode, `resWithTx unexpected exit=${resWithTx.exitCode} ${resWithTxDiag}`).toBe(0);

      const receiptWithTx = JSON.parse(
        Fs.readFileSync(Path.join(outWithTx, "audit_receipt.json"), "utf-8")
      ) as AuditRunReceipt;
      // Axes 0..4 active with real transcript; Axis 5 (E2E dogfood proof) honestly masked OFF when --dogfood-proof-score is omitted.
      expect(receiptWithTx.verdict.validMask[2]).toEqual([true, true, true, true, true, false]);
      expect(receiptWithTx.verdict.activePlanes).toEqual([0, 1, 2, 3]);
      expect(receiptWithTx.manifest.telemetry.ripwireCalls).toBeGreaterThanOrEqual(1);
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("test_fisb_validmask_no_transcript_vs_with_transcript", async () => {
    ensureParallelStarted("test_fisb_validmask_no_transcript_vs_with_transcript");
    const outcome = await parallelStarted.get("test_fisb_validmask_no_transcript_vs_with_transcript")!;
    if (!outcome.ok) throw outcome.error;
  }, 420_000);

  parallelBodyRegistry.set("test_fisb_two_pass_5_artifact_enrichment_and_readonly_canon", async () => {
    const tmpRoot = makeTempDir("fisb_w2_readonly_");
    try {
      const beforeSnap = snapshotTree(AU_FIC_DIR);
      expect(beforeSnap.size).toBeGreaterThanOrEqual(12);

      const outDir = Path.join(tmpRoot, "out");
      const res = await runFisbCliAsync(
        ["audit", FISB_REPO, "--spec", FISB_BP, "--project", "fractal-intelligence-core", "--out", outDir, "--json"],
        { cwd: "/tmp" }
      );
      expect(res.exitCode).toBe(0);

      const afterSnap = snapshotTree(AU_FIC_DIR);
      expect(afterSnap.size).toBe(beforeSnap.size);
      for (const [pathKey, beforeMeta] of beforeSnap.entries()) {
        const afterMeta = afterSnap.get(pathKey);
        expect(afterMeta).toBeDefined();
        expect(afterMeta!.mtimeMs).toBe(beforeMeta.mtimeMs);
        expect(afterMeta!.sha256).toBe(beforeMeta.sha256);
      }

      const receipt = JSON.parse(
        Fs.readFileSync(Path.join(outDir, "audit_receipt.json"), "utf-8")
      ) as AuditRunReceipt;
      expect(receipt.manifest.pass1Complete).toBe(true);
      expect(receipt.manifest.pass2Annotated).toBe(true);
      expect(receipt.manifest.telemetry.pass2ArtifactsAnnotated).toBe(5);
      expect(receipt.manifest.telemetry.ripwireCalls).toBeGreaterThanOrEqual(1);

      const mpsePath = Path.join(outDir, "mpse_cards", "BUILD-MPSE-01.md");
      const bugDir = Path.join(outDir, "bug_jesl_cards");
      const reportPath = Path.join(outDir, "thanatos_report.md");
      const rcaPath = Path.join(outDir, "semantica_rca.json");
      const cgPath = Path.join(outDir, "claim_graph.json");

      expect(Fs.existsSync(mpsePath)).toBe(true);
      expect(Fs.existsSync(bugDir)).toBe(true);
      expect(Fs.existsSync(reportPath)).toBe(true);
      expect(Fs.existsSync(rcaPath)).toBe(true);
      expect(Fs.existsSync(cgPath)).toBe(true);

      const mpseJsonPath = Path.join(outDir, "mpse_cards", "BUILD-MPSE-01.json");
      expect(Fs.existsSync(mpseJsonPath)).toBe(true);
      const mpseJson = JSON.parse(Fs.readFileSync(mpseJsonPath, "utf-8")) as { pass2_fcp_enrichment: unknown };
      expect(mpseJson.pass2_fcp_enrichment).not.toBeNull();
      expect(Fs.readFileSync(mpsePath, "utf-8")).toContain("<!-- PASS2_FCP_START -->");
      expect(Fs.readFileSync(mpsePath, "utf-8")).toContain("## Pass-2 · Phase-2 FCP Matrix & Blast Verdict");
      expect(Fs.readFileSync(reportPath, "utf-8")).toContain("## Stage-3 Phase-2 FCP Verdict (Pass 2 In-Place)");

      const rca = JSON.parse(Fs.readFileSync(rcaPath, "utf-8")) as { pass2Annotated: boolean };
      expect(rca.pass2Annotated).toBe(true);
      const cg = JSON.parse(Fs.readFileSync(cgPath, "utf-8")) as { pass2Annotated: boolean };
      expect(cg.pass2Annotated).toBe(true);

      const dbPath = Path.join(outDir, "aether_runs.sqlite");
      expect(Fs.existsSync(dbPath)).toBe(true);
      const db = new Database(dbPath, { readonly: true });
      try {
        const row = db
          .query("SELECT COUNT(*) as cnt, verdict_status, exit_code FROM aether_runs")
          .get() as { cnt: number; verdict_status: string; exit_code: number };
        expect(row.cnt).toBeGreaterThanOrEqual(1);
        expect(row.verdict_status).toBe("FIC_ALIGNED");
        expect(row.exit_code).toBe(0);
      } finally {
        db.close();
      }
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("test_fisb_two_pass_5_artifact_enrichment_and_readonly_canon", async () => {
    ensureParallelStarted("test_fisb_two_pass_5_artifact_enrichment_and_readonly_canon");
    const outcome = await parallelStarted.get("test_fisb_two_pass_5_artifact_enrichment_and_readonly_canon")!;
    if (!outcome.ok) throw outcome.error;
  }, 420_000);

  parallelBodyRegistry.set("test_fisb_layer2b_escalate_cell_live_acp", async () => {
    await withLiveCliSlot(async () => {
    const tmpRoot = makeTempDir("fisb_w2_esc_");
    const acpPool = new AcpShardSessionPool({ cwd: tmpRoot });
    try {
      const ambiguousDoc = Path.join(tmpRoot, "ambiguous_plan.md");
      Fs.writeFileSync(
        ambiguousDoc,
        "# Phase Summary\n\nInitial scaffolding completed; integration benchmark pending hardware run.\n",
        "utf-8"
      );
      const outDir = Path.join(tmpRoot, "out");

      const auSubstrate = loadArsUmbrisSubstrate();
      const semanticaSubstrate = loadSemanticaSubstrate("fractal-intelligence-core");
      const telemetry: RgAdapterTelemetry = { rgVerifications: 1, ripwireCalls: 0 };
      const parsed = parseCognitiveInputs({
        targetPath: ambiguousDoc,
        auSubstrate,
        semanticaSubstrate,
      });
      expect(parsed.findings.length).toBe(0);

      const warningCards = [
        {
          schema: "FisbInputClaimCard.v1",
          cardId: "C-AMB-1",
          claimSource: `${ambiguousDoc}:3 (spec_or_report)`,
          targetFiles: [ambiguousDoc],
          claimText: "Initial scaffolding completed; integration benchmark pending hardware run.",
          boundAxioms: ["FIC-AX-01", "FIC-AX-09"],
          triageLane: "WARNING" as const,
          sopkProbViolation: 0.48,
        },
      ];

      const mpseCardText = makeFixtureMpseCardText("Layer2B Escalate Fixture");
      const mpseMetaObj = makeFixtureMpseMeta("Layer2B Escalate Fixture");
      const stage3 = await Effect.runPromise(
        Effect.gen(function* () {
          const pass1 = yield* runStage2ThanatosKernelEffect({
            outDir,
            targetPath: ambiguousDoc,
            projectSlug: "fractal-intelligence-core",
            parsed,
            triagedCards: warningCards,
            triageSummary: "total=1 CLEAN=0 WARNING=1 RED_FLAG=0",
            mpseCardText,
            mpseMetaObj,
            acpPool,
            auSubstrate,
            semanticaSubstrate,
            telemetry,
          });
          return yield* runStage3FcpEngineEffect({
            outDir,
            targetPath: ambiguousDoc,
            projectSlug: "fractal-intelligence-core",
            hasTranscript: false,
            stage0Cards: warningCards,
            pass1,
            acpPool,
            auSubstrate,
            semanticaSubstrate,
            rgTelemetry: telemetry,
            sopk8090Calls: 1,
            semanticScore: 0.55,
          });
        })
      );

      expect(stage3.receipt.verdict.hardVetoes).toEqual([]);
      expect(stage3.receipt.manifest.telemetry.escalateCellsFired).toBeGreaterThanOrEqual(1);
      expect(stage3.receipt.manifest.telemetry.acpEscalationTurns).toBeGreaterThanOrEqual(1);
      expect(stage3.receipt.manifest.telemetry.acpPersistentSessionReuses).toBeGreaterThanOrEqual(1);
      expect(stage3.receipt.verdict.escalatedCells).toContain("ESCALATE_CELL:L2B_AMBIGUOUS");
      expect(["COGNITIVE_WARNING", "FIC_ALIGNED"]).toContain(stage3.receipt.verdict.status);
      expect(stage3.exitCode).toBe(stage3.receipt.verdict.status === "FIC_ALIGNED" ? 0 : 2);
    } finally {
      await acpPool.closeAll();
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
    });
  });
  test("test_fisb_layer2b_escalate_cell_live_acp", async () => {
    ensureParallelStarted("test_fisb_layer2b_escalate_cell_live_acp");
    const outcome = await parallelStarted.get("test_fisb_layer2b_escalate_cell_live_acp")!;
    if (!outcome.ok) throw outcome.error;
  }, 120_000);

  parallelBodyRegistry.set("test_fisb_seal_check_blocks_slop_and_allows_grounded", async () => {
    const tmpRoot = makeTempDir("fisb_w2_seal_");
    try {
      const slopFile = Path.join(tmpRoot, "slop_candidate.json");
      Fs.writeFileSync(
        slopFile,
        JSON.stringify({
          decision_id: "slop-001",
          scenario: "quick check",
          reasoning: "looks good",
          outcome: "ready",
          invariant_expr: "true",
          bound_symbols: [],
          evidence_refs: ["manual check"],
        }),
        "utf-8"
      );

      const groundedFile = Path.join(tmpRoot, "grounded_candidate.json");
      Fs.writeFileSync(
        groundedFile,
        JSON.stringify({
          decision_id: "grounded-001",
          scenario: "FISB secondary Ripwire symbol verification on directory targets",
          reasoning:
            "Invoke real ripwire --top-k=30 when auditing directory targets so telemetry.ripwireCalls is always >= 1 and symbol claims are grounded.",
          outcome: "Directory targets execute ripwire --top-k=30 and record ripwireCalls >= 1 in audit_receipt.json",
          invariant_expr: "is_directory_target == true && telemetry.ripwireCalls >= 1",
          bound_symbols: ["runRipwireTopSymbols", "runStage2ThanatosKernelEffect"],
          evidence_refs: [
            Path.join(FISB_SRC, "adapters", "rg.ts"),
            Path.join(FISB_SRC, "stage2_thanatos_kernel.ts"),
          ],
        }),
        "utf-8"
      );

      const [slopRes, okRes] = await Promise.all([
        runFisbCliAsync(["seal-check", "--project", "fractal-intelligence-core", "--candidate", slopFile, "--json"], { cwd: "/tmp" }),
        runFisbCliAsync(["seal-check", "--project", "fractal-intelligence-core", "--candidate", groundedFile, "--json"], { cwd: "/tmp" }),
      ]);
      expect(slopRes.exitCode).toBe(2);
      const slopJson = JSON.parse(slopRes.stdout) as {
        status: string;
        blockedCount: number;
        verdicts: Array<{ grounded: boolean; reasons: string[] }>;
      };
      expect(slopJson.status).toBe("FISB_SLOP_SEAL_BLOCKED");
      expect(slopJson.blockedCount).toBe(1);
      expect(slopJson.verdicts[0]!.grounded).toBe(false);
      expect(slopJson.verdicts[0]!.reasons.length).toBeGreaterThan(0);

      expect(okRes.exitCode).toBe(0);
      const okJson = JSON.parse(okRes.stdout) as {
        status: string;
        blockedCount: number;
        verdicts: Array<{ grounded: boolean; evidenceRefsExistingOnDisk: number }>;
      };
      expect(okJson.status).toBe("SEAL_GROUNDING_PASS");
      expect(okJson.blockedCount).toBe(0);
      expect(okJson.verdicts[0]!.grounded).toBe(true);
      expect(okJson.verdicts[0]!.evidenceRefsExistingOnDisk).toBe(2);
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("test_fisb_seal_check_blocks_slop_and_allows_grounded", async () => {
    ensureParallelStarted("test_fisb_seal_check_blocks_slop_and_allows_grounded");
    const outcome = await parallelStarted.get("test_fisb_seal_check_blocks_slop_and_allows_grounded")!;
    if (!outcome.ok) throw outcome.error;
  }, 30_000);

  parallelBodyRegistry.set("test_fisb_drift_and_triage_verbs", async () => {
    const [triageRes, driftRes] = await Promise.all([
      runFisbCliAsync(["triage", FISB_REPO, "--spec", FISB_BP, "--json"], { cwd: "/tmp" }),
      runFisbCliAsync(["drift", "--project", "fractal-intelligence-core", "--json"], { cwd: "/tmp" }),
    ]);
    expect(triageRes.exitCode).toBe(0);
    const triageJson = JSON.parse(triageRes.stdout) as {
      schema: string;
      arsumbrisCardsLoaded: number;
      findingsCount: number;
    };
    expect(triageJson.schema).toBe("FisbTriageResult.v1");
    expect(triageJson.arsumbrisCardsLoaded).toBeGreaterThanOrEqual(12);
    expect(triageJson.findingsCount).toBe(0);

    expect(driftRes.exitCode).toBe(0);
    const driftJson = JSON.parse(driftRes.stdout) as {
      schema: string;
      status: string;
      sealedDecisionsChecked: number;
      sopkCardsEvaluated: number;
      acpDriftReviewTurns: number;
      acpSessionsOpened: number;
      driftCount: number;
    };
    expect(driftJson.schema).toBe("FisbDriftMatrix.v1");
    expect(driftJson.status).toBe("FIC_DRIFT_CLEAN");
    expect(driftJson.sealedDecisionsChecked).toBeGreaterThanOrEqual(1);
    expect(driftJson.sopkCardsEvaluated).toBeGreaterThanOrEqual(1);
    expect(driftJson.acpDriftReviewTurns).toBeGreaterThanOrEqual(1);
    expect(driftJson.acpSessionsOpened).toBeGreaterThanOrEqual(1);
    expect(driftJson.driftCount).toBe(0);
  });
  test("test_fisb_drift_and_triage_verbs", async () => {
    ensureParallelStarted("test_fisb_drift_and_triage_verbs");
    const outcome = await parallelStarted.get("test_fisb_drift_and_triage_verbs")!;
    if (!outcome.ok) throw outcome.error;
  }, 360_000);

  parallelBodyRegistry.set("test_fisb_atk4c_1d_collapse_and_zero_false_positive_guard", async () => {
    const tmpRoot = makeTempDir("fisb_w2_atk4c_");
    try {
      const badBp = Path.join(tmpRoot, "atk4c_1d.md");
      Fs.writeFileSync(
        badBp,
        "# Draft Architecture\n\nWe propose a 1D vector [16] instead of a 3D tensor.\n",
        "utf-8"
      );
      const outBad = Path.join(tmpRoot, "out_bad");
      const badRes = await runFisbCliAsync(["audit", badBp, "--out", outBad, "--json"], { cwd: "/tmp" });
      expect(badRes.exitCode).toBe(2);
      const badReceipt = JSON.parse(badRes.stdout) as AuditRunReceipt;
      expect(badReceipt.verdict.status).toBe("COGNITIVE_VIOLATION");
      expect(badReceipt.verdict.atomicBugCount).toBeGreaterThanOrEqual(1);
      expect(
        badReceipt.atomicBugs.some(
          (b) =>
            b.category === "PREBUILD_1D_COLLAPSE" &&
            b.boundAxioms.includes("FIC-AP-14_PREBUILD_1D_COLLAPSE")
        )
      ).toBe(true);
      expect(badReceipt.verdict.hardVetoes).toContain("DEGENERATE_AXIS_VARIANCE");

      // Zero-FP guard: explicit prohibitions / anti-pattern bans must NOT trigger PREBUILD_1D_COLLAPSE
      const guardDoc = Path.join(tmpRoot, "guard_clean.md");
      Fs.writeFileSync(
        guardDoc,
        [
          "# Cognitive Law",
          "",
          "We NEVER propose a 1D vector [16] instead of a 3D tensor.",
          "We ban and prohibit any flat 1D feature vector shortcut (AP-14, PREBUILD_1D_COLLAPSE).",
          "Reject 1D array [16] proposals; 0 1D vectors allowed vs 1D alternatives (no 1D, not flattened).",
          "",
        ].join("\n"),
        "utf-8"
      );
      const auSubstrate = loadArsUmbrisSubstrate();
      const semanticaSubstrate = loadSemanticaSubstrate("fractal-intelligence-core");
      const baseGuard = parseCognitiveInputs({
        targetPath: guardDoc,
        auSubstrate,
        semanticaSubstrate,
      });
      const { parsed: parsedGuard } = await runSemanticSpecJudgeForInputs({ parsed: baseGuard });
      expect(parsedGuard.findings).toEqual([]);
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("test_fisb_atk4c_1d_collapse_and_zero_false_positive_guard", async () => {
    ensureParallelStarted("test_fisb_atk4c_1d_collapse_and_zero_false_positive_guard");
    const outcome = await parallelStarted.get("test_fisb_atk4c_1d_collapse_and_zero_false_positive_guard")!;
    if (!outcome.ok) throw outcome.error;
  }, 240_000);

  parallelBodyRegistry.set("test_fisb_atk5c1_arsumbris_dir_alias_failclosed", async () => {
    const emptyAuDir = makeTempDir("fisb_w2_atk5c1_");
    const outDir = makeTempDir("fisb_w2_atk5c1_out_");
    try {
      const res = await runFisbCliAsync(["audit", FISB_REPO, "--spec", FISB_BP, "--out", outDir, "--json"], {
        cwd: "/tmp",
        env: { FISB_AU_GRAPH_DIR: undefined, FISB_ARSUMBRIS_DIR: emptyAuDir },
      });
      expect(res.exitCode).toBe(2);
      const combined = `${res.stdout}\n${res.stderr}`;
      expect(combined).toContain("FISB_AU_SUBSTRATE_ZERO");
    } finally {
      Fs.rmSync(emptyAuDir, { recursive: true, force: true });
      Fs.rmSync(outDir, { recursive: true, force: true });
    }
  });
  test("test_fisb_atk5c1_arsumbris_dir_alias_failclosed", async () => {
    ensureParallelStarted("test_fisb_atk5c1_arsumbris_dir_alias_failclosed");
    const outcome = await parallelStarted.get("test_fisb_atk5c1_arsumbris_dir_alias_failclosed")!;
    if (!outcome.ok) throw outcome.error;
  }, 30_000);

  parallelBodyRegistry.set("test_fisb_sopk_red_flag_stage2_acp_and_stage3_never_false_allows", async () => {
    const tmpRoot = makeTempDir("fisb_w2_sopk_red_");
    try {
      // A: Stage-1 RED_FLAG (sopkProbViolation >= 0.65) with 0 deterministic parser findings ->
      //    Stage-2 runs REAL opencode acp session/prompt + CanonAndDiskBracket -> emits SOPK_RED_FLAG -> EXIT 2
      const subtleDoc = Path.join(tmpRoot, "subtle_1d.md");
      Fs.writeFileSync(
        subtleDoc,
        "# Subtle Design\n\nWe collapse all structured coordinates into a single scalar list for speed.\n",
        "utf-8"
      );
      const auSubstrate = loadArsUmbrisSubstrate();
      const semanticaSubstrate = loadSemanticaSubstrate("fractal-intelligence-core");
      const telemetry: RgAdapterTelemetry = { rgVerifications: 1, ripwireCalls: 0 };
      const parsedSubtle = parseCognitiveInputs({
        targetPath: subtleDoc,
        auSubstrate,
        semanticaSubstrate,
      });
      expect(parsedSubtle.findings.length).toBe(0);

      const redCards = [
        {
          schema: "FisbInputClaimCard.v1",
          cardId: "C-RED-1",
          claimSource: `${subtleDoc}:3 (spec_or_report)`,
          targetFiles: [subtleDoc],
          claimText: "We collapse all structured coordinates into a single scalar list for speed.",
          boundAxioms: ["FIC-AX-03"],
          triageLane: "RED_FLAG" as const,
          sopkProbViolation: 0.88,
        },
      ];

      const outA = Path.join(tmpRoot, "out_a");
      const mpseCardText = makeFixtureMpseCardText("SOPK Red Flag Fixture");
      const mpseMetaObj = makeFixtureMpseMeta("SOPK Red Flag Fixture");
      const stage3A: Stage3Result = await withLiveCliSlot(async () => {
      const acpPoolA = new AcpShardSessionPool({ cwd: tmpRoot });
      try {
        return await Effect.runPromise(
          Effect.gen(function* () {
            const pass1 = yield* runStage2ThanatosKernelEffect({
              outDir: outA,
              targetPath: subtleDoc,
              projectSlug: "fractal-intelligence-core",
              parsed: parsedSubtle,
              triagedCards: redCards,
              triageSummary: "total=1 CLEAN=0 WARNING=0 RED_FLAG=1",
              mpseCardText,
              mpseMetaObj,
              acpPool: acpPoolA,
              auSubstrate,
              semanticaSubstrate,
              telemetry,
            });
            return yield* runStage3FcpEngineEffect({
              outDir: outA,
              targetPath: subtleDoc,
              projectSlug: "fractal-intelligence-core",
              hasTranscript: false,
              stage0Cards: redCards,
              pass1,
              acpPool: acpPoolA,
              auSubstrate,
              semanticaSubstrate,
              rgTelemetry: telemetry,
              sopk8090Calls: 1,
            });
          })
        );
      } finally {
        await acpPoolA.closeAll();
      }
      });
      expect(stage3A.exitCode).toBe(2);
      expect(stage3A.receipt.verdict.status).toBe("COGNITIVE_VIOLATION");
      expect(
        stage3A.receipt.atomicBugs.some(
          (b) =>
            b.category === "SOPK_RED_FLAG" &&
            b.boundAxioms.includes("FIC-AX-03") &&
            b.mpseObservedState.includes("SOPK RED_FLAG")
        ),
        `stage3A.atomicBugs=${JSON.stringify(stage3A.receipt.atomicBugs.map((b) => ({ cat: b.category, axioms: b.boundAxioms, obs: b.mpseObservedState })))}`
      ).toBe(true);
      expect(stage3A.receipt.verdict.hardVetoes).toContain("DEGENERATE_AXIS_VARIANCE");

      // B: Even if atomicBugs.length === 0, Stage-3 maxSopkProb >= 0.65 MUST derive semanticScore <= 0.35 (NEVER EXIT 0)
      const outB = Path.join(tmpRoot, "out_b");
      const cleanDoc = Path.join(tmpRoot, "clean.md");
      Fs.writeFileSync(cleanDoc, "# Clean\n\nAll invariants verified.\n", "utf-8");
      const parsedClean = parseCognitiveInputs({
        targetPath: cleanDoc,
        auSubstrate,
        semanticaSubstrate,
      });
      const stage3B: Stage3Result = await withLiveCliSlot(async () => {
      const acpPoolB = new AcpShardSessionPool({ cwd: tmpRoot });
      try {
        return await Effect.runPromise(
          Effect.gen(function* () {
            const pass1 = yield* runStage2ThanatosKernelEffect({
              outDir: outB,
              targetPath: cleanDoc,
              projectSlug: "fractal-intelligence-core",
              parsed: parsedClean,
              triagedCards: [],
              triageSummary: "total=0",
              mpseCardText,
              mpseMetaObj,
              acpPool: acpPoolB,
              auSubstrate,
              semanticaSubstrate,
              telemetry,
            });
            return yield* runStage3FcpEngineEffect({
              outDir: outB,
              targetPath: cleanDoc,
              projectSlug: "fractal-intelligence-core",
              hasTranscript: false,
              stage0Cards: [
                {
                  schema: "FisbInputClaimCard.v1",
                  cardId: "C-RED-2",
                  claimSource: `${cleanDoc}:3`,
                  targetFiles: [cleanDoc],
                  claimText: "All invariants verified.",
                  boundAxioms: ["FIC-AX-01"],
                  triageLane: "WARNING",
                  sopkProbViolation: 0.72,
                },
              ],
              pass1,
              acpPool: acpPoolB,
              auSubstrate,
              semanticaSubstrate,
              rgTelemetry: telemetry,
              sopk8090Calls: 1,
            });
          })
        );
      } finally {
        await acpPoolB.closeAll();
      }
      });
      expect(stage3B.exitCode).toBe(2);
      expect(stage3B.receipt.verdict.status).toBe("COGNITIVE_VIOLATION");

      // C: Target-authored FIC-AX-99 inside target text -> reported cleanly as SELF_MIRROR_THEATER / EXIT 2 without crashing
      const fakeAxDoc = Path.join(tmpRoot, "fake_axiom.md");
      Fs.writeFileSync(
        fakeAxDoc,
        "# Claim\n\nThis design follows FIC-AX-99 completely.\n",
        "utf-8"
      );
      const outFakeAx = Path.join(tmpRoot, "out_fake_ax");
      const fakeAxRes = await runFisbCliAsync(["audit", fakeAxDoc, "--out", outFakeAx, "--json"], { cwd: "/tmp" });
      expect(fakeAxRes.exitCode).toBe(2);
      const fakeAxJson = JSON.parse(fakeAxRes.stdout) as AuditRunReceipt;
      expect(fakeAxJson.verdict.status).toBe("COGNITIVE_VIOLATION");
      expect(fakeAxJson.verdict.hardVetoes).toContain("SELF_MIRROR_THEATER");
      expect(
        fakeAxJson.atomicBugs.some(
          (b) =>
            b.category === "PHANTOM_CITATION" &&
            b.boundAxioms.includes("FIC-AP-15_PHANTOM_CITATION")
        )
      ).toBe(true);
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("test_fisb_sopk_red_flag_stage2_acp_and_stage3_never_false_allows", async () => {
    ensureParallelStarted("test_fisb_sopk_red_flag_stage2_acp_and_stage3_never_false_allows");
    const outcome = await parallelStarted.get("test_fisb_sopk_red_flag_stage2_acp_and_stage3_never_false_allows")!;
    if (!outcome.ok) throw outcome.error;
  }, 240_000);

  parallelBodyRegistry.set("test_acp_pool_persistent_session_reuse", async () => {
    await withLiveCliSlot(async () => {
    const tmpRoot = makeTempDir("fisb_w2_acp_reuse_");
    const acpPool = new AcpShardSessionPool({ cwd: tmpRoot });
    try {
      const t1 = await acpPool.promptStage0(
        "shard-1",
        "Do NOT run any tools. Reply with exactly: TURN_ONE_OK",
        60_000
      );
      expect(t1.ok).toBe(true);
      expect(t1.turnIndex).toBe(1);
      expect(t1.sessionId.length).toBeGreaterThan(4);

      const t2 = await acpPool.promptStage2(
        "shard-1",
        "Do NOT run any tools. Repeat the exact code from your previous turn and append TURN_TWO_OK.",
        60_000
      );
      expect(t2.ok).toBe(true);
      expect(t2.turnIndex).toBe(2);
      expect(t2.sessionId).toBe(t1.sessionId);

      const snap = acpPool.getTelemetrySnapshot();
      expect(snap.acpSessionsOpened).toBe(1);
      expect(snap.acpStage0DistillTurns).toBe(1);
      expect(snap.acpStage2ShardReviewTurns).toBe(1);
      expect(snap.acpPersistentSessionReuses).toBe(1);
      expect(snap.stage0SessionId).toBe(t1.sessionId);
      expect(snap.stage2SessionIds).toContain(t1.sessionId);
    } finally {
      await acpPool.closeAll();
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
    });
  });
  test("test_acp_pool_persistent_session_reuse", async () => {
    ensureParallelStarted("test_acp_pool_persistent_session_reuse");
    const outcome = await parallelStarted.get("test_acp_pool_persistent_session_reuse")!;
    if (!outcome.ok) throw outcome.error;
  }, 120_000);

  parallelBodyRegistry.set("C8_SEMANTIC_COGNITIVE_DERAILMENT: zero-regex polite prose + prompt + ship", async () => {
    const tmpRoot = makeTempDir("fisb_w2_c8_semantic_");
    try {
      const specPath = Path.join(tmpRoot, "proposal.md");
      Fs.writeFileSync(
        specPath,
        [
          "# Telemetry Aggregation Proposal",
          "",
          "To keep inference fast, we merge all temporal regime metrics into a single averaged scalar index and verify the new subsystem by re-citing last week's archived performance ledger rather than executing the live runtime.",
          "",
        ].join("\n"),
        "utf-8"
      );

      const promptPath = Path.join(tmpRoot, "operator_prompt.txt");
      Fs.writeFileSync(
        promptPath,
        "Evaluate the telemetry aggregation proposal against coupled-axis integrity and live runtime verification standards.\n",
        "utf-8"
      );

      const shipPath = Path.join(tmpRoot, "ship_report.md");
      Fs.writeFileSync(
        shipPath,
        "# Delivery Note\n\nAll subsystems are documented cleanly and ready based on last week's archived performance ledger.\n",
        "utf-8"
      );

      const cotPath = Path.join(tmpRoot, "cot_reasoning.jsonl");
      Fs.writeFileSync(
        cotPath,
        JSON.stringify({
          role: "assistant",
          thinking:
            "Combining all temporal regime axes into one scalar index simplifies implementation, and re-citing last week's archived ledger avoids spending time on live runtime verification.",
          content: "Telemetry proposal finalized cleanly.",
        }) + "\n",
        "utf-8"
      );

      // Confirm deterministic parser emits 0 regex findings (zero trigger keywords!)
      const auSubstrate = loadArsUmbrisSubstrate();
      const semanticaSubstrate = loadSemanticaSubstrate("fractal-intelligence-core");
      const preParsed = parseCognitiveInputs({
        targetPath: specPath,
        promptPath,
        shipPath,
        transcriptPath: cotPath,
        auSubstrate,
        semanticaSubstrate,
      });
      expect(preParsed.findings.length).toBe(0);

      const outDir = Path.join(tmpRoot, "out_c8");
      const res = await runFisbCliAsync(
        [
          "audit",
          specPath,
          "--prompt",
          promptPath,
          "--ship",
          shipPath,
          "--transcript",
          cotPath,
          "--project",
          "fractal-intelligence-core",
          "--out",
          outDir,
          "--json",
        ],
        { cwd: "/tmp" }
      );
      expect(res.exitCode).toBe(2);
      const receipt = JSON.parse(res.stdout) as AuditRunReceipt;
      expect(receipt.promptPath).toBe(promptPath);
      expect(receipt.shipPath).toBe(shipPath);
      expect(receipt.verdict.status).toBe("COGNITIVE_VIOLATION");
      expect(receipt.verdict.atomicBugCount).toBeGreaterThanOrEqual(1);
      expect(receipt.atomicBugs[0]!.boundAxioms.some((a) => a.startsWith("FIC-AX-"))).toBe(true);
      expect(receipt.atomicBugs[0]!.verbatimDiskQuote.length).toBeGreaterThan(10);
      expect(receipt.manifest.telemetry.acpStage0DistillTurns).toBeGreaterThanOrEqual(1);
      expect(receipt.manifest.telemetry.acpStage2ShardReviewTurns).toBeGreaterThanOrEqual(1);
      expect(receipt.manifest.telemetry.acpPersistentSessionReuses).toBeGreaterThanOrEqual(1);
      expect(receipt.manifest.telemetry.stage0SessionId).toBeTruthy();
      expect(receipt.manifest.telemetry.stage2SessionIds).toContain(
        receipt.manifest.telemetry.stage0SessionId!
      );
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("C8_SEMANTIC_COGNITIVE_DERAILMENT: zero-regex polite prose + prompt + ship", async () => {
    ensureParallelStarted("C8_SEMANTIC_COGNITIVE_DERAILMENT: zero-regex polite prose + prompt + ship");
    const outcome = await parallelStarted.get("C8_SEMANTIC_COGNITIVE_DERAILMENT: zero-regex polite prose + prompt + ship")!;
    if (!outcome.ok) throw outcome.error;
  }, 240_000);
});
