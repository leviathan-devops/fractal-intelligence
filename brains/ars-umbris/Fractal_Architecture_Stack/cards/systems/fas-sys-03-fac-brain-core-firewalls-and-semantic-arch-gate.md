# FAS-SYS-03 · `@fac/brain-core` Firewalls & 70/30 Semantic Arch Gate (`W5` · Weight `99`)

- **ID:** `FAS-SYS-03`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `fractal-architecture-core` (`HEAD: 0be1d62`, path: `brain-core/src/`)
- **Status:** `prod_verified`
- **TLDR:** Enforcement layer of `@fac/brain-core` combining three mechanical chokepoints against YAML/schema corruption (`jesl_output_gate.ts`, `915 L`), a 70/30 hybrid AST + System One `:8090` architectural brittleness gate (`ast_arch_extractor.ts` `1,228 L` + `semantic_arch_gate.ts` `487 L` + `arch_brittle_design_gate.jesl.json`), and a batched Stage-1 `:8090` SOPK pre-filter (`stage1_sopk_filter.ts`, `443 L`). Converts verified architectural slop directly into `-Infinity` `DecisionMatrix` vetoes (`ARCH_BRITTLE_DESIGN_VETO` / `SYSTEMONE_GATE_UNAVAILABLE`).
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/semantic_arch_gate.ts

## 1. Architectural Purpose & Mental Model
Regexes cannot distinguish a legitimate retry timer from a wall-clock stream guillotine, or a wire-format JSON regex from an illegal semantic-intent regex. Conversely, sending an entire 200-file repository blindly to an LLM wastes latency and introduces hallucinated false positives. `@fac/brain-core` resolves this with a **70% deterministic AST / 30% calibrated `:8090` JESL judge** funnel, paired with an unbypassable **3-chokepoint zero-YAML output firewall**.

```text
  STAGE A: 70% DETERMINISTIC STRUCTURAL EXTRACTION (ast_arch_extractor.ts)
    TS Compiler API + batched Python ast -> 4 candidate classes + clones
    + auditHardCopiedFacPackages (symlink parity) + --anti-lobotomy-stdin
                                    |
                          (exact AST candidates; 0 = sanity probe)
                                    v
  STAGE B: 30% CALIBRATED :8090 JESL JUDGE (semantic_arch_gate.ts)
    arch_brittle_design_gate.jesl.json (4 string Qs wrapped as choice)
    P(brittle) >= 0.65  => ARCH_BRITTLE_DESIGN_VETO (-Infinity)
    0.35 <= P < 0.65    => WARNING (escalate / inspect)
    :8090 unreachable   => SYSTEMONE_GATE_UNAVAILABLE (fail-closed!)
                                    |
                                    v
  STAGE C: 3-CHOKEPOINT OUTPUT FIREWALL (jesl_output_gate.ts, 915 L)
    [1] emitValidatedJeslBugPair         (Pass-1 atomic tmp+renameSync)
    [2] updateValidatedJeslBugPairPass2  (bounded PASS2_FCP_START..END)
    [3] verifyOutputBundleBeforeExit     (disk JSON<->MD parity + 0 YAML)
```

Every emitted bug card is split cleanly into two pure artifacts: a lean RFC 8259 `.jesl.json` (`AtomicJeslBugCard.v2`) for machines and a dense YAML-free `.md` companion for humans. Every semantic filter decision (`stage1_sopk_filter.ts`, `semantic_arch_gate.ts`) runs through `:8090` with typed `choice` probabilities — never ad-hoc keyword lists.

## 2. Exact Module Map, Contracts & Thresholds

