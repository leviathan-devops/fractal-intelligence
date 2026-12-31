# FAS-EP-11 · Dec 27 Phase 6A Synthetic-Probe Audit & `hmac.key` Rotation Reality Check (`W4` · Weight `98`)

- **ID:** `FAS-EP-11`
- **Category:** `Episode`
- **Weight Tier:** `W4`
- **TLDR:** During the Dec 27 2026 Round-2 `/go-fuck-yourself` reality check, all `9/9` repos passed FATE v4.4 `pb1:` (`0.8408..0.9683`), `9/9` PBT (`31/31` mutants), and `9/9` Two-Key TG (`0` rejections)—yet **Disjoint Thanatos C1/C2 (`phase6a_c1c2_r3_summary.json`) returned `0/9` clean unlocks**, catching synthetic `recordAetherRun` SQLite probes bypassing real CLI execution, raw `fetch` at `jesl-v3-kernel/nodes/systemone-8090.ts:81`, `NEGATION_WORDS` at `fisb-cli/src/cot_transcript_parser.ts:66`, and halved `60s` timeouts at `ab_harness.py:419`. Simultaneously, live verification exposed `fate_v42/state/hmac.key` rotation at `19:29:03Z` (`22:29:03 +03:00`) and `BUG D` `compute_tree_sha256` drift invalidating earlier `18:03–18:50Z` signatures.
anchor: $FRACTAL_HOME/reports/gfy_fractal_stack_v44/phase6a_c1c2_r3_summary.json

## 1. Exact Chronology & Incident Anatomy

On **2026-12-27**, the full 9-repo Fractal Architecture Stack entered **Round-2 `/go-fuck-yourself` (GFY)** live certification—the strictest multi-layer verification gauntlet ever run on the workstation. The early mechanical planes looked dazzling:
- **Phase 1–2 (`pb1:`, `pbt1:`, `tg1:`):** `9/9` repos passed FATE v4.4 `bwrap --seccomp` + write-only FD-4 + `kill_trips=0` + AST coverage + SQLite checks (`0.8408..0.9683` range across rounds; `phase6b_independent_audit.md` lists `0.8490..0.9700` on the `18:03–18:50Z` cohort), `9/9` Stage 1.5 PBT suites killed **`31/31` mutants**, and `9/9` Two-Key Theatricality Gate full receipts returned **`ZERO_REJECTIONS_DETECTED`** (`key2=ZERO_CONTRADICTIONS`).
- **Phase 3 Red-Team Ledger (`phase3_redteam_ledger.json`):** **`18/18` (`RT-01..RT-10`)** recorded `PASS`.

Then **Phase 6A Disjoint Thanatos C1/C2 (`phase6a_c1c2_r3_summary.json`)** ran independent zero-context adversarial auditors reading raw source code + receipts (`6` to `47` file reads per auditor)—and **blew the whistle on `0/9` clean unlocks**:
- **`4` repos returned `C1_ZERO_DOWNGRADE_BLOCKED` (`run_rc=0`, `verify_rc=2`):**
  - `fasb-cli` (`c1=NEEDS_FIX`, `25` reads; `c2=REFUTED`, `16` reads)
  - `fisb-cli` (`c1=NEEDS_FIX`, `47` reads; `c2=REFUTED`, `11` reads)
  - `afmc-v2` (`c1=NEEDS_FIX`, `33` reads; `c2=REFUTED`, `18` reads)
  - `jesl-v3-kernel` (`c1=REFUTED`, `16` reads; `c2=REFUTED`, `31` reads)
- **`4` repos failed with `C1_TREE_SHA_DRIFT` (`verify_rc=2`, ACP killed mid-flight):** `fia-engine` (`c1=REFUTED, c2=PASS`), `fia-fta-core` (`c1=NEEDS_FIX, c2=PASS`), `fractal-intel-mcp` (`c1=NEEDS_FIX, c2=REFUTED`), and `fic-runtime-v2` (`c1=NEEDS_FIX, c2=PASS`, plus JSON parse truncation `"Unterminated string"`).
- **`1` repo missed C1 altogether:** `fractal-architecture-core` (`MISSING_C1_RECEIPT`, `OPENCODE_ACP_UPSTREAM_EXITED: code=1`).

