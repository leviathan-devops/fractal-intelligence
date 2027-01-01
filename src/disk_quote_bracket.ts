/**
 * disk_quote_bracket.ts — L2 Verbatim Disk Quote Verifier.
 *
 * Physically opens every cited file on disk via adapters/rg.ts, verifies line
 * bounds and byte-exact quotes + sha256, and rejects fabricated citations
 * (`FASB_FABRICATED_CITATION`).
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import type { HardVetoCode } from "@fac/core";
import type { AtomicBugRecord, BlastHopsSummary, BugSeverity, TriageLane } from "./contracts";
import { rgVerifyLineRange } from "./adapters/rg";
import { normalizeLeanJsonNotes, slugifyBugCategory } from "@fac/brain-core";

export interface RawDetectedBug {
  readonly bugId?: string;
  readonly severity: BugSeverity;
  readonly category: string;
  readonly hardVetoCode: HardVetoCode;
  readonly filePath: string;
  readonly relPath?: string;
  readonly lineStart: number;
  readonly lineEnd: number;
  readonly symbol?: string;
  readonly verbatimDiskQuote?: string;
  readonly quoteSha256?: string;
  readonly boundAxioms: ReadonlyArray<string>;
  readonly cotImpulseRoot: string;
  readonly mpseViolationEq: string;
  readonly mpseObservedState: string;
  readonly mpseTargetFixInvariant: string;
  readonly aetherNotes?: string;
  readonly triageLane?: TriageLane;
  readonly violatedMpseIds?: ReadonlyArray<string>;
  readonly ripwireCallers?: ReadonlyArray<string>;
  readonly blastHops?: BlastHopsSummary;
  readonly graphifyCommunity?: string;
}

export interface VerifiedDiskBug extends AtomicBugRecord {
  readonly relPath: string;
  readonly hardVetoCode: HardVetoCode;
  readonly symbol: string;
  readonly triageLane: TriageLane;
  readonly violatedMpseIds: ReadonlyArray<string>;
  readonly ripwireCallers: ReadonlyArray<string>;
  readonly blastHops: BlastHopsSummary;
  readonly graphifyCommunity: string;
}

export function verifySingleDiskQuote(
  raw: RawDetectedBug,
  targetRoot: string,
  assignedIndex: number
): VerifiedDiskBug {
  const resolvedRoot = Path.resolve(targetRoot);
  const absPath = Path.isAbsolute(raw.filePath)
    ? Path.resolve(raw.filePath)
    : Path.resolve(resolvedRoot, raw.filePath);

  if (!Fs.existsSync(absPath)) {
    throw new Error(`FASB_FABRICATED_CITATION: cited file does not exist on disk: ${absPath}`);
  }
  const canonRoot = Fs.existsSync(resolvedRoot) ? Fs.realpathSync(resolvedRoot) : resolvedRoot;
  const canonFile = Fs.realpathSync(absPath);
  const relFromRoot = Path.relative(canonRoot, canonFile);
  if (relFromRoot.startsWith("..") || Path.isAbsolute(relFromRoot)) {
    throw new Error(
      `FASB_FABRICATED_CITATION: cited file escapes targetRoot (${canonRoot}): ${canonFile}`
    );
  }

  const disk = rgVerifyLineRange(absPath, raw.lineStart, raw.lineEnd);

  if (raw.verbatimDiskQuote !== undefined && raw.verbatimDiskQuote !== disk.quote) {
    throw new Error(
      `FASB_FABRICATED_CITATION: verbatimDiskQuote mismatch at ${absPath}:${raw.lineStart}-${raw.lineEnd}`
    );
  }
  if (raw.quoteSha256 !== undefined && raw.quoteSha256 !== disk.sha256) {
    throw new Error(
      `FASB_FABRICATED_CITATION: quoteSha256 mismatch at ${absPath}:${raw.lineStart}-${raw.lineEnd}`
    );
  }

  const bugId = raw.bugId ?? `BUG-${String(assignedIndex).padStart(4, "0")}`;
  const canonicalRelPath = relFromRoot.replace(/\\/g, "/") || Path.basename(canonFile);
  if (raw.relPath !== undefined) {
    const normalizedClaimed = raw.relPath.replace(/\\/g, "/").replace(/^\.\//, "");
    if (
      normalizedClaimed.startsWith("..") ||
      Path.isAbsolute(normalizedClaimed) ||
      normalizedClaimed !== canonicalRelPath
    ) {
      throw new Error(
        `FASB_FABRICATED_CITATION: relPath mismatch (${raw.relPath} != ${canonicalRelPath})`
      );
    }
  }
  const relPath = canonicalRelPath;
  const slug = slugifyBugCategory(raw.category);
  const notesAuthor: "aether_acp" | "deterministic_analyzer" = raw.aetherNotes?.trim()
    ? "aether_acp"
    : "deterministic_analyzer";
  const notes = normalizeLeanJsonNotes({
    rawNotes: raw.aetherNotes,
    fallbackSummary: `${raw.category} (${raw.hardVetoCode}) verified at ${relPath}:${disk.lineStart}-${disk.lineEnd} (${raw.symbol ?? "module_scope"}): ${raw.mpseObservedState}`,
    targetFix: raw.mpseTargetFixInvariant,
  });

  return {
    bugId,
    slug,
    severity: raw.severity,
    category: raw.category,
    filePath: absPath,
    relPath,
    lineStart: disk.lineStart,
    lineEnd: disk.lineEnd,
    verbatimDiskQuote: disk.quote,
    quoteSha256: disk.sha256,
    boundAxioms: [...raw.boundAxioms],
    cotImpulseRoot: raw.cotImpulseRoot,
    mpseViolationEq: raw.mpseViolationEq,
    mpseObservedState: raw.mpseObservedState,
    mpseTargetFixInvariant: raw.mpseTargetFixInvariant,
    notes,
    notesAuthor,
    aetherNotes: raw.aetherNotes?.trim() || notes,
    pass2FacArchetype: null,
    pass2RiskProb: null,
    pass2BlastHops: raw.blastHops ?? null,
    hardVetoCode: raw.hardVetoCode,
    symbol: raw.symbol ?? "module_scope",
    triageLane: raw.triageLane ?? "RED_FLAG",
    violatedMpseIds:
      raw.violatedMpseIds && raw.violatedMpseIds.length > 0
        ? [...raw.violatedMpseIds]
        : ["BUILD-MPSE-01", ...raw.boundAxioms],
    ripwireCallers: raw.ripwireCallers ? [...raw.ripwireCallers] : [],
    blastHops: raw.blastHops ?? { h1: 0, h2: 0, h3: 0 },
    graphifyCommunity: raw.graphifyCommunity ?? "comm-01-root",
  };
}

export function verifyDiskQuoteBracket(
  rawBugs: ReadonlyArray<RawDetectedBug>,
  targetRoot: string
): { readonly verified: ReadonlyArray<VerifiedDiskBug>; readonly rgVerifications: number } {
  const verified: VerifiedDiskBug[] = [];
  for (let i = 0; i < rawBugs.length; i++) {
    verified.push(verifySingleDiskQuote(rawBugs[i]!, targetRoot, i + 1));
  }
  return {
    verified,
    rgVerifications: rawBugs.length,
  };
}