### Verified Module Inventory (`brain-core/src/` & `brain-core/cards/`)
| File | Lines | Core Mechanism & Verified Thresholds |
| :--- | :--- | :--- |
| `jesl_output_gate.ts` | `915 L` | `assertNoYamlWrite` (`:207`), atomic `tmp+renameSync`, `AtomicJeslBugCard.v2` (`notes` `24..1600` chars, `tier:1` `38` allowlisted node kinds + Kahn DAG cycle check), `assertJsonMdFactParity` (`:593`), bounded `PASS2_FCP_START..END` (`:31,540-583`), 3 chokepoints (`:636`, `:657`, `:772`) |
| `ast_arch_extractor.ts` | `1,228 L` | TS Compiler API + batched Python `ast`; 4 candidate classes (`wallclock_stream_timer`, `sync_sleep_or_busy_poll`, `stdout_or_xml_scrape`, `regex_as_intelligence`, `:19-22`); 4-gram Jaccard `SIBLING_CLONE_RATIO = 0.75` (`:16`) for `>= 150`-token functions; fail-closed `auditHardCopiedFacPackages` (`cbbe4f4`, `:8`); `--anti-lobotomy-stdin` TS CLI |
| `semantic_arch_gate.ts` | `487 L` | Evaluates candidates against `:8090` by wrapping the `4` plain string questions + card-level `"choices"` from `arch_brittle_design_gate.jesl.json` into `type: "choice"` requests; `cleanlinessScore = 1 - effectiveMaxBrittle` (`:382-383`) so `P(brittle) >= 0.65 <=> cleanlinessScore <= 0.35 => HARD_DENY (-Infinity)`; `0.35..0.65 => WARNING`; 0-candidate sanity probe; emits `ARCH_BRITTLE_DESIGN_VETO` (`:417-418`) or `SYSTEMONE_GATE_UNAVAILABLE` |
| `stage1_sopk_filter.ts` | `443 L` | Pre-filters shard specs (`M_spec` `2,800`-char digest) via `:8090` `type:"choice"` (`0.65` red-flag / `0.35` warn); `4.5s` connect/fast & `20s` batch timeouts; `concurrency = 2`; `5x` retry with adaptive half-batch splitting on timeout/5xx |
| `brain-core/cards/arch_brittle_design_gate.jesl.json` | card | Lean RFC 8259 JESL judge card holding `4` plain string questions + card-level `"choices": ["A_BRITTLE_ANTI_PATTERN", "B_BENIGN_VALID_CODE"]` (no per-question `"type": "choice"` objects in the JSON itself; `semantic_arch_gate.ts` wraps them into `:8090` `type: "choice"` requests) |

### Three Chokepoints of `jesl_output_gate.ts`
1. **Chokepoint 1 — `emitValidatedJeslBugPair` (`:636`):** Rejects any YAML frontmatter (`assertNoYamlWrite`), validates `AtomicJeslBugCard.v2` schema (`notes` length `24..1600`, `tier:1` allowlist of `38` node kinds, acyclic Kahn DAG check), asserts JSON-to-MD factual parity (`assertJsonMdFactParity`), and writes both files via atomic `tmp + renameSync` so partial crashes never leave corrupt JSON.
2. **Chokepoint 2 — `updateValidatedJeslBugPairPass2` (`:657`):** Enriches companion `.md` strictly inside a single bounded `<!-- PASS2_FCP_START --> ... <!-- PASS2_FCP_END -->` footer block (`:31,571-583`), failing closed on missing or duplicate markers before delegating back through Chokepoint 1.
3. **Chokepoint 3 — `verifyOutputBundleBeforeExit` (`:772`):** Final pre-exit sweep over the entire output directory checking every `.jesl.json` <-> `.md` pair exists, carries zero YAML, passes fact parity (`:880`), and contains no orphaned `.jesl.md` mashups.

### `ast_arch_extractor.ts` Four Candidate Classes (`:19-22`)
| Candidate Class | Lines Extracted | Structural Pattern Flagged (Zero Regex Intent) |
| :--- | :--- | :--- |
| `wallclock_stream_timer` | TS `:441`, Py `:691` | Fixed wall-clock timeout/abort wrapper guarding an active stream or subprocess loop |
| `sync_sleep_or_busy_poll` | TS `:412,428`, Py `:658,671` | `Bun.sleepSync`, `Atomics.wait`, `time.sleep` inside async paths, or busy-poll spin loops |
| `stdout_or_xml_scrape` | TS `:453,474,486,494`, Py `:710,751` | `parseLooseJson` brace-depth scrapers or XML/regex extraction over typed JSON/NDJSON stdout |
| `regex_as_intelligence` | TS `:502`, Py `:725` | Semantic/intent classification via keyword regex sets instead of `:8090` JESL judge cards |

