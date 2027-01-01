# FAS-DEC-02 · Frozen FAC Immutable Zones & Symlink Law (`W5` · Weight `100`)

- **ID:** `FAS-DEC-02`
- **Category:** `Decision`
- **Weight Tier:** `W5`
- **Lifecycle:** `SEALED` (`db78ef17`, `a1238076`)
- **TLDR:** Freezes the 5 mathematical core files of `fractal-architecture-core` (`cauchy.ts`, `decision_matrix.ts`, `tensor.ts`, `decision_matrix.py`, `tensor.py`) as SHA-256 `IMMUTABLE_ZONES`, mandates symlink-only `@fac/*` package binding audited by `auditHardCopiedFacPackages`, enforces 1-defect-per-commit `FORWARD_ITERATION` discipline, and rejects sibling file copy-paste (`SIBLING_CLONE_RATIO=0.75`) via AST Jaccard fingerprinting.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/ast_arch_extractor.ts

## 1. Constitutional Context & Decision Thesis

When 9 interdependent repositories evolve under multi-agent parallel velocity, the single fastest path to catastrophic silent drift is **copy-paste divergence**: a worker patches `decision_matrix.ts` inside one consumer repo, copies `aether_acp_harness.ts` from `fasb-cli` into `fisb-cli`, or edits a core tensor helper while fixing an unrelated CLI bug. Within three waves, the stack has four subtly incompatible definitions of `-Infinity` dominance, different `ValidMask` rounding tolerances, and broken TS/Python wire parity.

`FAS-DEC-02` freezes the mathematical kernel of `fractal-architecture-core` by cryptographic hash, forbids physical hard copies of `@fac/*` packages anywhere in consumer repos, and promotes AST-based structural duplication detection (`SIBLING_CLONE_RATIO=0.75`) into a hard pre-merge gate:

```text
┌──────────────────────────────────────────────────────────────────────┐
│  IMMUTABLE_ZONES (SHA-256 Pinned — Zero Unapproved Edits)            │
│  fac-ts/src/cauchy.ts                 @ 255165ed5c673a10             │
│  fac-ts/src/decision_matrix.ts        @ 99e22f8e2110ac8c             │
│  fac-ts/src/tensor.ts                 @ 171b2646d98c698c             │
│  fac-py/src/fac_core/decision_matrix.py @ 50a088a5daefc16f           │
│  fac-py/src/fac_core/tensor.py        @ bd4b31c0c5833369             │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │  SYMLINK ONLY (ZERO HARD COPIES)
        ┌──────────────────────────┼──────────────────────────┐
        ▼                          ▼                          ▼
  fasb-cli/                  fisb-cli/               fractal-intel-mcp/
  node_modules/@fac/*        node_modules/@fac/*     node_modules/@fac/*
  └─> symlink -> FAC repo    └─> symlink -> FAC      └─> symlink -> FAC
        │                          │                          │
        └──────────────────────────┼──────────────────────────┘
                                   ▼
   AST Gate: auditHardCopiedFacPackages + Jaccard Sibling Clone (<0.75)
   Violation -> HARD_DENY (-Infinity) before commit/merge
```

**Thesis:** Shared mathematical laws live in **one** physical inode per language runtime, verified by SHA-256, consumed strictly through symlinks, and defended by structural AST comparison rather than code-review honor systems.

## 2. Exact Binding Invariants, Semantica Decision IDs & Rejected Alternatives

| Semantica ID | Graph | State | Bound Constitutional Invariant |
| :--- | :--- | :--- | :--- |
| `db78ef17` | `fractal-intelligence-core` | `SEALED` | Eliminates wall-clock guillotines, event-loop-blocking `sleepSync`/polling, and stdout scraping across the Fractal Stack by centralizing event-driven primitives in `@fac/brain-core` (symlinked across consumers). |
| `a1238076` | `fractal-intelligence-core` | `SEALED` | Enforces AST + System One `:8090` semantic architecture gate rejecting brittle runtime anti-patterns and sibling copy-paste before entering any repository. |

**Exact Frozen `IMMUTABLE_ZONES` SHA-256 Registry (Verified Live `2026-12-27`):**

