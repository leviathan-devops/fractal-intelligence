/**
 * semantic_arch_gate.ts — Two-Speed AST + Batched `:8090` JESL v2.1 Semantic Architecture Gate.
 *
 * Pipeline:
 *   STAGE A: Real TS Compiler API / Python `ast` candidate extraction (0 regex-as-intelligence).
 *   STAGE B: Single batched POST to live `http://127.0.0.1:8090/v1/systemone` (`gemini-decision-2`)
 *            evaluating `cards/arch_brittle_design_gate.jesl.json`.
 *   STAGE C: Wire `P(brittle) >= 0.65` directly into immutable `@fac/core` `DecisionMatrix`
 *            (`semanticScore = 1 - maxPBrittle`, `denyCeiling = 0.35`, `semanticFloor = 0.65`)
 *            producing unforgeable `-Infinity` `HARD_DENY` + `ARCH_BRITTLE_DESIGN_VETO`.
 *
 * Fail-closed: unreachable `:8090`, timeout, HTTP != 200, or malformed response returns
 * `SYSTEMONE_GATE_UNAVAILABLE` (`exitCode: 2`) with ZERO regex fallback.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import {
  DecisionMatrix,
  makeStratifiedTensor,
  type DecisionAction,
} from "@fac/core";
import {
  extractAstCandidatesForRepos,
  extractAstCandidatesForSource,
  type AstArchCandidate,
  type HardCopyHit,
  type SiblingCloneHit,
} from "./ast_arch_extractor";

export const DEFAULT_GATE_SYSTEMONE_URL = "http://127.0.0.1:8090/v1/systemone";
export const ARCH_VETO_THRESHOLD = 0.65;
export const ARCH_WARN_THRESHOLD = 0.35;
export const GATE_BATCH_MAX_QUESTIONS = 1_000;
export const GATE_HTTP_TIMEOUT_MS = 25_000;

export interface ArchGateCardSpec {
  readonly schema: "jesl.judge_card.v2.1";
  readonly card_id: string;
  readonly engine: string;
  readonly veto_code: "ARCH_BRITTLE_DESIGN_VETO";
  readonly threshold_p_brittle: number;
  readonly warn_p_brittle?: number;
  readonly choices: ReadonlyArray<string>;
  readonly questions: ReadonlyArray<string>;
  readonly rubric?: {
    readonly brittle_examples: ReadonlyArray<string>;
    readonly benign_examples: ReadonlyArray<string>;
  };
}

export interface ArchJudgedFinding {
  readonly candidate: AstArchCandidate;
  readonly probBrittle: number;
  readonly probBenign: number;
  readonly vetoed: boolean;
  readonly warning: boolean;
  readonly verdict: "ARCH_BRITTLE_DESIGN_VETO" | "WARNING" | "CLEAN";
}

export interface SemanticArchGateResult {
  readonly ok: boolean;
  readonly exitCode: 0 | 2;
  readonly verdict: "CLEAN" | "WARNING" | "ARCH_BRITTLE_DESIGN_VETO" | "SYSTEMONE_GATE_UNAVAILABLE";
  readonly vetoCode: "ARCH_BRITTLE_DESIGN_VETO" | "SYSTEMONE_GATE_UNAVAILABLE" | null;
  readonly matrixAction: DecisionAction;
  readonly matrixScore: number; // -Infinity on HARD_DENY
  readonly maxProbBrittle: number;
  readonly thresholdPBrittle: number;
  readonly filesScanned: number;
  readonly candidatesEvaluated: number;
  readonly vetoedFindings: ReadonlyArray<ArchJudgedFinding>;
  readonly allFindings: ReadonlyArray<ArchJudgedFinding>;
  readonly siblingClones: ReadonlyArray<SiblingCloneHit>;
  readonly hardCopies: ReadonlyArray<HardCopyHit>;
  readonly systemOneCalls: number;
  readonly error?: string;
}

function defaultCardPath(): string {
  return path.resolve(
    path.dirname(new URL(import.meta.url).pathname),
    "..",
    "cards",
    "arch_brittle_design_gate.jesl.json",
  );
}

export function loadArchGateCard(cardPath?: string): ArchGateCardSpec {
  const target = cardPath ?? defaultCardPath();
  const raw = JSON.parse(fs.readFileSync(target, "utf-8")) as Record<string, unknown>;
  if (raw["schema"] !== "jesl.judge_card.v2.1" || raw["veto_code"] !== "ARCH_BRITTLE_DESIGN_VETO") {
    throw new Error(`ARCH_GATE_CARD_INVALID: unexpected schema/veto_code in ${target}`);
  }
  return raw as unknown as ArchGateCardSpec;
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === "object" && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function buildGateState(
  card: ArchGateCardSpec,
  candidates: ReadonlyArray<AstArchCandidate>,
): string {
  const rubricBrittle = (card.rubric?.brittle_examples ?? []).map((s) => `- BRITTLE: ${s}`).join("\n");
  const rubricBenign = (card.rubric?.benign_examples ?? []).map((s) => `- BENIGN: ${s}`).join("\n");
  const qList = card.questions.map((q, i) => `${i + 1}. ${q}`).join("\n");

  const header = [
    `[JESL_CARD=${card.card_id}] schema=${card.schema}`,
    `[CORE_QUESTIONS]\n${qList}`,
    rubricBrittle ? `[RUBRIC_BRITTLE]\n${rubricBrittle}` : "",
    rubricBenign ? `[RUBRIC_BENIGN]\n${rubricBenign}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  if (candidates.length === 0) {
    return `${header}\n\n[CANDIDATES=0] Zero brittle AST candidates extracted.`;
  }

  const lines = candidates.map((c) => {
    const compactCtx = c.contextSnippet.replace(/\r?\n/g, " \\n ").slice(0, 520);
    return `[SITE ${c.id}] lang=${c.language} kind=${c.kind} sym=${c.symbol} detail="${c.detail}"\nCODE: ${compactCtx}`;
  });
  return `${header}\n\n[AST_CANDIDATES count=${candidates.length}]\n${lines.join("\n---\n")}`;
}

interface SystemOneChoiceQ {
  readonly type: "choice";
  readonly question: string;
  readonly choices: readonly ["A_BRITTLE_ANTI_PATTERN", "B_BENIGN_VALID_CODE"];
}

function chunkArray<T>(items: ReadonlyArray<T>, size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

async function callSystemOneSingleBatch(
  url: string,
  state: string,
  questions: Record<string, SystemOneChoiceQ>,
  timeoutMs: number,
): Promise<Record<string, { probBrittle: number; probBenign: number }>> {
  const maxAttempts = 3;
  let lastErr: unknown = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, {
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
      const parsed: unknown = await resp.json();
      const root = asRecord(parsed);
      if (!root || root.ok === false) {
        throw new Error(`SYSTEMONE_ERROR_PAYLOAD: ${JSON.stringify(parsed).slice(0, 200)}`);
      }
      const answers = asRecord(root.answers);
      if (!answers) {
        throw new Error("SYSTEMONE_MISSING_ANSWERS");
      }
      const out: Record<string, { probBrittle: number; probBenign: number }> = {};
      for (const qid of Object.keys(questions)) {
        const ans = asRecord(answers[qid]);
        const probs = asRecord(ans?.["probabilities"]);
        const pBrittle = probs?.["A_BRITTLE_ANTI_PATTERN"];
        const pBenign = probs?.["B_BENIGN_VALID_CODE"];
        if (
          typeof pBrittle !== "number" ||
          !Number.isFinite(pBrittle) ||
          pBrittle < 0 ||
          pBrittle > 1
        ) {
          throw new Error(`SYSTEMONE_INVALID_PROBABILITY: ${qid} A_BRITTLE=${String(pBrittle)}`);
        }
        out[qid] = {
          probBrittle: pBrittle,
          probBenign: typeof pBenign === "number" && Number.isFinite(pBenign) ? pBenign : 1 - pBrittle,
        };
      }
      return out;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt < maxAttempts && (msg.includes("HTTP_503") || msg.includes("HTTP_502") || msg.includes("HTTP_504"))) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

function unavailableResult(
  errMsg: string,
  threshold: number,
  filesScanned: number,
  candidatesCount: number,
  systemOneCalls: number,
): SemanticArchGateResult {
  // Fail-closed through immutable DecisionMatrix (-Infinity hard deny)
  const tensor = makeStratifiedTensor(
    ["systemone_availability"],
    ["gate"],
    [
      {
        axis: "systemone_availability",
        scale: "gate",
        value: 0,
        valid: true,
        source: "semantic_arch_gate",
      },
    ],
  );
  const cell = new DecisionMatrix(threshold, 1 - threshold).evaluate(
    "BROKEN",
    ["SCHEMA_MISMATCH"],
    tensor,
    0,
  );
  return {
    ok: false,
    exitCode: 2,
    verdict: "SYSTEMONE_GATE_UNAVAILABLE",
    vetoCode: "SYSTEMONE_GATE_UNAVAILABLE",
    matrixAction: cell.action,
    matrixScore: cell.score,
    maxProbBrittle: 1,
    thresholdPBrittle: threshold,
    filesScanned,
    candidatesEvaluated: candidatesCount,
    vetoedFindings: [],
    allFindings: [],
    siblingClones: [],
    hardCopies: [],
    systemOneCalls,
    error: `SYSTEMONE_GATE_UNAVAILABLE: ${errMsg}`,
  };
}

/**
 * Evaluate pre-extracted AST candidates against live `:8090` `gemini-decision-2`
 * and wire the resulting probability into immutable `@fac/core` `DecisionMatrix`.
 */
