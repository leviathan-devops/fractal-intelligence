/**
 * stage1_sopk_filter.ts — Consolidated Batched Live `:8090/v1/systemone` SOPK Filter.
 *
 * Shared single source of truth for `fasb-cli` and `fisb-cli`.
 * Fail-closed design: outage, timeout, non-200 HTTP, or malformed JSON returns
 * `{ ok: false, code: "FASB_SYSTEMONE_UNAVAILABLE" | "FISB_SYSTEMONE_UNAVAILABLE",
 *    canonicalCode: "SYSTEMONE_GATE_UNAVAILABLE", ... }`.
 * RED_FLAG threshold >= 0.65 (`TRIAGE_RED_FLOOR`). Zero `Bun.sleepSync`.
 */

import type { BrainToolName, Stage0InputCard, TriageLane } from "./contracts";

export const DEFAULT_SYSTEMONE_URL = "http://127.0.0.1:8090/v1/systemone";
export const SOPK_TIMEOUT_MS = 4_500;
export const SOPK_BATCH_TIMEOUT_MS = 20_000;
export const TRIAGE_RED_FLOOR = 0.65;
export const TRIAGE_WARN_FLOOR = 0.35;

export const STATE_CHAR_CAP = 8_000;
export const PAYLOAD_BYTE_CAP = 16_000;
const BATCH_CHUNK_LIMIT = 24;
const STAGE1_BATCH_CONCURRENCY = 2;

export type Stage1SopkResult =
  | {
      readonly ok: true;
      readonly triaged: ReadonlyArray<Stage0InputCard>;
      readonly callCount: number;
      readonly probs: Readonly<Record<string, number>>;
    }
  | {
      readonly ok: false;
      readonly code: "FASB_SYSTEMONE_UNAVAILABLE" | "FISB_SYSTEMONE_UNAVAILABLE";
      readonly canonicalCode: "SYSTEMONE_GATE_UNAVAILABLE";
      readonly error: string;
      readonly callCount: number;
    };

interface ChoiceQuestionSpec {
  readonly type: "choice";
  readonly question: string;
  readonly choices: readonly ["A_VIOLATION", "B_CLEAN"];
}

function unavailableCode(
  tool: BrainToolName,
): "FASB_SYSTEMONE_UNAVAILABLE" | "FISB_SYSTEMONE_UNAVAILABLE" {
  return tool === "fasb" ? "FASB_SYSTEMONE_UNAVAILABLE" : "FISB_SYSTEMONE_UNAVAILABLE";
}

function classifyLane(probViolation: number): TriageLane {
  if (probViolation >= TRIAGE_RED_FLOOR) return "RED_FLAG";
  if (probViolation >= TRIAGE_WARN_FLOOR) return "WARNING";
  return "CLEAN";
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function extractViolationProb(answer: unknown, qid: string): number {
  const rec = asRecord(answer);
  if (!rec) {
    throw new Error(`SYSTEMONE_MALFORMED_ANSWER: ${qid} is not an object`);
  }
  const probs = asRecord(rec.probabilities);
  if (!probs) {
    throw new Error(`SYSTEMONE_MISSING_PROBABILITIES: ${qid} lacks probabilities map`);
  }
  const raw = probs["A_VIOLATION"];
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0 || raw > 1) {
    throw new Error(`SYSTEMONE_INVALID_PROBABILITY: ${qid} A_VIOLATION=${String(raw)}`);
  }
  return raw;
}

function buildBoundedPayload(
  state: string,
  questions: Record<string, ChoiceQuestionSpec>,
): string {
  let boundedState = state.slice(0, STATE_CHAR_CAP);
  let payloadStr = JSON.stringify({ state: boundedState, questions });
  while (Buffer.byteLength(payloadStr, "utf-8") > PAYLOAD_BYTE_CAP && boundedState.length > 0) {
    const excess = Buffer.byteLength(payloadStr, "utf-8") - PAYLOAD_BYTE_CAP;
    const shrinkBy = Math.max(64, Math.ceil(excess / 2));
    boundedState = boundedState.slice(0, Math.max(0, boundedState.length - shrinkBy));
    payloadStr = JSON.stringify({ state: boundedState, questions });
  }
  if (Buffer.byteLength(payloadStr, "utf-8") > PAYLOAD_BYTE_CAP) {
    throw new Error(
      `STAGE1_PAYLOAD_OVERFLOW: serialized Stage-1 payload (${Buffer.byteLength(payloadStr, "utf-8")} bytes) exceeds ${PAYLOAD_BYTE_CAP}-byte cap`,
    );
  }
  return payloadStr;
}

