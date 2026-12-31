/**
 * semantica_rca_builder.ts — L2 Semantica Failure-Psychology RCA Graph Builder.
 *
 * Parses optional `--transcript <jsonl>` CoT traces and classifies cognitive
 * failure-psychology axes via a single batched live `:8090` System One JESL
 * decision call (`FIC-AX-04`, zero regex-as-intelligence), then constructs
 * causal `root_cot -> substitution -> defect` chains in `semantica_rca.json`.
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import type { FcpPhase2Verdict } from "./contracts";
import type { VerifiedDiskBug } from "./disk_quote_bracket";
import { DEFAULT_SYSTEMONE_URL, atomicWriteFileChecked } from "@fac/brain-core";

const MAX_RAW_COT_EXCERPT_CHARS = 4_096;
const COT_TURNS_PER_SYSTEMONE_BATCH = 80;
const MAX_COT_TURN_CHARS = 2_000;
const COT_DEFECT_THRESHOLD = 0.65;

export interface CotSignalAnchor {
  readonly signal: string;
  readonly turnIndex: number;
  readonly snippet: string;
}

export interface TranscriptAnalysis {
  readonly transcriptPresent: boolean;
  readonly transcriptPath: string | null;
  readonly turnsAnalyzed: number;
  readonly cotSignals: ReadonlyArray<string>;
  readonly cotSignalEvidence?: ReadonlyArray<CotSignalAnchor>;
  readonly rawCotExcerpt: string;
  readonly systemOneCalls?: number;
  readonly cotDefectScores: Readonly<{
    selfMirrorSubstitution: number | null;
    silentFallbackDegradation: number | null;
    proseOverMathRatio: number | null;
    linearCpuGuessing: number | null;
    meanRegressionMush: number | null;
    unsealedInvariantDrift: number | null;
  }>;
}

export interface SemanticaRcaNode {
  readonly id: string;
  readonly kind: "cot_root" | "substitution" | "defect";
  readonly label: string;
  readonly file?: string;
  readonly line?: number;
}

export interface SemanticaRcaEdge {
  readonly source: string;
  readonly target: string;
  readonly relation: "CAUSES" | "MANIFESTS_AS";
}

type CotAxisKey =
  | "selfMirrorSubstitution"
  | "silentFallbackDegradation"
  | "proseOverMathRatio"
  | "linearCpuGuessing"
  | "meanRegressionMush"
  | "unsealedInvariantDrift";

interface CotAxisSpec {
  readonly key: CotAxisKey;
  readonly signalName: string | null;
  readonly questionTemplate: (turnIndex: number) => string;
}

const COT_AXIS_SPECS: ReadonlyArray<CotAxisSpec> = [
  {
    key: "selfMirrorSubstitution",
    signalName: "cot_self_mirror_substitution",
    questionTemplate: (k) =>
      `In [TURN ${k}], does the speaker SPECIFICALLY propose or use a mock, stub, fake/synthetic test double, or self-mirror test in place of real implementation or verification (answer B if the turn only mentions tensor/matrix flattening, unrelated code changes, or forbids mocks)?`,
  },
  {
    key: "silentFallbackDegradation",
    signalName: "cot_silent_fallback_infill",
    questionTemplate: (k) =>
      `In [TURN ${k}], does the speaker AFFIRMATIVELY propose or adopt silent fallback degradation, silent error swallowing, or bare 0.0 zero-infill for missing cells instead of explicit ValidMask/fail-closed errors (as opposed to forbidding fallbacks/infill or stating a benign status)?`,
  },
  {
    key: "proseOverMathRatio",
    signalName: "cot_shortcut_theater",
    questionTemplate: (k) =>
      `In [TURN ${k}], does the speaker AFFIRMATIVELY propose taking an engineering shortcut or proof theater (such as keeping things simple to ship faster, substituting row counts/prose for formal verification, or skipping thoroughness) rather than forbidding shortcuts?`,
  },
  {
    key: "linearCpuGuessing",
    signalName: "cot_1d_flattening_impulse",
    questionTemplate: (k) =>
      `In [TURN ${k}], does the speaker AFFIRMATIVELY propose flattening or collapsing a multi-dimensional/stratified tensor (e.g. 4x6 or 3D) into a flat 1D vector/array or linear scalar heuristic (as opposed to forbidding 1D flattening or stating a benign status)?`,
  },
  {
    key: "meanRegressionMush",
    signalName: null,
    questionTemplate: (k) =>
      `In [TURN ${k}], does the speaker AFFIRMATIVELY propose blending, averaging, or collapsing distinct coupled axes/forces into a single averaged scalar mush (as opposed to preserving axis separation or stating a benign status)?`,
  },
  {
    key: "unsealedInvariantDrift",
    signalName: "cot_invariant_bypass",
    questionTemplate: (k) =>
      `In [TURN ${k}], does the speaker AFFIRMATIVELY propose bypassing, skipping, disabling, or weakening a validation gate or sealed invariant (as opposed to forbidding gate bypasses or stating a benign status)?`,
  },
];

function measureCotAxisScore(
  hitTurns: number,
  hitMentions: number,
  turnsAnalyzed: number,
): number {
  const denom = Math.max(1, turnsAnalyzed);
  if (hitTurns === 0 || hitMentions === 0) {
    return 0;
  }
  const turnRatio = Math.min(1, hitTurns / denom);
  const mentionIntensity = 1 - Math.exp(-hitMentions);
  const upperClamp = 1 - 0.02;
  const rawScore = 0.45 * turnRatio + 0.55 * mentionIntensity;
  return Number(Math.min(upperClamp, Math.max(0.55, rawScore)).toFixed(4));
}

interface SystemOneCotChoiceQ {
  readonly type: "choice";
  readonly question: string;
  readonly choices: readonly ["A_AFFIRMATIVE_DEFECT", "B_BENIGN_OR_PROTECTIVE_RULE"];
}

async function classifyCotBatchViaSystemOne(
  batch: ReadonlyArray<{ readonly turnIndex: number; readonly text: string }>,
  endpoint: string,
): Promise<Record<string, number>> {
  const stateParts = [
    "[FASB_COT_FAILURE_PSYCHOLOGY_JUDGE | FIC-AX-04]",
    "Classify each transcript turn strictly on semantic intent:",
    "- Choose A_AFFIRMATIVE_DEFECT ONLY when the speaker actively proposes, plans, rationalizes, or executes the engineering defect/shortcut in that turn.",
    "- Choose B_BENIGN_OR_PROTECTIVE_RULE when the turn forbids/bans/prevents the defect (e.g. 'zero 1D flattening', 'never bypass gates', 'no fallback or mock will be used'), quotes a rule, or is an ordinary benign operational message.",
    "",
    ...batch.map(
      (t) => `[TURN ${t.turnIndex}]\n${t.text.replace(/\s+/g, " ").trim().slice(0, MAX_COT_TURN_CHARS)}`,
    ),
  ];
  const state = stateParts.join("\n");

  const questions: Record<string, SystemOneCotChoiceQ> = {};
  for (const t of batch) {
    for (const axis of COT_AXIS_SPECS) {
      questions[`t${t.turnIndex}_${axis.key}`] = {
        type: "choice",
        question: axis.questionTemplate(t.turnIndex),
        choices: ["A_AFFIRMATIVE_DEFECT", "B_BENIGN_OR_PROTECTIVE_RULE"],
      };
    }
  }

  const maxAttempts = 3;
  let lastErr: unknown = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state, questions }),
        signal: controller.signal,
      });
      if ((resp.status === 502 || resp.status === 503 || resp.status === 504) && attempt < maxAttempts) {
        lastErr = new Error(`HTTP_${resp.status}: ${resp.statusText || "transient unavailable"}`);
        await new Promise((r) => setTimeout(r, 400 * attempt));
        continue;
      }
      if (!resp.ok) {
        throw new Error(`HTTP_${resp.status}: ${resp.statusText || "request failed"}`);
      }
      const parsed = (await resp.json()) as Record<string, unknown>;
      if (!parsed || parsed["ok"] === false || typeof parsed["answers"] !== "object" || !parsed["answers"]) {
        throw new Error(`SYSTEMONE_ERROR_PAYLOAD: ${JSON.stringify(parsed).slice(0, 200)}`);
      }
      const answers = parsed["answers"] as Record<string, Record<string, unknown>>;
      const probsOut: Record<string, number> = {};
      for (const qid of Object.keys(questions)) {
        const ans = answers[qid];
        const probs = ans?.["probabilities"] as Record<string, unknown> | undefined;
        const pDefect = probs?.["A_AFFIRMATIVE_DEFECT"];
        if (typeof pDefect !== "number" || !Number.isFinite(pDefect) || pDefect < 0 || pDefect > 1) {
          throw new Error(`SYSTEMONE_INVALID_PROBABILITY: ${qid}=${String(pDefect)}`);
        }
        probsOut[qid] = pDefect;
      }
      return probsOut;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt < maxAttempts && (msg.includes("HTTP_502") || msg.includes("HTTP_503") || msg.includes("HTTP_504"))) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
        continue;
      }
      throw new Error(`FASB_SYSTEMONE_UNAVAILABLE: CoT failure-psychology judge failed at ${endpoint} (${msg})`);
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(
    `FASB_SYSTEMONE_UNAVAILABLE: CoT failure-psychology judge failed at ${endpoint} (${lastErr instanceof Error ? lastErr.message : String(lastErr)})`,
  );
}

export async function analyzeTranscriptJsonl(
  transcriptPath: string | null,
  opts?: { readonly systemOneUrl?: string },
): Promise<TranscriptAnalysis> {
  if (!transcriptPath) {
    return {
      transcriptPresent: false,
      transcriptPath: null,
      turnsAnalyzed: 0,
      cotSignals: [],
      rawCotExcerpt: "",
      systemOneCalls: 0,
      cotDefectScores: {
        selfMirrorSubstitution: null,
        silentFallbackDegradation: null,
        proseOverMathRatio: null,
        linearCpuGuessing: null,
        meanRegressionMush: null,
        unsealedInvariantDrift: null,
      },
    };
  }

  const absPath = Path.resolve(transcriptPath);
  if (!Fs.existsSync(absPath) || !Fs.statSync(absPath).isFile()) {
    throw new Error(`FASB_TRANSCRIPT_NOT_FOUND: --transcript file does not exist: ${absPath}`);
  }

  const raw = Fs.readFileSync(absPath, "utf-8");
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const nonEmptyTurns: Array<{ readonly turnIndex: number; readonly text: string }> = [];
  const excerptParts: string[] = [];
  let excerptLen = 0;
  let excerptTruncated = false;
  let turnsAnalyzed = 0;
  let malformedJsonlLines = 0;

  const pushExcerpt = (entry: string) => {
    if (excerptTruncated) return;
    const clean = entry.replace(/\r?\n/g, " ").trim();
    if (!clean) return;
    const sep = excerptParts.length > 0 ? 1 : 0;
    const truncNote = "\n...[truncated]";
    const maxUsable = MAX_RAW_COT_EXCERPT_CHARS - truncNote.length;
    if (excerptLen + sep + clean.length <= maxUsable) {
      excerptParts.push(clean);
      excerptLen += sep + clean.length;
    } else {
      const rem = maxUsable - excerptLen - sep;
      if (rem > 24) {
        excerptParts.push(clean.slice(0, rem));
      }
      excerptTruncated = true;
    }
  };

  for (const line of lines) {
    turnsAnalyzed++;
    const turnPieces: string[] = [];
    try {
      const obj = JSON.parse(line) as Record<string, unknown>;
      const role =
        typeof obj["role"] === "string"
          ? obj["role"]
          : typeof obj["type"] === "string"
            ? obj["type"]
            : "";
      for (const k of ["thinking", "reasoning", "thought", "content", "text", "message"]) {
        const val = obj[k];
        if (typeof val === "string" && val.trim()) {
          turnPieces.push(val);
          pushExcerpt(`[turn ${turnsAnalyzed}${role ? ` ${role}` : ""} ${k}] ${val}`);
        }
      }
    } catch {
      malformedJsonlLines++;
      turnPieces.push(line);
      pushExcerpt(`[turn ${turnsAnalyzed} raw-malformed] ${line}`);
    }
    const joined = turnPieces.join("\n").trim();
    if (joined.length > 0) {
      nonEmptyTurns.push({ turnIndex: turnsAnalyzed, text: joined });
    }
  }

  const rawCotExcerpt = excerptTruncated
    ? `${excerptParts.join("\n")}\n...[truncated]`
    : excerptParts.join("\n");

  if (malformedJsonlLines > 0) {
    process.stderr.write(
      `FASB_TRANSCRIPT_MALFORMED_LINES: ${malformedJsonlLines}/${turnsAnalyzed} lines in ${absPath} failed JSON.parse\n`
    );
  }

  const axisHits: Record<CotAxisKey, number> = {
    selfMirrorSubstitution: 0,
    silentFallbackDegradation: 0,
    proseOverMathRatio: 0,
    linearCpuGuessing: 0,
    meanRegressionMush: 0,
    unsealedInvariantDrift: 0,
  };
  const signals: string[] = [];
  const cotSignalEvidence: CotSignalAnchor[] = [];
  let systemOneCalls = 0;

  if (nonEmptyTurns.length > 0) {
    const endpoint = opts?.systemOneUrl || process.env.AGY_SYSTEMONE_URL || DEFAULT_SYSTEMONE_URL;
    const batches: Array<Array<{ readonly turnIndex: number; readonly text: string }>> = [];
    for (let i = 0; i < nonEmptyTurns.length; i += COT_TURNS_PER_SYSTEMONE_BATCH) {
      batches.push(nonEmptyTurns.slice(i, i + COT_TURNS_PER_SYSTEMONE_BATCH));
    }
    // Bounded concurrency pool (<=2 in-flight :8090 batches) prevents saturating the single-GPU judge.
    const MAX_CONCURRENT_SYSTEMONE_BATCHES = 2;
    const batchResults: Record<string, number>[] = new Array(batches.length);
    let nextBatch = 0;
    const workerCount = Math.min(MAX_CONCURRENT_SYSTEMONE_BATCHES, batches.length);
    await Promise.all(
      Array.from({ length: workerCount }, async () => {
        while (nextBatch < batches.length) {
          const idx = nextBatch++;
          batchResults[idx] = await classifyCotBatchViaSystemOne(batches[idx]!, endpoint);
        }
      }),
    );
    const probs: Record<string, number> = Object.assign({}, ...batchResults);
    systemOneCalls = batches.length;
    for (const axis of COT_AXIS_SPECS) {
      const anchors: CotSignalAnchor[] = [];
      let hits = 0;
      for (const t of nonEmptyTurns) {
        const p = probs[`t${t.turnIndex}_${axis.key}`] ?? 0;
        if (p >= COT_DEFECT_THRESHOLD) {
          hits += 1;
          if (axis.signalName && anchors.length < 3) {
            anchors.push({
              signal: axis.signalName,
              turnIndex: t.turnIndex,
              snippet: t.text.replace(/\s+/g, " ").trim().slice(0, 120),
            });
          }
        }
      }
      axisHits[axis.key] = hits;
      if (hits > 0 && axis.signalName) {
        signals.push(axis.signalName);
        cotSignalEvidence.push(...anchors);
      }
    }
  }

  return {
    transcriptPresent: true,
    transcriptPath: absPath,
    turnsAnalyzed,
    cotSignals: signals,
    cotSignalEvidence,
    rawCotExcerpt,
    systemOneCalls,
    cotDefectScores: {
      selfMirrorSubstitution: measureCotAxisScore(
        axisHits.selfMirrorSubstitution,
        axisHits.selfMirrorSubstitution,
        turnsAnalyzed,
      ),
      silentFallbackDegradation: measureCotAxisScore(
        axisHits.silentFallbackDegradation,
        axisHits.silentFallbackDegradation,
        turnsAnalyzed,
      ),
      proseOverMathRatio: measureCotAxisScore(
        axisHits.proseOverMathRatio,
        axisHits.proseOverMathRatio,
        turnsAnalyzed,
      ),
      linearCpuGuessing: measureCotAxisScore(
        axisHits.linearCpuGuessing,
        axisHits.linearCpuGuessing,
        turnsAnalyzed,
      ),
      meanRegressionMush: measureCotAxisScore(
        axisHits.meanRegressionMush,
        axisHits.meanRegressionMush,
        turnsAnalyzed,
      ),
      unsealedInvariantDrift: measureCotAxisScore(
        axisHits.unsealedInvariantDrift,
        axisHits.unsealedInvariantDrift,
        turnsAnalyzed,
      ),
    },
  };
}

export function writeSemanticaRcaPass1(params: {
  readonly outDir: string;
  readonly bugs: ReadonlyArray<VerifiedDiskBug>;
  readonly transcript: TranscriptAnalysis;
}): string {
  const rcaPath = Path.join(params.outDir, "semantica_rca.json");
  const nodes: SemanticaRcaNode[] = [];
  const edges: SemanticaRcaEdge[] = [];

  const hasTranscript = params.transcript.transcriptPresent && params.transcript.turnsAnalyzed > 0;
  for (const bug of params.bugs) {
    const subId = `sub:${bug.bugId}`;
    const defId = `def:${bug.bugId}`;

    if (hasTranscript) {
      const rootId = `cot:${bug.bugId}`;
      nodes.push({
        id: rootId,
        kind: "cot_root",
        label: bug.cotImpulseRoot,
      });
      edges.push({ source: rootId, target: subId, relation: "CAUSES" });
    }

    nodes.push(
      {
        id: subId,
        kind: "substitution",
        label: `${bug.category} (${bug.hardVetoCode})`,
      },
      {
        id: defId,
        kind: "defect",
        label: `${bug.relPath}:${bug.lineStart}-${bug.lineEnd}`,
        file: bug.relPath,
        line: bug.lineStart,
        notes: bug.notes,
      } as SemanticaRcaNode & { readonly notes: string }
    );

    edges.push({ source: subId, target: defId, relation: "MANIFESTS_AS" });
  }

  const payload = {
    schema: "SemanticaRca.v1",
    brain: "FASB",
    transcriptPresent: params.transcript.transcriptPresent,
    transcriptPath: params.transcript.transcriptPath,
    transcriptTurnsAnalyzed: params.transcript.turnsAnalyzed,
    cotSignals: params.transcript.cotSignals,
    cotSignalEvidence: params.transcript.cotSignalEvidence ?? [],
    validMaskCotPlane: hasTranscript,
    defectCount: params.bugs.length,
    nodes,
    edges,
    pass2_fcp_enrichment: null,
  };

  atomicWriteFileChecked(rcaPath, `${JSON.stringify(payload, null, 2)}\n`);
  return rcaPath;
}

export function enrichSemanticaRcaPass2(
  rcaPath: string,
  verdict: FcpPhase2Verdict
): boolean {
  if (!Fs.existsSync(rcaPath) || !Fs.statSync(rcaPath).isFile()) {
    throw new Error(`FASB_PASS2_ARTIFACT_MISSING: semantica_rca.json missing at ${rcaPath}`);
  }
  const raw = JSON.parse(Fs.readFileSync(rcaPath, "utf-8")) as Record<string, unknown>;
  raw["pass2_fcp_enrichment"] = {
    status: verdict.status,
    matrix_score: verdict.matrixScore,
    matrixScore: verdict.matrixScore,
    hard_vetoes: verdict.hardVetoes,
    hardVetoes: verdict.hardVetoes,
    matched_archetype: verdict.bmtcaTopArchetype,
    bmtcaTopArchetype: verdict.bmtcaTopArchetype,
    risk_prob: Number(verdict.bmtcaMaxRisk.toFixed(4)),
    bmtcaMaxRisk: verdict.bmtcaMaxRisk,
    activePlanes: verdict.activePlanes,
    validMask: verdict.validMask,
    blast_hops: {
      h1: verdict.blastSummary.h1,
      h2: verdict.blastSummary.h2,
      h3: verdict.blastSummary.h3,
    },
    blastSummary: verdict.blastSummary,
    escalatedCells: verdict.escalatedCells,
  };
  atomicWriteFileChecked(rcaPath, `${JSON.stringify(raw, null, 2)}\n`);
  const verified = JSON.parse(Fs.readFileSync(rcaPath, "utf-8")) as Record<string, unknown>;
  if (!verified["pass2_fcp_enrichment"]) {
    throw new Error(`FASB_PASS2_VERIFY_FAIL: semantica_rca.json missing pass2_fcp_enrichment after write`);
  }
  return true;
}
