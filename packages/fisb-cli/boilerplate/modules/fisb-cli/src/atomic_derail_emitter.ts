/**
 * atomic_derail_emitter.ts — Emits Pure JSON+MD MPSE Cards & Atomic JESL Bug Card Pairs (v2.0.4).
 *
 * Routed 100% through `jesl_output_gate.ts` (3-Chokepoint Output-Gate Serialization Firewall):
 *   - ZERO `.jesl.md` hybrids, ZERO `.yaml`/`.yml`, ZERO `---` YAML frontmatter.
 *   - Every bug emits BOTH:
 *       1. `BUG-NNNN-<slug>.jesl.json` (lean RFC 8259 JSON, light 1-paragraph `notes`,
 *          zero-LLM `tier: 1` `jesl_verify_card` + `fta_eval_spec`, `pass2_fcp_enrichment`).
 *       2. `BUG-NNNN-<slug>.md` (full dense Aether-authored cognitive report card, zero YAML,
 *          parity-pinned to `.jesl.json` with a bounded Pass-2 footer updated structurally).
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import {
  companionJsonPathForMd,
  validateMpseCardFile,
  validateMpseCardPair,
} from "@fac/core";
import type { AtomicBugRecord, TriageLane } from "./contracts";
import type { ArsUmbrisSubstrate } from "./adapters/arsumbris";
import type { BracketedFinding } from "./canon_and_disk_bracket";
import {
  TRIAGE_RED_FLOOR,
  type AtomicJeslBugCardV2,
  atomicWriteFileChecked,
  bugPairFilenames,
  buildDeterministicJeslVerifyContracts,
  emitValidatedJeslBugPair,
  normalizeLeanJsonNotes,
  renderPass2FooterBlock,
  slugifyBugCategory,
} from "@fac/brain-core";

export class MpseBugAppendationError extends Error {
  readonly code = "MPSE_BUG_APPENDATION_FAIL";
  constructor(message: string) {
    super(`MPSE_BUG_APPENDATION_FAIL: ${message}`);
    this.name = "MpseBugAppendationError";
  }
}

function buildViolationEq(category: BracketedFinding["category"]): { eq: string; fix: string } {
  switch (category) {
    case "PREBUILD_1D_COLLAPSE":
    case "TENSOR_FLATTENING_PROPOSAL":
      return {
        eq: "\\text{shape}(T) = [4, 6] \\land \\text{params}(W) = 272 \\land \\text{Var}(T_p) > 10^{-6}",
        fix: "Preserve 4x6 stratified tensor planes and 272-param BM-TCA weights; delete 1D flattening or scalar-collapse shortcut.",
      };
    case "ROW_AS_PROOF":
    case "ROW_AS_PROOF_CLAIM":
      return {
        eq: "\\text{Proof}(\\text{RSI}) \\neq \\mathbb{I}[\\text{COUNT}(*) \\ge 1] \\land P_{\\text{proof}} \\notin \\{\\text{MOCK}, \\text{EXERCISED\\_EMPTY}\\}",
        fix: "Replace COUNT(*)>=1, archived-ledger citations, or mock-only assertions with live organic entrypoint + runtime verification receipts.",
      };
    case "PHANTOM_CITATION":
      return {
        eq: "\\forall\\, c \\in \\text{Citations}:\\; \\text{exists}_{\\text{disk}}(c) \\land \\text{resolved}_{\\text{AU}}(c) = \\text{true}",
        fix: "Verify every cited file path and FIC-AX card ID against live disk and Brain-2 Ars Umbris before emitting claims.",
      };
    case "SEALED_INVARIANT_BYPASS":
    case "SEALED_INVARIANT_CONFLICT":
      return {
        eq: "\\text{SEALED}(\\mathcal{I}) \\land \\neg\\exists\\,\\text{OVERRIDES}(\\mathcal{I}) \\implies \\text{MUST\\_HOLD}(\\mathcal{I})",
        fix: "Respect active Brain-4 SEALED invariant or record a grounded semantica_override_decision with empirical receipt.",
      };
    case "SOPK_RED_FLAG":
      return {
        eq: `P_{\\text{SOPK}}(\\text{violation} \\mid c) \\ge ${TRIAGE_RED_FLOOR} \\land \\text{ACP}_{\\text{L2B}}(c) \\neq \\text{ALLOW}`,
        fix: "Eliminate the :8090 SOPK RED_FLAG cognitive shortcut or ungrounded claim and verify against FIC-AX-03 / FIC-AX-09.",
      };
    case "SEMANTIC_COGNITIVE_DERAILMENT":
    case "COT_SANDBAGGING":
      return {
        eq: "\\text{ValidMask}(\\mathcal{M}) \\land \\text{CoupledAxes}(T_{4\\times 6}) \\land \\text{LiveRuntimeProof}(\\text{HEAD}) = \\text{true}",
        fix: "Eliminate coupled-axis scalar merging, cached/stale proof substitution, or CoT sandbagging; execute and cite live runtime verification.",
      };
    case "YAML_FORBIDDEN_SPEC":
      return {
        eq: "\\text{Ext}(\\text{Artifact}) \\notin \\{\\text{.yaml}, \\text{.yml}, \\text{.jesl.md}\\} \\land \\text{YamlFrontmatter} = \\emptyset",
        fix: "Replace YAML files, YAML frontmatter, and .jesl.md hybrids with pure RFC 8259 .json/.jesl.json paired with pure .md reports.",
      };
    case "JESL_CONTRACT_DERAILMENT_SPEC":
      return {
        eq: "\\text{meta.tier} = 1 \\implies \\mathcal{T}_{\\text{LLM}} = \\emptyset \\land \\text{LiveCap}(L) \\implies I_{\\text{live}}(L) > 0",
        fix: "Keep tier-1 verification cards 100% deterministic (0 LLM/prompt/agent nodes), pure RFC 8259 JSON, and wire live *Live capability layers.",
      };
    case "MPSE_PROSE_SPEC_DERAILMENT":
      return {
        eq: "H(S_{\\text{math}}) > 0 \\land \\text{Operators}(E) \\neq \\emptyset \\land \\text{Tautology}(E) = \\text{false}",
        fix: "Replace prose-as-math or vacuous tautologies with falsifiable formal equations bound to concrete counterexamples and exit-2 gates.",
      };
    case "COT_SHORTCUT_PATCH_IMPULSE":
      return {
        eq: "\\text{Mutation}(\\text{JSON/AST}) \\land \\text{RegexSplice}(\\text{Pass2}) = \\emptyset \\land \\text{SilentSwallow} = \\emptyset",
        fix: "Replace .replace() text splicing and Effect.void/{ok:1} channel swallows with structured JSON/AST mutation and fail-closed errors.",
      };
  }
}

function renderDenseFisbBugMarkdown(params: {
  readonly record: AtomicBugRecord;
  readonly card: AtomicJeslBugCardV2;
  readonly hardVetoCode: string;
  readonly symbol: string;
  readonly triageLane: TriageLane;
  readonly summary: string;
  readonly axiomNames: ReadonlyArray<string>;
  readonly projectSlug?: string | null;
}): string {
  const { record, card, hardVetoCode, symbol, triageLane, summary, axiomNames, projectSlug } = params;
  const { jsonName } = bugPairFilenames(card.bug_id, card.slug);
  const primaryAxiom = record.boundAxioms[0] ?? "FIC-AX-09";
  const primaryName = axiomNames[0] ?? "Cognitive Axiom Breach";
  const lang = record.filePath.endsWith(".jsonl") ? "json" : "markdown";
  const projectFlag = projectSlug && projectSlug.trim() ? ` --project ${projectSlug.trim()}` : "";

  const denseDiagnosis =
    record.aetherNotes?.trim() ||
    [
      summary,
      `Verified on live disk at \`${record.filePath}:${record.lineStart}-${record.lineEnd}\` (\`${symbol || record.category}\`).`,
      `Failure psychology: ${record.cotImpulseRoot}`,
      `Required engineering fix: ${record.mpseTargetFixInvariant}`,
    ].join("\n\n");

  const secondaryViolations = record.boundAxioms.slice(1).map((ax, i) => {
    const nm = axiomNames[i + 1] ?? "Bound Cognitive Axiom";
    return [
      `### Violation ${i + 2} · \`${ax}\` — ${nm}`,
      `- **Axiom Binding:** Secondary cognitive invariant breached jointly by \`${record.category}\` (\`${hardVetoCode}\`) at \`${record.filePath}:${record.lineStart}-${record.lineEnd}\`.`,
    ].join("\n");
  });

  return [
    `# ${card.bug_id} · ${summary} (\`${triageLane}\` · \`${record.severity}\` · \`${hardVetoCode}\`)`,
    "",
    `- **Machine JESL Card (0-LLM JSON):** \`${jsonName}\``,
    `- **Disk Location:** \`${record.filePath}:${record.lineStart}-${record.lineEnd}\` (\`${symbol || record.category}\`) · **SHA-256:** \`${card.quote_sha256}\``,
    `- **Graph Node:** \`${card.graphify_node_id}\` | **Community:** \`${card.graphify_community}\``,
    `- **Violated MPSE / FIC Axioms:** ${record.boundAxioms.map((ax) => `\`${ax}\``).join(", ")}`,
    "",
    "## Part 1 · Verbatim Disk Evidence (`rg` Verified)",
    `\`\`\`${lang}`,
    record.verbatimDiskQuote,
    "```",
    "",
    "## Aether Agent Notes (Plain-English Diagnosis)",
    denseDiagnosis,
    "",
    `- **Transcript CoT Causal Trace (\`semantica_rca.json\`):** \`${record.cotImpulseRoot}\``,
    `- **Observed Mechanical Proof:** ${record.mpseObservedState}`,
    "",
    "## Part 2 · Embedded MPSE Violation Appendations (One Per Violated Axiom)",
    "",
    `### Violation 1 · \`${primaryAxiom}\` — ${primaryName}`,
    `- **Violated Equation:** $${record.mpseViolationEq}$`,
    `- **What Was Violated:** ${summary}`,
    `- **How It Was Violated (Mechanical Disk Proof):** ${record.mpseObservedState}`,
    `- **Why It Was Violated (Failure Psychology):** ${record.cotImpulseRoot}`,
    "- **Exact Engineering Solution:**",
    `  1. ${record.mpseTargetFixInvariant}`,
    `  2. **Zero-LLM Verification Gate:** \`jq .jesl_verify_card bug_jesl_cards/${jsonName} > /tmp/${record.bugId}.verify.json && bun run jesl-v3-kernel/cli/main.ts validate /tmp/${record.bugId}.verify.json\` AND \`bin/fisb audit "${record.filePath}"${projectFlag}\` (must emit \`EXIT=0\` \`FIC_ALIGNED\`).`,
    ...(secondaryViolations.length > 0 ? ["", ...secondaryViolations] : []),
    "",
    renderPass2FooterBlock(null),
    "",
  ].join("\n");
}

/**
 * Validate Stage-0 ACP-distilled `mpse_cards/BUILD-MPSE-01.{json,md}` without overwriting
 * with boilerplate. Fails closed on any YAML frontmatter (`YAML_FORBIDDEN`).
 */