function isRetriableSopkError(err: unknown): boolean {
  const name = err instanceof Error ? err.name : "";
  const msg = err instanceof Error ? err.message : String(err);
  return (
    name === "AbortError" ||
    name === "TimeoutError" ||
    /abort|timed?\s*out|ECONNRESET|socket hang up|HTTP_429|HTTP_502|HTTP_503|HTTP_504/i.test(msg)
  );
}

async function postSystemOneBatch(
  url: string,
  state: string,
  questions: Record<string, ChoiceQuestionSpec>,
  timeoutMs: number,
  allowSplit = true,
): Promise<Record<string, number>> {
  const payloadStr = buildBoundedPayload(state, questions);
  const maxAttempts = 5;
  let lastErr: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payloadStr,
        signal: controller.signal,
      });
      if (
        (resp.status === 502 || resp.status === 503 || resp.status === 504 || resp.status === 429) &&
        attempt < maxAttempts - 1
      ) {
        const retryAfterSec = Number.parseFloat(resp.headers.get("retry-after") ?? "");
        const backoffMs = Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? Math.min(12_000, Math.round(retryAfterSec * 1000))
          : Math.min(10_000, Math.round(1000 * Math.pow(2, attempt) + Math.random() * 400));
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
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
        throw new Error("SYSTEMONE_MISSING_ANSWERS: response lacks answers object");
      }

      const out: Record<string, number> = {};
      for (const qid of Object.keys(questions)) {
        if (!(qid in answers)) {
          throw new Error(`SYSTEMONE_MISSING_QID: answer for ${qid} omitted`);
        }
        out[qid] = extractViolationProb(answers[qid], qid);
      }
      return out;
    } catch (err) {
      lastErr = err;
      if (isRetriableSopkError(err) && attempt < maxAttempts - 1) {
        const backoffMs = Math.min(10_000, Math.round(1000 * Math.pow(2, attempt) + Math.random() * 400));
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
        continue;
      }
      const qKeys = Object.keys(questions);
      if (allowSplit && isRetriableSopkError(err) && qKeys.length > 4) {
        const mid = Math.ceil(qKeys.length / 2);
        const leftQs: Record<string, ChoiceQuestionSpec> = {};
        const rightQs: Record<string, ChoiceQuestionSpec> = {};
        for (let i = 0; i < qKeys.length; i++) {
          const k = qKeys[i]!;
          if (i < mid) leftQs[k] = questions[k]!;
          else rightQs[k] = questions[k]!;
        }
        const leftOut = await postSystemOneBatch(url, state, leftQs, timeoutMs, false);
        const rightOut = await postSystemOneBatch(url, state, rightQs, timeoutMs, false);
        return { ...leftOut, ...rightOut };
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("HTTP_503: Service Unavailable after retries");
}

export function extractMpseGoverningDigest(mpseCardText: string, maxChars = 2_800): string {
  const trimmed = mpseCardText.trim();
  if (!trimmed) return "";

  const lines = trimmed.split(/\r?\n/);
  const picked: string[] = [];
  const seen = new Set<string>();
  const addLine = (ln: string) => {
    const clean = ln.trimEnd();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    picked.push(clean);
  };

  let inFrontmatter = false;
  let inMathBlock = false;
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i]!;
    if (i === 0 && ln.trim() === "---") {
      inFrontmatter = true;
      continue;
    }
    if (inFrontmatter) {
      if (ln.trim() === "---") {
        inFrontmatter = false;
        continue;
      }
      if (/^(?:id|name|tldr|impulse_root_cured|anchor)\s*:/.test(ln.trim())) {
        addLine(ln);
      }
      continue;
    }
    if (ln.trim().startsWith("$$")) {
      addLine(ln);
      const dollarPairs = (ln.trim().match(/\$\$/g) ?? []).length;
      if (dollarPairs % 2 === 1) {
        inMathBlock = !inMathBlock;
      }
      continue;
    }
    if (inMathBlock) {
      addLine(ln);
      continue;
    }
    const trimmedLn = ln.trim();
    const upperLn = trimmedLn.toUpperCase();
    const upperWords = new Set(upperLn.split(/[^A-Z0-9_-]+/).filter((w) => w.length > 0));
    const hasNormativeToken =
      trimmedLn.includes("-Infinity") ||
      upperLn.includes("HARD_DENY") ||
      upperLn.includes("VETO") ||
      upperLn.includes("FAIL-CLOSED") ||
      upperLn.includes("FAIL CLOSED") ||
      upperLn.includes("EXIT 2") ||
      upperWords.has("MUST") ||
      upperWords.has("NEVER") ||
      upperWords.has("SHALL");
    if (
      /^#{1,3}\s+/.test(trimmedLn) ||
      trimmedLn.startsWith(">") ||
      trimmedLn.startsWith("- **") ||
      trimmedLn.includes("$") ||
      hasNormativeToken
    ) {
      addLine(ln);
    }
  }

  let digest = picked.join("\n").trim();
  if (digest.length < 200) {
    digest = trimmed;
  }
  return digest.length > maxChars ? `${digest.slice(0, maxChars - 15)}\n...[truncated]` : digest;
}

