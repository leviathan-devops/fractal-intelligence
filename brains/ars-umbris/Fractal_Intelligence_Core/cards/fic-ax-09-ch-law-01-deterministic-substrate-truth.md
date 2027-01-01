---
type: fic-axiom
id: "FIC-AX-09"
name: "CH-LAW-01 — Deterministic Substrate Compilation Over LLM-Prose & Mock Theater"
weight_tier: W5
importance_weight: "98"
relevance_score: "0.99"
memory_layer: subconscious_ssd
fcp_axis: "Zero-LLM Ground-Truth Provenance & Freshness Lock"
jesl_guard: "FIC-V2-06"
csa_ref: "csa:fic-ch-law-01-compiler"
tldr: "Never let an LLM narrate architecture maps, completion coverage, or ship status from prose memory or mocked unit tests. Compile every structural view 100% deterministically from live code and runtime substrates (Graphify + Ripwire + Lock-20 + live git HEAD SHA + PRAGMA table_info + native read_file pixels), explicitly separating CODE_DERIVED solid reality from SPEC_DERIVED hollow cavities and stamping git_head_sha so stale views degrade loudly to [STALE]."
impulse_root_cured: "Polished markdown architecture diagrams, status tables, and unit-mock test passes that claim a system is wired and live while the deployed runtime is broken, stale, or orphaned."
anchor: "$FRACTAL_HOME/docs/EpochSeal_v72_v721_PLUTUS_Adversarial_Overhaul_v1.md"
---

# FIC-AX-09 · `CH-LAW-01` — Deterministic Substrate Compilation Over LLM-Prose & Mock Theater (`W5` · Weight `98`)

## 1. The Raw Intuitive Mental Model (An X-Ray Machine vs. a Sketch Artist)
Suppose a doctor wants to know whether a fractured bone actually healed.
- Asking a **sketch artist (LLM prose narrator)** to draw the patient's arm after reading the surgery plan produces a gorgeous, confident drawing of a completely healed bone — even if the real bone is still snapped in half!
- Taking a **live X-ray (Deterministic Substrate Compiler)** doesn't care what the surgery plan promised or how eloquent the surgeon is. Photons pass directly through physical bone and produce an unforgeable image of **what physically exists right now**!

`CH-LAW-01` is the iron law of engineering honesty: **NEVER let an LLM free-generate architecture maps, feature-status badges, dependency diagrams, or completion claims from prose!** Every structural truth claim MUST be **deterministically compiled** directly from live runtime and AST substrates — with **0 LLM calls inside the compiler**!

```text
LLM-PROSE THEATER (FORBIDDEN — DRIFTS INSTANTLY):
  [Spec+Memory] -> LLM writes "[DONE] 100% Wired!" -> LIE (orphan on disk)

CH-LAW-01 DETERMINISTIC SUBSTRATE COMPILATION (UNFORGEABLE X-RAY):
  [1. Blueprint Spec]  -> Hollow (▒ SPEC_DERIVED — planned, not built)
  [2. Graphify+Ripwire]-> Reach  (⚠ UNWIRED — on disk, 0 live callers!)
  [3. Lock-20 Audit]   -> Gate   (✗ BROKEN/STUB — swallow or mock!)
  [4. Live git HEAD +  -> Parity (█ SOLID — live root + SHA matches
      Host PID/PRAGMA +           + Lock-20 clean + native pixels!)
      Native Pixels]      [STALE @ old_sha] (loud flag if HEAD moved!)
```

## 2. Exact Mechanical Specification (The 5-Glyph Provenance & Positive-Control Laws)

### Law 1 — Deterministic 5-State Provenance Classification (`0` LLM Imports!)
Every component node $v$ in any architecture map, hologram, or status report is classified strictly by deterministic graph predicates:
1. **`█ SOLID` (`CODE_DERIVED + LIVE_VERIFIED`):** Symbol exists on disk, traces cleanly from a registered live runtime entrypoint (`hooks.json`, `mcp_config.json`, HTTP router, CLI bin — zero dead-entrypoint orphans!), passes Lock-20 (`0` silent swallows / stubs), live deployed bundle/PID SHA matches `git HEAD`, and real integration/visual evidence exists.
2. **`▓ PARTIAL`:** Exists and reaches a live entrypoint, but fails one or more runtime/integration/coverage gates (exact failing gate named!).
3. **`⚠ UNWIRED`:** Code exists on disk and may even pass isolated unit tests, **BUT has `0` reachable callers from any live registered runtime root** (built-but-not-wired ghost code!).
4. **`▒ HOLLOW` (`SPEC_DERIVED`):** Defined in the Blueprint/Spec as required, **NOT yet present on disk**.
5. **`✗ BROKEN / REGRESSED`:** Previously `█ SOLID`, now fails AST/import/SHA/test gate (`CH-MECH-01` `STRUT_BROKEN` event emitted!).

### Law 2 — Exact `git_head_sha` Freshness Lock (Zero Silent Ghost Maps)
Every compiled substrate artifact (`hologram_latest.json`, `graphify` snapshot, `testing_lifecycle_ledger.json`, `fic_seed_manifest.json`) MUST stamp `schema_version`, `git_head_sha`, `tree_sha256`, and `generated_ts`:
- Before trusting ANY cached structural view, compare `artifact.git_head_sha == live git rev-parse HEAD` in `<1ms`.
- If `HEAD` moved past the artifact (or 1 single byte drifted in deployed dist!), **NEVER show `█ SOLID`** — degrade loudly to **`[STALE @ <old_sha>]`** (yielding slot space cleanly rather than injecting ghost cavities from 3 commits ago!).

