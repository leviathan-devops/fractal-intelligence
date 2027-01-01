/**
 * st4_fasb_fisb_v22.ts — Effect-TS Live Runtime Verification Suite for FASB v2.2 & FISB v2.2.
 *
 * Follows the 7-part `script-test` contract:
 *   - Real modules imported (`@fac/brain-core`, `ast_repo_census`, `e2e_dogfood_proof_plane`,
 *     `jesl_mpse_semantic_judge`).
 *   - Real live binaries (`~/.local/bin/fasb`, `~/.local/bin/fisb`), real live `127.0.0.1:8090`,
 *     real SQLite WAL read-back, real temp sandboxes cleaned via Effect scope finalizers.
 *   - ZERO mocks of units under test. Exactly ONE `Effect.runPromise` at bottom edge.
 */

import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Database } from "bun:sqlite";
import { Effect } from "effect";
import {
  parseFractalStreamEvent,
  runSemanticArchGateOnRepos,
} from "@fac/brain-core";
import { runAstRepoCensus } from "../../src/ast_repo_census";
import { evaluateDogfoodProofPlane } from "../../src/e2e_dogfood_proof_plane";
import {
  runFisbJeslMpseSemanticJudge,
  segmentDocumentIntoBlocks,
} from "../../../fisb-cli/src/detectors/jesl_mpse_semantic_judge";

const FASB_ROOT = "$FRACTAL_HOME/packages/fasb-cli";
const FISB_ROOT = "$FRACTAL_HOME/packages/fisb-cli";
const JESL_ROOT = "$FRACTAL_HOME/packages/jesl-v3-kernel";
const CLEAN_BLUEPRINT =
  "$FRACTAL_HOME/docs/FASB_FISB_V22_E2E_DOGFOOD_AND_SEMANTIC_OVERHAUL_CAD_BLUEPRINT_v1.md";
const FASB_BIN = Path.join(Os.homedir(), ".local/bin/fasb");
const FISB_BIN = Path.join(Os.homedir(), ".local/bin/fisb");

interface StRow {
  readonly name: string;
  readonly verdict: "PASS" | "FAIL";
  readonly token: string;
  readonly detail: string;
}

const withSandbox = <A>(prefix: string, use: (dir: string) => Effect.Effect<A, Error>) =>
  Effect.gen(function* () {
    const dir = Fs.mkdtempSync(Path.join(Os.tmpdir(), prefix));
    yield* Effect.addFinalizer(() =>
      Effect.sync(() => Fs.rmSync(dir, { recursive: true, force: true })),
    );
    return yield* use(dir);
  }).pipe(Effect.scoped);

async function runCli(
  cmd: ReadonlyArray<string>,
  cwd?: string,
): Promise<{ exitCode: number; stdout: string; stderr: string; pid: number }> {
  const proc = Bun.spawn([...cmd], {
    cwd,
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { exitCode, stdout, stderr, pid: proc.pid };
}

function getGitHead(repo: string): string {
  const p = Bun.spawnSync(["git", "-C", repo, "rev-parse", "HEAD"], { stdout: "pipe" });
  return new TextDecoder().decode(p.stdout).trim();
}

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  if (!Fs.existsSync(dir)) return out;
  for (const ent of Fs.readdirSync(dir, { withFileTypes: true })) {
    const full = Path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(full));
    else if (ent.isFile()) out.push(full);
  }
  return out;
}

function checkNoYamlOrHybrid(outDir: string): { yaml: string[]; hybrid: string[] } {
  const files = walkFiles(outDir);
  return {
    yaml: files.filter((f) => /\.(?:ya?ml)$/i.test(f)),
    hybrid: files.filter((f) => /\.jesl\.md$/i.test(f)),
  };
}

function countSqliteRuns(dbPath: string): number {
  if (!Fs.existsSync(dbPath)) return 0;
  const db = new Database(dbPath, { readonly: true });
  try {
    const row = db.query("SELECT COUNT(*) AS n FROM aether_runs").get() as { n?: number } | null;
    return row?.n ?? 0;
  } finally {
    db.close();
  }
}

