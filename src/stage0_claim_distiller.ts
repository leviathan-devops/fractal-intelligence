/**
 * stage0_claim_distiller.ts — Stage-0 Persistent ACP Mode-A MPSE & Claim Distiller
 * and Stage-1 `:8090` SOPK Pre-Filter Bridge.
 *
 * Executes Turn 1 on `shard-1` via `AcpShardSessionPool.promptStage0`, distills a
 * target-specific `BUILD-MPSE-01.md` card + `J_in[]` claim cards grounded in Ars Umbris
 * (`FIC-AX-01..12`), Brain-4 Semantica `SEALED` WHY decisions, and live `rg` disk lines,
 * validates with `@fac/core`'s `validateMpseCardText`, runs up to 1 same-session repair
 * turn, and triages merged cards through `:8090` SOPK.
 */

import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import {
  YAML_BANNED_MESSAGE,
  companionJsonPathForMd,
  hasYamlFrontmatter,
  validateMpseCardPair,
} from "@fac/core";
import type { Stage0InputCard, Stage0MerkleReceiptSummary } from "./contracts";
import { type ArsUmbrisSubstrate, resolveFicAxiomCard } from "./adapters/arsumbris";
import type { SemanticaSubstrate } from "./adapters/semantica";
import { type RgAdapterTelemetry, runRgSearch } from "./adapters/rg";
import {
  DEFAULT_SYSTEMONE_URL,
  PASS2_FCP_END,
  PASS2_FCP_START,
  atomicWriteFileChecked,
  computeStage0InputMerkle,
  hasStandalonePass2Block,
  lookupStage0MerkleCache,
  renderPass2FooterBlock,
  replaceBoundedPass2Block,
  resolveAetherModel,
  runStage1SopkFilter,
  storeStage0MerkleCache,
  validateStage0InputCard,
  type AcpShardSessionPool,
  type Stage0MerkleInputs,
} from "@fac/brain-core";

export const FISB_PARSE_SCHEMA_VERSION = "fisb-parse-v2.5";
export const FISB_STAGE0_PROMPT_VERSION = "fisb-s0-v2.5";
import {
  type ParsedCognitiveInputs,
  parseCognitiveInputs,
  runSemanticSpecJudgeForInputs,
} from "./cot_transcript_parser";

export class SystemOneUnavailableError extends Error {
  readonly code = "FISB_SYSTEMONE_UNAVAILABLE";
  constructor(message: string) {
    super(`FISB_SYSTEMONE_UNAVAILABLE: ${message}`);
    this.name = "SystemOneUnavailableError";
  }
}

export class Stage0DistillError extends Error {
  readonly code = "FISB_STAGE0_DISTILL_FAIL";
  constructor(message: string) {
    super(`FISB_STAGE0_DISTILL_FAIL: ${message}`);
    this.name = "Stage0DistillError";
  }
}

export interface Stage0And1Result {
  readonly parsed: ParsedCognitiveInputs;
  readonly stage0Cards: ReadonlyArray<Stage0InputCard>;
  readonly triagedCards: ReadonlyArray<Stage0InputCard>;
  readonly sopk8090Calls: number;
  readonly semanticJudgeCalls: number;
  readonly semanticNamedVetoes: ReadonlyArray<string>;
  readonly triageSummary: string;
  readonly mpseCardText: string;
  readonly mpseMetaObj: Record<string, unknown>;
  readonly mpseCardPath: string | null;
  readonly stage0Merkle: Stage0MerkleReceiptSummary;
}

interface RawDistilledClaim {
  claimSource?: unknown;
  targetFiles?: unknown;
  claimText?: unknown;
  boundAxioms?: unknown;
}

const DISPLAY_EQ_WITH_OP_RE = /\$\$([\s\S]+?)\$\$/g;
const MATH_OP_RE =
  /(?:=|<=|>=|!=|<|>|\\le|\\ge|\\neq|\\equiv|\\approx|\\in|\\implies|\\sum|\\forall|\\exists|\\arg|\\max|\\min|\\cdot|\\times|\+|-|\/)/;

function buildNumberedInputDigest(
  scannedFiles: ReadonlyArray<string>,
  specPath?: string | null,
  promptPath?: string | null,
  shipPath?: string | null,
  transcriptPath?: string | null,
  maxTotalChars = 24_000,
): string {
  if (scannedFiles.length === 0) {
    return "(no scanned markdown/text/transcript files)";
  }

  // Prioritize specPath, promptPath, shipPath, and transcriptPath first so they always receive rich budget
  const ordered: string[] = [];
  const seen = new Set<string>();
  const addPrioritized = (p?: string | null) => {
    if (!p || !p.trim()) return;
    const abs = Path.resolve(p);
    if (scannedFiles.includes(abs) && !seen.has(abs)) {
      seen.add(abs);
      ordered.push(abs);
    }
  };
  addPrioritized(specPath);
  addPrioritized(promptPath);
  addPrioritized(shipPath);
  addPrioritized(transcriptPath);
  for (const f of scannedFiles) {
    if (!seen.has(f)) {
      seen.add(f);
      ordered.push(f);
    }
  }

  const perFileBudget = Math.max(2_000, Math.floor(maxTotalChars / ordered.length));
  const parts: string[] = [];
  let remaining = maxTotalChars;

  for (const filePath of ordered) {
    if (remaining <= 200) break;
    let raw = "";
    try {
      raw = Fs.readFileSync(filePath, "utf-8");
    } catch (err) {
      parts.push(`=== FILE: ${filePath} (read error: ${String(err)}) ===`);
      continue;
    }
    const lines = raw.split(/\r?\n/);
    const numbered: string[] = [];
    let fileChars = 0;
    const budget = Math.min(perFileBudget, remaining - 120);
    for (let i = 0; i < lines.length; i++) {
      const lineStr = `${i + 1}: ${lines[i] ?? ""}`;
      if (fileChars + lineStr.length + 1 > budget) {
        numbered.push(`... [truncated at line ${i + 1}/${lines.length}]`);
        break;
      }
      numbered.push(lineStr);
      fileChars += lineStr.length + 1;
    }
    const section = `=== FILE: ${filePath} ===\n${numbered.join("\n")}`;
    parts.push(section);
    remaining -= section.length + 2;
  }

  return parts.join("\n\n");
}

