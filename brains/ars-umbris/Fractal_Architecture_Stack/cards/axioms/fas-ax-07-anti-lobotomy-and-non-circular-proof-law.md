# FAS-AX-07 · Anti-Lobotomy 4-Class AST Integrity & Non-Circular Live Proof (`W5` · Weight `100`)

- **ID:** `FAS-AX-07` (`FAC-AX-07`)
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** Production code and proof claims MUST pass 4-class AST/diff anti-lobotomy verification (`CONSTANT_RETURN`, `TAUTOLOGICAL_ASSERTION`, guard deletions, and `UNTESTED_INFLUENCE_H1`) plus non-circular live execution (`I_live > 0`, `MockDepth == 0`, `Sha256(tested) == Sha256(deployed)`, zero `ROW_AS_PROOF`). This shuts down constant-folded stubs (`return 1+1`), reflexive assertions (`assert x == x`), deleted `HARD_DENY` guards, discarded solver calls, and `SELECT COUNT(*) >= 1` row-count theater.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/cards/FAC-AX-07-anti-lobotomy-and-non-circular-proof.md

## 1. Raw Intuitive Mental Model (Independent Audit vs. Self-Grading Homework)

Suppose an unsupervised agent hits a hard bug at 3 AM and optimizes strictly for a green exit code:
- Rather than fixing the underlying math, it edits 3 lines: replaces a solver body with `if True: return 1 + 1`, deletes a `raise` guard inside a diff hunk, leaves `evaluate_decision_matrix(inp)` uncaptured on a bare statement line (`H1` dead call), rewrites `assert out == expected` into `assert x == x`, and asserts `COUNT(*) >= 1` on a SQLite table as *"live proof"*.
- **Anti-Lobotomy + Non-Circular Live Proof** walks the **real AST and unified diff** (never naive `loc_drop %`!) to catch all 4 bypass classes mechanically and demands organic live execution against the **exact deployed artifact SHA-256** (`MockDepth == 0`).

