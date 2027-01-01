#!/usr/bin/env bun
/**
 * cli.ts — Ripgrep-Shaped CLI Entrypoint for `fisb` (`audit | triage | drift | seal-check`).
 *
 * Works from ANY foreign working directory (e.g. `/tmp`). Exit codes:
 *   0 = FIC_ALIGNED / CLEAN / GROUNDED
 *   2 = COGNITIVE_VIOLATION / FISB_AU_SUBSTRATE_ZERO / FISB_SYSTEMONE_UNAVAILABLE /
 *       FISB_STAGE0_DISTILL_FAIL / FISB_STAGE2_ACP_FAIL / FISB_FABRICATED_CITATION /
 *       FISB_DRIFT_DETECTED / FISB_SLOP_SEAL_BLOCKED
 *   1 = CLI usage / unexpected internal error
 */

import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Effect } from "effect";
import { createEmptyTelemetryCounters, type Stage0InputCard } from "./contracts";
import { ArsUmbrisSubstrateError, loadArsUmbrisSubstrate } from "./adapters/arsumbris";
import { type RgAdapterTelemetry } from "./adapters/rg";
import {
  SemanticaAdapterError,
  detectSealedConflicts,
  loadSemanticaSubstrate,
  validateSealCandidatesWithSystemOne,
  verifyEvidenceRefsOnDisk,
} from "./adapters/semantica";
import {
  filterSealedConflictsViaSystemOne,
  type SealedConflictCandidate,
} from "./detectors/jesl_mpse_semantic_judge";
import {
  AcpAgentRegistry,
  AcpShardSessionPool,
  HEARTBEAT_INTERVAL_MS,
  JeslOutputGateError,
  WarmBrokerClient,
  encodeFractalStreamEvent,
  getPersistentAgent,
  listPersistentAgents,
  makeFractalStreamEvent,
  parseStrictJsonObjectLine,
  resolveAetherModel,
  runStage1SopkFilter,
  searchPersistentAgents,
  verifyOutputBundleBeforeExit,
} from "@fac/brain-core";

function readPackageVersion(): string {
  const pkgPath = Path.resolve(import.meta.dir, "..", "package.json");
  const pkg = JSON.parse(Fs.readFileSync(pkgPath, "utf-8")) as { version?: string };
  return pkg.version ?? "2.2.0";
}

interface ParsedFlags {
  readonly spec: string | null;
  readonly prompt: string | null;
  readonly ship: string | null;
  readonly transcript: string | null;
  readonly project: string | null;
  readonly out: string | null;
  readonly db: string | null;
  readonly candidate: string | null;
  readonly toolFilter: string | null;
  readonly repoFilter: string | null;
  readonly query: string | null;
  readonly includeArchived: boolean;
  readonly distillFresh: boolean;
  readonly ephemeral: boolean;
  readonly dogfoodProofScore: number | null;
  readonly ndjson: boolean;
  readonly full: boolean;
  readonly json: boolean;
  readonly version: boolean;
  readonly help: boolean;
}

import { MpseBugAppendationError } from "./atomic_derail_emitter";
import { FabricatedCitationError } from "./canon_and_disk_bracket";
import {
  Stage0DistillError,
  SystemOneUnavailableError,
  runStage0AndStage1,
} from "./stage0_claim_distiller";
import { runStage2ThanatosKernelEffect } from "./stage2_thanatos_kernel";
import { runStage3FcpEngineEffect } from "./stage3_fcp_engine";

function parseCliArgs(argv: ReadonlyArray<string>): {
  verb: string;
  positionals: string[];
  flags: ParsedFlags;
} {
  const positionals: string[] = [];
  let spec: string | null = null;
  let prompt: string | null = null;
  let ship: string | null = null;
  let transcript: string | null = null;
  let project: string | null = null;
  let out: string | null = null;
  let db: string | null = null;
  let candidate: string | null = null;
  let toolFilter: string | null = null;
  let repoFilter: string | null = null;
  let query: string | null = null;
  let includeArchived = false;
  let distillFresh = false;
  let ephemeral = false;
  let dogfoodProofScore: number | null = null;
  let ndjson = process.env.FRACTAL_STREAM_NDJSON === "1";
  let full = false;
  let json = false;
  let version = false;
  let help = false;
  const argError = (msg: string): never => {
    throw new Error(`FISB_INVALID_ARGS: ${msg}`);
  };
  const parseProofScore = (raw: string): number => {
    const trimmed = raw.trim();
    if (!trimmed) {
      return argError("--dogfood-proof-score requires a finite number in [0, 1]");
    }
    const n = Number(trimmed);
    if (!Number.isFinite(n) || n < 0 || n > 1) {
      return argError(`--dogfood-proof-score must be a finite number in [0, 1] (got '${raw}')`);
    }
    return n;
  };
  const takeVal = (flag: string, i: number): string => {
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("-")) {
      return argError(`flag '${flag}' requires a non-flag value`);
    }
    return next;
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--help" || arg === "-h") {
      help = true;
    } else if (arg === "--version" || arg === "-v") {
      version = true;
    } else if (arg === "--ndjson") {
      ndjson = true;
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
      toolFilter = arg.slice(7);
    } else if (arg === "--repo") {
      repoFilter = takeVal(arg, i++);
    } else if (arg.startsWith("--repo=")) {
      repoFilter = arg.slice(7);
    } else if (arg === "--query") {
      query = takeVal(arg, i++);
    } else if (arg.startsWith("--query=")) {
      query = arg.slice(8);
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
    } else if (arg === "--candidate") {
      candidate = takeVal(arg, i++);
    } else if (arg === "--dogfood-proof-score") {
      dogfoodProofScore = parseProofScore(takeVal(arg, i++));
    } else if (arg.startsWith("--spec=")) {
      spec = arg.slice(7);
    } else if (arg.startsWith("--prompt=")) {
      prompt = arg.slice(9);
    } else if (arg.startsWith("--ship=")) {
      ship = arg.slice(7);
    } else if (arg.startsWith("--transcript=")) {
      transcript = arg.slice(13);
    } else if (arg.startsWith("--project=")) {
      project = arg.slice(10);
    } else if (arg.startsWith("--out=")) {
      out = arg.slice(6);
    } else if (arg.startsWith("--db=")) {
      db = arg.slice(5);
    } else if (arg.startsWith("--candidate=")) {
      candidate = arg.slice(12);
    } else if (arg.startsWith("--dogfood-proof-score=")) {
      dogfoodProofScore = parseProofScore(arg.slice(22));
    } else if (arg.startsWith("-")) {
      argError(`unknown flag '${arg}'`);
    } else {
      positionals.push(arg);
    }
  }

  const verb = positionals[0] ?? "";
  return {
    verb,
    positionals: positionals.slice(1),
    flags: { spec, prompt, ship, transcript, project, out, db, candidate, toolFilter, repoFilter, query, includeArchived, distillFresh, ephemeral, dogfoodProofScore, ndjson, full, json, version, help },
  };
}