function stripOuterMarkdownFence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```$/i);
  if (match && match[1]) {
    return match[1].trim() + "\n";
  }
  return trimmed + "\n";
}

function extractDelimitedBlock(text: string, startTag: string, endTag: string): string | null {
  const startIdx = text.indexOf(startTag);
  if (startIdx === -1) return null;
  const contentStart = startIdx + startTag.length;
  const endIdx = text.indexOf(endTag, contentStart);
  if (endIdx === -1) return null;
  return text.slice(contentStart, endIdx).trim();
}

function parseDistilledClaimJson(rawBlock: string): {
  ok: true;
  claims: RawDistilledClaim[];
} | {
  ok: false;
  error: string;
} {
  let cleaned = rawBlock.trim();
  const fenceMatch = cleaned.match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }
  try {
    const parsed: unknown = JSON.parse(cleaned);
    if (!Array.isArray(parsed)) {
      return { ok: false, error: "CLAIM_CARDS_JSON must be a JSON array" };
    }
    for (let idx = 0; idx < parsed.length; idx++) {
      const item = parsed[idx];
      if (typeof item !== "object" || item === null || Array.isArray(item)) {
        return {
          ok: false,
          error: `CLAIM_CARDS_JSON[${idx}] must be a non-null JSON object`,
        };
      }
    }
    return { ok: true, claims: parsed as RawDistilledClaim[] };
  } catch (err) {
    return { ok: false, error: `Invalid CLAIM_CARDS_JSON: ${String(err)}` };
  }
}

function ensureFisbPass2Slot(cardText: string): string {
  if (hasStandalonePass2Block(cardText)) {
    return cardText.endsWith("\n") ? cardText : `${cardText}\n`;
  }
  return `${cardText.trimEnd()}\n\n${renderPass2FooterBlock(null)}\n`;
}

function validateStage0MpseAndClaims(params: {
  rawResponse: string;
}):
  | {
      ok: true;
      mpseMetaObj: Record<string, unknown>;
      mpseCardText: string;
      mpseLineCount: number;
      distilledClaims: RawDistilledClaim[];
    }
  | {
      ok: false;
      error: string;
    } {
  const rawMeta = extractDelimitedBlock(
    params.rawResponse,
    "<<<MPSE_META_JSON_START>>>",
    "<<<MPSE_META_JSON_END>>>",
  );
  if (!rawMeta) {
    return {
      ok: false,
      error: "Missing <<<MPSE_META_JSON_START>>> ... <<<MPSE_META_JSON_END>>> JSON metadata block (YAML is banned)",
    };
  }
  let mpseMetaObj: Record<string, unknown>;
  try {
    const cleanedMeta = rawMeta.replace(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/i, "$1").trim();
    const parsedMeta: unknown = JSON.parse(cleanedMeta);
    if (!parsedMeta || typeof parsedMeta !== "object" || Array.isArray(parsedMeta)) {
      return { ok: false, error: "MPSE_META_JSON must be a JSON object" };
    }
    mpseMetaObj = {
      $schema: "MpseCardMetadata.v2",
      ...(parsedMeta as Record<string, unknown>),
      companion_md: "BUILD-MPSE-01.md",
      pass2_fcp_enrichment: null,
    };
  } catch (err) {
    return { ok: false, error: `Invalid MPSE_META_JSON: ${String(err)}` };
  }

  const rawMpse = extractDelimitedBlock(
    params.rawResponse,
    "<<<MPSE_CARD_START>>>",
    "<<<MPSE_CARD_END>>>",
  );
  if (!rawMpse) {
    return {
      ok: false,
      error: "Missing <<<MPSE_CARD_START>>> ... <<<MPSE_CARD_END>>> delimiters",
    };
  }

  const rawJson = extractDelimitedBlock(
    params.rawResponse,
    "<<<CLAIM_CARDS_JSON_START>>>",
    "<<<CLAIM_CARDS_JSON_END>>>",
  );
  if (!rawJson) {
    return {
      ok: false,
      error: "Missing <<<CLAIM_CARDS_JSON_START>>> ... <<<CLAIM_CARDS_JSON_END>>> delimiters",
    };
  }

  const rawMd = stripOuterMarkdownFence(rawMpse);
  if (hasYamlFrontmatter(rawMd)) {
    return { ok: false, error: `YAML_FORBIDDEN: ${YAML_BANNED_MESSAGE}` };
  }
  const mpseCardText = ensureFisbPass2Slot(rawMd);
  const check = validateMpseCardPair(mpseCardText, mpseMetaObj, "BUILD-MPSE-01.md");
  const extraErrors: string[] = [...check.errors];

  for (let sec = 1; sec <= 7; sec++) {
    const secRe = new RegExp(`^##\\s+${sec}\\.`, "m");
    if (!secRe.test(mpseCardText)) {
      extraErrors.push(`Missing required numbered section heading '## ${sec}.'`);
    }
  }

  let displayEqCount = 0;
  for (const m of mpseCardText.matchAll(DISPLAY_EQ_WITH_OP_RE)) {
    if (m[1] && MATH_OP_RE.test(m[1])) {
      displayEqCount += 1;
    }
  }
  if (displayEqCount < 2) {
    extraErrors.push(
      `Expected >= 2 display LaTeX $$...$$ equations with explicit operators, found ${displayEqCount}`,
    );
  }

  if (extraErrors.length > 0) {
    return {
      ok: false,
      error: `BUILD-MPSE-01.{json,md} validation failed: ${extraErrors.join("; ")}`,
    };
  }

  const claimsRes = parseDistilledClaimJson(rawJson);
  if (!claimsRes.ok) {
    return { ok: false, error: claimsRes.error };
  }

  return {
    ok: true,
    mpseMetaObj,
    mpseCardText,
    mpseLineCount: check.lineCount,
    distilledClaims: claimsRes.claims,
  };
}