export async function evaluateCandidatesWithSemanticGate(
  candidates: ReadonlyArray<AstArchCandidate>,
  opts: {
    readonly systemOneUrl?: string;
    readonly cardPath?: string;
    readonly timeoutMs?: number;
    readonly filesScanned?: number;
    readonly siblingClones?: ReadonlyArray<SiblingCloneHit>;
    readonly hardCopies?: ReadonlyArray<HardCopyHit>;
    readonly zeroCandidateSourceContext?: {
      readonly label: string;
      readonly excerpt: string;
    };
  } = {},
): Promise<SemanticArchGateResult> {
  const card = loadArchGateCard(opts.cardPath);
  const url = opts.systemOneUrl || process.env.AGY_SYSTEMONE_URL || card.engine || DEFAULT_GATE_SYSTEMONE_URL;
  const threshold = card.threshold_p_brittle ?? ARCH_VETO_THRESHOLD;
  const warnThreshold = card.warn_p_brittle ?? ARCH_WARN_THRESHOLD;
  const timeoutMs = opts.timeoutMs ?? GATE_HTTP_TIMEOUT_MS;
  const filesScanned = opts.filesScanned ?? 0;
  const siblingClones = opts.siblingClones ?? [];
  const hardCopies = opts.hardCopies ?? [];

  let systemOneCalls = 0;

  if (candidates.length === 0) {
    // Verify BOTH live :8090 /health readiness AND real target-source adjudication
    // (never a synthetic calibration prompt) so offline System One fails closed while
    // AST-missed brittle patterns are still judged honestly through DecisionMatrix.
    let zeroCandProbBrittle = 0.0;
    let zeroCandProbBenign = 1.0;
    try {
      const healthUrl = new URL("/health", url).toString();
      const resp = await fetch(healthUrl, { signal: AbortSignal.timeout(timeoutMs) });
      if (!resp.ok) {
        return unavailableResult(
          `System One /health returned HTTP ${resp.status}`,
          threshold,
          filesScanned,
          0,
          systemOneCalls,
        );
      }
      const healthRoot = asRecord(await resp.json());
      if (!healthRoot || healthRoot.ok !== true || healthRoot.ready === false) {
        return unavailableResult(
          `System One /health not ready: ${JSON.stringify(healthRoot).slice(0, 160)}`,
          threshold,
          filesScanned,
          0,
          systemOneCalls,
        );
      }
      systemOneCalls += 1;
      const srcLabel = opts.zeroCandidateSourceContext?.label ?? `audited_tree(files=${filesScanned})`;
      const srcExcerpt = (
        opts.zeroCandidateSourceContext?.excerpt ??
        `Audited ${filesScanned} source file(s) with 0 structural AST candidates.`
      ).slice(0, 4_000);
      const baseState = buildGateState(card, []);
      const state = `${baseState}\n\n[TARGET_SOURCE label=${srcLabel}]\n${srcExcerpt}`;
      const judgeRes = await callSystemOneSingleBatch(
        url,
        state,
        {
          target_source_review: {
            type: "choice",
            question: `Inspect target source [${srcLabel}] above (0 AST hits extracted). Does this actual code contain any brittle architecture anti-pattern (fixed wall-clock timeout over active stream, blocking sync sleep or busy-poll loop, stdout brace-scrape or XML regex scrape, or regex-as-intelligence semantic classifier) -> A_BRITTLE_ANTI_PATTERN, OR is it clean benign code -> B_BENIGN_VALID_CODE?`,
            choices: ["A_BRITTLE_ANTI_PATTERN", "B_BENIGN_VALID_CODE"],
          },
        },
        timeoutMs,
      );
      const judged = judgeRes["target_source_review"];
      if (!judged) {
        return unavailableResult(
          "System One missing target_source_review answer",
          threshold,
          filesScanned,
          0,
          systemOneCalls,
        );
      }
      zeroCandProbBrittle = judged.probBrittle;
      zeroCandProbBenign = judged.probBenign;
    } catch (err) {
      return unavailableResult(
        err instanceof Error ? err.message : String(err),
        threshold,
        filesScanned,
        0,
        systemOneCalls,
      );
    }

    const hardDefect = hardCopies.length > 0 || siblingClones.length > 0;
    const effectiveBrittle = hardDefect ? Math.max(zeroCandProbBrittle, 1.0) : zeroCandProbBrittle;
    const isVetoed = hardDefect || effectiveBrittle >= threshold;
    const isWarning = !isVetoed && effectiveBrittle >= warnThreshold;
    const cleanliness = Math.max(0, Math.min(1, 1 - effectiveBrittle));
    const tensor = makeStratifiedTensor(
      ["ast_cleanliness"],
      ["repo"],
      [
        {
          axis: "ast_cleanliness",
          scale: "repo",
          value: cleanliness,
          valid: true,
          source: "semantic_arch_gate",
        },
      ],
    );
    const cell = new DecisionMatrix(threshold, Number((1 - threshold).toFixed(6))).evaluate(
      "RUNTIME_PROVEN",
      [],
      tensor,
      cleanliness,
    );
    const finalVetoed = isVetoed || cell.action === "HARD_DENY";
    const zeroFindings: ArchJudgedFinding[] =
      finalVetoed || isWarning
        ? [
            {
              candidate: {
                id: `zero-cand:${opts.zeroCandidateSourceContext?.label ?? "repo"}`,
                kind: "regex_as_intelligence",
                file: opts.zeroCandidateSourceContext?.label ?? "<audited_tree>",
                line: 1,
                symbol: "<module>",
                snippet: (opts.zeroCandidateSourceContext?.excerpt ?? "").slice(0, 200),
                contextSnippet: (opts.zeroCandidateSourceContext?.excerpt ?? "").slice(0, 400),
                language: "ts",
                detail: "Direct :8090 source review (0 AST candidates)",
              },
              probBrittle: effectiveBrittle,
              probBenign: zeroCandProbBenign,
              vetoed: finalVetoed,
              warning: !finalVetoed && isWarning,
              verdict: finalVetoed ? "ARCH_BRITTLE_DESIGN_VETO" : "WARNING",
            },
          ]
        : [];
    return {
      ok: !finalVetoed,
      exitCode: finalVetoed ? 2 : 0,
      verdict: finalVetoed ? "ARCH_BRITTLE_DESIGN_VETO" : isWarning ? "WARNING" : "CLEAN",
      vetoCode: finalVetoed ? "ARCH_BRITTLE_DESIGN_VETO" : null,
      matrixAction: finalVetoed ? "HARD_DENY" : cell.action,
      matrixScore: finalVetoed ? Number.NEGATIVE_INFINITY : cell.score,
      maxProbBrittle: effectiveBrittle,
      thresholdPBrittle: threshold,
      filesScanned,
      candidatesEvaluated: 0,
      vetoedFindings: finalVetoed ? zeroFindings : [],
      allFindings: zeroFindings,
      siblingClones,
      hardCopies,
      systemOneCalls,
    };
  }

  // Batch all AST candidates in a SINGLE request (chunking only if > 1,000 Qs).
  const chunks = chunkArray(candidates, GATE_BATCH_MAX_QUESTIONS);
  const allFindings: ArchJudgedFinding[] = [];

  for (const chunk of chunks) {
    const state = buildGateState(card, chunk);
    const questions: Record<string, SystemOneChoiceQ> = {};
    for (const c of chunk) {
      questions[c.id] = {
        type: "choice",
        question: `Evaluate AST candidate [${c.id}] (lang=${c.language}, kind=${c.kind}, symbol=${c.symbol}, detail="${c.detail}"). Does this site represent a BRITTLE architecture anti-pattern (fixed wall-clock timeout over active stream, blocking sync sleep or busy-poll loop, stdout brace-scrape or XML regex scrape, or regex-as-intelligence semantic classifier) -> A_BRITTLE_ANTI_PATTERN, OR is it BENIGN valid code (wire-format syntax regex, activity-reset idle watchdog, bounded async retry delay, strict NDJSON line parser) -> B_BENIGN_VALID_CODE?`,
        choices: ["A_BRITTLE_ANTI_PATTERN", "B_BENIGN_VALID_CODE"],
      };
    }

    try {
      systemOneCalls += 1;
      const probs = await callSystemOneSingleBatch(url, state, questions, timeoutMs);
      for (const c of chunk) {
        const res = probs[c.id]!;
        const vetoed = res.probBrittle >= threshold;
        const warning = !vetoed && res.probBrittle >= warnThreshold;
        allFindings.push({
          candidate: c,
          probBrittle: res.probBrittle,
          probBenign: res.probBenign,
          vetoed,
          warning,
          verdict: vetoed ? "ARCH_BRITTLE_DESIGN_VETO" : warning ? "WARNING" : "CLEAN",
        });
      }
    } catch (err) {
      return unavailableResult(
        err instanceof Error ? err.message : String(err),
        threshold,
        filesScanned,
        candidates.length,
        systemOneCalls,
      );
    }
  }

  const vetoedFindings = allFindings.filter((f) => f.vetoed);
  const maxProbBrittle = allFindings.reduce((m, f) => Math.max(m, f.probBrittle), 0);
  const structuralHardVeto = hardCopies.length > 0 || siblingClones.length > 0;
  const effectiveMaxBrittle = structuralHardVeto ? Math.max(maxProbBrittle, 1.0) : maxProbBrittle;

  // Map P(brittle) directly onto immutable @fac/core DecisionMatrix:
  // cleanlinessScore = 1 - effectiveMaxBrittle; denyCeiling = 1 - threshold (0.35).
  // Thus P(brittle) >= 0.65 <=> cleanlinessScore <= 0.35 => HARD_DENY (-Infinity)!
  const cleanlinessScore = 1 - effectiveMaxBrittle;
  const tensor = makeStratifiedTensor(
    ["arch_cleanliness_ratio", "semantic_cleanliness_score"],
    ["ast", "systemone_8090"],
    [
      {
        axis: "arch_cleanliness_ratio",
        scale: "ast",
        value: allFindings.length === 0 ? 1.0 : (allFindings.length - vetoedFindings.length) / allFindings.length,
        valid: true,
        source: "ast_arch_extractor",
      },
      {
        axis: "semantic_cleanliness_score",
        scale: "systemone_8090",
        value: cleanlinessScore,
        valid: true,
        source: "systemone_8090",
      },
    ],
  );

  const denyCeiling = Number((1 - threshold).toFixed(6));
  const semanticFloor = Number(threshold.toFixed(6));
  const matrix = new DecisionMatrix(semanticFloor, denyCeiling);
  const cell = matrix.evaluate("RUNTIME_PROVEN", [], tensor, cleanlinessScore);

  const isVetoed = cell.action === "HARD_DENY" || vetoedFindings.length > 0 || structuralHardVeto;
  const isWarning = !isVetoed && (cell.action === "ESCALATE" || allFindings.some((f) => f.warning));

  return {
    ok: !isVetoed,
    exitCode: isVetoed ? 2 : 0,
    verdict: isVetoed ? "ARCH_BRITTLE_DESIGN_VETO" : isWarning ? "WARNING" : "CLEAN",
    vetoCode: isVetoed ? "ARCH_BRITTLE_DESIGN_VETO" : null,
    matrixAction: isVetoed ? "HARD_DENY" : cell.action,
    matrixScore: isVetoed ? Number.NEGATIVE_INFINITY : cell.score,
    maxProbBrittle: effectiveMaxBrittle,
    thresholdPBrittle: threshold,
    filesScanned,
    candidatesEvaluated: candidates.length,
    vetoedFindings,
    allFindings,
    siblingClones,
    hardCopies,
    systemOneCalls,
  };
}

