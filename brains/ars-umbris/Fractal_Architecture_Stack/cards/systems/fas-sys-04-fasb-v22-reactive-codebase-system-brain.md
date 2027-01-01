# FAS-SYS-04 · FASB v2.2 Reactive Codebase System Brain (`W5` · Weight `99`)

- **ID:** `FAS-SYS-04`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `fasb-cli` (`HEAD: fa9d16e`, version: `v2.2.0`)
- **Status:** `verified_with_caveats`
- **TLDR:** Reactive 4-stage codebase auditing brain consuming `@fac/core`, `@fac/effect`, and `@fac/brain-core` to detect real architectural defects, brittle patterns, sibling clones, fabricated citations, and missing E2E dogfood proof. Pairs 100% AST census + `:8090` SOPK pre-filter + 4-slot persistent ACP Thanatos kernel + 5-gate E2E Dogfood Proof Plane + 6-axis `FacPlaneTensor4x6` (`272w` `BM-TCA`). Verified caveats remain open: 15% sampling on `>120KB` repos without `--full`, `ARCH_BRITTLE_DESIGN_VETO` mapped to generic `"SCHEMA_MISMATCH"` in `hardVetoes`, retained regex structural detectors, Phase 5 ARG `AR05`/`KEY2`, and Phase 6A C1 `NEEDS_FIX` / C2 `REFUTED`.
anchor: $FRACTAL_HOME/packages/fasb-cli/src/stage3_fcp_engine.ts

## 1. Architectural Purpose & Mental Model
`FASB` (Fractal Architecture System Brain — **reactive** half) audits concrete code repositories on disk, strictly separated from `FISB` (proactive spec/blueprint/CoT brain). Rather than letting a single LLM skim random files and hallucinate line numbers, `FASB v2.2` forces every repository through a 4-stage acyclic FCP funnel anchored by deterministic AST facts, a physical disk-quote bracket verifier, a live E2E dogfood proof plane, and non-compensatory `-Infinity` `DecisionMatrix` scoring.

```text
  fasb audit|triage|blast|inspect <target> [--ndjson] [--runtime-proof]
       [--dogfood-mode auto|require|static-triage] [--full]
                                  |
  [STAGE 0] ACP Mode-A MPSE distiller + 100% ast_repo_census.ts
            (Jaccard siblingClones + hard-copy audit; AST_CENSUS_INCOMPLETE)
                                  v
  [STAGE 1] :8090 SOPK Filter (stage1_sopk_filter.ts, RED_FLAG >= 0.65)
                                  v
  [STAGE 2] Effect-TS / PsychoScript Thanatos Kernel
            8 foundation + 7 structural detectors + 4-slot ACP pool
            + Disk Quote Bracket (+/-3L snap -> FASB_FABRICATED_CITATION)
            + AST / :8090 Semantic Arch Gate (ARCH_BRITTLE_DESIGN_VETO)
                                  v
  [E2E DOGFOOD PROOF PLANE] 5 Gates (git HEAD, consumer surface,
            pid_lstart >= mtime, negative_ctrl != 0, disk size>0 + 0 zombie)
                                  v
  [STAGE 3] Honest 4x6 Tensor (Plane 3 [null x 6] if no transcript)
            + 272w BM-TCA + 2-pass 5-artifact conservation
            -> Dual .jesl.json + .md emitter (JeslOutputGateFirewall)
```

Every emitted bug card passes the 3-chokepoint zero-YAML output firewall (`FAS-SYS-03`) and must cite verified disk lines within `±3` lines or fail closed with `FASB_FABRICATED_CITATION`.

## 2. Exact Module Map, CLI Verbs & Stage Contracts

### CLI Surface (`src/cli.ts`)
| Verb / Flag | Verified Behavior (`src/cli.ts`) |
| :--- | :--- |
| `audit <target>` | Full 4-stage pipeline emitting dual `.jesl.json` + `.md` artifacts (`--spec`, `--prompt`, `--ship`, `--transcript`, `--project`, `--out`) |
| `triage <target>` | Fast Stage-0/1/2 triage sweep (`--ndjson`, `--out`) |
| `blast <audit-dir>` | Propagates downstream structural blast radius across an existing audit directory |
| `inspect <audit-dir>` | Inspects persisted audit receipts, verdict matrix, and artifacts |
| `--ndjson` | Emits `fractal.stream.v1` NDJSON frames (also enabled via `FRACTAL_STREAM_NDJSON=1`, `:177,198-199`) |
| `--runtime-proof <json>` | Supplies `fractal.e2e_dogfood_proof.v1` live execution receipt (`:145,208-211`) |
| `--dogfood-mode <mode>` | `auto \| require \| static-triage` (`:147,162`); `--static-triage` masks dogfood axis `validMask = false` (`:148,202-203`) |

