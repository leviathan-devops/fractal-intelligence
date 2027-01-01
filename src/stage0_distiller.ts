/**
 * stage0_distiller.ts — Stage-0 Persistent ACP Mode-A MPSE Distiller & Input JESL Card Builder.
 *
 * Executes Turn 1 on persistent `shard-1` (`AcpShardSessionPool.promptStage0`) to distill
 * a target-specific Mode-A `BUILD-MPSE-01.md` (80-350 lines, G1..G5 validated via @fac/core's
 * `validateMpseCardText`) and `J_in[]` (`Stage0InputCard[]`) from target source files,
 * Ripwire symbols, Graphify topology, git log, and optional `--spec`.
 *
 * Fails closed (`FASB_STAGE0_DISTILL_FAIL` / `Stage0DistillError`, exit 2) — zero hardcoded
 * boilerplate fallback.
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import {
  YAML_BANNED_MESSAGE,
  companionJsonPathForMd,
  hasYamlFrontmatter,
  validateMpseCardPair,
} from "@fac/core";
import {
  PASS2_FCP_END,
  PASS2_FCP_START,
  atomicWriteFileChecked,
  computeStage0InputMerkle,
  hasStandalonePass2Block,
  lookupStage0MerkleCache,
  renderPass2FooterBlock,
  replaceBoundedPass2Block,
  storeStage0MerkleCache,
  validateStage0InputCard,
  type AcpShardSessionPool,
  type Stage0MerkleInputs,
} from "@fac/brain-core";
import {
  formatAstCensusDigest,
  runAstRepoCensus,
  type AstRepoCensusResult,
} from "./ast_repo_census";
import type { GraphifyAnalysisResult } from "./adapters/graphify";
import { loadJeslMpseCanonSubstrate, type JeslMpseCanonSubstrate } from "./adapters/jesl_mpse_canon";
import type { RipwireMapResult } from "./adapters/ripwire";
import type {
  FcpPhase2Verdict,
  Pass2FcpEnrichment,
  Stage0InputCard,
  Stage0MerkleReceiptSummary,
} from "./contracts";

export const FASB_AST_SCHEMA_VERSION = "fasb-ast-v2.5";
export const FASB_STAGE0_PROMPT_VERSION = "fasb-s0-v2.5";

export class Stage0DistillError extends Error {
  readonly code = "FASB_STAGE0_DISTILL_FAIL";

  constructor(message: string) {
    super(
      message.startsWith("FASB_STAGE0_DISTILL_FAIL")
        ? message
        : `FASB_STAGE0_DISTILL_FAIL: ${message}`,
    );
    this.name = "Stage0DistillError";
  }
}

export interface Stage0DistillOutput {
  readonly mpseCardsDir: string;
  readonly mpseCardPaths: ReadonlyArray<string>;
  readonly mpseCardTexts: ReadonlyArray<string>;
  readonly stage0Cards: ReadonlyArray<Stage0InputCard>;
  readonly astCensus: AstRepoCensusResult;
  readonly specExcerpt: string;
  readonly specText: string;
  readonly promptText: string;
  readonly shipText: string;
  readonly provenancePath: string;
  readonly arsumbrisCardsLoaded: number;
  readonly stage0Merkle: Stage0MerkleReceiptSummary;
}

interface RawAcpJeslCard {
  readonly claimSource?: unknown;
  readonly targetFiles?: unknown;
  readonly claimText?: unknown;
  readonly boundAxioms?: unknown;
}

function extractSpecHeadings(specText: string): string[] {
  const headings: string[] = [];
  for (const line of specText.split(/\r?\n/)) {
    const m = line.match(/^#{1,3}\s+(.+)/);
    if (m?.[1]) headings.push(m[1].trim());
  }
  return headings.slice(0, 12);
}

function collectGitLogSummary(targetDir: string): string {
  const gitPath = Path.join(targetDir, ".git");
  if (!Fs.existsSync(gitPath)) {
    return "(no .git directory in target)";
  }
  const proc = Bun.spawnSync(["git", "-C", targetDir, "log", "-n", "5", "--oneline"], {
    stdout: "pipe",
    stderr: "pipe",
  });
  if (proc.exitCode !== 0) {
    const err = new TextDecoder().decode(proc.stderr).trim();
    return `(git log exit ${proc.exitCode}: ${err || "unavailable"})`;
  }
  const out = new TextDecoder().decode(proc.stdout).trim();
  return out || "(empty git log)";
}

function buildSourceHeadPreviews(
  graph: GraphifyAnalysisResult,
  ripwire: RipwireMapResult,
  astCensus: AstRepoCensusResult,
  maxTotalChars = 8_000,
): string {
  const chunks: string[] = [formatAstCensusDigest(astCensus)];
  let totalChars = chunks[0]?.length ?? 0;
  // Prioritize files with AST hazards first, then cover all remaining files with compact summaries.
  const ordered = [...graph.files].sort((a, b) => {
    const ha = astCensus.hazardRelPaths.has(a.relPath) ? 0 : 1;
    const hb = astCensus.hazardRelPaths.has(b.relPath) ? 0 : 1;
    if (ha !== hb) return ha - hb;
    return a.relPath.localeCompare(b.relPath);
  });
  for (const file of ordered) {
    if (totalChars >= maxTotalChars) break;
    let raw = "";
    try {
      raw = Fs.readFileSync(file.absPath, "utf-8");
    } catch (err) {
      throw new Stage0DistillError(
        `Unable to read target file ${file.absPath}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
    const previewLines = raw.split(/\r?\n/).slice(0, 20);
    const numbered = previewLines.map((ln, idx) => `${idx + 1}: ${ln}`).join("\n");
    const MAX_PREVIEW_SYMBOLS = 16;
    const syms = (ripwire.symbolsByFile[file.relPath] ?? [])
      .slice(0, MAX_PREVIEW_SYMBOLS)
      .map((s) => `${s.type}:${s.name}`)
      .join(", ");
    const block = [
      `--- ${file.relPath} (${file.language}, lines=${file.lineCount}, community=${file.community}${syms ? `, symbols=[${syms}]` : ""}) ---`,
      numbered,
    ].join("\n");
    const remaining = maxTotalChars - totalChars;
    const clipped = block.length > remaining ? block.slice(0, remaining) : block;
    chunks.push(clipped);
    totalChars += clipped.length;
  }
  return chunks.join("\n\n");
}

function readShipPackageText(shipPath: string): string {
  const absShip = Path.resolve(shipPath);
  if (!Fs.existsSync(absShip)) {
    throw new Stage0DistillError(`--ship path not found: ${absShip}`);
  }
  const st = Fs.statSync(absShip);
  if (st.isFile()) {
    return Fs.readFileSync(absShip, "utf-8");
  }
  if (!st.isDirectory()) {
    throw new Stage0DistillError(`--ship path is neither file nor directory: ${absShip}`);
  }
  const exts = new Set([".md", ".json", ".txt", ".log", ".yaml", ".yml", ".ts", ".py", ".pine"]);
  const skip = new Set(["node_modules", ".git", "dist", ".venv", "__pycache__"]);
  const files: string[] = [];
  const stack = [absShip];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    const ents = Fs.readdirSync(cur, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    for (const ent of ents) {
      if (ent.isDirectory()) {
        if (skip.has(ent.name) || ent.name.startsWith(".")) continue;
        stack.push(Path.join(cur, ent.name));
      } else if (ent.isFile() && exts.has(Path.extname(ent.name).toLowerCase())) {
        files.push(Path.join(cur, ent.name));
      }
    }
  }
  const parts: string[] = [];
  let used = 0;
  const dirCap = 256_000;
  for (const f of files.sort()) {
    const rel = Path.relative(absShip, f).replace(/\\/g, "/");
    const content = Fs.readFileSync(f, "utf-8");
    const chunk = `--- SHIP ARTIFACT: ${rel} ---\n${content}`;
    if (used + chunk.length > dirCap) {
      throw new Stage0DistillError(
        `--ship directory exceeds ${dirCap} char ingestion cap at ${rel} (totalFiles=${files.length}); pass specific files to avoid silent omission`,
      );
    }
    parts.push(chunk);
    used += chunk.length;
  }
  return parts.join("\n\n") || "(empty --ship directory)";
}

function serializeAuCanonDigestInput(canonSubstrate: JeslMpseCanonSubstrate): string {
  const jeslLines = [...canonSubstrate.jeslCards]
    .sort((a, b) => a.relPath.localeCompare(b.relPath))
    .map((c) => `JESL:${c.relPath}:${c.sha256}`);
  const mpseLines = [...canonSubstrate.mpseCards]
    .sort((a, b) => a.relPath.localeCompare(b.relPath))
    .map((c) => `MPSE:${c.relPath}:${c.sha256}`);
  return [...jeslLines, ...mpseLines].join("\n");
}

function buildStage0Prompt(params: {
  readonly targetDir: string;
  readonly repoName: string;
  readonly specPath: string | null;
  readonly specText: string;
  readonly specHeadings: ReadonlyArray<string>;
  readonly promptPath: string | null;
  readonly promptText: string;
  readonly shipPath: string | null;
  readonly shipText: string;
  readonly gitLogSummary: string;
  readonly graph: GraphifyAnalysisResult;
  readonly ripwire: RipwireMapResult;
  readonly sourcePreviews: string;
  readonly semanticaDigest?: string;
  readonly canonSubstrate: JeslMpseCanonSubstrate;
}): { readonly prompt: string; readonly arsumbrisCardsLoaded: number } {
  const allInventoryFiles =
    params.graph.files.length <= 300
      ? params.graph.files
      : [...params.graph.files]
          .sort((a, b) => {
            const symDelta =
              (params.ripwire.symbolsByFile[b.relPath]?.length ?? 0) -
              (params.ripwire.symbolsByFile[a.relPath]?.length ?? 0);
            return symDelta !== 0 ? symDelta : a.relPath.localeCompare(b.relPath);
          })
          .slice(0, 250);
  const inventoryLines = allInventoryFiles.map((f) => {
    const syms = (params.ripwire.symbolsByFile[f.relPath] ?? [])
      .slice(0, 6)
      .map((s) => `${s.type}:${s.name}`)
      .join(", ");
    return `- ${f.relPath} (${f.language}, lines=${f.lineCount}, community=${f.community})${syms ? ` symbols=[${syms}]` : ""}`;
  });
  if (params.graph.files.length > allInventoryFiles.length) {
    const omitted = params.graph.files.length - allInventoryFiles.length;
    inventoryLines.push(
      `... (+${omitted} additional files across ${Object.keys(params.graph.communities).length} communities; Stage-1 :8090 & deterministic scanners cover 100% of files)`,
    );
  }

  const edgePreview = params.graph.edges
    .slice(0, 30)
    .map((e) => `${e.source}:${e.line} -> ${e.target} (${e.importSpec})`)
    .join("\n");

  const specSection = params.specText
    ? [
        `=== SPECIFICATION (${params.specPath}) ===`,
        params.specText,
      ].join("\n")
    : "=== SPECIFICATION ===\n(No --spec file provided; derive invariants ONLY from actual FAC structural integrity laws — DAG acyclicity, ValidMask vs zero-infill, @fac/core vs shadow classes, persistent ACP vs headless run/--print, non-swallowed errors, causal Pine lookahead_off. Do NOT invent unrequested product features, return-type narrowing, or supervision/retry loops that no spec requested.)";

  const promptSection = params.promptText
    ? [
        `=== VERBATIM OPERATOR PROMPT (${params.promptPath}) ===`,
        params.promptText,
      ].join("\n")
    : "";

  const shipSection = params.shipText
    ? [
        `=== CLAIMED SHIP PACKAGE / REPORT (${params.shipPath}) ===`,
        params.shipText,
      ].join("\n")
    : "";

  const anchorExample = params.specPath
    ? `${Path.basename(params.specPath)}:1`
    : `${params.graph.files[0]?.relPath ?? "src/index.ts"}:1`;

  const canonSubstrate = params.canonSubstrate;
  const foundationCanonAnchor = canonSubstrate.compactPromptAnchor;
  const arsumbrisCardsLoaded = canonSubstrate.jeslCardsLoaded + canonSubstrate.mpseCardsLoaded;

  const prompt = [
    `You are the FASB Stage-0 Distiller running on persistent ACP session shard-1.`,
    `Do NOT invoke external tools or shell commands; all target files, Ripwire symbols, Graphify topology, git log, specification, operator prompt, and claimed ship package text are provided inline below.`,
    `SCOPE BOUNDARY: Stage-0 distills architecture and verification cards ONLY — emit the three delimited blocks concisely and directly without doing deep line-by-line bug auditing (Stage-2 parallel shards perform full code review).`,
    `Keep internal thinking brief and direct; do NOT enumerate or count lines or box-character widths one-by-one in your thoughts.`,
    ``,
    foundationCanonAnchor,
    ``,
    `TARGET REPO: ${params.repoName} (${params.targetDir})`,
    `FILES SCANNED: ${params.graph.filesScanned} | EDGES: ${params.graph.edges.length} | CYCLE_DETECTED: ${params.graph.cycleDetected}${params.graph.cycleDetected ? ` (${params.graph.cycleNodes.join(", ")})` : ""}`,
    `RIPWIRE SYMBOLS: ${params.ripwire.symbolsCount}`,
    `GIT LOG:`,
    params.gitLogSummary,
    ``,
    `FILE INVENTORY & TOP RIPWIRE SYMBOLS:`,
    inventoryLines.join("\n"),
    ``,
    `GRAPHIFY IMPORT EDGES (sample):`,
    edgePreview || "(no internal edges)",
    ``,
    specSection,
    promptSection ? `\n${promptSection}\n` : "",
    shipSection ? `\n${shipSection}\n` : "",
    params.semanticaDigest ? `\n${params.semanticaDigest}\n` : "",
    `SOURCE FILE PREVIEWS (first ~30 lines each):`,
    params.sourcePreviews,
    ``,
    `TASK:`,
    `Distill THREE pure-JSON / pure-MD artifacts concisely (YAML IS BANNED — ZERO \`---\` YAML frontmatter anywhere!):`,
    `1) Companion metadata JSON (\`BUILD-MPSE-01.json\`) containing ALL 13 required keys.`,
    `2) Pure Markdown Mode-A Build MPSE body (\`BUILD-MPSE-01.md\`, target 95-160 lines, strictly within [80, 350], ZERO YAML frontmatter) tailored SPECIFICALLY to \`${params.repoName}\`, its actual modules/symbols, and the specification requirements above.`,
    `3) A concise JSON array \`J_in[]\` of 1 to 6 typed verification claim cards covering the specification requirements and primary modules (keep claimText <= 180 chars each).`,
    ``,
    `STRICT VALIDATION RULES FOR BUILD-MPSE-01.json + BUILD-MPSE-01.md (checked mechanically by validateMpseCardPair):`,
    `- ${YAML_BANNED_MESSAGE}. NEVER put \`--- ... ---\` YAML frontmatter at the top of BUILD-MPSE-01.md!`,
    `- \`BUILD-MPSE-01.json\` MUST be a valid RFC 8259 JSON object with "$schema": "MpseCardMetadata.v2", "companion_md": "BUILD-MPSE-01.md", and ALL 13 non-empty string keys:`,
    `  type, id, name, weight_tier, importance_weight, relevance_score, memory_layer, fcp_axis, jesl_guard, csa_ref, tldr, impulse_root_cured, anchor`,
    `  (set \`"type": "build-mpse"\`, \`"id": "BUILD-MPSE-01"\`, \`"weight_tier": "W5"\`, \`"anchor": "${anchorExample}"\`).`,
    `- \`BUILD-MPSE-01.md\` total line count MUST be strictly between 80 and 350 lines (target 95-160 lines; NEVER under 80 lines!). Start directly with \`# BUILD-MPSE-01 · ...\` (NO YAML frontmatter!).`,
    `- Include ALL 7 numbered sections:`,
    `  ## 1. Raw Intuitive Mental Model & Contrast Geometry`,
    `  ## 2. Exact Mechanical Law & Formal Mathematical Equations`,
    `  ## 3. Base-Weight Failure Root (\`impulse_root\`)`,
    `  ## 4. Micro-Nuances & Edge Traps`,
    `  ## 5. Cross-Domain Isomorphisms`,
    `  ## 6. Scope Boundary`,
    `  ## 7. Failure Counterexamples & Verification Gate`,
    `- Include at least ONE \`\`\`text fenced Unicode box-drawing schematic using characters like ┌ ┐ └ ┘ │ ─ ► where EVERY line is <= 76 characters wide (keep every line <= 68 chars for safety, e.g. \`┌────────────────────────────────────────────────────────────────┐\`). NEVER use +---+ ASCII hyphen boxes.`,
    `- Include >= 2 display LaTeX \`$$...$$\` equations with explicit operators (=, <=, >=, \\le, \\ge, \\implies, \\land, etc.) tailored specifically to ${params.repoName}'s invariants and the --spec rules.`,
    `- Section 7 MUST include concrete target-specific counterexamples, at least one verification gate token (\`exit 2\`, \`assert\`, \`HARD_DENY\`, \`-Infinity\`, \`VETO\`, or \`RUNTIME_PROVEN\`), AND the bounded Pass-2 markers \`${PASS2_FCP_START}\` ... \`${PASS2_FCP_END}\`.`,
    `- Reference ONLY exact module names, exported symbol names, and spec clauses visible verbatim in FILE INVENTORY, SOURCE FILE PREVIEWS, or --spec above. NEVER invent, abbreviate, or rename exports or unrequested API requirements inside BUILD-MPSE-01.`,
    ``,
    `EXACT OUTPUT FORMAT (emit ONLY these three delimited blocks, no extra chatter):`,
    `<<<MPSE_META_JSON_START>>>`,
    `{`,
    `  "$schema": "MpseCardMetadata.v2",`,
    `  "type": "build-mpse",`,
    `  "id": "BUILD-MPSE-01",`,
    `  "name": "<concise invariant title>",`,
    `  "weight_tier": "W5",`,
    `  "importance_weight": "100",`,
    `  "relevance_score": "1.00",`,
    `  "memory_layer": "build_spec_audit",`,
    `  "fcp_axis": "<FCP axis>",`,
    `  "jesl_guard": "<HardVetoCode>",`,
    `  "csa_ref": "${params.repoName}",`,
    `  "tldr": "<1-2 sentence invariant summary>",`,
    `  "impulse_root_cured": "<specific shortcut cured>",`,
    `  "anchor": "${anchorExample}",`,
    `  "companion_md": "BUILD-MPSE-01.md"`,
    `}`,
    `<<<MPSE_META_JSON_END>>>`,
    `<<<MPSE_CARD_START>>>`,
    `# BUILD-MPSE-01 · ... (complete 95-160 line pure Markdown body — ZERO YAML frontmatter!)`,
    `<<<MPSE_CARD_END>>>`,
    `<<<JESL_CARDS_JSON_START>>>`,
    `[`,
    `  {`,
    `    "claimSource": "<relative_file_or_spec:line>",`,
    `    "targetFiles": ["<relative_file_from_inventory>"],`,
    `    "claimText": "<specific architectural or spec invariant claim grounded in this repo & spec>",`,
    `    "boundAxioms": ["FAC-AX-01", "FAC-AX-02"]`,
    `  }`,
    `]`,
    `<<<JESL_CARDS_JSON_END>>>`,
  ].join("\n");
  return { prompt, arsumbrisCardsLoaded };
}

function stripOuterCodeFence(text: string): string {
  const trimmed = text.trim();
  const m = trimmed.match(/^```[a-zA-Z0-9_-]*\r?\n([\s\S]*?)\r?\n```$/);
  return m?.[1] !== undefined ? m[1].trim() : trimmed;
}

function extractDelimitedBlock(text: string, startMarker: string, endMarker: string): string | null {
  const sIdx = text.indexOf(startMarker);
  if (sIdx === -1) return null;
  const afterStart = sIdx + startMarker.length;
  const eIdx = text.indexOf(endMarker, afterStart);
  if (eIdx === -1) return null;
  return stripOuterCodeFence(text.slice(afterStart, eIdx));
}

function checkTargetGroundedness(
  cardText: string,
  repoName: string,
  graph: GraphifyAnalysisResult,
  specHeadings: ReadonlyArray<string>,
): { readonly grounded: boolean; readonly reason?: string } {
  if (!cardText.trim()) {
    return { grounded: false, reason: "extracted MPSE card is empty" };
  }
  const lower = cardText.toLowerCase();
  if (repoName && lower.includes(repoName.toLowerCase())) {
    return { grounded: true };
  }
  for (const file of graph.files) {
    const base = Path.basename(file.relPath).toLowerCase();
    if (lower.includes(file.relPath.toLowerCase()) || (base.length >= 3 && lower.includes(base))) {
      return { grounded: true };
    }
  }
  for (const heading of specHeadings) {
    const tokens = heading
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 5);
    if (tokens.some((tok) => lower.includes(tok))) {
      return { grounded: true };
    }
  }
  return {
    grounded: false,
    reason: `BUILD-MPSE-01 does not mention target repo '${repoName}', any scanned file, or any spec heading`,
  };
}

function ensurePass2Slot(cardText: string): string {
  if (hasStandalonePass2Block(cardText)) {
    return cardText.endsWith("\n") ? cardText : `${cardText}\n`;
  }
  return `${cardText.trimEnd()}\n\n${renderPass2FooterBlock(null)}\n`;
}

function parseAcpDistilledOutput(params: {
  readonly responseText: string;
  readonly mpsePath: string;
  readonly repoName: string;
  readonly graph: GraphifyAnalysisResult;
  readonly specHeadings: ReadonlyArray<string>;
}): {
  readonly ok: boolean;
  readonly metaObj: Record<string, unknown> | null;
  readonly cardText: string;
  readonly rawCards: RawAcpJeslCard[];
  readonly errors: string[];
} {
  const errors: string[] = [];
  const rawMetaText = extractDelimitedBlock(
    params.responseText,
    "<<<MPSE_META_JSON_START>>>",
    "<<<MPSE_META_JSON_END>>>",
  );
  let metaObj: Record<string, unknown> | null = null;
  if (!rawMetaText) {
    errors.push("Missing <<<MPSE_META_JSON_START>>>...<<<MPSE_META_JSON_END>>> JSON metadata block (YAML is banned)");
  } else {
    try {
      const parsedMeta: unknown = JSON.parse(rawMetaText);
      if (!parsedMeta || typeof parsedMeta !== "object" || Array.isArray(parsedMeta)) {
        errors.push("MPSE_META_JSON must be a JSON object");
      } else {
        metaObj = {
          $schema: "MpseCardMetadata.v2",
          ...(parsedMeta as Record<string, unknown>),
          companion_md: "BUILD-MPSE-01.md",
          pass2_fcp_enrichment: null,
        };
      }
    } catch (err) {
      errors.push(
        `MPSE_META_JSON parse error: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  const rawCard = extractDelimitedBlock(
    params.responseText,
    "<<<MPSE_CARD_START>>>",
    "<<<MPSE_CARD_END>>>",
  );
  if (!rawCard) {
    errors.push("Missing <<<MPSE_CARD_START>>>...<<<MPSE_CARD_END>>> delimited block");
  } else if (hasYamlFrontmatter(rawCard)) {
    errors.push(`YAML_FORBIDDEN: ${YAML_BANNED_MESSAGE}`);
  }

  const rawJsonText = extractDelimitedBlock(
    params.responseText,
    "<<<JESL_CARDS_JSON_START>>>",
    "<<<JESL_CARDS_JSON_END>>>",
  );
  let rawCards: RawAcpJeslCard[] = [];
  if (!rawJsonText) {
    errors.push("Missing <<<JESL_CARDS_JSON_START>>>...<<<JESL_CARDS_JSON_END>>> delimited block");
  } else {
    try {
      const parsed: unknown = JSON.parse(rawJsonText);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        errors.push("JESL_CARDS_JSON must be a non-empty JSON array");
      } else {
        rawCards = parsed.filter(
          (item): item is RawAcpJeslCard =>
            typeof item === "object" && item !== null && !Array.isArray(item),
        );
        if (rawCards.length === 0) {
          errors.push("JESL_CARDS_JSON array contained 0 valid card objects");
        }
      }
    } catch (err) {
      errors.push(
        `JESL_CARDS_JSON parse error: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  const cardText = rawCard ? ensurePass2Slot(rawCard) : "";
  if (cardText) {
    const mpseCheck = validateMpseCardPair(cardText, metaObj ?? undefined, params.mpsePath);
    if (!mpseCheck.passed) {
      errors.push(...mpseCheck.errors);
    }
    const groundCheck = checkTargetGroundedness(
      cardText,
      params.repoName,
      params.graph,
      params.specHeadings,
    );
    if (!groundCheck.grounded && groundCheck.reason) {
      errors.push(groundCheck.reason);
    }
  }

  for (let idx = 0; idx < rawCards.length; idx++) {
    const raw = rawCards[idx]!;
    const rawTargets = Array.isArray(raw.targetFiles) ? raw.targetFiles.map((t) => String(t)) : [];
    const hasResolvedTarget = rawTargets.some((t) => resolveToGraphFile(t, params.graph) !== null);
    const rawSource = typeof raw.claimSource === "string" ? raw.claimSource.trim() : "";
    const hasResolvedSource = rawSource ? resolveToGraphFile(rawSource, params.graph) !== null : false;
    if (!hasResolvedTarget && !hasResolvedSource) {
      errors.push(
        `JESL_CARDS_JSON[${idx}] ungrounded: none of targetFiles=${JSON.stringify(rawTargets)} or claimSource='${rawSource}' matched scanned repo files`,
      );
    }
  }

  return {
    ok: errors.length === 0,
    metaObj,
    cardText,
    rawCards,
    errors,
  };
}

function resolveToGraphFile(
  candidate: string,
  graph: GraphifyAnalysisResult,
): string | null {
  const cleaned = candidate.replace(/^\.\//, "").replace(/:\d+.*$/, "").trim();
  if (!cleaned) return null;
  for (const f of graph.files) {
    if (f.relPath === cleaned) return f.relPath;
  }
  const suffixMatches = graph.files.filter(
    (f) => f.relPath.endsWith(`/${cleaned}`) || Path.basename(f.relPath) === cleaned,
  );
  if (suffixMatches.length === 1) {
    return suffixMatches[0]!.relPath;
  }
  return null;
}

function buildStage0CardsFromAcp(params: {
  readonly rawCards: ReadonlyArray<RawAcpJeslCard>;
  readonly graph: GraphifyAnalysisResult;
  readonly ripwire: RipwireMapResult;
  readonly specPath: string | null;
  readonly specHeadings: ReadonlyArray<string>;
}): { readonly cards: Stage0InputCard[]; readonly acpDistilledCount: number } {
  const defaultAxioms = ["FAC-AX-01", "FAC-AX-02", "FAC-AX-03", "FAC-AX-07", "FAC-AX-10"];
  const cards: Stage0InputCard[] = [];
  const coveredFiles = new Set<string>();

  for (const raw of params.rawCards) {
    const rawTargets = Array.isArray(raw.targetFiles)
      ? raw.targetFiles.map((t) => String(t))
      : [];
    const normalizedTargets: string[] = [];
    for (const t of rawTargets) {
      const resolved = resolveToGraphFile(t, params.graph);
      if (resolved && !normalizedTargets.includes(resolved)) {
        normalizedTargets.push(resolved);
      }
    }
    const rawSource = typeof raw.claimSource === "string" ? raw.claimSource.trim() : "";
    if (normalizedTargets.length === 0 && rawSource) {
      const fromSrc = resolveToGraphFile(rawSource, params.graph);
      if (fromSrc) normalizedTargets.push(fromSrc);
    }
    if (normalizedTargets.length === 0) {
      throw new Stage0DistillError(
        `ACP J_in card had zero resolvable targetFiles (raw=${JSON.stringify(rawTargets)}, claimSource=${rawSource})`,
      );
    }
    const claimText =
      typeof raw.claimText === "string" && raw.claimText.trim().length > 0
        ? raw.claimText.trim()
        : `Verify architectural and specification compliance for [${normalizedTargets.join(", ")}].`;
    const boundAxioms =
      Array.isArray(raw.boundAxioms) && raw.boundAxioms.length > 0
        ? raw.boundAxioms.map((a) => String(a).trim()).filter(Boolean)
        : defaultAxioms;

    const cardId = `J-${String(cards.length + 1).padStart(4, "0")}`;
    const claimSource = rawSource || `${normalizedTargets[0] ?? "spec"}:1`;
    for (const tf of normalizedTargets) coveredFiles.add(tf);

    cards.push({
      schema: "FasbInputJeslCard.v1",
      cardId,
      claimSource,
      targetFiles: normalizedTargets,
      claimText,
      boundAxioms: boundAxioms.length > 0 ? boundAxioms : defaultAxioms,
      triageLane: "UNTRIAGED",
      sopkProbViolation: null,
    });
  }

  const acpDistilledCount = cards.length;

  // Ensure every scanned file has >= 1 card so Stage-1 :8090 sees 100% of files.
  for (const file of params.graph.files) {
    if (coveredFiles.has(file.relPath)) continue;
    const cardId = `J-${String(cards.length + 1).padStart(4, "0")}`;
    const syms = (params.ripwire.symbolsByFile[file.relPath] ?? [])
      .slice(0, 6)
      .map((s) => `${s.type}:${s.name}`)
      .join(", ");
    const claimText =
      `Module ${file.relPath} (${file.language}, ${file.lineCount} lines, community=${file.community})` +
      (syms ? ` defines [${syms}]` : "") +
      `; verify structural wiring against BUILD-MPSE-01` +
      (params.specHeadings.length > 0
        ? ` and spec [${params.specHeadings.slice(0, 2).join("; ")}]`
        : "") +
      ".";

    cards.push({
      schema: "FasbInputJeslCard.v1",
      cardId,
      claimSource: `${file.relPath}:1`,
      targetFiles: [file.relPath],
      claimText,
      boundAxioms: defaultAxioms,
      triageLane: "UNTRIAGED",
      sopkProbViolation: null,
    });
  }

  if (params.specPath && acpDistilledCount === 0 && cards.length > 0) {
    const cardId = `J-${String(cards.length + 1).padStart(4, "0")}`;
    cards.push({
      schema: "FasbInputJeslCard.v1",
      cardId,
      claimSource: `${Path.basename(params.specPath)}:1`,
      targetFiles: [...params.graph.nodes],
      claimText: `Specification ${Path.basename(params.specPath)} invariants verified across target source tree.`,
      boundAxioms: defaultAxioms,
      triageLane: "UNTRIAGED",
      sopkProbViolation: null,
    });
  }

  return { cards, acpDistilledCount };
}

export async function runStage0Distiller(params: {
  readonly targetDir: string;
  readonly outDir: string;
  readonly specPath: string | null;
  readonly promptPath?: string | null;
  readonly shipPath?: string | null;
  readonly transcriptPath?: string | null;
  readonly distillFresh?: boolean;
  readonly graph: GraphifyAnalysisResult;
  readonly ripwire: RipwireMapResult;
  readonly acpPool: AcpShardSessionPool;
  readonly semanticaDigest?: string;
}): Promise<Stage0DistillOutput> {
  const stage0StartMs = performance.now();
  const mpseCardsDir = Path.join(params.outDir, "mpse_cards");
  Fs.mkdirSync(mpseCardsDir, { recursive: true });

  let specText = "";
  let specHeadings: string[] = [];
  if (params.specPath) {
    const absSpec = Path.resolve(params.specPath);
    if (!Fs.existsSync(absSpec)) {
      throw new Stage0DistillError(`--spec file not found: ${absSpec}`);
    }
    specText = Fs.readFileSync(absSpec, "utf-8");
    specHeadings = extractSpecHeadings(specText);
  }

  let promptText = "";
  if (params.promptPath) {
    const absPrompt = Path.resolve(params.promptPath);
    if (!Fs.existsSync(absPrompt) || !Fs.statSync(absPrompt).isFile()) {
      throw new Stage0DistillError(`--prompt file not found: ${absPrompt}`);
    }
    promptText = Fs.readFileSync(absPrompt, "utf-8");
  }

  let transcriptBytes: Uint8Array | null = null;
  if (params.transcriptPath) {
    const absTx = Path.resolve(params.transcriptPath);
    if (!Fs.existsSync(absTx) || !Fs.statSync(absTx).isFile()) {
      throw new Stage0DistillError(`--transcript file not found: ${absTx}`);
    }
    transcriptBytes = Fs.readFileSync(absTx);
  }

  const shipText = params.shipPath ? readShipPackageText(params.shipPath) : "";
  const repoName = Path.basename(params.targetDir) || "target-repo";
  const mpsePath = Path.join(mpseCardsDir, "BUILD-MPSE-01.md");
  const mpseMetaPath = companionJsonPathForMd(mpsePath);
  const provenancePath = Path.join(mpseCardsDir, "stage0_acp_provenance.json");

  // Always execute 100% AST Repo Census and load read-only AU canon BEFORE cache lookup (zero bypass).
  const astCensus = await runAstRepoCensus(params.targetDir);
  const canonSubstrate = loadJeslMpseCanonSubstrate();
  const arsumbrisCardsLoaded = canonSubstrate.jeslCardsLoaded + canonSubstrate.mpseCardsLoaded;

  const merkleInputs: Stage0MerkleInputs = {
    prodFiles: params.graph.files.map((f) => ({ relPath: f.relPath, absPath: f.absPath })),
    prodRootDir: params.targetDir,
    specBytes: params.specPath ? specText : null,
    promptBytes: params.promptPath ? promptText : null,
    shipBytes: params.shipPath ? shipText : null,
    transcriptBytes,
    auCanonBytes: serializeAuCanonDigestInput(canonSubstrate),
    semanticaSealedBytes:
      params.semanticaDigest && params.semanticaDigest.trim().length > 0
        ? params.semanticaDigest
        : null,
    astSchemaVersion: FASB_AST_SCHEMA_VERSION,
    stage0PromptVersion: FASB_STAGE0_PROMPT_VERSION,
  };

  const cacheLookup = await lookupStage0MerkleCache({
    tool: "fasb",
    inputs: merkleInputs,
    distillFresh: params.distillFresh,
    currentProdFiles: params.graph.files.map((f) => f.relPath),
    prodRootDir: params.targetDir,
    expectedMdPath: mpsePath,
  });

  if (cacheLookup.cacheStatus === "CORRUPT_INVALIDATED") {
    process.stderr.write(
      `[fasb] stage0 Merkle cache CORRUPT_INVALIDATED (quarantined; regenerating live): ${cacheLookup.invalidationReason ?? "unknown"}\n`,
    );
  }

  if (
    cacheLookup.hit &&
    cacheLookup.cacheStatus === "HIT" &&
    cacheLookup.mpseCardText &&
    cacheLookup.mpseMetaObj &&
    cacheLookup.stage0Cards
  ) {
    // Re-validate every cached card & MPSE pair cleanly before writing Pass-1 baseline into outDir.
    const cleanMetaObj: Record<string, unknown> = {
      ...cacheLookup.mpseMetaObj,
      companion_md: "BUILD-MPSE-01.md",
      pass2_fcp_enrichment: null,
    };
    const cleanCardText = ensurePass2Slot(
      replaceBoundedPass2Block(
        ensurePass2Slot(cacheLookup.mpseCardText),
        renderPass2FooterBlock(null),
        mpsePath,
      ),
    );
    const hitValidation = validateMpseCardPair(cleanCardText, cleanMetaObj, mpsePath);
    if (!hitValidation.passed) {
      throw new Stage0DistillError(
        `STAGE0_CACHE_BYPASS_REJECTED: cached MPSE pair failed re-validation (${hitValidation.errors.join("; ")})`,
      );
    }
    const freshStage0Cards: Stage0InputCard[] = cacheLookup.stage0Cards.map((c) => {
      const resetCard: Stage0InputCard = {
        ...c,
        triageLane: "UNTRIAGED",
        sopkProbViolation: null,
      };
      validateStage0InputCard(resetCard, false);
      return resetCard;
    });

    atomicWriteFileChecked(mpseMetaPath, `${JSON.stringify(cleanMetaObj, null, 2)}\n`);
    atomicWriteFileChecked(mpsePath, cleanCardText);
    atomicWriteFileChecked(
      Path.join(mpseCardsDir, "input_jesl_cards.json"),
      `${JSON.stringify(freshStage0Cards, null, 2)}\n`,
    );

    const stage0DurationMs = Math.round((performance.now() - stage0StartMs) * 100) / 100;
    const stage0Merkle: Stage0MerkleReceiptSummary = {
      cacheStatus: "HIT",
      inputMerkleSha256: cacheLookup.inputMerkleSha256,
      revalidatedMpsePair: true,
      ttlAgeSeconds: cacheLookup.ttlAgeSeconds,
      componentDigests: cacheLookup.componentDigests,
      stage0DurationMs,
    };
    const provenance = {
      schema: "Stage0AcpProvenance.v1",
      sessionId: "STAGE0_MERKLE_CACHE_HIT",
      turnIndex: 0,
      durationMs: stage0DurationMs,
      model: params.acpPool.model,
      mpseLines: hitValidation.lineCount,
      acpDistilledCardsCount: freshStage0Cards.length,
      totalStage0CardsCount: freshStage0Cards.length,
      repairAttempted: false,
      stage0Merkle,
    };
    atomicWriteFileChecked(provenancePath, `${JSON.stringify(provenance, null, 2)}\n`);

    return {
      mpseCardsDir,
      mpseCardPaths: [mpsePath],
      mpseCardTexts: [cleanCardText],
      stage0Cards: freshStage0Cards,
      astCensus,
      specExcerpt: specText.slice(0, 1500),
      specText,
      promptText,
      shipText,
      provenancePath,
      arsumbrisCardsLoaded,
      stage0Merkle,
    };
  }

  const gitLogSummary = collectGitLogSummary(params.targetDir);
  const sourcePreviews = buildSourceHeadPreviews(params.graph, params.ripwire, astCensus);

  const { prompt } = buildStage0Prompt({
    targetDir: params.targetDir,
    repoName,
    specPath: params.specPath,
    specText,
    specHeadings,
    promptPath: params.promptPath ?? null,
    promptText,
    shipPath: params.shipPath ?? null,
    shipText,
    gitLogSummary,
    graph: params.graph,
    ripwire: params.ripwire,
    sourcePreviews,
    semanticaDigest: params.semanticaDigest,
    canonSubstrate,
  });

  const stage0TurnOpts = {
    role: "shard-1",
    merkleSha: cacheLookup.inputMerkleSha256,
    tags: ["fasb", "stage0", "mpse", repoName],
    contextSummary: `FASB Stage-0 repo=${repoName} files=${params.graph.filesScanned} merkle=${cacheLookup.inputMerkleSha256.slice(0, 12)}`,
  };
  let turn1 = await params.acpPool.promptStage0("shard-1", prompt, 600_000, stage0TurnOpts);
  if (!turn1.ok || !turn1.responseText.trim()) {
    turn1 = await params.acpPool.promptStage0("shard-1", prompt, 600_000, stage0TurnOpts);
  }
  if (!turn1.ok || !turn1.responseText.trim()) {
    throw new Stage0DistillError(
      `ACP Turn 1 failed on shard-1: ${turn1.error ?? "empty response"}`,
    );
  }

  let finalTurn = turn1;
  let parsed = parseAcpDistilledOutput({
    responseText: turn1.responseText,
    mpsePath,
    repoName,
    graph: params.graph,
    specHeadings,
  });
  let repairAttempted = false;
  const MAX_STAGE0_REPAIRS = 2;

  for (let repairIdx = 0; !parsed.ok && repairIdx < MAX_STAGE0_REPAIRS; repairIdx++) {
    repairAttempted = true;
    const widthHint = parsed.errors.some((e) => e.includes("MPSE_CARD_SCHEMATIC_INVALID"))
      ? `\nSCHEMATIC WIDTH FIX: Keep EVERY single line inside the \`\`\`text box strictly <= 68 characters wide (count columns! Example 66-col border: ┌────────────────────────────────────────────────────────────────┐). Wrap long labels onto 2 short lines.`
      : "";
    const repairPrompt = [
      `Your Stage-0 output failed mechanical validation with these EXACT errors (attempt ${repairIdx + 1}/${MAX_STAGE0_REPAIRS}):`,
      ...parsed.errors.map((e) => `- ${e}`),
      widthHint,
      ``,
      `Do NOT invoke external tools. Fix EVERY error above and re-emit ALL THREE complete delimited blocks (${YAML_BANNED_MESSAGE} — ZERO YAML frontmatter!):`,
      `<<<MPSE_META_JSON_START>>> ... <<<MPSE_META_JSON_END>>> (valid JSON object with all 13 required keys + "$schema": "MpseCardMetadata.v2" + "companion_md": "BUILD-MPSE-01.md")`,
      `<<<MPSE_CARD_START>>> ... <<<MPSE_CARD_END>>> (80..350 lines pure Markdown starting with # BUILD-MPSE-01 — ZERO --- YAML frontmatter!, all 7 numbered ## 1..## 7 sections, <=68 col Unicode box-drawing schematic in \`\`\`text fence with NO +---+ ASCII boxes, >=2 $$...$$ formal equations with operators, concrete target counterexamples + gate token like exit 2 / HARD_DENY, and ${PASS2_FCP_START} ... ${PASS2_FCP_END})`,
      `<<<JESL_CARDS_JSON_START>>> ... <<<JESL_CARDS_JSON_END>>> (valid JSON array of {claimSource, targetFiles, claimText, boundAxioms})`,
    ].join("\n");

    const repairTurn = await params.acpPool.promptStage0("shard-1", repairPrompt, 240_000, stage0TurnOpts);
    if (!repairTurn.ok || !repairTurn.responseText.trim()) {
      throw new Stage0DistillError(
        `ACP repair turn ${repairIdx + 1} failed on shard-1: ${repairTurn.error ?? "empty response"} (initial errors: ${parsed.errors.join("; ")})`,
      );
    }
    let effectiveRepairTurn = repairTurn;
    if (repairTurn.sessionId !== turn1.sessionId || repairTurn.sessionId !== finalTurn.sessionId) {
      const fullRetryPrompt = `${prompt}\n\n${repairPrompt}`;
      const reattachedTurn = await params.acpPool.promptStage0("shard-1", fullRetryPrompt, 240_000, stage0TurnOpts);
      if (reattachedTurn.ok && reattachedTurn.responseText.trim()) {
        effectiveRepairTurn = reattachedTurn;
      }
    }
    finalTurn = effectiveRepairTurn;
    parsed = parseAcpDistilledOutput({
      responseText: effectiveRepairTurn.responseText,
      mpsePath,
      repoName,
      graph: params.graph,
      specHeadings,
    });
  }

  if (!parsed.ok || !parsed.metaObj) {
    throw new Stage0DistillError(
      `BUILD-MPSE-01 or J_in[] invalid after repair attempt: ${parsed.errors.join("; ")}`,
    );
  }

  const finalValidation = validateMpseCardPair(parsed.cardText, parsed.metaObj, mpsePath);
  if (!finalValidation.passed) {
    throw new Stage0DistillError(
      `BUILD-MPSE-01 failed MPSE G1..G5 + YAML_FORBIDDEN check: ${finalValidation.errors.join("; ")}`,
    );
  }

  atomicWriteFileChecked(mpseMetaPath, `${JSON.stringify(parsed.metaObj, null, 2)}\n`);
  atomicWriteFileChecked(mpsePath, parsed.cardText);

  const { cards: stage0Cards, acpDistilledCount } = buildStage0CardsFromAcp({
    rawCards: parsed.rawCards,
    graph: params.graph,
    ripwire: params.ripwire,
    specPath: params.specPath,
    specHeadings,
  });

  atomicWriteFileChecked(
    Path.join(mpseCardsDir, "input_jesl_cards.json"),
    `${JSON.stringify(stage0Cards, null, 2)}\n`,
  );

  // Store verified Stage-0 artifacts under the full 9-component cryptographic Merkle root.
  const computedDigest = computeStage0InputMerkle(merkleInputs);
  await storeStage0MerkleCache({
    tool: "fasb",
    inputs: merkleInputs,
    mpseCardText: parsed.cardText,
    mpseMetaObj: parsed.metaObj,
    stage0Cards,
    expectedMdPath: mpsePath,
    prodRootDir: params.targetDir,
  });

  const stage0DurationMs = Math.round((performance.now() - stage0StartMs) * 100) / 100;
  const stage0Merkle: Stage0MerkleReceiptSummary = {
    cacheStatus: cacheLookup.cacheStatus,
    inputMerkleSha256: computedDigest.inputMerkleSha256,
    revalidatedMpsePair: false,
    ttlAgeSeconds: cacheLookup.ttlAgeSeconds,
    componentDigests: computedDigest.componentDigests,
    stage0DurationMs,
    ...(cacheLookup.invalidationReason ? { invalidationReason: cacheLookup.invalidationReason } : {}),
  };

  const provenance = {
    schema: "Stage0AcpProvenance.v1",
    sessionId: finalTurn.sessionId,
    turnIndex: finalTurn.turnIndex,
    durationMs: finalTurn.durationMs,
    model: params.acpPool.model,
    mpseLines: finalValidation.lineCount,
    acpDistilledCardsCount: acpDistilledCount,
    totalStage0CardsCount: stage0Cards.length,
    repairAttempted,
    stage0Merkle,
  };
  atomicWriteFileChecked(provenancePath, `${JSON.stringify(provenance, null, 2)}\n`);

  return {
    mpseCardsDir,
    mpseCardPaths: [mpsePath],
    mpseCardTexts: [parsed.cardText],
    stage0Cards,
    astCensus,
    specExcerpt: specText.slice(0, 1500),
    specText,
    promptText,
    shipText,
    provenancePath,
    arsumbrisCardsLoaded,
    stage0Merkle,
  };
}

/** Reconcile Stage-0 input cards on disk with live Stage-1 SOPK triage lanes (closes I-2). */
export function writeReconciledStage0CardsPostSopk(
  mpseCardsDir: string,
  triagedCards: ReadonlyArray<Stage0InputCard>,
): ReadonlyArray<string> {
  Fs.mkdirSync(mpseCardsDir, { recursive: true });
  for (const c of triagedCards) {
    validateStage0InputCard(c, true);
  }
  atomicWriteFileChecked(
    Path.join(mpseCardsDir, "input_jesl_cards.json"),
    `${JSON.stringify(triagedCards, null, 2)}\n`,
  );
  const jInDir = Path.join(mpseCardsDir, "j_in");
  Fs.mkdirSync(jInDir, { recursive: true });
  for (const ent of Fs.readdirSync(jInDir, { withFileTypes: true })) {
    if (ent.isFile() && ent.name.endsWith(".jesl.json")) {
      Fs.unlinkSync(Path.join(jInDir, ent.name));
    }
  }
  const written: string[] = [];
  for (const c of triagedCards) {
    const outPath = Path.join(jInDir, `${c.cardId}.jesl.json`);
    atomicWriteFileChecked(outPath, `${JSON.stringify(c, null, 2)}\n`);
    written.push(outPath);
  }
  return written;
}

