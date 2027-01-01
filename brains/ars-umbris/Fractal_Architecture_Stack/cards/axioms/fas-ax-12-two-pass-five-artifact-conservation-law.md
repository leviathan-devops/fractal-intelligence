# FAS-AX-12 · Two-Pass Five-Artifact Conservation Law (`W5` · Weight `99`)

- **ID:** `FAS-AX-12`
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** Two-stage audit pipelines (`FASB` and `FISB`) MUST conserve the exact five canonical artifacts across both passes (`mpse_cards/`, `bug_jesl_cards/`, `thanatos_report.md`, `semantica_rca.json`, `graphify_bugs.json` / `claim_graph.json`) with zero detached Stage-3 summary clones. Pass 2 enriches those exact five artifacts in place using bounded `<!-- PASS2_FCP_START -->..<!-- PASS2_FCP_END -->` markers (zero `.replace()` splicing!), atomic `tmp + renameSync`, 1-card-per-root-defect hygiene, and hard `REPORT_GATE_FAIL` if fewer than all 5 artifacts are annotated.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/cards/FAC-AX-12-two-pass-in-place-artifact-enrichment.md

## 1. Raw Intuitive Mental Model (Annotated Master Blueprints vs. Conflicting Paperwork Stacks)
Picture a structural building inspection executed in two passes:
- **Pass 1 (Local Component Inspection — Stage 2)** emits exactly 5 canonical deliverables: spec cards, one atomic defect ticket per crack, the master report, the root-cause graph, and the structural blast graph.
- **Pass 2 (Macro Finite-Element FCP Solver — Stage 3)** computes global `272w` risk scores, `1..3`-hop Cauchy blast radii, and `-Infinity` verdicts. A sloppy pipeline dumps a *6th disconnected file* (`stage3_final_v2.md`), leaving tickets blind to downstream blast impact!
- **Two-Pass In-Place Conservation** mutates strictly those exact 5 artifacts in place — swapping only bounded `<!-- PASS2_FCP_START -->..<!-- PASS2_FCP_END -->` sections (never fragile `.replace()` string splicing!) and atomically renaming temp files so Pass 2 is idempotent and crash-safe!

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ DETACHED-CLONE ANTI-PATTERN (6TH REPORT · BLIND BUG CARDS · DRIFT)      │
├─────────────────────────────────────────────────────────────────────────┤
│  Pass 1 ─► [1..5: bug cards lack 272w, h1..h3, -Infinity verdicts]      │
│  Pass 2 ─► dumps detached `stage3_summary.md` (6th file!) ─► Drift!     │
├─────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-12 TWO-PASS IN-PLACE ENRICHMENT (5-ARTIFACT CONSERVATION)        │
├─────────────────────────────────────────────────────────────────────────┤
│  Pass 1 (Stage-2) ─► {1. mpse_cards/, 2. bug_jesl_cards/, 3. report.md, │
│                       4. semantica_rca.json, 5. graphify|claim.json}    │
│                               │                                         │
│  Pass 2 (Stage-3) ────────────▼  Idempotent In-Place Enrichment         │
│     • Bounded <!-- PASS2_FCP_START -->..<!-- PASS2_FCP_END -->          │
│     • Atomic tmp + renameSync (zero half-written JSON)                  │
│     • |Pass_2| ≡ |Pass_1| == 5  |  <5 annotated ─► REPORT_GATE_FAIL!    │
└─────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification
Let $\mathcal{A}_5 = \{A_1, A_2, A_3, A_4, A_5\}$ denote the canonical five-artifact bundle:
$$A_1 = \texttt{mpse\_cards/}, \quad A_2 = \texttt{bug\_jesl\_cards/}, \quad A_3 = \texttt{thanatos\_report.md}, \quad A_4 = \texttt{semantica\_rca.json}, \quad A_5 = \texttt{graphify\_bugs.json} \mid \texttt{claim\_graph.json}$$
Under Pass-1 emission $\mathcal{P}_1$ and Pass-2 macro enrichment $\mathcal{P}_2$, conservation, idempotence, and 1-to-1 defect parity satisfy:
$$\text{Paths}(\mathcal{P}_2(\mathcal{A}_5)) \equiv \text{Paths}(\mathcal{P}_1(\mathcal{A}_5)) = \mathcal{A}_5, \qquad |\text{OrphanStage3Files}| = 0, \qquad \mathcal{P}_2(\mathcal{P}_2(\mathcal{A}_5)) \equiv \mathcal{P}_2(\mathcal{A}_5)$$
$$|\text{AnnotatedArtifacts}| < 5 \implies \texttt{REPORT\_GATE\_FAIL}\;(\text{exit } 2), \qquad |A_2^{\text{.jesl.json}}| = |A_2^{\text{.md}}| = |B_{\text{root}}|$$

