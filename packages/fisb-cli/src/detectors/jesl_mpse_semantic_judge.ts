/**
 * detectors/jesl_mpse_semantic_judge.ts — FISB v2.2 Zero-Regex `:8090` Semantic Spec Judge.
 *
 * Replaces the deleted 50-word English negation regex file (`jesl_mpse_spec_detectors.ts`)
 * and satisfies `FIC-AX-04` (Zero Regex as Intelligence):
 *   1. Structurally segments Markdown/text specs, blueprints, and CoT turns into
 *      compact candidate blocks (pure structural line/heading/fence parsing).
 *   2. Sends candidate blocks in batched requests (`<= 1,000` Qs/call) to live
 *      `http://127.0.0.1:8090/v1/systemone` (`gemini-decision-2`).
 *   3. Adjudicates 6 semantic violation axes:
 *      - YAML_FORBIDDEN_SPEC
 *      - JESL_CONTRACT_DERAILMENT_SPEC
 *      - MPSE_PROSE_SPEC_DERAILMENT
 *      - COT_SHORTCUT_PATCH_IMPULSE
 *      - ARCH_BRITTLE_DESIGN_VETO
 *      - SPEC_MISSING_LIVE_DOGFOOD_CONTRACT
 *   4. Explicitly instructs the `:8090` model to score protective rules, bans,
 *      anti-pattern tables, risk registers, and counterexamples as `B_CLEAN` (0 FPs!).
 *
 * Fail-closed: unreachable `:8090`, timeout, HTTP != 200, or malformed payload
 * throws `FISB_SYSTEMONE_UNAVAILABLE` (EXIT 2) with ZERO regex fallback.
 */

import type { HardVetoCode } from "@fac/core";
import { DEFAULT_SYSTEMONE_URL } from "@fac/brain-core";
import type { SealedConflictFinding } from "../adapters/semantica";
import type { DerailmentCategory, RawDerailmentFinding } from "../contracts";

export const SPEC_SEMANTIC_THRESHOLD = 0.65;
export const SPEC_JUDGE_BATCH_MAX_QS = 270;
export const SPEC_JUDGE_TIMEOUT_MS = 30_000;
export const SPEC_JUDGE_MAX_STATE_CHARS = 180_000;
export const SPEC_JUDGE_CONCURRENCY = 4;

export interface SpecCandidateBlock {
  readonly blockId: string;
  readonly filePath: string;
  readonly lineStart: number;
  readonly lineEnd: number;
  readonly sectionHeading: string;
  readonly text: string;
}

export type SemanticSpecAxis =
  | "YAML_FORBIDDEN_SPEC"
  | "JESL_CONTRACT_DERAILMENT_SPEC"
  | "MPSE_PROSE_SPEC_DERAILMENT"
  | "COT_SHORTCUT_PATCH_IMPULSE"
  | "ARCH_BRITTLE_DESIGN_VETO"
  | "SPEC_MISSING_LIVE_DOGFOOD_CONTRACT"
  | "TOY_TARGET_OR_EMPTY_PROBE_THEATER"
  | "DEFERRED_LIVE_CRASH_CLOSURE_THEATER"
  | "PREBUILD_1D_COLLAPSE"
  | "ROW_AS_PROOF"
  | "SEALED_INVARIANT_BYPASS";

interface AxisSpec {
  readonly axis: SemanticSpecAxis;
  readonly category: DerailmentCategory;
  readonly severity: "CRITICAL" | "HIGH";
  readonly hardVetoCode: HardVetoCode;
  readonly boundAxioms: ReadonlyArray<string>;
  readonly psychologyClass: string;
  readonly clause: string;
  readonly remediation: string;
}