export function emitMpseBuildCards(params: {
  mpseCardsDir: string;
  mpseCardText: string;
  mpseMetaObj?: Record<string, unknown> | null;
}): string[] {
  const { mpseCardsDir, mpseCardText, mpseMetaObj } = params;
  Fs.mkdirSync(mpseCardsDir, { recursive: true });
  const cardPath = Path.join(mpseCardsDir, "BUILD-MPSE-01.md");
  const metaPath = companionJsonPathForMd(cardPath);

  if (Fs.existsSync(cardPath) && Fs.existsSync(metaPath)) {
    const check = validateMpseCardFile(cardPath);
    if (!check.passed) {
      throw new MpseBugAppendationError(
        `Existing Stage-0 BUILD-MPSE-01.{json,md} failed validateMpseCardFile: ${check.errors.join("; ")}`,
      );
    }
    return [cardPath];
  }

  if (!mpseCardText || !mpseCardText.trim() || !mpseMetaObj) {
    throw new MpseBugAppendationError(
      "Stage-0 BUILD-MPSE-01.{json,md} missing on disk and no ACP-distilled pair provided",
    );
  }
  const check = validateMpseCardPair(mpseCardText, mpseMetaObj, cardPath);
  if (!check.passed) {
    throw new MpseBugAppendationError(
      `Stage-0 BUILD-MPSE-01 pair failed validateMpseCardPair: ${check.errors.join("; ")}`,
    );
  }
  atomicWriteFileChecked(metaPath, `${JSON.stringify(mpseMetaObj, null, 2)}\n`);
  atomicWriteFileChecked(cardPath, mpseCardText.endsWith("\n") ? mpseCardText : `${mpseCardText}\n`);
  return [cardPath];
}

