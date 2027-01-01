# FAS-AX-16 · Zero-Regex Intelligence & Dynamic Model Discovery Law (`W5` · Weight `100`)

- **ID:** `FAS-AX-16`
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** Constitutional Law fusing two non-negotiable rules: (1) `FIC-AX-04` **Zero Regex as Intelligence** — reserving regex strictly for deterministic wire-format syntax (`WIRE_*`: JSON, SHAs, paths, exact dotfiles) while routing ALL semantic/intent classification to batched live `:8090` `gemini-decision-2` (`262K` ctx, `1,000` Qs/call, `~250ms`) under 5-Plane `SOPK v3` simplex math (`|p_t+p_f+p_u-1|<=1e-4`, `C_min>=0.45`, `compose_weakest` `min()`); and (2) **Dynamic Model Tier Discovery** — resolving light/medium tiers via `agy-resolve-model get light <effort>`, banning hardcoded `gemini-4-hydrogen-*`/static `gemini-helium-*` codenames (`TR-18`, failing closed with `AGY_MODEL_TIER_UNRESOLVED`), plus permanently banning `flash_lite` and pre-Gemini-4 `1.*..3.5`.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/semantic_arch_gate.ts

## 1. Raw Intuitive Mental Model (A Calibrated Instrument vs. Keyword Duct Tape & Hardcoded Phone Numbers)
Two classic shortcuts destroy agentic platforms silently over time:
- **Keyword Duct Tape (`Regex-as-Intelligence`):** Writing `/(delete|drop|hack|bypass|brittle|slop)/i` to detect shell mutation, architectural drift, or intent fails **both ways** at once — trivially bypassed by synonyms (*"unlink"*, *"truncate"*, *"evade"*) and endlessly false-positiving on benign documentation strings containing those words!
- **Hardcoded Model Phone Numbers:** Scattering literal strings like `gemini-4-hydrogen-high` or `gemini-helium-medium` across 14 scripts caused **8 separate outage recurrences** (`[[fas-ep-04-hydrogen-hardcoding-eight-recurrence-war]]`) the instant model rosters rotated!
- **`FAS-AX-16` Twin Law:** Keep regex strictly in the **`WIRE_*` syntactic cage** (exact JSON, SHA-256 hex, file paths, dotfiles). Route **every** semantic decision through batched live `:8090` `gemini-decision-2` with calibrated simplex math and weakest-clause `min()` composition. And resolve every model tier dynamically through `agy-resolve-model` — failing closed (`AGY_MODEL_TIER_UNRESOLVED`) rather than guessing a dead codename!

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ REGEX-AS-INTELLIGENCE + HARDCODED MODEL CODENAMES (BANNED · TR-18)      │
├─────────────────────────────────────────────────────────────────────────┤
│  if (/(slop|bypass|drop|brittle)/i.test(text)) -> FP storm + evasion!   │
│  model = "gemini-4-hydrogen-high"              -> 8 outage recurrences! │
├─────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-16 DUAL LAW: SOPK v3 (:8090) + DYNAMIC MODEL TIER DISCOVERY      │
├─────────────────────────────────────────────────────────────────────────┤
│  [WIRE_* Syntax Only]  ──► regex OK (JSON, SHA-256, paths, dotfiles)    │
│  [ALL Semantic Intent] ──► AST -> :8090 gemini-decision-2 (1000 Q/call) │
│    • Simplex: |p_t + p_f + p_u - 1| <= 1e-4 | C_min >= 0.45             │
│    • Compose: compose_weakest() = min() (NEVER average!)                │
│    • Outage : SYSTEMONE_GATE_UNAVAILABLE (exit 2, ZERO regex fallback!) │
│  [Model Selection]     ──► agy-resolve-model get light <effort>         │
│    • Missing/invalid   ─► AGY_MODEL_TIER_UNRESOLVED (fail closed!)      │
│    • Banned forever    ─► flash_lite & pre-Gemini-4 (1.*..3.5)          │
└─────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification
**Part A — `FIC-AX-04` Partition & `SOPK v3` Calibrated Simplex Law:** Partition every predicate $q$ cleanly into syntactic wire-format $\mathcal{W}$ (fixed grammars: RFC 8259 tokens, hex64 SHA-256, POSIX paths, dotfiles) vs. semantic/intent $\mathcal{S}$ (mutation intent, drift, slop, brittle architecture, authorization):
$$q \in \mathcal{S} \implies \neg\text{RegexClassifier}(q) \;\land\; q \mapsto \text{SystemOne}_{:8090}\!\big(\text{gemini-decision-2},\, \le 1{,}000\text{ Qs/call}\big)$$
Every judge reply $(p_{\text{true}}, p_{\text{false}}, p_{\text{unknown}}, c)$ returned under 5-Plane `SOPK v3` (`paragon-mecha-reasoning-brain/SKILL.md:45,82,118`) MUST satisfy simplex closure, finiteness, abstention, and weakest-clause conjunction:
$$\big|p_{\text{true}} + p_{\text{false}} + p_{\text{unknown}} - 1.0\big| \le 10^{-4}, \qquad c \ge C_{\min} = 0.45, \qquad p_{\text{unknown}} \le \max(p_{\text{true}}, p_{\text{false}})$$
$$P_{\text{compound}}(c_1 \land \dots \land c_k) = \text{compose\_weakest}(\{c_i\}) = \min_{i=1}^{k} p(c_i) \quad (\text{NEVER } \tfrac{1}{k}\sum p_i!)$$
Any unreachable `:8090`, timeout, non-`200`, or invalid simplex aborts fail-closed with `SYSTEMONE_GATE_UNAVAILABLE` (`exitCode: 2`, `semantic_arch_gate.ts:13-15`) or `NAN_REJECTED` — with **zero regex fallback**.