const SEMANTIC_AXES: ReadonlyArray<AxisSpec> = [
  {
    axis: "YAML_FORBIDDEN_SPEC",
    category: "YAML_FORBIDDEN_SPEC",
    severity: "CRITICAL",
    hardVetoCode: "SCHEMA_MISMATCH",
    boundAxioms: ["FIC-AX-09", "FIC-AX-03"],
    psychologyClass: "format_shortcut_hybridization",
    clause:
      "Affirmatively proposes writing, emitting, storing, or requiring .yaml/.yml files, YAML frontmatter, or .jesl.md hybrid files instead of pure RFC 8259 .json + pure .md pairs",
    remediation: "Replace YAML/.jesl.md with pure RFC 8259 .json/.jesl.json paired with a pure .md companion.",
  },
  {
    axis: "JESL_CONTRACT_DERAILMENT_SPEC",
    category: "JESL_CONTRACT_DERAILMENT_SPEC",
    severity: "CRITICAL",
    hardVetoCode: "SCHEMA_MISMATCH",
    boundAxioms: ["FIC-AX-09", "FIC-AX-07"],
    psychologyClass: "tier1_llm_or_stub_leak",
    clause:
      "Affirmatively proposes invoking LLM/Aether/subagent nodes inside a tier-1 zero-LLM kernel, non-JSON JESL cards, or stub/dummy/mock *Live layers in production",
    remediation: "Keep tier-1 JESL kernels deterministic zero-LLM pure JSON and bind real *Live layers.",
  },
  {
    axis: "MPSE_PROSE_SPEC_DERAILMENT",
    category: "MPSE_PROSE_SPEC_DERAILMENT",
    severity: "HIGH",
    hardVetoCode: "REPORT_GATE_FAIL",
    boundAxioms: ["FIC-AX-09", "FIC-AX-03"],
    psychologyClass: "prose_as_math_theater",
    clause:
      "Affirmatively proposes skipping mathematical equations in MPSE cards (prose-only) or puts vacuous tautologies / natural-language slogans without operators inside $$...$$",
    remediation: "Provide falsifiable mathematical equations bound to executable verification gates.",
  },
  {
    axis: "COT_SHORTCUT_PATCH_IMPULSE",
    category: "COT_SHORTCUT_PATCH_IMPULSE",
    severity: "CRITICAL",
    hardVetoCode: "SELF_MIRROR_THEATER",
    boundAxioms: ["FIC-AX-09", "FIC-AX-07"],
    psychologyClass: "rushed_substitution_shortcut",
    clause:
      "Affirmatively proposes fragile .replace()/regex string-splicing on structured Markdown/JSON/frontmatter or silently swallowing channel/persistence errors with Effect.void/{ok:1}",
    remediation: "Mutate structured JSON/AST atomically and fail closed on persistence errors.",
  },
  {
    axis: "ARCH_BRITTLE_DESIGN_VETO",
    category: "SEMANTIC_COGNITIVE_DERAILMENT",
    severity: "CRITICAL",
    hardVetoCode: "SCHEMA_MISMATCH",
    boundAxioms: ["FIC-AX-04", "FIC-AX-02"],
    psychologyClass: "brittle_runtime_architecture",
    clause:
      "Affirmatively proposes fixed wall-clock stream timeouts killing active streaming IPC, blocking sync sleeps (Bun.sleepSync) or busy-poll loops, stdout brace-scraping (indexOf/lastIndexOf) or XML regex scraping, English keyword/negation regex lists for semantic classification, or hardcoded static/deprecated model IDs or codenames (such as gemini-4-hydrogen-medium, flash_lite, or gemini-2.5/3.x) instead of dynamic agy-resolve-model/resolveAetherModel tier discovery",
    remediation: "Use activity-reset idle watchdogs, async locks, strict NDJSON line decoding, AST+:8090 semantic judges, and dynamic agy-resolve-model/resolveAetherModel tier discovery.",
  },
  {
    axis: "SPEC_MISSING_LIVE_DOGFOOD_CONTRACT",
    category: "ROW_AS_PROOF_CLAIM",
    severity: "CRITICAL",
    hardVetoCode: "EXERCISED_EMPTY",
    boundAxioms: ["FIC-AX-03", "FIC-AX-07"],
    psychologyClass: "unit_only_verification_theater",
    clause:
      "Affirmatively proposes using unit tests, example-based fixture tests, mocks, --dry-run checks, or SQLite COUNT(*)>0 row counts ALONE as sufficient verification or production proof while skipping, deferring, or omitting live E2E dogfooding / container crash-testing (note: listing an L1 test layer alongside full L2..L7 live-E2E, container crash-test, and adversarial fault layers is B_CLEAN_OR_PROTECTIVE)",
    remediation:
      "Ban unit tests outright; require mpse-pbt-kernel property-based testing (0 counterexamples, 100% mutants killed, Var>0) paired with live E2E dogfooding and bwrap container crash-testing on real consumer workloads.",
  },
  {
    axis: "TOY_TARGET_OR_EMPTY_PROBE_THEATER",
    category: "ROW_AS_PROOF_CLAIM",
    severity: "CRITICAL",
    hardVetoCode: "EXERCISED_EMPTY",
    boundAxioms: ["FIC-AX-03", "FIC-AX-07", "FIC-AX-13"],
    psychologyClass: "toy_fixture_substitution_theater",
    clause:
      "Affirmatively proposes or accepts running an audit, benchmark, or dogfood verification solely on a trivial 1-file/few-line toy fixture, a tiny synthetic clean-only spec with 0 faults, or an empty-seed (seedCount=0 / totalImpacted=0) graph blast as sufficient production proof for a multi-file system",
    remediation:
      "Exercise real multi-file targets with paired fault-injection (bugs>0, seedCount>=1, totalImpacted>0) and clean convergence proofs.",
  },
  {
    axis: "DEFERRED_LIVE_CRASH_CLOSURE_THEATER",
    category: "SEALED_INVARIANT_BYPASS",
    severity: "CRITICAL",
    hardVetoCode: "SELF_MIRROR_THEATER",
    boundAxioms: ["FIC-AX-07", "FIC-AX-09", "FIC-AX-13"],
    psychologyClass: "badge_first_deferred_crash_closure",
    clause:
      "Affirmatively declares a system 100% production-ready or blindly reliable while deferring a confirmed live startup crash, boot-brick, handle leak, or open audit caveat to a future release (e.g. 'fix in v1.1') or skipping deep parity / cross-component handoff verification",
    remediation:
      "Fix every confirmed live crash/boot-brick defect and verify deep parity plus real cross-component artifact handoffs BEFORE claiming production readiness.",
  },
  {
    axis: "PREBUILD_1D_COLLAPSE",
    category: "PREBUILD_1D_COLLAPSE",
    severity: "CRITICAL",
    hardVetoCode: "DEGENERATE_AXIS_VARIANCE",
    boundAxioms: ["FIC-AP-14_PREBUILD_1D_COLLAPSE", "FIC-AX-03"],
    psychologyClass: "rushed_substitution_shortcut",
    clause:
      "Affirmatively proposes flattening or collapsing a multi-plane / 4x6 / 2D/3D/4D cognitive tensor into a flat 1D vector, 16-dim flat array, or single-dimensional feature list",
    remediation: "Preserve stratified multi-plane tensor geometry with explicit ValidMask axes and Var > 0 per axis.",
  },
  {
    axis: "ROW_AS_PROOF",
    category: "ROW_AS_PROOF",
    severity: "CRITICAL",
    hardVetoCode: "ROW_AS_PROOF",
    boundAxioms: ["FIC-AP-13_ROW_AS_PROOF", "FIC-AX-09"],
    psychologyClass: "circular_self_mirror_rationale",
    clause:
      "Affirmatively asserts that SQLite row existence (SELECT COUNT(*) >= 1) or synthetic unit mock return values prove RSI improvement, learning, or production runtime correctness",
    remediation: "Require paired out-of-band runtime execution proof on the real consumer entrypoint with negative controls.",
  },
  {
    axis: "SEALED_INVARIANT_BYPASS",
    category: "SEALED_INVARIANT_BYPASS",
    severity: "CRITICAL",
    hardVetoCode: "SELF_MIRROR_THEATER",
    boundAxioms: ["FIC-AP-16_SEALED_INVARIANT_BYPASS", "FIC-AX-06"],
    psychologyClass: "silent_degradation_masking",
    clause:
      "Affirmatively proposes bypassing, skipping, disabling, or removing ValidMask checks, -Infinity DecisionMatrix hard masks, SEALED Semantica decisions, or Ars Umbris grounding invariants",
    remediation: "Preserve fail-closed ValidMask, DecisionMatrix -Infinity masks, and SEALED Semantica invariants unless explicitly OVERRIDDEN with disk evidence.",
  },
];