/**
 * Convenience helper: extract AST candidates from a single in-memory source string and judge via `:8090`.
 */
export async function runSemanticArchGateOnSource(
  source: string,
  filename: string,
  opts: {
    readonly systemOneUrl?: string;
    readonly cardPath?: string;
    readonly timeoutMs?: number;
  } = {},
): Promise<SemanticArchGateResult> {
  const candidates = await extractAstCandidatesForSource(source, filename);
  return evaluateCandidatesWithSemanticGate(candidates, {
    ...opts,
    filesScanned: 1,
    zeroCandidateSourceContext: {
      label: filename,
      excerpt: source.slice(0, 4_000),
    },
  });
}

/**
 * Run full AST extraction + batched `:8090` Semantic Architecture Gate across one or more repo roots.
 */
export async function runSemanticArchGateOnRepos(
  repoRoots: ReadonlyArray<string>,
  opts: {
    readonly systemOneUrl?: string;
    readonly cardPath?: string;
    readonly timeoutMs?: number;
    readonly detectSiblingClones?: boolean;
  } = {},
): Promise<SemanticArchGateResult> {
  const summary = await extractAstCandidatesForRepos(repoRoots, {
    detectSiblingClones: opts.detectSiblingClones ?? repoRoots.length > 1,
  });
  return evaluateCandidatesWithSemanticGate(summary.candidates, {
    systemOneUrl: opts.systemOneUrl,
    cardPath: opts.cardPath,
    timeoutMs: opts.timeoutMs,
    filesScanned: summary.filesScanned,
    siblingClones: summary.siblingClones,
    hardCopies: summary.hardCopies,
    zeroCandidateSourceContext: {
      label: repoRoots.map((r) => path.basename(path.resolve(r))).join(","),
      excerpt: `Scanned ${summary.filesScanned} production source files across [${repoRoots.join(", ")}] with 0 structural AST candidates, ${summary.siblingClones.length} sibling clones, and ${summary.hardCopies.length} hard copies.`,
    },
  });
}

if (import.meta.main) {
  const targets = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const roots = targets.length > 0 ? targets : [process.cwd()];
  const result = await runSemanticArchGateOnRepos(roots);
  const serializable = {
    ...result,
    matrixScore: result.matrixScore === Number.NEGATIVE_INFINITY ? "-Infinity" : result.matrixScore,
  };
  process.stdout.write(`${JSON.stringify(serializable, null, 2)}\n`);
  process.exit(result.exitCode);
}