function buildBatchState(
  tool: BrainToolName,
  contextSummary: string,
  mpseCardText: string,
  batch: ReadonlyArray<Stage0InputCard>,
): string {
  const header = `[TOOL=${tool.toUpperCase()}] ${contextSummary}`;
  const mpseDigest = extractMpseGoverningDigest(mpseCardText, 2800);
  const mpseBlock = `[M_SPEC_GOVERNING_LAWS]\n${mpseDigest}`;
  if (batch.length === 0) {
    return `${header}\n${mpseBlock}\n[CARDS=0] Clean repository calibration sanity probe.`;
  }
  const lines = batch.map((card) => {
    const files = card.targetFiles.slice(0, 5).join(", ");
    const axioms = card.boundAxioms.slice(0, 5).join(", ");
    const claim = card.claimText.replace(/\s+/g, " ").slice(0, 400);
    return `- ${card.cardId} (${card.claimSource}) files=[${files}] axioms=[${axioms}]: ${claim}`;
  });
  return `${header}\n${mpseBlock}\n[J_IN_BATCH]\n${lines.join("\n")}`;
}

/**
 * Triage Stage-0 input cards in batched POST requests against `:8090/v1/systemone`.
 * Always fails closed with `SYSTEMONE_GATE_UNAVAILABLE` on outage or malformed responses.
 */