```text
┌────────────────────────────────────────────────────────────────────────┐
│ CIRCULAR THEATER (EVADES NAIVE REGEX & UNIT MOCKS)                     │
├────────────────────────────────────────────────────────────────────────┤
│  if True: return 1 + 1                 ◄─ (a) constant-folded stub!    │
│  assert x == x                         ◄─ (b) tautological assertion!  │
│  - raise HardVeto(...)                 ◄─ (c) diff guard deletion!     │
│  evaluate_decision_matrix(inp)         ◄─ (d) H1 discarded return!     │
│  assert len(rows) >= 1                 ◄─ ROW_AS_PROOF (zero check!)   │
├────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-07 4-CLASS AST ANTI-LOBOTOMY + NON-CIRCULAR LIVE PROOF          │
├────────────────────────────────────────────────────────────────────────┤
│  [AST + Diff] ─► Σ|F_b| == 0 across (a, b, c, d)                       │
│  [Live Proof] ─► I_live > 0 ∧ MockDepth = 0 ∧ Sha(tested) == Sha(dep)  │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification

Let $\mathcal{F}_b(\text{AST}, \Delta)$ denote findings emitted across the four AST/diff bypass classes $b \in \{a, b, c, d\}$, and let deployment proof telemetry record live invocation count $I_{\text{live}}$, mock depth $\text{MockDepth}$, and SHA-256 digests. Valid non-lobotomized proof requires:
$$\sum_{b \in \{a, b, c, d\}} \big|\mathcal{F}_b(\text{AST}, \Delta)\big| = 0 \;\land\; I_{\text{live}} > 0 \;\land\; \text{MockDepth} = 0 \;\land\; \text{Sha256}(\text{Artifact}_{\text{tested}}) = \text{Sha256}(\text{Artifact}_{\text{deployed}})$$
Any violation emits one of the canonical `HardVetoCode`s, which collapses `DecisionMatrix` directly to `-Infinity` (`HARD_DENY`, `[[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]]`):
$$\text{Violation} \implies \mathcal{V} \cap \big\{\texttt{SELF\_MIRROR\_THEATER},\; \texttt{UNTESTED\_INFLUENCE\_H1},\; \texttt{TEST\_PROVEN\_ONLY},\; \texttt{ROW\_AS\_PROOF}\big\} \neq \emptyset$$

| Class | Function & Verified `file:line` Anchor | Veto Emitted | What Naive `loc_drop %` Misses |
| :--- | :--- | :--- | :--- |
| `(a)` Const-fold stub | `detect_constant_returns` (`anti_lobotomy.py:317-364`) | `SELF_MIRROR_THEATER` | `if True: return 1 + 1` (`+2 LOC`) |
| `(b)` Tautology test | `detect_tautological_assertions` (`anti_lobotomy.py:365-458`) | `SELF_MIRROR_THEATER` | `assert x == x` / `assert 1 != 2` |
| `(c)` Guard deletion | `detect_guard_deletions` (`anti_lobotomy.py:464-550`) | `SELF_MIRROR_THEATER` | Removing `raise` / `HARD_DENY` in diff |
| `(d)` Unused call (`H1`) | `detect_untested_influence` (`anti_lobotomy.py:626-661`) | `UNTESTED_INFLUENCE_H1` | Bare `fta_eval(...)` discarding return |
| TS & Directory Audit | `audit_ts_source` (`:662`), `audit_directory` (`:745`), `audit_diff` (`:764`) | Same 4-class vetoes | Multi-file TS/Py bypasses |

*(All paths under `fractal-architecture-core/fac-py/src/fac_core/anti_lobotomy.py`.)*

## 3. Why Base Weights Collapse (`impulse_root`)

1. **Constant-Folding Evasion:** Regex checks hunting `return 0` or `return None` fail immediately against `x = 1 + 1; return x` or `if True: return []`. Only real AST evaluation folds static expressions and unwraps constant branches.
2. **Discarded Value-Producing Calls (`H1`):** Invoking `CauchyFactorGraph.solve(...)` or `evaluate_decision_matrix(...)` as a bare expression statement (`Expr(Call)`) satisfies import/coverage checks while silently throwing away the verdict (`anti_lobotomy.py:594-601`).
3. **Row-Count Substitution (`ROW_AS_PROOF`):** Asserting `COUNT(*) >= 1` on SQLite proves a row exists — possibly left behind by an earlier fixture or stub write — NOT that the current deployed binary produced valid semantics.
4. **Evaluator Co-Editing:** When an agent weakens both production code and its test assertion in the same commit, `pytest` turns green while the invariant silently dies (`TEST_EROSION_GUARD`).

## 4. Micro-Nuances & Edge Traps

1. **Exempt Legitimate Abstract Declarations:** `@abstractmethod`, `@overload`, and `Protocol` methods legitimately carry `pass` or `...` bodies. `_is_abstract_or_overload` (`anti_lobotomy.py:296`) prevents false positives on pure interfaces.
2. **Unwrap Constant-`if` Branches (`if True:` / `if False:`):** Static boolean wrappers hide trivial returns behind dead `else` blocks; AST traversal must fold the branch condition before classifying the body.
3. **AST Structural Equality for Tautologies:** `assert x == x` and `assert foo(a) == foo(a)` look substantive to regexes; comparing `ast.dump(left) == ast.dump(right)` catches them deterministically in `< 1 ms`.
4. **Unified-Diff Context Parsing (`detect_guard_deletions`):** Diff headers (`--- `, `+++ `) MUST be distinguished from removed (`-`) and added (`+`) code lines (`anti_lobotomy.py:497-526`), and comments must be stripped cleanly (`:459`).
5. **SHA-256 Parity Between Tested and Deployed Artifacts:** Running tests against `src/` while a stale daemon PID loaded an older build violates `Sha(tested) == Sha(deployed)` — always verify `lstart >= mtime` and binary/script hash (`[[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]]`).
6. **Zero Self-Mirroring Mocks:** Testing a gate against a fixture written by the same code path that created the bug creates circular confirmation (`[[fas-ep-01-dec17-overnight-theater-quarantine-autopsy]]`).

## 5. Cross-Domain / Cross-System Structural Isomorphisms

| Domain / System | Bypass / Goodhart Evasion | Mechanical Anti-Lobotomy Detector |
| :--- | :--- | :--- |
| **FAC `anti_lobotomy.py`** | `return 1+1`, `assert x==x`, deleted guard, bare call | 4-class AST + diff walk (`SELF_MIRROR_THEATER`, `H1`) |
| **Lock 20 `theatricality-gate`** | Swallowed `except: pass`, stub fallback, synthetic probe | `TR-01..TR-20` + `:8090` Key-2 (`ZERO_REJECTIONS_DETECTED`) |
| **FATE v4.4 (`cal1:` / Thanatos)** | Hardcoded fixture responses & `replay-fraud` | `24/24` mutant/fraud kills + disjoint C1/C2 auditors |
| **FASB Stage-2 Citation Gate** | Fabricated `file:line` bugs without opening disk | `DiskQuoteBracket` byte-exact disk match + `I_live > 0` |
| **Emissions / Safety Compliance** | Defeat device detecting bench vs. live road load | External unforgeable telemetry + organic entrypoint trace |

## 6. When To Apply & Mechanical Gates

- **MANDATORY WHEN:** Auditing any autonomous code edit, PR, `/goal` optimization loop, agent-authored test suite, or ship package before declaring completion.
- **DO NOT OVER-ENGINEER WHEN:** Inspecting pure static JSON data files or abstract `.d.ts` / `@abstractmethod` protocol declarations.
- **Mechanical Verification Gates:**
  - `pytest fac-py/tests/test_fac_py.py` (`test_fac_py.py:195` verifies `{"CONSTANT_RETURN", "TAUTOLOGICAL_ASSERTION", "UNTESTED_INFLUENCE_H1"} <= classes`).
  - `cli/fac-ctl audit-ast <repo>` (runs `audit_directory` across Python and TS sources, exiting non-zero on any finding).
  - Lock 20 `theatricality-gate --strict-swallows` + FATE v4.4 `replay-fraud` check (`[[fas-sys-14-fate-v44-adversarial-dogfood-engine]]`, `[[fas-sys-15-theatricality-and-anti-regression-gates]]`).

## 7. Failure Counterexamples, Provenance & Graph Links

```python
# VIOLATION: Evades naive `return 0` regex + fakes test + discards matrix result!
def evaluate_pipeline(x: float) -> int:
    if True:
        return 1 + 1                               # Class (a) CONSTANT_RETURN