| Artifact | Pass-2 In-Place Field / Marker | Conservation & Safety Invariant |
| :--- | :--- | :--- |
| `mpse_cards/` ($A_1$) | Matched violation counts + gate pass flags | Pure `.json + .md` pairs; `0` YAML |
| `bug_jesl_cards/` ($A_2$) | `pass2_fcp_enrichment` + bounded HTML markers | 1 card per root defect; `len(.jesl.json)==len(.md)` |
| `thanatos_report.md` ($A_3$) | Bounded Pass-2 FCP verdict matrix & blast summary | Single report (`0` detached Stage-3 clones) |
| `semantica_rca.json` ($A_4$) | `pass2_fcp_enrichment` root tags + edges | Atomic `tmp + renameSync` (`jesl_output_gate.ts:237`; checked `:883-908`) |
| `graphify_bugs.json` / `claim_graph.json` ($A_5$) | `pass2_fcp_enrichment` blast hops `h1..h3` | Atomic `tmp + renameSync` (`jesl_output_gate.ts:237`; checked `:883-908`) |

**Bounded Marker Enforcement (`jesl_output_gate.ts:31-32,564-591`):** `PASS2_FCP_START = "<!-- PASS2_FCP_START -->"` and `PASS2_FCP_END = "<!-- PASS2_FCP_END -->"` bracket the exact Pass-2 footer in every companion `.md`. `replaceBoundedPass2Block` (`lines 564-591`) scans line arrays, rejects missing markers (`line 577`), and rejects duplicate `PASS2_FCP_START` blocks (`line 583`) — banning naive `.replace()` string splicing that silently corrupts user prose containing substrings matching template tokens!

## 3. Why Base Weights Collapse (`impulse_root`)
1. **Append-Only New-File Bias:** Dumping a brand-new `stage3_summary.md` feels safer than re-opening and updating existing JSON/MD artifacts, immediately fracturing single-source truth.
2. **Naive `.replace()` Splicing Bug:** Updating Markdown sections via `.replace(oldText, newText)` breaks when `oldText` appears twice or contains regex metacharacters (`$` backreferences), duplicating blocks or truncating diagnoses.
3. **Large-$N$ Summary Collapse:** When audits discover `N = 50+` defects, lazy pipelines collapse multiple root bugs into one hand-waved prose paragraph instead of emitting 1 atomic `.jesl.json + .md` pair per distinct root defect.
4. **Non-Atomic Overwrite Hazard:** Calling `writeFileSync(rcaPath, JSON.stringify(...))` directly leaves truncated corrupt JSON on disk if a process dies mid-flush; `tmp + renameSync` guarantees POSIX atomic swap.

## 4. Micro-Nuances & Edge Traps
1. **Zero `.replace()` Splicing Rule:** Line-index slicing strictly between the unique `PASS2_FCP_START` and `PASS2_FCP_END` marker lines guarantees deterministic replacement regardless of prose content (`replaceBoundedPass2Block`, `jesl_output_gate.ts:564-591`).
2. **Chokepoint-3 Pre-Exit Audit (`verifyOutputBundleBeforeExit`):** Lines `772-915` check all 5 artifacts (`Fs.existsSync` check at `:887` inside `:883-908`), confirm `pass2_fcp_enrichment` is non-null on every bug card, `semantica_rca.json`, and `graphify_bugs.json`/`claim_graph.json` when `requirePass2=true`, and verify JSON-to-MD fact parity before exit!
3. **1-Card-Per-Root-Defect Hygiene:** Deduplicate symptoms sharing the same `(file, line_range, root_defect_class)` into one crisp atomic pair; conversely, never merge two distinct root defects into a catch-all card.
4. **Strict Separation of `FASB` vs. `FISB` Graphs:** `FASB` writes `graphify_bugs.json` (`input_jesl_cards.json` in `mpse_cards/`); `FISB` writes `claim_graph.json` (`input_claim_cards.json`). Both obey the identical 5-artifact conservation topology without mixing AST and cognitive planes.
5. **Fixed-Point Idempotence Test:** Running Pass 2 twice consecutively on the same `--out` directory MUST yield byte-identical `thanatos_report.md`, `.jesl.json`, and `.md` outputs (zero appended duplicate footers).
6. **Zero Stale `UNTRIAGED` Leakage:** Chokepoint 3 (`jesl_output_gate.ts:733`) rejects any Stage-0 card left `UNTRIAGED` or with `sopkProbViolation === null` once Stage-1 SOPK finishes.