function resolveProbeCwd(target: string): string {
  const resolved = Path.resolve(target);
  if (Fs.existsSync(resolved) && Fs.statSync(resolved).isDirectory()) {
    return resolved;
  }
  return Path.dirname(resolved);
}

function printUsage(): void {
  const ver = readPackageVersion();
  console.log(`fisb v${ver} — Event-Driven Ripgrep-Shaped Fractal Intelligence System Brain CLI

USAGE:
  fisb audit <target> [--spec <file>] [--prompt <file>] [--ship <file-or-dir>] [--transcript <file>] [--project <slug>] [--dogfood-proof-score <0..1>] [--distill-fresh] [--ephemeral] [--out <dir>] [--ndjson] [--full] [--json]
  fisb triage <target> [--spec <file>] [--prompt <file>] [--ship <file-or-dir>] [--transcript <file>] [--project <slug>] [--distill-fresh] [--ephemeral] [--ndjson] [--json]
  fisb sessions <list|search|show|park|archive> [--project <slug>] [--tool <name>] [--repo <slug>] [--query <text>] [--include-archived] [--json]
  fisb drift --project <slug> [--ephemeral] [--json]
  fisb seal-check --project <slug> [--candidate <json-file-or-inline>] [--json]

OPTIONS:
  --distill-fresh, --no-cache  Force fresh Stage-0 ACP distillation (bypass Merkle cache)
  --ephemeral                  Use disposable per-run ACP sessions instead of persistent warm broker
  --ndjson                     Emit FractalStreamEvent.v1 NDJSON stream frames
  -v, --version                Print version (${ver})

EXIT CODES:
  0  FIC_ALIGNED / CLEAN / GROUNDED
  2  COGNITIVE_VIOLATION / FISB_AU_SUBSTRATE_ZERO / FISB_SYSTEMONE_UNAVAILABLE / FISB_STAGE0_DISTILL_FAIL / FISB_STAGE2_ACP_FAIL / FISB_FABRICATED_CITATION / FISB_DRIFT_DETECTED / FISB_SLOP_SEAL_BLOCKED
  1  Usage or unexpected error`);
}

async function handleAudit(target: string, flags: ParsedFlags): Promise<number> {
  const auSubstrate = loadArsUmbrisSubstrate();
  const semanticaSubstrate = loadSemanticaSubstrate(flags.project);
  const telemetry: RgAdapterTelemetry = { rgVerifications: 0, ripwireCalls: 0 };

  const outDir = flags.out
    ? Path.resolve(flags.out)
    : Fs.mkdtempSync(Path.join(Os.tmpdir(), "fisb-audit-"));

  const probeCwd = resolveProbeCwd(target);
  const repoSlug = Path.basename(probeCwd) || "target";
  const acpPool = new AcpShardSessionPool({
    cwd: probeCwd,
    repoRoot: probeCwd,
    projectSlug: flags.project ?? undefined,
    model: resolveAetherModel(undefined, "fisb"),
    tool: "fisb",
    ephemeral: flags.ephemeral,
    tags: ["fisb", "audit", repoSlug, ...(flags.project ? [flags.project] : [])],
  });
  let releaseSummary = `fisb audit incomplete target=${repoSlug}`;
  let ndjsonCursor = 0;
  let currentStage = "stage0_semantic_judge";
  const emitEvent = (type: "heartbeat" | "progress" | "result" | "error", stage: string, payload: Record<string, unknown>) => {
    if (!flags.ndjson) return;
    currentStage = stage;
    ndjsonCursor += 1;
    process.stdout.write(
      encodeFractalStreamEvent(makeFractalStreamEvent(type, stage, payload, ndjsonCursor)),
    );
  };
  const hbTimer = flags.ndjson
    ? setInterval(() => emitEvent("heartbeat", currentStage, { alive: true }), HEARTBEAT_INTERVAL_MS)
    : null;

  try {
    emitEvent("progress", "stage0_semantic_judge", { target: Path.resolve(target) });
    const stage01 = await runStage0AndStage1({
      targetPath: target,
      specPath: flags.spec,
      promptPath: flags.prompt,
      shipPath: flags.ship,
      transcriptPath: flags.transcript,
      distillFresh: flags.distillFresh,
      auSubstrate,
      semanticaSubstrate,
      telemetry,
      acpPool,
      outDir,
    });

    emitEvent("progress", "stage2_thanatos", { triagedCards: stage01.triagedCards.length });
    const stage2And3 = Effect.gen(function* () {
      const pass1 = yield* runStage2ThanatosKernelEffect({
        outDir,
        targetPath: target,
        specPath: flags.spec,
        promptPath: flags.prompt,
        shipPath: flags.ship,
        transcriptPath: flags.transcript,
        projectSlug: flags.project,
        parsed: stage01.parsed,
        triagedCards: stage01.triagedCards,
        triageSummary: stage01.triageSummary,
        mpseCardText: stage01.mpseCardText,
        mpseMetaObj: stage01.mpseMetaObj,
        acpPool,
        auSubstrate,
        semanticaSubstrate,
        telemetry,
        fullScan: flags.full,
        stage0CacheHit: stage01.stage0Merkle.cacheStatus === "HIT",
        merkleSha: stage01.stage0Merkle.inputMerkleSha256,
      });

      return yield* runStage3FcpEngineEffect({
        outDir,
        sqliteDbPath: flags.db ? Path.resolve(flags.db) : null,
        targetPath: target,
        specPath: flags.spec,
        promptPath: flags.prompt,
        shipPath: flags.ship,
        transcriptPath: flags.transcript,
        projectSlug: flags.project,
        hasTranscript: stage01.parsed.hasTranscript,
        stage0Cards: stage01.triagedCards,
        pass1,
        acpPool,
        auSubstrate,
        semanticaSubstrate,
        rgTelemetry: telemetry,
        sopk8090Calls: stage01.sopk8090Calls,
        semanticNamedVetoes: stage01.semanticNamedVetoes,
        dogfoodProofScore: flags.dogfoodProofScore,
        stage0Merkle: stage01.stage0Merkle,
      });
    });

    const res = await Effect.runPromise(stage2And3);
    releaseSummary = `fisb audit status=${res.receipt.verdict.status} bugs=${res.receipt.verdict.atomicBugCount} cache=${stage01.stage0Merkle.cacheStatus} merkle=${stage01.stage0Merkle.inputMerkleSha256.slice(0, 12)}`;

    // CHOKEPOINT 3: Pre-stdout / pre-exit full output-gate serialization firewall check
    verifyOutputBundleBeforeExit({
      outDir,
      tool: "fisb",
      expectedBugs: res.receipt.atomicBugs,
      requirePass2: true,
      graphFilename: "claim_graph.json",
      requireTriagedStage0: true,
    });

    const acpPoolSnap = acpPool.getTelemetrySnapshot();
    if (flags.ndjson) {
      emitEvent("result", "done", {
        ok: res.exitCode === 0,
        tool: "fisb",
        version: readPackageVersion(),
        status: res.receipt.verdict.status,
        exitCode: res.exitCode,
        outDir,
        receiptPath: res.receiptPath,
        stage0Merkle: stage01.stage0Merkle,
        persistentAcp: {
          ephemeral: flags.ephemeral,
          warmHits: acpPoolSnap.warmHits,
          dbResumes: acpPoolSnap.dbResumes,
          rehydratedAfterPrune: acpPoolSnap.rehydratedAfterPrune,
          lifecycles: acpPoolSnap.lifecycles,
          agentKeys: acpPoolSnap.agentKeys,
        },
        verdict: res.receipt.verdict,
      });
    } else if (flags.json) {
      console.log(JSON.stringify(res.receipt, null, 2));
    } else {
      const v = res.receipt.verdict;
      console.log(
        `FISB_AUDIT status=${v.status} exit=${res.exitCode} bugs=${v.atomicBugCount} cache=${stage01.stage0Merkle.cacheStatus} top=${v.bmtcaTopArchetype} risk=${v.bmtcaMaxRisk.toFixed(4)} matrix=${String(v.matrixScore)} vetoes=${JSON.stringify(v.hardVetoes)} out=${outDir}`,
      );
    }
    return res.exitCode;
  } finally {
    if (hbTimer !== null) clearInterval(hbTimer);
    await acpPool.releaseAll(releaseSummary);
  }
}

