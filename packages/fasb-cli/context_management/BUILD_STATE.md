### micro/build-state — build-state

tags: snapshot,build-state,sha-chain,loc-inventory

## [2026-12-21 23:20] Build State & SHA Chain Snapshot (28f8316 / d1e3e0b / 1bd98cd)
tags: snapshot,build-state,sha-chain,loc-inventory

(AGY)

## Build State & SHA Chain Snapshot (`fasb-cli@28f8316`, `fisb-cli@d1e3e0b`, `FAC@1bd98cd`)

### 1. Authoritative Commit & Tag SHA Chain
| Repo | Commit SHA | Tag | Date / Role |
|---|---|---|---|
| `fractal-architecture-core` | `ff4d21d` | — | Tri-parity FAC v1.0 baseline (`@fac/core`, `@fac/effect`, `fac_core`, 272w BM-TCA, `FAC-AX-01..12`) |
| `fractal-architecture-core` | `9285c6e` | — | NaN bounds/anchors, 4-plane enforcement, Effect deny code inference (`RB-01..RB-05`, `F-09`) |
| `fractal-architecture-core` | `1bd98cd` | `fac-v1.0.1-hardened` | **CURRENT FROZEN BASELINE** (`dirtyCount: 0`, `626` AST nodes / `1,718` edges) |
| `fasb-cli` | `5ca6857` | `fasb-v2.0-self-verified` | Wave 0..3 complete + 4-way self/cross meta-audit convergence |
| `fasb-cli` | `2afb7ca` | `fasb-v2.0.1-hardened` | Distinct per-axiom Part-2 equations + live `--transcript` Plane-2 CoT gate |
| `fasb-cli` | `d5c5896` | — | Closed live `L5b` container defects `D1–D4` & `D8` (`42/42` full live+adv suite PASS) |
| `fasb-cli` | `28f8316` | `FASB-v2.0.2-L5bLiveContainerHardened-42of42Verified` | **CURRENT HEAD** (`visual/` PNG `43e68347...`, `851` AST nodes / `1,821` edges, `ok: true, dirtyCount: 0`) |
| `fisb-cli` | `7aa294c` | `fisb-v2.0.1-hardened` | `!highSopkFloor` defense-in-depth + Layer-2B `ESCALATE`-only gate |
| `fisb-cli` | `8d08c60` | — | Closed live `L5b` defects `D3` (`Aether Agent Notes` + narrative) & `D5` (sorted spans) |
| `fisb-cli` | `1547000` | — | Preserved `fileClaims` loop var in `stage0_claim_distiller.ts` while keeping ascending sort |
| `fisb-cli` | `8e4ab67` | — | Stage-2 honest pending-work calibration (`44/44` full live+adv suite, `476 expect()` PASS) |
| `fisb-cli` | `d1e3e0b` | `FISB-v2.0.2-L5bLiveContainerHardened-44of44Verified` | **CURRENT HEAD** (`visual/` PNG `43e68347...`, `826` AST nodes / `1,901` edges, `ok: true, dirtyCount: 0`) |

### 2. Source Module Inventory (`13,273` Total LOC Across `fasb-cli/src` & `fisb-cli/src`)
- **`fasb-cli/src/` (`7,588` LOC across 11 core TS + 3 adapter TS files):**
  - `fasb-cli/src/stage2_thanatos_kernel.ts:1-2006` (2,006L — AST scanners, 1-hop barrel+multiline `@fac/core`, ACP chunk orchestrator, 100% `<=90KB` queue, Ripwire callers, executive narrative)
  - `fasb-cli/src/aether_acp_harness.ts:1-886` (886L — Persistent JSON-RPC 2.0 `opencode acp` `<=4` pool)
  - `fasb-cli/src/stage0_distiller.ts:1-757` (757L — Mode-A `BUILD-MPSE-01.md` + `J_in[]`)
  - `fasb-cli/src/stage3_fcp_engine.ts:1-646` (646L — `@fac/effect` 272w BM-TCA + `FcpDag` + Pass-2 in-place enrichment)
  - `fasb-cli/src/cli.ts:1-512` (512L), `scope_memory.ts:1-445` (445L), `stage1_sopk_filter.ts:1-356` (356L), `atomic_bug_emitter.ts:1-351` (351L), `semantica_rca_builder.ts:1-323` (323L), `contracts.ts:1-160` (160L), `disk_quote_bracket.ts:1-146` (146L), `adapters/{graphify,rg,ripwire}.ts`.
