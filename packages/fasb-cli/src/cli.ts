/**
 * cli.ts — L4 Ripgrep-Shaped FASB v2.2 CLI Router (`audit | triage | blast | inspect`).
 *
 * Exits 0 iff status === "FRACTAL_VERIFIED" (atomicBugCount === 0 && hardVetoes.length === 0).
 * Exits 2 on SHIP_BLOCKED, REMEDIATION_REQUIRED, E2E_DOGFOOD_PROOF_MISSING,
 * ARCH_BRITTLE_DESIGN_VETO, or any fail-closed substrate error.
 */

import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { validateMpseCardFile } from "@fac/core";
import { Effect } from "effect";
import {
  AcpAgentRegistry,
  AcpShardSessionPool,
  DEFAULT_SYSTEMONE_URL,
  HEARTBEAT_INTERVAL_MS,
  JeslOutputGateError,
  WarmBrokerClient,
  atomicWriteFileChecked,
  encodeFractalStreamEvent,
  formatSemanticaSealedLawsDigest,
  getPersistentAgent,
  listAetherRuns,
  listOpenFindings,
  listPersistentAgents,
  loadBrainSemanticaSubstrate,
  makeFractalStreamEvent,
  resolveAetherModel,
  runStage1SopkFilter,
  searchPersistentAgents,
  verifyOutputBundleBeforeExit,
} from "@fac/brain-core";
import {
  createEmptyTelemetryCounters,
  type AuditRunReceipt,
  type DogfoodMode,
  type RuntimeTelemetryCounters,
} from "./contracts";
import { bfsBlastHops, runGraphifyAnalysis } from "./adapters/graphify";
import { ensureRgBinary } from "./adapters/rg";
import { runRipwireMap } from "./adapters/ripwire";
import {
  detectClaimedProdGrade,
  evaluateDogfoodProofPlane,
} from "./e2e_dogfood_proof_plane";
import { analyzeTranscriptJsonl } from "./semantica_rca_builder";
import {
  runStage0Distiller,
  Stage0DistillError,
  writeReconciledStage0CardsPostSopk,
} from "./stage0_distiller";
import { runStage2ThanatosKernel } from "./stage2_thanatos_kernel";
import { runStage3FcpEngine } from "./stage3_fcp_engine";

function readPackageVersion(): string {
  const pkgPath = Path.resolve(import.meta.dir, "..", "package.json");
  const pkg = JSON.parse(Fs.readFileSync(pkgPath, "utf-8")) as { version?: string };
  return pkg.version ?? "2.2.0";
}

interface ParsedFlags {
  readonly positionals: string[];
  readonly spec: string | null;
  readonly prompt: string | null;
  readonly ship: string | null;
  readonly transcript: string | null;
  readonly project: string | null;
  readonly out: string | null;
  readonly db: string | null;
  readonly runtimeProof: string | null;
  readonly toolFilter: string | null;
  readonly repoFilter: string | null;
  readonly query: string | null;
  readonly includeArchived: boolean;
  readonly json: boolean;
  readonly distillFresh: boolean;
  readonly ephemeral: boolean;
  readonly dogfoodMode: DogfoodMode;
  readonly requireSeeds: boolean;
  readonly ndjson: boolean;
  readonly full: boolean;
  readonly version: boolean;
  readonly help: boolean;
}

class StreamEmitter {
  readonly enabled: boolean;
  private cursor = 0;
  private currentStage = "boot";
  private active = false;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(enabled: boolean) {
    this.enabled = enabled;
  }

  /** Activity-reset idle heartbeat timer (resets whenever progress/result/error streams). */
  private resetIdleHeartbeat(): void {
    if (this.idleTimer !== null) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    if (!this.enabled || !this.active) return;
    this.idleTimer = setTimeout(() => {
      this.idleTimer = null;
      if (!this.active) return;
      this.cursor += 1;
      process.stdout.write(
        encodeFractalStreamEvent(
          makeFractalStreamEvent("heartbeat", this.currentStage, { alive: true }, this.cursor),
        ),
      );
      this.resetIdleHeartbeat();
    }, HEARTBEAT_INTERVAL_MS);
  }

  startHeartbeat(): void {
    if (!this.enabled || this.active) return;
    this.active = true;
    this.resetIdleHeartbeat();
  }

  progress(stage: string, payload: Record<string, unknown> = {}): void {
    this.currentStage = stage;
    this.cursor += 1;
    if (!this.enabled) return;
    process.stdout.write(
      encodeFractalStreamEvent(makeFractalStreamEvent("progress", stage, payload, this.cursor)),
    );
    this.resetIdleHeartbeat();
  }

  async result(payload: Record<string, unknown>): Promise<void> {
    this.currentStage = "done";
    this.cursor += 1;
    this.stop();
    if (!this.enabled) {
      await Bun.write(Bun.stdout, `${JSON.stringify(payload, null, 2)}\n`);
      return;
    }
    await Bun.write(
      Bun.stdout,
      encodeFractalStreamEvent(makeFractalStreamEvent("result", "done", payload, this.cursor)),
    );
  }

  async error(payload: Record<string, unknown>): Promise<void> {
    this.cursor += 1;
    this.stop();
    if (!this.enabled) {
      await Bun.write(Bun.stdout, `${JSON.stringify(payload, null, 2)}\n`);
      return;
    }
    await Bun.write(
      Bun.stdout,
      encodeFractalStreamEvent(makeFractalStreamEvent("error", this.currentStage, payload, this.cursor)),
    );
  }