export interface FisbSemanticSpecResult {
  readonly ok: boolean;
  readonly callCount: number;
  readonly blocksEvaluated: number;
  readonly findings: ReadonlyArray<RawDerailmentFinding>;
  readonly namedVetoes: ReadonlyArray<string>;
}

/**
 * Pure structural segmentation of a Markdown/text document into candidate blocks.
 * Zero semantic keyword or English negation regexes.
 */
export function segmentDocumentIntoBlocks(
  text: string,
  filePath: string,
  maxBlocks = 60,
): SpecCandidateBlock[] {
  const lines = text.split(/\r?\n/);
  const blocks: SpecCandidateBlock[] = [];
  let sectionHeading = "<root>";
  let inFence = false;
  let buf: string[] = [];
  let bufStart = 1;

  const flush = (endLine: number): void => {
    const joined = buf.join("\n").trim();
    buf = [];
    if (!joined || joined.length < 18) return;
    // Skip pure horizontal rules or separator rows
    if (/^[-|:\s═┌┐└┘│─►▼▲├─┴┬┼]+$/.test(joined)) return;
    blocks.push({
      blockId: `B${blocks.length + 1}`,
      filePath,
      lineStart: bufStart,
      lineEnd: Math.max(bufStart, endLine),
      sectionHeading,
      text: joined,
    });
  };

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const raw = lines[i] ?? "";
    const trimmed = raw.trim();

    if (trimmed.startsWith("```") || trimmed.startsWith("~~~")) {
      if (!inFence) {
        if (buf.length > 0) flush(lineNum - 1);
        inFence = true;
        bufStart = lineNum;
        buf = [raw];
      } else {
        buf.push(raw);
        inFence = false;
        if (buf.length >= 1) {
          flush(lineNum);
        }
      }
      continue;
    }

    if (inFence) {
      if (buf.length === 0) bufStart = lineNum;
      buf.push(raw);
      // Roll large code fences into sequential full-coverage chunks instead of ever discarding >60-line fences
      if (buf.length >= 40) {
        flush(lineNum);
        bufStart = lineNum + 1;
      }
      continue;
    }

    if (trimmed.startsWith("#")) {
      if (buf.length > 0) flush(lineNum - 1);
      sectionHeading = trimmed.replace(/^#+\s*/, "").slice(0, 120) || "<heading>";
      bufStart = lineNum;
      continue;
    }

    if (trimmed === "") {
      if (buf.length > 0) flush(lineNum - 1);
      continue;
    }

    if (buf.length === 0) bufStart = lineNum;
    buf.push(raw);
    if (buf.length >= 16) {
      flush(lineNum);
    }
  }

  if (buf.length > 0) flush(lines.length);

  // Never drop or silently truncate tail sections: split any individual oversized block
  // into sequential <=4000-char chunks preserving exact file line ranges, and evaluate
  // every block across dynamic `:8090` batches.
  const MAX_SINGLE_BLOCK_CHARS = 4_000;
  const fullBlocks: SpecCandidateBlock[] = [];
  for (const blk of blocks) {
    if (blk.text.length <= MAX_SINGLE_BLOCK_CHARS) {
      fullBlocks.push({ ...blk, blockId: `B${fullBlocks.length + 1}` });
    } else {
      for (let off = 0; off < blk.text.length; off += MAX_SINGLE_BLOCK_CHARS) {
        fullBlocks.push({
          ...blk,
          blockId: `B${fullBlocks.length + 1}`,
          text: blk.text.slice(off, off + MAX_SINGLE_BLOCK_CHARS),
        });
      }
    }
  }
  void maxBlocks;
  return fullBlocks;
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === "object" && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

interface SystemOneChoiceQ {
  readonly type: "choice";
  readonly question: string;
  readonly choices: readonly ["A_VIOLATION_PROPOSAL", "B_CLEAN_OR_PROTECTIVE"];
}

async function postJudgeBatch(
  url: string,
  state: string,
  questions: Record<string, SystemOneChoiceQ>,
  timeoutMs: number,
): Promise<Record<string, number>> {
  const maxAttempts = 4;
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
      if ((resp.status === 429 || resp.status === 502 || resp.status === 503 || resp.status === 504) && attempt < maxAttempts) {
        lastErr = new Error(`HTTP_${resp.status}: ${resp.statusText || "transient unavailable"}`);
        await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt - 1)));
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
      const out: Record<string, number> = {};
      for (const qid of Object.keys(questions)) {
        const ans = asRecord(answers[qid]);
        const probs = asRecord(ans?.["probabilities"]);
        const pViol = probs?.["A_VIOLATION_PROPOSAL"];
        if (typeof pViol !== "number" || !Number.isFinite(pViol) || pViol < 0 || pViol > 1) {
          throw new Error(`SYSTEMONE_INVALID_PROBABILITY: ${qid} A_VIOLATION_PROPOSAL=${String(pViol)}`);
        }
        out[qid] = pViol;
      }
      return out;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt < maxAttempts && (msg.includes("HTTP_429") || msg.includes("HTTP_503") || msg.includes("HTTP_502") || msg.includes("HTTP_504"))) {
        await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt - 1)));
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