- **`fisb-cli/src/` (`5,685` LOC across 12 core TS + 3 adapter TS files):**
  - `fisb-cli/src/stage2_thanatos_kernel.ts:1-1413` (1,413L), `aether_acp_harness.ts:1-912` (912L), `cli.ts:1-801` (801L), `stage0_claim_distiller.ts:1-702` (702L), `stage3_fcp_engine.ts:1-698` (698L), `cot_transcript_parser.ts:1-615` (615L), `scope_memory.ts:1-445` (445L), `stage1_sopk_filter.ts:1-364` (364L), `atomic_derail_emitter.ts:1-247` (247L), `semantica_rca_builder.ts:1-227` (227L), `contracts.ts:1-160` (160L), `canon_and_disk_bracket.ts:1-101` (101L), `adapters/{arsumbris,rg,semantica}.ts`.

### 3. Key Artifact SHA-256 Pin Table
- Live Checkpoint Visual PNG: `43e68347f746b3e4309ab906da8cf9b7a8019530a4389ee1b880521cbddbe343` (`2428x1228`, `429K`)
- Engineering Report v3: `d673abe47115036de49c69b32dec92db867daf78e8784baaa961a70add95c46f` (`416L`)
- Container TUI Scrollback (`.txt`): `d3d58e9f7538741861afa82f479c589d4db3f7d164341a105214b2f76f3b1164` (`453L`)
- Container Native Markdown Transcript (`session_transcript.md`): `f7fd9b901f0f12c80c7d6ba0e86481bff1a508c68706ceb32ef10b4853f7be87` (`487L`, `34KB`)
- `show_me_completeness_audit.py v3.5`: `0ec77f02dbe9` (`10/10` selftest PASS).

## [2026-12-22 01:28] SNAPSHOT v2.0.3 — Module Inventory & Verified SHA Chain
tags: build-state,snapshot,v2.0.3,sha-chain,b9f31c2,266f463,1bd98cd

(AGY)

# BUILD_STATE — FASB v2.0.3, FISB v2.0.3 & Frozen FAC v1.0 Module & SHA Chain (2026-12-22)

## 1. Growing Commit, Checkpoint Tag & Artifact SHA Chain
| Repo | Commit SHA | Tag / Role | Dirty | Unfiltered Test Suite | CodeGraph / Plane-5 Snapshot |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `fractal-architecture-core` | `ff4d21d2` | Initial `FAC v1.0` baseline | - | Tri-parity TS/Effect/Py | Superseded by `1bd98cd` |
| `fractal-architecture-core` | `1bd98cd` | `fac-v1.0.1-hardened` (**FROZEN**) | `0` | Frozen baseline (`0` edits) | `847` nodes, `1,521` edges, `50` comm (`control_hits=12`) |
| `fasb-cli` | `28f8316` | `FASB-v2.0.2-L5bLiveContainerHardened-42of42Verified` | - | `42/42` (pre-hardening) | Superseded by `b9f31c2` |
| `fasb-cli` | `2e14c91` | Code: operator `H1–H7`, `P1–P3`, implicit-spec FP guard | `0` | `47/47` (`335 expect()`, 7 files) | Parent of `b9f31c2` |
| `fasb-cli` | **`b9f31c2`** | **`FASB-v2.0.3-LeviathanBattleHardened-244FilePolyglotSwarmVerified`** | **`0`** | **`47/47` (`335 expect()`, `task-61319.log`)** | `working-src`: `243` nodes, `569` edges, `9` comm (`control_hits=1`); TDAI CodeGraph `882`/`1,930` |
| `fisb-cli` | `d1e3e0b` | `FISB-v2.0.2-L5bLiveContainerHardened-44of44Verified` | - | `44/44` (pre-hardening) | Superseded by `266f463` |
| `fisb-cli` | `e28b079` | Code: operator `H1–H3`, `H5`, `--db`, `--full` | `0` | `47/47` (`492 expect()`, 6 files) | Parent of `266f463` |
| `fisb-cli` | **`266f463`** | **`FISB-v2.0.3-LeviathanBattleHardened-MultiMbTxSwarmVerified`** | **`0`** | **`47/47` (`492 expect()`, `task-61210.log`)** | `working-src`: `232` nodes, `551` edges, `10` comm (`control_hits=1`); TDAI CodeGraph `851`/`1,970` |

