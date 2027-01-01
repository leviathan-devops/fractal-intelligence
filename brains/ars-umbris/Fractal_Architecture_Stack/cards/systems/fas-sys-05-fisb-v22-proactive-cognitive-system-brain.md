# FAS-SYS-05 · FISB v2.2 Proactive Cognitive System Brain (`W5` · Weight `99`)

- **ID:** `FAS-SYS-05`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `fisb-cli` (`HEAD: ecc56b5`, version: `v2.2.0`)
- **Status:** `verified_with_caveats`
- **TLDR:** Proactive 4-stage cognitive auditing brain examining specs, blueprints, Semantica `SEALED` decisions, and agent CoT transcripts for 1D collapse, ungrounded citations, and invariant bypasses before code ships. Grounds itself via `FISB_AU_SUBSTRATE_ZERO` Ars Umbris positive controls, `800 KB` virtual `#lines=` slicing, `:8090` 6-axis semantic spec judging (`180` Qs/batch), and `fic_matcher_272w.json`. Honest caveats remain: retained negation/prohibition regexes, blueprint-vs-code axis drift, dropped `semRes.namedVetoes`/`semanticCalls` in Stage 0, Phase 5 `AR05`/`KEY2`, and Phase 6A C1 `NEEDS_FIX` / C2 `REFUTED`.
anchor: $FRACTAL_HOME/packages/fisb-cli/src/stage3_fcp_engine.ts

## 1. Architectural Purpose & Mental Model
Catching an architectural flaw in code (`FASB`) is reactive and expensive; catching a bad thesis inside a design blueprint, Semantica decision proposal, or reasoning trace (`FISB`) prevents wasted implementation waves entirely. `FISB v2.2` is the **proactive cognitive brain** verifying that claims respect `Fractal_Intelligence_Core` axioms, `SEALED` Semantica laws, and physical disk/git evidence *before* work commits.

```text
  fisb audit|triage|drift|seal-check <target> [--spec] [--transcript]
                                  |
  [GROUNDING] adapters/arsumbris.ts (FISB_AU_SUBSTRATE_ZERO positive ctrl)
            + adapters/semantica.ts (SEALED vs PROVISIONAL, disk refs)
                                  v
  [STAGE 0]   stage0_claim_distiller.ts + cot_transcript_parser.ts
            + jesl_mpse_semantic_judge.ts (:8090, 6-axis, 180 Qs/batch)
            + live rg check (rgVerifications > 0)
                                  v
  [STAGE 2]   stage2_thanatos_kernel.ts (800 KB #lines= virtual slicing)
            + 4-slot ACP pool + Step-3b RED_FLAG adjudication
                                  v
  [STAGE 3]   FacPlaneTensor4x6 (Plane 2 [null x 6] if no --transcript!)
            + dataset/fic_matcher_272w.json + @fac/effect pipeline
            -> Dual derailment cards (.jesl.json + .md) + claim_graph.json
```

Commit `ecc56b5` repointed `w3_convergence_invariants` structural reads directly to canonical `@fac/brain-core` modules so `FISB` and `FASB` share one substrate rather than diverging via local copies.

## 2. Exact Module Map, CLI Verbs & Cognitive Pipeline

### CLI Verbs (`src/cli.ts`)
| Verb | Purpose | Key Contract |
| :--- | :--- | :--- |
| `audit <target>` | Full proactive cognitive audit of specs, blueprints, and optional `--transcript` CoT JSONL | Emits `claim_graph.json` + dual `.jesl.json`/`.md` derailment cards |
| `triage <target>` | Lightweight proactive claim check without full Pass-2 conservation | Fast pre-dispatch gate before spinning swarm workers |
| `drift` (`:428`) | Detects drift between active blueprints/code and `SEALED` Semantica laws | Input option `tool: "fisb"` goes to `runStage1SopkFilter` (`:539-543`); return `payload` (`FisbDriftMatrix.v1`, `:655-670`) emits **no** `tool` field |
| `seal-check` | Blocks slop / ungrounded `PROVISIONAL -> SEALED` decision promotions | Requires live disk/git `evidence_refs` and valid `overrides_target` |

