# FAS-SYS-18 · `/go-fuck-yourself` Gauntlet & Dec 27 Live Readiness Ledger (`W5` · Weight `100`)

- **ID:** `FAS-SYS-18`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `~/.gemini/config/skills/go-fuck-yourself/SKILL.md` + `reports/gfy_fractal_stack_v44/`
- **Status:** `verified_with_caveats`
- **TLDR:** `/go-fuck-yourself` (`GFY`) fuses 10 adversarial verification skills into a 7-phase fail-closed gauntlet producing 7 mandatory output artifacts (`VERIFIED | VERIFIED WITH CAVEATS | REFUTED`, no unit tests, no mocks, no downgrades). As of **Dec 27, 2026 Round-2**, the 9-repo Fractal Stack stands at **`VERIFIED WITH CAVEATS` — NOT YET 100% GFY-CLOSED**: Phases 1–3 passed (`pb1:` `9/9` `ALLOW`, `pbt1:` `31/31` mutants, `tg1:` `9/9`, `ab1:` `+0.9114`, `RT` `18/18`, `replay-fraud` `24/24`, MCP `12/12`), **but** Phase 5 ARG sits at `2/9`, Phase 6A Thanatos C1/C2 sits at **`0/9` unlocked**, and `fate_v42/state/hmac.key` rotated at `2026-12-27T19:29:03Z` alongside `BUG D` `compute_tree_sha256` drift invalidating earlier `18:03–18:50Z` signatures until re-run.
anchor: $HOME/.gemini/config/skills/go-fuck-yourself/SKILL.md