async function handleTriage(target: string, flags: ParsedFlags): Promise<number> {
  const auSubstrate = loadArsUmbrisSubstrate();
  const semanticaSubstrate = loadSemanticaSubstrate(flags.project);
  const telemetry: RgAdapterTelemetry = { rgVerifications: 0, ripwireCalls: 0 };
  const probeCwd = resolveProbeCwd(target);
  const repoSlug = Path.basename(probeCwd) || "target";
  const acpPool = new AcpShardSessionPool({
    cwd: probeCwd,
    repoRoot: probeCwd,
    projectSlug: flags.project ?? undefined,
    model: resolveAetherModel(undefined, "fisb"),
    tool: "fisb",
    ephemeral: flags.ephemeral,
    tags: ["fisb", "triage", repoSlug, ...(flags.project ? [flags.project] : [])],
  });
  let releaseSummary = `fisb triage incomplete target=${repoSlug}`;
  let ndjsonCursor = 0;
  let currentStage = "stage0_semantic_judge";
  const emitEvent = (
    type: "heartbeat" | "progress" | "result" | "error",
    stage: string,
    payload: Record<string, unknown>,
  ) => {
    if (!flags.ndjson) return;
    currentStage = stage;
    ndjsonCursor += 1;
    process.stdout.write(
      encodeFractalStreamEvent(makeFractalStreamEvent(type, stage, payload, ndjsonCursor)),
    );
  };
  const hbTimer = flags.ndjson
    ? setInterval(() => emitEvent("heartbeat", currentStage, { alive: true }), HEARTBEAT_INTERVAL_MS)
    : null;

  let released = false;
  try {
    emitEvent("progress", "stage0_semantic_judge", { target: Path.resolve(target) });
    const stage01 = await runStage0AndStage1({
      targetPath: target,
      specPath: flags.spec,
      promptPath: flags.prompt,
      shipPath: flags.ship,
      transcriptPath: flags.transcript,
      distillFresh: flags.distillFresh,
      auSubstrate,
      semanticaSubstrate,
      telemetry,
      acpPool,
    });

    const redFlags = stage01.triagedCards.filter((c) => c.triageLane === "RED_FLAG");
    const exitCode =
      stage01.parsed.findings.length > 0 ||
      redFlags.length > 0 ||
      stage01.semanticNamedVetoes.length > 0
        ? 2
        : 0;
    releaseSummary = `fisb triage exit=${exitCode} cache=${stage01.stage0Merkle.cacheStatus} ${stage01.triageSummary}`;
    await acpPool.releaseAll(releaseSummary);
    released = true;

    const triageTelemetry = {
      ...createEmptyTelemetryCounters(),
      arsumbrisCardsLoaded: auSubstrate.cardsLoaded,
      semanticaDecisionsLoaded: semanticaSubstrate.decisionsLoaded,
      sopk8090Calls: stage01.sopk8090Calls,
      rgVerifications: telemetry.rgVerifications,
      ripwireCalls: telemetry.ripwireCalls,
    };

    const payload = {
      schema: "FisbTriageResult.v1",
      tool: "fisb",
      version: readPackageVersion(),
      ok: exitCode === 0,
      target: Path.resolve(target),
      exitCode,
      triageSummary: stage01.triageSummary,
      stage0Merkle: stage01.stage0Merkle,
      acpTelemetry: acpPool.getTelemetrySnapshot(),
      arsumbrisCardsLoaded: triageTelemetry.arsumbrisCardsLoaded,
      semanticaDecisionsLoaded: triageTelemetry.semanticaDecisionsLoaded,
      sopk8090Calls: triageTelemetry.sopk8090Calls,
      semanticJudgeCalls: stage01.semanticJudgeCalls,
      namedVetoes: stage01.semanticNamedVetoes,
      findingsCount: stage01.parsed.findings.length,
      telemetry: triageTelemetry,
      cards: stage01.triagedCards,
    };

    if (flags.ndjson) {
      emitEvent("result", "done", payload);
    } else if (flags.json) {
      console.log(JSON.stringify(payload, null, 2));
    } else {
      console.log(`FISB_TRIAGE exit=${exitCode} cache=${stage01.stage0Merkle.cacheStatus} ${stage01.triageSummary}`);
    }
    return exitCode;
  } finally {
    if (hbTimer !== null) clearInterval(hbTimer);
    if (!released) {
      await acpPool.releaseAll(releaseSummary);
    }
  }
}