- **Bit-Exact Visual Checkpoint Artifact SHA-256 (Both `v2.0.3` Tags & Disk):**
  `9b26fd79cc9b9081838ce78ef9f959750b37a58abc09ea9db3f3c68296afabc1` (`fasb_fisb_stress_l5b_checkpoint.png`, `2428x1228`, `380,070` bytes).
- **FAC SDK Runtime Hash & Dataset Hash (Verified Live in `audit_receipt.json`):**
  `facSdkSha256 = 646dcc35afba1cc0fc79cd850ab5aa767640495ba11ee56d0d09dab97c97abd1` | `datasetSha256 = 2f1b99f92ba2acdba4db2dda74f53fc65d62d22cc1b254147dac4e531cbcc960`.

## 2. Hardened Module Inventory (`file:line` Anchors)
- **`fasb-cli` (`b9f31c2`):**
  - `fasb-cli/src/cli.ts:29-220` — CLI flags (`--full`/`--thorough`, `--db <sqlite>`, strict flag validation).
  - `fasb-cli/src/adapters/graphify.ts:58-488` — Polyglot TS/JS/Py/`.pine` + `scripts/` walker, symbol/import extractor, ancestor-pkg Python resolver, `bfsBlastHops` 3-hop reverse blast.
  - `fasb-cli/src/stage0_distiller.ts:163-732` — Persistent ACP `shard-1` MPSE/claim distiller, 250-file Stage-0 cap (`>300` files), implicit-spec structural scope (`:213`), atomic temp-file `renameSync` Pass-2 updater (`:732`).
  - `fasb-cli/src/stage1_sopk_filter.ts:107-330` — `:8090` SOPK filter (`SOPK_TIMEOUT_MS=4_500`, `SOPK_BATCH_TIMEOUT_MS=20_000`, `concurrency=2`, 5x `Retry-After` backoff, adaptive half-batch split).
  - `fasb-cli/src/stage2_thanatos_kernel.ts:217-2121` — Effect-TS + PsychoScript kernel, Detectors 1–7 (incl. Python zero-infill & `PINE_LOOKAHEAD_REPAINT`), dynamic post-scan sharding (`:1672`), `mergeOrEnrichRawBug` (`:1518-1560`), implicit-spec guard (`:1205`).
  - `fasb-cli/src/stage3_fcp_engine.ts:359-649` — `@fac/core` + `@fac/effect` FCP pipeline, `resolveEffectiveBlastSummary` (`:359-390`), Layer-2B escalation, Pass-2 enrichment of all 5 artifacts.
  - `fasb-cli/src/atomic_bug_emitter.ts:63-160` — Mode-B atomic `.jesl.md` card emitter with `.pine` syntax fence (`:124`) and `FAC-AP-13` law metadata (`:67-70`).
  - `fasb-cli/src/scope_memory.ts:206-380` — Concurrency-hardened SQLite WAL (`busy_timeout=15000` FIRST, conditional WAL, 8x retry, `writeTx.immediate()`).
  - `fasb-cli/tests/w6_leviathan_scale_hardening.test.ts:1-355` — Permanent regression suite for `H1`, `H2`, `H4`, `H5`, and `P1–P3`.