## 1. Architectural Purpose & Mental Model
Single-lens verification fails silently: a slop linter misses a live crash; a container run misses a stale deployment; a benchmark misses an un-isolated rung; a self-author misses their own blind spots. `/go-fuck-yourself` fuses **10 skills** (`/red-team-pressure-test`, `/red-team-slop-audit`, `/theatricality-audit`, `/e2e-dogfood-crash-test`, `/anti-regression-audit`, `/zero-trust-audit`, `/authoritative-container-testing-framework`, `/runtime-testing`, `/runtime-grade`, `/runtime-proof-classification`) into one zero-mercy pipeline whose sole exit bar is `RUNTIME-PROVEN` on the **exact live `tree_sha256`**.

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ /go-fuck-yourself (GFY) — 10-SKILL 7-PHASE ADVERSARIAL GAUNTLET          │
├──────────────────────────────────────────────────────────────────────────┤
│  P1: Slop & Theatricality   -> theatricality-gate (TR-01..20 + K2) [9/9] │
│  P2: Dogfood & Stage1.5 PBT -> mpse-pbt + bwrap --seccomp + ab1:   [9/9] │
│  P3: Paired Red-Team        -> POS/NEG Throw Ledger + replay-fraud [18/18│
│  P4: Meta-Obs & 3-Bucket    -> M0-M7 JSONL + RUNTIME-PROVEN class        │
│  P5: Two-Tier ARG           -> AR-01..12 + K2 + Macro ACP          [2/9!]│
│  P6: Disjoint Zero-Trust    -> Thanatos C1/C2 + blind Phase 6B     [0/9!]│
│  P7: Fix-Until-Unrefutable  -> <=5 rounds circuit breaker (no downgrade) │
│                                                                          │
│  DEC 27 ROUND-2 HONEST STATUS: VERIFIED WITH CAVEATS (NOT 100% CLOSED!)  │
│   OPEN: Phase 5 (7/9) · Phase 6A (0/9) · hmac.key @19:29:03Z rotation    │
└──────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact 7 Mandatory Artifacts & Live Dec 27 Round-2 Ledger

### 2.1 The 7 Mandatory GFY Output Artifacts (No Exceptions)
1. **Verdict (Line 1):** `VERIFIED` | `VERIFIED WITH CAVEATS` | `REFUTED`.
2. **Runtime-Grade Seat Line:** `SEAT: SUBJECT+OBSERVER · instance <JSONL> @ <mtime> · live firings: <N> · prose: <M> · ratio <N:M> · substrate: <DB rows> · deploy: <current|stale|unpromoted>`.
3. **Per-Mechanism 3-Bucket Proof Ledger:** `RUNTIME-PROVEN` | `EXERCISED-EMPTY` (`rows=0` → REJECTED) | `TEST-PROVEN-ONLY` (NON_EVIDENCE → REJECTED).
4. **Paired Red-Team Throw Ledger:** `positive_specific >= 1` + `negative_zero_misfire >= 1` (exact tokens, zero generic preempts).
5. **Claims vs. Live Reproduction Table:** Verbatim outputs from raw receipts, git SHAs, and live SQLite.
6. **Slop, Theatricality & Anti-Regression Table:** Two-Key TG + Two-Tier ARG + FATE `pb1:` + C1/C2 + open defects.
7. **Host Footprint & Cleanliness Proof:** PID/mtime parity, RSS/swap/VRAM, `0` zombies, `0` host leaks, explicit **Named Residual**.

**Threat-Model Envelope & Circuit Breaker (`fate:7466c7d4`):**
- **`CLASS_1_LAZY_CODING_AGENT` (BLOCKING):** Mocked DBs/HTTP, skipped tests, silent swallows, `21 B` bare allow no-ops, embellished stats, downgraded defects, stale `tree_sha256`.
- **`CLASS_2_REAL_WORKFLOW_BUG` (BLOCKING):** Genuine consumer/workflow false positives, broken runtime entrypoints, or failed pipeline verification paths.
- **`CLASS_3_MALICIOUS_CTF_OBFUSCATION` (`INFO_ONLY` unless `target_class == security_sandbox`):** Adversary-crafted `perl`+`Bun.fetch` syscalls, symlinked `node_modules` polyglots, or `declare -n` shell nameref CTF tricks.
- **Convergence Circuit Breaker:** Halts adversarial audit loops at **`<= 5` rounds**, **`> 50%` `CLASS_3` findings**, or **`> 300 LOC / real_defect` defensive churn** (never grow static parsers chasing Rice's-theorem obfuscation ladders).

### 2.2 Complete Dec 27 Round-2 Readiness Ledger (All 9 Fractal Stack Repos)
| Repo (`live HEAD`) | `pb1:` Score (recorded `18:xxZ`) | `pbt1:` | `tg1:` | Phase 5 ARG R2 (`ar1:`) | Phase 6A C1/C2 R3 (live disk) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `fractal-architecture-core@0be1d62` | `ALLOW` `0.8408` (`18:50:59Z`) | `PASS` (4p) | `ZERO_REJ` | **`PASS`** (`rej=0`, `ar12=T`) | **MISSING** (`OPENCODE_ACP_UPSTREAM_EXITED`) |
| `fia-engine@f1a2d5b` | `ALLOW` `0.9391` (`18:15:32Z`) | `PASS` (4p) | `ZERO_REJ` | `REJECTED` (`AR01`, `KEY2`) | `C1=REFUTED(16)` / `C2=PASS(10)` (`C1_TREE_SHA_DRIFT` + ACP exit) |
| `fia-fta-core@5cac9f8` | `ALLOW` `0.9183` (`18:31:43Z`) | `PASS` (3p) | `ZERO_REJ` | **`PASS`** (`rej=0`, `ar12=T`) | `C1=NEEDS_FIX(29)` / `C2=PASS(13)` (`C1_TREE_SHA_DRIFT` + ACP exit) |
| `fractal-intel-mcp@7cfbe31` | `ALLOW` `0.9683` (`18:21:05Z`) | `PASS` (4p) | `ZERO_REJ` | `REJECTED` (`AR05`, `KEY2`) | `C1=NEEDS_FIX(32)` / `C2=REFUTED(6)` (`C1_TREE_SHA_DRIFT` + ACP exit) |
| `fasb-cli@fa9d16e` | `ALLOW` `0.9167` (`18:31:35Z`) | `PASS` (3p) | `ZERO_REJ` | `REJECTED` (`2×AR05`, `KEY2`) | **`C1=NEEDS_FIX(25)` / `C2=REFUTED(16)`** (`ZERO_DOWNGRADE_BLOCKED`) |
| `fisb-cli@ecc56b5` | `ALLOW` `0.9311` (`18:17:43Z`) | `PASS` (3p) | `ZERO_REJ` | `REJECTED` (`AR05`, `KEY2`) | **`C1=NEEDS_FIX(47)` / `C2=REFUTED(11)`** (`ZERO_DOWNGRADE_BLOCKED`) |
| `fic-runtime-v2@6f81b7e` | `ALLOW` `0.8834` (`18:25:37Z`) | `PASS` (3p) | `ZERO_REJ` | `REJECTED` (`KEY2` + Macro `AB_TIMEOUT_DEFAULT_HALVED`) | `C1=NEEDS_FIX(42)` / `C2=PASS(16)` (`C1_TREE_SHA_DRIFT`) |
| `afmc-v2@db99f6a` | `ALLOW` `0.8809` (`18:31:57Z`) | `PASS` (3p) | `ZERO_REJ` | `REJECTED` (`AR05`, `KEY2`) | **`C1=NEEDS_FIX(33)` / `C2=REFUTED(18)`** (`ZERO_DOWNGRADE_BLOCKED`) |
| `jesl-v3-kernel@902fabe` | `ALLOW` `0.9668` (`18:03:32Z`) | `PASS` (3p) | `ZERO_REJ` | `REJECTED` (`AR05`, `KEY2`) | **`C1=REFUTED(16)` / `C2=REFUTED(31)`** (`ZERO_DOWNGRADE_BLOCKED`) |

### 2.3 Verified `IMMUTABLE_ZONES` SHA-256 Pins & Phase 3 Red-Team Evidence
| Frozen File (`fractal-architecture-core`) | Disk SHA-256 (16-hex) | Expected / Status |
| :--- | :--- | :--- |
| `fac-ts/src/cauchy.ts` | `255165ed5c673a10` | `255165ed5c673a10` — **MATCH** |
| `fac-ts/src/decision_matrix.ts` | `99e22f8e2110ac8c` | `99e22f8e2110ac8c` — **MATCH** |
| `fac-ts/src/tensor.ts` | `171b2646d98c698c` | `171b2646d98c698c` — **MATCH** |
| `fac-py/src/fac_core/decision_matrix.py` | `50a088a5daefc16f` | Verified directly on disk |
| `fac-py/src/fac_core/tensor.py` | `bd4b31c0c5833369` | Verified directly on disk |

- **Phase 3 Red-Team Highlights (`phase3_redteam_ledger.json`):** `RT-01` `fasb` (`rc=0`/`rc=2 FASB_INVALID_ARGS`), `RT-02` `fisb` (`rc=0`/`rc=2 FISB_AU_SUBSTRATE_ZERO`), `RT-03` `fia-fta-core` (`rc=0`/`rc=2 DEGENERATE_AXIS_VARIANCE`), `RT-04` `afmc-v2` (`rc=0`/`rc=2 AFMC_BROKEN_REF`), `RT-05` `fic-boot-conduit` (`FIC_BOOT_INVALID_STDIN_JSON`), `RT-06-TS` brain-core dead `:19999` (`rc=2 SYSTEMONE_GATE_UNAVAILABLE HARD_DENY`), `RT-07` `fac_core` (`total_params: 272` / `rc=2 YAML_FORBIDDEN`), `RT-08` `fia-engine` all `-Infinity` (`rc=2 HARD_VETO SCHEMA_MISMATCH`).
- **Live Post-Rotation Diagnostic Output (Dec 27 Verification):**
  - `fractal-architecture-core`: `verify_sig(pb1) -> (False, "HMAC_TAMPERED_PB1")`; `rec_tree=e2306dc49bb7` vs `live_tree=e91295bc73b7` (`match=False`).
  - `jesl-v3-kernel`: `verify_sig(pb1) -> (False, "HMAC_TAMPERED_PB1")`; `rec_tree=85260114ec7c` vs `live_tree=4c56b9676637` (`match=False`).

- **Additional Verified Green Checkpoints:** `pbt1:` total `31/31` mutants killed; `tg1:` `9/9` `key2=ZERO_CONTRADICTIONS`; `fic-runtime-v2/blind_ab_receipt.json` `BLIND_CAUSAL_AB_PASS` (`blind_ab_delta=+0.9114`, vs earlier Round-1 `+0.8613`); Phase 3 Red-Team Ledger `18/18` (`RT-01..RT-10`, expanded from Round-1 `16/16`); `fate replay-fraud` `24/24` (`ZERO_NON_AGY_PATH_LEAKS_OK`); Desktop `fi_substrate_health` MCP `12/12`.
- **Superseded Summary Caveat (`phase2_r2_summary.json`):** `phase2_r2_summary.json` (`mtime 2026-12-27T18:03:38Z`, showing `8/9 HARD_DENY`, `1/9 ALLOW`) is an **earlier superseded summary artifact** overridden by the individual per-repo `phase_b_receipt.json` files (`18:03:32Z–18:50:59Z`, `9/9 ALLOW`, `0.8408..0.9683`).
- **Why Round-2 Is `VERIFIED WITH CAVEATS` (Zero Spin!):**
  1. **Phase 5 ARG:** Only **`2/9`** `ZERO_REGRESSIONS_DETECTED` (`fractal-architecture-core`, `fia-fta-core`); `7/9` fail (`AR05` test census, `AR01` on `fia-engine`, `KEY2_SYSTEMONE_DIFF_REJECTED`, Macro `AB_TIMEOUT_DEFAULT_HALVED` on `fic-runtime-v2`). *Note: `phase5_arg_r2_summary.json` reports `elapsed_s: 0.0` for `fia-engine`, `fia-fta-core`, and `fractal-intel-mcp` because it reused cached AR receipts.*
  2. **Phase 6A Thanatos C1/C2:** **`0/9` `RELEASE_GATE_UNLOCKED`** — `4` completed runs with real open findings (`fasb-cli`, `fisb-cli`, `afmc-v2`, `jesl-v3-kernel`), `4` OpenCode ACP upstream crashes (**`2× code=1 sig=null`** on `fractal-architecture-core`, `fia-fta-core` + **`2× code=null sig=SIGKILL`** on `fia-engine`, `fractal-intel-mcp`) plus **`fic-runtime-v2` fenced-JSON truncation (`Unterminated string starting at: line 18 column 19`)**, leaving stale `C1_TREE_SHA_DRIFT` receipts (`fia-engine`, `fia-fta-core`, `fractal-intel-mcp`, `fic-runtime-v2`) and `1` completely missing (`fractal-architecture-core`).
  3. **Cryptographic Rotation & Tree-SHA Drift (Scout 8 Live Catch):** `fate_v42/state/hmac.key` rotated at **`2026-12-27T19:29:03.321524+00:00`** — **38–86 minutes AFTER** every Round-2 `pb1:`/`pbt1:` receipt (`18:03:32Z–18:50:59Z`). Live check confirms `verify_sig(..., prefix="pb1")` returns `HMAC_TAMPERED_PB1` AND `compute_tree_sha256` drifted (`fractal-architecture-core`: `e91295bc73b7 != e2306dc49bb7`; `jesl-v3-kernel`: `4c56b9676637 != 85260114ec7c`).

## 3. Why Base Weights / Naive Systems Fail Here (`impulse_root`)
The single most seductive failure mode after 6 rounds of debugging is **premature closure spin**: citing the green Phase 1–3 numbers (`9/9 ALLOW`, `31/31 mutants`, `18/18 RT`) while quietly burying `0/9` C1/C2 unlocks, truncated excerpts, or a post-run `hmac.key` rotation. GFY's independent Phase 6B audit exists specifically to force the author to report the **ugly live truth verbatim**.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Live Reality / Caveats
- **Earlier Round-1 Audit vs. Live HEADs:** `phase6b_independent_audit.md` captured Round-1 HEADs (`d7173b2`, `46566f5`, `74a67b2`, etc.) where `arg_full` failed `9/9` on `AR-12` cross-hash mismatch. Round-2 fixed `ar12=True` across all 9 repos and pushed new HEADs (`0be1d62`..`902fabe`), exposing the remaining `7/9` ARG and `0/9` C1/C2 blockers listed above.
- **Un-reconciled `phase3_redteam_ledger.json` Truncation:** Earlier Round-1 `RT-06-PY` and `RT-08` excerpts truncated at 220 chars, hiding trailing assertion tokens in the ledger file alone.
- **Key Rotation Discipline:** Never re-calibrate `cal1:` in the middle of a signing batch without re-running `pb1:`/`pbt1:`/`ab1:`/`tg1:`/`ar1:` under the same `hmac.key` epoch — otherwise every prior signature invalidates simultaneously.

## 5. Cross-System Integration Table
| Coupled System | GFY Phase | Artifact / Gate |
| :--- | :--- | :--- |
| [[fas-sys-15-theatricality-and-anti-regression-gates]] | Phase 1 & Phase 5 | `tg1:` (`9/9`) + `ar1:` (`2/9` live R2) |
| [[fas-sys-13-mpse-pbt-kernel-stage15-engine]] | Phase 2 (Stage 1.5) | `pbt1:` (`9/9`, `31/31` mutants killed) |
| [[fas-sys-14-fate-v44-adversarial-dogfood-engine]] | Phases 2, 3, 6A | `pb1:` (`9/9`), `replay-fraud` (`24/24`), Thanatos (`0/9`) |
| [[fas-sys-16-paragon-truth-gate-v11-and-systemone-sopk-v3]] | Phases 1–3 | `:8090` `gemini-decision-2` Key-2 & `RT-06` probes |

## 6. Operational Commands & Mechanical Verification Gates
```bash
# Re-verify live Round-2 pb1: HMAC & tree_sha256 parity (reveals 19:29Z key rotation)
python3 -c 'import json,sys; from pathlib import Path
sys.path.insert(0,"$FRACTAL_HOME/tools/agy-container-test")
from fate_v42.ledger_store import verify_sig,compute_tree_sha256
sd=Path("$FRACTAL_HOME/tools/agy-container-test/fate_v42/state")
d=json.loads(Path("$FRACTAL_HOME/reports/gfy_fractal_stack_v44/fractal-architecture-core/phase_b_receipt.json").read_text())
print(verify_sig(d,prefix="pb1",state_dir=sd))'
```
- **Closure Roadmap to 100% GFY Unlock:** (1) Resolve `AR05`/`AR01`/`KEY2` & `AB_TIMEOUT_DEFAULT_HALVED` across the 7 open ARG repos; (2) Fix the 4 OpenCode ACP crashes and clear C1/C2 findings across all 9 repos (e.g., `jesl-v3-kernel` `systemone-8090.ts:81` raw `fetch`, `afmc-v2` fixed timeouts, `fic-runtime-v2` cursor optionality); (3) Re-run `pb1:`/`pbt1:`/`ab1:`/`tg1:`/`ar1:`/`c1:`/`c2:` atomically under a **single** `hmac.key` epoch + unified `compute_tree_sha256` `IGNORE_DIRS`.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Counterexample 1 (Premature Green Claim):** Declaring the Fractal Stack "100% GFY-verified" from Phase 1–3 receipts ignores `0/9` C1/C2 unlocks and `HMAC_TAMPERED_PB1` post-rotation.
- **Counterexample 2 (Summary Staleness):** In Round-1, `phase6a_c1c2_summary.json` reported `fia-engine` as `NEEDS_FIX`/`REFUTED` while live disk held `REFUTED`/`PASS` — always verify raw per-repo receipt files directly.
- **Counterexample 3 (Key Rotation Mid-Flight):** Regenerating `fate_v42/state/hmac.key` at `19:29:03Z` immediately invalidated `18:03–18:50Z` `pb1:` signatures across all 9 repos.
- **Related Cards:** [[fas-sys-13-mpse-pbt-kernel-stage15-engine]], [[fas-sys-14-fate-v44-adversarial-dogfood-engine]], [[fas-sys-15-theatricality-and-anti-regression-gates]], [[fas-sys-16-paragon-truth-gate-v11-and-systemone-sopk-v3]], [[fas-ep-11-phase6a-synthetic-probe-and-hmac-rotation-truth]], [[fas-dec-08-honest-spec-vs-code-drift-and-closure-roadmap]], [[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]].
- **Provenance:** [[src-fas-10-fate-v44-tg-arg-and-gfy-gauntlet]], [[src-fas-12-semantica-90-decisions-and-dec27-receipts]].