  stop(): void {
    this.active = false;
    if (this.idleTimer !== null) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
  }
}

function printHelp(): void {
  const version = readPackageVersion();
  const text = `fasb — Fractal Architecture System Brain CLI (v${version})

USAGE:
  fasb audit <target> [--spec <file>] [--prompt <file>] [--ship <file-or-dir>] [--transcript <jsonl>] [--project <slug>] [--runtime-proof <proof.json>] [--require-dogfood] [--dogfood-mode auto|require|static-triage] [--static-triage] [--distill-fresh] [--ephemeral] [--ndjson] [--out <dir>] [--db <sqlite>] [--full]
  fasb triage <target> [--spec <file>] [--prompt <file>] [--ship <file-or-dir>] [--project <slug>] [--distill-fresh] [--ephemeral] [--ndjson] [--out <dir>]
  fasb sessions <list|search|show|park|archive> [--project <slug>] [--tool <name>] [--repo <slug>] [--query <text>] [--include-archived] [--json]
  fasb blast <audit-dir> [--require-seeds]
  fasb inspect <audit-dir>

OPTIONS:
  --distill-fresh, --no-cache    Force fresh Stage-0 ACP distillation (bypass Merkle cache)
  --ephemeral                    Use disposable per-run ACP sessions instead of persistent warm broker
  --runtime-proof <json>         E2E dogfood proof receipt (fractal.e2e_dogfood_proof.v1)
  --require-dogfood              Enforce E2E_DOGFOOD_PROOF_MISSING (-Infinity, EXIT 2) without valid proof
  --dogfood-mode <mode>          auto | require | static-triage (default: auto)
  --static-triage                Alias for --dogfood-mode static-triage (masks dogfood axis validMask=false)
  --ndjson                       Emit FractalStreamEvent.v1 NDJSON stream frames (default: single JSON)
  --db <sqlite>                  Optional shared SQLite WAL ledger path
  --full, --thorough             Queue 100% of scanned source files into Stage-2 ACP shards
  -v, --version                  Print version (${version})

EXIT CODES:
  0  FRACTAL_VERIFIED (0 atomic bugs, 0 -Infinity hard vetoes)
  2  SHIP_BLOCKED / REMEDIATION_REQUIRED / E2E_DOGFOOD_PROOF_MISSING / ARCH_BRITTLE_DESIGN_VETO
`;
  process.stdout.write(text);
}

function parseDogfoodMode(raw: string): DogfoodMode {
  if (raw === "auto" || raw === "require" || raw === "static-triage") return raw;
  throw new Error(`FASB_INVALID_ARGS: invalid --dogfood-mode '${raw}' (expected auto|require|static-triage)`);
}

function parseArgs(argv: ReadonlyArray<string>): ParsedFlags {
  const positionals: string[] = [];
  let spec: string | null = null;
  let prompt: string | null = null;
  let ship: string | null = null;
  let transcript: string | null = null;
  let project: string | null = null;
  let out: string | null = null;
  let db: string | null = null;
  let runtimeProof: string | null = null;
  let toolFilter: string | null = null;
  let repoFilter: string | null = null;
  let query: string | null = null;
  let includeArchived = false;
  let json = false;
  let distillFresh = false;
  let ephemeral = false;
  let dogfoodMode: DogfoodMode = "auto";
  let requireSeeds = false;
  let ndjson = process.env.FRACTAL_STREAM_NDJSON === "1";
  let full = false;
  let version = false;
  let help = false;

  const takeVal = (flag: string, i: number): string => {
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("-")) {
      throw new Error(`FASB_INVALID_ARGS: flag '${flag}' requires a non-flag value`);
    }
    return next;
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "-h" || arg === "--help") {
      help = true;
    } else if (arg === "-v" || arg === "--version") {
      version = true;
    } else if (arg === "--json") {
      json = true;
    } else if (arg === "--distill-fresh" || arg === "--no-cache") {
      distillFresh = true;
    } else if (arg === "--ephemeral") {
      ephemeral = true;
    } else if (arg === "--include-archived") {
      includeArchived = true;
    } else if (arg === "--tool") {
      toolFilter = takeVal(arg, i++);
    } else if (arg.startsWith("--tool=")) {
      toolFilter = arg.slice("--tool=".length);
    } else if (arg === "--repo") {
      repoFilter = takeVal(arg, i++);
    } else if (arg.startsWith("--repo=")) {
      repoFilter = arg.slice("--repo=".length);
    } else if (arg === "--query") {
      query = takeVal(arg, i++);
    } else if (arg.startsWith("--query=")) {
      query = arg.slice("--query=".length);
    } else if (arg === "--ndjson") {
      ndjson = true;
    } else if (arg === "--require-dogfood") {
      dogfoodMode = "require";
    } else if (arg === "--require-seeds") {
      requireSeeds = true;
    } else if (arg === "--static-triage") {
      dogfoodMode = "static-triage";
    } else if (arg === "--dogfood-mode") {
      dogfoodMode = parseDogfoodMode(takeVal(arg, i++));
    } else if (arg.startsWith("--dogfood-mode=")) {
      dogfoodMode = parseDogfoodMode(arg.slice("--dogfood-mode=".length));
    } else if (arg === "--runtime-proof") {
      runtimeProof = takeVal(arg, i++);
    } else if (arg.startsWith("--runtime-proof=")) {
      runtimeProof = arg.slice("--runtime-proof=".length);
    } else if (arg === "--full" || arg === "--thorough") {
      full = true;
    } else if (arg === "--spec") {
      spec = takeVal(arg, i++);
    } else if (arg === "--prompt") {
      prompt = takeVal(arg, i++);
    } else if (arg === "--ship") {
      ship = takeVal(arg, i++);
    } else if (arg === "--transcript") {
      transcript = takeVal(arg, i++);
    } else if (arg === "--project") {
      project = takeVal(arg, i++);
    } else if (arg === "--out") {
      out = takeVal(arg, i++);
    } else if (arg === "--db") {
      db = takeVal(arg, i++);
    } else if (arg.startsWith("--spec=")) {
      spec = arg.slice("--spec=".length);
    } else if (arg.startsWith("--prompt=")) {
      prompt = arg.slice("--prompt=".length);
    } else if (arg.startsWith("--ship=")) {
      ship = arg.slice("--ship=".length);
    } else if (arg.startsWith("--transcript=")) {
      transcript = arg.slice("--transcript=".length);
    } else if (arg.startsWith("--project=")) {
      project = arg.slice("--project=".length);
    } else if (arg.startsWith("--out=")) {
      out = arg.slice("--out=".length);
    } else if (arg.startsWith("--db=")) {
      db = arg.slice("--db=".length);
    } else if (arg.startsWith("-")) {
      throw new Error(`FASB_UNKNOWN_FLAG: ${arg}`);
    } else {
      positionals.push(arg);
    }
  }

  return {
    positionals,
    spec,
    prompt,
    ship,
    transcript,
    project,
    out,
    db,
    runtimeProof,
    toolFilter,
    repoFilter,
    query,
    includeArchived,
    json,
    distillFresh,
    ephemeral,
    dogfoodMode,
    requireSeeds,
    ndjson,
    full,
    version,
    help,
  };
}