- **`fisb-cli` (`266f463`):**
  - `fisb-cli/src/cli.ts:38-200`, `fisb-cli/src/scope_memory.ts:206`, `fisb-cli/src/stage1_sopk_filter.ts:171`, `fisb-cli/src/stage2_thanatos_kernel.ts:145-430` (`800KB` `#lines=start-end` virtual slicing + `--full`), `fisb-cli/src/stage3_fcp_engine.ts:420`, and `fisb-cli/tests/w6_leviathan_scale_hardening.test.ts:1-165`.

## [2026-12-22 17:54] SNAPSHOT — Build State & Commit SHA Chain (FAC v1.0.2, FASB v2.1.0, FISB v2.1.0)
tags: build-state,snapshot,sha-chain,ce58ebf,8902228,ac7fc87

(AGY)

# BUILD STATE & COMMIT SHA CHAIN — FASB, FISB & FAC (2026-12-22)

## 1. Authoritative Commit & Tag Chain Across All 3 Repos
| Repo | Previous Sealed Commit | Track 1 (`v1.0.2`/`v2.0.4`) | Current `HEAD` (`v2.1.0`) | Live `$PATH` & Tree State |
| :--- | :--- | :--- | :--- | :--- |
| `fractal-architecture-core` | `1bd98cd` (`fac-v1.0.1-hardened`) | **`ce58ebf`** (`v1.0.2`) | **`ce58ebf`** (`master`) | `cli/fac-ctl` · `DIRTY=[]` |
| `fasb-cli` | `b9f31c2` (`FASB-v2.0.3-LeviathanBattleHardened-...`) | `526c8a4` (`v2.0.4`) | **`8902228`** (`main`) | `~/.local/bin/fasb` · `DIRTY=[]` |
| `fisb-cli` | `266f463` (`FISB-v2.0.3-LeviathanBattleHardened-...`) | `cea3fc5` (`v2.0.4`) | **`ac7fc87`** (`main`) | `~/.local/bin/fisb` · `DIRTY=[]` |

## 2. Live Module Inventory & Verified Key Anchors
1. **`fractal-architecture-core@ce58ebf` (`v1.0.2`):**
   - `fac-ts/src/mpse_validator.ts:14-100` & `fac-py/src/fac_core/mpse_validator.py`: Binary `YAML_FORBIDDEN` (`isYamlPath`, `hasYamlFrontmatter`), `validateMpseCardPair` enforcing paired `<stem>.json` (13 required keys) + `<stem>.md` (`80..350`L, LaTeX math, `<=76`-col schematic, counterexample/gate, `0` YAML).
   - `cards/FAC-AX-01..12.{json,md}` (`24` files = `12` pure `.json` + `12` pure `.md`, `0` YAML; `fac-ctl validate-mpse cards/` `12/12` PASS; `fac-ctl parity` `24/24` `max_delta=7.1e-15`).