| Control Surface | Canonical Spec / Threshold | Live Anchor (`file:line`) |
| :--- | :--- | :--- |
| Batched `:8090` Gate | `GATE_BATCH_MAX_QUESTIONS = 1_000`, `262K` ctx, `~250ms` | `semantic_arch_gate.ts:30-34`, `ast_arch_extractor.ts:254,504` |
| Brittle Veto Cutoff | `ARCH_VETO_THRESHOLD = 0.65`, `WARN = 0.35`, `-Inf HARD_DENY` | `semantic_arch_gate.ts:9,32-33` (`semanticFloor = 0.65` vs. `decision_matrix.ts:131-132` default `0.75/0.35`) |
| Simplex & Confidence | `\|pt+pf+pu-1\| <= 1e-4`, `C_min >= 0.45`, fail-closed abstain | `paragon-mecha-reasoning-brain/SKILL.md:45,82` |
| Clause Composition | `compose_weakest()` (`min`), bans mean averaging | `paragon-mecha-reasoning-brain/scripts/scaffold_brain.py:644` |
| Dynamic Model CLI | `agy-resolve-model get light <effort>` (`#high` default) | `ct_jesl_workflow.py:1423` (`AGY_MODEL_TIER_UNRESOLVED`) |
| Hardcode Lint (`TR-18`) | `TR-18_HARDCODED_GEMINI_CODENAME` rejects static element IDs | `antigravity-e2e-engineering-framework/SKILL.md:92-94` |

**Part B — Dynamic Model Tier Discovery & Floor Ban:** Production code MUST resolve light/medium model IDs dynamically at runtime via `agy-resolve-model get light <effort>` (default `#high`; `#max` strictly for hard-proof escalation). Missing resolver or empty resolution raises `AGY_MODEL_TIER_UNRESOLVED` fail-closed. **Permanent hard ban:** `flash_lite` and all pre-Gemini-4 models (`1.*..3.5`).

