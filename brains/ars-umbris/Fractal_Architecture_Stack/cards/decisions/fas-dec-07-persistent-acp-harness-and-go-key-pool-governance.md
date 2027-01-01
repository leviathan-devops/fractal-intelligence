# FAS-DEC-07 · Persistent ACP Harness & Go Key Pool Governance (`W5` · Weight `99`)

- **ID:** `FAS-DEC-07`
- **Category:** `Decision`
- **Weight Tier:** `W5`
- **Lifecycle:** `MIXED` (`SEALED` `55511802` / `PROVISIONAL` `7fae2cb0` awaiting post-Round-2 GFY re-seal)
- **TLDR:** Governs how every agent executes across the Fractal Stack: persistent pooled ACP sessions (`opencode acp` `<= 4` / `agy acp --stdio`), permanent ban on `--print` / headless `opencode run`, `OR-13` (dynamic light tier `Helium` default outside Plutus; `Neon`/`Carbon` reserved for primary/Plutus), `OR-14` (primary Coordinator owns Bibles/Blueprints/Canons), async-parallel `#high` bulk vs `#max` escalation (`31x–68x` speedup), and 4-key OpenCode Go pool (`Coder 1/2/3/X`) HTTP `429` `overloaded` immunity with fail-closed HTTP `503`.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/aether_acp_harness.ts

## 1. Constitutional Context & Decision Thesis

Early Fractal Stack runs burned massive latency, quota, and reliability through three compounding harness mistakes: (1) spawning throwaway `agy --print` or headless `opencode run` subprocesses that lost session state and bypassed hook isolation, (2) running independent audit shards sequentially through `#max` reasoning (`903.4s` for `119,662` CoT tokens to emit `23`-token `CLEAN` replies), and (3) crashing entire multi-hour runs on transient HTTP `429` `overloaded` spikes from a single API key. Meanwhile, delegating canonical Bibles/Blueprints to blind lightweight workers produced thin, hallucinated prose while burning `Carbon`/`Neon` quota unnecessarily on trivial bulk tasks.

`FAS-DEC-07` establishes the canonical **execution harness, model-tier, ownership, and key-pool contract**:

```text
┌──────────────────────────────────────────────────────────────────────┐
│  PRIMARY COORDINATOR (Neon / Carbon — OR-14 Ownership Law)           │
│  Owns 100% of: Bibles, Blueprints, Canons, Final Judgment, Vision    │
└──────────────────┬───────────────────────────────────────────────────┘
                   │  Async-Parallel Fan-Out (Promise.all / Effect.all)
                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│  PERSISTENT ACP SHARD POOL (aether_acp_harness.ts · MAX=4)           │
│  • opencode acp (<=4 persistent)   • agy acp --stdio (DISABLE_HOOKS) │
│  • BANNED: agy --print / headless opencode run / hardcoded codenames │
│  • Bulk shards: #high (31x–68x faster) | Escalation cells: #max      │
│  • OR-13: dynamic light tier (Helium) default outside Plutus         │
└──────────────────┬───────────────────────────────────────────────────┘
                   │  Fail-Closed Quota Shield
                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│  4-KEY OPENCODE GO POOL (Coder 1 / 2 / 3 / X)                        │
│  Transient HTTP 429 overloaded -> rotate + Retry-After backoff       │
│  All 4 exhausted / hard upstream fault -> FAIL-CLOSED HTTP 503       │
└──────────────────────────────────────────────────────────────────────┘
```

**Thesis:** Fast, reliable multi-agent systems never treat model invocations as throwaway shell prints. They reuse persistent typed ACP channels, allocate reasoning effort and model tier by economic physics (`#high` parallel bulk, `#max` bounded escalation), keep intellectual artifacts in primary context, and survive transient `429` bursts without silently swallowing total outages.

## 2. Exact Binding Invariants, Semantica Decision IDs & Rejected Alternatives

