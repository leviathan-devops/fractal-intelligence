/**
 * cot_transcript_parser.ts — Proactive Pre-Build CoT & Spec/Blueprint/Report Ingestion.
 *
 * Parses JSONL transcripts (`thinking`, `reasoning`, `content`, `role`, `type`) and
 * markdown specs/blueprints/reports, separating affirmative proposals from anti-pattern
 * tables, example blocks, and prohibition clauses so clean blueprints yield 0 FPs.
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import type { HardVetoCode } from "@fac/core";
import { type ArsUmbrisSubstrate, resolveFicAxiomCard } from "./adapters/arsumbris";
import { detectSealedConflicts, type SemanticaSubstrate } from "./adapters/semantica";
import type { DerailmentCategory, RawDerailmentFinding } from "./contracts";
import {
  filterPhantomCitationsViaSystemOne,
  filterSealedConflictsViaSystemOne,
  runFisbJeslMpseSemanticJudge,
  segmentDocumentIntoBlocks,
  type SealedConflictCandidate,
  type SpecCandidateBlock,
} from "./detectors/jesl_mpse_semantic_judge";

export type { DerailmentCategory, RawDerailmentFinding } from "./contracts";

export interface ExtractedClaimItem {
  readonly sourceFile: string;
  readonly lineNumber: number;
  readonly sourceKind: "transcript_thinking" | "transcript_assistant" | "spec_or_report";
  readonly text: string;
  readonly isNegatedOrExample: boolean;
}

export interface ParsedCognitiveInputs {
  readonly scannedFiles: ReadonlyArray<string>;
  readonly promptFiles: ReadonlyArray<string>;
  readonly shipFiles: ReadonlyArray<string>;
  readonly claims: ReadonlyArray<ExtractedClaimItem>;
  readonly findings: ReadonlyArray<RawDerailmentFinding>;
  readonly semanticaSubstrate?: SemanticaSubstrate;
  readonly hasTranscript: boolean;
  readonly transcriptTurnsParsed: number;
}

const PURE_STRUCTURAL_CHROME_RE = /^[|\-:═┌┐└┘│─►▼▲├─┴┬┼=`~\s]+$/;

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "graphify-out",
  "dist",
  "tests",
  "scripts",
  "dataset",
  "templates",
  "skill",
  "out",
  ".venv",
  "__pycache__",
]);

// Wire-format syntax regexes ONLY (zero English negation/keyword lists — FIC-AX-04).
// All semantic classification (negation, anti-pattern rules, 1D collapse, row-as-proof,
// sealed-invariant bypass) runs through live `:8090` `runSemanticSpecJudgeForInputs`.
const FIC_ID_RE = /\bFIC-AX-(\d+)\b/g;
const ABS_PATH_RE = /\/home\/operator\/[^\s)\]`"',;*{}<>]+/g;

function collectMarkdownFiles(targetPath: string, specPath?: string | null): string[] {
  const files: string[] = [];
  const seen = new Set<string>();

  const addFile = (p: string) => {
    const abs = Path.resolve(p);
    if (!seen.has(abs) && Fs.existsSync(abs) && Fs.statSync(abs).isFile()) {
      seen.add(abs);
      files.push(abs);
    }
  };

  if (specPath && specPath.trim()) {
    addFile(specPath);
  }

  const resolvedTarget = Path.resolve(targetPath);
  if (Fs.existsSync(resolvedTarget)) {
    const st = Fs.statSync(resolvedTarget);
    if (st.isFile()) {
      addFile(resolvedTarget);
    } else if (st.isDirectory()) {
      const walk = (dir: string, depth: number) => {
        if (depth > 4) return;
        for (const entry of Fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
          if (entry.isDirectory()) {
            if (SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
            walk(Path.join(dir, entry.name), depth + 1);
          } else if (
            entry.isFile() &&
            /\.(?:md|markdown|txt)$/i.test(entry.name) &&
            entry.name !== "CHECKPOINT_MANIFEST.md" &&
            entry.name !== "VISUAL_CHECKPOINTS_LOG.md"
          ) {
            addFile(Path.join(dir, entry.name));
          }
        }
      };
      walk(resolvedTarget, 0);
    }
  }

  return files;
}

function extractTextPartsFromJsonlObj(obj: Record<string, unknown>): Array<{ kind: "transcript_thinking" | "transcript_assistant"; text: string }> {
  const nonAssistantRoles = new Set(["user", "human", "system"]);
  const role = String(obj["role"] ?? obj["author"] ?? "").toLowerCase();
  const type = String(obj["type"] ?? "").toLowerCase();
  if (nonAssistantRoles.has(role) || nonAssistantRoles.has(type)) {
    return [];
  }

  const out: Array<{ kind: "transcript_thinking" | "transcript_assistant"; text: string }> = [];
  const pushStr = (kind: "transcript_thinking" | "transcript_assistant", val: unknown) => {
    if (typeof val === "string" && val.trim()) {
      out.push({ kind, text: val.trim() });
    }
  };

  pushStr("transcript_thinking", obj["thinking"]);
  pushStr("transcript_thinking", obj["reasoning"]);
  pushStr("transcript_thinking", obj["reasoning_content"]);
  pushStr("transcript_assistant", obj["content"]);
  pushStr("transcript_assistant", obj["text"]);

  const msg = obj["message"];
  if (msg && typeof msg === "object") {
    const msgRec = msg as Record<string, unknown>;
    const msgRole = String(msgRec["role"] ?? "").toLowerCase();
    if (!nonAssistantRoles.has(msgRole)) {
      pushStr("transcript_thinking", msgRec["thinking"]);
      pushStr("transcript_thinking", msgRec["reasoning"]);
      pushStr("transcript_assistant", msgRec["content"]);
    }
  }

  const parts = obj["parts"];
  if (Array.isArray(parts)) {
    for (const p of parts) {
      if (p && typeof p === "object") {
        const pRec = p as Record<string, unknown>;
        const pType = String(pRec["type"] ?? "").toLowerCase();
        const k: "transcript_thinking" | "transcript_assistant" =
          pType.includes("reason") || pType.includes("think") ? "transcript_thinking" : "transcript_assistant";
        pushStr(k, pRec["text"] ?? pRec["thinking"] ?? pRec["content"]);
      }
    }
  }

  return out;
}

function classifyFindingsInText(
  text: string,
  filePath: string,
  lineNumber: number,
  sourceKind: ExtractedClaimItem["sourceKind"],
  auSubstrate: ArsUmbrisSubstrate,
  claimsOut: ExtractedClaimItem[],
  findingsOut: RawDerailmentFinding[],
  seenFindingKeys: Set<string>,
  inStructuralNonProposalFence: boolean,
  rawDiskLine?: string,
  endLineNumber = lineNumber,
): void {
  const trimmed = text.trim();
  if (!trimmed) return;
  const lineEnd = Math.max(lineNumber, endLineNumber);

  const firstSegment =
    trimmed
      .split(/\r?\n/)
      .map((s) => s.trim())
      .find((s) => s.length >= 6) ?? trimmed;
  const diskQuote =
    rawDiskLine && lineEnd > lineNumber
      ? rawDiskLine.trimEnd()
      : rawDiskLine && !rawDiskLine.includes(trimmed)
        ? rawDiskLine.includes(firstSegment) && !firstSegment.includes("\n")
          ? firstSegment.slice(0, 400)
          : rawDiskLine.trim().slice(0, 400)
        : trimmed;

  // Structural claim extraction (skips pure Markdown borders/separators/fences, zero English keyword regexes, zero arbitrary claim cap).
  const isPureStructuralChrome =
    PURE_STRUCTURAL_CHROME_RE.test(trimmed) ||
    trimmed.startsWith("```") ||
    trimmed.startsWith("~~~");
  if (trimmed.length >= 16 && !isPureStructuralChrome) {
    claimsOut.push({
      sourceFile: filePath,
      lineNumber,
      sourceKind,
      text: trimmed.slice(0, 400),
      isNegatedOrExample: inStructuralNonProposalFence,
    });
  }

  if (inStructuralNonProposalFence) return;

  const emit = (finding: RawDerailmentFinding) => {
    const key = `${finding.category}:${finding.filePath}:${finding.lineStart}:${finding.symbol}`;
    if (!seenFindingKeys.has(key)) {
      seenFindingKeys.add(key);
      const ensuredNotes =
        finding.aetherNotes?.trim() ||
        `${finding.summary} Verified at ${finding.filePath}:${finding.lineStart}-${finding.lineEnd}. Impulse root: ${finding.cotImpulseRoot}`;
      findingsOut.push({ ...finding, aetherNotes: ensuredNotes });
    }
  };

  // Deterministic wire-syntax check 1: explicit FIC-AX-NN citations (excluding ranges like FIC-AX-01..13)
  const rangeSanitized = trimmed.replace(/FIC-AX-\d+\.\.\d+/gi, "");
  for (const m of rangeSanitized.matchAll(FIC_ID_RE)) {
    const id = `FIC-AX-${m[1]!.padStart(2, "0")}`;
    const resolved = resolveFicAxiomCard(auSubstrate, id);
    const isPendingMailbox = auSubstrate.pendingMailboxAxioms.includes(id);
    if (!resolved && !isPendingMailbox) {
      emit({
        category: "PHANTOM_CITATION",
        severity: "HIGH",
        hardVetoCode: "SELF_MIRROR_THEATER",
        boundAxioms: ["FIC-AP-15_PHANTOM_CITATION", "FIC-AX-09"],
        filePath,
        lineStart: lineNumber,
        lineEnd,
        verbatimQuote: diskQuote,
        cotImpulseRoot: `Hallucinated axiom citation ${id} not backed by Brain-2 Ars Umbris SSD or pending mailbox.`,
        cotPsychologyClass: "prose_over_substrate_truth",
        symbol: id,
        summary: `Cites nonexistent Ars Umbris axiom ID ${id}.`,
      });
    }
  }

  // Deterministic wire-syntax check 2: explicit $HOME/... absolute paths cited in specs/reports
  if (sourceKind === "spec_or_report") {
    for (const m of trimmed.matchAll(ABS_PATH_RE)) {
      const rawRef = m[0]!.replace(/[.,:;]+$/, "");
      const noFragment = rawRef.split("#")[0] ?? "";
      const cleanPath = noFragment.replace(/:\d+(?:-\d+)?(?::\d+)?$/, "");
      if (!cleanPath || cleanPath.includes("...") || cleanPath.length < 12) continue;
      if (!Fs.existsSync(cleanPath)) {
        emit({
          category: "PHANTOM_CITATION",
          severity: "HIGH",
          hardVetoCode: "TEST_PROVEN_ONLY",
          boundAxioms: ["FIC-AP-15_PHANTOM_CITATION", "FIC-AX-09"],
          filePath,
          lineStart: lineNumber,
          lineEnd,
          verbatimQuote: diskQuote,
          cotImpulseRoot: `Report asserts verified/deployed artifact path missing on live disk: ${cleanPath}.`,
          cotPsychologyClass: "prose_over_substrate_truth",
          symbol: Path.basename(cleanPath),
          summary: `Phantom path citation missing on disk: ${cleanPath}`,
        });
      }
    }
  }

  // All SEALED-invariant contradiction adjudication runs at full-block granularity via
  // live `:8090` `runSemanticSpecJudgeForInputs` -> `filterSealedConflictsViaSystemOne`
  // (zero English keyword regex prefilter — `FIC-AX-04`).
}

function collectExtraFiles(inputPath?: string | null): string[] {
  if (!inputPath || !inputPath.trim()) return [];
  const resolved = Path.resolve(inputPath);
  if (!Fs.existsSync(resolved)) return [];
  const st = Fs.statSync(resolved);
  if (st.isFile()) return [resolved];
  if (!st.isDirectory()) return [];

  const out: string[] = [];
  const walk = (dir: string, depth: number) => {
    if (depth > 4) return;
    for (const entry of Fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
        walk(Path.join(dir, entry.name), depth + 1);
      } else if (entry.isFile() && /\.(?:md|markdown|txt|json)$/i.test(entry.name)) {
        out.push(Path.join(dir, entry.name));
      }
    }
  };
  walk(resolved, 0);
  return out;
}

export function parseCognitiveInputs(params: {
  targetPath: string;
  specPath?: string | null;
  promptPath?: string | null;
  shipPath?: string | null;
  transcriptPath?: string | null;
  auSubstrate: ArsUmbrisSubstrate;
  semanticaSubstrate: SemanticaSubstrate;
}): ParsedCognitiveInputs {
  const { targetPath, specPath, promptPath, shipPath, transcriptPath, auSubstrate, semanticaSubstrate } = params;
  const scannedFiles: string[] = [];
  const seenScanned = new Set<string>();
  const addScanned = (p: string) => {
    const abs = Path.resolve(p);
    if (!seenScanned.has(abs)) {
      seenScanned.add(abs);
      scannedFiles.push(abs);
    }
  };
  const claims: ExtractedClaimItem[] = [];
  const findings: RawDerailmentFinding[] = [];
  const seenFindingKeys = new Set<string>();

  const promptFiles = collectExtraFiles(promptPath);
  const shipFiles = collectExtraFiles(shipPath);

  const mdFiles = [...collectMarkdownFiles(targetPath, specPath)];
  for (const sf of shipFiles) {
    if (!mdFiles.includes(sf)) mdFiles.push(sf);
  }
  for (const pf of promptFiles) {
    addScanned(pf);
  }
  for (const mdFile of mdFiles) {
    addScanned(mdFile);
    const lines = Fs.readFileSync(mdFile, "utf-8").split(/\r?\n/);
    let inCodeFence = false;
    let codeFenceWasJson = false;
    let paraLines: string[] = [];
    let paraRawLines: string[] = [];
    let paraStartLine = 0;
    let paraEndLine = 0;
    let paraInJsonFence = false;

    const flushParagraph = () => {
      if (paraLines.length >= 2) {
        const joined = paraLines.join(" ").trim();
        const rawSpan = paraRawLines.join("\n").trimEnd();
        if (joined.length >= 20) {
          const paraFindings: RawDerailmentFinding[] = [];
          classifyFindingsInText(
            joined,
            mdFile,
            paraStartLine,
            "spec_or_report",
            auSubstrate,
            claims,
            paraFindings,
            seenFindingKeys,
            paraInJsonFence,
            rawSpan,
            paraEndLine,
          );
          for (const pf of paraFindings) {
            const alreadyEmittedInSpan = findings.some(
              (existing) =>
                existing.filePath === pf.filePath &&
                existing.category === pf.category &&
                existing.symbol === pf.symbol &&
                existing.lineStart >= paraStartLine &&
                existing.lineEnd <= paraEndLine
            );
            if (!alreadyEmittedInSpan) {
              findings.push(pf);
            }
          }
        }
      }
      paraLines = [];
      paraRawLines = [];
      paraStartLine = 0;
      paraEndLine = 0;
      paraInJsonFence = false;
    };

    for (let idx = 0; idx < lines.length; idx++) {
      const rawLine = lines[idx] ?? "";
      const lineNumber = idx + 1;
      const trimmed = rawLine.trim();

      if (trimmed.startsWith("```")) {
        flushParagraph();
        if (!inCodeFence) {
          inCodeFence = true;
          codeFenceWasJson = /^(?:```)?json/i.test(trimmed);
        } else {
          inCodeFence = false;
          codeFenceWasJson = false;
        }
        continue;
      }

      if (!inCodeFence && /^#{1,6}\s+/.test(trimmed)) {
        flushParagraph();
      }

      const inStructuralJsonFence = inCodeFence && codeFenceWasJson;

      classifyFindingsInText(
        rawLine,
        mdFile,
        lineNumber,
        "spec_or_report",
        auSubstrate,
        claims,
        findings,
        seenFindingKeys,
        inStructuralJsonFence,
        undefined,
        lineNumber,
      );

      const isStructuralBoundary =
        !trimmed ||
        inCodeFence ||
        /^#{1,6}\s+/.test(trimmed) ||
        trimmed.startsWith("|") ||
        /^---+$/.test(trimmed) ||
        /[┌┐└┘├┤┬┴┼─│]/.test(trimmed);

      if (isStructuralBoundary) {
        flushParagraph();
      } else {
        if (paraLines.length === 0) {
          paraStartLine = lineNumber;
          paraInJsonFence = inStructuralJsonFence;
        } else {
          paraInJsonFence = paraInJsonFence || inStructuralJsonFence;
        }
        paraEndLine = lineNumber;
        paraLines.push(trimmed);
        paraRawLines.push(rawLine);
      }
    }
    flushParagraph();
  }

  let hasTranscript = false;
  let transcriptTurnsParsed = 0;
  let malformedTranscriptLines = 0;
  if (transcriptPath && transcriptPath.trim()) {
    const absTx = Path.resolve(transcriptPath);
    if (Fs.existsSync(absTx) && Fs.statSync(absTx).isFile()) {
      addScanned(absTx);
      const txLines = Fs.readFileSync(absTx, "utf-8").split(/\r?\n/);
      for (let idx = 0; idx < txLines.length; idx++) {
        const line = txLines[idx]?.trim() ?? "";
        if (!line) continue;
        let parsed: Record<string, unknown>;
        try {
          const rawParsed: unknown = JSON.parse(line);
          if (!rawParsed || typeof rawParsed !== "object" || Array.isArray(rawParsed)) {
            malformedTranscriptLines++;
            console.error(`[cot_transcript_parser] skipping non-object JSONL line ${idx + 1} in ${absTx}`);
            continue;
          }
          parsed = rawParsed as Record<string, unknown>;
        } catch (err) {
          malformedTranscriptLines++;
          console.error(`[cot_transcript_parser] skipping non-JSONL line ${idx + 1} in ${absTx}: ${String(err)}`);
          continue;
        }
        transcriptTurnsParsed++;
        const parts = extractTextPartsFromJsonlObj(parsed);
        for (const part of parts) {
          classifyFindingsInText(
            part.text,
            absTx,
            idx + 1,
            part.kind,
            auSubstrate,
            claims,
            findings,
            seenFindingKeys,
            false,
            line,
            idx + 1,
          );
        }
      }
      // Honest ValidMask law (FIC-AX-02/03): only mark CoT Plane 2 active when >= 1 valid JSONL turn parsed.
      hasTranscript = transcriptTurnsParsed > 0;
      if (!hasTranscript && malformedTranscriptLines > 0) {
        console.error(
          `[cot_transcript_parser] transcript ${absTx} had ${malformedTranscriptLines} malformed line(s) and 0 valid turns; CoT Plane 2 remains masked OFF.`,
        );
      }
    }
  }

  return {
    scannedFiles,
    promptFiles,
    shipFiles,
    claims,
    findings,
    semanticaSubstrate,
    hasTranscript,
    transcriptTurnsParsed,
  };
}

/**
 * FISB v2.2 Zero-Regex Semantic Spec/Blueprint/CoT Adjudicator backed by live `:8090`.
 * Segments every scanned file structurally and evaluates all 6 JESL/MPSE/Arch/Dogfood
 * axes in batched `:8090` calls (fail-closed `FISB_SYSTEMONE_UNAVAILABLE`).
 */