## 5. Cross-Domain / Cross-System Structural Isomorphisms
| Domain | Pass-1 Emitted Bundle ($\mathcal{A}_5$) | Pass-2 In-Place Annotation | Failure Avoided |
| :--- | :--- | :--- | :--- |
| **FASB v2.2 (`fasb-cli`)** | `mpse_cards`, `bug_jesl_cards`, `report`, `rca`, `graphify_bugs` | `272w`, `h1..h3`, `-Inf` verdict inside markers | Detached `stage3_summary.md` drift |
| **FISB v2.2 (`fisb-cli`)** | `mpse_cards`, `bug_jesl_cards`, `report`, `rca`, `claim_graph` | `FIC` risk, causal derailment root, `-Inf` verdict | Cognitive score decoupled from claims |
| **Compiler Multi-Pass IR** | Typed AST + symbol table | Liveness, escape, register tags on same AST | Divergent shadow IR copies |
| **EDA Schematic -> PCB** | Netlist + BOM + ERC report | Back-annotated parasitic delays & pin swaps | Stale schematic contradicting routed board |
| **Medical EHR Charting** | Intake vitals + imaging + labs | Specialist impression appended in structured block | Conflicting unlinked PDF side-notes |

## 6. When To Apply & Mechanical Gates
- **MANDATORY WHEN:** Executing any multi-pass audit, verification, or enrichment pipeline where Stage 2 emits structured artifacts and Stage 3 annotates them with macro graph/risk scores.
- **DO NOT OVER-ENGINEER WHEN:** Executing a single-pass read-only check (`fac-ctl parity` or `fac-ctl validate-mpse`) that writes no bundle.
- **Mechanical Gates:**
  1. Exact 5-artifact check (`verifyOutputBundleBeforeExit`, `jesl_output_gate.ts:773-915`): all 5 present, `0` detached Stage-3 clones, `<5` annotated -> `REPORT_GATE_FAIL` (`exit 2`).
  2. Marker uniqueness check: exactly 1 `PASS2_FCP_START` and 1 `PASS2_FCP_END` per `.md` (`0` duplicates, `0` `.replace()` corruption).
  3. Cardinality parity: `len(bug_jesl_cards/*.jesl.json) == len(bug_jesl_cards/*.md) == report_bug_count`.
  4. Atomicity check: enriched JSON written via `tmp + fs.renameSync`; re-running Pass 2 produces byte-identical output.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Failure Counterexample (`splice_and_clone.ts`) vs. Canonical Bounded In-Place Pass-2:**

```ts
// VIOLATION: Detached 6th file + brittle .replace() splicing + non-atomic write
Fs.writeFileSync(Path.join(outDir, "stage3_fcp_report.md"), fcpSummary);
const patched = mdText.replace("Risk:", `Risk: ${prob}`); // corrupts duplicates!
Fs.writeFileSync(rcaPath, JSON.stringify(rca));           // torn write on crash!

// CANONICAL: Exact 5 artifacts + bounded line-index markers + atomic renameSync
const startIdx = lines.findIndex((l) => l.trim() === PASS2_FCP_START);
const endIdx = lines.findIndex((l) => l.trim() === PASS2_FCP_END);
if (startIdx < 0 || endIdx <= startIdx) throw new JeslOutputGateError(...);
const nextLines = [...lines.slice(0, startIdx), ...pass2BlockLines, ...lines.slice(endIdx + 1)];
const tmpPath = `${targetPath}.tmp.${process.pid}`;
Fs.writeFileSync(tmpPath, nextLines.join("\n"), "utf-8");
Fs.renameSync(tmpPath, targetPath); // POSIX atomic swap; re-running Pass 2 is identical
```

- **Exact 5-Artifact Pre-Exit Proof:** `verifyOutputBundleBeforeExit({ outDir, tool, expectedBugs, requirePass2: true, graphFilename })` enforces `checkedBugPairs === expectedBugs.length`, non-null `pass2_fcp_enrichment` on all JSON artifacts, `0` stale `UNTRIAGED` Stage-0 cards, and `REPORT_GATE_FAIL` (`exit 2`) if fewer than all 5 artifacts are annotated.
- **Idempotence Verification:** Hash all files in `outDir`, re-run Pass 2 over the same `outDir`, and confirm identical SHA-256 digests (`0` duplicated marker blocks, `0` orphan Stage-3 files).
- **Live Verification Anchor:** `fractal-architecture-core/brain-core/src/jesl_output_gate.ts:31-32,237,564-591,720-915` (`PASS2_FCP_START`, `atomicWriteFileChecked` `renameSync`, `YAML_FORBIDDEN`, `AtomicJeslBugCard.v2`, `verifyOutputBundleBeforeExit`), `dataset/fac_archetypes.json:504` (`REPORT_GATE_FAIL`), `cards/FAC-AX-12-two-pass-in-place-artifact-enrichment.md`.
- **Provenance:** [[src-fas-05-fasb-fisb-v22-system-brains]], [[src-fas-04-fac-brain-core-event-driven]], [[fas-dec-01-dual-proactive-reactive-brain-split]].
- **Graph Links:** [[fas-ax-09-bilinear-masked-tensor-cross-attention-law]], [[fas-ax-10-real-harnessed-agent-execution-law]], [[fas-ax-13-zero-yaml-pure-json-md-dual-card-law]], [[fas-sys-03-fac-brain-core-firewalls-and-semantic-arch-gate]], [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-sys-05-fisb-v22-proactive-cognitive-system-brain]].