function buildStage0Prompt(params: {
  targetPath: string;
  specPath?: string | null;
  promptPath?: string | null;
  shipPath?: string | null;
  transcriptPath?: string | null;
  auSubstrate: ArsUmbrisSubstrate;
  semanticaSubstrate: SemanticaSubstrate;
  rgSummary: string;
  inputDigest: string;
  scannedFiles: ReadonlyArray<string>;
}): string {
  const {
    targetPath,
    specPath,
    promptPath,
    shipPath,
    transcriptPath,
    auSubstrate,
    semanticaSubstrate,
    rgSummary,
    inputDigest,
    scannedFiles,
  } = params;

  const axiomsText = auSubstrate.cardList
    .map((c) => `- ${c.id} (${c.weightTier}): ${c.name} — ${c.tldr.slice(0, 140)}`)
    .join("\n");
  const pendingMailboxText =
    auSubstrate.pendingMailboxAxioms.length > 0
      ? auSubstrate.pendingMailboxAxioms.join(", ")
      : "(none)";

  const sealedText =
    semanticaSubstrate.sealedDecisions.length > 0
      ? semanticaSubstrate.sealedDecisions
          .map(
            (d) =>
              `- [${d.decisionId.slice(0, 12)}] invariant="${d.invariantExpr}" | outcome="${d.outcome.slice(0, 120)}"`,
          )
          .join("\n")
      : "(none — no active Semantica SEALED decisions loaded)";

  const targetName = Path.basename(Path.resolve(targetPath)) || "target";

  return [
    "You are FISB Stage-0 Cognitive Claim & Mode-A MPSE Distiller.",
    "Do NOT invoke external tools or shell commands; all Ars Umbris FIC-AX axioms, Semantica SEALED decisions, and target spec/prompt/ship/CoT inputs are supplied inline below.",
    "Keep internal thinking brief and direct; do NOT enumerate or count lines one-by-one in your thoughts.",
    "",
    `TARGET: ${Path.resolve(targetPath)} (${targetName})`,
    `SPEC: ${specPath ? Path.resolve(specPath) : "none"}`,
    `PROMPT: ${promptPath ? Path.resolve(promptPath) : "none"}`,
    `SHIP: ${shipPath ? Path.resolve(shipPath) : "none"}`,
    `TRANSCRIPT: ${transcriptPath ? Path.resolve(transcriptPath) : "none"}`,
    `SCANNED_FILES: ${JSON.stringify(scannedFiles)}`,
    "",
    "=== BRAIN-2 ARS UMBRIS AXIOMS (VALID FIC-AX IDS ONLY) ===",
    axiomsText,
    `PENDING_MAILBOX_AXIOMS (valid blueprint/mailbox proposals mapped to FIC-AX-09): ${pendingMailboxText}`,
    ...(auSubstrate.jeslMpsePromptAnchor ? ["", auSubstrate.jeslMpsePromptAnchor] : []),
    "",
    "=== BRAIN-4 SEMANTICA SEALED WHY DECISIONS ===",
    sealedText,
    "",
    "=== LIVE RG DISK MATCHES ===",
    rgSummary,
    "",
    "=== TARGET SPEC / REPORT / COT NUMBERED INPUTS ===",
    inputDigest,
    "",
    "=== TASK & EXACT OUTPUT CONTRACT ===",
    `Produce THREE strictly delimited blocks with NO text outside or between them (${YAML_BANNED_MESSAGE} — ZERO YAML frontmatter!):`,
    "",
    "1. <<<MPSE_META_JSON_START>>> ... <<<MPSE_META_JSON_END>>>",
    '   Pure RFC 8259 JSON object carrying "$schema": "MpseCardMetadata.v2", "companion_md": "BUILD-MPSE-01.md", and ALL 13 non-empty string keys:',
    '   type ("build-mpse"), id ("BUILD-MPSE-01"), name, weight_tier ("W5"), importance_weight ("100"), relevance_score ("1.00"), memory_layer ("build_spec_audit"), fcp_axis, jesl_guard, csa_ref, tldr, impulse_root_cured, anchor.',
    "",
    "2. <<<MPSE_CARD_START>>> ... <<<MPSE_CARD_END>>>",
    "   A complete pure Markdown Mode-A BUILD-MPSE-01.md card (strictly inside [80, 350] lines, target 95-160 lines) tailored SPECIFICALLY to THIS target's cognitive claims, bound FIC-AX axioms, and Semantica SEALED invariants.",
    "   MANDATORY validation rules (every single rule is mechanically checked):",
    "   - NEVER start with `--- ... ---` YAML frontmatter! Start directly with `# BUILD-MPSE-01 · ...`.",
    "   - Total line count MUST be strictly inside [80, 350] lines (target 95-160 lines — EVEN FOR SHORT 2-LINE INPUTS, expand Sections 1..7 thoroughly so line count is >= 95 lines on Turn 1!).",
    "   - Include ALL 7 numbered section headings: ## 1. through ## 7. (make ## 7. a failure/counterexample/gate heading like '## 7. Failure Counterexamples & Verification Gate').",
    "   - Include a <=76-column Unicode box-drawing diagram using ┌ ┐ └ ┘ │ ─ ├ ┤ ┬ ┴ ┼ (NO +---+ ASCII-hyphen boxes, and keep EVERY line <= 68 characters wide for safety, e.g. `┌────────────────────────────────────────────────────────────────┐`).",
    "   - Include >= 2 display LaTeX equations wrapped in $$...$$ containing explicit math operators (=, <=, >=, \\implies, etc.) tailored specifically to this target's cognitive invariants and bound FIC-AX axioms.",
    "   - Include concrete counterexamples AND a verification gate mentioning exit 2, HARD_DENY, or -Infinity.",
    `   - End the card with bounded Pass-2 markers: ${PASS2_FCP_START} ... ${PASS2_FCP_END}`,
    "",
    "3. <<<CLAIM_CARDS_JSON_START>>> ... <<<CLAIM_CARDS_JSON_END>>>",
    "   A valid JSON array (up to 12 items) of distinct affirmative claims, architectural commitments, or cognitive assertions found in the target inputs:",
    '   [{ "claimSource": "/abs/file:line", "targetFiles": ["/abs/file"], "claimText": "exact distilled claim or assertion", "boundAxioms": ["FIC-AX-01", "FIC-AX-09"] }]',
    "   - IMPORTANT: Do NOT extract blueprint metadata headers (Object/Manufacture/Class) as deployment claims; distill actual architectural rules, thresholds, and verification contracts. Keep concrete numbers, thresholds, file paths, and symbol anchors in claimText (do NOT strip concrete provenance into vague summaries). Frame banned anti-patterns or protective rules from specs accurately as protective rules. Conversely, if the target affirmatively rationalizes shortcuts, scalar/1D collapses, stale-ledger proof, or invariant bypasses, capture that exact claim faithfully!",
    "   - Cite ONLY valid FIC-AX-* IDs from the Ars Umbris list above.",
    "",
    "Return ONLY:",
    "<<<MPSE_META_JSON_START>>>",
    "{...}",
    "<<<MPSE_META_JSON_END>>>",
    "<<<MPSE_CARD_START>>>",
    "# BUILD-MPSE-01 · ...",
    "<<<MPSE_CARD_END>>>",
    "<<<CLAIM_CARDS_JSON_START>>>",
    "[...]",
    "<<<CLAIM_CARDS_JSON_END>>>",
  ].join("\n");
}