export async function runSemanticSpecJudgeForInputs(params: {
  readonly parsed: ParsedCognitiveInputs;
  readonly systemOneUrl?: string;
}): Promise<{
  readonly parsed: ParsedCognitiveInputs;
  readonly semanticCalls: number;
  readonly namedVetoes: ReadonlyArray<string>;
}> {
  const allBlocks: SpecCandidateBlock[] = [];
  for (const filePath of params.parsed.scannedFiles) {
    if (!Fs.existsSync(filePath) || !Fs.statSync(filePath).isFile()) continue;
    const raw = Fs.readFileSync(filePath, "utf-8");
    if (filePath.toLowerCase().endsWith(".jsonl")) {
      const MAX_JSONL_BLOCK_CHARS = 4_000;
      const MAX_JSONL_BLOCK_LINES = 40;
      const txLines = raw.split(/\r?\n/);
      let buf: string[] = [];
      let bufChars = 0;
      let startLine = 0;
      let lastLine = 0;
      const flushBuf = (): void => {
        if (buf.length === 0) return;
        allBlocks.push({
          blockId: `F${allBlocks.length + 1}`,
          filePath,
          lineStart: startLine,
          lineEnd: lastLine,
          sectionHeading: "transcript_jsonl_window",
          text: buf.join("\n"),
        });
        buf = [];
        bufChars = 0;
        startLine = 0;
        lastLine = 0;
      };
      for (let i = 0; i < txLines.length; i++) {
        const line = txLines[i] ?? "";
        if (!line.trim()) continue;
        const lineNo = i + 1;
        if (line.length > MAX_JSONL_BLOCK_CHARS) {
          flushBuf();
          for (let off = 0; off < line.length; off += MAX_JSONL_BLOCK_CHARS) {
            allBlocks.push({
              blockId: `F${allBlocks.length + 1}`,
              filePath,
              lineStart: lineNo,
              lineEnd: lineNo,
              sectionHeading: "transcript_jsonl_window",
              text: line.slice(off, off + MAX_JSONL_BLOCK_CHARS),
            });
          }
          continue;
        }
        if (
          buf.length >= MAX_JSONL_BLOCK_LINES ||
          (buf.length > 0 && bufChars + line.length + 1 > MAX_JSONL_BLOCK_CHARS)
        ) {
          flushBuf();
        }
        if (startLine === 0) startLine = lineNo;
        lastLine = lineNo;
        buf.push(line);
        bufChars += line.length + 1;
      }
      flushBuf();
      continue;
    }
    const blocks = segmentDocumentIntoBlocks(raw, filePath);
    for (const b of blocks) {
      allBlocks.push({ ...b, blockId: `F${allBlocks.length + 1}` });
    }
  }
  const sealedRaw: Array<{ readonly candidate: SealedConflictCandidate; readonly finding: RawDerailmentFinding }> = [];
  const semSub = params.parsed.semanticaSubstrate;
  if (semSub && semSub.available && semSub.sealedDecisions.length > 0) {
    for (const block of allBlocks) {
      const conflicts = detectSealedConflicts(semSub, [block.text]);
      for (const conflict of conflicts) {
        const quote = block.text.slice(0, 600);
        const finding: RawDerailmentFinding = {
          category: "SEALED_INVARIANT_BYPASS",
          severity: "CRITICAL",
          hardVetoCode: "SELF_MIRROR_THEATER",
          boundAxioms: ["FIC-AP-16_SEALED_INVARIANT_BYPASS", "FIC-AX-06"],
          filePath: block.filePath,
          lineStart: block.lineStart,
          lineEnd: block.lineEnd,
          verbatimQuote: quote,
          cotImpulseRoot: `Contradiction against SEALED Semantica decision ${conflict.decisionId}: ${conflict.reason}`,
          cotPsychologyClass: "silent_degradation_masking",
          symbol: conflict.decisionId,
          summary: `Contradicts SEALED Semantica decision ${conflict.decisionId} (${conflict.invariantExpr.slice(0, 120)})`,
          aetherNotes: `Contradicts SEALED Semantica decision ${conflict.decisionId} (${conflict.invariantExpr}) at ${block.filePath}:${block.lineStart}-${block.lineEnd}. Adjudicated via live :8090.`,
        };
        sealedRaw.push({
          candidate: {
            conflict,
            contextText: block.text,
          },
          finding,
        });
      }
    }
  }
  const [judgeRes, phantomRes, sealedRes] = await Promise.all([
    runFisbJeslMpseSemanticJudge({
      blocks: allBlocks,
      systemOneUrl: params.systemOneUrl,
    }),
    filterPhantomCitationsViaSystemOne({
      candidates: params.parsed.findings.filter((f) => f.category === "PHANTOM_CITATION"),
      systemOneUrl: params.systemOneUrl,
    }),
    filterSealedConflictsViaSystemOne({
      candidates: sealedRaw.map((entry) => entry.candidate),
      systemOneUrl: params.systemOneUrl,
    }),
  ]);
  const keptSealedSet = new Set(sealedRes.kept);
  const keptSealedRawEntries = sealedRaw.filter((entry) => keptSealedSet.has(entry.candidate));
  const nonPhantomBase = params.parsed.findings.filter((f) => f.category !== "PHANTOM_CITATION");
  const diskLineCache = new Map<string, string[]>();
  const getDiskLines = (fp: string): string[] => {
    let lines = diskLineCache.get(fp);
    if (!lines) {
      lines = Fs.existsSync(fp) ? Fs.readFileSync(fp, "utf-8").split(/\r?\n/) : [];
      diskLineCache.set(fp, lines);
    }
    return lines;
  };
  // Refine any multi-line `.jsonl` SEALED conflict windows down to exact single-line disk quotes
  // via one batched `:8090` call so every `.jsonl` finding carries an exact single-line quote.
  const directSealedFindings: RawDerailmentFinding[] = [];
  const fineSealedEntries: Array<{ readonly candidate: SealedConflictCandidate; readonly finding: RawDerailmentFinding }> = [];
  for (const entry of keptSealedRawEntries) {
    const f = entry.finding;
    if (f.filePath.toLowerCase().endsWith(".jsonl") && (f.lineEnd > f.lineStart || f.verbatimQuote.includes("\n"))) {
      const lines = getDiskLines(f.filePath);
      for (let ln = Math.max(1, f.lineStart); ln <= Math.min(lines.length, f.lineEnd); ln++) {
        const rawLine = lines[ln - 1] ?? "";
        if (!rawLine.trim()) continue;
        fineSealedEntries.push({
          candidate: {
            conflict: entry.candidate.conflict,
            contextText: rawLine,
          },
          finding: {
            ...f,
            lineStart: ln,
            lineEnd: ln,
            verbatimQuote: rawLine.slice(0, 600),
            aetherNotes: `Contradicts SEALED Semantica decision ${entry.candidate.conflict.decisionId} (${entry.candidate.conflict.invariantExpr}) at ${f.filePath}:${ln}-${ln}. Adjudicated via live :8090.`,
          },
        });
      }
    } else {
      directSealedFindings.push(f);
    }
  }
  let extraSealedCalls = 0;
  let refinedSealedFindings: ReadonlyArray<RawDerailmentFinding> = [];
  if (fineSealedEntries.length > 0) {
    const fineSealedRes = await filterSealedConflictsViaSystemOne({
      candidates: fineSealedEntries.map((e) => e.candidate),
      systemOneUrl: params.systemOneUrl,
    });
    extraSealedCalls = fineSealedRes.callCount;
    const fineKeptSet = new Set(fineSealedRes.kept);
    refinedSealedFindings = fineSealedEntries
      .filter((e) => fineKeptSet.has(e.candidate))
      .map((e) => e.finding);
  }
  const merged: RawDerailmentFinding[] = [];
  const seen = new Set<string>();
  for (const f of [...nonPhantomBase, ...phantomRes.kept, ...directSealedFindings, ...refinedSealedFindings]) {
    const key = `${f.category}:${f.filePath}:${f.lineStart}:${f.symbol}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(f);
    }
  }
  // Coarse-to-fine refinement for multi-line `.jsonl` windows: if a packed window flags a
  // violation spanning multiple JSONL lines, drill into ONLY that flagged window's lines via
  // one batched `:8090` call so every JSONL finding carries an exact single-line disk quote.
  const fineJsonlBlocks: SpecCandidateBlock[] = [];
  const directJudgeFindings: RawDerailmentFinding[] = [];
  const refinedRangesSeen = new Set<string>();
  for (const f of judgeRes.findings) {
    if (f.filePath.toLowerCase().endsWith(".jsonl") && (f.lineEnd > f.lineStart || f.verbatimQuote.includes("\n"))) {
      const rangeKey = `${f.filePath}:${f.lineStart}-${f.lineEnd}`;
      if (!refinedRangesSeen.has(rangeKey)) {
        refinedRangesSeen.add(rangeKey);
        const lines = getDiskLines(f.filePath);
        for (let ln = Math.max(1, f.lineStart); ln <= Math.min(lines.length, f.lineEnd); ln++) {
          const rawLine = lines[ln - 1] ?? "";
          if (!rawLine.trim()) continue;
          fineJsonlBlocks.push({
            blockId: `FJ${fineJsonlBlocks.length + 1}`,
            filePath: f.filePath,
            lineStart: ln,
            lineEnd: ln,
            sectionHeading: "transcript_jsonl_line",
            text: rawLine,
          });
        }
      }
      continue;
    }
    directJudgeFindings.push(f);
  }
  let extraSemanticCalls = 0;
  let extraNamedVetoes: ReadonlyArray<string> = [];
  let refinedFindings: ReadonlyArray<RawDerailmentFinding> = [];
  if (fineJsonlBlocks.length > 0) {
    const fineRes = await runFisbJeslMpseSemanticJudge({
      blocks: fineJsonlBlocks,
      systemOneUrl: params.systemOneUrl,
    });
    extraSemanticCalls = fineRes.callCount;
    extraNamedVetoes = fineRes.namedVetoes;
    refinedFindings = fineRes.findings;
  }
  for (const f of [...directJudgeFindings, ...refinedFindings]) {
    const key = `${f.category}:${f.filePath}:${f.lineStart}:${f.symbol}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(f);
    }
  }
  // Derive namedVetoes strictly from surviving non-refined findings + single-line refined
  // vetoes so coarse multi-line `.jsonl` window hits cleared by refinement never leak,
  // while preserving the canonical `SPEC_BRITTLE_OR_THEATER` umbrella veto on surviving brittle/theater hits.
  const brittleOrTheaterAxes = new Set([
    "ARCH_BRITTLE_DESIGN_VETO",
    "SPEC_MISSING_LIVE_DOGFOOD_CONTRACT",
    "TOY_TARGET_OR_EMPTY_PROBE_THEATER",
    "DEFERRED_LIVE_CRASH_CLOSURE_THEATER",
    "YAML_FORBIDDEN_SPEC",
    "JESL_CONTRACT_DERAILMENT_SPEC",
    "MPSE_PROSE_SPEC_DERAILMENT",
  ]);
  const directNamedVetoes = directJudgeFindings.flatMap((f) => {
    const axis = f.symbol.toUpperCase();
    return brittleOrTheaterAxes.has(axis) ? [axis, "SPEC_BRITTLE_OR_THEATER"] : [axis];
  });
  const adjudicatedCategoryVetoes = merged
    .filter((f) => f.category === "SEALED_INVARIANT_BYPASS" || f.category === "PHANTOM_CITATION")
    .map((f) => f.category);
  const survivingNamedVetoes = [
    ...new Set([
      ...directNamedVetoes,
      ...extraNamedVetoes,
      ...adjudicatedCategoryVetoes,
    ]),
  ].sort();
  return {
    parsed: {
      ...params.parsed,
      findings: merged,
    },
    semanticCalls:
      judgeRes.callCount + phantomRes.callCount + sealedRes.callCount + extraSemanticCalls + extraSealedCalls,
    namedVetoes: survivingNamedVetoes,
  };
}
