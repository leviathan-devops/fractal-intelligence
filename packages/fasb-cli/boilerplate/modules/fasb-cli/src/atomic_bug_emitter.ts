/**
 * atomic_bug_emitter.ts — Stage-2 Atomic JESL Bug Card Emitter + Stage-3 Pass-2 Updater (v2.0.4).
 *
 * Emits an exact 1:1 pair per verified bug inside `bug_jesl_cards/` routed 100% through
 * `jesl_output_gate.ts` (3-Chokepoint Mechanical Output-Gate Serialization Firewall):
 *   1. `BUG-NNNN-<slug>.jesl.json` — Lean RFC 8259 JSON executable by `jesl-v3-kernel` (0 LLM),
 *      carrying a concise 1-paragraph `notes`, `tier: 1` `jesl_verify_card`, `fta_eval_spec`,
 *      and `pass2_fcp_enrichment`.
 *   2. `BUG-NNNN-<slug>.md` — Full dense human/operator Markdown report card (ZERO YAML),
 *      carrying verbatim code blocks, rich Aether diagnosis, CoT psychology, every violated MPSE
 *      equation, and a bounded Pass-2 footer updated structurally in Stage 3 (zero `.replace()`).
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import type {
  AtomicBugRecord,
  BlastHopsSummary,
  FcpPhase2Verdict,
  Pass2FcpEnrichment,
} from "./contracts";
import type { VerifiedDiskBug } from "./disk_quote_bracket";
import {
  JeslOutputGateError,
  type AtomicJeslBugCardV2,
  bugPairFilenames,
  buildDeterministicJeslVerifyContracts,
  emitValidatedJeslBugPair,
  normalizeLeanJsonNotes,
  renderPass2FooterBlock,
  slugifyBugCategory,
  updateValidatedJeslBugPairPass2,
} from "@fac/brain-core";

const MPSE_LAW_NAMES: Readonly<Record<string, { name: string; eq: string }>> = {
  "BUILD-MPSE-01": {
    name: "Fractal Architecture & Stratified Tensor Verification Invariants",
    eq: "\\forall c \\in \\mathcal{T}:\\; \\text{missing}(c) \\implies \\mathcal{M}(c)=0 \\;\\land\\; |\\text{KahnSort}(V,E)|=|V|",
  },
  "FAC-AX-01": {
    name: "Stratified Tensor ValidMask & Non-Degenerate Axis Variance",
    eq: "\\forall c \\in \\mathcal{T}:\\; \\text{missing}(c) \\implies \\text{ValidMask}(c) = \\text{false}",
  },
  "FAC-AX-02": {
    name: "Split-Merge Acyclic FCP DAG & Orthogonal Branch Isolation",
    eq: "|\\text{KahnSort}(V, E)| = |V| \\;\\land\\; \\text{Cycles}(V, E) = \\emptyset",
  },
  "FAC-AX-03": {
    name: "Zero Tensor Cosplay & AST-Verified Rank Fidelity",
    eq: "\\text{rank}(\\mathcal{T}) = (P=4, D=6) \\;\\land\\; \\text{Var}_{i:\\mathcal{M}_i=1}(T_i) > 10^{-6}",
  },
  "FAC-AX-04": {
    name: "Cauchy Factor Graph IRLS & Connected-Component Anchor Invariant",
    eq: "\\forall f \\in \\mathcal{F}:\\; \\text{finite}(w_f) \\;\\land\\; \\text{connected}(\\mathcal{G}, \\text{anchors})",
  },
  "FAC-AX-05": {
    name: "Dual-Polarity Coupled Anchor & Repulsion Fields",
    eq: "\\Phi(x) = \\Phi_{+}(x) - \\Phi_{-}(x) \\;\\land\\; \\text{Wall}_{\\text{repulsion}} \\neq \\emptyset",
  },
  "FAC-AX-06": {
    name: "Unforgeable -Infinity DecisionMatrix & Hard-Veto Dominance",
    eq: "\\exists v \\in \\text{HardVetoes} \\implies \\text{DecisionScore} = -\\infty",
  },
  "FAC-AX-07": {
    name: "Anti-Lobotomy AST Integrity & Non-Circular Live Proof",
    eq: "\\text{ShadowClasses}(\\text{src}) = \\emptyset \\;\\land\\; \\text{Imports}(\\text{@fac/core}) \\neq \\emptyset",
  },
  "FAC-AX-08": {
    name: "Cross-Runtime Tri-Parity & Tagged Non-Finite Wire Law",
    eq: "\\max |f_{\\text{py}} - f_{\\text{ts}}| < 10^{-6} \\;\\land\\; \\text{wire}(-\\infty) = \\text{\"-Infinity\"}",
  },
  "FAC-AX-09": {
    name: "Bilinear Masked Tensor Cross-Attention (BM-TCA · 272w)",
    eq: "\\text{params}(W_Q, W_K, g, b) = 272 \\;\\land\\; S = \\text{softmax}(QK^\\top/\\sqrt{d}) \\odot \\mathcal{M}",
  },
  "FAC-AX-10": {
    name: "Real Harnessed Agent Execution Law (Zero --print Hacks)",
    eq: "\\text{HeadlessPrintSpawns}(\\text{src}) = \\emptyset \\;\\land\\; \\text{AcpSession} = \\text{persistent}",
  },
  "FAC-AX-11": {
    name: "Downward One-Way Plane Isolation & Zero Orphan Modules",
    eq: "\\forall (u \\to v) \\in E:\\; \\text{layer}(u) \\ge \\text{layer}(v)",
  },
  "FAC-AX-12": {
    name: "Two-Pass In-Place Artifact Enrichment & 5-Artifact Conservation",
    eq: "|\\text{Artifacts}_{\\text{Pass2}}| = 5 \\;\\land\\; \\text{inPlaceAnnotated} = \\text{true}",
  },
  "FAC-AP-13": {
    name: "Causal Signal Integrity & Zero Lookahead Repaint",
    eq: "\\forall t:\\; \\text{signal}(t) = f(X_{\\le t}) \\;\\land\\; \\text{lookahead} = \\text{barmerge.lookahead\\_off}",
  },
  "FIC-AX-01": {
    name: "Parent-Container Law & Asynchronous GPU Anchor-First Solving",
    eq: "\\forall c \\in \\text{children}:\\; c \\subseteq \\text{FrozenParentContainer}",
  },
  "FIC-AX-02": {
    name: "The Fractal Computation Pipeline (FCP) — Mandatory AGI Computation Floor",
    eq: "\\text{Exec}(\\text{Decision}) \\supseteq \\text{FCP}(\\mathcal{T}_{4\\times 6}, \\mathcal{M}, \\text{DAG})",
  },
  "FIC-AX-03": {
    name: "Zero Tensor Cosplay, Scale-Stratified Horizons & Derived Coordinate Alignment",
    eq: "\\text{shape}(\\mathcal{T}) = [P=4, D=6] \\;\\land\\; \\neg\\text{Collapsed1D}(\\mathcal{T})",
  },
  "FIC-AX-04": {
    name: "Two-Speed Async Shadow-Buffer Pipelining — Killing Semantic Regex Forever",
    eq: "\\text{SemanticRegex}(\\text{intent}) = \\emptyset \\;\\land\\; \\text{Judge} = \\text{SOPK}_{:8090}",
  },
  "FIC-AX-05": {
    name: "Dual-Polarity Coupled Fields — Proactive +1 Anchors & -1 Repulsion Walls",
    eq: "\\text{Anchors}_{+1} \\neq \\emptyset \\;\\land\\; \\text{RepulsionWalls}_{-1} \\neq \\emptyset",
  },
  "FIC-AX-06": {
    name: "Bayesian Structural Invariance — Laws Never Rot on a Wall Clock",
    eq: "\\partial \\text{Invariant} / \\partial t_{\\text{wall}} = 0 \\;\\land\\; \\text{decay} = \\text{evidence}",
  },
  "FIC-AX-07": {
    name: "Three-Signal Anti-Lobotomy Integrity & Unforgeable Score Producers",
    eq: "\\text{CanaryRecall} = 1.0 \\;\\land\\; \\text{SelfTypedGrade} = \\emptyset",
  },
  "FIC-AX-08": {
    name: "Kraken N=8..12 Multi-Worker Scale-Invariance & Native Session-Fork Consciousness Cloning",
    eq: "8 \\le N_{\\text{Kraken}} \\le 12 \\;\\land\\; \\text{ContextPreserved}(w_i) = \\text{true}",
  },
  "FIC-AX-09": {
    name: "CH-LAW-01 — Deterministic Substrate Compilation Over LLM-Prose & Mock Theater",
    eq: "\\forall r \\in \\text{Evidence}:\\; \\text{exists}_{\\text{disk}}(r) \\;\\land\\; \\text{MockAsProof} = \\emptyset",
  },
  "FIC-AX-10": {
    name: "Anti-Hedging Structural Commitment & Explicit Parent-Scale Invalidation",
    eq: "\\text{Commit}(\\text{regime}) \\;\\land\\; \\text{InvalidationWall} \\neq \\emptyset",
  },
  "FIC-AX-11": {
    name: "Inverse Z->A Decompilation Before Forward Synthesis",
    eq: "\\text{Decompile}(Z \\to A) \\prec \\text{Synthesize}(A \\to Z')",
  },
  "FIC-AX-12": {
    name: "Cross-Domain Structural Isomorphism & 5-Plane Non-Cloning RSI Distillation",
    eq: "\\forall p_i \\neq p_j \\in \\text{Planes}_5:\\; \\text{VerbatimClone}(p_i, p_j) = \\emptyset",
  },
};

function detectCodeLang(filePath: string): string {
  const ext = Path.extname(filePath).toLowerCase();
  if (ext === ".py") return "python";
  if (ext === ".pine") return "pine";
  if (ext === ".js" || ext === ".mjs" || ext === ".cjs") return "javascript";
  if (ext === ".json") return "json";
  return "typescript";
}

function extractFirstLatexEquationFromMd(mdPath: string): string | null {
  if (!Fs.existsSync(mdPath) || !Fs.statSync(mdPath).isFile()) {
    return null;
  }
  const mdText = Fs.readFileSync(mdPath, "utf-8");
  const match = mdText.match(/\$\$([\s\S]+?)\$\$/);
  if (!match?.[1]) return null;
  const normalized = match[1].replace(/\s+/g, " ").trim();
  return normalized.length > 0 ? normalized : null;
}

function loadRuntimeMpseLawTable(
  outDir: string
): Record<string, { name: string; eq: string }> {
  const overrides: Record<string, { name: string; eq: string }> = {};
  const mpseDir = Path.join(outDir, "mpse_cards");
  if (!Fs.existsSync(mpseDir) || !Fs.statSync(mpseDir).isDirectory()) {
    return overrides;
  }
  for (const entry of Fs.readdirSync(mpseDir, { withFileTypes: true })) {
    if (!entry.isFile() || !/^BUILD-MPSE-.*\.json$/i.test(entry.name)) continue;
    const jsonPath = Path.join(mpseDir, entry.name);
    let parsed: Record<string, unknown>;
    try {
      const rawParsed: unknown = JSON.parse(Fs.readFileSync(jsonPath, "utf-8"));
      if (!rawParsed || typeof rawParsed !== "object" || Array.isArray(rawParsed)) {
        throw new Error("MPSE metadata root JSON value must be an object");
      }
      parsed = rawParsed as Record<string, unknown>;
    } catch (err) {
      throw new JeslOutputGateError(
        "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
        `Failed to parse Stage-0 companion MPSE metadata ${jsonPath}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
    const id = typeof parsed["id"] === "string" ? parsed["id"].trim() : "";
    const name = typeof parsed["name"] === "string" ? parsed["name"].trim() : "";
    const eqList = Array.isArray(parsed["equations"]) ? parsed["equations"] : [];
    const companionMdName =
      typeof parsed["companion_md"] === "string" && parsed["companion_md"].trim().length > 0
        ? Path.basename(parsed["companion_md"].trim())
        : entry.name.replace(/\.json$/i, ".md");
    const companionMdEq = extractFirstLatexEquationFromMd(Path.join(mpseDir, companionMdName));
    const firstEq =
      typeof eqList[0] === "string" && eqList[0].trim().length > 0
        ? eqList[0].trim()
        : companionMdEq ?? MPSE_LAW_NAMES[id]?.eq ?? "";
    if (id && name) {
      if (!firstEq) {
        throw new JeslOutputGateError(
          "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
          `Stage-0 MPSE card ${id} (${jsonPath}) lacks a formal LaTeX equation in both metadata JSON and companion markdown ${companionMdName}`,
        );
      }
      overrides[id] = {
        name,
        eq: firstEq,
      };
    }
  }
  return overrides;
}

function renderViolationSubsection(
  index: number,
  mpseId: string,
  bug: VerifiedDiskBug,
  jsonName: string,
  runtimeMpseLaws: Readonly<Record<string, { name: string; eq: string }>> = {},
): string {
  const fallbackEq = `\\text{Invariant}(\\text{${mpseId}}) \\land \\text{HardVeto} \\neq \\text{${bug.hardVetoCode}}`;
  const known = runtimeMpseLaws[mpseId] ?? MPSE_LAW_NAMES[mpseId];
  const meta = known ?? {
    name: `${mpseId} Structural Invariant`,
    eq: fallbackEq,
  };
  const eq =
    index === 1
      ? bug.mpseViolationEq
      : known && known.eq !== bug.mpseViolationEq
        ? known.eq
        : fallbackEq;

  if (index === 1) {
    return [
      `### Violation ${index} · \`${mpseId}\` — ${meta.name}`,
      `- **Violated Equation:** $${eq}$`,
      `- **What Was Violated:** ${bug.category} (\`${bug.hardVetoCode}\`) detected in \`${bug.relPath}:${bug.lineStart}-${bug.lineEnd}\`.`,
      `- **How It Was Violated (Mechanical AST/Runtime Proof):** ${bug.mpseObservedState}`,
      `- **Why It Was Violated (Failure Psychology):** ${bug.cotImpulseRoot}`,
      `- **Exact Engineering Solution:**`,
      `  1. ${bug.mpseTargetFixInvariant}`,
      `  2. **Zero-LLM Verification Gate:** \`jq .jesl_verify_card bug_jesl_cards/${jsonName} > /tmp/${bug.bugId}.verify.json && bun run jesl-v3-kernel/cli/main.ts validate /tmp/${bug.bugId}.verify.json\` AND \`bin/fasb audit <target> --spec <spec>\` MUST clear \`${bug.hardVetoCode}\` with \`exit 0\`.`,
    ].join("\n");
  }

  return [
    `### Violation ${index} · \`${mpseId}\` — ${meta.name}`,
    `- **Violated Equation:** $${eq}$`,
    `- **Axiom Binding:** Secondary invariant breached by \`${bug.category}\` (\`${bug.hardVetoCode}\`) at \`${bug.relPath}:${bug.lineStart}-${bug.lineEnd}\`; remediated jointly by Violation 1's fix and cleared when \`bin/fasb audit\` exits \`0\`.`,
  ].join("\n");
}

function buildAtomicBugJsonCard(bug: VerifiedDiskBug): AtomicJeslBugCardV2 {
  const slug = bug.slug ?? slugifyBugCategory(bug.category);
  const { mdName } = bugPairFilenames(bug.bugId, slug);
  const { jeslVerifyCard, ftaEvalSpec } = buildDeterministicJeslVerifyContracts({
    bugId: bug.bugId,
    slug,
    brain: "FASB",
    relPath: bug.relPath,
    lineStart: bug.lineStart,
    lineEnd: bug.lineEnd,
    hardVetoCode: bug.hardVetoCode,
    category: bug.category,
    quoteSha256: bug.quoteSha256,
    verbatimQuote: bug.verbatimDiskQuote,
  });

  const leanNotes = normalizeLeanJsonNotes({
    rawNotes: bug.notes || bug.aetherNotes,
    fallbackSummary: `${bug.category} (${bug.hardVetoCode}) verified in ${bug.relPath}:${bug.lineStart}-${bug.lineEnd} (${bug.symbol}): ${bug.mpseObservedState}`,
    targetFix: bug.mpseTargetFixInvariant,
  });

  return {
    $schema: "AtomicJeslBugCard.v2",
    bug_id: bug.bugId,
    slug,
    brain: "FASB",
    triage_lane: bug.triageLane,
    severity: bug.severity,
    category: bug.category,
    hard_veto_code: bug.hardVetoCode,
    file: bug.relPath,
    line_start: bug.lineStart,
    line_end: bug.lineEnd,
    symbol: bug.symbol,
    quote_sha256: bug.quoteSha256,
    ripwire_callers: [...bug.ripwireCallers],
    ripwire_blast_hops: { ...bug.blastHops },
    graphify_node_id: `node:${bug.relPath}::${bug.symbol}`,
    graphify_community: bug.graphifyCommunity,
    cot_psychology_class: bug.category.toLowerCase(),
    violated_mpse_ids: [...bug.violatedMpseIds],
    notes: leanNotes,
    notes_author: bug.notesAuthor ?? (bug.aetherNotes ? "aether_acp" : "deterministic_analyzer"),
    companion_md: mdName,
    jesl_verify_card: jeslVerifyCard,
    fta_eval_spec: ftaEvalSpec,
    pass2_fcp_enrichment: null,
  };
}

function renderDenseCompanionMarkdown(
  bug: VerifiedDiskBug,
  card: AtomicJeslBugCardV2,
  runtimeMpseLaws: Readonly<Record<string, { name: string; eq: string }>> = {},
): string {
  const { jsonName } = bugPairFilenames(card.bug_id, card.slug);
  const lang = detectCodeLang(bug.filePath);
  const violations = bug.violatedMpseIds.map((id, idx) =>
    renderViolationSubsection(idx + 1, id, bug, jsonName, runtimeMpseLaws),
  );
  const fullAetherDiagnosis =
    bug.aetherNotes?.trim() ||
    [
      `In \`${bug.relPath}:${bug.lineStart}-${bug.lineEnd}\` (\`${bug.symbol}\`), Stage-2 Thanatos confirmed \`${bug.category}\` (\`${bug.hardVetoCode}\`).`,
      bug.mpseObservedState,
      `Failure psychology / root cause: ${bug.cotImpulseRoot}`,
      `Required engineering invariant: ${bug.mpseTargetFixInvariant}`,
    ].join("\n\n");

  const lines = [
    `# ${card.bug_id} · ${bug.category} (\`${card.triage_lane}\` · \`${card.severity}\` · \`${card.hard_veto_code}\`)`,
    "",
    `- **Machine JESL Card (0-LLM JSON):** \`${jsonName}\``,
    `- **Disk Location:** \`${bug.relPath}:${bug.lineStart}-${bug.lineEnd}\` (\`${bug.symbol}\`) · **SHA-256:** \`${card.quote_sha256}\``,
    `- **Blast & Graph Context:** Callers=${JSON.stringify(bug.ripwireCallers)} | Community=\`${bug.graphifyCommunity}\` | Node=\`${card.graphify_node_id}\``,
    `- **Violated MPSE Cards:** ${bug.violatedMpseIds.map((id) => `\`${id}\``).join(", ")}`,
    "",
    "## Part 1 · Verbatim Disk Evidence (`rg` Verified)",
    `\`\`\`${lang}`,
    bug.verbatimDiskQuote,
    "```",
    "",
    "## Full Aether Diagnosis & Failure Psychology",
    fullAetherDiagnosis,
    "",
    `- **Transcript CoT Causal Trace (\`semantica_rca.json\`):** \`${bug.cotImpulseRoot}\``,
    `- **Observed Mechanical Proof:** ${bug.mpseObservedState}`,
    "",
    "## Part 2 · Violated MPSE Laws & Step-by-Step Remediation",
    "",
    ...violations,
    "",
    renderPass2FooterBlock(null),
    "",
  ];

  return lines.join("\n");
}

export function emitAtomicBugCardsPass1(
  outDir: string,
  bugs: ReadonlyArray<VerifiedDiskBug>,
): {
  readonly bugJeslCardsDir: string;
  readonly cardPaths: ReadonlyArray<string>;
  readonly mdPaths: ReadonlyArray<string>;
} {
  const bugJeslCardsDir = Path.join(outDir, "bug_jesl_cards");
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

  const runtimeMpseLaws = loadRuntimeMpseLawTable(outDir);
  const cardPaths: string[] = [];
  const mdPaths: string[] = [];
  for (const bug of bugs) {
    const card = buildAtomicBugJsonCard(bug);
    const denseMarkdown = renderDenseCompanionMarkdown(bug, card, runtimeMpseLaws);
    const { jsonPath, mdPath } = emitValidatedJeslBugPair({
      bugJeslCardsDir,
      card,
      denseMarkdown,
    });
    cardPaths.push(jsonPath);
    mdPaths.push(mdPath);
  }

  return { bugJeslCardsDir, cardPaths, mdPaths };
}

export function enrichAtomicBugCardsPass2(
  bugJeslCardsDir: string,
  bugs: ReadonlyArray<VerifiedDiskBug>,
  verdict: FcpPhase2Verdict,
  fileBlastLookup: Readonly<Record<string, BlastHopsSummary>>,
): { readonly enriched: AtomicBugRecord[]; readonly pass2Verified: boolean } {
  if (!Fs.existsSync(bugJeslCardsDir) || !Fs.statSync(bugJeslCardsDir).isDirectory()) {
    throw new Error(
      `FASB_PASS2_ARTIFACT_MISSING: bug_jesl_cards directory missing at ${bugJeslCardsDir}`,
    );
  }

  const enriched: AtomicBugRecord[] = [];
  const matrixAction: "ALLOW" | "ESCALATE" | "HARD_DENY" =
    verdict.status === "FRACTAL_VERIFIED" &&
    verdict.hardVetoes.length === 0 &&
    bugs.length === 0
      ? "ALLOW"
      : verdict.status === "REMEDIATION_REQUIRED" && verdict.hardVetoes.length === 0
        ? "ESCALATE"
        : "HARD_DENY";

  for (const bug of bugs) {
    const hops = fileBlastLookup[bug.relPath] ?? bug.blastHops;
    const slug = bug.slug ?? slugifyBugCategory(bug.category);
    const pass2: Pass2FcpEnrichment = {
      status: verdict.status,
      matrix_score: verdict.matrixScore,
      matrix_action: matrixAction,
      hard_vetoes: [...verdict.hardVetoes],
      matched_archetype: verdict.bmtcaTopArchetype,
      risk_prob: Number(verdict.bmtcaMaxRisk.toFixed(4)),
      blast_hops: { ...hops },
    };

    const { jsonPath, mdPath, updatedCard } = updateValidatedJeslBugPairPass2({
      bugJeslCardsDir,
      bugId: bug.bugId,
      slug,
      pass2,
    });

    enriched.push({
      bugId: bug.bugId,
      slug,
      severity: bug.severity,
      category: bug.category,
      filePath: bug.filePath,
      lineStart: bug.lineStart,
      lineEnd: bug.lineEnd,
      verbatimDiskQuote: bug.verbatimDiskQuote,
      quoteSha256: bug.quoteSha256,
      boundAxioms: bug.boundAxioms,
      cotImpulseRoot: bug.cotImpulseRoot,
      mpseViolationEq: bug.mpseViolationEq,
      mpseObservedState: bug.mpseObservedState,
      mpseTargetFixInvariant: bug.mpseTargetFixInvariant,
      notes: updatedCard.notes,
      notesAuthor: updatedCard.notes_author,
      aetherNotes: bug.aetherNotes ?? updatedCard.notes,
      jeslCardPath: jsonPath,
      companionMdPath: mdPath,
      jeslVerifyCard: updatedCard.jesl_verify_card as unknown as Record<string, unknown>,
      ftaEvalSpec: updatedCard.fta_eval_spec as unknown as Record<string, unknown>,
      pass2_fcp_enrichment: updatedCard.pass2_fcp_enrichment,
      pass2FacArchetype: verdict.bmtcaTopArchetype,
      pass2RiskProb: pass2.risk_prob,
      pass2BlastHops: hops,
    });
  }

  return { enriched, pass2Verified: true };
}