2. **`fasb-cli@8902228` (`v2.1.0`, `17` `src/` TS files, `0` Graphify cycles):**
   - `src/cli.ts:530-545`: `audit`, `triage`, `blast`, `inspect`, `report`, `help` + `--db`, `--full`.
   - `src/jesl_output_gate.ts:1-914`: 3-chokepoint `JeslOutputGateFirewall` (`GENERATION_NODE_TYPES` at `L42-48`, lean JSON notes check `L510-530`, line-anchored `replaceBoundedPass2Block` `L554-589`, Pass-2 JSON-only update `L680-704`, Stage-0 `validateStage0InputCard` `L707-738`, Chokepoint 3 `verifyOutputBundleBeforeExit` `L775-865`).
   - `src/adapters/jesl_mpse_canon.ts:1-146`: Read-only `AU: JESL` (`102` cards, positive control `jesl-kernel-runtime.md`) + `AU: MPSE` (`113` cards, positive control `mpse-math-wins.md`), fail-closed `FASB_JESL_MPSE_CANON_ZERO`.
   - `src/detectors/jesl_mpse_foundation_detectors.ts:1-1029`: 8 reactive mechanical detectors (`YAML_FORBIDDEN`, `JESL_TIER1_LLM_LEAK`, `JESL_NON_JSON_OR_INVALID_WORKFLOW`, `JESL_STUB_CAPABILITY_LIVE`, `JESL_CHANNEL_SWALLOW_OR_ZERO_INFILL`, `JESL_UNHASHED_JOURNAL_OR_UNBOUND_CAP`, `MPSE_PROSE_AS_MATH_OR_VACUOUS`, `BINARY_NUL_IN_SOURCE`).
   - `src/adapters/rg.ts:130-150`: `--text` + longest NUL-free segment for `\x00` lines.
   - `src/stage3_fcp_engine.ts:628-647`: Fail-closed `!pass2Annotated` -> forces `SHIP_BLOCKED`, `exitCode=2`, `REPORT_GATE_FAIL`.
   - `src/atomic_bug_emitter.ts:151-185`: Dynamic `loadRuntimeMpseLawTable` reading `BUILD-MPSE-*.json` fail-closed.
   - `src/aether_acp_harness.ts:307-340`: Split `stdoutDecoder`/`stderrDecoder` + JSON-RPC 2.0 server-request-first dispatch.
   - Remaining 9 core modules: `contracts.ts`, `stage0_distiller.ts`, `stage1_sopk_filter.ts`, `stage2_thanatos_kernel.ts`, `disk_quote_bracket.ts`, `scope_memory.ts`, `semantica_rca_builder.ts`, `adapters/graphify.ts`, `adapters/ripwire.ts`.
3. **`fisb-cli@ac7fc87` (`v2.1.0`, `17` `src/` TS files, `0` Graphify cycles):**
   - `src/cli.ts:768-799`: `audit`, `triage`, `drift`, `seal-check`, `help` + `--db`, `--full`, `--candidate`.
   - `src/jesl_output_gate.ts`: Symmetric 3-chokepoint `JeslOutputGateFirewall` + `YAML_FORBIDDEN`.
   - `src/adapters/arsumbris.ts:143-260`: Read-only `FIC=12` + `JESL=102` + `MPSE=113` + `au-mailbox/{pending,approved}` (`FIC-AX-13/14`).
   - `src/detectors/jesl_mpse_spec_detectors.ts:1-178`: 4 proactive spec/CoT detectors (`YAML_FORBIDDEN_SPEC`, `JESL_CONTRACT_DERAILMENT_SPEC`, `MPSE_PROSE_SPEC_DERAILMENT`, `COT_SHORTCUT_PATCH_IMPULSE`) with protective-negation guards.
   - `src/adapters/rg.ts:183-218`: AP-4 strict ordered multi-line verbatim snippet verification.
   - `src/stage2_thanatos_kernel.ts:1060-1068` & `src/semantica_rca_builder.ts:109-140`: Single-shard `reviewedCleanCards` recording + `cotPlaneValid` / `cotImpulseRoot: null` masking when `--transcript` omitted.
   - Remaining 10 core modules: `contracts.ts`, `stage0_claim_distiller.ts`, `stage1_sopk_filter.ts`, `stage3_fcp_engine.ts`, `atomic_derail_emitter.ts`, `canon_and_disk_bracket.ts`, `cot_transcript_parser.ts`, `aether_acp_harness.ts`, `scope_memory.ts`, `adapters/semantica.ts`.