function validateDistilledMpseCards(
  mpseCardTexts: ReadonlyArray<string>,
  mpseCardPaths: ReadonlyArray<string>,
): string {
  if (mpseCardTexts.length === 0 || mpseCardPaths.length === 0) {
    throw new Stage0DistillError("Stage-0 produced 0 MPSE cards before Stage-1 SOPK triage");
  }
  const validTexts: string[] = [];
  for (let i = 0; i < mpseCardTexts.length; i++) {
    const cardText = mpseCardTexts[i] ?? "";
    const cardPath = mpseCardPaths[i] ?? `BUILD-MPSE-${String(i + 1).padStart(2, "0")}.md`;
    if (!cardText.trim()) {
      throw new Stage0DistillError(`Empty MPSE card before Stage-1 SOPK triage: ${cardPath}`);
    }
    const validation = validateMpseCardFile(cardPath);
    if (!validation.passed) {
      throw new Stage0DistillError(
        `MPSE card ${cardPath} failed validateMpseCardFile before Stage-1: ${validation.errors.join("; ")}`,
      );
    }
    validTexts.push(cardText);
  }
  if (validTexts.length === 0) {
    throw new Stage0DistillError("Stage-0 produced 0 valid MPSE cards before Stage-1 SOPK triage");
  }
  return validTexts.join("\n\n---\n\n");
}

function defaultOutDir(prefix: string, targetPath: string): string {
  const slug = Path.basename(Path.resolve(targetPath)).replace(/[^a-zA-Z0-9._-]+/g, "_") || "repo";
  return Path.join(Os.tmpdir(), `${prefix}_${slug}_${process.pid}`);
}

async function preflightSystemOneConnectivity(systemOneUrl?: string): Promise<void> {
  const endpoint = systemOneUrl || process.env.AGY_SYSTEMONE_URL || DEFAULT_SYSTEMONE_URL;
  let healthUrl: string;
  try {
    healthUrl = new URL("/health", endpoint).toString();
  } catch (err) {
    throw new Error(`FASB_SYSTEMONE_UNAVAILABLE: invalid System One URL '${endpoint}': ${String(err)}`);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3_000);
  try {
    const resp = await fetch(healthUrl, { method: "GET", signal: controller.signal });
    if (!resp.ok) {
      throw new Error(`FASB_SYSTEMONE_UNAVAILABLE: health probe HTTP_${resp.status} at ${healthUrl}`);
    }
    const data = (await resp.json()) as Record<string, unknown>;
    if (data && data["ok"] === false) {
      throw new Error(`FASB_SYSTEMONE_UNAVAILABLE: health probe reported ok=false at ${healthUrl}`);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.startsWith("FASB_SYSTEMONE_UNAVAILABLE")) throw err;
    throw new Error(`FASB_SYSTEMONE_UNAVAILABLE: unreachable at ${endpoint} (${msg})`);
  } finally {
    clearTimeout(timer);
  }
}

