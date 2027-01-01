# FAS-SYS-01 · Fractal Architecture Core SDK & Tri-Parity Substrate (`W5` · Weight `100`)

- **ID:** `FAS-SYS-01`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `fractal-architecture-core` (`HEAD: 0be1d62`)
- **Status:** `prod_verified`
- **TLDR:** Unified three-runtime mathematical foundation (`@fac/core`, `@fac/effect`, `fac-py`) enforcing identical tensor, Cauchy factor-graph, acyclic `FcpDag`, non-compensatory `-Infinity` `DecisionMatrix`, and `272`-parameter `BM-TCA` semantics across Bun/TypeScript, Effect-TS, and Python 3.12. Frozen behind 5 SHA-256 `IMMUTABLE_ZONES` and verified by `golden_24.json` tri-parity tolerances (`<= 1e-6` / `<= 1e-9`) plus `cli/fac-ctl` CLI gates. Phase 1–3 and Phase 5 ARG (`EXIT 0 ar1:bb29b59939`) pass; Phase 6A C1/C2 remains open because OpenCode exited `1`.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/fac-ts/src/index.ts

## 1. Architectural Purpose & Mental Model
Every downstream brain (`FASB`, `FISB`), planner (`fia-engine`), MCP server (`fractal-intel-mcp`), and kernel (`fia-fta-core`) consumes the same mathematical primitives. Without a single frozen multi-runtime SDK, teams copy-paste slightly divergent scoring matrices, `NaN`-swallowing normalization loops, or silent `0.0` infill hacks into each repository — guaranteeing silent cross-plane drift where TypeScript approves a graph that Python vetoes.

```text
+------------------------------------------------------------------------+
|            FRACTAL ARCHITECTURE CORE (0be1d62) — L0/L1 BASE            |
+------------------------------------------------------------------------+
  dataset/fac_archetypes.json        dataset/fac_matcher_bmtca.json
  (sha256: 61d5a503a5687065...)      (272w: P=4,D=6,R=4,A=16, sep=0.9729)
              |                                     |
    +---------+--------------------+----------------+---------+
    v                              v                          v
+--------------------+  +----------------------+  +----------------------+
| @fac/core (TS)     |  | @fac/effect (Effect) |  | fac-py (Python 3.12) |
| 7 files, 2,026 L   |  | 5 files, 595 L       |  | 10 files, 3,477 L    |
| 74 named exports   |  | 33 exports, 4 Tags   |  | 85 __all__ exports   |
| IMMUTABLE_ZONES x3 |  | runFacAuditPipeline  |  | IMMUTABLE_ZONES x2   |
+--------------------+  +----------------------+  +----------------------+
    |                              |                          |
    +------------------------------+--------------------------+
                                   v
                cli/fac-ctl (553 L) + golden_24.json
          parity | match | validate-mpse | audit-ast | blast
               (non-finite wire: "-Infinity" / "Infinity")
```

The core mental model is **one math law, three idiomatic bindings, zero forks**: pure TypeScript (`@fac/core`) provides zero-dependency deterministic algebra; Effect-TS (`@fac/effect`) wraps those primitives into typed, composable services and pipelines; Python (`fac-py`) mirrors the exact numerical kernels for ML/calibration/scientific consumers (`fia-fta-core`) and bridges semantic AST anti-lobotomy checks back to the authoritative TypeScript compiler rather than duplicating parser logic.

## 2. Exact Module Map, Wire Contracts & Mathematical Equations