function parseDriftAcpJson(rawText: string): {
  ok: true;
  verdict: "CLEAN" | "DRIFT_DETECTED";
  driftFindings: Array<{ decisionId: string; reason: string }>;
} | {
  ok: false;
  error: string;
} {
  const fenceMatch = rawText.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/i);
  const candidate = fenceMatch?.[1] ? fenceMatch[1].trim() : rawText.trim();
  if (!candidate) {
    return { ok: false, error: "Drift ACP response did not contain a JSON object" };
  }
  let rec: Record<string, unknown>;
  try {
    rec = parseStrictJsonObjectLine(candidate);
  } catch (err) {
    return { ok: false, error: `Invalid drift ACP JSON: ${String(err)}` };
  }
  const verdict = String(rec["verdict"] ?? "").trim().toUpperCase();
  if (verdict !== "CLEAN" && verdict !== "DRIFT_DETECTED") {
    return { ok: false, error: `Invalid drift verdict '${verdict}'` };
  }
  const rawList = Array.isArray(rec["driftFindings"]) ? rec["driftFindings"] : [];
  const driftFindings: Array<{ decisionId: string; reason: string }> = [];
  for (const item of rawList) {
    if (item && typeof item === "object") {
      const r = item as Record<string, unknown>;
      const decisionId = String(r["decisionId"] ?? "").trim();
      const reason = String(r["reason"] ?? "").trim();
      if (decisionId && reason) {
        driftFindings.push({ decisionId, reason });
      }
    }
  }
  if (verdict === "CLEAN" && driftFindings.length > 0) {
    return { ok: false, error: "CLEAN verdict must have empty driftFindings array" };
  }
  if (verdict === "DRIFT_DETECTED" && driftFindings.length === 0) {
    return { ok: false, error: "DRIFT_DETECTED verdict requires at least 1 driftFinding" };
  }
  return { ok: true, verdict, driftFindings };
}