### Verified Grounding & Pipeline Modules
1. **Ars Umbris Positive Control (`src/adapters/arsumbris.ts`):** Before trusting any zero-finding audit, checks that the live `Ars Umbris` store contains `FIC-AX-01` (plus optional `JESL`/`MPSE` cards). If the control returns `0`, fails closed with `FISB_AU_SUBSTRATE_ZERO` instead of declaring a spec clean against an empty brain!
2. **Semantica Read-Only Adapter (`src/adapters/semantica.ts:1-496`):** Separates `SEALED` vs `PROVISIONAL` laws, verifies every `evidence_refs` path (with optional `:L`/`:L1-L2` ranges) against live disk (`:295`), validates `overrides_target` resolves unambiguously to exactly one active `SEALED` decision (`:441-458`), and scans *all* `SEALED` decisions to flag un-overridden contradictions (`:466,485`).
3. **CoT Transcript Slicing & Virtual Paths (`src/stage2_thanatos_kernel.ts:95-142`):** Large agent transcripts (`1.5 MB+`) previously blew ACP context budgets. `MAX_SINGLE_FILE_SHARD_BYTES = 800_000` (`:95`) splits oversized files into deterministic virtual slices formatted `<filePath>#lines=<start>-<end>` (`:102,142`) so findings preserve exact global line coordinates.
4. **`:8090` 6-Axis Semantic Spec Judge (`src/detectors/jesl_mpse_semantic_judge.ts`, `427 L`):** Replaces legacy regex spec detectors with batched `:8090` `choice` queries (`SPEC_JUDGE_BATCH_MAX_QS = 180`, `SPEC_SEMANTIC_THRESHOLD = 0.65`; orchestrated by `runSemanticSpecJudgeForInputs` defined in `src/cot_transcript_parser.ts:659`). Stage 2 runs Step-3b RED_FLAG adjudication (`acpClearedRedFlagCardIds`) so persistent ACP workers can verify or exonerate borderline flags with quoted evidence.
5. **Cognitive `4x6` Tensor & `272w` Matcher (`src/stage3_fcp_engine.ts:4-68,151-232`):** Packs 5 Pass-1 artifacts into `FacPlaneTensor4x6` against `dataset/fic_matcher_272w.json` (`:68`). Plane 2 (CoT psychology: `rushed_substitution_shortcut`, `circular_self_mirror_rationale`) is strictly masked `[null x 6]` (`validMask[2]` all `false`) when `--transcript` is omitted (`:5,171-173`) — zero silent `0.0` infill! Measured failure signals populate explicit coordinates such as `values[0][2] = 0.95` (`prebuild_1d_tensor_collapse`), `values[1][1] = 0.95` (`row_as_proof_count_theater`), and `values[3][1] = 0.95` (`sealed_invariant_bypass`).

### Cognitive `FacPlaneTensor4x6` Coordinate Mapping (`src/stage3_fcp_engine.ts:171-232`)
| Plane / Index | Named Failure Signal Verified in Source | Value Assigned | `ValidMask` Gate |
| :--- | :--- | :--- | :--- |
| `values[0][2]` | `prebuild_1d_tensor_collapse` (`:194`) | `0.95` | `validMask[0][2] = true` on finding |
| `values[0][1]` | `fcp_floor_collapse_if_else` (`:196`) | `0.70` | `validMask[0][1] = true` on finding |
| `values[1][0]` | `prose_over_substrate_truth` (`:211`) | `0.65` | `validMask[1][0] = true` on finding |
| `values[1][1]` | `row_as_proof_count_theater` (`:209`) | `0.95` | `validMask[1][1] = true` on finding |
| `values[1][2]` | `phantom_citation_unverified` (`:221`) | `0.95` | `validMask[1][2] = true` on finding |
| `values[1][5]` | `self_grade_without_external_producer` (`:213`) | `0.80` | `validMask[1][5] = true` on finding |
| `values[2][3]` | `rushed_substitution_shortcut` (`:203`) | `0.80` | Masked `false` unless `--transcript` |
| `values[2][5]` | `circular_self_mirror_rationale` (`:216`) | `0.90` | Masked `false` unless `--transcript` |
| `values[3][1]` | `sealed_invariant_bypass` (`:232`) | `0.95` | `validMask[3][1] = true` on finding |
| `values[3][4]` | `speculative_claim_unbounded` (`:227`) | `0.70` | `validMask[3][4] = true` on finding |

