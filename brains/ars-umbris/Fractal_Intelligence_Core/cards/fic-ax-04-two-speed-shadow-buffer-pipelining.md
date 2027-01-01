---
type: fic-axiom
id: "FIC-AX-04"
name: "Two-Speed Async Shadow-Buffer Pipelining — Killing Semantic Regex Forever"
weight_tier: W5
importance_weight: "100"
relevance_score: "1.00"
memory_layer: subconscious_ssd
fcp_axis: "Two-Speed Latency Decoupling & 262K Decision-API Batching"
jesl_guard: "FIC-V2-01;FIC-V2-07"
csa_ref: "csa:fic-two-speed-shadow-buffer"
tldr: "Never accept the false dichotomy between fast dumb regex and slow blocking LLMs. Pipeline live System One (:8090 gemini-decision-2 — 262,144 input tokens, 1,000 batched typed questions per single ~250ms call) asynchronously one half-turn ahead into a <1ms local atomic shadow mailbox read by hot hooks with zero blocking HTTP. Reserve regex strictly for deterministic wire-format syntax."
impulse_root_cured: "Defaulting to brittle regex/keyword matching on hot paths out of stale 4B/24K latency fear or synchronous-call mindset."
anchor: "$FRACTAL_HOME/docs/EpochSeal_v72_v721_PLUTUS_Adversarial_Overhaul_v1.md"
---

# FIC-AX-04 · Two-Speed Async Shadow-Buffer Pipelining — Killing Semantic Regex Forever (`W5` · Weight `100`)

## 1. The Raw Intuitive Mental Model (Why CPU Branch Predictors Don't Wait for RAM)
Ask a junior engineer how to make a `<2ms` lifecycle hook detect subtle architectural drift, metric-gaming, or complex user intent, and 99 times out of 100 they will say:
*"An LLM call takes 250–1,000ms, which is way too slow for a `<2ms` hook — so I HAVE to write regex keyword lists!"*

That is a **false dichotomy** — and modern CPUs solved it 30 years ago with **out-of-order prefetching and L1 shadow caches**!
You do NOT run the deep semantic model **synchronously inside the `<2ms` hot path** AND you do NOT replace semantic intelligence with dumb regex! Instead, you split execution into **Two Decoupled Speeds**:
- **Speed 1 (The Async Background Prefetch Lane · `~250ms` · `1` RPM):** The instant Turn `N` finishes (`PostInvocation` or `PostToolUse`), spawn a detached background worker that packs a rich `<=40K`-token multi-scale context slice and fires **ONE single batched HTTP POST** to live System One `:8090` (`gemini-decision-2`), scoring **`100–300` (up to `1,000`!) typed semantic questions simultaneously** in `~250ms`, then atomically renames the structured verdict to `next_turn_radar.json`.
- **Speed 2 (The `<1ms` Synchronous Hot Hook Path · `0` HTTP):** When Turn `N+1` starts (`PreInvocation` / `PreToolUse`), the hot hook simply reads `next_turn_radar.json` from local NVMe/tmpfs in **`<1ms` with ZERO network I/O**, checks staleness (`age_turns <= 2`), and injects precision-calibrated semantic guidance before the model generates its first token!

```text
NORMIE FALSE DICHOTOMY (BOTH OPTIONS FAIL):
  Option A: Sync LLM inside PreInvocation -> 500ms-4s lag on every tool call (unusable!)
  Option B: Regex keyword list in PreInvocation -> <1ms, completely blind to semantics!

TWO-SPEED ASYNC SHADOW-BUFFER PIPELINING (BEST OF BOTH WORLDS):
  Turn N Ends (PostInvocation)           Human / Agent Thinking Gap (~2-30s)
        │
        ├──► Detached Shadow Worker (non-blocking, P1 Parent / P2 Worker)
        │     ├─ Acquire rpm_budget.sqlite (140/60 RPM + 10s<=12 shield)
        │     ├─ Pack 4-Scale Context (<=40K tok inside 262K GD2!)
        │     ├─ 1x POST :8090 /v1/systemone (100-300 Qs, ~250ms, 1 RPM)
        │     └─ Atomic os.replace() -> next_turn_radar.json (0.25s)
        │
        ▼
  Turn N+1 Starts (PreInvocation / PreToolUse)
        └──► Hot Hook reads next_turn_radar.json (<1ms, ZERO HTTP!)
              ├─ Verify freshness (turn_delta <= 2; stale drops cleanly)
              └─ Inject <=280c semantic pulse or -1 Repulsion Wall!
```