function sanitizeBoundAxioms(
  rawAxioms: unknown,
  auSubstrate: ArsUmbrisSubstrate,
): string[] {
  const valid: string[] = [];
  if (Array.isArray(rawAxioms)) {
    for (const item of rawAxioms) {
      const card = resolveFicAxiomCard(auSubstrate, String(item ?? ""));
      if (card && !valid.includes(card.id)) {
        valid.push(card.id);
      }
    }
  }
  if (valid.length === 0) {
    valid.push("FIC-AX-01", "FIC-AX-09");
  }
  return valid;
}

function sanitizeTargetFiles(
  rawFiles: unknown,
  scannedFiles: ReadonlyArray<string>,
  fallbackTarget: string,
): string[] {
  const out: string[] = [];
  if (Array.isArray(rawFiles)) {
    for (const item of rawFiles) {
      const raw = String(item ?? "").trim();
      if (!raw) continue;
      const abs = Path.isAbsolute(raw) ? raw : Path.resolve(fallbackTarget, raw);
      if (Fs.existsSync(abs) && Fs.statSync(abs).isFile()) {
        if (!out.includes(abs)) out.push(abs);
      } else {
        const matched = scannedFiles.find((f) => f.endsWith(raw) || Path.basename(f) === Path.basename(raw));
        if (matched && !out.includes(matched)) out.push(matched);
      }
    }
  }
  if (out.length === 0 && scannedFiles.length > 0) {
    out.push(scannedFiles[0]!);
  }
  return out;
}

async function preflightSystemOneConnectivity(systemOneUrl?: string): Promise<void> {
  const endpoint = systemOneUrl || process.env.AGY_SYSTEMONE_URL || DEFAULT_SYSTEMONE_URL;
  let healthUrl: string;
  try {
    healthUrl = new URL("/health", endpoint).toString();
  } catch (err) {
    throw new SystemOneUnavailableError(`Invalid System One URL '${endpoint}': ${String(err)}`);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3_000);
  try {
    const resp = await fetch(healthUrl, { method: "GET", signal: controller.signal });
    if (resp.ok) {
      const data = (await resp.json()) as Record<string, unknown>;
      if (data && data["ok"] === false) {
        throw new SystemOneUnavailableError(`Health probe reported ok=false at ${healthUrl}`);
      }
    } else {
      throw new SystemOneUnavailableError(`Health probe HTTP_${resp.status} at ${healthUrl}`);
    }
  } catch (err) {
    if (err instanceof SystemOneUnavailableError) throw err;
    throw new SystemOneUnavailableError(
      `System One unreachable at ${endpoint}: ${err instanceof Error ? err.message : String(err)}`,
    );
  } finally {
    clearTimeout(timer);
  }
}