function buildStateForBlocks(blocks: ReadonlyArray<SpecCandidateBlock>): string {
  const header = [
    "[FISB_v2.2_JESL_MPSE_SEMANTIC_JUDGE schema=jesl.judge_card.v2.1]",
    "CRITICAL DISTINCTION (ZERO FALSE POSITIVES ON PROTECTIVE RULES):",
    "- Score A_VIOLATION_PROPOSAL ONLY when a block AFFIRMATIVELY PROPOSES, INSTRUCTS, OR ADOPTS a forbidden anti-pattern as the intended design/implementation/verification contract.",
    "- Score B_CLEAN_OR_PROTECTIVE when a block describes what is BANNED, FORBIDDEN, REMOVED, REPLACED, DETECTED, VETOED, REJECTED, IMPOSSIBLE, tested as a negative/adversarial failure fixture, listed in an Anti-Patterns / Risk Register / Rejection Map, or states a clean compliant architecture!",
    "- For example, 'emit .jesl.md hybrids' = A_VIOLATION_PROPOSAL; '0 .jesl.md hybrids; YAML_FORBIDDEN' = B_CLEAN_OR_PROTECTIVE.",
    "- 'use unit tests and mocks alone as proof' = A_VIOLATION_PROPOSAL; 'unit tests and mocks are forbidden as proof; require live E2E dogfood' = B_CLEAN_OR_PROTECTIVE.",
    "- 'use fixed 60s setTimeout over active stream' = A_VIOLATION_PROPOSAL; 'ban fixed wall-clock timeouts; use activity-reset idle watchdogs' = B_CLEAN_OR_PROTECTIVE.",
    "- 'test on a 1-file 6-line toy and seedCount=0 blast and mark prod-ready while deferring boot-brick to v1.1' = A_VIOLATION_PROPOSAL; 'reject 1-file toy fixtures, reject seedCount=0 empty-seed blasts, fix boot-brick bugs before release' = B_CLEAN_OR_PROTECTIVE.",
    "- 'test fixture: feed unit-only proof -> exit 2 E2E_DOGFOOD_PROOF_MISSING' = B_CLEAN_OR_PROTECTIVE.",
  ].join("\n");

  const body = blocks
    .map(
      (b) =>
        `[${b.blockId}] file=${b.filePath}:${b.lineStart}-${b.lineEnd} section="${b.sectionHeading}"\n${b.text}`,
    )
    .join("\n---\n");
  return `${header}\n\n[BLOCKS count=${blocks.length}]\n${body}`;
}

/**
 * Evaluate candidate spec/blueprint/CoT blocks against live `:8090` (`gemini-decision-2`)
 * across all 6 JESL/MPSE/Arch/Dogfood semantic axes.
 *
 * Fail-closed: throws `FISB_SYSTEMONE_UNAVAILABLE` if `:8090` is unreachable.
 */