### `SemanticArchGate` Decision Lattice (`semantic_arch_gate.ts:382-418`)
| `:8090` Max Brittle Probability $P$ | `cleanlinessScore` ($1-P$) | Gate Verdict | `DecisionMatrix` Mapping |
| :--- | :--- | :--- | :--- |
| $P \ge 0.65$ | $\le 0.35$ | `ARCH_BRITTLE_DESIGN_VETO` | `HARD_DENY` (`-Infinity`) |
| $0.35 \le P < 0.65$ | $0.35 < s \le 0.65$ | `WARNING` | Flagged for manual / ACP escalation |
| $P < 0.35$ (with live sanity probe) | $> 0.65$ | `CLEAN` | Finite score admitted |
| `:8090` unreachable / timeout / 5xx | `null` (`validMask=false`) | `SYSTEMONE_GATE_UNAVAILABLE` | Fail-closed veto (zero silent pass) |

### Adaptive `:8090` Batching (`stage1_sopk_filter.ts`)
Under operator-scale repositories (`244+` files), naive single-shot `:8090` requests time out and drop shards. `stage1_sopk_filter.ts` bounds each file into a `2,800`-char `M_spec` digest, runs `concurrency = 2` async workers with `4.5s`/`20s` timeouts, retries up to `5x`, and adaptively bisects any batch that fails or times out so transient load splits into smaller succeeding requests instead of triggering silent blind passes.

## 3. Why Base Weights / Naive Designs Fail Here (`impulse_root`)
- **Obsidian YAML Frontmatter & `.jesl.md` Hybrids:** LLMs default to emitting YAML headers in Markdown and embedding raw JSON inside Markdown fences. Five cascading infections ensued (broken parsers, silent fact drift between prose and schema, corrupt partial writes). Pure `.jesl.json` + pure `.md` + 3 atomic chokepoints make invalid bundles physically un-emittable.
- **Pure-Regex Arch Auditing:** Regexes flag legitimate `setTimeout` retry backoffs as wall-clock guillotines and miss clever alias imports (`const slp = Bun.sleepSync`). Pairing real TS Compiler / Python `ast` extraction with `:8090` semantic adjudication cuts both false positives and blind spots.
- **0-Candidate Silent Green:** Without a sanity probe when `candidates.length === 0`, a dead `:8090` endpoint looks indistinguishable from a spotless repository. Running the sanity probe guarantees `SYSTEMONE_GATE_UNAVAILABLE` fires fail-closed even on clean repos.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Open Defects / Drifts
1. **Blueprint-vs-Code Parameter Drifts (Honest Register):**
   - Early blueprint prose refers to `@fractal/brain-core` instead of the live `@fac/brain-core`.
   - Early diagram labels show `>80%` sibling clone similarity; live `ast_arch_extractor.ts:16` enforces `SIBLING_CLONE_RATIO = 0.75` (`75%` 4-gram Jaccard for `>= 150`-token functions).
   - Early blueprint text mentions `3` questions in `arch_brittle_design_gate.jesl.json`; live card holds `4` plain string questions + card-level `"choices": ["A_BRITTLE_ANTI_PATTERN", "B_BENIGN_VALID_CODE"]`, wrapped into `type: "choice"` requests to `:8090` by `semantic_arch_gate.ts`.
2. **Downstream Wiring Asymmetry:** Inside `@fac/brain-core`, `semantic_arch_gate.ts:382-383` cleanly maps `P(brittle) >= 0.65` to `HARD_DENY (-Infinity)`. Downstream in `fasb-cli/src/stage3_fcp_engine.ts:325`, `hardVetoes.add(bug.hardVetoCode)` **does** run unconditionally for every verified bug, adding `"SCHEMA_MISMATCH"` from `detectors/jesl_mpse_semantic_judge.ts:95,122` — so `hardVetoes` is non-empty, just recorded under generic `"SCHEMA_MISMATCH"` rather than a dedicated `"ARCH_BRITTLE_DESIGN_VETO"` token (which `:354-359` adds only to `namedVetoes`; compare `E2E_DOGFOOD_PROOF_MISSING` at `:315-317` which explicitly pushes `"EXERCISED_EMPTY"`). See `FAS-SYS-04`.
3. **Clone Token Floor:** Functions shorter than `150` AST tokens are excluded from 4-gram Jaccard clone detection to avoid noise on trivial getters/mappers; deliberate copy-paste of small 20-line guards slips beneath this floor.
4. **External Dependency on `:8090`:** Both `semantic_arch_gate.ts` and `stage1_sopk_filter.ts` are intentionally fail-closed when `:8090` is unreachable (`SYSTEMONE_GATE_UNAVAILABLE`). Do not add silent regex fallback ladders — fix the `:8090` daemon instead.
5. **`auditHardCopiedFacPackages` Blindness Outside `node_modules/@fac/*`:** The symlink check (`cbbe4f4`) guarantees `@fac/*` packages inside `node_modules` are symlinks, not copied folders, but does not detect manually vendored copies placed inside `src/vendor/` with renamed imports (rely on Jaccard clone scan for those).