function readOptionalPathBytesForMerkle(filePath?: string | null): string | Uint8Array | null {
  if (!filePath || !filePath.trim()) return null;
  const abs = Path.resolve(filePath);
  if (!Fs.existsSync(abs)) return null;
  const st = Fs.statSync(abs);
  if (st.isFile()) {
    return Fs.readFileSync(abs);
  }
  if (!st.isDirectory()) return null;
  const entries: string[] = [];
  const walk = (dir: string): void => {
    for (const ent of Fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (ent.name === ".git" || ent.name === "node_modules") continue;
      const full = Path.join(dir, ent.name);
      if (ent.isDirectory()) {
        walk(full);
      } else if (ent.isFile()) {
        const rel = Path.relative(abs, full).replace(/\\/g, "/");
        const digest = Crypto.createHash("sha256").update(Fs.readFileSync(full)).digest("hex");
        entries.push(`${rel}:${digest}`);
      }
    }
  };
  walk(abs);
  return entries.sort().join("\n");
}

function serializeFisbAuCanonBytes(auSubstrate: ArsUmbrisSubstrate): string {
  const cardLines = [...auSubstrate.cardList]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((c) => `FIC:${c.id}:${c.sha256}`);
  const pendingLine = `PENDING:${[...auSubstrate.pendingMailboxAxioms].sort().join(",")}`;
  const countsLine = `JESL=${auSubstrate.jeslCanonCardsLoaded ?? 0}|MPSE=${auSubstrate.mpseCanonCardsLoaded ?? 0}`;
  const anchorLine = `ANCHOR:${auSubstrate.jeslMpsePromptAnchor ?? ""}`;
  return [...cardLines, pendingLine, countsLine, anchorLine].join("\n");
}

function serializeFisbSemanticaBytes(semanticaSubstrate: SemanticaSubstrate): string | null {
  if (semanticaSubstrate.sealedDecisions.length === 0) return null;
  return [...semanticaSubstrate.sealedDecisions]
    .sort((a, b) => a.decisionId.localeCompare(b.decisionId))
    .map((d) => `${d.decisionId}:${d.invariantExpr}:${d.outcome}:${d.reasoning}`)
    .join("\n");
}