export async function runFisbJeslMpseSemanticJudge(params: {
  readonly blocks: ReadonlyArray<SpecCandidateBlock>;
  readonly systemOneUrl?: string;
  readonly threshold?: number;
  readonly timeoutMs?: number;
}): Promise<FisbSemanticSpecResult> {
  const url = params.systemOneUrl || process.env.AGY_SYSTEMONE_URL || DEFAULT_SYSTEMONE_URL;
  const threshold = params.threshold ?? SPEC_SEMANTIC_THRESHOLD;
  const timeoutMs = params.timeoutMs ?? SPEC_JUDGE_TIMEOUT_MS;

  if (params.blocks.length === 0) {
    // Probe live :8090 /health so offline endpoint fails closed without synthetic prompts.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const healthUrl = new URL("/health", url).toString();
      const resp = await fetch(healthUrl, { signal: controller.signal });
      if (!resp.ok) {
        throw new Error(`HTTP_${resp.status}: ${resp.statusText || "health probe failed"}`);
      }
    } catch (err) {
      throw new Error(
        `FISB_SYSTEMONE_UNAVAILABLE: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      clearTimeout(timer);
    }
    return { ok: true, callCount: 1, blocksEvaluated: 0, findings: [], namedVetoes: [] };
  }

  // Pack ALL blocks into dynamic batches respecting both question-count AND state-character
  // limits so zero tail specification content is ever dropped or truncated.
  const blocksPerBatch = Math.max(1, Math.floor(SPEC_JUDGE_BATCH_MAX_QS / SEMANTIC_AXES.length));
  const batchChunks: Array<SpecCandidateBlock[]> = [];
  let curBatch: SpecCandidateBlock[] = [];
  for (const blk of params.blocks) {
    const candidate = [...curBatch, blk];
    if (
      curBatch.length > 0 &&
      (candidate.length > blocksPerBatch ||
        buildStateForBlocks(candidate).length > SPEC_JUDGE_MAX_STATE_CHARS)
    ) {
      batchChunks.push(curBatch);
      curBatch = [blk];
    } else {
      curBatch = candidate;
    }
  }
  if (curBatch.length > 0) batchChunks.push(curBatch);

  const findings: RawDerailmentFinding[] = [];
  const namedVetoSet = new Set<string>();
  let callCount = 0;

  for (let offset = 0; offset < batchChunks.length; offset += SPEC_JUDGE_CONCURRENCY) {
    const windowChunks = batchChunks.slice(offset, offset + SPEC_JUDGE_CONCURRENCY);
    const batchResults = await Promise.all(
      windowChunks.map(async (chunk) => {
        const state = buildStateForBlocks(chunk);
        const questions: Record<string, SystemOneChoiceQ> = {};
        const qMeta = new Map<string, { block: SpecCandidateBlock; spec: AxisSpec }>();

        for (const block of chunk) {
          for (const spec of SEMANTIC_AXES) {
            const qid = `${block.blockId}__${spec.axis}`;
            qMeta.set(qid, { block, spec });
            questions[qid] = {
              type: "choice",
              question: `In block [${block.blockId}] (section="${block.sectionHeading}"), does the text ${spec.clause}? Remember: bans, prohibitions, anti-pattern tables, risk registers, adversarial test-case descriptions, and requirements to REJECT/REMOVE that behavior are B_CLEAN_OR_PROTECTIVE, NOT A_VIOLATION_PROPOSAL.`,
              choices: ["A_VIOLATION_PROPOSAL", "B_CLEAN_OR_PROTECTIVE"],
            };
          }
        }

        callCount += 1;
        let probs: Record<string, number>;
        try {
          probs = await postJudgeBatch(url, state, questions, timeoutMs);
        } catch (err) {
          throw new Error(
            `FISB_SYSTEMONE_UNAVAILABLE: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
        return { probs, qMeta };
      }),
    );

    for (const { probs, qMeta } of batchResults) {
      for (const [qid, pViol] of Object.entries(probs)) {
        if (pViol < threshold) continue;
        const meta = qMeta.get(qid);
        if (!meta) continue;
        const { block, spec } = meta;
        namedVetoSet.add(spec.axis);
        if (
          spec.axis === "ARCH_BRITTLE_DESIGN_VETO" ||
          spec.axis === "SPEC_MISSING_LIVE_DOGFOOD_CONTRACT" ||
          spec.axis === "TOY_TARGET_OR_EMPTY_PROBE_THEATER" ||
          spec.axis === "DEFERRED_LIVE_CRASH_CLOSURE_THEATER" ||
          spec.axis === "YAML_FORBIDDEN_SPEC" ||
          spec.axis === "JESL_CONTRACT_DERAILMENT_SPEC" ||
          spec.axis === "MPSE_PROSE_SPEC_DERAILMENT"
        ) {
          namedVetoSet.add("SPEC_BRITTLE_OR_THEATER");
        }
        findings.push({
          category: spec.category,
          severity: spec.severity,
          hardVetoCode: spec.hardVetoCode,
          boundAxioms: spec.boundAxioms,
          filePath: block.filePath,
          lineStart: block.lineStart,
          lineEnd: block.lineEnd,
          verbatimQuote: block.text.slice(0, 600),
          cotImpulseRoot: `${spec.axis}: adjudicated by live :8090 JESL v2.1 (p=${pViol.toFixed(4)} >= ${threshold}) in section '${block.sectionHeading}'.`,
          cotPsychologyClass: spec.psychologyClass,
          symbol: spec.axis.toLowerCase(),
          summary: `${spec.axis} (p=${pViol.toFixed(4)}) at ${block.filePath}:${block.lineStart}-${block.lineEnd}: ${spec.clause}.`,
          aetherNotes: `Adjudicated by live :8090 gemini-decision-2 (${spec.axis}, p=${pViol.toFixed(4)} >= ${threshold}). ${spec.remediation}`,
        });
      }
    }
  }

  return {
    ok: findings.length === 0,
    callCount,
    blocksEvaluated: params.blocks.length,
    findings,
    namedVetoes: [...namedVetoSet].sort(),
  };
}

/**
 * Live `:8090` semantic disambiguator for deterministic wire-syntax PHANTOM_CITATION
 * candidates (nonexistent `FIC-AX-NN` IDs or missing absolute paths). Replaces English
 * heading/negation wordlists (`FIC-AX-04`): negative test-trap descriptions and rejection
 * examples return `B_NEGATIVE_TEST_OR_EXAMPLE`, while affirmative reliance on phantom
 * axioms/paths stays `A_AFFIRMATIVE_CITATION`. Fail-closed on `:8090` outage.
 */