export function enrichMpseCardsPass2(
  mpseCardsDir: string,
  verdict: FcpPhase2Verdict,
): boolean {
  if (!Fs.existsSync(mpseCardsDir) || !Fs.statSync(mpseCardsDir).isDirectory()) {
    throw new Error(`FASB_PASS2_ARTIFACT_MISSING: mpse_cards directory missing at ${mpseCardsDir}`);
  }
  const files = Fs.readdirSync(mpseCardsDir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => Path.join(mpseCardsDir, f));

  if (files.length === 0) {
    throw new Error(`FASB_PASS2_ARTIFACT_MISSING: 0 MPSE .md cards in ${mpseCardsDir}`);
  }

  const matrixAction: "ALLOW" | "ESCALATE" | "HARD_DENY" =
    verdict.status === "FRACTAL_VERIFIED" && verdict.hardVetoes.length === 0
      ? "ALLOW"
      : verdict.status === "REMEDIATION_REQUIRED" && verdict.hardVetoes.length === 0
        ? "ESCALATE"
        : "HARD_DENY";
  const pass2: Pass2FcpEnrichment = {
    status: verdict.status,
    matrix_score: verdict.matrixScore,
    matrix_action: matrixAction,
    hard_vetoes: [...verdict.hardVetoes],
    matched_archetype: verdict.bmtcaTopArchetype,
    risk_prob: Number(verdict.bmtcaMaxRisk.toFixed(4)),
    blast_hops: {
      h1: verdict.blastSummary.h1,
      h2: verdict.blastSummary.h2,
      h3: verdict.blastSummary.h3,
    },
  };

  let updated = 0;
  for (const file of files) {
    const metaPath = companionJsonPathForMd(file);
    if (!Fs.existsSync(metaPath)) {
      throw new Error(`FASB_PASS2_ARTIFACT_MISSING: companion MPSE JSON missing at ${metaPath}`);
    }
    const metaObj = JSON.parse(Fs.readFileSync(metaPath, "utf-8")) as Record<string, unknown>;
    metaObj["pass2_fcp_enrichment"] = pass2;

    const rawMd = ensurePass2Slot(Fs.readFileSync(file, "utf-8"));
    const nextMd = replaceBoundedPass2Block(rawMd, renderPass2FooterBlock(pass2), file);
    const check = validateMpseCardPair(nextMd, metaObj, file);
    if (!check.passed) {
      throw new Error(
        `FASB_PASS2_VERIFY_FAIL: ${file} failed validateMpseCardPair after Pass-2: ${check.errors.join("; ")}`,
      );
    }

    atomicWriteFileChecked(metaPath, `${JSON.stringify(metaObj, null, 2)}\n`);
    atomicWriteFileChecked(file, nextMd);
    updated++;
  }
  return updated === files.length;
}