### E2E Dogfood Proof Plane — Five Mechanical Gates (`fractal.e2e_dogfood_proof.v1`)
| Gate | Field / Condition Checked | Failure Outcome |
| :--- | :--- | :--- |
| Gate 1 | Receipt commit matches live `git HEAD` | `E2E_DOGFOOD_PROOF_MISSING` -> `EXERCISED_EMPTY` |
| Gate 2 | Executed against real consumer surface (CLI/MCP/Discord), not unit mock | `E2E_DOGFOOD_PROOF_MISSING` -> `EXERCISED_EMPTY` |
| Gate 3 | `pid_lstart_ge_mtime`: running daemon booted after latest source edit | Flags stale bytecode / un-reloaded process |
| Gate 4 | `negative_control_exit_code != 0` (proves fail-closed teeth) | Blocks fake-green always-pass harnesses |
| Gate 5 | Out-of-band disk artifact `size > 0` + `zombie_count == 0` (`fa9d16e` logs `statErr`) | Zero TR-05 silent catch swallows on missing file |

### Stage-by-Stage Architecture
1. **Stage 0 — MPSE Distiller & 100% AST Census:** Runs ACP Mode-A specification distillation alongside `ast_repo_census.ts`, which parses the full repository graph including cross-file 4-gram Jaccard `siblingClones` (`0.75` threshold for `>= 150`-token functions) and `@fac/*` hard-copy symlink verification. Missing/incomplete AST coverage aborts with `AST_CENSUS_INCOMPLETE`.
2. **Stage 1 — `:8090` SOPK Pre-Filter:** Consumes `@fac/brain-core`'s `stage1_sopk_filter.ts` (`RED_FLAG >= 0.65`, `0.35` warning, adaptive half-batch splitting).
3. **Stage 2 — Thanatos Kernel (`src/stage2_thanatos_kernel.ts`):** Combines 8 foundation detectors, 7 structural detectors, a 4-slot persistent `AcpShardSessionPool` (`MAX_CHUNK_SOURCE_CHARS = 120_000`, `:843`), the AST/`:8090` Semantic Arch Gate, and a physical Disk Quote Bracket verifier (`±3`-line snap; unverified quotes trigger `FASB_FABRICATED_CITATION`).
4. **E2E Dogfood Proof Plane (5 Gates):** Checks live git `HEAD` alignment, real consumer surface execution (CLI/MCP/Discord), `pid_lstart_ge_mtime` (process booted *after* latest code edit), `negative_control_exit_code != 0`, and out-of-band disk artifact `size > 0` plus `zombie_count == 0`. Commit `fa9d16e` added explicit `statErr` logging in Gate 5 (eliminating silent TR-05 catch swallowing).
5. **Stage 3 — Honest 6-Axis Tensor & 2-Pass Conservation (`src/stage3_fcp_engine.ts`):** Packs verified findings into a `4x6` `FacPlaneTensor4x6` with explicit `validMask` (Plane 3 strictly masked `[null x 6]` when `--transcript` is omitted — zero `+0.004` jitter or `0.0` infill!). Runs `@fac/effect` `runFacAuditPipeline` against the `272w` `BM-TCA` matcher and conserves all 5 Pass-1 artifacts through Pass-2 footer enrichment. Note: `stage3_fcp_engine.ts:312-371` maps `FAC_DAG_CYCLE` / `CYCLIC_IMPORT_DAG` (`:349-353`) to `p1[0] = 0.95`, `m1[0] = true`, while the separate `if (params.graph.cycleDetected)` block (`:367-368`) calls `hardVetoes.add("SCHEMA_MISMATCH")` (plus `p1[0] = 0.95`, `m1[0] = true`); `E2E_DOGFOOD_PROOF_MISSING` (`:315-317`) calls `hardVetoes.add("EXERCISED_EMPTY")`; line `:325` unconditionally executes `hardVetoes.add(bug.hardVetoCode)` for every verified bug (which is `"SCHEMA_MISMATCH"` for `ARCH_BRITTLE_DESIGN_VETO` and `STALE_PACKAGE_COPY` via `detectors/jesl_mpse_semantic_judge.ts:95,122`), and `:354-359` adds `"ARCH_BRITTLE_DESIGN_VETO"` to `namedVetoes` and sets `p0[1] = 0.95`.

