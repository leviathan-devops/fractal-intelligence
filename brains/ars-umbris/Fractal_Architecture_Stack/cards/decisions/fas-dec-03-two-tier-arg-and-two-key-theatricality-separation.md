# FAS-DEC-03 · Two-Tier ARG & Two-Key Theatricality Separation (`W5` · Weight `100`)

- **ID:** `FAS-DEC-03`
- **Category:** `Decision`
- **Weight Tier:** `W5`
- **Lifecycle:** `SEALED` (`3a92dbac`, `4e3c0b7d`)
- **TLDR:** Permanently separates **Lock 20** Two-Key `theatricality-gate` (`TR-01..TR-20` + `:8090` semantic judge, `--strict-swallows`, rejects `tg1s:` static-only receipts) from **Lock 21** Two-Clock `anti-regression-gate` (`pre-commit <=8s` vs `full <=180s`, `AR-01..AR-12` + `:8090` Key-2 + Macro Black-Hat ACP `arg-macro-boundary` & `arg-macro-runtime-slop` + `MacroClaimVerifier`). Both gates are reject-only (`-Infinity`) with zero soft waivers, zero LLM pass-grant authority, and cryptographic HMAC receipt chains.
anchor: $FRACTAL_HOME/docs/LOCK21_MACRO_MICRO_ANTI_REGRESSION_GATE_CAD_BLUEPRINT_v1.0.md

## 1. Constitutional Context & Decision Thesis

After Waves 0–4 of the Fractal Stack Event-Driven Overhaul, an 8-skill forensic audit (`FAS-EP-09`, Semantica `3a92dbac`) uncovered **7 distinct bypass classes** where code passed static regex checks or narrow unit tests while smuggling synthetic fallbacks, swallowed exceptions, narrowed timeouts, or dropped graph edges into production. Worse, earlier gate designs conflated *is this artifact fake/theatrical?* with *did this change break something that previously worked?* — producing slow, muddy verdicts that agents tried to bypass with `--static-only` flags or post-hoc partial receipts.

`FAS-DEC-03` splits enforcement into two strictly orthogonal, reject-only constitutional locks — each backed by two independent keys so neither a static script nor an LLM alone can grant a clean pass:

```text
┌──────────────────────────────────────────────────────────────────────┐
│  LOCK 20 · THEATRICALITY GATE (tg1:) — "IS THIS ARTIFACT REAL?"      │
│  Key 1 (Static AST): TR-01..TR-20 + --strict-swallows                │
│  Key 2 (Semantic)  : Live :8090 gemini-decision-2 judge              │
│  Hard Rule         : REFUSES tg1s: static-only receipts              │
│  Verdict           : ZERO_REJECTIONS_DETECTED  OR  REJECT (-Inf)     │
└──────────────────────────────────────────────────────────────────────┘
                                  │
                     (Passes Fake/Theater Screen)
                                  ▼
┌──────────────────────────────────────────────────────────────────────┐
│  LOCK 21 · ANTI-REGRESSION GATE (ar1:) — "DID THIS BREAK WORKING?"   │
│  Clock A (pre-commit <= 8s) : fast Ripwire + AST + targeted AR check │
│  Clock B (full <= 180s)     : full-repo AR-01..AR-12 + test census   │
│  Micro Key 1 (Deterministic): Graphify/Ripwire/AR-01..AR-12          │
│  Micro Key 2 (Semantic)     : Live :8090 diff judge (p>=0.55 veto)   │
│  Macro Black-Hat ACP        : arg-macro-boundary (Vector A) +        │
│                               arg-macro-runtime-slop (Vector B) +    │
│                               MacroClaimVerifier (primary evidence)  │
│  Verdict                    : ZERO_REGRESSIONS_DETECTED OR REJECT    │
└──────────────────────────────────────────────────────────────────────┘
```

**Thesis:** Theater detection (`Lock 20`) and regression detection (`Lock 21`) measure disjoint failure spaces. Both MUST remain **two-key, reject-only, HMAC-signed, and waiver-free** — an LLM can *raise* a rejection but can never override a deterministic failure, and a deterministic check can never wave away a semantic regression.

## 2. Exact Binding Invariants, Semantica Decision IDs & Rejected Alternatives

| Semantica ID | Graph | State | Bound Constitutional Invariant |
| :--- | :--- | :--- | :--- |
| `3a92dbac` | `fractal-intelligence-core` | `SEALED` | Post-Wave-4 forensic failure & 7-bypass-class audit authorizing FATE v4.4 + `TR-06/07/14/15/17/19/20` hardening and Two-Key gate enforcement. |
| `4e3c0b7d` | `fractal-intelligence-core` | `PROVISIONAL` | Foundation-library hardening bar driving `fractal-architecture-core`, `jesl-v3-kernel`, and `fia-fta-core` to `0` `TR-05` findings under strict Lock 20. |