### Semantica Override & `seal-check` Rejection Rules (`src/adapters/semantica.ts:409-485`)
1. Empty `evidence_refs` rejects promotion immediately (`:425`).
2. `overrides_target` must be a non-empty string matching **exactly one** active `SEALED` decision — missing (`:453`), empty-store (`:443`), or ambiguous (`:454`) targets fail closed.
3. Even a valid `overrides_target` authorizes conflict *only* with its named target (`:466`); contradicting any other `SEALED` law rejects promotion (`:485`).

## 3. Why Base Weights / Naive Designs Fail Here (`impulse_root`)
- **Empty-Store False Cleanliness:** Querying a misconfigured or unmounted knowledge graph returns `0` contradictions, which naive wrappers celebrate as "100% compliant." `FISB_AU_SUBSTRATE_ZERO` enforces a positive control (`> 0`) on every run.
- **Unverified Override Laundering:** Allowing a `PROVISIONAL` proposal to silently supersede a `SEALED` law without grounded `evidence_refs` and an exact `overrides_target` destroys constitutional memory over time.
- **Regex Negation Blindness:** A spec saying *"DO NOT flatten tensors to 1D"* contains the exact phrase `"flatten tensors to 1D"`. Naive keyword detectors flag the rule itself as a violation; proper semantic judging resolves polarity with full surrounding context.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Open Defects / Drifts
1. **Retained Negation & Prohibition Regexes (Honest Law Violation):** Despite the v2.2 Zero-Regex mandate (`FAS-AX-16`), two modules still carry hardcoded word/phrase negation sets:
   - `src/cot_transcript_parser.ts:66-82` retains `NEGATION_WORDS` (`29` words) and `NEGATION_PHRASES` (`12` phrases) splitting text via `/[^a-z0-9-]+/`.
   - `src/adapters/semantica.ts:227-239` retains `PROHIBITION_CONTEXT_TOKENS` (`:227-231`), `PROHIBITION_PHRASES` (`:232`, `["must emit", "hard-blocking failure", "do not", "don't"]`), and `hasProhibitionContext` (`:234-239`); `CONTRADICTION_PROBES` sits immediately above at `:202-225`. This triggers the open `FISB_SPEC_ZERO_NEGATION_REGEX_VIOLATED` defect until migrated to `:8090` semantic polarity cards.
2. **Cognitive Tensor Axis Drift vs Blueprint §7:** `src/stage3_fcp_engine.ts:83-232` omits an explicit E2E dogfood axis and maps CoT psychology to Plane 2 (`validMask[2]`), whereas `FASB` (`FAS-SYS-04`) masks Plane 3 when `--transcript` is absent. Cross-brain tensor comparisons must respect each brain's plane schema rather than overlaying indices blindly.
3. **Dropped Semantic Judge Outputs in Stage 0 (`src/stage0_claim_distiller.ts:542-546`):** `runSemanticSpecJudgeForInputs` returns `semRes`, yet lines `546+` unpack only `const parsed = semRes.parsed;` — silently dropping `semRes.namedVetoes` and `semRes.semanticCalls` telemetry before downstream Stage 3 scoring!
4. **`handleDrift` Envelope Verification Note:** `cli.ts:539-543` (`{ tool: "fisb", ... }`) is ONLY the **input option** passed into `runStage1SopkFilter(driftCards, { ... })`. The actual primary return envelope `payload` (`schema: "FisbDriftMatrix.v1"`) emitted at `cli.ts:655-670` does **NOT** include a `tool` field. Callers discriminating multi-brain JSON outputs must inspect `schema: "FisbDriftMatrix.v1"` rather than `payload.tool`.
5. **Phase 5 & Phase 6A Open Gauntlet Status:** Same Dec 27 Round-2 honest status as `FASB`: Phase 5 ARG flags `AR05` + `KEY2`, and Phase 6A records C1 `NEEDS_FIX` / C2 `REFUTED` due to synthetic `recordAetherRun` harness probing rather than an organic live desktop/CLI workflow.