### Exit Code & Output Envelope Semantics
- **`exitCode = 0`:** Clean pass (or `--static-triage` preview with dogfood axis explicitly masked `validMask = false`).
- **`exitCode = 2` (`REMEDIATION_REQUIRED`):** Pipeline completed structurally and produced verified dual `.jesl.json` + `.md` cards flagging blocking defects that require remediation before ship.
- **`exitCode = 1`:** Hard runtime failure (`AST_CENSUS_INCOMPLETE`, `FASB_INVALID_ARGS`, `SYSTEMONE_GATE_UNAVAILABLE`, or YAML/firewall rejection).

## 3. Why Base Weights / Naive Designs Fail Here (`impulse_root`)
- **Hallucinated Line Citations:** Unconstrained code-review LLMs invent plausible `foo.ts:247` bug citations from memory. The `±3`-line physical Disk Quote Bracket forces every finding to prove its quoted code literally exists on disk.
- **Stale-Daemon False Greens:** Running unit tests against source edits while an old daemon PID serves outdated bytecode yields fake PASSes. Gate 3 (`pid_lstart_ge_mtime`) and Gate 5 (out-of-band disk proof + `0` zombies) catch stale processes mechanically.
- **Cosmetic Averaging:** A repo with 98% style compliance and 1 unverified E2E claim looks "great" under mean scoring. Non-compensatory `DecisionMatrix` `-Infinity` vetoes ensure hard defects cannot be averaged away.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Open Defects / Drifts
1. **15% Sampling on Large Repos (`stage2_thanatos_kernel.ts:922,946,1002`):** **OPEN GAP:** When repository source exceeds `MAX_CHUNK_SOURCE_CHARS = 120_000` (`:843`) and `--full` is omitted, Stage 2 samples only `15%` (`0.15`) of clean/uncovered cards (`sampleCleanRelPaths(uncoveredFiles, 0.15)` at `:1002`). Silent defects lurking inside the unsampled `85%` of a large codebase will not be ACP-inspected unless callers pass `--full`.
2. **`hardVetoes` Token Precision vs `namedVetoes` (`stage3_fcp_engine.ts:315-317,325,354-359,367-368,593`):** Live source verification clarifies the exact wiring:
   - `E2E_DOGFOOD_PROOF_MISSING` (`:315-317`) calls `hardVetoes.add("EXERCISED_EMPTY")` alongside `namedVetoes.add("E2E_DOGFOOD_PROOF_MISSING")`, and the separate `if (params.graph.cycleDetected)` block (`:367-368`) calls `hardVetoes.add("SCHEMA_MISMATCH")` (distinct from the `FAC_DAG_CYCLE` / `CYCLIC_IMPORT_DAG` switch arm at `:349-353`, which sets `p1[0] = 0.95`, `m1[0] = true`).
   - Line `:325` unconditionally executes `hardVetoes.add(bug.hardVetoCode)` for every verified bug, and `detectors/jesl_mpse_semantic_judge.ts:95,122` sets `hardVetoCode: "SCHEMA_MISMATCH"` on both `ARCH_BRITTLE_DESIGN_VETO` and `STALE_PACKAGE_COPY`. Moreover, `:593` checks `hardVetoes.length > 0 || input.stage2.verifiedBugs.length > 0`. Therefore, callers checking `hardVetoes.length > 0` **WILL still catch it** — just under generic `"SCHEMA_MISMATCH"` rather than a dedicated `"ARCH_BRITTLE_DESIGN_VETO"` token in `hardVetoes` (which `:354-359` records only in `namedVetoes`).