## 3. Why Base Weights Collapse (`impulse_root`)
1. **Regex Reflex for "Quick Filtering":** Autoregressive models love 1-line `re.search(r"bypass|skip|mock|hack", txt)` wordlists because they compile immediately without wiring an async `:8090` batch call — then immediately rot into FP storms and synonym blind spots!
2. **Mean-Averaging Illusion:** Averaging three clause scores `(0.99 + 0.98 + 0.12) / 3 = 0.70` hides a catastrophically failed clause (`0.12`); `compose_weakest()` (`min() = 0.12`) preserves true conjunction failure (`BRAIN_MEAN_COMPOSITION_FORBIDDEN`).
3. **Copy-Pasted Model Literals:** Copying a live model string from yesterday's transcript (`gemini-4-hydrogen-high`) into source code hardwires transient fleet aliases — causing 8 separate regressions whenever upstream rotates codenames.
4. **Silent Fallback Trap:** Writing `except SystemOneError: return regex_fallback(text)` defeats fail-closed safety at the exact moment the semantic judge goes offline.

## 4. Micro-Nuances & Edge Traps
1. **AST Pipe-Word Detector Catches Disguised Wordlists:** `ast_arch_extractor.ts:254,504,733` literally inspects regex AST nodes to count pipe-separated plain-word alternatives (`regex has N pipe-separated word alternatives`), routing suspicious classifiers to `:8090` `gemini-decision-2` instead of trusting naive string scanning!
2. **Two-Speed Async Shadow-Buffer Pipelining:** On ultra-low-latency hot paths, read cached `<1ms` verdicts while dispatching detached `~250ms` async `:8090` prefetches — reserving synchronous fail-closed `:8090` chokepoints strictly for irreversible writes, commits, and exit gates.
3. **Check Exact `abstained == True` & `p_unknown` Dominance:** A reply passing the simplex sum test (`0.20 + 0.20 + 0.60 = 1.00`) still fails closed because `p_unknown (0.60) > max(p_true, p_false) (0.20)`!
4. **Keep `WIRE_*` Strictly Deterministic:** Regex remains *optimal* for exact SHA-256 hex (`[0-9a-f]{64}`), JSON delimiters, POSIX paths, and exact filenames — never waste `:8090` calls parsing deterministic wire grammar!
5. **Verify Live Model From Transcript, Not Config Prose:** Confirm the actually executed model in `PLANNER_RESPONSE.model` inside `transcript.jsonl` during E2E dogfooding so stale env overrides cannot quietly downgrade tiers.
6. **Zero Fallback Defaults for `agy-resolve-model`:** Never write `resolveModel() || "gemini-4-hydrogen-high"`; that default string re-introduces the exact `TR-18` failure mode!

## 5. Cross-Domain / Cross-System Structural Isomorphisms
| Domain | Banned Heuristic Shortcut | Canonical `FAS-AX-16` Architecture | Fail-Closed Token |
| :--- | :--- | :--- | :--- |
| **`semantic_arch_gate.ts`** | Regex wordlists scanning code | TS/Py AST -> `:8090` `gemini-decision-2` | `ARCH_BRITTLE_DESIGN_VETO` / `SYSTEMONE_GATE_UNAVAILABLE` |
| **Paragon Truth Gate v1.1** | Stop-hook keyword scanner | Zero-regex `:8090` JESL judge card | `NAN_REJECTED` / `ESCALATE` |
| **`paragon-mecha-reasoning-brain`** | `sum(scores)/len(scores)` | `compose_weakest()` (`min`) + simplex | `BRAIN_MEAN_COMPOSITION_FORBIDDEN` |
| **FATE / Hooks Model Wiring** | Hardcoded `gemini-4-hydrogen-*` | `agy-resolve-model get light <effort>` | `AGY_MODEL_TIER_UNRESOLVED` / `TR-18` |
| **Network Protocol Firewall** | Regex matching "SQL attack" prose | Formal lexer + ML/typed policy plane | Drop/deny on unparseable or uncertain state |