| Semantica ID | Graph | State | Bound Constitutional Invariant |
| :--- | :--- | :--- | :--- |
| `55511802` | `afmc` | `SEALED` | `AFMC-GOV-01`: Enforces `OR-13` (dynamic light tier / Hydrogen-Helium floor outside Plutus; heavier tiers reserved for primary/Plutus) & `OR-14` (primary-context ownership of Bibles, Blueprints, Canons, and authoritative specs). |
| `7fae2cb0` | `fasb-fisb-system-brains` | `PROVISIONAL` | Propagates 4-key OpenCode Go cycler (`Coder 1/2/3/X`) across Fractal Stack harnesses with transient HTTP `429` `overloaded` immunity and fail-closed HTTP `503` on total exhaustion. |

**Binding Mechanical Invariants:**
1. `PERSISTENT_ACP_ONLY`: All automated agent calls execute over `AcpShardSessionPool` (`MAX_PERSISTENT_ACP_AGENTS = 4`, `MAX_SHARD_TOKENS = 250_000`) via `opencode acp` or `agy acp --stdio --agent <name>` (`AGY_DISABLE_HOOKS=1`). Single-line `agy --print` and headless `opencode run` are permanently banned.
2. `EFFORT_AND_CONCURRENCY_LAW`: Independent shards `E_dep = empty` execute concurrently (`Promise.all` / `Effect.all(..., { concurrency })`). Bulk/clean shards default to `#high`; `#max` is strictly reserved for bounded escalation cells (`0.35 < score < 0.75`) or hard-proof retries.
   - Verified `opencode.db` telemetry: `#max` sequential `ses_d719d89a9` = `903.4s` (`119,662` CoT tokens) vs `#high` `ses_d71a00797` = `6.6s` (`292` CoT tokens) — **`31x–68x` speedup per turn**.
3. `OR_13_DYNAMIC_LIGHT_FLOOR`: Outside Plutus primary sessions, resolve light/worker tiers dynamically via `agy-resolve-model` (`Helium` minimum floor; `flash_lite` and pre-Gemini-4 `1.*..3.5` permanently banned). Zero hardcoded codenames (`FAS-EP-04`).
4. `OR_14_PRIMARY_ARTIFACT_OWNERSHIP`: Blind or lightweight workers write implementation slices and gather evidence; the **primary Coordinator** owns architectural synthesis, Bibles, Blueprints, Canons, native `read_file` pixel inspection, and final ship judgments.
5. `GO_POOL_429_IMMUNITY_503_FAIL_CLOSED`: Transient HTTP `429` (`overloaded`) rotates across the 4-key OpenCode Go pool (`Coder 1/2/3/X`) honoring `Retry-After` backoff. Total exhaustion or permanent upstream refusal surfaces typed **HTTP `503`** — zero silent fallback to weaker unapproved models or fake `CLEAN` responses.

**Rejected Alternatives:**
- **Throwaway `agy --print` / `opencode run` Subprocesses:** Rejected because each spawn pays cold-start overhead, strips structured NDJSON tool telemetry, drops hook isolation, and encourages brittle stdout scraping.
- **Sequential `for...await` With `#max` Default:** Rejected — wastes `31x–68x` latency and floods thinking budget on trivial `CLEAN` shards.
- **Silent Single-Key Retry Loop or Empty-Result Fallback on `429`:** Rejected because endless retries hang watchdogs while silent fallbacks manufacture false `CLEAN` audit receipts.
- **Hardcoding `DEFAULT_AETHER_MODEL` Without Env/Resolver Override:** Note open caveat at `aether_acp_harness.ts:33` (`"opencode-go/deepseek-v4.1-flash#high"`) — tracked in `FAS-DEC-08` for clean dynamic alignment!

## 3. Why Rejected Paths Fail (`impulse_root`)

When orchestrating multi-worker tasks, engineers default to **whatever invokes easiest from bash** (`subprocess.run(["agy", "--print", ...])`) and **crank every knob to max** ("use `#max` everywhere just to be safe"). Both habits collapse at real production scale:
1. **Sequential `#max` Starvation:** 4 sequential `#max` shards take `15` minutes instead of `15` seconds, triggering wall-clock kills, operator frustration, and pressure to skip audits.
2. **Hardcoded Model Decay:** Every time a provider rotates a model ID or tier (`FAS-EP-04`, 8 recurrences!), hardcoded strings silently break or violate tier floors across 6+ files simultaneously.
3. **Key-Pool Fragility:** A single Go key hitting a 10-second `429` surge aborts a 20-minute Phase 6A audit mid-flight (just like `OPENCODE_ACP_UPSTREAM_EXITED` seen in `phase6a_c1c2_r3_summary.json`), wasting completed work and leaving missing receipts.