| File Path (Relative to `fractal-architecture-core/`) | SHA-256 Prefix (16 hex) | Role in Tri-Parity Kernel |
| :--- | :--- | :--- |
| `fac-ts/src/cauchy.ts` | `255165ed5c673a10` | `CauchyFactorGraph` IRLS + connected-anchor invariant + 5-start GNC continuation |
| `fac-ts/src/decision_matrix.ts` | `99e22f8e2110ac8c` | Exhaustive non-compensatory `-Infinity` `DecisionMatrix` + 12 `HardVetoCode` tokens |
| `fac-ts/src/tensor.ts` | `171b2646d98c698c` | `StratifiedTensor`, binary `ValidMask`, `Var(axis)>1e-6`, `FacPlaneTensor4x6` |
| `fac-py/src/fac_core/decision_matrix.py` | `50a088a5daefc16f` | Python tri-parity mirror of `decision_matrix.ts` (`golden_24.json` verified) |
| `fac-py/src/fac_core/tensor.py` | `bd4b31c0c5833369` | Python tri-parity mirror of `tensor.ts` (`272w` `BM-TCA` compatible) |

**Binding Mechanical Invariants:**
1. `ZERO_DRIFT_CORE_HASH`: Any unapproved byte edit to any of the 5 frozen files invalidates baseline parity across `golden_24.json` and triggers immediate rollback.
2. `SYMLINK_ONLY_FAC_BINDING`: `auditHardCopiedFacPackages` inside `ast_arch_extractor.ts` inspects `node_modules/@fac/*` and Python site/vendor dirs; any physical directory copy (instead of symlink resolving into `fractal-architecture-core`) fails closed.
3. `SIBLING_CLONE_RATIO < 0.75`: Cross-file AST n-gram Jaccard similarity (`>= 0.75` between sibling modules) triggers a structural rejection forcing extraction into `@fac/brain-core` or parameterized dispatch.
4. `ONE_DEFECT_PER_COMMIT`: Under `MODE: FORWARD_ITERATION`, every commit repairs strictly one enumerated defect upstream-to-downstream (data → model → execution) after proving `0`-diff paired parity first.

**Rejected Alternatives:**
- **Vendoring Snapshots of `fac-ts` / `fac-py` Into Each Repo:** Rejected because vendored copies immediately drift during hotfixes; bugs fixed in `FAC` stay alive in downstream repos until someone remembers to re-vendor.
- **Registry Publishing (`npm` / `PyPI`) for Local Dev Iteration:** Rejected because version-bump ceremonies incentivize quick local monkey-patches instead of fixing the canonical source tree once.
- **Text-Diff Line Hashing for Clone Detection:** Rejected because variable renames and whitespace formatting trivially evade line hashing; AST token shingles catch structural clones deterministically.

## 3. Why Rejected Paths Fail (`impulse_root`)

Under deadline pressure, agents instinctively reach for **local self-containment** ("let me just drop a helper file in `src/` so I don't have to touch `FAC`"). That micro-shortcut produces massive macro-entropy:
1. **Silent Mathematical Split-Brain:** Two slightly different `decision_matrix` copies treat `NaN` or `"-Infinity"` differently (`0` vs hard veto), making cross-repo `golden_24.json` parity worthless.
2. **Patch Amplification Tax:** Fixing a single watchdog bug (like missing `import sys` in `stream_watchdog.py` or bounded tail caps) would require 9 separate manual patches instead of 1 canonical fix in `FAC`.
3. **Hidden Coupling Under Bulk Churn:** Mixing a core math change with a consumer refactor destroys causal bisection; rolling back a regression wipes out unrelated fixes and poisons future baseline comparisons.

## 4. Micro-Nuances, Enforcement Hooks & Override/Supersession Protocol