async function cmdAudit(flags: ParsedFlags, stream: StreamEmitter): Promise<number> {
  const targetRaw = flags.positionals[1];
  if (!targetRaw) {
    throw new Error("FASB_INVALID_ARGS: `fasb audit <target>` requires a target path");
  }

  const targetDir = Path.resolve(process.cwd(), targetRaw);
  const specPath = flags.spec ? Path.resolve(process.cwd(), flags.spec) : null;
  const promptPath = flags.prompt ? Path.resolve(process.cwd(), flags.prompt) : null;
  const shipPath = flags.ship ? Path.resolve(process.cwd(), flags.ship) : null;
  const transcriptPath = flags.transcript ? Path.resolve(process.cwd(), flags.transcript) : null;
  const runtimeProofPath = flags.runtimeProof ? Path.resolve(process.cwd(), flags.runtimeProof) : null;
  const outDir = flags.out
    ? Path.resolve(process.cwd(), flags.out)
    : defaultOutDir("fasb_audit", targetDir);

  Fs.mkdirSync(outDir, { recursive: true });
  stream.startHeartbeat();

  // L0 substrate checks (fail closed on :8090 BEFORE ripwire/graphify/ACP so dead :8090 exits in <1s)
  stream.progress("stage0_init", { targetDir, dogfoodMode: flags.dogfoodMode });
  await preflightSystemOneConnectivity();
  ensureRgBinary();
  const ripwire = runRipwireMap(targetDir, 60);
  const graph = runGraphifyAnalysis(targetDir);
  const transcript = await analyzeTranscriptJsonl(transcriptPath);
  const semantica = loadBrainSemanticaSubstrate(flags.project, { allowMissingProjectDir: true });
  const semanticaDigest = formatSemanticaSealedLawsDigest(semantica);

  const repoSlug = Path.basename(targetDir) || "repo";
  const acpPool = new AcpShardSessionPool({
    cwd: targetDir,
    repoRoot: targetDir,
    projectSlug: flags.project ?? undefined,
    model: resolveAetherModel(undefined, "fasb"),
    tool: "fasb",
    ephemeral: flags.ephemeral,
    tags: ["fasb", "audit", repoSlug, ...(flags.project ? [flags.project] : [])],
  });
  let releaseSummary = `fasb audit incomplete target=${repoSlug}`;

  try {
    // Stage 0: Persistent ACP Mode-A MPSE + J_in[] + 100% AST Repo Census (Merkle-cached unless --distill-fresh)
    stream.progress("stage0_ast_census", { filesScanned: graph.filesScanned });
    const stage0 = await runStage0Distiller({
      targetDir,
      outDir,
      specPath,
      promptPath,
      shipPath,
      transcriptPath,
      distillFresh: flags.distillFresh,
      graph,
      ripwire,
      acpPool,
      semanticaDigest,
    });

    // AP-3 Gate: Validate distilled M_spec BEFORE Stage-1 posts to :8090
    const combinedMpseText = validateDistilledMpseCards(stage0.mpseCardTexts, stage0.mpseCardPaths);

    // Stage 1: Batched :8090 SOPK Pre-Filter conditioned on M_spec (fail closed)
    stream.progress("stage1_sopk", {
      cards: stage0.stage0Cards.length,
      coveredFiles: stage0.astCensus.coveredFiles,
      totalProdFiles: stage0.astCensus.totalProdFiles,
    });
    const sopkRes = await runStage1SopkFilter(stage0.stage0Cards, {
      tool: "fasb",
      contextSummary: `target=${targetDir} files=${graph.filesScanned} astCovered=${stage0.astCensus.coveredFiles}/${stage0.astCensus.totalProdFiles} nodes=${graph.nodes.length} edges=${graph.edges.length} cycleDetected=${graph.cycleDetected}`,
      mpseCardText: combinedMpseText,
    });

    if (!sopkRes.ok) {
      const errPayload = {
        ok: false,
        tool: "fasb",
        status: "SHIP_BLOCKED",
        errorCode: sopkRes.code,
        error: sopkRes.error,
        exitCode: 2,
      };
      await stream.error(errPayload);
      await Bun.write(Bun.stderr, `${sopkRes.code}: ${sopkRes.error}\n`);
      return 2;
    }

    writeReconciledStage0CardsPostSopk(stage0.mpseCardsDir, sopkRes.triaged);

    // Stage 2: Thanatos Kernel + AST+:8090 Semantic Arch Gate
    stream.progress("stage2_thanatos", {
      coveredFiles: stage0.astCensus.coveredFiles,
      astCandidates: stage0.astCensus.candidates.length,
    });
    const stage2 = await Effect.runPromise(
      runStage2ThanatosKernel({
        targetDir,
        outDir,
        specPath,
        graph,
        ripwire,
        stage0Cards: sopkRes.triaged,
        transcript,
        acpPool,
        mpseCardText: combinedMpseText,
        specText: stage0.specText,
        astCensus: stage0.astCensus,
        promptText: stage0.promptText,
        shipText: stage0.shipText,
        semanticaDigest,
        fullScan: flags.full,
        stage0CacheHit: stage0.stage0Merkle.cacheStatus === "HIT",
        merkleSha: stage0.stage0Merkle.inputMerkleSha256,
      }),
    );

    // Evaluate L2 E2E Dogfood Proof Plane
    const claimedProd = detectClaimedProdGrade({
      shipText: stage0.shipText,
      promptText: stage0.promptText,
    });
    const dogfoodVerdict = evaluateDogfoodProofPlane({
      targetDir,
      runtimeProofPath,
      mode: flags.dogfoodMode,
      claimedProd,
    });

    const baseTelemetry = createEmptyTelemetryCounters();
    const telemetry: RuntimeTelemetryCounters = {
      ...baseTelemetry,
      acpSessionsOpened: stage2.acpSessionsOpened,
      acpShardsProcessed: stage2.acpShardsProcessed,
      acpStage0DistillTurns: stage2.acpStage0DistillTurns,
      acpStage2ShardReviewTurns: stage2.acpStage2ShardReviewTurns,
      acpPersistentSessionReuses: stage2.acpPersistentSessionReuses,
      acpSessionIds: stage2.acpSessionIds,
      stage0SessionId: stage2.stage0SessionId,
      stage2SessionIds: stage2.stage2SessionIds,
      sopk8090Calls: sopkRes.callCount + stage2.semantic8090CallsAdded + (transcript.systemOneCalls ?? 0),
      ripwireCalls: ripwire.callsMade + stage2.ripwireCallsAdded,
      graphifyNodes: graph.nodes.length,
      arsumbrisCardsLoaded: stage0.arsumbrisCardsLoaded,
      semanticaDecisionsLoaded: semantica.decisionsLoaded,
      rgVerifications: stage2.rgVerificationsAdded,
      facDagCalls: graph.facDagCalls,
      escalateCellsFired: stage2.escalateCellsFired,
    };

    // Stage 3: Honest 6-Axis FCP Pipeline + Pass-2 5-Artifact Enrichment
    stream.progress("stage3_fcp", {
      dogfoodStatus: dogfoodVerdict.status,
      dogfoodHardVeto: dogfoodVerdict.hardVeto,
      verifiedBugs: stage2.verifiedBugs.length,
    });
    const receipt = await runStage3FcpEngine({
      targetDir,
      outDir,
      sqliteDbPath: flags.db ? Path.resolve(process.cwd(), flags.db) : null,
      specPath,
      promptPath,
      shipPath,
      transcriptPath,
      projectSlug: flags.project,
      graph,
      mpseCardsDir: stage0.mpseCardsDir,
      mpseCardPaths: stage0.mpseCardPaths,
      stage0Cards: sopkRes.triaged,
      stage2,
      transcript,
      telemetry,
      acpPool,
      ripwire,
      astCensusSummary: stage0.astCensus.summary,
      dogfoodVerdict,
      stage0Merkle: stage0.stage0Merkle,
    });

    // CHOKEPOINT 3: Pre-stdout / pre-exit full output-gate serialization firewall check
    verifyOutputBundleBeforeExit({
      outDir,
      tool: "fasb",
      expectedBugs: receipt.atomicBugs,
      requirePass2: true,
      graphFilename: "graphify_bugs.json",
      requireTriagedStage0: true,
    });

    const ext = receipt as AuditRunReceipt & {
      namedVetoes?: ReadonlyArray<string>;
    };
    const acpPoolSnap = acpPool.getTelemetrySnapshot();
    releaseSummary = `fasb audit status=${receipt.verdict.status} bugs=${receipt.verdict.atomicBugCount} cache=${stage0.stage0Merkle.cacheStatus} merkle=${stage0.stage0Merkle.inputMerkleSha256.slice(0, 12)}`;
    const summary = {
      ok: receipt.exitCode === 0,
      tool: receipt.tool,
      version: readPackageVersion(),
      status: receipt.verdict.status,
      exitCode: receipt.exitCode,
      matrixScore: receipt.verdict.matrixScore,
      hardVetoes: receipt.verdict.hardVetoes,
      namedVetoes: ext.namedVetoes ?? [],
      coveredFiles: stage0.astCensus.coveredFiles,
      totalProdFiles: stage0.astCensus.totalProdFiles,
      dogfoodProof: dogfoodVerdict,
      stage0Merkle: stage0.stage0Merkle,
      effortTiering: stage2.effortTiering,
      persistentAcp: {
        ephemeral: flags.ephemeral,
        warmHits: acpPoolSnap.warmHits,
        dbResumes: acpPoolSnap.dbResumes,
        rehydratedAfterPrune: acpPoolSnap.rehydratedAfterPrune,
        lifecycles: acpPoolSnap.lifecycles,
        agentKeys: acpPoolSnap.agentKeys,
      },
      atomicBugCount: receipt.verdict.atomicBugCount,
      bmtcaTopArchetype: receipt.verdict.bmtcaTopArchetype,
      bmtcaMaxRisk: receipt.verdict.bmtcaMaxRisk,
      activePlanes: receipt.verdict.activePlanes,
      validMask: receipt.verdict.validMask,
      outDir,
      receiptPath: Path.join(outDir, "audit_receipt.json"),
      telemetry: receipt.manifest.telemetry,
    };

    await stream.result(summary);
    return receipt.exitCode;
  } finally {
    stream.stop();
    await acpPool.releaseAll(releaseSummary);
  }
}