## 5. Cross-System Coupling & Integration Table
| Consumer System | Firewall / Gate Used | Downstream Effect |
| :--- | :--- | :--- |
| `@fac/core` `DecisionMatrix` (`FAS-SYS-01`) | `semantic_arch_gate.ts` cleanliness score `<= 0.35` | Maps directly to `-Infinity` (`ARCH_BRITTLE_DESIGN_VETO`) |
| `fasb-cli@fa9d16e` (`FAS-SYS-04`) | `ast_arch_extractor.ts`, `stage1_sopk_filter.ts`, `semantic_arch_gate.ts`, `jesl_output_gate.ts` | Stage-0 clone/hard-copy scan, Stage-1 SOPK, Stage-2 arch gate, dual output |
| `fisb-cli@ecc56b5` (`FAS-SYS-05`) | `jesl_output_gate.ts`, `stage1_sopk_filter.ts` | Dual derailment cards & zero-YAML enforcement |
| `fac-py` `anti_lobotomy.py` (`FAS-SYS-01`) | `ast_arch_extractor.ts --anti-lobotomy-stdin` | Python delegates TS/JS AST integrity checks to authoritative TS Compiler |
| `fractal-intel-mcp@7cfbe31` (`FAS-SYS-06`) | Shares `YAML_FORBIDDEN` invariant (`@fac/core` + `output_firewall.ts`) | Blocks YAML emission on MCP response envelopes too |

## 6. Operational Commands & Mechanical Verification Gates
```bash
# Run TS anti-lobotomy extractor directly over stdin (matches fac-py bridge)
bun run $FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/ast_arch_extractor.ts --anti-lobotomy-stdin < sample.ts

# Probe :8090 System One health (required for fail-closed semantic_arch_gate.ts)
curl -sf http://127.0.0.1:8090/health

# Verify 4-question JESL judge card is pure RFC 8259 JSON with zero YAML
python3 -c 'import json; d=json.load(open("$FRACTAL_HOME/packages/fractal-architecture-core/brain-core/cards/arch_brittle_design_gate.jesl.json")); print(len(d.get("questions", [])), sorted(d.keys()))'
```
Acceptance criteria: `verifyOutputBundleBeforeExit` passes with `0` YAML hits, `100%` JSON<->MD parity, unique `PASS2_FCP_START..END` block, `auditHardCopiedFacPackages` reports `0` hard copies, and stopping `:8090` triggers `SYSTEMONE_GATE_UNAVAILABLE` (fail-closed negative control).

## 7. Failure Counterexamples, Provenance & Graph Links
- **Classic Failure:** A worker writes a `.md` card with `---\nid: ...\n---` YAML frontmatter or edits a Pass-2 summary outside `PASS2_FCP_START..END`, breaking automated parity checks. Secondary failure: copying `@fac/core` into a repo's `node_modules/` instead of symlinking it, masking stale validation code until `auditHardCopiedFacPackages` (`cbbe4f4`) aborts the run.
- **Provenance:** Dec 27 Round-2 GFY forensic extraction (`fractal-architecture-core@0be1d62`); exact line numbers live-verified across `jesl_output_gate.ts`, `ast_arch_extractor.ts`, `semantic_arch_gate.ts`, and `stage1_sopk_filter.ts`.
- **Related Cards:** [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-02-fac-brain-core-event-driven-substrate]], [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-sys-05-fisb-v22-proactive-cognitive-system-brain]], [[fas-sys-16-paragon-truth-gate-v11-and-systemone-sopk-v3]], [[fas-ax-13-zero-yaml-pure-json-md-dual-card-law]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]], [[fas-ax-16-zero-regex-intelligence-and-dynamic-model-discovery-law]], [[fas-ep-02-yaml-cancer-and-jesl-md-mashup-purge]], [[src-fas-04-fac-brain-core-event-driven]].
