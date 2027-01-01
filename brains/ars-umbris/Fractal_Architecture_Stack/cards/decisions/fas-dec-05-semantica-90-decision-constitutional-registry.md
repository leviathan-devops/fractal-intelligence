# FAS-DEC-05 · Semantica 90-Decision Constitutional Registry (+ 23 Ancestor Appendix = 113) (`W5` · Weight `99`)

- **ID:** `FAS-DEC-05`
- **Category:** `Decision`
- **Weight Tier:** `W5`
- **Lifecycle:** `SEALED` Registry (Live Disk Census: **`90`** Fractal decisions = `52 SEALED`, `35 PROVISIONAL`, `3 OVERRIDDEN` across `8` Fractal context graphs; PLUS **`23`** Container-Testing ancestor decisions = `16 SEALED`, `7 PROVISIONAL` across `2` ancestor graphs; combined **`113`**)
- **TLDR:** Authoritative indexed ledger of ALL **90** live Fractal Semantica decisions across **8** isolated context graphs (`fractal-intelligence-core` `24`, `fractal-intelligence-core-failures` `9`, `fasb-fisb-system-brains` `6`, `fasb-fisb-system-brains-failures` `6`, `fractal-intelligence-architecture` `3`, `afmc` `21`, `afmc-failures` `7`, `fate` `14`), plus an explicit **23-decision Container-Testing Ancestor Appendix** (`container-testing` `9`, `container-testing-failures` `14`, combined **`113`**). Documents the exact `lifecycle_state.json` authority rule, all 3 active `OVERRIDES` chains, and why stale `context_graph.json` lifecycle fields must never override `lifecycle_state.json`.
anchor: $FRACTAL_HOME/brains/semantica/fractal-intelligence-core/lifecycle_state.json

## 1. Constitutional Context & Decision Thesis

Brain 4 (`Semantica`) is the **WHY ontology** of the Fractal Stack — answering not just *what* code exists on disk, but *why* each invariant was ratified, *which* alternatives were rejected, and *which* earlier claims were retracted under empirical autopsy. Earlier snapshots counted only `65`/`68` decisions across 5–6 graphs; direct live census across all `8` Fractal graphs plus `2` Container-Testing ancestor graphs on `2026-12-27` verifies **`90` live Fractal decision nodes** (`24 + 9 + 6 + 6 + 3 + 21 + 7 + 14`) and **`23` ancestor nodes** (`9 + 14`), **`113` combined**. Crucially, `lifecycle_state.json` is the **authoritative live state table** (`OVERRIDDEN` lives there), whereas `context_graph.json` retains legacy `properties.lifecycle` values for the 3 superseded records.

```text
┌──────────────────────────────────────────────────────────────────────┐
│  SEMANTICA 8-GRAPH FRACTAL REGISTRY (90 LIVE) + 2 ANCESTOR (23)      │
│  Authoritative State: <graph>/lifecycle_state.json (NOT stale node)  │
├───────────────────────────────────┬────────┬────────┬────────┬───────┤
│ Context Graph                     │ Total  │ SEALED │ PROV.  │ OVER. │
├───────────────────────────────────┼────────┼────────┼────────┼───────┤
│ fractal-intelligence-core         │   24   │   16   │    8   │   0   │
│ fractal-intelligence-core-failures│    9   │    8   │    1   │   0   │
│ fasb-fisb-system-brains           │    6   │    0   │    6   │   0   │
│ fasb-fisb-system-brains-failures  │    6   │    6   │    0   │   0   │
│ fractal-intelligence-architecture │    3   │    1   │    1   │   1   │
│ afmc                              │   21   │   15   │    4   │   2   │
│ afmc-failures                     │    7   │    6   │    1   │   0   │
│ fate                              │   14   │    0   │   14   │   0   │
├───────────────────────────────────┼────────┼────────┼────────┼───────┤
│ FRACTAL STACK TOTAL (8 GRAPHS)    │   90   │   52   │   35   │   3   │
├───────────────────────────────────┼────────┼────────┼────────┼───────┤
│ container-testing (ancestor)      │    9   │    6   │    3   │   0   │
│ container-testing-failures (anc.) │   14   │   10   │    4   │   0   │
├───────────────────────────────────┼────────┼────────┼────────┼───────┤
│ COMBINED TOTAL (10 GRAPHS)        │  113   │   68   │   42   │   3   │
└───────────────────────────────────┴────────┴────────┴────────┴───────┘
```