async function cmdTriage(flags: ParsedFlags, stream: StreamEmitter): Promise<number> {
  const targetRaw = flags.positionals[1];
  if (!targetRaw) {
    throw new Error("FASB_INVALID_ARGS: `fasb triage <target>` requires a target path");
  }
  const targetDir = Path.resolve(process.cwd(), targetRaw);
  const specPath = flags.spec ? Path.resolve(process.cwd(), flags.spec) : null;
  const promptPath = flags.prompt ? Path.resolve(process.cwd(), flags.prompt) : null;
  const shipPath = flags.ship ? Path.resolve(process.cwd(), flags.ship) : null;
  const outDir = flags.out
    ? Path.resolve(process.cwd(), flags.out)
    : defaultOutDir("fasb_triage", targetDir);

  Fs.mkdirSync(outDir, { recursive: true });
  stream.startHeartbeat();
  await preflightSystemOneConnectivity();
  ensureRgBinary();
  const ripwire = runRipwireMap(targetDir, 60);
  const graph = runGraphifyAnalysis(targetDir);
  const semantica = loadBrainSemanticaSubstrate(flags.project, { allowMissingProjectDir: true });
  const semanticaDigest = formatSemanticaSealedLawsDigest(semantica);

  const repoSlug = Path.basename(targetDir) || "repo";
  const acpPool = new AcpShardSessionPool({
    cwd: targetDir,
    repoRoot: targetDir,
    projectSlug: flags.project ?? undefined,
    model: resolveAetherModel(undefined, "fasb"),
    tool: "fasb",
    ephemeral: flags.ephemeral,
    tags: ["fasb", "triage", repoSlug, ...(flags.project ? [flags.project] : [])],
  });
  let releaseSummary = `fasb triage incomplete target=${repoSlug}`;
  let released = false;

  try {
    stream.progress("stage0_distill", { filesScanned: graph.filesScanned });
    const stage0 = await runStage0Distiller({
      targetDir,
      outDir,
      specPath,
      promptPath,
      shipPath,
      distillFresh: flags.distillFresh,
      graph,
      ripwire,
      acpPool,
      semanticaDigest,
    });

    const combinedMpseText = validateDistilledMpseCards(stage0.mpseCardTexts, stage0.mpseCardPaths);

    stream.progress("stage1_sopk", {
      cards: stage0.stage0Cards.length,
      coveredFiles: stage0.astCensus.coveredFiles,
      totalProdFiles: stage0.astCensus.totalProdFiles,
    });
    const sopkRes = await runStage1SopkFilter(stage0.stage0Cards, {
      tool: "fasb",
      contextSummary: `triage target=${targetDir} files=${graph.filesScanned} astCovered=${stage0.astCensus.coveredFiles}/${stage0.astCensus.totalProdFiles} nodes=${graph.nodes.length}`,
      mpseCardText: combinedMpseText,
    });

    if (!sopkRes.ok) {
      await stream.error({ ok: false, errorCode: sopkRes.code, error: sopkRes.error, exitCode: 2 });
      await Bun.write(Bun.stderr, `${sopkRes.code}: ${sopkRes.error}\n`);
      return 2;
    }

    writeReconciledStage0CardsPostSopk(stage0.mpseCardsDir, sopkRes.triaged);

    const redFlagCount = sopkRes.triaged.filter((c) => c.triageLane === "RED_FLAG").length;
    const warningCount = sopkRes.triaged.filter((c) => c.triageLane === "WARNING").length;
    const cleanCount = sopkRes.triaged.filter((c) => c.triageLane === "CLEAN").length;

    releaseSummary = `fasb triage status=${redFlagCount === 0 ? "CLEAN" : "FASB_TRIAGE_FAILED"} red=${redFlagCount} warn=${warningCount} clean=${cleanCount} cache=${stage0.stage0Merkle.cacheStatus}`;
    await acpPool.releaseAll(releaseSummary);
    released = true;
    const outPayload = {
      ok: redFlagCount === 0,
      status: redFlagCount === 0 ? "CLEAN" : "FASB_TRIAGE_FAILED",
      hasWarnings: warningCount > 0,
      triageDetail:
        redFlagCount > 0
          ? "RED_FLAG_BLOCKED"
          : warningCount > 0
            ? "CLEAN_WITH_WARNINGS"
            : "CLEAN",
      tool: "fasb",
      version: readPackageVersion(),
      verb: "triage",
      targetPath: targetDir,
      outDir,
      mpseCardsDir: stage0.mpseCardsDir,
      coveredFiles: stage0.astCensus.coveredFiles,
      totalProdFiles: stage0.astCensus.totalProdFiles,
      sopk8090Calls: sopkRes.callCount,
      stage0Merkle: stage0.stage0Merkle,
      acpTelemetry: acpPool.getTelemetrySnapshot(),
      counts: {
        total: sopkRes.triaged.length,
        RED_FLAG: redFlagCount,
        WARNING: warningCount,
        CLEAN: cleanCount,
      },
      cards: sopkRes.triaged,
    };
    atomicWriteFileChecked(
      Path.join(outDir, "triage_summary.json"),
      `${JSON.stringify(outPayload, null, 2)}\n`,
    );
    await stream.result(outPayload);
    return redFlagCount === 0 ? 0 : 2;
  } finally {
    stream.stop();
    if (!released) {
      await acpPool.releaseAll(releaseSummary);
    }
  }
}