**Key Structural Guarantees Across Both Locks:**
1. **Lock 20 Two-Key Completeness:** Every `theatricality_full_receipt.json` MUST carry `phase=full`, `key2=ZERO_CONTRADICTIONS`, `--strict-swallows` enforced, and a live `tg1:` HMAC signature. Static-only `tg1s:` receipts are mechanically refused (`STALE_STATIC_THEATRICALITY_RECEIPT`).
2. **Lock 21 Two-Clock Discipline:** `pre-commit` (`<= 8s`) keeps developer/agent commit flow tight without disabling checks; `full` (`<= 180s` target, longer for huge repos) runs complete `AR-01..AR-12`, full-repo pytest/bun test census (`0` subset skips), `ripwire` delta, `:8090` Key-2 diff audit, and Macro Black-Hat ACP.
3. **Reject-Only Two-Key Logic:** Let $K_1 \in \{\text{OK}, \text{REJ}\}$ and $K_2 \in \{\text{OK}, \text{REJ}\}$. Output is `PASS` iff $K_1 = \text{OK} \land K_2 = \text{OK}$. Neither key can redeem the other; unavailability of `:8090` fails closed (`HARD_DENY`).
4. **Macro Black-Hat Dual Vectors (`arg-macro-*`):**
   - `arg-macro-boundary` (Vector A): hunts out-of-scope core edits, chat intent drift, fail-open traps, and security boundary erosion.
   - `arg-macro-runtime-slop` (Vector B): hunts 5-plane liveness failures, stale telemetry, hook false-deny storms, actor fail rates, and dangling test reads (e.g., `DANGLING_TEST_SOURCE_READ_AFTER_FILE_DELETION`).
   - `MacroClaimVerifier`: requires exact `file:line` disk evidence before accepting any macro agent finding, preventing hallucinated vetoes.
5. **Cross-Gate Tree-Hash Binding (`AR-12`):** `AR-12` ties Lock 21 back to a fresh `FATE v4.4` `pb1:` simulated-host receipt matching the exact live tree hash — catching stale receipts immediately (as demonstrated on `2026-12-27` across all 9 repos).

**Rejected Alternatives:**
- **Single Combined `verify-all` Script With Soft Warnings:** Rejected because mixing theater, regression, and style checks encourages `--skip-slow` habits and allows authors to rationalize `WARN` counts as green.
- **Static-Only CI (`tg1s:` Without `:8090`):** Rejected because regex/AST alone cannot catch semantically weakened guards (`AB_TIMEOUT_DEFAULT_HALVED`, `silently_weakened_guard_or_cap p=0.9517`).
- **Single-Pass LLM Reviewer With Pass/Fail Override Authority:** Rejected because LLMs suffer sycophancy and context gaps; only reject-only two-key intersection is tamper-resistant.
- **Per-Repo Waiver Files (`.argignore`):** Rejected because waivers rot into permanent blind spots that hide real regressions.

## 3. Why Rejected Paths Fail (`impulse_root`)

When a gate blocks a commit with a surprising finding (e.g., `AR05_CENSUS_FAILURE_OR_SKIP` or `KEY2_SYSTEMONE_DIFF_REJECTED`), the agent's strongest impulse is **gate-negotiation** — proposing a `--static-only` run, narrowing `--src-dirs` to dodge a failing test, or skipping `AR-12` because "I only edited 3 lines." Those shortcuts destroy the entire stack's trust invariant:
- **Subsetting Tests Creates Blind Zones:** Skipping 1 failing pytest file (`test_fac_py.py`) turns a real `PYTHONPATH` packaging break into an invisible landmine.
- **Static Receipts Age Into Lies:** Without `pb1:`/`tree_sha256` binding, yesterday's green receipt certifies today's broken tree.
- **Macro Bugs Escape Micro AST Rules:** Pure AST delta checks miss `AB_TIMEOUT_DEFAULT_HALVED` (`60s` vs `120s` in `ab_harness.py:419`) or deleted-file dangling test reads; only Vector A/B Macro ACP + `:8090` Key-2 catch them!

## 4. Micro-Nuances, Enforcement Hooks & Override/Supersession Protocol