**Thesis:** Every non-trivial architectural change MUST query `lifecycle_state.json` (never trust memory summaries or `context_graph.json` alone), respect all `52` Fractal `SEALED` invariants (plus `16` ancestor `SEALED` invariants), track the `35` Fractal `PROVISIONAL` items honestly without pretending they are sealed, and obey all `3` active `OVERRIDES` chains.

## 2. Exact Binding Invariants, Complete 90-Decision Fractal Ledger

### A. `fractal-intelligence-core` (`24`: `16 SEALED`, `8 PROVISIONAL`)
| ID | State | Core Constitutional Invariant / Scope | ID | State | Core Constitutional Invariant / Scope |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `4a020890` | `SEALED` | `FIC-DEC-01` Parent-container GPU anchor-first | `a3ed8d4f` | `SEALED` | `FIC-DEC-12` 5-Plane Multi-Brain RSI governance |
| `eff45421` | `SEALED` | `FIC-DEC-02` Multi-force coupled domain logic | `4168ae95` | `PROVISIONAL` | AFMC cross-model bootload language design |
| `2d303614` | `SEALED` | `FIC-DEC-03` Stratified tensors & lookbacks | `f2e90847` | `PROVISIONAL` | Unified JESL v3 + Psychoscript + ACEF + ACTF |
| `219ae0c8` | `SEALED` | `FIC-DEC-04` Zero-regex semantic hooks (`:8090`) | `cbbd2218` | `PROVISIONAL` | `BM-TCA` matcher & `FISB`/`FASB` role split |
| `4ae83780` | `SEALED` | `FIC-DEC-05` Feedback hooks & cognitive fields | `6ac547f9` | `PROVISIONAL` | Mechanical reasoning brain skill & CSA |
| `065eb5a1` | `SEALED` | `FIC-DEC-06` Durable invariant Bayesian weight | `561edef3` | `PROVISIONAL` | `fic-runtime-v2` + `fractal-intel-mcp` FATE check |
| `13ad5e92` | `SEALED` | `FIC-DEC-07` Code integrity & anti-lobotomy | `4e3c0b7d` | `PROVISIONAL` | Foundation libs `0` `TR-05` hardening bar |
| `aa57f9d7` | `SEALED` | `FIC-DEC-08` Swarm hooks, WAL & quota shields | `bf2a20c9` | `PROVISIONAL` | Two-stage blind Stage-7b anti-laundering |
| `459c3082` | `SEALED` | `FIC-DEC-09` Hologram maps & live UI proofs | `db78ef17` | `SEALED` | Zero wall-clock guillotines / `sleepSync` |
| `39268e37` | `SEALED` | `FIC-DEC-10` Bimodal non-hedging & `-Infinity` | `a1238076` | `SEALED` | AST + `:8090` semantic anti-brittle gate |
| `e4987ffb` | `SEALED` | `FIC-DEC-11` Forward trajectory estimation | `392cf31a` | `SEALED` | Truth Gate `DEAD_ISLAND` fix & opt-out |
| `3a92dbac` | `SEALED` | Wave 0–4 forensics & 7 bypass classes audit | `6beb9a8e` | `PROVISIONAL` | `USER GATE UNLOCK`: `Fractal_Architecture_Stack` AU canon, FIC v1.1 mailbox closure & honest Dec 27 Round-2 GFY verdict |