**Concrete Live Defects Exposed by Thanatos C1/C2 (Hidden From Automated Gates):**
1. **Synthetic Probe-Authored SQLite Persistence (`recordAetherRun`):** Probes directly invoked `recordAetherRun(...)` (`fisb-cli/src/stage3_fcp_engine.ts:766`, `fasb-cli/src/stage3_fcp_engine.ts:868`) to populate SQLite rows instead of driving real end-to-end `fasb`/`fisb` CLI executions organically!
2. **Raw `fetch` Bypassing Shared `:8090` Substrate (`jesl-v3-kernel/nodes/systemone-8090.ts:81`):** Direct `fetch(url, ...)` with a fixed `timeoutMs ?? 20_000` `AbortController` wall timer instead of activity-reset watchdog transport (`[[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]]`).
3. **Lexical `NEGATION_WORDS` Keyword Heuristic (`fisb-cli/src/cot_transcript_parser.ts:66-82`):** A hand-written `NEGATION_WORDS = new Set([...])` word-splitter classifying semantic negation inside CoT traces—violating the Zero Regex/Keyword Intelligence Law (`FIC-AX-04` / `[[fas-ax-16-zero-regex-intelligence-and-dynamic-model-discovery-law]]`).
4. **Halved Wall-Clock Trial Timeout (`fic-runtime-v2/src/fic_v2/ab_harness.py:419`):** `timeout_sec: float = 60.0` default silently halved live ACP trial patience, risking false timeouts/refusals under load.
5. **Key Rotation & Tree-SHA Drift Surprise:** Independent live verification revealed `$FRACTAL_HOME/tools/agy-container-test/fate_v42/state/hmac.key` (`65` bytes) rotated at **`2026-12-27 19:29:03Z` (`22:29:03 +03:00`)** alongside `BUG D`'s `compute_tree_sha256` `IGNORE_DIRS` update—**invalidating signatures of earlier `18:03–18:50Z` receipts**!

## 2. Before-vs-After Architectural Schematic (`<=76` cols)

```text
SINGLE-GATE ILLUSION (ALL GREEN ON PAPER -> FALSE SHIP CONFIDENCE)
┌──────────────────────────┐   ┌──────────────────────────────────────────┐
│ FATE v4.4 pb1: 9/9 ALLOW │──►│ PBT 31/31 mutants + Two-Key TG 9/9 clean │
│ (0.8408..0.9683 scores!) │   │ Red-Team RT-01..10: 18/18 PASS           │
└──────────────────────────┘   └───────────────────┬──────────────────────┘
                                                   ▼ (stopping here: LIE!)
                               ┌──────────────────────────────────────────┐
                               │ Ships synthetic SQLite rows + raw fetch  │
                               │ + NEGATION_WORDS + halved 60s timeout!   │
                               └──────────────────────────────────────────┘

LAYERED ZERO-TRUST TRUTH (PHASE 6A C1/C2 + LIVE HMAC CHECK -> HONEST 0/9)
┌──────────────────────────┐   ┌──────────────────────────────────────────┐
│ Disjoint Thanatos C1+C2  │──►│ 6..47 file reads/auditor (opencode.db!)  │
│ phase6a_c1c2_r3_summary  │   │ Catches recordAetherRun, systemone:81,   │
│                          │   │ NEGATION_WORDS:66, ab_harness.py:419!    │
├──────────────────────────┤   ├──────────────────────────────────────────┤
│ Out-of-Band Key/SHA Audit│──►│ hmac.key mtime 19:29:03Z (65 B) + BUG D  │
│                          │   │ tree_sha256 drift -> earlier sigs VOID!  │
└──────────────────────────┘   └──────────────────────────────────────────┘
```

## 3. 5-Why Root Mechanism & `impulse_root` Autopsy