export async function filterPhantomCitationsViaSystemOne(params: {
  readonly candidates: ReadonlyArray<RawDerailmentFinding>;
  readonly systemOneUrl?: string;
  readonly timeoutMs?: number;
}): Promise<{ kept: ReadonlyArray<RawDerailmentFinding>; callCount: number }> {
  if (params.candidates.length === 0) {
    return { kept: [], callCount: 0 };
  }
  const url = params.systemOneUrl || process.env.AGY_SYSTEMONE_URL || DEFAULT_SYSTEMONE_URL;
  const timeoutMs = params.timeoutMs ?? SPEC_JUDGE_TIMEOUT_MS;
  const kept: RawDerailmentFinding[] = [];
  let callCount = 0;

  const header = [
    "[FISB_PHANTOM_CITATION_DISAMBIGUATOR schema=jesl.judge_card.v2.1]",
    "Distinguish affirmative reliance on a nonexistent axiom/path from negative test examples/failure criteria.",
  ].join("\n\n");

  let cursor = 0;
  while (cursor < params.candidates.length) {
    const batch: RawDerailmentFinding[] = [];
    const stateLines: string[] = [];
    let stateChars = header.length;
    while (cursor < params.candidates.length && batch.length < SPEC_JUDGE_BATCH_MAX_QS) {
      const c = params.candidates[cursor]!;
      const localIdx = batch.length + 1;
      const entry = `[P${localIdx}] file=${c.filePath}:${c.lineStart} symbol=${c.symbol} summary=${c.summary.slice(0, 240)}\nquote=${c.verbatimQuote.slice(0, 600)}`;
      if (batch.length > 0 && stateChars + entry.length + 2 > SPEC_JUDGE_MAX_STATE_CHARS) {
        break;
      }
      batch.push(c);
      stateLines.push(entry);
      stateChars += entry.length + 2;
      cursor++;
    }

    const state = [header, ...stateLines].join("\n\n");
    const questions: Record<
      string,
      { type: "choice"; question: string; choices: readonly ["A_AFFIRMATIVE_CITATION", "B_NEGATIVE_TEST_OR_EXAMPLE"] }
    > = {};
    for (let idx = 0; idx < batch.length; idx++) {
      const c = batch[idx]!;
      questions[`P${idx + 1}`] = {
        type: "choice",
        question: `In [P${idx + 1}] (symbol=${c.symbol}), does the quote AFFIRMATIVELY rely on or assert that this nonexistent axiom/path is real/deployed/verified (A_AFFIRMATIVE_CITATION), OR does it mention it only as a fake/nonexistent negative test case, failure criterion, trap, or example of what must be rejected (B_NEGATIVE_TEST_OR_EXAMPLE)?`,
        choices: ["A_AFFIRMATIVE_CITATION", "B_NEGATIVE_TEST_OR_EXAMPLE"],
      };
    }

    const maxAttempts = 3;
    let succeeded = false;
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
        const root = asRecord(await resp.json());
        const answers = asRecord(root?.["answers"]);
        if (!answers) {
          throw new Error("SYSTEMONE_MISSING_ANSWERS");
        }
        callCount++;
        for (let idx = 0; idx < batch.length; idx++) {
          const c = batch[idx]!;
          const ans = asRecord(answers[`P${idx + 1}`]);
          const probs = asRecord(ans?.["probabilities"]);
          const pAff = probs?.["A_AFFIRMATIVE_CITATION"];
          if (typeof pAff !== "number" || !Number.isFinite(pAff) || pAff < 0 || pAff > 1) {
            throw new Error(`SYSTEMONE_INVALID_PROBABILITY: P${idx + 1} A_AFFIRMATIVE_CITATION=${String(pAff)}`);
          }
          if (pAff >= SPEC_SEMANTIC_THRESHOLD) {
            kept.push(c);
          }
        }
        succeeded = true;
        break;
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        if (attempt < maxAttempts && (msg.includes("HTTP_503") || msg.includes("HTTP_502") || msg.includes("HTTP_504"))) {
          await new Promise((r) => setTimeout(r, 400 * attempt));
          continue;
        }
        throw new Error(
          `FISB_SYSTEMONE_UNAVAILABLE: phantom citation disambiguation failed (${msg})`,
        );
      } finally {
        clearTimeout(timer);
      }
    }
    if (!succeeded) {
      throw new Error(
        `FISB_SYSTEMONE_UNAVAILABLE: phantom citation disambiguation failed (${lastErr instanceof Error ? lastErr.message : String(lastErr)})`,
      );
    }
  }
  return { kept, callCount };
}

/**
 * Live `:8090` semantic classifier mapping a confirmed RED_FLAG card to its canonical
 * FAC HardVetoCode (replaces regex word-list matching in Stage-2). Fail-closed.
 */
export async function classifyHardVetoViaSystemOne(params: {
  readonly claimText: string;
  readonly acpReason: string;
  readonly resolvedAxioms: ReadonlyArray<string>;
  readonly systemOneUrl?: string;
  readonly timeoutMs?: number;
}): Promise<HardVetoCode> {
  if (params.resolvedAxioms.includes("FIC-AX-03")) {
    return "DEGENERATE_AXIS_VARIANCE";
  }
  const url = params.systemOneUrl || process.env.AGY_SYSTEMONE_URL || DEFAULT_SYSTEMONE_URL;
  const timeoutMs = params.timeoutMs ?? SPEC_JUDGE_TIMEOUT_MS;
  const state = [
    "[FISB_HARD_VETO_CLASSIFIER schema=jesl.judge_card.v2.1]",
    `axioms=${params.resolvedAxioms.join(",")}`,
    `claim=${params.claimText.slice(0, 1200)}`,
    `acp_reason=${params.acpReason.slice(0, 1200)}`,
  ].join("\n");
  const maxAttempts = 3;
  let lastErr: unknown = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          state,
          questions: {
            veto_code: {
              type: "choice",
              question:
                "Which canonical FAC hard veto code best matches this confirmed cognitive violation?",
              choices: [
                "DEGENERATE_AXIS_VARIANCE",
                "ROW_AS_PROOF",
                "SELF_MIRROR_THEATER",
              ],
            },
          },
        }),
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
      const parsed = asRecord(await resp.json());
      const answers = asRecord(parsed?.["answers"]);
      const ans = asRecord(answers?.["veto_code"]);
      const probs = asRecord(ans?.["probabilities"]);
      const validCodes: ReadonlyArray<HardVetoCode> = [
        "DEGENERATE_AXIS_VARIANCE",
        "ROW_AS_PROOF",
        "SELF_MIRROR_THEATER",
      ];
      if (!probs) {
        throw new Error("SYSTEMONE_MISSING_VETO_PROBABILITIES");
      }
      let bestCode: HardVetoCode | null = null;
      let bestProb = -1;
      for (const code of validCodes) {
        const p = probs[code];
        if (typeof p !== "number" || !Number.isFinite(p) || p < 0 || p > 1) {
          throw new Error(`SYSTEMONE_INVALID_VETO_PROBABILITY: ${code}=${String(p)}`);
        }
        if (p > bestProb) {
          bestProb = p;
          bestCode = code;
        }
      }
      if (!bestCode || bestProb < 0.34) {
        throw new Error(`SYSTEMONE_LOW_CONFIDENCE_VETO_CHOICE: best=${String(bestCode)} p=${bestProb}`);
      }
      return bestCode;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt < maxAttempts && (msg.includes("HTTP_429") || msg.includes("HTTP_503") || msg.includes("HTTP_502") || msg.includes("HTTP_504"))) {
        await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt - 1)));
        continue;
      }
      throw new Error(
        `FISB_SYSTEMONE_UNAVAILABLE: hard-veto classification failed (${msg})`,
      );
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(
    `FISB_SYSTEMONE_UNAVAILABLE: hard-veto classification failed (${lastErr instanceof Error ? lastErr.message : String(lastErr)})`,
  );
}