async function handleDrift(flags: ParsedFlags): Promise<number> {
  if (!flags.project) {
    console.error("FISB_DRIFT_ERROR: --project <slug> is required");
    return 1;
  }
  let ndjsonCursor = 0;
  let currentStage = "drift_init";
  const emitEvent = (
    type: "heartbeat" | "progress" | "result" | "error",
    stage: string,
    payload: Record<string, unknown>,
  ) => {
    if (!flags.ndjson) return;
    currentStage = stage;
    ndjsonCursor += 1;
    process.stdout.write(
      encodeFractalStreamEvent(makeFractalStreamEvent(type, stage, payload, ndjsonCursor)),
    );
  };
  const hbTimer = flags.ndjson
    ? setInterval(() => emitEvent("heartbeat", currentStage, { alive: true }), HEARTBEAT_INTERVAL_MS)
    : null;
  try {
    emitEvent("progress", "drift_load_substrates", { project: flags.project });
    const auSubstrate = loadArsUmbrisSubstrate();
    const semanticaSubstrate = loadSemanticaSubstrate(flags.project);
    if (!semanticaSubstrate.available) {
      emitEvent("error", "drift_load_substrates", { code: "FISB_SEMANTICA_UNAVAILABLE", project: flags.project });
      console.error(`FISB_SEMANTICA_UNAVAILABLE: Semantica project '${flags.project}' not found`);
      return 2;
    }

  const driftFindings: Array<{ decisionId: string; reason: string }> = [];
  const driftCards: Stage0InputCard[] = [];
  const allById = new Map(semanticaSubstrate.decisions.map((d) => [d.decisionId, d]));

  for (const dec of semanticaSubstrate.decisions) {
    if (dec.overridesTarget) {
      const target = allById.get(dec.overridesTarget);
      if (!target) {
        driftFindings.push({
          decisionId: dec.decisionId,
          reason: `Broken override link: overrides_target '${dec.overridesTarget}' does not exist`,
        });
      } else if (target.overriddenBy && target.overriddenBy !== dec.decisionId) {
        driftFindings.push({
          decisionId: dec.decisionId,
          reason: `Override link mismatch: target '${target.decisionId}' overridden_by '${target.overriddenBy}' != '${dec.decisionId}'`,
        });
      } else if (target.lifecycle === "SEALED" && !target.overriddenBy) {
        driftFindings.push({
          decisionId: dec.decisionId,
          reason: `Unlinked override: target SEALED decision '${target.decisionId}' lacks overridden_by='${dec.decisionId}'`,
        });
      }
    }
    if (dec.overriddenBy) {
      const overrider = allById.get(dec.overriddenBy);
      if (!overrider) {
        driftFindings.push({
          decisionId: dec.decisionId,
          reason: `Broken override link: overridden_by '${dec.overriddenBy}' does not exist`,
        });
      } else if (overrider.overridesTarget !== dec.decisionId) {
        driftFindings.push({
          decisionId: dec.decisionId,
          reason: `Override link mismatch: '${overrider.decisionId}' does not declare overrides_target='${dec.decisionId}'`,
        });
      }
    }
  }

  const driftBaseDirs = [
    process.cwd(),
    ...(semanticaSubstrate.projectDir ? [semanticaSubstrate.projectDir] : []),
  ];
  let rgVerifications = 0;
  const driftSealChecks: SealedConflictCandidate[] = [];

  for (let i = 0; i < semanticaSubstrate.sealedDecisions.length; i++) {
    const dec = semanticaSubstrate.sealedDecisions[i]!;
    if (!dec.invariantExpr.trim() || dec.evidenceRefs.length === 0) {
      driftFindings.push({
        decisionId: dec.decisionId,
        reason: "SEALED decision missing invariant_expr or evidence_refs",
      });
    } else {
      const refCheck = verifyEvidenceRefsOnDisk(dec.evidenceRefs, driftBaseDirs);
      for (const reason of refCheck.reasons) {
        driftFindings.push({
          decisionId: dec.decisionId,
          reason: `FISB_PHANTOM_CLAIM: ${reason}`,
        });
      }
      for (const verifiedFile of refCheck.verifiedFiles) {
        const rgCheck = Bun.spawnSync(["rg", "-c", "-m", "1", ".", verifiedFile], {
          stdout: "ignore",
          stderr: "ignore",
        });
        if (rgCheck.exitCode === 0) {
          rgVerifications++;
        } else {
          driftFindings.push({
            decisionId: dec.decisionId,
            reason: `FISB_PHANTOM_CLAIM: evidence_ref file unreadable or empty under rg: ${verifiedFile}`,
          });
        }
      }
    }
    const conflicts = detectSealedConflicts(semanticaSubstrate, [dec.outcome, dec.reasoning]);
    for (const c of conflicts) {
      if (c.decisionId !== dec.decisionId) {
        driftSealChecks.push({
          sourceDecisionId: dec.decisionId,
          conflict: c,
          contextText: `outcome=${dec.outcome} | reasoning=${dec.reasoning}`,
        });
      }
    }

    driftCards.push({
      schema: "FisbDriftDecisionCard.v1",
      cardId: `D-${String(i + 1).padStart(4, "0")}-${dec.decisionId.slice(0, 8)}`,
      claimSource: `semantica:${dec.decisionId}`,
      targetFiles: dec.evidenceRefs.slice(0, 5),
      claimText: `SEALED [${dec.weightTier}] invariant=(${dec.invariantExpr}) | outcome=${dec.outcome} | reasoning=${dec.reasoning}`.slice(0, 400),
      boundAxioms: ["FIC-AX-01", "FIC-AX-06", "FIC-AX-09"],
      triageLane: "UNTRIAGED",
      sopkProbViolation: null,
    });
  }

  let sealConflictCalls = 0;
  if (driftSealChecks.length > 0) {
    try {
      const adjudicated = await filterSealedConflictsViaSystemOne({
        candidates: driftSealChecks,
      });
      sealConflictCalls += adjudicated.callCount;
      for (const item of adjudicated.kept) {
        driftFindings.push({
          decisionId: item.sourceDecisionId ?? item.conflict.decisionId,
          reason: item.conflict.reason,
        });
      }
    } catch (err) {
      console.error(err instanceof Error ? err.message : String(err));
      return 2;
    }
  }

  // Evaluate ALL real SEALED decision cards against :8090 SOPK (NEVER [] when sealedDecisions > 0)
  const driftMpseContext = auSubstrate.cardList
    .map((c) => `- ${c.id}: ${c.name} — ${c.tldr}`)
    .join("\n") || "FIC-AX-01..12 protective grounding invariants";
  const sopk = await runStage1SopkFilter(driftCards, {
    tool: "fisb",
    contextSummary: `drift project=${flags.project} sealed=${semanticaSubstrate.sealedDecisions.length} au=${auSubstrate.cardsLoaded}`,
    mpseCardText: driftMpseContext,
  });
  if (!sopk.ok) {
    console.error(sopk.code);
    return 2;
  }

  const driftRoot = semanticaSubstrate.projectDir ?? Os.tmpdir();
  const acpPool = new AcpShardSessionPool({
    cwd: driftRoot,
    repoRoot: driftRoot,
    projectSlug: flags.project,
    model: resolveAetherModel(undefined, "fisb"),
    tool: "fisb",
    ephemeral: flags.ephemeral,
    tags: ["fisb", "drift", flags.project],
  });
  let releaseSummary = `fisb drift incomplete project=${flags.project}`;

  try {
    const flaggedSopk = sopk.triaged.filter(
      (c) => c.triageLane === "RED_FLAG" || c.triageLane === "WARNING",
    );
    const axiomsText = auSubstrate.cardList
      .map((c) => `- ${c.id}: ${c.name} — ${c.tldr}`)
      .join("\n");
    const sealedListText = semanticaSubstrate.sealedDecisions
      .map(
        (d) =>
          `- id=${d.decisionId} weight=${d.weightTier} invariant="${d.invariantExpr}" outcome="${d.outcome}" bound=${JSON.stringify(d.boundSymbols)} refs=${JSON.stringify(d.evidenceRefs)}`,
      )
      .join("\n");
    const flaggedText =
      flaggedSopk.length > 0
        ? flaggedSopk
            .map(
              (c) =>
                `- ${c.cardId} (${c.triageLane}, p=${c.sopkProbViolation?.toFixed(4) ?? "null"}): ${c.claimText}`,
            )
            .join("\n")
        : "(0 SOPK WARNING/RED_FLAG decisions; perform holistic pairwise contradiction & FIC-AX alignment check)";

    const driftPrompt = [
      `You are FISB Semantica SEALED Drift Reviewer for project '${flags.project}'.`,
      "Do NOT invoke external tools or shell commands; evaluate ONLY the inline Ars Umbris axioms and SEALED decisions below.",
      "",
      "IMPORTANT RULE ON PROTECTIVE SEALED INVARIANTS:",
      "- SEALED decisions that ban anti-patterns (e.g., 'foo == False', 'bar == 0', 'hard_mask_neg_inf == True') are PROTECTIVE INVARIANTS, NOT drift!",
      "- Flag drift ONLY if: (1) two SEALED decisions genuinely contradict each other, (2) a SEALED decision contradicts Brain-2 FIC-AX-01..12 axioms, or (3) a SEALED decision has an empty/vague/ungrounded invariant.",
      "",
      "=== BRAIN-2 ARS UMBRIS FIC-AX-01..12 ===",
      axiomsText,
      "",
      "=== ALL SEALED DECISIONS ===",
      sealedListText || "(none)",
      "",
      "=== STAGE-1 :8090 SOPK FLAGGED DECISIONS ===",
      flaggedText,
      "",
      "Return STRICT JSON inside a single ```json ... ``` block:",
      "```json",
      '{ "verdict": "CLEAN" | "DRIFT_DETECTED", "driftFindings": [ { "decisionId": "<exact decisionId>", "reason": "<concrete contradiction or axiom breach>" } ] }',
      "```",
    ].join("\n");

    const driftTimeoutMs = 600_000;
    let acpRes = await acpPool.promptStage2("drift-1", driftPrompt, driftTimeoutMs);
    const prevSessionId = acpRes.sessionId;
    let parsedDrift = acpRes.ok
      ? parseDriftAcpJson(acpRes.responseText)
      : { ok: false as const, error: acpRes.error ?? "ACP drift turn failed" };

    if (!parsedDrift.ok) {
      const prevTurnOk = acpRes.ok;
      const repairPrompt = `Previous drift response failed (${parsedDrift.error}). Return ONLY a single \`\`\`json ... \`\`\` block with {"verdict":"CLEAN"|"DRIFT_DETECTED","driftFindings":[...]}.`;
      const retryPrompt = prevTurnOk ? repairPrompt : driftPrompt;
      acpRes = await acpPool.promptStage2(
        "drift-1",
        retryPrompt,
        prevTurnOk ? 240_000 : driftTimeoutMs,
      );
      if (prevTurnOk && acpRes.ok && acpRes.sessionId !== prevSessionId) {
        acpRes = await acpPool.promptStage2("drift-1", driftPrompt, driftTimeoutMs);
      }
      if (!acpRes.ok) {
        console.error(`FISB_DRIFT_ACP_FAIL: ${acpRes.error ?? "unknown"}`);
        return 2;
      }
      parsedDrift = parseDriftAcpJson(acpRes.responseText);
      if (!parsedDrift.ok) {
        console.error(`FISB_DRIFT_ACP_FAIL: ${parsedDrift.error}`);
        return 2;
      }
    }

    const validDecisionIds = new Set(semanticaSubstrate.sealedDecisions.map((d) => d.decisionId));
    const unmappedDriftIds: string[] = [];
    if (parsedDrift.verdict === "DRIFT_DETECTED") {
      for (const f of parsedDrift.driftFindings) {
        if (!validDecisionIds.has(f.decisionId)) {
          unmappedDriftIds.push(f.decisionId);
          continue;
        }
        const dup = driftFindings.some(
          (existing) => existing.decisionId === f.decisionId && existing.reason === f.reason,
        );
        if (!dup) {
          driftFindings.push(f);
        }
      }
      if (driftFindings.length === 0) {
        console.error(
          `FISB_DRIFT_ACP_FAIL: verdict=DRIFT_DETECTED yielded 0 valid SEALED decisionIds (unmapped=${JSON.stringify(unmappedDriftIds)})`,
        );
        return 2;
      }
    }

    const acpSnap = acpPool.getTelemetrySnapshot();
    const exitCode = driftFindings.length > 0 ? 2 : 0;
    releaseSummary = `fisb drift project=${flags.project} status=${exitCode === 0 ? "FIC_DRIFT_CLEAN" : "FISB_DRIFT_DETECTED"} drift=${driftFindings.length}`;
    const payload = {
      schema: "FisbDriftMatrix.v1",
      tool: "fisb",
      project: flags.project,
      arsumbrisCardsLoaded: auSubstrate.cardsLoaded,
      sealedDecisionsChecked: semanticaSubstrate.sealedDecisions.length,
      provisionalDecisions: semanticaSubstrate.provisionalDecisions.length,
      sopkCardsEvaluated: driftCards.length,
      sopk8090Calls: sopk.callCount + sealConflictCalls,
      rgVerifications,
      acpDriftReviewTurns: acpSnap.acpStage2ShardReviewTurns,
      acpSessionsOpened: acpSnap.acpSessionsOpened,
      acpSessionIds: acpSnap.acpSessionIds,
      driftCount: driftFindings.length,
      driftFindings,
      status: exitCode === 0 ? "FIC_DRIFT_CLEAN" : "FISB_DRIFT_DETECTED",
    };
    if (flags.ndjson) {
      emitEvent("result", "done", { ok: exitCode === 0, exitCode, ...payload });
    } else if (flags.json) {
      console.log(JSON.stringify(payload, null, 2));
    } else {
      console.log(
        `${payload.status} project=${flags.project} sealed=${payload.sealedDecisionsChecked} sopkCards=${payload.sopkCardsEvaluated} acpTurns=${payload.acpDriftReviewTurns} drift=${payload.driftCount}`,
      );
    }
    return exitCode;
  } finally {
    await acpPool.releaseAll(releaseSummary);
  }
  } finally {
    if (hbTimer) clearInterval(hbTimer);
  }
}