## 3. Verified Artifact & Visual Checkpoint Digests
- `VC-1` (`v2.0.2` L5b PNG): `sha256:43e68347f746b3e4309ab906da8cf9b7a8019530a4389ee1b880521cbddbe343`
- `VC-2` (`v2.0.3` Stress L5b PNG): `sha256:9b26fd79cc9b9081838ce78ef9f959750b37a58abc09ea9db3f3c68296afabc1`
- Live `v2.1.0` Zero-LLM Bug Card Proof (`BUG-0009-jesl-stub-capability-live.jesl.json`): `quote_sha256:6375ea8147ea2bf9aff573b89c6c2a90189bcf9030ee43a0727b8cab98fa73f0` (`jesl-v3-kernel validate` `EXIT=0 ok`, `fta-eval` `EXIT=1`, `0` LLM).

## [2026-12-23 01:35] BUILD_STATE — 7/7 Sealed Repo SHAs, Annotated Tags & Codegraph Chain (VC-3/VC-4)
tags: build-state,sha-chain,v2.1.1,wave-1,7-repos-sealed

(AGY)

## BUILD STATE & SHA CHAIN SNAPSHOT — 7/7 Fractal Repos Sealed + Workstream A Live (`2026-12-23`)

### 1. Authoritative 7-Repository Commit, Tag & Codegraph Chain (All `ok=True`, `dirtyCount=0`, `0` YAML)
| # | Repo | Baseline SHA | Sealed HEAD | Annotated `agy-checkpoint` Tag | Codegraph | Visual Archive SHA-256 (Bit-Exact) |
| :-: | :--- | :---: | :---: | :--- | :---: | :--- |
| 1 | `fractal-architecture-core` | `ce58ebf` | **`c7b8470`** | `FAC-v1.0.2-YamlForbidden-PureJsonMd-Verified` | `641n / 1774e` | `VC-3`: `64cd8396d1a18e36e0eeb26d628cfec77f62f1d76ff40573e0564c4fb9d4b4ae` |
| 2 | `fasb-cli` | `8902228` | **`e843bef`** | `FASB-v2.1.1-RedFlag65-PureJsonMultiCanon-Verified` | `1079n / 2505e` | `VC-3`: `64cd8396d1a18e36e0eeb26d628cfec77f62f1d76ff40573e0564c4fb9d4b4ae` |
| 3 | `fisb-cli` | `ac7fc87` | **`b66c4f3`** | `FISB-v2.1.1-RedFlag65-PureJsonMultiCanon-Verified` | `1034n / 2478e` | `VC-3`: `64cd8396d1a18e36e0eeb26d628cfec77f62f1d76ff40573e0564c4fb9d4b4ae` |
| 4 | `jesl-v3-kernel` | `e42c66b` | **`9c23544`** | `JESL-v3-Wave1A-ZeroBugs-519Tests-Verified` | `3637n / 9487e` | `VC-4`: `441dccbc2646f9e8caf21ada6968530a2d3f4f2d2799f6e9ac4043d0cc7a4088` |
| 5 | `fia-fta-core` | `8e1766e` | **`3bc328f`** | `FIA-FTA-v2-Wave1B-FacSdk-ZeroBugs-Verified` | `121n / 224e` | `VC-4`: `441dccbc2646f9e8caf21ada6968530a2d3f4f2d2799f6e9ac4043d0cc7a4088` |
| 6 | `fic-runtime-v2` | `fc459b2` | **`edc1d2f`** | `FIC-Runtime-v2-Wave1B-ZeroSwallows-Verified` | `118n / 292e` | `VC-4`: `441dccbc2646f9e8caf21ada6968530a2d3f4f2d2799f6e9ac4043d0cc7a4088` |
| 7 | `afmc-v2` | `282caa6` | **`339e4cc`** | `AFMC-v2-Wave1B-ZeroSwallows-SpecAligned-Verified` | `234n / 954e` | `VC-4`: `441dccbc2646f9e8caf21ada6968530a2d3f4f2d2799f6e9ac4043d0cc7a4088` |