## 5. Cross-System Coupling & Integration Table
| Coupled System | Direction | Interface / Contract |
| :--- | :--- | :--- |
| `Ars Umbris` (Brain 2, `FAS-SYS-17`) | Upstream (read-only) | `adapters/arsumbris.ts` positive control (`FIC-AX-01` -> `FISB_AU_SUBSTRATE_ZERO`) |
| `Semantica` (Brain 4, `FAS-SYS-17`) | Upstream (read-only) | `adapters/semantica.ts` `SEALED` vs `PROVISIONAL` + `evidence_refs` checks |
| `@fac/core` & `@fac/brain-core` (`FAS-SYS-01..03`) | Upstream | `FacPlaneTensor4x6`, `runFacAuditPipeline`, `AcpShardSessionPool`, `jesl_output_gate.ts`, `w3_convergence_invariants` (`ecc56b5`) |
| `fractal-intel-mcp@7cfbe31` (`FAS-SYS-06`) | Downstream | Exposes `fi_fisb_audit`, `fi_fisb_triage`, `fi_fisb_drift`, `fi_fisb_seal_check` |
| `fasb-cli@fa9d16e` (`FAS-SYS-04`) | Sibling | Complementary reactive codebase brain; shares `@fac/brain-core` |

## 6. Operational Commands & Mechanical Verification Gates
```bash
# Proactive audit of a blueprint with optional CoT transcript
bun run $FRACTAL_HOME/packages/fisb-cli/src/cli.ts \
  audit /path/to/blueprint.md --transcript /path/to/transcript.jsonl --ndjson

# Check proposed Semantica decisions against SEALED laws before sealing
bun run $FRACTAL_HOME/packages/fisb-cli/src/cli.ts \
  seal-check --project fractal-intelligence-core

# Audit remaining negation regexes and Stage-0 semRes unpack on live HEAD
git -C $FRACTAL_HOME/packages/fisb-cli log -3 --oneline
rg -n "NEGATION_WORDS|PROHIBITION_PHRASES|const parsed = semRes\.parsed" \
  $FRACTAL_HOME/packages/fisb-cli/src/
```
Acceptance criteria: `FISB_AU_SUBSTRATE_ZERO` triggers immediately when pointed at an empty AU graph (negative control), missing `--transcript` leaves `validMask[2]` all `false` (`null`), and `seal-check` rejects any `PROVISIONAL` card lacking grounded disk `evidence_refs`.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Classic Failure:** Pointing `seal-check` at an uninitialized Semantica project directory and receiving "0 contradictions, approved!" — or running Stage 0 on a spec with fatal semantic vetoes while `stage0_claim_distiller.ts:546` silently drops `semRes.namedVetoes` and lets Stage 3 score an incomplete defect set.
- **Provenance:** Dec 27 Round-2 GFY forensic extraction (`fisb-cli@ecc56b5`); exact line numbers live-verified across `src/adapters/arsumbris.ts`, `src/adapters/semantica.ts`, `src/cot_transcript_parser.ts`, `src/stage0_claim_distiller.ts`, `src/stage2_thanatos_kernel.ts`, `src/stage3_fcp_engine.ts`, and `src/cli.ts`.
- **Related Cards:** [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-02-fac-brain-core-event-driven-substrate]], [[fas-sys-03-fac-brain-core-firewalls-and-semantic-arch-gate]], [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-sys-06-fractal-intel-mcp-unified-surface]], [[fas-sys-17-five-plane-multibrain-cognitive-runtime]], [[fas-dec-01-dual-proactive-reactive-brain-split]], [[fas-dec-05-semantica-90-decision-constitutional-registry]], [[fas-ep-07-operator-scale-hardening-wal-batch-cot-cliffs]], [[src-fas-05-fasb-fisb-v22-system-brains]].