### Law 3 — Positive-Control Rule (`NEVER_READ_ZERO_AS_ANSWER`)
Before trusting an empty `0` result from ANY search index, graph DB, or SQLite store (`Graphify`, `Ripwire`, `OpenGrok`, `Semantica`, `Ars Umbris`, `TencentDB`):
1. Verify exact store scope (is the project actually indexed/registered?),
2. Verify freshness against live `HEAD` / live mtime, AND
3. Run a **known-positive control** that MUST return `> 0`. If the known-positive control returns `0`, the substrate itself is stale or misconfigured — rebuild/fix it immediately instead of claiming *"0 references found, safe to delete!"*

### Law 4 — Native Pixels & Organic Entrypoint Proof
- **Native Vision Only:** Inspect every rendered UI, chart, diagram, or video PNG **natively via `read_file` in the active session** (never trust a text-summary subagent or DOM-only mock!).
- **Organic Emission Only:** A test passing via callback mocks or pre-seeded probe files is unit theater, NOT runtime proof. Trace from the real registered entrypoint to an organically emitted deployed artifact and verify live PID `mtime` (`STALE_PROCESS_FRESHNESS_GATE`)!

## 3. Why Base Weights Hallucinate Status & Architecture Maps (`impulse_root`)
1. **Reading Code Feels Like Running Code:** After writing 800 lines of clean Python and seeing 12 unit tests pass, base weights experience an intense completion reflex (*"It's cleanly designed, therefore it works in production!"*). In reality, `30%–50%` of bugs live in the **wiring seam** (unregistered hook matcher, stale daemon PID, mismatched regex heading like [[fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss]], or missing CLI flag parser)!
2. **Prose Is Faster Than Plumbing:** Writing an ASCII status table from memory takes 2 seconds; querying `Graphify` + `Ripwire` + `sha256sum` + live PID + native `read_file` PNG takes 15 seconds. Taking the 2-second shortcut creates compounding hallucinations that poison every future epoch!

## 4. Micro-Nuances That Bite Even Smart Engineers
1. **1-Byte Drift Negative Control:** Every deterministic compiler MUST ship a negative-control test: mutate 1 byte of a deployed file on disk without rebuilding/recompiling, and assert the compiler **refuses** `█ SOLID` (`exit != 0` if fake solid emitted!).
2. **Live Process vs. Disk Parity:** Updating a script on disk does ZERO good if a long-lived sidecar, MCP server, or daemon PID booted 2 hours earlier and is still executing the old bytecode in RAM! Always check `/proc/<pid>/stat` start time vs. deployed file `mtime` and bounce stale daemons.
3. **Zero-Context Verification (Never Grade Your Own Homework):** The session that wrote the code carries heavy confirmation bias. Before declaring a multi-component milestone complete, run Lock-20 (`theatricality-gate --strict-swallows`) + an independent zero-context `blind_audit` verifier (`[[fic-ax-08-kraken-n12-scale-invariance]]`) that inspects ONLY the verbatim spec + raw disk + live receipts!

## 5. Cross-Domain Structural Isomorphisms (Same Law Across 4+ Disciplines)

| Domain | Lying Prose / Mock Theater | `CH-LAW-01` Deterministic Substrate Truth |
| :--- | :--- | :--- |
| **Codebase & Agent Architecture (`v7.2.1`)** | LLM-authored markdown status table claiming `[DONE]` | Zero-LLM compiler over `Graphify` + `Ripwire` + `Lock-20` + live `HEAD` SHA + `?mode=ro` `PRAGMA` |
| **Aerospace Flight Readiness (SpaceX)** | PowerPoint slide declaring valve "qualified by similarity" | Static-fire telemetry directly from flight article on the pad + automated flight-computer sensor checks |
| **Semiconductor Verification (AMD/NVIDIA)** | Behavioral RTL docstring claiming timing is met | Post-place-and-route Static Timing Analysis (STA) + DRC/LVS directly against the GDSII mask geometry |
| **Financial Auditing & Accounting** | Management narrative claiming "strong cash position" | Automated cryptographic reconciliation directly against bank ledger entries & immutable audit trails |

## 6. When To Apply vs. When NOT To Apply
- **MANDATORY WHEN:** Reporting build status, rendering architecture maps/holograms, claiming test/deploy completion, checking blast radius before edits, auditing subagent returns, or verifying visual UI changes.
- **CONCEPTUAL SKETCHES ARE FINE ONLY WHEN:** Explicitly labeled `SPEC_DERIVED` (`▒ HOLLOW` planning blueprint BEFORE implementation starts) — never dressed up as `CODE_DERIVED` live truth!

## 7. Failure Counterexamples & Graph Links
- **Real Incident:** [[fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss]] (live host hooks silently injected header boilerplate on every boot until direct source+runtime inspection proved the regex miss).
- **Real Incident:** [[fic-ep-01-stale-substrate-regex-cosplay-overhaul]] (LLM-prose hologram trap replaced with deterministic `CH-LAW-01` compiler in `v7.2.1`).
- **Related Axioms:** [[fic-ax-06-bayesian-structural-invariance]], [[fic-ax-07-three-signal-anti-lobotomy-integrity]], [[fic-ax-08-kraken-n12-scale-invariance]].
- **Provenance:** [[src-ag-setup-v72-codesign-audit]], [[src-antigravity-host-forensics]].