### 2. Historical Milestone Progression (`fasb-cli` / `fisb-cli` / `FAC`)
- `v2.0.0` (`fasb-v2.0-self-verified` / `fisb-v2.0-self-verified`, `FAC ff4d21d`) -> `v2.0.1` (`2afb7ca` / `fisb-v2.0.1-hardened`, `FAC 1bd98cd`) -> `v2.0.2` (`28f8316` / `d1e3e0b`, `VC-1`) -> `v2.0.3` (`b9f31c2` / `266f463`, `VC-2`) -> `v2.0.4` (`526c8a4` / `cea3fc5`, `FAC ce58ebf`) -> `v2.1.0` (`8902228` / `ac7fc87`) -> **`v2.1.1` SEALED (`e843bef` / `b66c4f3` / `FAC c7b8470`, `VC-3`)** -> **Wave 1 Quad SEALED (`9c23544` / `3bc328f` / `edc1d2f` / `339e4cc`, `VC-4`)**.

### 3. Live Runtime Module Inventory & Anchors
- **Phase 0 (`v2.1.1`):** `fasb-cli/src/stage1_sopk_filter.ts:14` (`TRIAGE_RED_FLOOR = 0.65`), `fisb-cli/src/stage1_sopk_filter.ts:14`, `fisb-cli/src/stage3_fcp_engine.ts:491`, `fasb-cli/src/atomic_bug_emitter.ts:217`, `fisb-cli/src/atomic_derail_emitter.ts:164`, `fasb-cli/src/jesl_output_gate.ts:473-914`, `fasb-cli/src/detectors/jesl_mpse_foundation_detectors.ts:1-1029`, `fisb-cli/src/detectors/jesl_mpse_spec_detectors.ts:1-178`.
- **Wave 1A (`jesl-v3-kernel@9c23544`):** `core/caps.ts:277-342` (real live I/O + full `buildLiveCapContext`), `core/bus.ts:28-49` (segment-safe globs), `core/executor.ts` (zero infill/swallow), `core/journal.ts` (`ts` hash chain), `core/schema.ts` + `mpse/kernel-emit.ts:132` (Tier-2 bracket), `nodes/math-eval.ts` (recursive lookahead guard), `nodes/mpse-discharge.ts` + `mpse/{oracle,rule-cards}.ts`, `nodes/shell-exec.ts`, `cli/handlers.ts` (`-` stdin + `READY_FALSE`), `wraps/{effect-lsp.ts:95,artifact-gate.ts:37-41}`, `kernels/{bible-to-spec,verify}/activities.ts`, `nodes/index.ts` (24/24 real nodes; `nodes/stubs.ts` deleted).
- **Wave 1B (`3bc328f`, `edc1d2f`, `339e4cc`):** `fia-fta-core/src/fia_fta_core/{decision_matrix.py,solvers.py,tensor.py,cli.py}` (`fac_core` direct), `fic-runtime-v2/src/fic_v2/{ab_harness.py,boot_injector.py}` + `docs/FIC_RUNTIME_V2_SPEC.md`, `afmc-v2/src/afmc_v2/verify_compiler.py` + `tools/afmc_live_acp_bench.py` + `docs/AFMC_V2_SPEC.md`.
- **Workstream A (Dynamic Light-Tier):** `$HOME/.local/bin/agy-resolve-model`, `~/.gemini/config/state/agy_resolved_model_tiers.json`, `~/.gemini/config/state/epochseal_config.json` (`"auto:light"`), `antigravity-swe-core/scripts/{temporal_ticket_fsm.py,exact_model_worker_mcp.py,paragon_enforcement_hook.py}` + `hooks.json`, `epochseal-continuity/scripts/{epochseal_continuity_core.py:42,epochseal_checkpoint_runner.py:565}` + `mimocode-memory-core/{host-shim/config.ts:58-100,epoch-memory-cli.ts:1257}` (`0/46` upstream files modified).
- **Checkpoint Hygiene:** `.git/info/exclude` excludes `.codegraph/` and `docs/git_worktree_graph.json` across all 7 repos so `agy-checkpoint status` reports `ok: true, dirtyCount: 0` cleanly.