async function handleSealCheck(flags: ParsedFlags): Promise<number> {
  if (!flags.project) {
    console.error("FISB_SEAL_CHECK_ERROR: --project <slug> is required");
    return 1;
  }
  let ndjsonCursor = 0;
  let currentStage = "seal_check_init";
  const emitEvent = (
    type: "heartbeat" | "progress" | "result" | "error",
    stage: string,
    payload: Record<string, unknown>,
  ) => {
    if (!flags.ndjson) return;
    currentStage = stage;
    ndjsonCursor += 1;
    process.stdout.write(
      encodeFractalStreamEvent(makeFractalStreamEvent(type, stage, payload, ndjsonCursor)),
    );
  };
  const hbTimer = flags.ndjson
    ? setInterval(() => emitEvent("heartbeat", currentStage, { alive: true }), HEARTBEAT_INTERVAL_MS)
    : null;
  try {
    emitEvent("progress", "seal_check_load_substrates", { project: flags.project });
    const auSubstrate = loadArsUmbrisSubstrate();
    const semanticaSubstrate = loadSemanticaSubstrate(flags.project);
    if (!semanticaSubstrate.available) {
      emitEvent("error", "seal_check_load_substrates", { code: "FISB_SEMANTICA_UNAVAILABLE", project: flags.project });
      console.error(`FISB_SEMANTICA_UNAVAILABLE: Semantica project '${flags.project}' not found`);
      return 2;
    }

  const candidates: Array<Record<string, unknown>> = [];
  if (flags.candidate) {
    const trimmedCand = flags.candidate.trim();
    const looksInlineJson = trimmedCand.startsWith("{") || trimmedCand.startsWith("[");
    let rawText: string;
    if (Fs.existsSync(flags.candidate)) {
      rawText = Fs.readFileSync(flags.candidate, "utf-8");
    } else if (looksInlineJson) {
      rawText = trimmedCand;
    } else {
      console.error(`FISB_CANDIDATE_FILE_NOT_FOUND: '${flags.candidate}' does not exist on disk`);
      return 2;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText) as unknown;
    } catch (err) {
      console.error(`FISB_INVALID_CANDIDATE_JSON: ${err instanceof Error ? err.message : String(err)}`);
      return 2;
    }
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (item && typeof item === "object" && !Array.isArray(item)) {
          candidates.push(item as Record<string, unknown>);
        } else {
          console.error("FISB_SLOP_SEAL_BLOCKED: candidate array contains non-object entry");
          return 2;
        }
      }
    } else if (parsed && typeof parsed === "object") {
      candidates.push(parsed as Record<string, unknown>);
    } else {
      console.error("FISB_SLOP_SEAL_BLOCKED: candidate JSON must be an object or non-empty array of objects");
      return 2;
    }
    if (candidates.length === 0) {
      const emptyPayload = {
        schema: "FisbSealCheck.v1",
        status: "FISB_SLOP_SEAL_BLOCKED",
        project: flags.project,
        sopkCardsEvaluated: 0,
        sopk8090Calls: 0,
        candidatesChecked: 0,
        blockedCount: 1,
        verdicts: [{ decisionId: "EMPTY_CANDIDATE_SET", grounded: false, reasons: ["FISB_SLOP_SEAL_BLOCKED: empty candidate array"] }],
      };
      if (flags.json) {
        console.log(JSON.stringify(emptyPayload, null, 2));
      } else {
        console.error("FISB_SLOP_SEAL_BLOCKED: empty candidate array cannot pass seal-check");
      }
      return 2;
    }
  } else {
    for (const p of semanticaSubstrate.provisionalDecisions) {
      candidates.push({
        decision_id: p.decisionId,
        scenario: p.scenario,
        reasoning: p.reasoning,
        outcome: p.outcome,
        invariant_expr: p.invariantExpr,
        bound_symbols: p.boundSymbols,
        evidence_refs: p.evidenceRefs,
        overrides_target: p.overridesTarget,
      });
    }
  }

  const candidateCards: Stage0InputCard[] = candidates.map((c, idx) => {
    const decisionId = String(c["decision_id"] ?? c["decisionId"] ?? `cand-${idx + 1}`);
    const invariantExpr = String(c["invariant_expr"] ?? c["invariantExpr"] ?? "");
    const reasoning = String(c["reasoning"] ?? "");
    const outcome = String(c["outcome"] ?? "");
    const rawRefs = Array.isArray(c["evidence_refs"])
      ? c["evidence_refs"]
      : Array.isArray(c["evidenceRefs"])
        ? c["evidenceRefs"]
        : [];
    const targetFiles = rawRefs.map((r) => String(r ?? "").trim()).filter(Boolean).slice(0, 5);
    return {
      schema: "FisbSealCandidateCard.v1",
      cardId: `S-${String(idx + 1).padStart(4, "0")}-${decisionId.slice(0, 8)}`,
      claimSource: `semantica:provisional:${decisionId}`,
      targetFiles,
      claimText: `PROVISIONAL invariant=(${invariantExpr}) | outcome=${outcome} | reasoning=${reasoning}`.slice(0, 400),
      boundAxioms: ["FIC-AX-06", "FIC-AX-09"],
      triageLane: "UNTRIAGED",
      sopkProbViolation: null,
    };
  });

  // Fail closed if :8090 is unreachable; evaluate real candidate cards when candidates.length > 0
  const sealMpseContext = auSubstrate.cardList
    .map((c) => `- ${c.id}: ${c.name} — ${c.tldr}`)
    .join("\n") || "FIC-AX-06/09 seal grounding invariants";
  const sopkHealth = await runStage1SopkFilter(candidateCards, {
    tool: "fisb",
    contextSummary: `seal-check project=${flags.project} candidates=${candidateCards.length} au=${auSubstrate.cardsLoaded}`,
    mpseCardText: sealMpseContext,
  });
  if (!sopkHealth.ok) {
    console.error(sopkHealth.code);
    return 2;
  }

  const evidenceBaseDirs = [
    process.cwd(),
    Path.resolve(import.meta.dir, ".."),
    ...(semanticaSubstrate.projectDir ? [semanticaSubstrate.projectDir] : []),
  ];

  // Route ALL candidate sealed-conflict matches (outcome, reasoning, invariant_expr/invariantExpr)
  // through live :8090 semantic adjudication (zero unfiltered call sites, zero camelCase gaps).
  let baseVerdicts: ReadonlyArray<Awaited<ReturnType<typeof validateSealCandidatesWithSystemOne>>["verdicts"][number]>;
  let sealConflictCalls = 0;
  try {
    const res = await validateSealCandidatesWithSystemOne(
      semanticaSubstrate,
      candidates,
      evidenceBaseDirs,
    );
    baseVerdicts = res.verdicts;
    sealConflictCalls = res.callCount;
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return 2;
  }

  const verdicts = baseVerdicts.map((base, idx) => {
    const sopkCard = sopkHealth.triaged[idx];
    if (sopkCard && (sopkCard.triageLane === "RED_FLAG" || sopkCard.triageLane === "WARNING")) {
      const prob = sopkCard.sopkProbViolation ?? 1.0;
      const reason = `SOPK :8090 flagged candidate as ${sopkCard.triageLane} (p=${prob.toFixed(4)})`;
      return {
        ...base,
        grounded: false,
        reasons: base.reasons.includes(reason) ? base.reasons : [...base.reasons, reason],
      };
    }
    return base;
  });
  const blocked = verdicts.filter((v) => !v.grounded);
  const exitCode = blocked.length > 0 ? 2 : 0;
  const status = exitCode === 0 ? "SEAL_GROUNDING_PASS" : "FISB_SLOP_SEAL_BLOCKED";

  const payload = {
    schema: "FisbSealCheck.v1",
    status,
    project: flags.project,
    sopkCardsEvaluated: candidateCards.length,
    sopk8090Calls: sopkHealth.callCount + sealConflictCalls,
    candidatesChecked: verdicts.length,
    blockedCount: blocked.length,
    verdicts,
  };

  if (flags.ndjson) {
    emitEvent("result", "done", { ok: exitCode === 0, exitCode, ...payload });
  } else if (flags.json) {
    console.log(JSON.stringify(payload, null, 2));
  } else if (exitCode !== 0) {
    console.error(
      `FISB_SLOP_SEAL_BLOCKED project=${flags.project} blocked=${blocked.length}/${verdicts.length}: ${blocked.map((b) => `${b.decisionId}: ${b.reasons.join("; ")}`).join(" | ")}`,
    );
  } else {
    console.log(
      `SEAL_GROUNDING_PASS project=${flags.project} checked=${verdicts.length} sopkCards=${candidateCards.length}`,
    );
  }
  return exitCode;
  } finally {
    if (hbTimer) clearInterval(hbTimer);
  }
}