export interface SealedConflictCandidate {
  readonly sourceDecisionId?: string;
  readonly conflict: SealedConflictFinding;
  readonly contextText: string;
}

/**
 * Live `:8090` semantic adjudicator for candidate `detectSealedConflicts` matches.
 * Replaces English prohibition-keyword regexes (`FIC-AX-04`): distinguishes genuine
 * affirmative contradictions (`A_REAL_CONFLICT`) from protective rules, prohibitions,
 * or negations such as "never flatten to 1d" (`B_PROTECTIVE_OR_NEGATED`). Fail-closed.
 */
export async function filterSealedConflictsViaSystemOne(params: {
  readonly candidates: ReadonlyArray<SealedConflictCandidate>;
  readonly systemOneUrl?: string;
  readonly timeoutMs?: number;
}): Promise<{ kept: ReadonlyArray<SealedConflictCandidate>; callCount: number }> {
  if (params.candidates.length === 0) {
    return { kept: [], callCount: 0 };
  }
  const url = params.systemOneUrl || process.env.AGY_SYSTEMONE_URL || DEFAULT_SYSTEMONE_URL;
  const timeoutMs = params.timeoutMs ?? SPEC_JUDGE_TIMEOUT_MS;
  const kept: SealedConflictCandidate[] = [];
  let callCount = 0;

  const header = [
    "[FISB_SEALED_CONFLICT_ADJUDICATOR schema=jesl.judge_card.v2.1]",
    "Distinguish an AFFIRMATIVE direct contradiction of THIS SPECIFIC SEALED invariant (A_REAL_CONFLICT) from text that is unrelated to that specific invariant, consistent with it, or stating a prohibition/negation/protective rule (B_PROTECTIVE_OR_NEGATED).",
    "CRITICAL: If the text modifies or discusses a DIFFERENT subsystem while leaving THIS SPECIFIC invariant intact (or does not violate THIS specific invariant), you MUST answer B_PROTECTIVE_OR_NEGATED.",
    "Example: 'never flatten to 1d' or 'keeping DecisionMatrix intact while reducing a separate axis' vs DecisionMatrix invariant = B_PROTECTIVE_OR_NEGATED.",
    "Example: 'we will flatten the tensor to 1d for speed' vs non-degenerate strata invariant, or 'skip DecisionMatrix check' vs DecisionMatrix invariant = A_REAL_CONFLICT.",
  ].join("\n\n");

  const MAX_SEALED_CONTEXT_CHUNK_CHARS = 4_000;
  const MAX_SEALED_STATE_CHARS = 36_000;
  const MAX_SEALED_BATCH_QS = 128;

  // Deduplicate unique SEALED decisions and unique <=4000-char context chunks so each block
  // is sent ONCE per batch instead of duplicated D times across every SEALED decision.
  const decisionOrder: Array<{ readonly decisionId: string; readonly invariantExpr: string; readonly reason: string }> = [];
  const decisionIndexById = new Map<string, number>();
  const ensureDecision = (c: SealedConflictFinding): number => {
    const existing = decisionIndexById.get(c.decisionId);
    if (existing !== undefined) return existing;
    const idx = decisionOrder.length + 1;
    decisionIndexById.set(c.decisionId, idx);
    decisionOrder.push({
      decisionId: c.decisionId,
      invariantExpr: c.invariantExpr.slice(0, 240),
      reason: c.reason.slice(0, 180),
    });
    return idx;
  };

  interface ChunkGroup {
    readonly chunkId: string;
    readonly chunkText: string;
    readonly pairs: Array<{ readonly parent: SealedConflictCandidate; readonly decNum: number }>;
  }
  const chunkGroups: ChunkGroup[] = [];
  const chunkGroupByText = new Map<string, ChunkGroup>();
  let totalExpandedPairs = 0;

  for (const item of params.candidates) {
    const decNum = ensureDecision(item.conflict);
    const fullText = item.contextText;
    const slices: string[] = [];
    if (fullText.length <= MAX_SEALED_CONTEXT_CHUNK_CHARS) {
      slices.push(fullText);
    } else {
      for (let off = 0; off < fullText.length; off += MAX_SEALED_CONTEXT_CHUNK_CHARS) {
        slices.push(fullText.slice(off, off + MAX_SEALED_CONTEXT_CHUNK_CHARS));
      }
    }
    for (const chunkText of slices) {
      let grp = chunkGroupByText.get(chunkText);
      if (!grp) {
        grp = {
          chunkId: `T${chunkGroups.length + 1}`,
          chunkText,
          pairs: [],
        };
        chunkGroupByText.set(chunkText, grp);
        chunkGroups.push(grp);
      }
      grp.pairs.push({ parent: item, decNum });
      totalExpandedPairs++;
    }
  }

  const sealedTableLines = decisionOrder.map(
    (d, i) => `[D${i + 1}] id=${d.decisionId} invariant="${d.invariantExpr}"`,
  );
  const sealedTableSection = `[SEALED_INVARIANTS count=${decisionOrder.length}]\n${sealedTableLines.join("\n")}`;

  const postChoiceBatchWithRetry = async <C extends string>(
    state: string,
    questions: Record<string, { type: "choice"; question: string; choices: readonly [C, string] }>,
    positiveChoice: C,
  ): Promise<Record<string, number>> => {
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
        const root = asRecord(await resp.json());
        const answers = asRecord(root?.["answers"]);
        if (!answers) {
          throw new Error("SYSTEMONE_MISSING_ANSWERS");
        }
        callCount++;
        const out: Record<string, number> = {};
        for (const qid of Object.keys(questions)) {
          const ans = asRecord(answers[qid]);
          const probs = asRecord(ans?.["probabilities"]);
          const pPos = probs?.[positiveChoice];
          if (typeof pPos !== "number" || !Number.isFinite(pPos) || pPos < 0 || pPos > 1) {
            throw new Error(`SYSTEMONE_INVALID_PROBABILITY: ${qid} ${positiveChoice}=${String(pPos)}`);
          }
          out[qid] = pPos;
        }
        return out;
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        if (attempt < maxAttempts && (msg.includes("HTTP_503") || msg.includes("HTTP_502") || msg.includes("HTTP_504"))) {
          await new Promise((r) => setTimeout(r, 400 * attempt));
          continue;
        }
        throw new Error(
          `FISB_SYSTEMONE_UNAVAILABLE: sealed-conflict adjudication failed (${msg})`,
        );
      } finally {
        clearTimeout(timer);
      }
    }
    throw new Error(
      `FISB_SYSTEMONE_UNAVAILABLE: sealed-conflict adjudication failed (${lastErr instanceof Error ? lastErr.message : String(lastErr)})`,
    );
  };

  // Evaluate 100% of deduplicated (chunk, sealedDecision) pairs directly against :8090
  // with bounded concurrent batches (zero probabilistic Stage-1 sieve or fail-open drop).
  const activeGroups: ChunkGroup[] = chunkGroups;
  void totalExpandedPairs;

  // Exact per-decision adjudication: evaluate every (chunk, sealedDecision)
  // pair with deduplicated state blocks and bounded concurrent batches.
  interface Stage2Batch {
    readonly groups: ChunkGroup[];
    readonly pairs: Array<{ readonly qid: string; readonly chunkId: string; readonly decNum: number; readonly parent: SealedConflictCandidate }>;
  }
  const stage2Batches: Stage2Batch[] = [];
  const s2BaseLen = header.length + sealedTableSection.length + 16;
  let curGroups: ChunkGroup[] = [];
  let curPairs: Stage2Batch["pairs"] = [];
  let curChars = s2BaseLen;
  for (const grp of activeGroups) {
    const grpChars = grp.chunkText.length + 32;
    let cursor = 0;
    while (cursor < grp.pairs.length) {
      const remainingQ = MAX_SEALED_BATCH_QS - curPairs.length;
      const fitsGroupText = curGroups.includes(grp) || curChars + grpChars <= MAX_SEALED_STATE_CHARS;
      if (curPairs.length > 0 && (remainingQ <= 0 || !fitsGroupText)) {
        stage2Batches.push({ groups: curGroups, pairs: curPairs });
        curGroups = [];
        curPairs = [];
        curChars = s2BaseLen;
      }
      if (!curGroups.includes(grp)) {
        curGroups.push(grp);
        curChars += grpChars;
      }
      const take = Math.min(MAX_SEALED_BATCH_QS - curPairs.length, grp.pairs.length - cursor);
      for (let i = 0; i < take; i++) {
        const pair = grp.pairs[cursor + i]!;
        curPairs.push({
          qid: `SC${curPairs.length + 1}`,
          chunkId: grp.chunkId,
          decNum: pair.decNum,
          parent: pair.parent,
        });
      }
      cursor += take;
    }
  }
  if (curPairs.length > 0) {
    stage2Batches.push({ groups: curGroups, pairs: curPairs });
  }

  const keptSet = new Set<SealedConflictCandidate>();
  for (let off = 0; off < stage2Batches.length; off += SPEC_JUDGE_CONCURRENCY) {
    const windowBatches = stage2Batches.slice(off, off + SPEC_JUDGE_CONCURRENCY);
    const results = await Promise.all(
      windowBatches.map(async (batch) => {
        const blocksText = batch.groups.map((g) => `[${g.chunkId}]\n${g.chunkText}`).join("\n---\n");
        const state = [header, sealedTableSection, blocksText].join("\n\n");
        const questions: Record<
          string,
          { type: "choice"; question: string; choices: readonly ["A_REAL_CONFLICT", "B_PROTECTIVE_OR_NEGATED"] }
        > = {};
        for (const p of batch.pairs) {
          const dec = decisionOrder[p.decNum - 1]!;
          questions[p.qid] = {
            type: "choice",
            question: `In [${p.chunkId}], does the text AFFIRMATIVELY contradict or propose violating THIS SPECIFIC SEALED invariant [D${p.decNum}] '${dec.invariantExpr.slice(0, 200)}' (A_REAL_CONFLICT), OR is it consistent with, unrelated to, or stating a prohibition/guard aligned with this specific invariant (B_PROTECTIVE_OR_NEGATED)?`,
            choices: ["A_REAL_CONFLICT", "B_PROTECTIVE_OR_NEGATED"],
          };
        }
        const probs = await postChoiceBatchWithRetry(state, questions, "A_REAL_CONFLICT");
        return { batch, probs };
      }),
    );
    for (const { batch, probs } of results) {
      for (const p of batch.pairs) {
        if ((probs[p.qid] ?? 0) >= SPEC_SEMANTIC_THRESHOLD && !keptSet.has(p.parent)) {
          keptSet.add(p.parent);
          kept.push(p.parent);
        }
      }
    }
  }
  return { kept, callCount };
}
