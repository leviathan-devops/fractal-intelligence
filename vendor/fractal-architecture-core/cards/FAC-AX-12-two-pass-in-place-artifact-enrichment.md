> **MPSE Metadata JSON:** `FAC-AX-12-two-pass-in-place-artifact-enrichment.json` · **ID:** `FAC-AX-12` · **Tier:** `W5` · **Guard:** `REPORT_GATE_FAIL`
> **FCP Axis:** Pass-1 Emission → Pass-2 Macro FCP In-Place Annotation · **CSA Ref:** `fasb-cli:stage2_thanatos_kernel -> stage3_fcp_engine`
> **TL;DR:** Two-stage audit pipelines MUST obey strict 5-artifact conservation: Pass 1 (Project-Spec Thanatos) emits the exact 5 canonical artifacts (M_spec, B_atomic, thanatos_report.md, semantica_rca.json, graphify_bugs.json); Pass 2 (Macro FAC FCP) enriches and annotates those exact 5 artifacts in place with 272w scores, 1..3-hop blast radii, causal roots, and -Infinity verdicts — zero detached duplicate reports.
> **Impulse Root Cured:** Having Stage-3 macro scoring emit a separate disconnected summary file while leaving Stage-2 atomic bug cards, RCA graphs, and Graphify maps unannotated and divergent.
> **Anchor:** `FASB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md §3, §6, §7; FISB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md §3`
# FAC-AX-12 · Two-Pass In-Place Artifact Enrichment & 5-Artifact Conservation (`W5` · Weight `99`)

## 1. The Raw Intuitive Mental Model (Annotated Blueprints vs. Conflicting Paperwork Stacks)
Suppose a structural engineering inspection runs in two passes:
- **Pass 1 (Component Inspection)** produces 5 canonical deliverables: spec cards, one atomic defect ticket per crack, the inspection report, a root-cause diagram, and a load-path schematic.
- Now **Pass 2 (Macro Finite-Element Stress Solver)** runs over all 5 deliverables. A **messy pipeline** leaves those 5 files untouched and dumps a *6th disconnected file* (`stress_summary_final_v2.md`), forcing operators to reconcile two conflicting views manually!
- **Two-Pass In-Place Enrichment** conserves the exact 5 artifacts (`|Artifacts| == 5`): Pass 2 injects `FAC-AX-*` `272w` match scores, `1..3`-hop Cauchy blast radii (`h1, h2, h3`), Semantica causal roots, and `-Infinity` `DecisionMatrix` verdicts **directly in place** inside those exact 5 artifacts!