async function handleSessions(positionals: ReadonlyArray<string>, flags: ParsedFlags): Promise<number> {
  const action = (positionals[0] ?? "list").trim().toLowerCase();
  const filters = {
    projectSlug: flags.project ?? undefined,
    tool: flags.toolFilter ?? undefined,
    repoSlug: flags.repoFilter ?? undefined,
    includeArchived: flags.includeArchived,
  };
  const emit = (payload: Record<string, unknown>, humanLine: string): void => {
    if (flags.json) {
      console.log(JSON.stringify(payload, null, 2));
    } else {
      console.log(humanLine);
    }
  };

  if (action === "list") {
    const sessions = await listPersistentAgents(filters);
    const lines = sessions.map(
      (s) => `${s.status}\t${s.agent_key}\t${s.session_id}\tturns=${s.turn_count}\t${s.semantic_title}`,
    );
    emit(
      { ok: true, tool: "fisb", action: "list", count: sessions.length, sessions },
      lines.length > 0 ? lines.join("\n") : "(0 persistent sessions)",
    );
    return 0;
  }
  if (action === "search") {
    const q = (flags.query ?? positionals[1] ?? "").trim();
    if (!q) {
      throw new Error("FISB_INVALID_ARGS: `fisb sessions search` requires --query <text> or positional query");
    }
    const sessions = await searchPersistentAgents(q, filters);
    const lines = sessions.map(
      (s) => `${s.status}\t${s.agent_key}\t${s.session_id}\tturns=${s.turn_count}\t${s.semantic_title}`,
    );
    emit(
      { ok: true, tool: "fisb", action: "search", query: q, count: sessions.length, sessions },
      lines.length > 0 ? lines.join("\n") : `(0 matching sessions for '${q}')`,
    );
    return 0;
  }
  if (action === "show") {
    const key = (positionals[1] ?? "").trim();
    if (!key) {
      throw new Error("FISB_INVALID_ARGS: `fisb sessions show <agentKey|sessionId>` requires an identifier");
    }
    const session = await getPersistentAgent(key);
    if (!session) {
      emit(
        { ok: false, tool: "fisb", action: "show", errorCode: "SESSION_NOT_FOUND", key },
        `SESSION_NOT_FOUND: ${key}`,
      );
      return 2;
    }
    emit(
      { ok: true, tool: "fisb", action: "show", session },
      JSON.stringify(session, null, 2),
    );
    return 0;
  }
  if (action === "park") {
    const key = (positionals[1] ?? "").trim();
    if (!key) {
      throw new Error("FISB_INVALID_ARGS: `fisb sessions park <agentKey|sessionId>` requires an identifier");
    }
    const session = await getPersistentAgent(key);
    if (!session) {
      emit(
        { ok: false, tool: "fisb", action: "park", errorCode: "SESSION_NOT_FOUND", key },
        `SESSION_NOT_FOUND: ${key}`,
      );
      return 2;
    }
    const parked = await new WarmBrokerClient().parkAgent({
      agentKey: session.agent_key,
      closeProcess: true,
    });
    emit(
      { ok: true, tool: "fisb", action: "park", agentKey: session.agent_key, sessionId: session.session_id, status: parked.status },
      `PARKED\t${session.agent_key}\t${session.session_id}\tstatus=${parked.status}`,
    );
    return 0;
  }
  if (action === "archive") {
    const key = (positionals[1] ?? "").trim();
    if (!key) {
      throw new Error("FISB_INVALID_ARGS: `fisb sessions archive <agentKey|sessionId>` requires an identifier");
    }
    const session = await getPersistentAgent(key);
    if (!session) {
      emit(
        { ok: false, tool: "fisb", action: "archive", errorCode: "SESSION_NOT_FOUND", key },
        `SESSION_NOT_FOUND: ${key}`,
      );
      return 2;
    }
    await new WarmBrokerClient().parkAgent({
      agentKey: session.agent_key,
      closeProcess: true,
    });
    const archived = await new AcpAgentRegistry().archiveAgent(session.agent_key);
    emit(
      { ok: true, tool: "fisb", action: "archive", agentKey: session.agent_key, sessionId: session.session_id, status: archived?.status ?? "ARCHIVED" },
      `ARCHIVED\t${session.agent_key}\t${session.session_id}`,
    );
    return 0;
  }
  throw new Error(
    `FISB_INVALID_ARGS: unknown sessions action '${action}' (expected list|search|show|park|archive)`,
  );
}