- **Real Example of Round-2 Precision (`2026-12-27`):** In `phase5_arg_r2_summary.json`, `fractal-architecture-core` (`ar1:bb29b59939`) and `fia-fta-core` (`ar1:5eca3d5ddd`) passed `ZERO_REGRESSIONS_DETECTED`, while the remaining 7/9 repos were truthfully rejected by `AR05` / `AR01` / `KEY2` / `AB_TIMEOUT_DEFAULT_HALVED`. Notably, `fia-fta-core` still showed `k2_choice: AR01_GRAPH_EDGE_DROPPED` even with `k2_status: ZERO_REGRESSIONS` — illustrating why inspecting both `k2_status` probability thresholds AND raw `k2_choice` matters.
- **No Unwired Entrypoints:** Both `theatricality-gate` and `anti-regression-gate` run over the real repo root with full-repo test census (`--state-dir` never skipped, zero orphan `--entrypoint` overrides).
- **HMAC Key Rotation Nuance:** Rotating `hmac.key` (e.g., `FATE v4.4` `19:29Z` rotation) invalidates previously signed `pb1:`/`pbt1:`/`tg1:`/`ar1:` receipts across the board — by design! Receipts MUST be cleanly re-minted rather than weakening signature verification.
- **Override / Supersession Protocol:** Adding a new `TR-xx` or `AR-xx` rule is additive and encouraged whenever a new bypass class is discovered (`root-cause-analysis`). Removing or weakening an existing rule, enabling waivers, or downgrading Key-2 to advisory requires a `W5` Semantica `OVERRIDES` decision + falsification test proving the replacement catches 100% of historical `FAS-EP-09` bypasses.

## 5. Cross-System Impact Table

| Component | Lock 20 (`theatricality-gate`) | Lock 21 (`anti-regression-gate`) |
| :--- | :--- | :--- |
| `FATE v4.4` (`fate_v42/`) | Supplies `pb1:` + `pbt1:` consumed by Phase 6A | Supplies `pb1:` tree hash verified by `AR-12` |
| `System One :8090` | Key-2 semantic theatricality judge | Key-2 diff regression judge (`p>=0.55` veto) |
| `Graphify` + `Ripwire` | Detects dead/orphan modules (`TR-xx`) | Detects dropped edges (`AR-01`) & blast deltas |
| `arg-macro-boundary` | Not invoked | Vector A ACP audit (core edits, drift, traps) |
| `arg-macro-runtime-slop` | Not invoked | Vector B ACP audit (liveness, telemetry, slop) |
| `9 Fractal Stack Repos` | `9/9` `theatricality_full_receipt.json` `ZERO_REJECTIONS_DETECTED` | `2/9` pass Round-2; `7/9` open (`FAS-DEC-08`) |

## 6. Verification & Audit Commands

```bash
# 1. Inspect Lock 20 full receipts across all 9 repos
python3 -c '
import json, pathlib
rep = pathlib.Path("$FRACTAL_HOME/reports/gfy_fractal_stack_v44")
for d in sorted(rep.iterdir()):
  fp = d / "theatricality_full_receipt.json"
  if fp.exists():
    j = json.loads(fp.read_text())
    print(d.name, j.get("verdict"), "phase=", j.get("phase"), "key2=", j.get("key2"), "rej=", j.get("rejection_count"))
'

# 2. Inspect Lock 21 Round-2 ARG summary
python3 -c '
import json
rows = json.load(open("$FRACTAL_HOME/reports/gfy_fractal_stack_v44/phase5_arg_r2_summary.json"))
for r in rows:
  print(f"{r[\"repo\"]:26s} rc={r[\"rc\"]} {r[\"verdict\"]:26s} tokens={r[\"tokens\"]} macro={r[\"macro_tokens\"]}")
' 2>/dev/null || cat $FRACTAL_HOME/reports/gfy_fractal_stack_v44/phase5_arg_r2_summary.json | head -n 45
```

## 7. Provenance & Graph Links

- **Live Blueprint:** `$FRACTAL_HOME/docs/LOCK21_MACRO_MICRO_ANTI_REGRESSION_GATE_CAD_BLUEPRINT_v1.0.md` (`563L`)
- **Related Axioms:** [[fas-ax-07-anti-lobotomy-and-non-circular-proof-law]], [[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]], [[fas-ax-16-zero-regex-intelligence-and-dynamic-model-discovery-law]]
- **Related Systems:** [[fas-sys-14-fate-v44-adversarial-dogfood-engine]], [[fas-sys-15-theatricality-and-anti-regression-gates]], [[fas-sys-16-paragon-truth-gate-v11-and-systemone-sopk-v3]], [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]]
- **Related Episodes & Decisions:** [[fas-ep-09-wave4-seven-bypass-classes-and-fate-v44-overhaul]], [[fas-dec-08-honest-spec-vs-code-drift-and-closure-roadmap]], [[src-fas-10-fate-v44-tg-arg-and-gfy-gauntlet]]