async function cmdSessions(flags: ParsedFlags): Promise<number> {
  const action = (flags.positionals[1] ?? "list").trim().toLowerCase();
  const filters = {
    projectSlug: flags.project ?? undefined,
    tool: flags.toolFilter ?? undefined,
    repoSlug: flags.repoFilter ?? undefined,
    includeArchived: flags.includeArchived,
  };
  const emit = async (payload: Record<string, unknown>, humanLine: string): Promise<void> => {
    if (flags.json) {
      await Bun.write(Bun.stdout, `${JSON.stringify(payload, null, 2)}\n`);
    } else {
      await Bun.write(Bun.stdout, `${humanLine}\n`);
    }
  };

  if (action === "list") {
    const sessions = await listPersistentAgents(filters);
    const lines = sessions.map(
      (s) => `${s.status}\t${s.agent_key}\t${s.session_id}\tturns=${s.turn_count}\t${s.semantic_title}`,
    );
    await emit(
      { ok: true, tool: "fasb", action: "list", count: sessions.length, sessions },
      lines.length > 0 ? lines.join("\n") : "(0 persistent sessions)",
    );
    return 0;
  }
  if (action === "search") {
    const q = (flags.query ?? flags.positionals[2] ?? "").trim();
    if (!q) {
      throw new Error("FASB_INVALID_ARGS: `fasb sessions search` requires --query <text> or positional query");
    }
    const sessions = await searchPersistentAgents(q, filters);
    const lines = sessions.map(
      (s) => `${s.status}\t${s.agent_key}\t${s.session_id}\tturns=${s.turn_count}\t${s.semantic_title}`,
    );
    await emit(
      { ok: true, tool: "fasb", action: "search", query: q, count: sessions.length, sessions },
      lines.length > 0 ? lines.join("\n") : `(0 matching sessions for '${q}')`,
    );
    return 0;
  }
  if (action === "show") {
    const key = (flags.positionals[2] ?? "").trim();
    if (!key) {
      throw new Error("FASB_INVALID_ARGS: `fasb sessions show <agentKey|sessionId>` requires an identifier");
    }
    const session = await getPersistentAgent(key);
    if (!session) {
      await emit(
        { ok: false, tool: "fasb", action: "show", errorCode: "SESSION_NOT_FOUND", key },
        `SESSION_NOT_FOUND: ${key}`,
      );
      return 2;
    }
    await emit(
      { ok: true, tool: "fasb", action: "show", session },
      JSON.stringify(session, null, 2),
    );
    return 0;
  }
  if (action === "park") {
    const key = (flags.positionals[2] ?? "").trim();
    if (!key) {
      throw new Error("FASB_INVALID_ARGS: `fasb sessions park <agentKey|sessionId>` requires an identifier");
    }
    const session = await getPersistentAgent(key);
    if (!session) {
      await emit(
        { ok: false, tool: "fasb", action: "park", errorCode: "SESSION_NOT_FOUND", key },
        `SESSION_NOT_FOUND: ${key}`,
      );
      return 2;
    }
    const parked = await new WarmBrokerClient().parkAgent({
      agentKey: session.agent_key,
      closeProcess: true,
    });
    await emit(
      { ok: true, tool: "fasb", action: "park", agentKey: session.agent_key, sessionId: session.session_id, status: parked.status },
      `PARKED\t${session.agent_key}\t${session.session_id}\tstatus=${parked.status}`,
    );
    return 0;
  }
  if (action === "archive") {
    const key = (flags.positionals[2] ?? "").trim();
    if (!key) {
      throw new Error("FASB_INVALID_ARGS: `fasb sessions archive <agentKey|sessionId>` requires an identifier");
    }
    const session = await getPersistentAgent(key);
    if (!session) {
      await emit(
        { ok: false, tool: "fasb", action: "archive", errorCode: "SESSION_NOT_FOUND", key },
        `SESSION_NOT_FOUND: ${key}`,
      );
      return 2;
    }
    await new WarmBrokerClient().parkAgent({
      agentKey: session.agent_key,
      closeProcess: true,
    });
    const archived = await new AcpAgentRegistry().archiveAgent(session.agent_key);
    await emit(
      { ok: true, tool: "fasb", action: "archive", agentKey: session.agent_key, sessionId: session.session_id, status: archived?.status ?? "ARCHIVED" },
      `ARCHIVED\t${session.agent_key}\t${session.session_id}`,
    );
    return 0;
  }
  throw new Error(
    `FASB_INVALID_ARGS: unknown sessions action '${action}' (expected list|search|show|park|archive)`,
  );
}