async function main(): Promise<number> {
  let parsed: ReturnType<typeof parseCliArgs>;
  try {
    parsed = parseCliArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return 2;
  }
  const { verb, positionals, flags } = parsed;
  if (flags.version) {
    process.stdout.write(`${readPackageVersion()}\n`);
    return 0;
  }
  if (flags.help || !verb || verb === "help") {
    printUsage();
    return 0;
  }

  try {
    if (verb === "audit") {
      const target = positionals[0];
      if (!target) {
        console.error("fisb audit requires <target>");
        return 1;
      }
      return await handleAudit(target, flags);
    }
    if (verb === "triage") {
      const target = positionals[0];
      if (!target) {
        console.error("fisb triage requires <target>");
        return 1;
      }
      return await handleTriage(target, flags);
    }
    if (verb === "sessions") {
      return await handleSessions(positionals, flags);
    }
    if (verb === "drift") {
      return await handleDrift(flags);
    }
    if (verb === "seal-check") {
      return await handleSealCheck(flags);
    }
    console.error(`Unknown fisb verb: ${verb}`);
    printUsage();
    return 1;
  } catch (err) {
    const isNdjson = flags.ndjson || process.env.FRACTAL_STREAM_NDJSON === "1";
    const emitFatal = (msg: string, code: number): number => {
      if (isNdjson) {
        process.stdout.write(
          encodeFractalStreamEvent(
            makeFractalStreamEvent("error", "fatal", {
              ok: false,
              tool: "fisb",
              version: readPackageVersion(),
              exitCode: code,
              error: msg,
            }),
          ),
        );
      }
      console.error(msg);
      return code;
    };
    if (
      err instanceof JeslOutputGateError ||
      err instanceof MpseBugAppendationError ||
      err instanceof ArsUmbrisSubstrateError ||
      err instanceof SemanticaAdapterError ||
      err instanceof SystemOneUnavailableError ||
      err instanceof Stage0DistillError ||
      err instanceof FabricatedCitationError
    ) {
      return emitFatal(err.message, 2);
    }
    const msg = err instanceof Error ? err.message : String(err);
    if (
      msg.includes("YAML_FORBIDDEN") ||
      msg.includes("JESL_OUTPUT_GATE_FIREWALL_BLOCKED") ||
      msg.includes("FISB_INVALID_ARGS") ||
      msg.includes("FISB_STAGE2_ACP_FAIL") ||
      msg.includes("FISB_THANATOS_ABORTED") ||
      msg.includes("FISB_PASS1_ARTIFACT_MISSING") ||
      msg.includes("FISB_PASS2_VERIFY_FAIL") ||
      msg.includes("FISB_SCOPE_RECORD_FAIL") ||
      msg.includes("FISB_FABRICATED_CITATION") ||
      msg.includes("FISB_STAGE0_DISTILL_FAIL") ||
      msg.includes("FISB_SYSTEMONE_UNAVAILABLE")
    ) {
      return emitFatal(msg, 2);
    }
    return emitFatal(`FISB_ERROR: ${err instanceof Error ? err.stack ?? err.message : String(err)}`, 1);
  }
}

async function flushStreamsAndExit(code: number): Promise<never> {
  await Promise.all([
    new Promise<void>((resolve) => {
      if (process.stdout.writableEnded || process.stdout.destroyed) {
        resolve();
        return;
      }
      process.stdout.end(() => resolve());
    }),
    new Promise<void>((resolve) => {
      if (process.stderr.writableEnded || process.stderr.destroyed) {
        resolve();
        return;
      }
      process.stderr.end(() => resolve());
    }),
  ]);
  process.exit(code);
}

const code = await main();
await flushStreamsAndExit(code);