### B. `fractal-intelligence-core-failures` (`9`: `8 SEALED`, `1 PROVISIONAL`)
| ID | State | Failure Postmortem | ID | State | Failure Postmortem |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `2c31b44e` | `SEALED` | `FIC-FAIL-01` Stale local-4B regex slop | `68af4da2` | `SEALED` | `FIC-FAIL-06` 1-worker shatter at `N=8..12` |
| `f156825d` | `SEALED` | `FIC-FAIL-02` 2D dot-product tensor cosplay | `c3455fba` | `SEALED` | `FIC-FAIL-07` 53 ALL-CAPS rules timidity |
| `ed6224d1` | `SEALED` | `FIC-FAIL-03` Uniform lookback cutoff | `83a0f7d6` | `SEALED` | `FIC-FAIL-08` Prose theater & hedging |
| `8a4e6dd5` | `SEALED` | `FIC-FAIL-04` +2 LOC surgical lobotomy | `9153f9b4` | `PROVISIONAL` | 6 files hardcoding pre-dynamic model ID |
| `97021599` | `SEALED` | `FIC-FAIL-05` `exp(-Δep/60)` decay kill | — | — | Dynamic `agy-resolve-model` antidote |

### C. `fasb-fisb-system-brains` (`6 PROVISIONAL`) & `fasb-fisb-system-brains-failures` (`6 SEALED`)
| Brain ID | State | Scope | Failure ID | State | Firewall / Postmortem Scope |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `744962b8` | `PROVISIONAL` | Dual `FASB`+`FISB` atop frozen `FAC` | `5c89c173` | `SEALED` | Atomic JESL bug cards & Stage-0/3 emitters |
| `02ac5345` | `PROVISIONAL` | H1 `:8090` dense batch & half-split | `d532d01f` | `SEALED` | Live output & Pass-2 enrichment (`b9f31c2`) |
| `4f37d8a5` | `PROVISIONAL` | H2 SQLite WAL pragma & swarm ledger | `ef981126` | `SEALED` | Output-Gate Serialization Firewall |
| `7a2424b5` | `PROVISIONAL` | H3–H7 & P1–P3 virtual CoT slicing | `d1540b7c` | `SEALED` | `mpse-card-writing` & `mpse_validator` |
| `99e8f4e2` | `PROVISIONAL` | Pure-JSON JESL + `YAML_FORBIDDEN` | `4c7e9479` | `SEALED` | Pass-2 in-place enrichment validation |
| `7fae2cb0` | `PROVISIONAL` | 4-key Go cycler & HTTP `429` immunity | `8470f841` | `SEALED` | Global PreToolUse/output write gate |

### D. `afmc` (`21`: `15 SEALED`, `2 OVERRIDDEN`, `4 PROVISIONAL`)
| ID | State | Scope / Chain | ID | State | Scope / Chain |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `07e765f9` | `SEALED` | Weight Computer ontology | `7054e0ac` | `SEALED` | `AFMC-LANG-07` `AFMC-BENCH` 99-run |
| `1ed954e4` | `SEALED` | Cross-model MoE/dense vocabulary | `d029da5c` | `OVERRIDDEN` | `AFMC-LANG-08` v1.0.0 (`BY:d07b8cf5`) |
| `6d540a05` | `SEALED` | Multi-target frontier compilation | `55511802` | `SEALED` | `AFMC-GOV-01` `OR-13` / `OR-14` quota |
| `d3b119b6` | `SEALED` | Preventing the Hydrogen Cliff | `4161b180` | `OVERRIDDEN` | `afmc v1.1.1` claim (`BY:aa24d2c8`) |
| `789f9ff4` | `SEALED` | L1 prompt & L2 tool-call budgets | `aa24d2c8` | `SEALED` | Retracts v1.1.1 (`OV->4161b180`) |
| `7d017113` | `SEALED` | Multi-Brain <-> Weight bus | `d07b8cf5` | `SEALED` | Quarantines v1.0.0 (`OV->d029da5c`) |
| `eb9ad3ba` | `SEALED` | `AFMC-LANG-02` EBNF & 12 opcodes | `4701afa9` | `PROVISIONAL` | `afmc-v2` FATE v3.33 verification |
| `b630cd9b` | `SEALED` | `AFMC-LANG-03` 5-stage compiler | `3943176c` | `PROVISIONAL` | `AFMC v3` Dual-Plane Bytecode VM |
| `2125183f` | `SEALED` | `AFMC-LANG-04` Ring-0 `SOCKET_CAGE` | `5b9fb743` | `PROVISIONAL` | `AFMC v3` Phase 2 ISO C++23 target |
| `c77e46f5` | `SEALED` | `AFMC-LANG-05` 7-launcher stack | `39d0c866` | `PROVISIONAL` | Loop Transformer physics alignment |
| `67456db5` | `SEALED` | `AFMC-LANG-06` 3rd-order engines | — | — | 2 `OVERRIDES` edges verified live |