### Package Surface (`fractal-architecture-core@0be1d62`)
| Surface | Location | Files / Lines | Exports / Core Responsibilities |
| :--- | :--- | :--- | :--- |
| `@fac/core` | `fac-ts/src/` | `7` TS / `2,026 L` | `74` exports across `index.ts` (`95 L`), `tensor.ts` (`244 L`), `cauchy.ts` (`545 L`), `decision_matrix.ts` (`217 L`), `fcp_dag.ts` (`173 L`), `mpse_validator.ts` (`304 L`), `bmtca_matcher.ts` (`448 L`) |
| `@fac/effect` | `fac-effect/src/` | `5` TS / `595 L` | `33` exports across `index.ts`, `schemas.ts`, `services.ts`, `layers.ts`, `pipeline.ts`; `4` `Context.Tag` services + `runFacAuditPipeline` |
| `fac-py` | `fac-py/src/fac_core/` | `10` Py / `3,477 L` | `85` `__all__` exports: `tensor.py` (`338 L`), `decision_matrix.py` (`260 L`), `fcp_dag.py` (`172 L`), `mpse_validator.py` (`300 L`), `bmtca_matcher.py` (`419 L`), `solvers.py` (`630 L`), `stream_watchdog.py` (`350 L`, `PyStreamWatchdog`), `anti_lobotomy.py` (`766 L`, TS-bridged), `__init__.py` (`192 L`), `__main__.py` (`50 L`) |
| `cli/fac-ctl` | `cli/fac-ctl` | `1` script / `553 L` | Five verbs: `parity`, `match`, `validate-mpse`, `audit-ast`, `blast` driving cross-runtime fixture verification and SHA-256 dataset pinning |
| Datasets | `dataset/` | `2` JSON artifacts | `fac_archetypes.json` (`file sha256: 61d5a503a5687065...`), `fac_matcher_bmtca.json` (`FacMatcherBmtca.v1`, file `sha256: be242c84c296f48f...`, internal `dataset_sha256: 2f1b99f92ba2acdba4...`) |

### Five Frozen SHA-256 `IMMUTABLE_ZONES`
Any modification to these five files requires an explicit parity re-baseline and breaks downstream `baseline-parity-lock` checks immediately:
| File Path | Runtime | SHA-256 Prefix (16 hex, live-verified) | Mathematical Law Frozen |
| :--- | :--- | :--- | :--- |
| `fac-ts/src/cauchy.ts` | TS | `255165ed5c673a10` | Cauchy factor-graph IRLS + connected-anchor invariant + 5-start GNC |
| `fac-ts/src/decision_matrix.ts` | TS | `99e22f8e2110ac8c` | Exhaustive `-Infinity` dominance lattice & tagged wire encoding |
| `fac-ts/src/tensor.ts` | TS | `171b2646d98c698c` | `StratifiedTensor`, `FacPlaneTensor4x6`, binary `ValidMask`, `Var > 1e-6` |
| `fac-py/src/fac_core/decision_matrix.py` | Python | `50a088a5daefc16f` | Exact Python mirror of `-Infinity` dominance & wire serialization |
| `fac-py/src/fac_core/tensor.py` | Python | `bd4b31c0c5833369` | Exact Python mirror of `ValidMask` masking & variance anti-clone |

### Tri-Parity Wire Law & `BM-TCA` Calibration Equations
1. **Non-Finite Wire Encoding (`golden_24.json`):** JSON RFC 8259 forbids bare `-Infinity`, `Infinity`, and `NaN`. Every cross-runtime envelope encodes non-finite scores as tagged strings `"-Infinity"` / `"Infinity"` (never `null`, `0`, or `-1e9`). Numerical parity across TS, Effect, and Python enforces `<= 1e-6` on core SDK checks and `<= 1e-9` on strict `fractal-intel-mcp` `FAC_PARITY_TOLERANCE` probes (`contracts.ts:18`).
2. **Bilinear Masked Tensor Cross-Attention (`FacMatcherBmtca.v1`):** For input plane tensor $X \in (\mathbb{R} \cup \{\text{null}\})^{P \times D}$ with binary mask $M \in \{0,1\}^{P \times D}$ and dimensions $(P, D, R, A) = (4, 6, 4, 16)$, total trainable parameters equal `272`: `W_Q` `(4,6,4) = 96` + `W_K` `(4,6,4) = 96` + `plane_gates` `(4,16) = 64` (`P×A`) + `bias` `(16,) = 16` = `272` (fitting comfortably in `2,176 B` of FP64 L1 cache). Masked entries (`M[p,d]=0`) contribute strictly `0` to the numerator and are excluded from denominator normalization so missing evidence NEVER impersonates a clean `0.0` score.
3. **Verified Live Calibration Metrics (`dataset/fac_matcher_bmtca.json`):**
   - `file_sha256` (actual disk bytes): `be242c84c296f48f1c9b9c49395b89b9817759dc13b9e43585c9db95cb89ffa4`
   - `dataset_sha256` (internal JSON field): `2f1b99f92ba2acdba4db2dda74f53fc65d62d22cc1b254147dac4e531cbcc960`
   - `archetypes_file_sha256`: `61d5a503a56870655b2b737d665b0fe07950523d26a53087a5d22ec32f2aba9a`
   - `pos_min_prob = 0.980625`, `clean_max_prob = 0.007705`, `separation = 0.97292`, `false_blocks = 0`, `training_samples = 58`.