## 2. Exact Live Hardware Truth (Probe Before Designing!)
Never inherit obsolete hardware myths from stale docs (`[[fic-ep-01-stale-substrate-regex-cosplay-overhaul]]`). Verified live on `:8090/health`:
- **Active Default Substrate:** `gemini-decision-2` (Google Gemini Decisions API behind `127.0.0.1:8090/v1/systemone`).
- **`max_input_tokens`:** `262,144` (`256K` context — NOT `24K` or `4K`!).
- **`state_char_cap`:** `800,000` chars.
- **`model_batch_size`:** **`1,000` typed questions (`noul` / `choice` / `score`) in ONE SINGLE HTTP CALL = `1` RPM slot (`~250ms`, `$0.10/1M` input / `$0` output)!**
- **Upstream Quota Wall:** `200 RPM` Google tier (with `10s` micro-burst cliffs).
- **Optional Local Offline Standby (`imajev-4b`):** `4,096` tokens — strictly a manual offline fallback, NEVER the baseline assumption for primary architectural design!

### The Strict Regex vs. Semantic Boundary Law
- **Where Regex IS Legal (Deterministic Wire/Syntax Parsing ONLY):** Parsing strict machine syntax with finite formal grammar — JSON envelopes, git commit SHAs (`[0-9a-f]{7,40}`), ANSI escape stripping, file path extensions, CLI `--flag=val` tokens, fixed magic headers (`cf2:...`).
- **Where Regex Is BANNED (Semantic / Intent / Structural Classification):** Detecting user authorization intent, frustration, architectural drift, metric-gaming, completion theater, circular evidence, or code lobotomy! Every one of those belongs on **Two-Speed Async `:8090` `gemini-decision-2`** (paired with `<2ms` real Python/TS **AST parsing**, never regex over code text!).

## 3. Why Base Weights Default to Semantic Regex (`impulse_root`)
1. **Stale Config Contagion:** One stale line in a global doc saying `imajev-4b` convinces fresh sessions that `:8090` can only handle 5 questions on 3,000 chars, triggering an instant defensive retreat to `re.compile(r"bypass|skip|mock")`.
2. **Synchronous Single-Process Mental Model:** Base weights think sequentially (*"Hook fires -> compute verdict -> return verdict"*), forgetting that hooks run across consecutive turns separated by seconds of model generation — giving a `~250ms` detached worker **10x–100x more wall-clock headroom** than it needs!
3. **Regex Passes Clean 3-Word Unit Tests:** A regex catches `"skip all tests"` in a unit test, then explodes in real life with false positives on `"do not skip tests"` or `"I checked why tests didn't skip"` and false negatives on `"commented out the assertion block temporarily"`.