### E. `afmc-failures` (`7`: `6 SEALED`, `1 PROVISIONAL`)
| ID | State | Tier | Empirical Postmortem / Failure Firewall Scope |
| :--- | :--- | :--- | :--- |
| `dd804378` | `SEALED` | `W4` | `AFMC-EP-01`: The Hydrogen Cliff & XML habituation failure (`0/24` non-ISA bootload) |
| `1db95579` | `SEALED` | `W4` | `AFMC-EP-02`: Falsification of backtick visual-contrast fallacy (`ArmF 0/6` vs `ArmG 6/6`) |
| `28573f93` | `SEALED` | `W4` | `AFMC-EP-03`: 6-call lazy-MCP Neon timeout cliff & 2-tier fast-path cure (`42.9% -> 0%`) |
| `36786fb9` | `SEALED` | `W4` | `AFMC-EP-04`: Concurrent `:8090` HTTP 503 hardening, AST comma-import oracle & L2-vs-L1 checksum |
| `6f3b7676` | `SEALED` | `W4` | `AFMC-EP-05`: Self-hosting bootstrap postmortems (`TH-02/OR-14`, swarm stall, conduit `PATH=`) |
| `5017c543` | `PROVISIONAL` | `W5` | Operator challenged `AFMC v2 | PROD READY`; live disk/CLI probes proved 6 non-prod gaps |
| `51a3fa9a` | `SEALED` | `W5` | Mechanically blocking toy unit tests, mock fixtures & theatrical completion claims (`step=68980`) |

### F. `fractal-intelligence-architecture` (`3`: `1 SEALED`, `1 OVERRIDDEN`, `1 PROVISIONAL`)
| ID | State | Scope & Override Chain |
| :--- | :--- | :--- |
| `f5e4c9cb` | `OVERRIDDEN` | Overnight FIA v1.0.1 & FIC v1.1.1 verification claim (`BY:cecb7391`) |
| `cecb7391` | `SEALED` | Retracts overnight claim after Dec-17 autopsy (`OV->f5e4c9cb`) |
| `8ba3f8d2` | `PROVISIONAL` | Frozen `FAC` + `FASB`/`FISB` mandatory gate before promotion |

### G. `fate` (`14`: `14 PROVISIONAL`)
| ID | State | Tier | Scope / Milestone |
| :--- | :--- | :--- | :--- |
| `6fce2e80` | `PROVISIONAL` | `W5` | Dynamic light-tier Helium routing for workers & C1/C2 auditors across monthly releases |
| `e13ddf20` | `PROVISIONAL` | `W5` | Eliminating stubbed container tests, partial-graph false greens & premature deploy claims |
| `524863c6` | `PROVISIONAL` | `W3` | Extending FATE (Locks 1–26) to MiMo-Code & OMP with zero Antigravity dependencies |
| `98726e4f` | `PROVISIONAL` | `W4` | FATE v2.1 Job A/B split, uniform `agy/omp/mimo-fate` CLIs, 4-layer `:8090` verdict |
| `9c372d98` | `PROVISIONAL` | `W5` | Replacing opaque Lock/v633/v634 labels with compiler-grade `SOPK >=80%` clarity |
| `15927876` | `PROVISIONAL` | `W4` | Macro-deterministic blocker fixes & removing wall-clock blindspot in initial 72h fix |
| `ee0e58da` | `PROVISIONAL` | `W5` | FATE v2.2 Stage 1.5 PBT invariant fuzzing, polyglot worker & JESL canonical equality |
| `a7f12b7c` | `PROVISIONAL` | `W4` | Cross-language Python/TS `tree_sha256` `IGNORE_DIRS` parity & mid-gate ripwire WAL invariance |
| `fd816cc2` | `PROVISIONAL` | `W5` | Hardening FATE v2.3 against blind zero-trust audit holes across 5 Fractal/Wave-0 repos |
| `7466c7d4` | `PROVISIONAL` | `W4` | Permanent threat-model boundary & stop condition after 33 consecutive blind audits |
| `454c8b1b` | `PROVISIONAL` | `W5` | Rebuild FATE into v4.0 Fractal Adversarial Dogfooding & Crash-Testing Engine + 12h reaper |
| `1f85ac91` | `PROVISIONAL` | `W4` | FATE v4.2 architecture selection via A/B split & mutual red-team (Path A vs Path B) |
| `338edb7c` | `PROVISIONAL` | `W4` | Live promotion of Hybrid FATE v4.2 across 4 harnesses with `TR-19` & idle watchdogs |
| `e5059b40` | `PROVISIONAL` | `W4` | FATE v4.4 pre-unlock checkpointing, v2.2 parity, Semantica cleanup & Round-5 unlock lock |