4. **TS-Bridged Python `anti_lobotomy.py` (`766 L`):** Rather than maintaining a fragile Python regex copy of the TypeScript AST extractor, `anti_lobotomy.py` shells out cleanly to the authoritative TS CLI (`--anti-lobotomy-stdin`) inside `@fac/brain-core`'s `ast_arch_extractor.ts` for TS/JS inputs while keeping pure Python `ast` analysis native.

## 3. Why Base Weights / Naive Designs Fail Here (`impulse_root`)
Base-trained models treat TypeScript and Python SDKs as independent greenfield modules:
- **Silent `0.0` Infill:** Standard ML/scoring wrappers replace `null`/`undefined` with `0.0` (`value ?? 0`), turning "transcript omitted / plane unmeasured" into "perfect zero defect density" — guaranteeing false-green PASS verdicts on blind audits.
- **Compensatory Weighted Averages:** Naive rubrics add `w_1 s_1 + w_2 s_2`, allowing high unit-test coverage to mathematically mask a hard security or schema violation. `DecisionMatrix` replaces averaging with non-compensatory `-Infinity` dominance (`max(vetoed) = -Infinity`).
- **Dual-Implementation Drift:** Rewriting AST parsers or matrix matchers independently in Python and TS diverges silently within weeks. Freezing 5 `IMMUTABLE_ZONES` + running `golden_24.json` tri-parity + bridging `anti_lobotomy.py` to TS eliminates silent drift at the root.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Open Defects / Drifts
1. **`320w` vs `272w` Spec-vs-Code Drift:** Older Blueprint v1 prose and `FAC-AX-09` card wording still cite `320w` parameters from an early unpruned prototype. Live `dataset/fac_matcher_bmtca.json` (`dims.total_params`) is strictly `272` (`P=4, D=6, R=4, A=16`). Any consumer asserting `320` fails schema validation.
2. **No Separate Holdout Split in `scripts/calibrate_bmtca.py`:** All `58` calibration samples (`pos_min_prob=0.980625`, `clean_max_prob=0.007705`, `sep=0.97292`, `false_blocks=0`) live in the training set with zero held-out validation fold. Treat `sep=0.97292` as in-sample separability until an out-of-sample adversarial fold is added.
3. **Hard-Copy Contamination Trap:** Downstream repos that copy `fac-ts/src/*.ts` instead of symlinking `node_modules/@fac/core` silently freeze old tolerances. `@fac/brain-core`'s `auditHardCopiedFacPackages` exists solely to fail closed on non-symlinked `@fac/*` installs.
4. **Dec 27 Phase 6A Status (Honest Caveat):** Phases 1–3 (`parity`, tests, typecheck) and Phase 5 ARG (`EXIT 0 ar1:bb29b59939`) passed cleanly on `0be1d62`. Phase 6A disjoint C1/C2 adversarial verification remains unclosed solely because OpenCode exited `1` during the Dec 27 gauntlet run.
5. **Tolerance Mismatch Downstream:** `@fac/core` fixtures document `1e-6` cross-language float tolerance in `fia-engine` parity paths while `fractal-intel-mcp/src/contracts.ts:18` asserts `FAC_PARITY_TOLERANCE = 1e-9`. Floating-point changes near `1e-8` can pass one check and trip the other.