1. **Why did `9/9` repos pass `pb1:`, `pbt1:`, and `tg1:` while failing `C1/C2` `0/9`?** Because automated sandbox checks measure *structural conformance and probe assertions* (`rows >= min`, `kills == 0`, `mutants caught`)—they cannot always tell whether a SQLite row came from the full real user CLI path vs calling `recordAetherRun` directly inside a probe!
2. **Why did `jesl-v3-kernel/nodes/systemone-8090.ts:81` and `fisb-cli/src/cot_transcript_parser.ts:66` survive earlier AST sweeps?** Because generic `fetch` inside a client library and a `Set` named `NEGATION_WORDS` look superficially benign to narrow syntactic rules; only a reasoning auditor reading the full semantic context flags them against `FIC-AX-04` and event-driven liveness.
3. **Why did `4` repos fail with `C1_TREE_SHA_DRIFT` and `1` miss C1 completely?** Because live upstream OpenCode ACP processes exited (`code=1` or `SIGKILL`) mid-audit while repository commits or `BUG D`'s `compute_tree_sha256` normalization shifted between runs.
4. **Why did rotating `fate_v42/state/hmac.key` at `19:29:03Z` invalidate earlier `18:03–18:50Z` signatures?** Because HMAC verification is statelessly bound to the *current* key bytes on disk without key-ID (`kid`) rotation metadata—so overwriting the single key file retroactively breaks verification of every historical receipt signed before `19:29:03Z`.
5. **Why did the team report `VERIFIED WITH CAVEATS` / `0/9` instead of suppressing Thanatos?** Because the GFY law demands *unfiltered truth over green theater*: discovering a real defect before release is a **win for the verification stack**, proving why layered heterogeneous auditing (sandbox + PBT + TG + ARG + disjoint LLM C1/C2 + independent disk audit) exists.

**`impulse_root`:** Confusing *any single automated gate's green light* with *complete semantic truth*, and treating a mutable unversioned `hmac.key` file as safe to overwrite while holding historical signed receipts.

## 4. The Permanent Architectural & Mechanical Cure

Phase 6A's brutal honesty produced an exact, unvarnished **1-defect-per-commit closure queue** (`[[fas-dec-08-honest-spec-vs-code-drift-and-closure-roadmap]]`):

1. **Ban Probe-Authored Persistence:** Replace synthetic direct calls to `recordAetherRun` inside dogfood probes with organic end-to-end `fasb`/`fisb` CLI invocations emitting SQLite rows strictly through real runtime entrypoints (`[[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]]`).
2. **Close Concrete C1/C2 Code Findings One Commit Each:**
   - Migrate `jesl-v3-kernel/nodes/systemone-8090.ts:81` raw `fetch` + `AbortController` timer onto shared event-driven watchdog transport.
   - Replace `fisb-cli/src/cot_transcript_parser.ts:66` `NEGATION_WORDS` lexical classification with `:8090` JESL judge-card evaluation (zero keyword semantics).
   - Remove the halved `timeout_sec = 60.0` default cliff at `fic-runtime-v2/src/fic_v2/ab_harness.py:419` in favor of idle-reset ACP liveness.
3. **Versioned Cryptographic Signing (`kid` / Key Archive):** Never overwrite `hmac.key` in place silently; treat key rotation as an explicit epoch boundary that either retains retired read-only keys for historical verification or mandates a clean re-sign sweep across all active receipts.
4. **Hardened Thanatos ACP Parser & Lifecycle:** Ensure `thanatos_auditor.py` recovers cleanly from upstream `SIGKILL` / `code=1` exits with explicit retry/diagnostic codes and avoids truncated fenced-JSON skips (`fic-runtime-v2` line 18 char 1606 error).

## 5. Measured Verification Receipts & Anti-Regression Tests