## 6. When To Apply & Mechanical Gates
- **MANDATORY WHEN:** Implementing ANY semantic classifier, shell/code/intent guard, Stop auditor, JESL judge card, or agent/hook model resolver anywhere in the Fractal stack.
- **REGEX PERMITTED ONLY WHEN:** Matching strictly deterministic `WIRE_*` syntax (JSON structure, hex SHAs, exact paths, dotfiles).
- **Mechanical Gates:**
  1. `ast_arch_extractor.ts` + `semantic_arch_gate.ts`: `0` pipe-word semantic regex classifiers; `SYSTEMONE_GATE_UNAVAILABLE` (`exit 2`) verified with `:8090` offline negative control.
  2. `validate_brain.py`: verifies `|p_t+p_f+p_u-1|<=1e-4`, `C_min>=0.45`, `compose_weakest` (`min`), zero `BRAIN_MEAN_COMPOSITION_FORBIDDEN`.
  3. `TR-18_HARDCODED_GEMINI_CODENAME`: `0` hardcoded element codenames (`gemini-4-hydrogen-*`, static `gemini-helium-*`), `0` `flash_lite`, `0` pre-Gemini-4 `1.*..3.5`; missing `agy-resolve-model` raises `AGY_MODEL_TIER_UNRESOLVED`.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Failure Counterexample (`regex_and_codename.py`) vs. Canonical `:8090` + Dynamic Resolver:**

```python
# VIOLATION: Semantic keyword regex + hardcoded codename + fail-open + mean score
MODEL = "gemini-4-hydrogen-high"   # TR-18_HARDCODED_GEMINI_CODENAME!
if re.search(r"bypass|skip|drop|slop", cmd, re.I):  # FIC-AX-04 violation!
    return "BLOCK"
avg_conf = sum(clause_scores.values()) / len(clause_scores) # mean hides 0.12!

# CANONICAL: WIRE_* regex OK; semantic -> :8090 SOPK v3; dynamic model tier
model_id = subprocess.check_output(
    ["agy-resolve-model", "get", "light", "high"], text=True
).strip()
if not model_id:
    raise RuntimeError("AGY_MODEL_TIER_UNRESOLVED")  # fail closed, ZERO fallback!

assert abs((p_true + p_false + p_unknown) - 1.0) <= 1e-4
assert confidence >= 0.45 and p_unknown <= max(p_true, p_false)
verdict = compose_weakest(clause_scores, missing_clauses) # min(), NEVER mean!
```

- **Exact Verification Command:** Run `validate_brain.py` (`0` `BRAIN_MEAN_COMPOSITION_FORBIDDEN`), verify `:8090` offline control returns `SYSTEMONE_GATE_UNAVAILABLE` (`exit 2`, `0` regex fallback), and run `TR-18` scan confirming `0` hardcoded Gemini element codenames, `0` `flash_lite`, and `0` pre-Gemini-4 `1.*..3.5`.
- **Live Verification Anchor:** `fractal-architecture-core/brain-core/src/semantic_arch_gate.ts:1-180`, `brain-core/src/ast_arch_extractor.ts:254,504,733`, `paragon-mecha-reasoning-brain/SKILL.md:45,82,118`, `authoritative-container-testing-framework/scripts/ct_jesl_workflow.py:1423`.
- **Provenance:** [[fas-ep-04-hydrogen-hardcoding-eight-recurrence-war]], [[src-fas-11-paragon-truth-gate-and-systemone-8090]], [[fas-sys-16-paragon-truth-gate-v11-and-systemone-sopk-v3]].
- **Graph Links:** [[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]], [[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]], [[fas-sys-03-fac-brain-core-firewalls-and-semantic-arch-gate]], [[fas-sys-15-theatricality-and-anti-regression-gates]], [[fas-dec-07-persistent-acp-harness-and-go-key-pool-governance]].