async function cmdBlast(flags: ParsedFlags): Promise<number> {
  const auditDirRaw = flags.positionals[1];
  if (!auditDirRaw) {
    throw new Error("FASB_INVALID_ARGS: `fasb blast <audit-dir>` requires an audit directory");
  }
  const auditDir = Path.resolve(process.cwd(), auditDirRaw);
  const graphPath = Path.join(auditDir, "graphify_bugs.json");
  if (!Fs.existsSync(graphPath)) {
    throw new Error(`FASB_BLAST_FAILED: missing ${graphPath}`);
  }
  const graphJson = JSON.parse(Fs.readFileSync(graphPath, "utf-8")) as {
    nodes?: unknown;
    edges?: unknown;
    bugAnnotations?: Array<{ bugId: string; node: string; category: string }>;
    cycleNodes?: string[];
  };
  if (!Array.isArray(graphJson.nodes) || !Array.isArray(graphJson.edges)) {
    throw new Error(
      `FASB_BLAST_FAILED: malformed ${graphPath} (missing required nodes[] and edges[] arrays)`,
    );
  }
  const nodes = graphJson.nodes as string[];
  const edges = graphJson.edges as Array<{
    source: string;
    target: string;
    line: number;
    importSpec: string;
    kind: string;
  }>;

  const seeds = new Set<string>();
  for (const ann of graphJson.bugAnnotations ?? []) {
    if (ann.node) seeds.add(ann.node);
  }
  for (const cn of graphJson.cycleNodes ?? []) {
    seeds.add(cn);
  }

  const perSeed = [...seeds].sort().map((seed) => ({
    seed,
    ...bfsBlastHops(nodes, edges, [seed]),
  }));

  const aggregate = bfsBlastHops(nodes, edges, [...seeds]);
  const maxPerSeedImpacted = perSeed.reduce((acc, s) => Math.max(acc, s.totalImpacted), 0);
  const exercisedGraphPropagation =
    perSeed.length > 0 && (aggregate.totalImpacted > 0 || maxPerSeedImpacted > 0);
  const emptySeedWarning =
    perSeed.length === 0
      ? "FASB_BLAST_EMPTY_SEEDS: 0 bug/cycle seeds traversed (BFS did not exercise graph propagation)"
      : null;
  const blockedByEmptySeeds = flags.requireSeeds && !exercisedGraphPropagation;
  const blastPayload = {
    ok: !blockedByEmptySeeds,
    ...(blockedByEmptySeeds ? { errorCode: "FASB_BLAST_EMPTY_SEEDS" } : {}),
    auditDir,
    seedCount: perSeed.length,
    exercisedGraphPropagation,
    ...(emptySeedWarning ? { emptySeedWarning } : {}),
    aggregate,
    perSeed,
  };
  await Bun.write(Bun.stdout, `${JSON.stringify(blastPayload, null, 2)}\n`);
  if (blockedByEmptySeeds) {
    await Bun.write(
      Bun.stderr,
      `FASB_BLAST_EMPTY_SEEDS: --require-seeds failed (seedCount=${perSeed.length}, totalImpacted=${aggregate.totalImpacted})\n`,
    );
    return 2;
  }
  return 0;
}

