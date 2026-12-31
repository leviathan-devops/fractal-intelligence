/**
 * canon_and_disk_bracket.ts — Anti-Hallucination Bracket (`AP-4`).
 *
 * Verifies every worker/parser finding against live `/usr/bin/rg` disk lines (SHA-256)
 * and Brain-2 Ars Umbris `FIC-AX-*` SSD cards. Rejects fabricated citations or quotes
 * (`FISB_FABRICATED_CITATION`).
 */

import * as Path from "node:path";
import { type ArsUmbrisCard, type ArsUmbrisSubstrate, resolveFicAxiomCard } from "./adapters/arsumbris";
import { type RgAdapterTelemetry, verifyDiskLineQuote, verifySymbolWithRipwire } from "./adapters/rg";
import type { RawDerailmentFinding } from "./cot_transcript_parser";

export class FabricatedCitationError extends Error {
  readonly code = "FISB_FABRICATED_CITATION";
  readonly detail: Record<string, unknown>;

  constructor(message: string, detail: Record<string, unknown> = {}) {
    super(`FISB_FABRICATED_CITATION: ${message}`);
    this.name = "FabricatedCitationError";
    this.detail = detail;
  }
}

export interface BracketedFinding extends RawDerailmentFinding {
  readonly verifiedDiskQuote: string;
  readonly quoteSha256: string;
  readonly resolvedAxiomCards: ReadonlyArray<{ id: string; filePath: string; sha256: string }>;
  readonly ripwireVerified: boolean;
}

export interface BracketResult {
  readonly verifiedFindings: ReadonlyArray<BracketedFinding>;
  readonly rejectedFindings: ReadonlyArray<{ finding: RawDerailmentFinding; reason: string }>;
}

/**
 * Verify a candidate finding's cited file:line quote via `rg` and resolve its
 * bound `FIC-AX-*` / `FIC-AP-*` axioms onto live Ars Umbris SSD cards.
 */
export function verifyCanonAndDiskBracket(params: {
  findings: ReadonlyArray<RawDerailmentFinding>;
  auSubstrate: ArsUmbrisSubstrate;
  telemetry: RgAdapterTelemetry;
  repoDirForRipwire?: string | null;
  failOnPhantomAuditOutput?: boolean;
}): BracketResult {
  const { findings, auSubstrate, telemetry, repoDirForRipwire, failOnPhantomAuditOutput } = params;
  const verifiedFindings: BracketedFinding[] = [];
  const rejectedFindings: Array<{ finding: RawDerailmentFinding; reason: string }> = [];

  for (const f of findings) {
    // 1. Verify verbatim disk quote using rg + SHA-256
    const diskCheck = verifyDiskLineQuote(f.filePath, f.lineStart, f.lineEnd, telemetry, f.verbatimQuote);
    if (!diskCheck.verified) {
      const reason = diskCheck.reason ?? `Disk quote check failed for ${f.filePath}:${f.lineStart}`;
      if (failOnPhantomAuditOutput) {
        throw new FabricatedCitationError(reason, { finding: f });
      }
      rejectedFindings.push({ finding: f, reason });
      continue;
    }

    // 2. Verify bound FIC axioms map to real loaded Ars Umbris SSD cards
    const resolvedCards: Array<{ id: string; filePath: string; sha256: string }> = [];
    let missingAxiom: string | null = null;
    for (const ax of f.boundAxioms) {
      const card: ArsUmbrisCard | null = resolveFicAxiomCard(auSubstrate, ax);
      if (!card) {
        missingAxiom = ax;
        break;
      }
      resolvedCards.push({ id: card.id, filePath: card.filePath, sha256: card.sha256 });
    }
    if (missingAxiom) {
      const reason = `Bound axiom '${missingAxiom}' does not resolve to any Ars Umbris SSD card`;
      if (failOnPhantomAuditOutput) {
        throw new FabricatedCitationError(reason, { finding: f, missingAxiom });
      }
      rejectedFindings.push({ finding: f, reason });
      continue;
    }

    // 3. Optional secondary ripwire verification if target directory is a code repo
    let ripwireVerified = false;
    if (repoDirForRipwire && f.symbol) {
      const rw = verifySymbolWithRipwire(Path.resolve(repoDirForRipwire), f.symbol, telemetry);
      ripwireVerified = rw.verified;
    }

    verifiedFindings.push({
      ...f,
      verifiedDiskQuote: diskCheck.verbatimDiskQuote,
      quoteSha256: diskCheck.quoteSha256,
      resolvedAxiomCards: resolvedCards,
      ripwireVerified,
    });
  }

  return { verifiedFindings, rejectedFindings };
}