3. **Gate-5 Fixture Contradiction:** Test fixture `st4_fasb_fisb_v22.ts:269` conflicts with the stricter Gate-5 out-of-band disk-existence check introduced during live E2E hardening.
4. **Retained Regex Structural Detectors (`stage2_thanatos_kernel.ts:71-91`):** Despite the Zero Regex as Intelligence Law (`FAS-AX-16`), lines `71-91` still retain obfuscated string-concatenated regex detectors (`KW_OPENCODE`, `KW_PRINT`, `FAC_CLASS_RE`) to match class names and CLI tokens while avoiding self-audit trips.
5. **Phase 5 & Phase 6A Open Gauntlet Findings (Dec 27 Round 2):** `fasb-cli@fa9d16e` carries open Phase 5 ARG findings (`AR05` + `KEY2`) and Phase 6A verdicts of C1 `NEEDS_FIX` / C2 `REFUTED` because verification relied on a synthetic `recordAetherRun` probe instead of an organic full-surface run.

## 5. Cross-System Coupling & Integration Table
| Coupled System | Direction | Interface / Contract |
| :--- | :--- | :--- |
| `@fac/core` & `@fac/effect` (`FAS-SYS-01`) | Upstream | `FacPlaneTensor4x6`, `runFacAuditPipeline`, `272w` `BM-TCA` |
| `@fac/brain-core` (`FAS-SYS-02`/`03`) | Upstream | `AcpShardSessionPool`, `IdleHeartbeatWatchdog`, `stage1_sopk_filter.ts`, `semantic_arch_gate.ts`, `jesl_output_gate.ts`, `scope_memory.ts` |
| `fractal-intel-mcp@7cfbe31` (`FAS-SYS-06`) | Downstream | Invokes `fasb` as detached PGID child via `BrainJobSupervisor` (`fi_fasb_audit`, `fi_fasb_triage`, `fi_fasb_blast`) |
| `fisb-cli@ecc56b5` (`FAS-SYS-05`) | Sibling | Complementary proactive brain (Plane 2 masked in FISB vs Plane 3 masked in FASB) |
| Lock 20/21 Gates (`FAS-SYS-15`) | Parallel | Enforces `TR-05` swallow hygiene (`fa9d16e`) and `AR05` regression checks |

## 6. Operational Commands & Mechanical Verification Gates
```bash
# Run FASB v2.2 audit with NDJSON streaming and explicit live dogfood proof
bun run $FRACTAL_HOME/packages/fasb-cli/src/cli.ts \
  audit /path/to/repo --dogfood-mode require --runtime-proof /path/to/proof.json --ndjson

# Fast static triage (masks dogfood axis validMask=false — NEVER valid as ship proof)
bun run $FRACTAL_HOME/packages/fasb-cli/src/cli.ts \
  triage /path/to/repo --static-triage

# Verify HEAD commit and check the 15% sampling branch explicitly
git -C $FRACTAL_HOME/packages/fasb-cli log -3 --oneline
rg -n "0\.15|MAX_CHUNK_SOURCE_CHARS|ARCH_BRITTLE_DESIGN_VETO" \
  $FRACTAL_HOME/packages/fasb-cli/src/
```
Note on exit codes: `exitCode === 2` accompanied by `verdictStatus === "REMEDIATION_REQUIRED"` indicates the audit completed structurally and found blocking defects (see `FAS-SYS-06` for MCP status mapping nuance).

## 7. Failure Counterexamples, Provenance & Graph Links
- **Classic Failure:** Auditing a `300 KB` repo without `--full` lets a silent defect hide in the unsampled `85%` of Stage-2 clean shards; or passing `--static-triage` and treating the resulting verdict as production ship proof even though the dogfood axis was masked `validMask = false`.
- **Provenance:** Dec 27 Round-2 GFY forensic extraction (`fasb-cli@fa9d16e`); exact line numbers live-verified in `src/cli.ts`, `src/stage2_thanatos_kernel.ts`, and `src/stage3_fcp_engine.ts`.
- **Related Cards:** [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-02-fac-brain-core-event-driven-substrate]], [[fas-sys-03-fac-brain-core-firewalls-and-semantic-arch-gate]], [[fas-sys-05-fisb-v22-proactive-cognitive-system-brain]], [[fas-sys-06-fractal-intel-mcp-unified-surface]], [[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]], [[fas-dec-01-dual-proactive-reactive-brain-split]], [[fas-ep-06-unit-test-theater-to-discord-live-dogfood-revolution]], [[fas-ep-11-phase6a-synthetic-probe-and-hmac-rotation-truth]], [[src-fas-05-fasb-fisb-v22-system-brains]].