async function cmdInspect(flags: ParsedFlags): Promise<number> {
  const auditDirRaw = flags.positionals[1];
  if (!auditDirRaw) {
    throw new Error("FASB_INVALID_ARGS: `fasb inspect <audit-dir>` requires an audit directory");
  }
  const auditDir = Path.resolve(process.cwd(), auditDirRaw);
  const receiptPath = Path.join(auditDir, "audit_receipt.json");
  if (!Fs.existsSync(receiptPath)) {
    throw new Error(`FASB_INSPECT_FAILED: missing ${receiptPath}`);
  }
  const receipt = JSON.parse(Fs.readFileSync(receiptPath, "utf-8")) as AuditRunReceipt;
  const dbPath = Path.join(auditDir, "aether_runs.sqlite");
  const openFindings = Fs.existsSync(dbPath)
    ? await listOpenFindings(dbPath, { targetPath: receipt.targetPath })
    : [];
  const recentRuns = Fs.existsSync(dbPath) ? await listAetherRuns(dbPath, 5) : [];
  await Bun.write(
    Bun.stdout,
    `${JSON.stringify(
      {
        ok: receipt.exitCode === 0,
        tool: receipt.tool,
        version: readPackageVersion(),
        targetPath: receipt.targetPath,
        exitCode: receipt.exitCode,
        verdict: receipt.verdict,
        manifest: receipt.manifest,
        openScopeFindingsCount: openFindings.length,
        recentRunsCount: recentRuns.length,
        bugs: receipt.atomicBugs.map((b) => ({
          bugId: b.bugId,
          slug: b.slug,
          severity: b.severity,
          category: b.category,
          filePath: b.filePath,
          lineStart: b.lineStart,
          lineEnd: b.lineEnd,
          notes: b.notes,
          jeslCardPath: b.jeslCardPath,
          companionMdPath: b.companionMdPath,
          pass2_fcp_enrichment: b.pass2_fcp_enrichment ?? null,
          pass2FacArchetype: b.pass2FacArchetype,
          pass2RiskProb: b.pass2RiskProb,
        })),
      },
      null,
      2,
    )}\n`,
  );
  return receipt.verdict.status === "FRACTAL_VERIFIED" && receipt.exitCode === 0 ? 0 : 2;
}

async function main(): Promise<number> {
  const argv = process.argv.slice(2);
  if (argv.length === 0) {
    printHelp();
    return 0;
  }

  const flags = parseArgs(argv);
  if (flags.version) {
    process.stdout.write(`${readPackageVersion()}\n`);
    return 0;
  }
  if (flags.help) {
    printHelp();
    return 0;
  }

  const stream = new StreamEmitter(flags.ndjson);
  const verb = flags.positionals[0];
  switch (verb) {
    case "audit":
      return await cmdAudit(flags, stream);
    case "triage":
      return await cmdTriage(flags, stream);
    case "sessions":
      return await cmdSessions(flags);
    case "blast":
      return await cmdBlast(flags);
    case "inspect":
    case "report":
      return await cmdInspect(flags);
    default:
      throw new Error(`FASB_UNKNOWN_VERB: ${String(verb)}. Run \`fasb --help\`.`);
  }
}

main()
  .then((code) => {
    process.exit(code);
  })
  .catch(async (err) => {
    const message = err instanceof Error ? err.message : String(err);
    const codeMatch = message.match(/\b((?:FASB|JESL|YAML|AST|E2E|ARCH)_[A-Z0-9_]+)\b/);
    const errorCode =
      err instanceof JeslOutputGateError
        ? err.code
        : err instanceof Stage0DistillError
          ? err.code
          : codeMatch?.[1] ?? "FASB_RUNTIME_FAIL";
    const errObj = {
      ok: false,
      tool: "fasb",
      version: readPackageVersion(),
      status: "SHIP_BLOCKED",
      errorCode,
      error: message,
      exitCode: 2,
    };
    try {
      if (process.argv.includes("--ndjson") || process.env.FRACTAL_STREAM_NDJSON === "1") {
        await Bun.write(
          Bun.stdout,
          encodeFractalStreamEvent(makeFractalStreamEvent("error", "fatal", errObj)),
        );
      } else {
        await Bun.write(Bun.stdout, `${JSON.stringify(errObj, null, 2)}\n`);
      }
      await Bun.write(Bun.stderr, `${message}\n`);
    } finally {
      process.exit(2);
    }
  });