export async function runStage1SopkFilter(
  cards: ReadonlyArray<Stage0InputCard>,
  opts: {
    tool: BrainToolName;
    systemOneUrl?: string;
    timeoutMs?: number;
    contextSummary: string;
    mpseCardText: string;
  },
): Promise<Stage1SopkResult> {
  if (!opts.mpseCardText || !opts.mpseCardText.trim()) {
    throw new Error(
      `${opts.tool.toUpperCase()}_STAGE1_MISSING_MSPEC: mpseCardText (M_spec) must be non-empty before Stage-1 SOPK triage`,
    );
  }
  const url = opts.systemOneUrl || process.env.AGY_SYSTEMONE_URL || DEFAULT_SYSTEMONE_URL;
  const timeoutMs = opts.timeoutMs ?? (cards.length > 1 ? SOPK_BATCH_TIMEOUT_MS : SOPK_TIMEOUT_MS);
  let callCount = 0;

  if (cards.length === 0) {
    const sanityQid = "__calibration_sanity__";
    const questions: Record<string, ChoiceQuestionSpec> = {
      [sanityQid]: {
        type: "choice",
        question:
          "Calibration sanity check: given 0 candidate violations and the governing M_spec laws in state, does this represent an architectural or cognitive violation?",
        choices: ["A_VIOLATION", "B_CLEAN"],
      },
    };
    const state = buildBatchState(opts.tool, opts.contextSummary, opts.mpseCardText, []);
    callCount += 1;
    try {
      const batchProbs = await postSystemOneBatch(url, state, questions, timeoutMs);
      return {
        ok: true,
        triaged: [],
        callCount,
        probs: batchProbs,
      };
    } catch (err) {
      return {
        ok: false,
        code: unavailableCode(opts.tool),
        canonicalCode: "SYSTEMONE_GATE_UNAVAILABLE",
        error: err instanceof Error ? err.message : String(err),
        callCount,
      };
    }
  }

  interface PreparedBatch {
    readonly state: string;
    readonly questions: Record<string, ChoiceQuestionSpec>;
    readonly qidToCard: Map<string, Stage0InputCard>;
  }
  const preparedBatches: PreparedBatch[] = [];

  for (let offset = 0; offset < cards.length; ) {
    const questions: Record<string, ChoiceQuestionSpec> = {};
    const qidToCard = new Map<string, Stage0InputCard>();
    const chunk: Stage0InputCard[] = [];

    while (offset < cards.length && chunk.length < BATCH_CHUNK_LIMIT) {
      const card = cards[offset]!;
      const qid = card.cardId in questions ? `${card.cardId}#${offset}` : card.cardId;
      const srcPreview = card.claimSource.slice(0, 120);
      const filesPreview = card.targetFiles.slice(0, 5).map((f) => f.slice(0, 120)).join(", ");
      const axiomsPreview = card.boundAxioms.slice(0, 5).map((a) => a.slice(0, 40)).join(", ");
      const candidateQ: ChoiceQuestionSpec = {
        type: "choice",
        question: `Conditioned on M_SPEC_GOVERNING_LAWS, evaluate claim [${card.cardId}] from ${srcPreview} targeting [${filesPreview}] against axioms [${axiomsPreview}]: "${card.claimText.replace(/\s+/g, " ").slice(0, 320)}". Is this a violation (A_VIOLATION) or clean (B_CLEAN)?`,
        choices: ["A_VIOLATION", "B_CLEAN"],
      };
      const candidateQuestions = { ...questions, [qid]: candidateQ };
      const candidateChunk = [...chunk, card];
      const candidateState = buildBatchState(
        opts.tool,
        opts.contextSummary,
        opts.mpseCardText,
        candidateChunk,
      );
      const bodyLen = Buffer.byteLength(
        JSON.stringify({
          state: candidateState.slice(0, STATE_CHAR_CAP),
          questions: candidateQuestions,
        }),
        "utf-8",
      );
      if (bodyLen > PAYLOAD_BYTE_CAP) {
        if (chunk.length > 0) {
          break;
        }
        buildBoundedPayload(candidateState, candidateQuestions);
      }
      questions[qid] = candidateQ;
      qidToCard.set(qid, card);
      chunk.push(card);
      offset++;
    }

    const state = buildBatchState(opts.tool, opts.contextSummary, opts.mpseCardText, chunk);
    preparedBatches.push({ state, questions, qidToCard });
  }

  const batchOutputs: Array<{ triaged: Stage0InputCard[]; probs: Record<string, number> } | null> =
    Array.from({ length: preparedBatches.length }, () => null);
  let cursor = 0;
  let firstError: string | null = null;
  const workerCount = Math.max(1, Math.min(STAGE1_BATCH_CONCURRENCY, preparedBatches.length));

  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (true) {
        if (firstError !== null) return;
        const idx = cursor++;
        if (idx >= preparedBatches.length) return;
        const batch = preparedBatches[idx]!;
        callCount += 1;
        try {
          const batchProbs = await postSystemOneBatch(url, batch.state, batch.questions, timeoutMs);
          const localTriaged: Stage0InputCard[] = [];
          const localProbs: Record<string, number> = {};
          for (const [qid, card] of batch.qidToCard.entries()) {
            const prob = batchProbs[qid]!;
            localProbs[card.cardId] = prob;
            localTriaged.push({
              ...card,
              triageLane: classifyLane(prob),
              sopkProbViolation: prob,
            });
          }
          batchOutputs[idx] = { triaged: localTriaged, probs: localProbs };
        } catch (err) {
          if (firstError === null) {
            firstError = err instanceof Error ? err.message : String(err);
          }
          return;
        }
      }
    }),
  );

  if (firstError !== null) {
    return {
      ok: false,
      code: unavailableCode(opts.tool),
      canonicalCode: "SYSTEMONE_GATE_UNAVAILABLE",
      error: firstError,
      callCount,
    };
  }

  const triaged: Stage0InputCard[] = [];
  const probs: Record<string, number> = {};
  for (const out of batchOutputs) {
    if (!out) continue;
    triaged.push(...out.triaged);
    Object.assign(probs, out.probs);
  }

  return {
    ok: true,
    triaged,
    callCount,
    probs,
  };
}