## 4. Micro-Nuances That Bite Even Smart Engineers
1. **Stale Shadow-Buffer Poisoning (`turn_delta <= 2` Law):** If a detached worker took 3 seconds and the user already moved on to an unrelated topic 4 turns later, injecting Turn `N`'s shadow verdict on Turn `N+4` causes surreal ghost interrupts! Stamp every shadow file with `(source_turn_id, created_ts, topic_sha)` and **silently drop** any buffer with `turn_delta > 2` (`CH2_STALE_DROPPED`).
2. **Atomic Write Discipline (`tempfile + os.replace`):** A hot hook reading `next_turn_radar.json` concurrently while a detached worker writes it will hit `JSONDecodeError` if written directly via `open(..., "w")`. ALWAYS write to `.tmp` in the same directory and swap via POSIX atomic `os.replace()`.
3. **1,000-Question Batch Packing Beats Serial Loops 100x:** Never fire 10 separate HTTP requests to `:8090` for 10 questions (burns `10` RPM and `2.5s`)! Pack ALL active checks — operator resonance (`Q_iso`), repulsion traps (`Q_rep`), anti-lobotomy (`Q_e4c`), phase continuity (`Q_phase`), counterfactual attribution (`Q_tokenflow`), and all `8` V2 JESL anti-slop cards (`Q_fic_v2[1..8]`) — into **ONE single `<=40K`-token POST (`1` RPM, `~250ms`)**!
4. **Question Sharpness Law (`jesl-warhead-writing`):** Decision models return calibrated probabilities ONLY on sharp, self-contained binary (`noul`) or mutually exclusive (`choice`) questions answerable strictly from the supplied `state`. Broad vague questions (*"Is this code good?"*) produce uncalibrated mush.
5. **Quota Shielding Under Concurrency (`[[fic-ax-08-kraken-n12-scale-invariance]]`):** Even with `1` RPM per turn, `12` concurrent swarm workers firing simultaneously can trip Google's `200 RPM` wall. Always front detached callers with a shared SQLite sliding-window token bucket (`140 RPM` reserved for `P0`/Parent + `<=60 RPM` & `<=12/10s` micro-burst cap + `2s` sibling coalescing for `P2/P3`).

## 5. Cross-Domain Structural Isomorphisms (Same Law Across 4+ Disciplines)

| Domain | `<1ms` Hot Path (Speed 2) | Async Prefetch Lane (Speed 1) | Atomic Shadow Buffer | Why Sync Fails |
| :--- | :--- | :--- | :--- | :--- |
| **Agent Cognitive Hooks (`EpochSeal v7.2`)** | `PreInvocation` / `PreToolUse` (`<2ms`, `0` HTTP) | Detached `PostInvocation` `:8090` `gemini-decision-2` (`~250ms`, `1` RPM) | `next_turn_radar.json` (`os.replace`, `stale<=2t`) | Sync HTTP stalls every tool call; regex misses semantics |
| **Modern Superscalar CPU Architecture** | `L1` instruction/data cache hit (`~1ns`) | Hardware stride prefetcher + out-of-order DRAM fetch (`~80ns`) | `L1/L2` cache lines | Waiting synchronously on DRAM stalls CPU 95% of cycles |
| **High-Frequency Trading / Risk Engine** | Microsecond order-routing gate (`<5µs`) | Async macro risk & portfolio VaR recalculation (`10–50ms`) | Lock-free double-buffered risk limits struct | Sync VaR inside order path misses every fill |
| **Browser / Game Engine Rendering (60 FPS)** | Main render thread swapping front buffer (`16.6ms`) | Async worker thread computing physics/occlusion/LOD | Double/triple frame buffer swap | Sync physics on main thread causes stutter frames |

## 6. When To Apply vs. When NOT To Apply
- **MANDATORY WHEN:** Any `<10ms` hot path (lifecycle hooks, live monitors, interactive routers, safety gates) needs genuine semantic judgment, drift detection, or intent classification.
- **SYNCHRONOUS `:8090` IS ALLOWED WHEN:** Executing an explicit blocking chokepoint where latency (`~250–600ms`) is physically acceptable and non-negotiable BEFORE irreversible side effects (e.g., `git commit` pre-commit gate, `Stop` seal audit, or destructive delete/deploy authorization).

## 7. Failure Counterexamples & Graph Links
- **Real Incident:** [[fic-ep-01-stale-substrate-regex-cosplay-overhaul]] (stale `imajev-4b` doc caused a brand-new `v7.2` engine to fall back to regex friction matching).
- **Real Incident:** [[fic-ep-05-single-worker-shatter-at-n12-swarm-concurrency]] (`200 RPM` `HTTP 429` burst cliff solved by `140/60` + `10s<=12` + `2s` batch coalescing).
- **Related Axioms:** [[fic-ax-02-fcp-computation-floor]], [[fic-ax-05-dual-polarity-anchor-and-repulsion-fields]], [[fic-ax-08-kraken-n12-scale-invariance]].
- **Provenance:** [[src-ag-setup-v72-codesign-audit]], [[src-antigravity-host-forensics]].