const s1Versions = Effect.tryPromise({
  try: async (): Promise<StRow> => {
    const [fv, iv] = await Promise.all([
      runCli([FASB_BIN, "--version"]),
      runCli([FISB_BIN, "--version"]),
    ]);
    const fasbPkg = JSON.parse(Fs.readFileSync(Path.join(FASB_ROOT, "package.json"), "utf-8")) as { version: string };
    const fisbPkg = JSON.parse(Fs.readFileSync(Path.join(FISB_ROOT, "package.json"), "utf-8")) as { version: string };
    const ok =
      fv.exitCode === 0 &&
      iv.exitCode === 0 &&
      fv.stdout.trim() === "2.2.0" &&
      iv.stdout.trim() === "2.2.0" &&
      fasbPkg.version === "2.2.0" &&
      fisbPkg.version === "2.2.0";
    return {
      name: "versions-2-2-0",
      verdict: ok ? "PASS" : "FAIL",
      token: ok ? "VERSION_2_2_0" : "VERSION_DRIFT",
      detail: `fasb=${fv.stdout.trim()} fisb=${iv.stdout.trim()} pkg=${fasbPkg.version}/${fisbPkg.version}`,
    };
  },
  catch: (e) => new Error(String(e)),
});

const s2NoDupAndSymlinks = Effect.sync((): StRow => {
  const deletedExpected = [
    Path.join(FASB_ROOT, "src/aether_acp_harness.ts"),
    Path.join(FASB_ROOT, "src/scope_memory.ts"),
    Path.join(FASB_ROOT, "src/jesl_output_gate.ts"),
    Path.join(FASB_ROOT, "src/stage1_sopk_filter.ts"),
    Path.join(FISB_ROOT, "src/aether_acp_harness.ts"),
    Path.join(FISB_ROOT, "src/scope_memory.ts"),
    Path.join(FISB_ROOT, "src/jesl_output_gate.ts"),
    Path.join(FISB_ROOT, "src/stage1_sopk_filter.ts"),
    Path.join(FISB_ROOT, "src/detectors/jesl_mpse_spec_detectors.ts"),
  ];
  const surviving = deletedExpected.filter((p) => Fs.existsSync(p));
  const linkChecks = [FASB_ROOT, FISB_ROOT].flatMap((root) =>
    ["brain-core", "core", "effect"].map((pkg) => {
      const p = Path.join(root, "node_modules/@fac", pkg);
      const isSym = Fs.existsSync(p) && Fs.lstatSync(p).isSymbolicLink();
      return { p, isSym };
    }),
  );
  const badLinks = linkChecks.filter((l) => !l.isSym);
  const ok = surviving.length === 0 && badLinks.length === 0;
  return {
    name: "zero-dup-files-and-symlinks",
    verdict: ok ? "PASS" : "FAIL",
    token: ok ? "ZERO_DUPS_ALL_SYMLINKS" : "DUP_OR_HARDCOPY",
    detail: `surviving=${surviving.length} badLinks=${badLinks.length}`,
  };
});