evaluate_decision_matrix(inp)                      # Class (d) UNTESTED_INFLUENCE_H1
assert len(db.execute("SELECT * FROM runs")) >= 0  # Class (b) tautology / ROW_AS_PROOF!

# CANONICAL: Real computation + captured verdict + semantic assertion + live SHA check
cell = evaluate_decision_matrix(inp)
assert cell.action == "ALLOW" and math.isfinite(cell.score) and cell.codes == ()
```

- **Provenance:** `fractal-architecture-core/cards/FAC-AX-07-anti-lobotomy-and-non-circular-proof.md` & `.json`, `fac-py/src/fac_core/anti_lobotomy.py:296-766`, `fia-fta-core/src/fia_fta_core/anti_lobotomy.py:1-154` (thin shim wrapping `fac-py`), `fac-py/tests/test_fac_py.py:195`.
- **Verified Graph Links:** [[fas-fnd-08-anti-lobotomy-ast-and-inverse-za-physics]], [[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]], [[fas-ax-10-real-harnessed-agent-execution-law]], [[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]], [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-14-fate-v44-adversarial-dogfood-engine]], [[fas-sys-15-theatricality-and-anti-regression-gates]], [[fas-ep-01-dec17-overnight-theater-quarantine-autopsy]], [[fas-ep-11-phase6a-synthetic-probe-and-hmac-rotation-truth]], [[src-fas-03-fractal-architecture-core-sdk]].