## 5. Cross-System Coupling & Integration Table
| Consumer System | Binding / Contract Used | Coupling Guarantee |
| :--- | :--- | :--- |
| `@fac/brain-core` (`FAS-SYS-02`/`03`) | `@fac/core` + `SemanticArchGate` -> `DecisionMatrix` | Feeds `ARCH_BRITTLE_DESIGN_VETO` (`-Infinity`) into the frozen matrix |
| `fasb-cli@fa9d16e` (`FAS-SYS-04`) | `@fac/effect` `runFacAuditPipeline`, `FacPlaneTensor4x6`, `fac_matcher_bmtca.json` | Plane 3 masked `[null x 6]` when transcript absent; `272w` match |
| `fisb-cli@ecc56b5` (`FAS-SYS-05`) | `@fac/effect`, `FacPlaneTensor4x6`, `fic_matcher_272w.json` | Plane 2 masked `[null x 6]` when transcript absent; `272w` match |
| `fractal-intel-mcp@7cfbe31` (`FAS-SYS-06`) | `fac_sdk_bridge.ts` (`fi_fac_query`, `fi_fac_eval`), `substrate_health.ts` | Live `FAC_PARITY_TOLERANCE = 1e-9` probe in `12/12` health check |
| `fia-engine@f1a2d5b` (`FAS-SYS-07`) | `parity-check` via `fac-ts` / `DecisionMatrix` | Deterministic plan scoring + SHA-256 tamper-proof receipts |
| `fia-fta-core@5cac9f8` (`FAS-SYS-08`) | `fac-py` (`fac_core.*`) | Python 3.12 math kernel consuming identical `ValidMask` & `-Infinity` laws |

## 6. Operational Commands & Mechanical Verification Gates
```bash
# Tri-parity check across @fac/core, @fac/effect, and fac-py
$FRACTAL_HOME/packages/fractal-architecture-core/cli/fac-ctl parity

# Match a FacPlaneTensor4x6 payload against the frozen 272w BM-TCA weights
$FRACTAL_HOME/packages/fractal-architecture-core/cli/fac-ctl match --input /path/to/tensor.json

# Validate SHA-256 lock on all 5 IMMUTABLE_ZONES
sha256sum \
  fac-ts/src/cauchy.ts fac-ts/src/decision_matrix.ts fac-ts/src/tensor.ts \
  fac-py/src/fac_core/decision_matrix.py fac-py/src/fac_core/tensor.py

# Run Python unit/parity suite and AST/MPSE checks
cd $FRACTAL_HOME/packages/fractal-architecture-core && pytest fac-py/tests/test_fac_py.py
```
Acceptance criteria: zero parity drift beyond tolerance, `fac_dataset_sha256` exact match (`2f1b99f9...`), `false_blocks == 0`, zero hard-copied `@fac/*` packages in downstream `node_modules/`, and Lock 20/21 green (`ar1:bb29b59939`).

## 7. Failure Counterexamples, Provenance & Graph Links
- **Classic Failure:** Replacing a missing plane with `[0,0,0,0,0,0]` instead of `validMask = false` (`null`), causing `BM-TCA` to score an unmeasured audit as `clean_max_prob <= 0.007705` (false PASS). Secondary failure: editing `cauchy.ts` or `tensor.ts` without updating `decision_matrix.py` / `tensor.py`, silently splitting TS and Python verdicts.
- **Provenance:** Dec 27 Round-2 GFY forensic extraction (`fractal-architecture-core@0be1d62`); live SHA-256 and line-count verification (`fac-ts/src/` 7 files 2,026 L, `fac-effect/src/` 5 files 595 L, `fac-py/src/fac_core/` 10 files 3,477 L, `dataset/fac_matcher_bmtca.json` `total_params=272`).
- **Related Cards:** [[fas-sys-02-fac-brain-core-event-driven-substrate]], [[fas-sys-03-fac-brain-core-firewalls-and-semantic-arch-gate]], [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-sys-05-fisb-v22-proactive-cognitive-system-brain]], [[fas-sys-06-fractal-intel-mcp-unified-surface]], [[fas-fnd-03-stratified-tensors-validmask-and-var-anti-clone]], [[fas-fnd-04-exhaustive-minus-infinity-decision-matrix]], [[fas-fnd-07-embedded-ai-four-speed-brain-and-bmtca-272w]], [[fas-dec-02-frozen-fac-immutable-zones-and-symlink-law]], [[src-fas-03-fractal-architecture-core-sdk]].