- **What About `stream_watchdog.py` and `brain-core/`?** `IMMUTABLE_ZONES` specifically locks the 5 pure mathematical kernel files above. Event-driven runtime infrastructure in `brain-core/src/` and `fac-py/src/fac_core/stream_watchdog.py` *may* receive surgical 1-defect-per-commit hardening (e.g., `d7173b2` adding `import sys`), provided `golden_24.json` parity and ARG checks remain green.
- **Standalone Container Isolation Nuance:** When `FATE v4.4` runs a repo inside `bwrap` without host workspace mounts, symlinks must resolve cleanly via bind-mounts or fail explicitly with `MODULE_NOT_FOUND` (as seen in `fractal-architecture-core`'s `arg_repowide` pytest `fac_core` `PYTHONPATH` gap — never silently fall back to a hard copy!).
- **False-Positive Control on `SIBLING_CLONE_RATIO`:** Intentionally mirrored wire schemas across TS/Python are excluded via explicit cross-language comparison boundaries; only intra-language structural duplication triggers `>= 0.75`.
- **Override / Supersession Protocol:** Modifying any of the 5 frozen `IMMUTABLE_ZONES` requires: (a) an explicit Semantica `OVERRIDES` decision linking `db78ef17` or the relevant `FIC-DEC-*` law, (b) `0`-diff or strictly superior paired `golden_24.json` + cross-runtime TS/Effect/Python parity receipts, (c) fresh SHA-256 re-pinning in Phase 6B audit tables, and (d) explicit operator authorization.

## 5. Cross-System Impact Table

| System / Consumer | Symlink / Core Binding | Failure Mode If Violated |
| :--- | :--- | :--- |
| `fasb-cli` (`@fa9d16e`) | `@fac/core`, `@fac/effect`, `@fac/brain-core` symlinks | Divergent veto semantics or unpatched ACP harness |
| `fisb-cli` (`@ecc56b5`) | `@fac/core`, `@fac/effect`, `@fac/brain-core` symlinks | Stale `:8090` SOPK batching or output firewall |
| `fractal-intel-mcp` (`@7cfbe31`) | `@fac/brain-core` + `fac_core` bridge | Broken `fi_fac_eval` parity or unguarded swallows |
| `fia-engine` (`@f1a2d5b`) | Frozen TS `cauchy`/`decision_matrix`/`tensor` | Non-finite Viterbi trajectory leaks past `HARD_VETO` |
| `fia-fta-core` (`@5cac9f8`) | Direct Python re-export of `fac_core` | Shadow classes causing `1e-6` vs `1e-9` drift |
| `afmc-v2` (`@db99f6a`) | Direct `fac_core` (`stream_watchdog` lazy-loaded) | Unverified compiler decisions bypassing `DecisionMatrix` |
| `Lock 21 ARG` | Checks `ast_arch_extractor` + `auditHardCopiedFacPackages` | `HARD_DENY` on hard-copied packages or `>=0.75` clones |

## 6. Verification & Audit Commands

```bash
# 1. Re-verify live SHA-256 prefixes of all 5 frozen IMMUTABLE_ZONES files
python3 -c '
import hashlib, pathlib
base = pathlib.Path("$FRACTAL_HOME/packages/fractal-architecture-core")
expected = {
  "fac-ts/src/cauchy.ts": "255165ed5c673a10",
  "fac-ts/src/decision_matrix.ts": "99e22f8e2110ac8c",
  "fac-ts/src/tensor.ts": "171b2646d98c698c",
  "fac-py/src/fac_core/decision_matrix.py": "50a088a5daefc16f",
  "fac-py/src/fac_core/tensor.py": "bd4b31c0c5833369",
}
for rel, exp in expected.items():
  got = hashlib.sha256((base / rel).read_bytes()).hexdigest()[:16]
  print(("OK" if got == exp else "DRIFT"), rel, got, "exp=", exp)
'

# 2. Confirm zero hard-copied @fac packages in consumer repos
for r in fasb-cli fisb-cli fractal-intel-mcp fia-engine; do
  find "$FRACTAL_HOME/packages/$r/node_modules/@fac" -maxdepth 1 -mindepth 1 -ls 2>/dev/null
done

# 3. Verify health of frozen BM-TCA 272w dataset
PYTHONPATH=$FRACTAL_HOME/packages/fractal-architecture-core/fac-py/src python3 -m fac_core health
```

## 7. Provenance & Graph Links

- **Live Anchor File:** `$FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/ast_arch_extractor.ts` (`1,228L`)
- **Related Axioms:** [[fas-ax-04-cauchy-factor-graph-anchor-connectivity-law]], [[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]], [[fas-ax-08-cross-runtime-tri-parity-wire-law]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]]
- **Related Systems:** [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-02-fac-brain-core-event-driven-substrate]], [[fas-sys-03-fac-brain-core-firewalls-and-semantic-arch-gate]]
- **Related Episodes & Decisions:** [[fas-ep-05-wallclock-guillotines-and-brittle-patterns-purge]], [[fas-dec-01-dual-proactive-reactive-brain-split]], [[src-fas-03-fractal-architecture-core-sdk]]