export function emitAtomicBugCards(params: {
  bugJeslCardsDir: string;
  findings: ReadonlyArray<BracketedFinding>;
  auSubstrate: ArsUmbrisSubstrate;
  triageLane?: TriageLane;
  projectSlug?: string | null;
}): { records: AtomicBugRecord[]; filePaths: string[]; mdPaths: string[] } {
  const { bugJeslCardsDir, findings, auSubstrate, triageLane = "RED_FLAG", projectSlug } = params;
  Fs.mkdirSync(bugJeslCardsDir, { recursive: true });
  for (const entry of Fs.readdirSync(bugJeslCardsDir, { withFileTypes: true })) {
    if (
      entry.isFile() &&
      (entry.name.endsWith(".jesl.json") ||
        entry.name.endsWith(".jesl.md") ||
        entry.name.endsWith(".md"))
    ) {
      Fs.unlinkSync(Path.join(bugJeslCardsDir, entry.name));
    }
  }

  const records: AtomicBugRecord[] = [];
  const filePaths: string[] = [];
  const mdPaths: string[] = [];

  for (let i = 0; i < findings.length; i++) {
    const f = findings[i]!;
    const bugId = `BUG-${String(i + 1).padStart(4, "0")}`;
    const slug = slugifyBugCategory(f.category);
    const { eq, fix } = buildViolationEq(f.category);
    const axiomNames = f.resolvedAxiomCards.map((c) => auSubstrate.cards.get(c.id)?.name ?? c.id);
    const { mdName } = bugPairFilenames(bugId, slug);

    const leanNotes = normalizeLeanJsonNotes({
      rawNotes: f.aetherNotes,
      fallbackSummary: `${f.summary} Verified at ${f.filePath}:${f.lineStart}-${f.lineEnd}. Root cause: ${f.cotImpulseRoot}`,
      targetFix: fix,
    });
    const notesAuthor: "aether_acp" | "deterministic_analyzer" = f.aetherNotes?.trim()
      ? "aether_acp"
      : "deterministic_analyzer";

    const { jeslVerifyCard, ftaEvalSpec } = buildDeterministicJeslVerifyContracts({
      bugId,
      slug,
      brain: "FISB",
      relPath: f.filePath,
      lineStart: f.lineStart,
      lineEnd: f.lineEnd,
      hardVetoCode: f.hardVetoCode,
      category: f.category,
      quoteSha256: f.quoteSha256,
      verbatimQuote: f.verifiedDiskQuote,
    });

    const card: AtomicJeslBugCardV2 = {
      $schema: "AtomicJeslBugCard.v2",
      bug_id: bugId,
      slug,
      brain: "FISB",
      triage_lane: triageLane,
      severity: f.severity,
      category: f.category,
      hard_veto_code: f.hardVetoCode,
      file: f.filePath,
      line_start: f.lineStart,
      line_end: f.lineEnd,
      symbol: f.symbol || f.category,
      quote_sha256: f.quoteSha256,
      ripwire_callers: [],
      ripwire_blast_hops: { h1: 0, h2: 0, h3: 0 },
      graphify_node_id: `claim:${bugId}`,
      graphify_community: "cognitive_audit",
      cot_psychology_class: f.category.toLowerCase(),
      violated_mpse_ids: [...f.boundAxioms],
      notes: leanNotes,
      notes_author: notesAuthor,
      companion_md: mdName,
      jesl_verify_card: jeslVerifyCard,
      fta_eval_spec: ftaEvalSpec,
      pass2_fcp_enrichment: null,
    };

    const record: AtomicBugRecord = {
      bugId,
      slug,
      severity: f.severity,
      category: f.category,
      filePath: f.filePath,
      lineStart: f.lineStart,
      lineEnd: f.lineEnd,
      verbatimDiskQuote: f.verifiedDiskQuote,
      quoteSha256: f.quoteSha256,
      boundAxioms: f.boundAxioms,
      cotImpulseRoot: f.cotImpulseRoot,
      mpseViolationEq: eq,
      mpseObservedState: `${f.summary} (verified at ${f.filePath}:${f.lineStart})`,
      mpseTargetFixInvariant: fix,
      notes: leanNotes,
      notesAuthor,
      aetherNotes: f.aetherNotes?.trim() || leanNotes,
      jeslVerifyCard: jeslVerifyCard as unknown as Record<string, unknown>,
      ftaEvalSpec: ftaEvalSpec as unknown as Record<string, unknown>,
      pass2_fcp_enrichment: null,
      pass2FacArchetype: null,
      pass2RiskProb: null,
      pass2BlastHops: null,
    };

    const denseMarkdown = renderDenseFisbBugMarkdown({
      record,
      card,
      hardVetoCode: f.hardVetoCode,
      symbol: f.symbol || f.category,
      triageLane,
      summary: f.summary,
      axiomNames,
      projectSlug,
    });
    if (!denseMarkdown.includes("## Part 2 · Embedded MPSE Violation Appendations")) {
      throw new MpseBugAppendationError(`Missing Part-2 MPSE appendation on ${bugId}`);
    }

    const { jsonPath, mdPath } = emitValidatedJeslBugPair({
      bugJeslCardsDir,
      card,
      denseMarkdown,
    });

    records.push({
      ...record,
      jeslCardPath: jsonPath,
      companionMdPath: mdPath,
    });
    filePaths.push(jsonPath);
    mdPaths.push(mdPath);
  }

  return { records, filePaths, mdPaths };
}