## 4. Micro-Nuances, Enforcement Hooks & Override/Supersession Protocol

- **Live Caveat on `aether_acp_harness.ts:33`:** `DEFAULT_AETHER_MODEL` currently holds a literal fallback string `"opencode-go/deepseek-v4.1-flash#high"`, and `phase6a_c1c2_r3_summary.json` recorded 4 `THANATOS_ACP_RPC_ERROR` (`OPENCODE_ACP_UPSTREAM_EXITED: code=1 / SIGKILL`) exits during Round-3 C1/C2 runs — proving persistent ACP supervision & PGID cleanup (`LiveAcpSession` in `afmc-v2`) remain high-priority hardening items (`FAS-DEC-08`).
- **Native Vision Exception to Delegation:** Even under `OR-13`, image/screenshot/PNG/video inspection MUST happen natively via `read_file` in the primary session — delegating image review to text-summarizing subagents is permanently blocked (`PARAGON_IMAGE_SUBAGENT_DELEGATION_REFUSED`).
- **Stable Session IDs & Zero Key Cycling on Zen-Free:** The 4-key Go cycler applies strictly to `/zen/go` OpenCode Go routes — NEVER cycle Go keys onto public `/zen/v1` `*-free` fingerprint lanes.
- **Override / Supersession Protocol:** Re-enabling `--print`, allowing `flash_lite`, stripping `Retry-After` fail-closed `503`, or delegating canonical Bibles away from primary context requires an explicit `W5` Semantica `OVERRIDES` decision against `55511802` signed by the operator.

## 5. Cross-System Impact Table

| System / Component | Harness / Quota Contract | Observed Status (`2026-12-27`) |
| :--- | :--- | :--- |
| `@fac/brain-core` (`aether_acp_harness.ts`) | `MAX_PERSISTENT_ACP_AGENTS=4`, `MAX_SHARD_TOKENS=250_000` | Live (`995L`); L33 fallback tracked in `FAS-DEC-08` |
| `fasb-cli` & `fisb-cli` | Parallel `#high` shards via `AcpShardSessionPool` | Live; `31x–68x` speedup verified |
| `Thanatos` C1/C2 Auditors | Persistent `opencode acp` zero-context auditors | Active; 4 upstream exit/SIGKILL events in R3 |
| `afmc-v2` (`LiveAcpSession`) | Live ACP conformance harness | Open PGID cleanup item (`FAS-DEC-08`) |
| `4-Key OpenCode Go Pool` | `Coder 1/2/3/X` rotation, fail-closed HTTP `503` | `PROVISIONAL` (`7fae2cb0`) |

## 6. Verification & Audit Commands

```bash
# 1. Inspect persistent pool constants & model resolver in aether_acp_harness.ts
sed -n '30,52p' $FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/aether_acp_harness.ts

# 2. Check dynamic model resolver CLI (never hardcode codenames)
command -v agy-resolve-model && agy-resolve-model get light medium || echo "MISSING agy-resolve-model"

# 3. Verify 0 stray agy --print calls in Fractal Stack core sources
rg -n -- "--print" $FRACTAL_HOME/packages/{fasb-cli,fisb-cli,fractal-architecture-core}/src || echo "CLEAN: 0 --print calls"
```

## 7. Provenance & Graph Links

- **Live Anchor File:** `$FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/aether_acp_harness.ts` (`995L`)
- **Related Axioms:** [[fas-ax-10-real-harnessed-agent-execution-law]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]], [[fas-ax-16-zero-regex-intelligence-and-dynamic-model-discovery-law]]
- **Related Systems:** [[fas-sys-02-fac-brain-core-event-driven-substrate]], [[fas-sys-10-afmc-v2-compiler-and-weight-computer-isa]]
- **Related Episodes & Decisions:** [[fas-ep-04-hydrogen-hardcoding-eight-recurrence-war]], [[fas-ep-12-anti-laundering-stage7b-and-compaction-l3-amputation]], [[fas-dec-04-afmc-v3-dual-plane-vm-and-iso-cpp23-phase2]], [[fas-dec-08-honest-spec-vs-code-drift-and-closure-roadmap]]