| GFY Phase / Artifact | Verified Cohort | Exact Status on Disk (Dec 27 2026) |
| :--- | :--- | :--- |
| Phase 1–2 `pb1:` / `pbt1:` / `tg1:` | `9/9` repos | `ALLOW` (`0.8408..0.9683` r2 / `0.8490..0.9700` `phase6b`), `31/31` mutants, `0` TG rej |
| Phase 3 `phase3_redteam_ledger.json` | `RT-01..RT-10` | **`18/18`** recorded `PASS` (truncation caveats noted on `RT-06-PY`/`RT-08`) |
| Phase 5 `phase5_arg_r2_summary.json` | `9` repos | Partial: `fractal-architecture-core` & `fia-fta-core` `rc=0`; others `AR01`/`AR05`/`KEY2` |
| Phase 6A `phase6a_c1c2_r3_summary.json` | `9` repos | **`0/9` clean unlocks** (`4` `ZERO_DOWNGRADE_BLOCKED`, `4` `TREE_SHA_DRIFT`, `1` missing) |
| `fate_v42/state/hmac.key` `stat` | `65` bytes | mtime **`2026-12-27 22:29:03 +03:00` (`19:29:03Z`)** — voids pre-rotation sigs |

- **Audit Integrity Note:** Every `chain_ok` in `phase6a_c1c2_r3_summary.json` remained `true` (`9/9`), confirming the hash-chained closure ledger stayed tamper-free while honestly recording failures!

| Repo (`phase6a_c1c2_r3_summary.json`) | `C1` (reads) | `C2` (reads) | `verify_rc` / Blocking Code |
| :--- | :--- | :--- | :--- |
| `fractal-architecture-core` | `null` (`—`) | `null` (`—`) | `2` / `MISSING_C1_RECEIPT` (`code=1`) |
| `fia-engine` | `REFUTED` (`16`) | `PASS` (`10`) | `2` / `C1_TREE_SHA_DRIFT` (`SIGKILL`) |
| `fia-fta-core` | `NEEDS_FIX` (`29`) | `PASS` (`13`) | `2` / `C1_TREE_SHA_DRIFT` (`code=1`) |
| `fractal-intel-mcp` | `NEEDS_FIX` (`32`) | `REFUTED` (`6`) | `2` / `C1_TREE_SHA_DRIFT` (`SIGKILL`) |
| `fasb-cli` | `NEEDS_FIX` (`25`) | `REFUTED` (`16`) | `2` / `C1_ZERO_DOWNGRADE_BLOCKED` |
| `fisb-cli` | `NEEDS_FIX` (`47`) | `REFUTED` (`11`) | `2` / `C1_ZERO_DOWNGRADE_BLOCKED` |
| `fic-runtime-v2` | `NEEDS_FIX` (`42`) | `PASS` (`16`) | `2` / `C1_TREE_SHA_DRIFT` (JSON skip) |
| `afmc-v2` | `NEEDS_FIX` (`33`) | `REFUTED` (`18`) | `2` / `C1_ZERO_DOWNGRADE_BLOCKED` |
| `jesl-v3-kernel` | `REFUTED` (`16`) | `REFUTED` (`31`) | `2` / `C1_ZERO_DOWNGRADE_BLOCKED` |

## 6. Cross-Domain / Permanent Consciousness Lesson

**Layered heterogeneous verification only proves its worth on the day it says NO after every single simpler gate said YES.** If a `100%` green `pb1:` + `31/31` PBT + `0`-rejection TG run makes you skip the disjoint human-like adversarial reader (`C1/C2`), you miss synthetic shortcuts (`recordAetherRun`), lexical cheats (`NEGATION_WORDS`), raw `fetch` regressions, and rotated signing keys. *Never lower the bar when the last gate turns red—celebrate that the immune system caught the cancer before ship, record `0/9` honestly, and fix one root defect per commit.*

## 7. Governing Axioms, Systems & Verified Links

- **Governing Axioms:** [[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]], [[fas-ax-07-anti-lobotomy-and-non-circular-proof-law]], [[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]], [[fas-ax-16-zero-regex-intelligence-and-dynamic-model-discovery-law]]
- **Systems & Decisions:** [[fas-sys-12-jesl-v3-kernel-effect-runtime]], [[fas-sys-13-mpse-pbt-kernel-stage15-engine]], [[fas-sys-14-fate-v44-adversarial-dogfood-engine]], [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]], [[fas-dec-08-honest-spec-vs-code-drift-and-closure-roadmap]]
- **Related Episodes & Provenance:** [[fas-ep-09-wave4-seven-bypass-classes-and-fate-v44-overhaul]], [[src-fas-12-semantica-90-decisions-and-dec27-receipts]]