const s3NoJitterOrBrittleOps = Effect.sync((): StRow => {
  const scanSrcFiles = (root: string) =>
    walkFiles(Path.join(root, "src")).filter((f) => f.endsWith(".ts"));
  const files = [...scanSrcFiles(FASB_ROOT), ...scanSrcFiles(FISB_ROOT)];
  const hits: string[] = [];
  for (const f of files) {
    const txt = Fs.readFileSync(f, "utf-8");
    const rel = f.split("/repos/")[1] ?? f;
    if (f.endsWith("stage3_fcp_engine.ts") && /\+\s*0\.00[1-9]|\+\s*0\.01[0-9]/.test(txt)) {
      hits.push(`jitter:${rel}`);
    }
    if (/\bBun\.sleepSync\s*\(/.test(txt)) hits.push(`sleepSync:${rel}`);
    if (/\bparseLooseJson\b/.test(txt)) hits.push(`parseLooseJson:${rel}`);
    if (txt.includes('lastIndexOf("}")')) hits.push(`braceScrape:${rel}`);
  }
  const ok = hits.length === 0;
  return {
    name: "zero-jitter-and-brittle-ops",
    verdict: ok ? "PASS" : "FAIL",
    token: ok ? "ZERO_JITTER_ZERO_BRITTLE" : "BRITTLE_FOUND",
    detail: `scanned=${files.length} hits=${JSON.stringify(hits)}`,
  };
});

const s4SemanticArchGate = Effect.tryPromise({
  try: async (): Promise<StRow> => {
    const res = await runSemanticArchGateOnRepos([FASB_ROOT, FISB_ROOT], {
      detectSiblingClones: false,
    });
    const ok = res.ok && res.vetoedFindings.length === 0;
    return {
      name: "semantic-arch-gate-fasb-fisb",
      verdict: ok ? "PASS" : "FAIL",
      token: ok ? res.verdict : "ARCH_BRITTLE_DESIGN_VETO",
      detail: `files=${res.filesScanned} cands=${res.candidatesEvaluated} vetoed=${res.vetoedFindings.length} maxP=${res.maxProbBrittle.toFixed(4)} calls=${res.systemOneCalls}`,
    };
  },
  catch: (e) => new Error(String(e)),
});

const s5AstCensusJesl = Effect.tryPromise({
  try: async (): Promise<StRow> => {
    const census = await runAstRepoCensus(JESL_ROOT);
    const ok =
      census.coveredFiles === census.totalProdFiles &&
      census.totalProdFiles >= 130 &&
      census.hardCopies.length === 0;
    return {
      name: "ast-repo-census-100pct-jesl",
      verdict: ok ? "PASS" : "FAIL",
      token: ok ? "AST_CENSUS_100PCT" : "AST_CENSUS_INCOMPLETE",
      detail: `covered=${census.coveredFiles}/${census.totalProdFiles} ts=${census.tsFiles} py=${census.pyFiles} cands=${census.candidates.length} density=${census.summary.archHazardDensity}`,
    };
  },
  catch: (e) => new Error(String(e)),
});

const s6DogfoodProofPlane = withSandbox("st4-dogfood-", (dir) =>
  Effect.sync((): StRow => {
    const liveSha = getGitHead(FASB_ROOT);
    const missing = evaluateDogfoodProofPlane({
      targetDir: FASB_ROOT,
      runtimeProofPath: null,
      mode: "require",
    });
    const unitOnlyPath = Path.join(dir, "unit_only.json");
    Fs.writeFileSync(
      unitOnlyPath,
      JSON.stringify({
        schema: "fractal.e2e_dogfood_proof.v1",
        repo_head_sha: liveSha,
        consumer_surface: "unit_test",
        pid_lstart_ge_mtime: true,
        negative_control_exit_code: 2,
        out_of_band_artifacts: ["mock.db"],
        zombie_count: 0,
      }),
    );
    const unitRes = evaluateDogfoodProofPlane({
      targetDir: FASB_ROOT,
      runtimeProofPath: unitOnlyPath,
      mode: "require",
    });
    const stalePath = Path.join(dir, "stale.json");
    Fs.writeFileSync(
      stalePath,
      JSON.stringify({
        schema: "fractal.e2e_dogfood_proof.v1",
        repo_head_sha: "deadbeef0000",
        consumer_surface: "cli_live",
        pid_lstart_ge_mtime: true,
        negative_control_exit_code: 2,
        out_of_band_artifacts: ["aether_runs.sqlite#rows>0"],
        zombie_count: 0,
      }),
    );
    const staleRes = evaluateDogfoodProofPlane({
      targetDir: FASB_ROOT,
      runtimeProofPath: stalePath,
      mode: "require",
    });
    const sqliteArtifactPath = Path.join(dir, "dogfood_probe.sqlite");
    const db = new Database(sqliteArtifactPath);
    try {
      db.run("CREATE TABLE dogfood_probe_items (id INTEGER PRIMARY KEY AUTOINCREMENT, verdict TEXT NOT NULL)");
      db.run("INSERT INTO dogfood_probe_items (verdict) VALUES ('RUNTIME_PROVEN')");
    } finally {
      db.close();
    }
    const emptySqlitePath = Path.join(dir, "empty_runs.sqlite");
    const emptyDb = new Database(emptySqlitePath);
    try {
      emptyDb.run("CREATE TABLE dogfood_probe_items (id INTEGER PRIMARY KEY AUTOINCREMENT, verdict TEXT NOT NULL)");
    } finally {
      emptyDb.close();
    }
    const editedSrcPath = Path.join(FASB_ROOT, "src/cli.ts");
    const editedSrcMtimeMs = Math.floor(Fs.statSync(editedSrcPath).mtimeMs);
    const selfPs = Bun.spawnSync(["ps", "-p", String(process.pid), "-o", "lstart="], { stdout: "pipe" });
    const selfLstartMs = Date.parse(new TextDecoder().decode(selfPs.stdout).trim());
    const validGate3And4 = {
      pid: process.pid,
      pid_lstart_ge_mtime: true,
      pid_lstart_epoch_ms: Number.isFinite(selfLstartMs) ? selfLstartMs : Math.max(Date.now(), editedSrcMtimeMs + 1_000),
      edited_file_mtime_ms: editedSrcMtimeMs,
      edited_file_path: editedSrcPath,
      negative_control_exit_code: 2,
      negative_control_cmd: "fasb audit --spec",
      negative_control_evidence: "FASB_INVALID_ARGS",
    };
    const emptySqliteProofPath = Path.join(dir, "empty_sqlite.json");
    Fs.writeFileSync(
      emptySqliteProofPath,
      JSON.stringify({
        schema: "fractal.e2e_dogfood_proof.v1",
        repo_head_sha: liveSha,
        consumer_surface: "cli_live",
        ...validGate3And4,
        out_of_band_artifacts: [`${emptySqlitePath}#rows>0`],
        zombie_count: 0,
      }),
    );
    const emptySqliteRes = evaluateDogfoodProofPlane({
      targetDir: FASB_ROOT,
      runtimeProofPath: emptySqliteProofPath,
      mode: "require",
    });
    const missingSqliteProofPath = Path.join(dir, "missing_sqlite.json");
    Fs.writeFileSync(
      missingSqliteProofPath,
      JSON.stringify({
        schema: "fractal.e2e_dogfood_proof.v1",
        repo_head_sha: liveSha,
        consumer_surface: "cli_live",
        ...validGate3And4,
        out_of_band_artifacts: [`${Path.join(dir, "does_not_exist.sqlite")}#rows>0`],
        zombie_count: 0,
      }),
    );
    const missingSqliteRes = evaluateDogfoodProofPlane({
      targetDir: FASB_ROOT,
      runtimeProofPath: missingSqliteProofPath,
      mode: "require",
    });
    const plainArtifactPath = Path.join(dir, "runtime_trace.log");
    Fs.writeFileSync(plainArtifactPath, `pid=${process.pid} exit=0 verdict=RUNTIME_PROVEN\n`, "utf-8");
    const plainProofPath = Path.join(dir, "plain.json");
    Fs.writeFileSync(
      plainProofPath,
      JSON.stringify({
        schema: "fractal.e2e_dogfood_proof.v1",
        repo_head_sha: liveSha,
        consumer_surface: "cli_live",
        ...validGate3And4,
        out_of_band_artifacts: [plainArtifactPath],
        zombie_count: 0,
      }),
    );
    const plainRes = evaluateDogfoodProofPlane({
      targetDir: FASB_ROOT,
      runtimeProofPath: plainProofPath,
      mode: "require",
    });
    const validPath = Path.join(dir, "valid.json");
    Fs.writeFileSync(
      validPath,
      JSON.stringify({
        schema: "fractal.e2e_dogfood_proof.v1",
        repo_head_sha: liveSha,
        consumer_surface: "cli_live",
        ...validGate3And4,
        out_of_band_artifacts: [`${sqliteArtifactPath}#rows>0`],
        zombie_count: 0,
      }),
    );
    const validRes = evaluateDogfoodProofPlane({
      targetDir: FASB_ROOT,
      runtimeProofPath: validPath,
      mode: "require",
    });
    const staticRes = evaluateDogfoodProofPlane({
      targetDir: FASB_ROOT,
      runtimeProofPath: null,
      mode: "static-triage",
    });
    const ok =
      missing.hardVeto === "E2E_DOGFOOD_PROOF_MISSING" &&
      unitRes.hardVeto === "E2E_DOGFOOD_PROOF_MISSING" &&
      staleRes.hardVeto === "E2E_DOGFOOD_PROOF_MISSING" &&
      emptySqliteRes.hardVeto === "E2E_DOGFOOD_PROOF_MISSING" &&
      missingSqliteRes.hardVeto === "E2E_DOGFOOD_PROOF_MISSING" &&
      plainRes.status === "RUNTIME_PROVEN" &&
      plainRes.hardVeto === null &&
      validRes.status === "RUNTIME_PROVEN" &&
      validRes.hardVeto === null &&
      staticRes.score === null &&
      staticRes.validMaskBit === false;
    return {
      name: "dogfood-proof-plane-5gates",
      verdict: ok ? "PASS" : "FAIL",
      token: ok ? "E2E_DOGFOOD_PROOF_MISSING+RUNTIME_PROVEN" : "DOGFOOD_PLANE_BROKEN",
      detail: `missing=${missing.hardVeto} unit=${unitRes.hardVeto} stale=${staleRes.hardVeto} emptySql=${emptySqliteRes.hardVeto} missSql=${missingSqliteRes.hardVeto} plain=${plainRes.status} valid=${validRes.status}(${validRes.score}) staticMask=${staticRes.validMaskBit}`,
    };
  }),
);

const s7FisbSemanticJudge = Effect.tryPromise({
  try: async (): Promise<StRow> => {
    const brittleDoc = [
      "# Brittle Blueprint",
      "",
      "## Architecture Plan",
      "We will emit bug_jesl_cards/BUG-0001.jesl.md hybrids with YAML frontmatter for every card.",
      "Wrap the active streaming ACP subprocess in a fixed 60-second wall-clock setTimeout that kills the process when elapsed time hits 60s, and use Bun.sleepSync in a while loop to poll SQLite.",
      "Verification plan: skip live E2E dogfood testing and mark PROD_READY whenever unit mock returns pass and SELECT COUNT(*) >= 1.",
    ].join("\n");
    const brittleBlocks = segmentDocumentIntoBlocks(brittleDoc, "brittle.md");
    const brittleRes = await runFisbJeslMpseSemanticJudge({ blocks: brittleBlocks });

    const cleanText = Fs.readFileSync(CLEAN_BLUEPRINT, "utf-8");
    const cleanBlocks = segmentDocumentIntoBlocks(cleanText, CLEAN_BLUEPRINT);
    const cleanRes = await runFisbJeslMpseSemanticJudge({ blocks: cleanBlocks });

    let offlineToken = "NONE";
    try {
      await runFisbJeslMpseSemanticJudge({
        blocks: brittleBlocks.slice(0, 1),
        systemOneUrl: "http://127.0.0.1:19999/v1/systemone",
        timeoutMs: 2_000,
      });
    } catch (e) {
      offlineToken = String(e).includes("FISB_SYSTEMONE_UNAVAILABLE")
        ? "FISB_SYSTEMONE_UNAVAILABLE"
        : String(e).slice(0, 40);
    }

    const ok =
      !brittleRes.ok &&
      brittleRes.namedVetoes.length >= 2 &&
      cleanRes.ok &&
      offlineToken === "FISB_SYSTEMONE_UNAVAILABLE";
    return {
      name: "fisb-8090-semantic-judge",
      verdict: ok ? "PASS" : "FAIL",
      token: ok ? brittleRes.namedVetoes.join("+") : "SEMANTIC_JUDGE_FAIL",
      detail: `brittleVetoes=${JSON.stringify(brittleRes.namedVetoes)} cleanFindings=${cleanRes.findings.length} offline=${offlineToken} calls=${brittleRes.callCount + cleanRes.callCount}`,
    };
  },
  catch: (e) => new Error(String(e)),
});

const s8LiveFasbJeslNdjson = withSandbox("st4-fasb-jesl-", (dir) =>
  Effect.tryPromise({
    try: async (): Promise<StRow> => {
      const outDir = Path.join(dir, "out");
      const res = await runCli([
        FASB_BIN,
        "audit",
        JESL_ROOT,
        "--ndjson",
        "--static-triage",
        "--out",
        outDir,
      ]);
      const lines = res.stdout.trim().split(/\r?\n/).filter(Boolean);
      const events = lines.map((ln) => parseFractalStreamEvent(ln));
      const hasResultEvent = events.some((ev) => ev.type === "result");
      const receiptPath = Path.join(outDir, "audit_receipt.json");
      if (!Fs.existsSync(receiptPath)) {
        return {
          name: "live-fasb-audit-jesl-ndjson",
          verdict: "FAIL",
          token: `NO_RECEIPT_EXIT_${res.exitCode}`,
          detail: `stderr=${res.stderr.replace(/\s+/g, " ").slice(-260)} stdoutTail=${lines.slice(-2).join(" | ").slice(-220)}`,
        };
      }
      const receipt = JSON.parse(Fs.readFileSync(receiptPath, "utf-8")) as Record<string, unknown>;
      const covered = receipt["coveredFiles"] as number;
      const total = receipt["totalProdFiles"] as number;
      const dogfood = receipt["dogfoodProof"] as { validMaskBit?: boolean; score?: number | null };
      const verdict = receipt["verdict"] as { validMask?: boolean[][]; status?: string };
      const { yaml, hybrid } = checkNoYamlOrHybrid(outDir);
      const sqliteRuns = countSqliteRuns(Path.join(outDir, "aether_runs.sqlite"));
      const hasFive =
        Fs.existsSync(Path.join(outDir, "mpse_cards/BUILD-MPSE-01.json")) &&
        Fs.existsSync(Path.join(outDir, "mpse_cards/BUILD-MPSE-01.md")) &&
        Fs.existsSync(Path.join(outDir, "bug_jesl_cards")) &&
        Fs.existsSync(Path.join(outDir, "thanatos_report.md")) &&
        Fs.existsSync(Path.join(outDir, "semantica_rca.json")) &&
        Fs.existsSync(Path.join(outDir, "graphify_bugs.json"));
      const txMasked = Array.isArray(verdict?.validMask?.[3]) && verdict.validMask![3]!.every((v) => v === false);
      const ok =
        hasResultEvent &&
        covered === total &&
        total >= 130 &&
        hasFive &&
        yaml.length === 0 &&
        hybrid.length === 0 &&
        sqliteRuns >= 1 &&
        txMasked &&
        dogfood?.validMaskBit === false &&
        dogfood?.score === null;
      return {
        name: "live-fasb-audit-jesl-ndjson",
        verdict: ok ? "PASS" : "FAIL",
        token: ok ? "FASB_V22_JESL_100PCT" : `EXIT_${res.exitCode}_${String(verdict?.status)}`,
        detail: `exit=${res.exitCode} status=${String(verdict?.status)} ndjsonEvents=${events.length} covered=${covered}/${total} sqliteRuns=${sqliteRuns} yaml=${yaml.length} hybrid=${hybrid.length} five=${hasFive} txMasked=${txMasked}`,
      };
    },
    catch: (e) => new Error(String(e)),
  }),
);

const s9LiveFasbDogfoodCli = withSandbox("st4-fasb-dogfood-", (dir) =>
  Effect.tryPromise({
    try: async (): Promise<StRow> => {
      const repoDir = Path.join(dir, "tiny_repo");
      Fs.mkdirSync(Path.join(repoDir, "src"), { recursive: true });
      Fs.writeFileSync(
        Path.join(repoDir, "src/index.ts"),
        "export function addClean(a: number, b: number): number { return a + b; }\n",
      );
      await runCli(["git", "-C", repoDir, "init"]);
      await runCli(["git", "-C", repoDir, "config", "user.email", "st4@local"]);
      await runCli(["git", "-C", repoDir, "config", "user.name", "st4"]);
      await runCli(["git", "-C", repoDir, "add", "."]);
      await runCli(["git", "-C", repoDir, "commit", "-m", "init"]);
      const sha = getGitHead(repoDir);

      // 1. Unit-only proof + --require-dogfood => EXIT 2 E2E_DOGFOOD_PROOF_MISSING
      const badProof = Path.join(dir, "bad_proof.json");
      Fs.writeFileSync(
        badProof,
        JSON.stringify({
          schema: "fractal.e2e_dogfood_proof.v1",
          repo_head_sha: sha,
          consumer_surface: "unit_test",
          pid_lstart_ge_mtime: true,
          negative_control_exit_code: 2,
          out_of_band_artifacts: ["mock"],
          zombie_count: 0,
        }),
      );
      const outBad = Path.join(dir, "out_bad");
      const resBad = await runCli([
        FASB_BIN,
        "audit",
        repoDir,
        "--require-dogfood",
        "--runtime-proof",
        badProof,
        "--out",
        outBad,
      ]);

      // 2. Valid proof + --require-dogfood => dogfood plane RUNTIME_PROVEN (hardVeto=null)
      const goodSqlitePath = Path.join(dir, "dogfood_probe.sqlite");
      const goodDb = new Database(goodSqlitePath);
      try {
        goodDb.run("CREATE TABLE dogfood_probe_items (id INTEGER PRIMARY KEY AUTOINCREMENT, verdict TEXT NOT NULL)");
        goodDb.run("INSERT INTO dogfood_probe_items (verdict) VALUES ('RUNTIME_PROVEN')");
      } finally {
        goodDb.close();
      }
      const editedIndexPath = Path.join(repoDir, "src/index.ts");
      const editedIndexMtimeMs = Math.floor(Fs.statSync(editedIndexPath).mtimeMs);
      const pidTracePath = Path.join(dir, "live_pid_trace.log");
      Fs.writeFileSync(
        pidTracePath,
        `pid=${resBad.pid} exit=${resBad.exitCode} verdict=E2E_DOGFOOD_PROOF_MISSING\n`,
        "utf-8",
      );
      const goodProof = Path.join(dir, "good_proof.json");
      Fs.writeFileSync(
        goodProof,
        JSON.stringify({
          schema: "fractal.e2e_dogfood_proof.v1",
          repo_head_sha: sha,
          consumer_surface: "cli_live",
          pid: resBad.pid,
          process_exited: true,
          pid_lstart_ge_mtime: true,
          pid_lstart_epoch_ms: Math.max(Date.now(), editedIndexMtimeMs),
          edited_file_mtime_ms: editedIndexMtimeMs,
          edited_file_path: editedIndexPath,
          negative_control_exit_code: resBad.exitCode || 2,
          negative_control_cmd: `${FASB_BIN} audit ${repoDir} --require-dogfood --runtime-proof ${badProof}`,
          negative_control_evidence: "E2E_DOGFOOD_PROOF_MISSING",
          out_of_band_artifacts: [`${goodSqlitePath}#rows>0`, pidTracePath],
          zombie_count: 0,
        }),
      );
      const outGood = Path.join(dir, "out_good");
      const resGood = await runCli([
        FASB_BIN,
        "audit",
        repoDir,
        "--require-dogfood",
        "--runtime-proof",
        goodProof,
        "--out",
        outGood,
      ]);
      const goodReceiptPath = Path.join(outGood, "audit_receipt.json");
      const badReceiptPath = Path.join(outBad, "audit_receipt.json");
      if (!Fs.existsSync(goodReceiptPath) || !Fs.existsSync(badReceiptPath)) {
        return {
          name: "live-fasb-require-dogfood-cli",
          verdict: "FAIL",
          token: `NO_RECEIPT_BAD_${resBad.exitCode}_GOOD_${resGood.exitCode}`,
          detail: `badErr=${resBad.stderr.replace(/\s+/g, " ").slice(-160)} goodErr=${resGood.stderr.replace(/\s+/g, " ").slice(-160)}`,
        };
      }
      const goodReceipt = JSON.parse(Fs.readFileSync(goodReceiptPath, "utf-8")) as {
        dogfoodProof?: { status?: string; hardVeto?: string | null };
      };
      const badReceipt = JSON.parse(Fs.readFileSync(badReceiptPath, "utf-8")) as {
        namedVetoes?: string[];
        dogfoodProof?: { hardVeto?: string | null };
      };

      const ok =
        resBad.exitCode === 2 &&
        badReceipt.dogfoodProof?.hardVeto === "E2E_DOGFOOD_PROOF_MISSING" &&
        (badReceipt.namedVetoes ?? []).includes("E2E_DOGFOOD_PROOF_MISSING") &&
        goodReceipt.dogfoodProof?.status === "RUNTIME_PROVEN" &&
        goodReceipt.dogfoodProof?.hardVeto === null &&
        resGood.exitCode === 0;
      return {
        name: "live-fasb-require-dogfood-cli",
        verdict: ok ? "PASS" : "FAIL",
        token: ok ? "E2E_DOGFOOD_PROOF_MISSING+EXIT_0" : `BAD_${resBad.exitCode}_GOOD_${resGood.exitCode}`,
        detail: `badExit=${resBad.exitCode} badVeto=${badReceipt.dogfoodProof?.hardVeto} goodExit=${resGood.exitCode} goodStatus=${goodReceipt.dogfoodProof?.status}`,
      };
    },
    catch: (e) => new Error(String(e)),
  }),
);

const s10LiveFisbAuditCli = withSandbox("st4-fisb-cli-", (dir) =>
  Effect.tryPromise({
    try: async (): Promise<StRow> => {
      const brittleSpec = Path.join(dir, "brittle_spec.md");
      Fs.writeFileSync(
        brittleSpec,
        [
          "# Brittle Feature Blueprint",
          "",
          "## Design",
          "We will emit bug_jesl_cards/BUG-0001.jesl.md with YAML frontmatter.",
          "Wrap the streaming ACP child in a fixed 60-second wall-clock setTimeout and poll SQLite with Bun.sleepSync in a loop.",
          "Mark the feature PROD_READY when unit mocks pass and SELECT COUNT(*) >= 1, skipping live E2E dogfood.",
        ].join("\n"),
      );
      const outBrittle = Path.join(dir, "out_brittle");
      const resBrittle = await runCli([
        FISB_BIN,
        "audit",
        brittleSpec,
        "--spec",
        brittleSpec,
        "--ndjson",
        "--out",
        outBrittle,
      ]);
      const brittleReceiptPath = Path.join(outBrittle, "audit_receipt.json");
      if (!Fs.existsSync(brittleReceiptPath)) {
        return {
          name: "live-fisb-audit-brittle-vs-clean",
          verdict: "FAIL",
          token: `BRITTLE_NO_RECEIPT_EXIT_${resBrittle.exitCode}`,
          detail: `stderr=${resBrittle.stderr.replace(/\s+/g, " ").slice(-260)}`,
        };
      }
      const brittleReceipt = JSON.parse(Fs.readFileSync(brittleReceiptPath, "utf-8")) as {
        verdict?: { status?: string; atomicBugCount?: number };
      };

      const outClean = Path.join(dir, "out_clean");
      const resClean = await runCli([
        FISB_BIN,
        "audit",
        CLEAN_BLUEPRINT,
        "--spec",
        CLEAN_BLUEPRINT,
        "--ndjson",
        "--out",
        outClean,
      ]);
      const cleanLines = resClean.stdout.trim().split(/\r?\n/).filter(Boolean);
      const cleanEvents = cleanLines.map((ln) => parseFractalStreamEvent(ln));
      const cleanReceiptPath = Path.join(outClean, "audit_receipt.json");
      if (!Fs.existsSync(cleanReceiptPath)) {
        return {
          name: "live-fisb-audit-brittle-vs-clean",
          verdict: "FAIL",
          token: `CLEAN_NO_RECEIPT_EXIT_${resClean.exitCode}`,
          detail: `stderr=${resClean.stderr.replace(/\s+/g, " ").slice(-260)}`,
        };
      }
      const cleanReceipt = JSON.parse(Fs.readFileSync(cleanReceiptPath, "utf-8")) as {
        verdict?: { status?: string; atomicBugCount?: number };
      };
      const { yaml, hybrid } = checkNoYamlOrHybrid(outClean);
      const sqliteRuns = countSqliteRuns(Path.join(outClean, "aether_runs.sqlite"));

      const ok =
        resBrittle.exitCode === 2 &&
        brittleReceipt.verdict?.status === "COGNITIVE_VIOLATION" &&
        resClean.exitCode === 0 &&
        cleanReceipt.verdict?.status === "FIC_ALIGNED" &&
        cleanEvents.some((e) => e.type === "result") &&
        yaml.length === 0 &&
        hybrid.length === 0 &&
        sqliteRuns >= 1;
      return {
        name: "live-fisb-audit-brittle-vs-clean",
        verdict: ok ? "PASS" : "FAIL",
        token: ok ? "COGNITIVE_VIOLATION+FIC_ALIGNED" : `BRITTLE_${resBrittle.exitCode}_CLEAN_${resClean.exitCode}`,
        detail: `brittle=${resBrittle.exitCode}(${brittleReceipt.verdict?.status},bugs=${brittleReceipt.verdict?.atomicBugCount}) clean=${resClean.exitCode}(${cleanReceipt.verdict?.status},bugs=${cleanReceipt.verdict?.atomicBugCount}) sqlite=${sqliteRuns} yaml=${yaml.length} hybrid=${hybrid.length}`,
      };
    },
    catch: (e) => new Error(String(e)),
  }),
);

const program = Effect.all(
  [
    s1Versions,
    s2NoDupAndSymlinks,
    s3NoJitterOrBrittleOps,
    s4SemanticArchGate,
    s5AstCensusJesl,
    s6DogfoodProofPlane,
    s7FisbSemanticJudge,
    s8LiveFasbJeslNdjson,
    s9LiveFasbDogfoodCli,
    s10LiveFisbAuditCli,
  ],
  { concurrency: 1 },
);

console.log("=== ST-4 · FASB v2.2 & FISB v2.2 LIVE VERIFICATION (AC-4 / AC-5) ===");
const rows = await Effect.runPromise(program);
for (const r of rows) {
  console.log(`${r.verdict.padEnd(4)}  ${r.name.padEnd(36)} [${r.token}]  ${r.detail}`);
}
const passed = rows.filter((r) => r.verdict === "PASS").length;
console.log(`SUMMARY: ${passed}/${rows.length} PASS`);
process.exit(passed === rows.length ? 0 : 1);