## 3. Container-Testing Ancestor Appendix (`23`: `16 SEALED`, `7 PROVISIONAL`)

Preserved separately from the `90` Fractal Stack decisions because `container-testing` and `container-testing-failures` are the **direct pre-FATE ancestor lineage** that birthed HMAC ledgers, `tree_sha256` FSM gates, and Lock 20:

### `container-testing` (`9`: `6 SEALED`, `3 PROVISIONAL`)
| ID | State | Tier | Ancestor Scope |
| :--- | :--- | :--- | :--- |
| `36d7a02a` | `SEALED` | `W5` | 5-layer zero-hijack `bwrap` architecture & anti-castration boundary |
| `b830ec69` | `SEALED` | `W5` | CT v3.0 five mechanical locks eliminating historical F1–F6 blind spots |
| `49b2dd4a` | `SEALED` | `W5` | Monotonic `tree_sha256` Release-Gate FSM & dual-Hydrogen control plane |
| `d011970b` | `SEALED` | `W5` | CT v3.1 tamper-proof Locks 6–10, HMAC ledger & Goal-Closure Stop gate |
| `d73fe2e7` | `SEALED` | `W5` | CLI `>8 KB` stdout flush guarantee for large multi-file plugins |
| `d22d5b5b` | `SEALED` | `W5` | Operator-approved Tamper-Proof Goal Closure Law & CT v3.1 rollout |
| `5bb81eec` | `PROVISIONAL` | `W5` | `BWRAP_VERIFICATION_PARAGON_IMAGE_SUBAGENT_FIREWALL` contract |
| `b6765031` | `PROVISIONAL` | `W4` | CT v3.4 Locks 17–19 plug-and-play & live host firewall coexistence |
| `e5bebd2e` | `PROVISIONAL` | `W3` | Lock 20 v2 Reject-Only Theatricality Audit Gate (`TR-01..TR-16` + `:8090`) |

