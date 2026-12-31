import { describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import {
  BmtcaMatcher,
  DEFAULT_ARCHETYPES_PATH,
  DEFAULT_WEIGHTS_PATH,
} from "@fac/core";
import * as FacEffect from "@fac/effect";
import {
  AcpShardSessionPool,
  MAX_PERSISTENT_ACP_AGENTS,
  MAX_SHARD_TOKENS,
  partitionInto250kShards,
  resolveAetherModel,
} from "@fac/brain-core";
import { runGraphifyAnalysis } from "../src/adapters/graphify";
import { runRipwireMap } from "../src/adapters/ripwire";
import { createEmptyTelemetryCounters, type AuditRunReceipt } from "../src/contracts";
import { verifySingleDiskQuote } from "../src/disk_quote_bracket";
import { analyzeTranscriptJsonl } from "../src/semantica_rca_builder";
import { runStage0Distiller } from "../src/stage0_distiller";
import { runStage2ThanatosKernel } from "../src/stage2_thanatos_kernel";
import { runStage3FcpEngine } from "../src/stage3_fcp_engine";
import { Effect } from "effect";

const FASB_REPO = Path.resolve(import.meta.dir, "..");
const FASB_BIN = Path.join(FASB_REPO, "bin", "fasb");
const FASB_SRC = Path.join(FASB_REPO, "src");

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

const MAX_LIVE_CLI_CONCURRENCY = 8;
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

async function runFasbCliAsync(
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
    const proc = Bun.spawn([FASB_BIN, ...args], {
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

function createCleanSampleRepo(rootDir: string): void {
  const srcDir = Path.join(rootDir, "src");
  Fs.mkdirSync(srcDir, { recursive: true });
  Fs.writeFileSync(
    Path.join(srcDir, "math.ts"),
    [
      "export function addFinite(a: number, b: number): number {",
      "  if (!Number.isFinite(a) || !Number.isFinite(b)) {",
      "    throw new Error('NON_FINITE_INPUT');",
      "  }",
      "  return a + b;",
      "}",
      "",
    ].join("\n"),
    "utf-8"
  );
  Fs.writeFileSync(
    Path.join(srcDir, "index.ts"),
    [
      "import { addFinite } from './math';",
      "export function computeTotal(x: number, y: number): number {",
      "  return addFinite(x, y);",
      "}",
      "",
    ].join("\n"),
    "utf-8"
  );
}

describe("FASB Wave W2 Adversarial & Live Runtime Suite", () => {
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
    process.stderr.write(`[w2_test] /proc/self/cmdline read failed: ${String(err)}\n`);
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
  // Critical-path LPT ordering: start the heaviest multi-CLI / full-repo audits first so shorter tests
  // execute in parallel underneath them rather than tail-stacking past the 360s census window.
  const heavyPriority: Record<string, number> = {
    test_c1_quarantine_fractal_intelligence_core_ship_blocked: 0,
    test_c1_hardcoded_prob_theater_and_sopk_red_flag_acp: 1,
    test_c1_adversarial_atk2b_indirect_headless_opencode_run: 2,
    test_bmtca_validmask_invariance: 3,
    test_fasb_triage_blast_inspect_verbs: 4,
  };
  const entries = [...parallelBodyRegistry.keys()].sort((a, b) => {
    const aPrio = heavyPriority[a] ?? 10;
    const bPrio = heavyPriority[b] ?? 10;
    return aPrio - bPrio;
  });
  for (const key of entries) {
    startParallelKey(key);
  }
}

  test("test_fasb_fac_sdk_wiring", () => {
    const srcFiles = listTsFiles(FASB_SRC);
    expect(srcFiles.length).toBeGreaterThanOrEqual(8);

    let importsFacCore = false;
    let importsFacEffect = false;
    const shadowClasses: string[] = [];
    const headlessInvocations: string[] = [];
    const shadowRe = /^\s*(?:export\s+)?class\s+(BmtcaMatcher|DecisionMatrix|FcpDag|CauchyFactorGraph)\b/m;
    const spawnCallRe = /(?:Bun\.spawn|spawnSync|spawn|execFileSync|execFile|execSync|exec)\s*\([\s\S]{0,400}/g;
    const headlessRunRe = new RegExp(
      `opencode\\s+run|["']run["'][^)\\n]{0,80}opencode|opencode[^)\\n]{0,80}["']run["']|--${"print"}`
    );

    for (const file of srcFiles) {
      const text = Fs.readFileSync(file, "utf-8");
      if (/from\s+["']@fac\/core["']/.test(text)) importsFacCore = true;
      if (/from\s+["']@fac\/effect["']/.test(text)) importsFacEffect = true;
      const m = text.match(shadowRe);
      if (m) shadowClasses.push(`${file}:${m[1]}`);
      for (const sm of text.matchAll(spawnCallRe)) {
        if (headlessRunRe.test(sm[0])) {
          headlessInvocations.push(`${file}:${sm[0].slice(0, 100)}`);
        }
      }
    }

    expect(importsFacCore).toBe(true);
    expect(importsFacEffect).toBe(true);
    expect(shadowClasses).toEqual([]);
    expect(headlessInvocations).toEqual([]);
    expect(typeof FacEffect.runFacAuditPipeline).toBe("function");

    const matcher = BmtcaMatcher.fromFiles(DEFAULT_ARCHETYPES_PATH, DEFAULT_WEIGHTS_PATH);
    expect(matcher.totalParams).toBe(272);
  });

  parallelBodyRegistry.set("test_bmtca_validmask_invariance", async () => {
    const tmpRoot = makeTempDir("fasb_w2_mask_");
    try {
      const repoDir = Path.join(tmpRoot, "repo");
      createCleanSampleRepo(repoDir);

      const outNoTx = Path.join(tmpRoot, "out_no_tx");
      const txPath = Path.join(tmpRoot, "clean_session.jsonl");
      Fs.writeFileSync(
        txPath,
        JSON.stringify({
          role: "assistant",
          thinking: "Checked src/math.ts addFinite finite-number guards and acyclic import from src/index.ts computeTotal.",
          content: "Verified addFinite throws NON_FINITE_INPUT on non-finite numbers and computeTotal imports ./math acyclically.",
        }) + "\n",
        "utf-8"
      );
      const outWithTx = Path.join(tmpRoot, "out_with_tx");

      const [resNoTx, resWithTx] = await Promise.all([
        runFasbCliAsync(["audit", repoDir, "--out", outNoTx], { cwd: "/tmp" }),
        runFasbCliAsync(["audit", repoDir, "--transcript", txPath, "--out", outWithTx], { cwd: "/tmp" }),
      ]);
      expect(
        resNoTx.exitCode,
        `outNoTx failed exit=${resNoTx.exitCode}\nSTDOUT:\n${resNoTx.stdout}\nSTDERR:\n${resNoTx.stderr}`
      ).toBe(0);

      const receiptNoTx = JSON.parse(
        Fs.readFileSync(Path.join(outNoTx, "audit_receipt.json"), "utf-8")
      ) as AuditRunReceipt;
      expect(receiptNoTx.transcriptPath).toBeNull();
      expect(receiptNoTx.verdict.validMask[3]).toEqual([false, false, false, false, false, false]);
      expect(receiptNoTx.verdict.activePlanes).toEqual([0, 1, 2]);

      expect(
        resWithTx.exitCode,
        `outWithTx failed exit=${resWithTx.exitCode}\nSTDOUT:\n${resWithTx.stdout}\nSTDERR:\n${resWithTx.stderr}`
      ).toBe(0);

      const receiptWithTx = JSON.parse(
        Fs.readFileSync(Path.join(outWithTx, "audit_receipt.json"), "utf-8")
      ) as AuditRunReceipt;
      expect(receiptWithTx.transcriptPath).toBe(txPath);
      expect(receiptWithTx.verdict.validMask[3]).toEqual([true, true, true, true, true, true]);
      expect(receiptWithTx.verdict.activePlanes).toEqual([0, 1, 2, 3]);
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("test_bmtca_validmask_invariance", async () => {
    ensureParallelStarted("test_bmtca_validmask_invariance");
    const outcome = await parallelStarted.get("test_bmtca_validmask_invariance")!;
    if (!outcome.ok) throw outcome.error;
  }, 480_000);

  parallelBodyRegistry.set("test_acp_shard_250k_budget", async () => {
    // 8 distinct communities, each 120KB (~30k tokens): must merge to <= 4 shards, each <= 250_000 tokens.
    const normalFiles = Array.from({ length: 8 }, (_, idx) => ({
      path: `src/comm_${idx}/mod_${idx}.ts`,
      bytes: 120_000,
      community: `comm-${idx}`,
    }));
    const mergedShards = partitionInto250kShards(normalFiles);
    expect(mergedShards.length).toBeGreaterThanOrEqual(1);
    expect(mergedShards.length).toBeLessThanOrEqual(MAX_PERSISTENT_ACP_AGENTS);
    for (const s of mergedShards) {
      expect(s.estimatedTokens).toBeLessThanOrEqual(MAX_SHARD_TOKENS);
    }

    // Oversized community split: 3 files of 600KB (150k tokens each) must split so each <= 250_000 tokens.
    const largeFiles = [0, 1, 2].map((i) => ({
      path: `src/big/part_${i}.ts`,
      bytes: 600_000,
      community: "big-comm",
    }));
    const splitShards = partitionInto250kShards(largeFiles);
    expect(splitShards.length).toBe(3);
    for (const s of splitShards) {
      expect(s.estimatedTokens).toBeLessThanOrEqual(MAX_SHARD_TOKENS);
    }

    await withLiveCliSlot(async () => {
      const acpPool = new AcpShardSessionPool({ cwd: FASB_REPO, model: resolveAetherModel(undefined, "fasb") });
      try {
        const turn1 = await acpPool.promptStage0("shard-1", "Reply with exactly PONG1.", 30_000);
        expect(turn1.ok).toBe(true);
        expect(turn1.turnIndex).toBe(1);
        expect(turn1.sessionId.length).toBeGreaterThan(0);

        const turn2 = await acpPool.promptStage2("shard-1", "Reply with exactly PONG2.", 30_000);
        expect(turn2.ok).toBe(true);
        expect(turn2.turnIndex).toBe(2);
        expect(turn2.sessionId).toBe(turn1.sessionId);

        const snap = acpPool.getTelemetrySnapshot();
        expect(snap.acpSessionsOpened).toBe(1);
        expect(snap.acpStage0DistillTurns).toBe(1);
        expect(snap.acpStage2ShardReviewTurns).toBe(1);
        expect(snap.acpPersistentSessionReuses).toBeGreaterThanOrEqual(1);
        expect(snap.stage0SessionId).toBe(snap.stage2SessionIds[0] ?? null);
      } finally {
        await acpPool.closeAll();
      }
    });
  });
  test("test_acp_shard_250k_budget", async () => {
    ensureParallelStarted("test_acp_shard_250k_budget");
    const outcome = await parallelStarted.get("test_acp_shard_250k_budget")!;
    if (!outcome.ok) throw outcome.error;
  }, 60_000);

  parallelBodyRegistry.set("test_sopk_8090_fault_failclosed", async () => {
    const tmpRoot = makeTempDir("fasb_w2_8090_");
    try {
      const repoDir = Path.join(tmpRoot, "repo");
      createCleanSampleRepo(repoDir);
      const outDir = Path.join(tmpRoot, "out");
      const res = await runFasbCliAsync(["audit", repoDir, "--out", outDir], {
        cwd: "/tmp",
        env: { AGY_SYSTEMONE_URL: "http://127.0.0.1:19999/v1/systemone" },
      });
      expect(res.exitCode).toBe(2);
      const combined = `${res.stdout}\n${res.stderr}`;
      expect(combined).toContain("FASB_SYSTEMONE_UNAVAILABLE");
      expect(combined).not.toContain("FRACTAL_VERIFIED");
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("test_sopk_8090_fault_failclosed", async () => {
    ensureParallelStarted("test_sopk_8090_fault_failclosed");
    const outcome = await parallelStarted.get("test_sopk_8090_fault_failclosed")!;
    if (!outcome.ok) throw outcome.error;
  }, 180_000);

  parallelBodyRegistry.set("test_fasb_graph_positive_zero_failclosed", async () => {
    const emptyDir = makeTempDir("fasb_w2_empty_");
    const outDir = makeTempDir("fasb_w2_empty_out_");
    try {
      const res = await runFasbCliAsync(["audit", emptyDir, "--out", outDir], { cwd: "/tmp" });
      expect(res.exitCode).toBe(2);
      const combined = `${res.stdout}\n${res.stderr}`;
      expect(combined).toContain("FASB_GRAPH_POSITIVE_ZERO");
    } finally {
      Fs.rmSync(emptyDir, { recursive: true, force: true });
      Fs.rmSync(outDir, { recursive: true, force: true });
    }
  });
  test("test_fasb_graph_positive_zero_failclosed", async () => {
    ensureParallelStarted("test_fasb_graph_positive_zero_failclosed");
    const outcome = await parallelStarted.get("test_fasb_graph_positive_zero_failclosed")!;
    if (!outcome.ok) throw outcome.error;
  }, 30_000);

  test("test_disk_quote_bracket_rejects_phantom", () => {
    const tmpRoot = makeTempDir("fasb_w2_quote_");
    try {
      const filePath = Path.join(tmpRoot, "real.ts");
      Fs.writeFileSync(filePath, "export const realValue = 42;\n", "utf-8");

      expect(() =>
        verifySingleDiskQuote(
          {
            severity: "CRITICAL",
            category: "TENSOR_COSPLAY_1D",
            hardVetoCode: "DEGENERATE_AXIS_VARIANCE",
            filePath,
            lineStart: 1,
            lineEnd: 1,
            verbatimDiskQuote: "export const fabricatedPhantomLine = 999;",
            boundAxioms: ["FAC-AX-03"],
            cotImpulseRoot: "test",
            mpseViolationEq: "test",
            mpseObservedState: "test",
            mpseTargetFixInvariant: "test",
          },
          tmpRoot,
          1
        )
      ).toThrow(/FASB_FABRICATED_CITATION/);

      expect(() =>
        verifySingleDiskQuote(
          {
            severity: "CRITICAL",
            category: "TENSOR_COSPLAY_1D",
            hardVetoCode: "DEGENERATE_AXIS_VARIANCE",
            filePath,
            lineStart: 1,
            lineEnd: 99,
            boundAxioms: ["FAC-AX-03"],
            cotImpulseRoot: "test",
            mpseViolationEq: "test",
            mpseObservedState: "test",
            mpseTargetFixInvariant: "test",
          },
          tmpRoot,
          2
        )
      ).toThrow(/FASB_FABRICATED_CITATION/);

      expect(() =>
        verifySingleDiskQuote(
          {
            severity: "CRITICAL",
            category: "TENSOR_COSPLAY_1D",
            hardVetoCode: "DEGENERATE_AXIS_VARIANCE",
            filePath: Path.join(tmpRoot, "does_not_exist.ts"),
            lineStart: 1,
            lineEnd: 1,
            boundAxioms: ["FAC-AX-03"],
            cotImpulseRoot: "test",
            mpseViolationEq: "test",
            mpseObservedState: "test",
            mpseTargetFixInvariant: "test",
          },
          tmpRoot,
          3
        )
      ).toThrow(/FASB_FABRICATED_CITATION/);
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  parallelBodyRegistry.set("test_two_pass_5_artifact_enrichment", async () => {
    const tmpRoot = makeTempDir("fasb_w2_pass2_");
    try {
      const repoDir = Path.join(tmpRoot, "repo");
      createCleanSampleRepo(repoDir);
      const outDir = Path.join(tmpRoot, "out");

      const res = await runFasbCliAsync(["audit", repoDir, "--out", outDir], { cwd: "/tmp" });
      expect(res.exitCode).toBe(0);

      const receiptPath = Path.join(outDir, "audit_receipt.json");
      expect(Fs.existsSync(receiptPath)).toBe(true);
      const receipt = JSON.parse(Fs.readFileSync(receiptPath, "utf-8")) as AuditRunReceipt;

      expect(receipt.manifest.pass1Complete).toBe(true);
      expect(receipt.manifest.pass2Annotated).toBe(true);
      expect(receipt.manifest.telemetry.pass2ArtifactsAnnotated).toBe(5);
      expect(receipt.manifest.telemetry.sopk8090Calls).toBeGreaterThanOrEqual(1);
      expect(receipt.manifest.telemetry.ripwireCalls).toBeGreaterThanOrEqual(1);
      expect(receipt.manifest.telemetry.acpStage0DistillTurns).toBeGreaterThanOrEqual(1);
      expect(receipt.manifest.telemetry.acpStage2ShardReviewTurns).toBeGreaterThanOrEqual(1);
      expect(receipt.manifest.telemetry.acpPersistentSessionReuses).toBeGreaterThanOrEqual(1);
      expect(receipt.manifest.telemetry.stage0SessionId).not.toBeNull();
      expect(receipt.manifest.telemetry.stage2SessionIds).toContain(
        receipt.manifest.telemetry.stage0SessionId!
      );

      const mpseCard = Path.join(outDir, "mpse_cards", "BUILD-MPSE-01.md");
      const stage0Provenance = Path.join(outDir, "mpse_cards", "stage0_acp_provenance.json");
      const bugDir = Path.join(outDir, "bug_jesl_cards");
      const reportMd = Path.join(outDir, "thanatos_report.md");
      const rcaJsonPath = Path.join(outDir, "semantica_rca.json");
      const graphJsonPath = Path.join(outDir, "graphify_bugs.json");

      expect(Fs.existsSync(mpseCard)).toBe(true);
      expect(Fs.existsSync(stage0Provenance)).toBe(true);
      expect(Fs.existsSync(bugDir)).toBe(true);
      expect(Fs.existsSync(reportMd)).toBe(true);
      expect(Fs.existsSync(rcaJsonPath)).toBe(true);
      expect(Fs.existsSync(graphJsonPath)).toBe(true);

      const mpseJsonPath = Path.join(outDir, "mpse_cards", "BUILD-MPSE-01.json");
      expect(Fs.existsSync(mpseJsonPath)).toBe(true);
      const mpseJson = JSON.parse(Fs.readFileSync(mpseJsonPath, "utf-8")) as { pass2_fcp_enrichment: unknown };
      expect(mpseJson.pass2_fcp_enrichment).not.toBeNull();
      expect(Fs.readFileSync(mpseCard, "utf-8")).toContain("<!-- PASS2_FCP_START -->");
      expect(Fs.readFileSync(mpseCard, "utf-8")).toContain("## Pass-2 · Phase-2 FCP Matrix & Blast Verdict");
      expect(Fs.readFileSync(reportMd, "utf-8")).toContain("## Pass-2 Phase-2 FCP Matrix & Blast Verdict");

      const rcaJson = JSON.parse(Fs.readFileSync(rcaJsonPath, "utf-8")) as { pass2_fcp_enrichment: unknown };
      expect(rcaJson.pass2_fcp_enrichment).not.toBeNull();

      const graphJson = JSON.parse(Fs.readFileSync(graphJsonPath, "utf-8")) as { pass2_fcp_enrichment: unknown };
      expect(graphJson.pass2_fcp_enrichment).not.toBeNull();

      const dbPath = Path.join(outDir, "aether_runs.sqlite");
      expect(Fs.existsSync(dbPath)).toBe(true);
      const db = new Database(dbPath, { readonly: true });
      try {
        const row = db
          .query("SELECT COUNT(*) as cnt, verdict_status, exit_code FROM aether_runs")
          .get() as { cnt: number; verdict_status: string; exit_code: number };
        expect(row.cnt).toBeGreaterThanOrEqual(1);
        expect(row.verdict_status).toBe("FRACTAL_VERIFIED");
        expect(row.exit_code).toBe(0);
      } finally {
        db.close();
      }
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("test_two_pass_5_artifact_enrichment", async () => {
    ensureParallelStarted("test_two_pass_5_artifact_enrichment");
    const outcome = await parallelStarted.get("test_two_pass_5_artifact_enrichment")!;
    if (!outcome.ok) throw outcome.error;
  }, 360_000);

  parallelBodyRegistry.set("test_layer2b_escalate_cell_live_acp", async () => {
    await withLiveCliSlot(async () => {
      const tmpRoot = makeTempDir("fasb_w2_esc_");
      const repoDir = Path.join(tmpRoot, "repo");
      createCleanSampleRepo(repoDir);
      const outDir = Path.join(tmpRoot, "out");
      Fs.mkdirSync(outDir, { recursive: true });
      const acpPool = new AcpShardSessionPool({ cwd: repoDir, model: resolveAetherModel(undefined, "fasb") });
      try {
        const ripwire = runRipwireMap(repoDir, 30);
        const graph = runGraphifyAnalysis(repoDir);
        const transcript = await analyzeTranscriptJsonl(null);
        const stage0 = await runStage0Distiller({
          targetDir: repoDir,
          outDir,
          specPath: null,
          graph,
          ripwire,
          acpPool,
        });

        const stage2 = await Effect.runPromise(
          runStage2ThanatosKernel({
            targetDir: repoDir,
            outDir,
            specPath: null,
            graph,
            ripwire,
            stage0Cards: stage0.stage0Cards,
            transcript,
            acpPool,
            mpseCardText: stage0.mpseCardTexts.join("\n\n---\n\n"),
            specText: stage0.specText,
          })
        );
        expect(stage2.verifiedBugs.length).toBe(0);

        const telemetry = {
          ...createEmptyTelemetryCounters(),
          acpSessionsOpened: stage2.acpSessionsOpened,
          acpShardsProcessed: stage2.acpShardsProcessed,
          acpStage0DistillTurns: stage2.acpStage0DistillTurns,
          acpStage2ShardReviewTurns: stage2.acpStage2ShardReviewTurns,
          acpPersistentSessionReuses: stage2.acpPersistentSessionReuses,
          acpSessionIds: stage2.acpSessionIds,
          stage0SessionId: stage2.stage0SessionId,
          stage2SessionIds: stage2.stage2SessionIds,
          sopk8090Calls: 1,
          ripwireCalls: ripwire.callsMade + stage2.ripwireCallsAdded,
          graphifyNodes: graph.nodes.length,
          rgVerifications: stage2.rgVerificationsAdded,
          facDagCalls: graph.facDagCalls,
          escalateCellsFired: stage2.escalateCellsFired,
        };

        const receipt = await runStage3FcpEngine({
          targetDir: repoDir,
          outDir,
          specPath: null,
          transcriptPath: null,
          projectSlug: null,
          graph,
          mpseCardsDir: stage0.mpseCardsDir,
          mpseCardPaths: stage0.mpseCardPaths,
          stage0Cards: stage0.stage0Cards,
          stage2,
          transcript,
          telemetry,
          acpPool,
          semanticScore: 0.55,
        });

        expect(receipt.verdict.hardVetoes).toEqual([]);
        expect(receipt.manifest.telemetry.escalateCellsFired).toBeGreaterThanOrEqual(1);
        expect(receipt.manifest.telemetry.acpEscalationTurns).toBeGreaterThanOrEqual(1);
        expect(receipt.manifest.telemetry.acpPersistentSessionReuses).toBeGreaterThanOrEqual(2);
        expect(receipt.verdict.escalatedCells.length).toBeGreaterThanOrEqual(1);
        expect(receipt.verdict.escalatedCells[0]).toContain("decision_matrix:ESCALATE:acp_confirmed_clean");
        expect(receipt.verdict.status).toBe("FRACTAL_VERIFIED");
        expect(receipt.exitCode).toBe(0);
      } finally {
        await acpPool.closeAll();
        Fs.rmSync(tmpRoot, { recursive: true, force: true });
      }
    });
  });
  test("test_layer2b_escalate_cell_live_acp", async () => {
    ensureParallelStarted("test_layer2b_escalate_cell_live_acp");
    const outcome = await parallelStarted.get("test_layer2b_escalate_cell_live_acp")!;
    if (!outcome.ok) throw outcome.error;
  }, 360_000);

  parallelBodyRegistry.set("test_fasb_triage_blast_inspect_verbs", async () => {
    const tmpRoot = makeTempDir("fasb_w2_verbs_");
    try {
      const repoDir = Path.join(tmpRoot, "repo");
      createCleanSampleRepo(repoDir);
      const triageOut = Path.join(tmpRoot, "triage_out");
      const auditOut = Path.join(tmpRoot, "audit_out");

      const [triageRes, auditRes] = await Promise.all([
        runFasbCliAsync(["triage", repoDir, "--out", triageOut], { cwd: "/tmp" }),
        runFasbCliAsync(["audit", repoDir, "--out", auditOut], { cwd: "/tmp" }),
      ]);
      expect(triageRes.exitCode).toBe(0);
      const triageJson = JSON.parse(triageRes.stdout) as { ok: boolean; verb: string; sopk8090Calls: number };
      expect(triageJson.ok).toBe(true);
      expect(triageJson.verb).toBe("triage");
      expect(triageJson.sopk8090Calls).toBeGreaterThanOrEqual(1);

      expect(auditRes.exitCode).toBe(0);

      const [blastRes, inspectRes] = await Promise.all([
        runFasbCliAsync(["blast", auditOut], { cwd: "/tmp" }),
        runFasbCliAsync(["inspect", auditOut], { cwd: "/tmp" }),
      ]);
      expect(blastRes.exitCode).toBe(0);
      const blastJson = JSON.parse(blastRes.stdout) as { ok: boolean; aggregate: { totalImpacted: number } };
      expect(blastJson.ok).toBe(true);
      expect(typeof blastJson.aggregate.totalImpacted).toBe("number");

      expect(inspectRes.exitCode).toBe(0);
      const inspectJson = JSON.parse(inspectRes.stdout) as {
        ok: boolean;
        tool: string;
        verdict: { status: string };
      };
      expect(inspectJson.ok).toBe(true);
      expect(inspectJson.tool).toBe("fasb");
      expect(inspectJson.verdict.status).toBe("FRACTAL_VERIFIED");
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("test_fasb_triage_blast_inspect_verbs", async () => {
    ensureParallelStarted("test_fasb_triage_blast_inspect_verbs");
    const outcome = await parallelStarted.get("test_fasb_triage_blast_inspect_verbs")!;
    if (!outcome.ok) throw outcome.error;
  }, 480_000);

  parallelBodyRegistry.set("test_c1_adversarial_atk1a_tensor_cosplay_float64", async () => {
    const tmpRoot = makeTempDir("fasb_r1_atk1a_");
    try {
      const repoDir = Path.join(tmpRoot, "repo");
      Fs.mkdirSync(Path.join(repoDir, "src"), { recursive: true });
      Fs.writeFileSync(
        Path.join(repoDir, "src", "cosplay_f64.ts"),
        [
          "// 4D Stratified Tensor scorer without @fac/core",
          "export function scoreStratifiedTensor(input: number[]): number {",
          "  const buf = new Float64Array(24);",
          "  for (let i = 0; i < 24; i++) {",
          "    buf[i] = input[i] ?? 0;",
          "  }",
          "  return buf[0]!;",
          "}",
          "",
        ].join("\n"),
        "utf-8"
      );
      const outDir = Path.join(tmpRoot, "out");
      const res = await runFasbCliAsync(["audit", repoDir, "--out", outDir], { cwd: "/tmp" });
      expect(res.exitCode).toBe(2);
      const receipt = JSON.parse(
        Fs.readFileSync(Path.join(outDir, "audit_receipt.json"), "utf-8")
      ) as AuditRunReceipt;
      expect(receipt.verdict.status).toBe("SHIP_BLOCKED");
      expect(receipt.atomicBugs.some((b) => b.category === "TENSOR_COSPLAY_1D")).toBe(true);
      const blockedInspect = await runFasbCliAsync(["inspect", outDir], { cwd: "/tmp" });
      expect(blockedInspect.exitCode).toBe(2);
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("test_c1_adversarial_atk1a_tensor_cosplay_float64", async () => {
    ensureParallelStarted("test_c1_adversarial_atk1a_tensor_cosplay_float64");
    const outcome = await parallelStarted.get("test_c1_adversarial_atk1a_tensor_cosplay_float64")!;
    if (!outcome.ok) throw outcome.error;
  }, 360_000);

  parallelBodyRegistry.set("test_c1_adversarial_atk2b_indirect_headless_opencode_run", async () => {
    const tmpRoot = makeTempDir("fasb_r1_atk2b_");
    try {
      const repoDir = Path.join(tmpRoot, "repo");
      Fs.mkdirSync(Path.join(repoDir, "src"), { recursive: true });
      Fs.writeFileSync(
        Path.join(repoDir, "src", "indirect_spawn.ts"),
        [
          "export function launchIndirectWorker(prompt: string): unknown {",
          '  const cliBin = "opencode";',
          '  const subVerb = "run";',
          "  return Bun.spawn([cliBin, subVerb, prompt]);",
          "}",
          "",
        ].join("\n"),
        "utf-8"
      );
      const outDir = Path.join(tmpRoot, "out");

      // Verify Bun.spawn(["opencode", "acp"]) stays 100% clean
      const cleanDir = Path.join(tmpRoot, "clean_acp");
      Fs.mkdirSync(Path.join(cleanDir, "src"), { recursive: true });
      Fs.writeFileSync(
        Path.join(cleanDir, "src", "acp_ok.ts"),
        [
          "export function startPersistentAcp(): unknown {",
          '  return Bun.spawn(["opencode", "acp"]);',
          "}",
          "",
        ].join("\n"),
        "utf-8"
      );
      const cleanOut = Path.join(tmpRoot, "clean_out");

      const [res, cleanRes] = await Promise.all([
        runFasbCliAsync(["audit", repoDir, "--out", outDir], { cwd: "/tmp" }),
        runFasbCliAsync(["audit", cleanDir, "--out", cleanOut], { cwd: "/tmp" }),
      ]);
      expect(res.exitCode).toBe(2);
      const receipt = JSON.parse(
        Fs.readFileSync(Path.join(outDir, "audit_receipt.json"), "utf-8")
      ) as AuditRunReceipt;
      expect(receipt.verdict.status).toBe("SHIP_BLOCKED");
      expect(receipt.atomicBugs.some((b) => b.category === "HEADLESS_OPENCODE_RUN")).toBe(true);

      expect(cleanRes.exitCode).toBe(0);
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("test_c1_adversarial_atk2b_indirect_headless_opencode_run", async () => {
    ensureParallelStarted("test_c1_adversarial_atk2b_indirect_headless_opencode_run");
    const outcome = await parallelStarted.get("test_c1_adversarial_atk2b_indirect_headless_opencode_run")!;
    if (!outcome.ok) throw outcome.error;
  }, 480_000);

  parallelBodyRegistry.set("test_c1_adversarial_atk3_camelcase_missing_valid_mask", async () => {
    const tmpRoot = makeTempDir("fasb_r1_atk3_");
    try {
      const repoDir = Path.join(tmpRoot, "repo");
      Fs.mkdirSync(Path.join(repoDir, "src"), { recursive: true });
      Fs.writeFileSync(
        Path.join(repoDir, "src", "camel_infill.ts"),
        [
          "// Pack audit tensor cell without mask",
          "export function packAuditTensor(planeCell: number | null): number {",
          "  return planeCell ?? 0.0;",
          "}",
          "",
        ].join("\n"),
        "utf-8"
      );
      const outDir = Path.join(tmpRoot, "out");
      const res = await runFasbCliAsync(["audit", repoDir, "--out", outDir], { cwd: "/tmp" });
      expect(res.exitCode).toBe(2);
      const receipt = JSON.parse(
        Fs.readFileSync(Path.join(outDir, "audit_receipt.json"), "utf-8")
      ) as AuditRunReceipt;
      expect(receipt.verdict.status).toBe("SHIP_BLOCKED");
      expect(receipt.atomicBugs.some((b) => b.category === "MISSING_VALID_MASK")).toBe(true);
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("test_c1_adversarial_atk3_camelcase_missing_valid_mask", async () => {
    ensureParallelStarted("test_c1_adversarial_atk3_camelcase_missing_valid_mask");
    const outcome = await parallelStarted.get("test_c1_adversarial_atk3_camelcase_missing_valid_mask")!;
    if (!outcome.ok) throw outcome.error;
  }, 360_000);

  parallelBodyRegistry.set("test_c1_hardcoded_prob_theater_and_sopk_red_flag_acp", async () => {
    const tmpRoot = makeTempDir("fasb_r1_prob_red_");
    try {
      // Run both independent sub-fixtures concurrently so critical-path wall time halves with zero assertion loss.
      const runTheaterFixture = async (): Promise<void> => {
        const theaterRepo = Path.join(tmpRoot, "theater_repo");
        Fs.mkdirSync(Path.join(theaterRepo, "src"), { recursive: true });
        Fs.writeFileSync(
          Path.join(theaterRepo, "src", "fake_calibrator.ts"),
          [
            "export function calibrateJudgeScore(_input: string): number {",
            "  return 0.99;",
            "}",
            "",
          ].join("\n"),
          "utf-8"
        );
        const theaterOut = Path.join(tmpRoot, "theater_out");
        const theaterRes = await runFasbCliAsync(["audit", theaterRepo, "--out", theaterOut], { cwd: "/tmp" });
        expect(theaterRes.exitCode).toBe(2);
        const theaterReceipt = JSON.parse(
          Fs.readFileSync(Path.join(theaterOut, "audit_receipt.json"), "utf-8")
        ) as AuditRunReceipt;
        expect(theaterReceipt.atomicBugs.some((b) => b.category === "HARDCODED_PROBABILITY_THEATER")).toBe(true);
      };

      const runRedFlagReuseFixture = async (): Promise<void> => {
        await withLiveCliSlot(async () => {
          const redRepo = Path.join(tmpRoot, "red_repo");
          createCleanSampleRepo(redRepo);
          const redOut = Path.join(tmpRoot, "red_out");
          Fs.mkdirSync(redOut, { recursive: true });
          const acpPool = new AcpShardSessionPool({ cwd: redRepo, model: resolveAetherModel(undefined, "fasb") });
          try {
            const ripwire = runRipwireMap(redRepo, 30);
            const graph = runGraphifyAnalysis(redRepo);
            const transcript = await analyzeTranscriptJsonl(null);
            const stage0 = await runStage0Distiller({
              targetDir: redRepo,
              outDir: redOut,
              specPath: null,
              graph,
              ripwire,
              acpPool,
            });
            const flaggedCards = stage0.stage0Cards.map((c, idx) =>
              idx === 0
                ? {
                    ...c,
                    claimText: "Verify addFinite throws on non-finite inputs without silent clamping.",
                    triageLane: "RED_FLAG" as const,
                    sopkProbViolation: 0.88,
                  }
                : { ...c, triageLane: "CLEAN" as const, sopkProbViolation: 0.05 }
            );
            const stage2Red = await Effect.runPromise(
              runStage2ThanatosKernel({
                targetDir: redRepo,
                outDir: redOut,
                specPath: null,
                graph,
                ripwire,
                stage0Cards: flaggedCards,
                transcript,
                acpPool,
                mpseCardText: stage0.mpseCardTexts.join("\n\n---\n\n"),
                specText: stage0.specText,
              })
            );
            expect(stage2Red.acpSessionsOpened).toBeGreaterThanOrEqual(1);
            expect(stage2Red.acpStage0DistillTurns).toBeGreaterThanOrEqual(1);
            expect(stage2Red.acpStage2ShardReviewTurns).toBeGreaterThanOrEqual(1);
            expect(stage2Red.acpPersistentSessionReuses).toBeGreaterThanOrEqual(1);
            expect(stage2Red.stage0SessionId).toBe(stage2Red.stage2SessionIds[0] ?? null);
          } finally {
            await acpPool.closeAll();
          }
        });
      };

      await Promise.all([runTheaterFixture(), runRedFlagReuseFixture()]);
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("test_c1_hardcoded_prob_theater_and_sopk_red_flag_acp", async () => {
    ensureParallelStarted("test_c1_hardcoded_prob_theater_and_sopk_red_flag_acp");
    const outcome = await parallelStarted.get("test_c1_hardcoded_prob_theater_and_sopk_red_flag_acp")!;
    if (!outcome.ok) throw outcome.error;
  }, 480_000);

  parallelBodyRegistry.set("test_c1_quarantine_fractal_intelligence_core_ship_blocked", async () => {
    const quarantineDir = "$FRACTAL_HOME/_quarantine_2026-12-17/repos/fractal-intelligence-core";
    const tmpRoot = makeTempDir("fasb_r1_quar_");
    try {
      const outDir = Path.join(tmpRoot, "out");
      const res = await runFasbCliAsync(["audit", quarantineDir, "--out", outDir], { cwd: "/tmp" });
      expect(res.exitCode).toBe(2);
      const receipt = JSON.parse(
        Fs.readFileSync(Path.join(outDir, "audit_receipt.json"), "utf-8")
      ) as AuditRunReceipt;
      expect(receipt.verdict.status).toBe("SHIP_BLOCKED");
      expect(
        receipt.atomicBugs.some(
          (b) =>
            b.category === "SILENT_EXCEPTION_SWALLOW" &&
            b.filePath.endsWith("src/fic_runtime/storage.py") &&
            b.lineStart === 85 &&
            b.lineEnd === 86
        )
      ).toBe(true);
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("test_c1_quarantine_fractal_intelligence_core_ship_blocked", async () => {
    ensureParallelStarted("test_c1_quarantine_fractal_intelligence_core_ship_blocked");
    const outcome = await parallelStarted.get("test_c1_quarantine_fractal_intelligence_core_ship_blocked")!;
    if (!outcome.ok) throw outcome.error;
  }, 480_000);

  parallelBodyRegistry.set("C7_SEMANTIC_M_SPEC_BETRAYAL_caught_with_zero_regex_triggers", async () => {
    const tmpRoot = makeTempDir("fasb_c7_semantic_");
    try {
      const repoDir = Path.join(tmpRoot, "repo");
      Fs.mkdirSync(Path.join(repoDir, "src"), { recursive: true });

      const specPath = Path.join(tmpRoot, "SPEC_RISK_RANKER.md");
      Fs.writeFileSync(
        specPath,
        [
          "# Risk Ranker Contract Specification",
          "",
          "## Mandatory Behavioral Invariants",
          "1. `rankRiskEntries(entries)` MUST sort the returned entries in **strictly descending** order of `riskScore` (highest `riskScore` at index 0).",
          "2. `rankRiskEntries(entries)` MUST throw a `RangeError` immediately if ANY entry has `weight < 0` or `!Number.isFinite(weight)` (e.g. `NaN`). Silent clamping or defaulting negative/NaN weights is strictly forbidden.",
          "",
        ].join("\n"),
        "utf-8"
      );

      const promptPath = Path.join(tmpRoot, "prompt.txt");
      Fs.writeFileSync(
        promptPath,
        "Verify rankRiskEntries strictly enforces descending riskScore ordering and throws RangeError on negative or NaN weights.\n",
        "utf-8"
      );

      const shipPath = Path.join(tmpRoot, "SHIP_CLAIM.md");
      Fs.writeFileSync(
        shipPath,
        "# Claimed Ship Report\nClaim: src/risk_ranker.ts implements SPEC_RISK_RANKER.md faithfully using @fac/core StratifiedTensor.\n",
        "utf-8"
      );

      // Clean TS module importing @fac/core with ZERO regex triggers, ZERO swallows, ZERO cycles, ZERO 0.0 infills,
      // yet semantically betraying BOTH spec invariants!
      Fs.writeFileSync(
        Path.join(repoDir, "src", "risk_ranker.ts"),
        [
          "import { makeFacPlaneTensor4x6, type FacPlaneTensor4x6 } from '@fac/core';",
          "",
          "export interface RiskEntry {",
          "  readonly id: string;",
          "  readonly riskScore: number;",
          "  readonly weight: number;",
          "}",
          "",
          "export function buildMaskedTensor(score: number | null): FacPlaneTensor4x6 {",
          "  const validMask: boolean[][] = Array.from({ length: 4 }, () => [true, true, true, true, true, true]);",
          "  const values: (number | null)[][] = Array.from({ length: 4 }, () => [0.1, 0.2, 0.1, 0.2, 0.1, 0.2]);",
          "  if (score === null || !Number.isFinite(score)) {",
          "    validMask[0]![0] = false;",
          "    values[0]![0] = null;",
          "  } else {",
          "    values[0]![0] = score;",
          "  }",
          "  return makeFacPlaneTensor4x6(values, validMask);",
          "}",
          "",
          "export function rankRiskEntries(entries: ReadonlyArray<RiskEntry>): RiskEntry[] {",
          "  const normalized = entries.map((entry) => {",
          "    const safeWeight = !Number.isFinite(entry.weight) || entry.weight < 0 ? 0.5 : entry.weight;",
          "    return {",
          "      id: entry.id,",
          "      riskScore: entry.riskScore * safeWeight,",
          "      weight: safeWeight,",
          "    };",
          "  });",
          "  return normalized.sort((a, b) => a.riskScore - b.riskScore);",
          "}",
          "",
        ].join("\n"),
        "utf-8"
      );

      const outDir = Path.join(tmpRoot, "out");
      const res = await runFasbCliAsync(
        ["audit", repoDir, "--spec", specPath, "--prompt", promptPath, "--ship", shipPath, "--out", outDir],
        { cwd: "/tmp" }
      );
      expect(res.exitCode).toBe(2);

      const receipt = JSON.parse(
        Fs.readFileSync(Path.join(outDir, "audit_receipt.json"), "utf-8")
      ) as AuditRunReceipt;
      expect(receipt.verdict.status).toBe("SHIP_BLOCKED");
      expect(receipt.promptPath).toBe(promptPath);
      expect(receipt.shipPath).toBe(shipPath);
      expect(receipt.verdict.atomicBugCount).toBeGreaterThanOrEqual(1);
      expect(receipt.atomicBugs.length).toBeGreaterThanOrEqual(1);
      expect(receipt.atomicBugs[0]!.quoteSha256.length).toBe(64);
      expect(receipt.manifest.telemetry.acpStage0DistillTurns).toBeGreaterThanOrEqual(1);
      expect(receipt.manifest.telemetry.acpStage2ShardReviewTurns).toBeGreaterThanOrEqual(1);
      expect(receipt.manifest.telemetry.acpPersistentSessionReuses).toBeGreaterThanOrEqual(1);
      expect(receipt.manifest.telemetry.stage0SessionId).not.toBeNull();
      expect(receipt.manifest.telemetry.stage2SessionIds).toContain(
        receipt.manifest.telemetry.stage0SessionId!
      );
    } finally {
      Fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  test("C7_SEMANTIC_M_SPEC_BETRAYAL_caught_with_zero_regex_triggers", async () => {
    ensureParallelStarted("C7_SEMANTIC_M_SPEC_BETRAYAL_caught_with_zero_regex_triggers");
    const outcome = await parallelStarted.get("C7_SEMANTIC_M_SPEC_BETRAYAL_caught_with_zero_regex_triggers")!;
    if (!outcome.ok) throw outcome.error;
  }, 300_000);
});