```text
┌────────────────────────────────────────────────────────────────────────┐
│ DUPLICATE-FORK ANTI-PATTERN (CONFLICTING REPORTS & BLIND BUG CARDS)    │
├────────────────────────────────────────────────────────────────────────┤
│  Pass 1 ─► [5 Artifacts: BUG-0001..N missing blast/272w]               │
│  Pass 2 ─► writes detached `fcp_v2_summary.md` (6th file!) ─► Drift! │
├────────────────────────────────────────────────────────────────────────┤
│ FAC-AX-12 TWO-PASS IN-PLACE ENRICHMENT (5-ARTIFACT CONSERVATION)       │
├────────────────────────────────────────────────────────────────────────┤
│  Pass 1 (Stage-2) ─► {1. mpse_cards/, 2. bug_jesl_cards/, 3. report.md,│
│                       4. semantica_rca.json, 5. graphify_bugs.json}    │
│                           │                                            │
│  Pass 2 (Stage-3) ────────▼  Enriches EXACT 5 artifacts IN PLACE!      │
│     • Adds `fac_272w`, `h1..h3`, `rca_root`, `-Infinity` inside 1..5   │
│     • Cardinality conserved: |Pass_2| ≡ |Pass_1| == 5 (0 clones!)      │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

Let $\mathcal{A}_5 = \{A_1, A_2, A_3, A_4, A_5\}$ denote the canonical five-artifact audit bundle (`mpse_cards/`, `bug_jesl_cards/`, `thanatos_report.md`, `semantica_rca.json`, `graphify_bugs.json`). Under Pass-1 emission $\mathcal{P}_1$ and Pass-2 macro FCP enrichment $\mathcal{P}_2$, artifact conservation and in-place annotation satisfy:
$$\text{Paths}(\mathcal{P}_2(\mathcal{A}_5)) \equiv \text{Paths}(\mathcal{P}_1(\mathcal{A}_5)) = \mathcal{A}_5, \qquad |\text{OrphanStage3Files}| = 0$$
$$\forall\, b \in B_{\text{atomic}} \subset A_2:\quad b \leftarrow \text{EnrichInPlace}\!\Big(b,\; \mathbf{S}_{\text{272w}}(b),\; \big(h_1, h_2, h_3\big),\; \text{root}(G_{\text{sem}}),\; \mathcal{D}_{\text{-}\infty}\Big)$$
with exact cardinality parity between atomic bug cards on disk and reported findings (`|B_atomic| == report_bug_count`), and zero summary-only truncation when defect counts grow large ($N > 20$).

| Pass-1 Artifact | Pass-2 In-Place Enrichment Payload | Conservation Law |
| :--- | :--- | :--- |
| `mpse_cards/` ($A_1$) | Matched violation counts + gate pass flags | Same card paths; G1..G5 intact |
| `bug_jesl_cards/` ($A_2$) | `fac_272w`, `h1..h3`, `-Infinity` cell tag | `len(A_2) == report_bug_count`; G6 intact |
| `thanatos_report.md` ($A_3$) | Stage-3 FCP verdict matrix & blast summary | Single report (`0` Stage-3 clone files) |
| `semantica_rca.json` & `graphify_bugs.json` | Causal root tags + colored blast edges | Atomic temp-write + `os.replace` |

## 3. Why Base Weights Fork Duplicate Reports (`impulse_root`)
1. **Append-Only New-File Reflex:** Writing a brand-new `stage3_report.md` feels safer than parsing and updating existing structured JSON/Markdown artifacts in place, immediately splitting single-source truth.
2. **Large-N Truncation Shortcut:** When an audit finds `N = 50+` defects, lazy pipelines stop emitting individual `BUG-NNNN-<slug>.jesl.json + .md` cards and collapse into a prose summary (`AP-2` violation).
3. **Decoupled Graph-vs-Card Context:** Stage-2 bug writers lack macro `FAC` `272w` and `3`-hop blast numbers until Stage-3 runs; without a formal Pass-2 in-place enrichment contract, bug cards stay permanently blind to downstream blast impact.

## 4. Micro-Nuances & Edge Traps
1. **Idempotent Pass-2 Marker Blocks:** Use deterministic JSON `pass2_fcp_enrichment` keys + bounded `<!-- PASS2_FCP_START -->` blocks inside `BUG-*.jesl.json + .md` and `thanatos_report.md` so re-running Pass 2 produces an identical fixed-point output rather than duplicating sections!
2. **Atomic Temp-Write + Rename on Enriched JSON:** Enrich `semantica_rca.json` and `graphify_bugs.json` via write-to-temp + `os.replace` so an interrupted Stage-3 run never leaves half-written corrupted JSON on disk.
3. **Strict Mode-B Fidelity After Enrichment:** After Pass 2 annotates `bug_jesl_cards/BUG-*.jesl.json + .md`, every card MUST still pass `mpse-card-writing` G6 (verbatim `rg` disk quote + Part-2 MPSE violation/fix appendation).
4. **Separate `FASB` (Code/`FAC`) vs `FISB` (Cognition/`FIC`) Planes:** Both tools share the exact 5-artifact conservation topology (`FASB v2.0` vs `FISB v2.0`), while keeping codebase AST cards strictly distinct from agent cognitive cards.

## 5. Cross-Domain Structural Isomorphisms

| Domain | Pass-1 Emitted Bundle ($\mathcal{A}_5$) | Pass-2 In-Place Macro Enrichment | What Duplicate-Fork Breaks |
| :--- | :--- | :--- | :--- |
| **FASB v2.0 (`fasb-cli`)** | `M_spec`, `B_atomic`, `report.md`, `rca.json`, `graphify_bugs.json` | Adds `272w`, `h1..h3` Cauchy blast, `-Infinity` verdict in place | Unannotated bug cards vs conflicting summary |
| **FISB v2.0 (`fisb-cli`)** | `M_spec`, `B_atomic`, `report.md`, `rca.json`, `claim_graph.json` | Adds `FIC 272w`, causal derailment root, `-Inf` verdict | Detached cognitive score detached from claims |
| **Compiler Multi-Pass IR** | Parsed typed AST + symbol table | Dead-code, liveness, & register tags annotated on same AST | Parallel detached IR copy drifting from AST |
| **EDA Schematic→PCB Layout** | Logical netlist + BOM + ERC report | Back-annotates pin swaps & parasitic delays into netlist | Stale schematic contradicting routed board |

## 6. Scope Boundary
- **MANDATORY WHEN:** Executing multi-pass audit, analysis, or verification pipelines where a local inspection pass emits structured artifacts later scored by a macro FCP/graph solver.
- **DO NOT OVER-ENGINEER WHEN:** Running a single-pass stateless read-only query (`fac-ctl parity` or `fac-ctl validate-mpse`).

## 7. Failure Counterexamples, Verification Gate & Graph Links
- **Concrete Failure Counterexample (`forked_report.ts`) vs. In-Place Enrichment:**

```ts
// VIOLATION: Stage-3 writes a 6th detached file instead of enriching the 5 Stage-2 artifacts
await writeFile(join(outDir, "stage3_fcp_detached_report.md"), fcpSummary);

// CANONICAL: Enrich exact 5 artifacts in-place (atomic rewrite; 0 orphan files)
await enrichBugCardsInPlace(artifacts.bugJeslCardsDir, fcpVerdict.perBugAnnotations);
await enrichReportInPlace(artifacts.reportMdPath, fcpVerdict.summaryBlock);
await enrichGraphsInPlace(artifacts.semanticaRcaPath, artifacts.graphifyBugsPath, blast);
```

- **Exact Verification Gate:**
  `bin/fasb audit <repo> --out /tmp/fasb_out` — post-Stage-3 check MUST verify exact 5-artifact conservation (`0` detached Stage-3 reports), `len(bug_jesl_cards) == report_bug_count`, `100%` G6 pass, and `100%` in-place `h1..h3` + `fac_272w` enrichment (`exit 0` or `exit 2` with full bundle).
- **Graph Links:** [[FAC-AX-02-split-remerge-acyclic-fcp-dag]], [[FAC-AX-09-bilinear-masked-tensor-cross-attention]], [[FAC-AX-10-real-harnessed-agent-execution-law]].
- **Provenance:** `FASB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md §3, §6-§7, §11`, `FISB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md §3`.