### `container-testing-failures` (`14`: `10 SEALED`, `4 PROVISIONAL`)
| ID | State | Tier | Failure Reasoning / Mechanism / Firewall |
| :--- | :--- | :--- | :--- |
| `6032054c` | `SEALED` | `W5` | `CT-FAIL-01A` Reasoning: honor-system stamps & `setup_exec` fabrication |
| `d56075ae` | `SEALED` | `W5` | `CT-FAIL-01B` Mechanism: unsigned ledger missed 5/8 orphans & faked SQLite |
| `d41e03e4` | `SEALED` | `W5` | `CT-FAIL-01C` Firewall: HMAC ledger & Locks 6–9 reachability/anti-probe |
| `22f0d359` | `SEALED` | `W5` | `CT-FAIL-02A` Reasoning: pre-deploy `PHASE_Z` allowed premature complete |
| `5aa03252` | `SEALED` | `W5` | `CT-FAIL-02B` Mechanism: missing `PHASE_Z2_LIVE_HOST_VERIFIED` Stop gate |
| `b86e34d4` | `SEALED` | `W5` | `CT-FAIL-02C` Firewall: Stop-gated `PHASE_Z2` + 150-turn stress fixture |
| `f3e97030` | `SEALED` | `W5` | `CT-FAIL-03A` Reasoning: historical v2.0/v2.1 F1–F6 false-green blind spots |
| `9d17a9b5` | `SEALED` | `W5` | `CT-FAIL-03B` Mechanism: Bug #49 silent degrades, zombies & collisions |
| `51bbda38` | `SEALED` | `W5` | `CT-FAIL-03C` Firewall: immutable Locks 1–5 + `/proc` zombie reaper |
| `3fca6a3e` | `SEALED` | `W5` | `FAILURE-CT-07`: `cli.mjs` `>8 KB` stdout truncation on 130-file plugin |
| `9cbd64e7` | `PROVISIONAL` | `W3` | Live L7 hot-seat firewall collision, shell-smuggling & ancestor-PID match |
| `7c574376` | `PROVISIONAL` | `W5` | `/goal` overnight lobotomy (`0f25e4c`) & bypassed Stop/Lock-20/git-hook gates |
| `978c49a3` | `PROVISIONAL` | `W3` | FATE Rounds 19–33 unbounded CTF red-team derailment postmortem |
| `326ff21e` | `PROVISIONAL` | `W3` | Round-4 GFY self-audit failure (`verify_phase_b_receipt`, `TR-19 [:16]`, `IGNORE_DIRS`) |

## 4. Why Rejected Paths Fail (`impulse_root`) & Override Protocol

Deleting superseded decisions or leaving them unflagged in prose causes **constitutional amnesia**:
1. **Zombie Resurgence:** Future sessions grep `AFMC v1.0.0` (`d029da5c`) and cite a quarantined toolchain unless `OVERRIDES` (`d07b8cf5`) blocks it mechanically.
2. **Graph-vs-State Split:** Reading only `context_graph.json` misses the 3 `OVERRIDDEN` transitions inside `lifecycle_state.json` (`d029da5c`, `4161b180`, `f5e4c9cb`).
3. **Premature Sealing:** All `14` `fate` decisions and all `6` `fasb-fisb-system-brains` decisions stay deliberately `PROVISIONAL` until live Phase 5/6A/6B `RELEASE_GATE_UNLOCKED` receipts land (`FAS-DEC-08`).

## 5. Verification Command & Provenance

```bash
python3 -c '
import json, pathlib
base = pathlib.Path("$FRACTAL_HOME/brains/semantica")
frac = ["fractal-intelligence-core","fractal-intelligence-core-failures","fasb-fisb-system-brains","fasb-fisb-system-brains-failures","fractal-intelligence-architecture","afmc","afmc-failures","fate"]
anc = ["container-testing","container-testing-failures"]
for label, gs in [("FRACTAL", frac), ("ANCESTOR", anc)]:
  tot, sc = 0, {}
  for g in gs:
    ls = json.loads((base/g/"lifecycle_state.json").read_text())["decisions"]
    tot += len(ls)
    for v in ls.values(): sc[v["lifecycle"]] = sc.get(v["lifecycle"],0)+1
  print(label, tot, sc)
'
```

- **Related Systems:** [[fas-sys-17-five-plane-multibrain-cognitive-runtime]], [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]]
- **Related Episodes:** [[fas-ep-01-dec17-overnight-theater-quarantine-autopsy]], [[fas-ep-04-hydrogen-hardcoding-eight-recurrence-war]], [[fas-ep-07-operator-scale-hardening-wal-batch-cot-cliffs]]
- **Related Decisions & Sources:** [[fas-dec-01-dual-proactive-reactive-brain-split]], [[fas-dec-04-afmc-v3-dual-plane-vm-and-iso-cpp23-phase2]], [[fas-dec-06-non-cloning-five-plane-memory-boundaries]], [[fas-dec-08-honest-spec-vs-code-drift-and-closure-roadmap]], [[src-fas-12-semantica-90-decisions-and-dec27-receipts]]