export async function runStage0AndStage1(params: {
  targetPath: string;
  specPath?: string | null;
  promptPath?: string | null;
  shipPath?: string | null;
  transcriptPath?: string | null;
  distillFresh?: boolean;
  auSubstrate: ArsUmbrisSubstrate;
  semanticaSubstrate: SemanticaSubstrate;
  telemetry: RgAdapterTelemetry;
  acpPool: AcpShardSessionPool;
  outDir?: string;
  systemOneUrl?: string;
}): Promise<Stage0And1Result> {
  const stage0StartMs = performance.now();
  const {
    targetPath,
    specPath,
    promptPath,
    shipPath,
    transcriptPath,
    distillFresh,
    auSubstrate,
    semanticaSubstrate,
    telemetry,
    acpPool,
    outDir,
    systemOneUrl,
  } = params;

  await preflightSystemOneConnectivity(systemOneUrl);

  const baseParsed = parseCognitiveInputs({
    targetPath,
    specPath,
    promptPath,
    shipPath,
    transcriptPath,
    auSubstrate,
    semanticaSubstrate,
  });

  // FISB v2.2 Zero-Regex :8090 Semantic Spec/Blueprint/CoT Judge (always runs live — zero bypass!)
  const semRes = await runSemanticSpecJudgeForInputs({
    parsed: baseParsed,
    systemOneUrl,
  });
  const parsed = semRes.parsed;

  // Live rg substrate check against target / spec so rgVerifications > 0 always
  const rgTarget = specPath && specPath.trim() ? Path.resolve(specPath) : Path.resolve(targetPath);
  const rgHits = runRgSearch("FIC-AX|SEALED|ValidMask|COUNT\\(\\*\\)|flatten", rgTarget, telemetry, {
    maxCount: 25,
  });
  const rgSummary =
    rgHits.length > 0
      ? rgHits
          .slice(0, 15)
          .map((h) => `${h.file}:${h.line}: ${h.text.trim().slice(0, 140)}`)
          .join("\n")
      : "(0 regex matches in live rg pre-scan)";

  const resolvedTarget = Path.resolve(targetPath);
  const targetBaseDir =
    Fs.existsSync(resolvedTarget) && Fs.statSync(resolvedTarget).isDirectory()
      ? resolvedTarget
      : Path.dirname(resolvedTarget);
  const merkleInputs: Stage0MerkleInputs = {
    prodFiles: [...new Set(parsed.scannedFiles.map((f) => Path.resolve(f)))]
      .sort()
      .map((absFile) => {
        const rel = Path.relative(targetBaseDir, absFile).replace(/\\/g, "/");
        const safeKey = rel && !rel.startsWith("..") ? rel : `external/${absFile.replace(/^\/+/, "")}`;
        return { relPath: safeKey, absPath: absFile };
      }),
    prodRootDir: targetBaseDir,
    specBytes: readOptionalPathBytesForMerkle(specPath),
    promptBytes: readOptionalPathBytesForMerkle(promptPath),
    shipBytes: readOptionalPathBytesForMerkle(shipPath),
    transcriptBytes: readOptionalPathBytesForMerkle(transcriptPath),
    auCanonBytes: serializeFisbAuCanonBytes(auSubstrate),
    semanticaSealedBytes: serializeFisbSemanticaBytes(semanticaSubstrate),
    astSchemaVersion: FISB_PARSE_SCHEMA_VERSION,
    stage0PromptVersion: FISB_STAGE0_PROMPT_VERSION,
  };

  const expectedMdPath =
    outDir && outDir.trim()
      ? Path.join(Path.resolve(outDir), "mpse_cards", "BUILD-MPSE-01.md")
      : "BUILD-MPSE-01.md";
  const cacheLookup = await lookupStage0MerkleCache({
    tool: "fisb",
    inputs: merkleInputs,
    distillFresh,
    currentProdFiles: parsed.scannedFiles.map((f) => Path.resolve(f)),
    prodRootDir: targetBaseDir,
    expectedMdPath,
  });

  if (cacheLookup.cacheStatus === "CORRUPT_INVALIDATED") {
    process.stderr.write(
      `[fisb] stage0 Merkle cache CORRUPT_INVALIDATED (quarantined; regenerating live): ${cacheLookup.invalidationReason ?? "unknown"}\n`,
    );
  }

  let mpseMetaObj: Record<string, unknown>;
  let mpseCardText: string;
  let mpseLineCount: number;
  let acpDistilledCardsCount = 0;
  let repairAttempted = false;
  let provenanceSessionId = "STAGE0_MERKLE_CACHE_HIT";
  let provenanceTurnIndex = 0;
  let provenanceDurationMs = 0;
  let cachedAcpCards: ReadonlyArray<Stage0InputCard> | null = null;
  let stage0CacheStatus = cacheLookup.cacheStatus;
  let stage0Revalidated = false;

  if (
    cacheLookup.hit &&
    cacheLookup.cacheStatus === "HIT" &&
    cacheLookup.mpseCardText &&
    cacheLookup.mpseMetaObj &&
    cacheLookup.stage0Cards
  ) {
    mpseMetaObj = {
      ...cacheLookup.mpseMetaObj,
      companion_md: "BUILD-MPSE-01.md",
      pass2_fcp_enrichment: null,
    };
    const baseText = ensureFisbPass2Slot(cacheLookup.mpseCardText);
    mpseCardText = ensureFisbPass2Slot(
      replaceBoundedPass2Block(baseText, renderPass2FooterBlock(null), expectedMdPath),
    );
    const hitCheck = validateMpseCardPair(mpseCardText, mpseMetaObj, expectedMdPath);
    if (!hitCheck.passed) {
      throw new Stage0DistillError(
        `STAGE0_CACHE_BYPASS_REJECTED: cached MPSE pair failed re-validation (${hitCheck.errors.join("; ")})`,
      );
    }
    mpseLineCount = hitCheck.lineCount;
    cachedAcpCards = cacheLookup.stage0Cards.map((c) => {
      const resetCard: Stage0InputCard = {
        ...c,
        triageLane: "UNTRIAGED",
        sopkProbViolation: null,
      };
      validateStage0InputCard(resetCard, false);
      return resetCard;
    });
    acpDistilledCardsCount = cachedAcpCards.length;
    stage0Revalidated = true;
    provenanceDurationMs = Math.round((performance.now() - stage0StartMs) * 100) / 100;
  } else {
    const inputDigest = buildNumberedInputDigest(
      parsed.scannedFiles,
      specPath,
      promptPath,
      shipPath,
      transcriptPath,
      24_000,
    );
    const stage0Prompt = buildStage0Prompt({
      targetPath,
      specPath,
      promptPath,
      shipPath,
      transcriptPath,
      auSubstrate,
      semanticaSubstrate,
      rgSummary,
      inputDigest,
      scannedFiles: parsed.scannedFiles,
    });

    const targetSlug = Path.basename(resolvedTarget) || "target";
    const stage0TurnOpts = {
      role: "shard-1",
      merkleSha: cacheLookup.inputMerkleSha256,
      tags: ["fisb", "stage0", "mpse", targetSlug],
      contextSummary: `FISB Stage-0 target=${targetSlug} files=${parsed.scannedFiles.length} merkle=${cacheLookup.inputMerkleSha256.slice(0, 12)}`,
    };

    // Turn 1 on persistent shard-1 session
    let turnRes = await acpPool.promptStage0("shard-1", stage0Prompt, 600_000, stage0TurnOpts);

    let validated = turnRes.ok
      ? validateStage0MpseAndClaims({ rawResponse: turnRes.responseText })
      : { ok: false as const, error: turnRes.error ?? "ACP Stage-0 Turn 1 failed" };

    const MAX_STAGE0_REPAIRS = 2;
    for (let repairIdx = 0; !validated.ok && repairIdx < MAX_STAGE0_REPAIRS; repairIdx++) {
      repairAttempted = true;
      const prevTurnOk = turnRes.ok;
      const prevSessionId = turnRes.sessionId;
      const widthHint = validated.error.includes("MPSE_CARD_SCHEMATIC_INVALID")
        ? "\nSCHEMATIC WIDTH FIX: Keep EVERY single line inside the ```text box strictly <= 68 characters wide (count columns! Example 66-col border: ┌────────────────────────────────────────────────────────────────┐). Wrap long labels onto 2 short lines."
        : "";
      const repairPrompt = [
        `Your previous Stage-0 output failed mechanical validation with this EXACT error (attempt ${repairIdx + 1}/${MAX_STAGE0_REPAIRS}):`,
        validated.error,
        widthHint,
        "",
        `Fix EVERY issue (keep thinking brief! ${YAML_BANNED_MESSAGE} — ZERO YAML frontmatter!) and emit ONLY the three required delimited blocks:`,
        '<<<MPSE_META_JSON_START>>> { ... all 13 keys + "$schema": "MpseCardMetadata.v2" + "companion_md": "BUILD-MPSE-01.md" ... } <<<MPSE_META_JSON_END>>>',
        `<<<MPSE_CARD_START>>> ... <<<MPSE_CARD_END>>> (strictly inside [80, 350] lines, target 95-160 lines pure Markdown starting with # BUILD-MPSE-01 — ZERO --- YAML frontmatter!; ## 1. through ## 7.; <=68-col Unicode box-drawing diagram using ┌┐└┘│─ with NO +---+; >= 2 display LaTeX $$...$$ equations with operators; concrete counterexamples + exit 2 / HARD_DENY / -Infinity gate; and ${PASS2_FCP_START} ... ${PASS2_FCP_END})`,
        "<<<CLAIM_CARDS_JSON_START>>> [ ... ] <<<CLAIM_CARDS_JSON_END>>> (valid JSON array).",
      ].join("\n");

      const retryPrompt = prevTurnOk ? repairPrompt : stage0Prompt;
      turnRes = await acpPool.promptStage0("shard-1", retryPrompt, prevTurnOk ? 240_000 : 600_000, stage0TurnOpts);
      if (prevTurnOk && turnRes.ok && turnRes.sessionId !== prevSessionId) {
        // Session reopened mid-repair: ensure replacement session receives full Stage-0 context.
        turnRes = await acpPool.promptStage0("shard-1", stage0Prompt, 600_000, stage0TurnOpts);
      }
      if (!turnRes.ok) {
        throw new Stage0DistillError(
          `Stage-0 ACP repair turn ${repairIdx + 1} failed: ${turnRes.error ?? "unknown ACP error"}`,
        );
      }
      validated = validateStage0MpseAndClaims({ rawResponse: turnRes.responseText });
    }
    if (!validated.ok) {
      throw new Stage0DistillError(
        `Stage-0 ACP output failed validation after repair turn: ${validated.error}`,
      );
    }

    mpseMetaObj = validated.mpseMetaObj;
    mpseCardText = validated.mpseCardText;
    mpseLineCount = validated.mpseLineCount;
    provenanceSessionId = turnRes.sessionId;
    provenanceTurnIndex = turnRes.turnIndex;
    provenanceDurationMs = turnRes.durationMs;

    const acpOnlyCards: Stage0InputCard[] = [];
    const acpSeen = new Set<string>();
    let acpSeq = 1;
    for (const raw of validated.distilledClaims) {
      const claimText = String(raw.claimText ?? "").trim().slice(0, 500);
      if (claimText.length < 8) continue;
      const claimSource = String(raw.claimSource ?? "").trim() || `${parsed.scannedFiles[0] ?? targetPath}:1`;
      const targetFiles = sanitizeTargetFiles(raw.targetFiles, parsed.scannedFiles, targetPath);
      const boundAxioms = sanitizeBoundAxioms(raw.boundAxioms, auSubstrate);
      const normClaim = claimText.replace(/\s+/g, " ").trim().toLowerCase().slice(0, 120);
      const dedupKey = `${targetFiles[0] ?? ""}:${normClaim}`;
      if (!normClaim || acpSeen.has(dedupKey)) continue;
      acpSeen.add(dedupKey);
      acpOnlyCards.push({
        schema: "FisbInputClaimCard.v1",
        cardId: `C-${String(acpSeq++).padStart(4, "0")}`,
        claimSource,
        targetFiles,
        claimText,
        boundAxioms,
        triageLane: "UNTRIAGED",
        sopkProbViolation: null,
      });
    }
    cachedAcpCards = acpOnlyCards;
    acpDistilledCardsCount = acpOnlyCards.length;

    await storeStage0MerkleCache({
      tool: "fisb",
      inputs: merkleInputs,
      mpseCardText,
      mpseMetaObj,
      stage0Cards: acpOnlyCards,
      expectedMdPath,
      prodRootDir: targetBaseDir,
    });
  }

  const cards: Stage0InputCard[] = [];
  const seenClaimKeys = new Set<string>();
  let seq = 1;

  const pushDedupCard = (card: Omit<Stage0InputCard, "cardId">) => {
    const normClaim = card.claimText.replace(/\s+/g, " ").trim().toLowerCase().slice(0, 120);
    const dedupKey = `${card.targetFiles[0] ?? ""}:${normClaim}`;
    if (!normClaim || seenClaimKeys.has(dedupKey)) return;
    seenClaimKeys.add(dedupKey);
    cards.push({
      ...card,
      cardId: `C-${String(seq++).padStart(4, "0")}`,
    });
  };

  // 1. Live deterministic + :8090 semantic parser findings first (preserving exact file:line citations)
  for (const f of parsed.findings) {
    pushDedupCard({
      schema: "FisbInputClaimCard.v1",
      claimSource: `${f.filePath}:${f.lineStart}`,
      targetFiles: [f.filePath],
      claimText: f.verbatimQuote.slice(0, 400),
      boundAxioms: f.boundAxioms,
      triageLane: "UNTRIAGED",
      sopkProbViolation: null,
    });
  }

  // 2. ACP-distilled J_in[] claim cards (fresh or Merkle-cache re-validated; strictly sanitized to valid AU FIC-AX-* IDs)
  for (const c of cachedAcpCards ?? []) {
    pushDedupCard({
      schema: "FisbInputClaimCard.v1",
      claimSource: c.claimSource,
      targetFiles: c.targetFiles,
      claimText: c.claimText,
      boundAxioms: c.boundAxioms,
      triageLane: "UNTRIAGED",
      sopkProbViolation: null,
    });
  }

  // 3. Document coverage windows (grouped strictly per sourceFile) so late/wrapped claims are never blindfolded
  const affirmative = parsed.claims.filter((c) => !c.isNegatedOrExample);
  const maxWindowCards = 8;
  if (affirmative.length > 0 && cards.length < 16) {
    const byFile = new Map<string, typeof affirmative>();
    for (const c of affirmative) {
      const list = byFile.get(c.sourceFile);
      if (list) list.push(c);
      else byFile.set(c.sourceFile, [c]);
    }
    const chunkSize = Math.max(1, Math.ceil(affirmative.length / maxWindowCards));
    for (const [sourceFile, fileClaims] of byFile.entries()) {
      const sortedClaims = [...fileClaims].sort((a, b) => a.lineNumber - b.lineNumber);
      for (let i = 0; i < sortedClaims.length && cards.length < 20; i += chunkSize) {
        const chunk = sortedClaims.slice(i, i + chunkSize);
        const head = chunk[0];
        if (!head) continue;
        const minLine = Math.min(...chunk.map((c) => c.lineNumber));
        const maxLine = Math.max(...chunk.map((c) => c.lineNumber));
        const combinedText = chunk
          .map((c) => c.text.trim())
          .join(" ")
          .slice(0, 400);
        const lineSpan =
          minLine === maxLine
            ? `${minLine}`
            : `${minLine}-${maxLine}`;
        pushDedupCard({
          schema: "FisbInputClaimCard.v1",
          claimSource: `${sourceFile}:${lineSpan} (${head.sourceKind})`,
          targetFiles: [sourceFile],
          claimText: combinedText,
          boundAxioms: ["FIC-AX-01", "FIC-AX-09"],
          triageLane: "UNTRIAGED",
          sopkProbViolation: null,
        });
      }
    }
  }

  const contextSummary = [
    `target=${targetPath}`,
    `auCards=${auSubstrate.cardsLoaded}`,
    `sealedDecisions=${semanticaSubstrate.sealedDecisions.length}`,
    `hasTranscript=${parsed.hasTranscript}`,
    `candidateFindings=${parsed.findings.length}`,
    `acpDistilled=${acpDistilledCardsCount}`,
    `semanticJudgeCalls=${semRes.semanticCalls}`,
    `semanticNamedVetoes=${semRes.namedVetoes.join(",") || "none"}`,
  ].join(" ");

  const sopk = await runStage1SopkFilter(cards, {
    tool: "fisb",
    systemOneUrl,
    contextSummary,
    mpseCardText,
  });

  if (!sopk.ok) {
    throw new SystemOneUnavailableError(sopk.error);
  }

  const stage0DurationMs = Math.round((performance.now() - stage0StartMs) * 100) / 100;
  const stage0Merkle: Stage0MerkleReceiptSummary = {
    cacheStatus: stage0CacheStatus,
    inputMerkleSha256: cacheLookup.inputMerkleSha256,
    revalidatedMpsePair: stage0Revalidated,
    ttlAgeSeconds: cacheLookup.ttlAgeSeconds,
    componentDigests: cacheLookup.componentDigests,
    stage0DurationMs,
    ...(cacheLookup.invalidationReason ? { invalidationReason: cacheLookup.invalidationReason } : {}),
  };

  let mpseCardPath: string | null = null;
  if (outDir && outDir.trim()) {
    const mpseDir = Path.join(Path.resolve(outDir), "mpse_cards");
    Fs.mkdirSync(mpseDir, { recursive: true });
    mpseCardPath = Path.join(mpseDir, "BUILD-MPSE-01.md");
    const mpseMetaPath = companionJsonPathForMd(mpseCardPath);
    atomicWriteFileChecked(mpseMetaPath, `${JSON.stringify(mpseMetaObj, null, 2)}\n`);
    atomicWriteFileChecked(mpseCardPath, mpseCardText);

    for (const c of sopk.triaged) {
      validateStage0InputCard(c, true);
    }
    atomicWriteFileChecked(
      Path.join(mpseDir, "input_claim_cards.json"),
      `${JSON.stringify(sopk.triaged, null, 2)}\n`,
    );
    const jInDir = Path.join(mpseDir, "j_in");
    Fs.mkdirSync(jInDir, { recursive: true });
    for (const ent of Fs.readdirSync(jInDir, { withFileTypes: true })) {
      if (ent.isFile() && ent.name.endsWith(".jesl.json")) {
        Fs.unlinkSync(Path.join(jInDir, ent.name));
      }
    }
    for (const c of sopk.triaged) {
      atomicWriteFileChecked(
        Path.join(jInDir, `${c.cardId}.jesl.json`),
        `${JSON.stringify(c, null, 2)}\n`,
      );
    }
    atomicWriteFileChecked(
      Path.join(mpseDir, "stage0_acp_provenance.json"),
      `${JSON.stringify(
        {
          sessionId: provenanceSessionId,
          turnIndex: provenanceTurnIndex,
          durationMs: provenanceDurationMs,
          model: resolveAetherModel(undefined, "fisb"),
          mpseLines: mpseLineCount,
          acpDistilledCardsCount,
          repairAttempted,
          stage0Merkle,
        },
        null,
        2,
      )}\n`,
    );
  }

  const cleanCount = sopk.triaged.filter((c) => c.triageLane === "CLEAN").length;
  const warnCount = sopk.triaged.filter((c) => c.triageLane === "WARNING").length;
  const redCount = sopk.triaged.filter((c) => c.triageLane === "RED_FLAG").length;
  const triageSummary = `total=${sopk.triaged.length} CLEAN=${cleanCount} WARNING=${warnCount} RED_FLAG=${redCount} (8090_calls=${sopk.callCount + semRes.semanticCalls}, semantic_vetoes=${semRes.namedVetoes.length})`;

  return {
    parsed,
    stage0Cards: cards,
    triagedCards: sopk.triaged,
    sopk8090Calls: sopk.callCount + semRes.semanticCalls,
    semanticJudgeCalls: semRes.semanticCalls,
    semanticNamedVetoes: semRes.namedVetoes,
    triageSummary,
    mpseCardText,
    mpseMetaObj,
    mpseCardPath,
    stage0Merkle,
  };
}
