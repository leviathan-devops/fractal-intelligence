# BUILD-MPSE-01 · FD-1 Isolation, WAL Persistence & Output Firewall

## 1. Raw Intuitive Mental Model & Contrast Geometry

fractal-intel-mcp is one persistent Bun stdio process exposing 16 typed `fi_*` JSON-RPC 2.0 tools. Intuitively it is a valve-and-ledger machine: every child binary (`fasb`, `fisb`, `bun`, `python3`, `rg`, `ripwire`) is piped into captured buffers, never inherited FD 1; long audits spill into a SQLite WAL job ledger; and an output firewall strips forbidden formats before serialization.

The contrast geometry is a naive MCP wrapper that blocks the stdio loop on a multi-minute audit, lets child banners corrupt FD 1, or returns empty arrays when a substrate is offline. Here, fast tools answer inline and long audits detach into tracked jobs with PGID reaping.

```text
┌────────────────────────────────────────────────────────────┐
│ fractal-intel-mcp · one persistent Bun stdio MCP process   │
│                                                            │
│  agent ──► mcp_server.handleMessage (JSON-RPC 2.0)         │
│                 │                                          │
│                 ▼                                          │
│  tool_validator ──► runtime_layers (16 fi_* tools)         │
│     │                    │                                 │
│     │                    ├──► fac_sdk_bridge  (@fac/core)  │
│     │                    ├──► canon_reader    (O_RDONLY)   │
│     │                    ├──► fta_fia_bridge  (piped exec) │
│     │                    ├──► rg_ripwire_bridge (AST+hash) │
│     │                    └──► brain_job_supervisor         │
│     │                              │                       │
│     ▼                              ▼                       │
│ output_firewall ◄── envelope   job_store (runs.sqlite WAL) │
│     │                              │                       │
│     ▼                              ▼                       │
│ FD-1 JSON-RPC 2.0 only   detached fasb/fisb PGID reaped    │
└────────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

Each guarantee is a falsifiable predicate over runtime state rather than prose. FD-1 purity, inline boundedness, read-only canon, and FAC parity are enforced together.

$$ \text{FD1\_clean} \iff \forall\, l \in \text{stdout}(P),\ \text{JSON.parse}(l) \neq \bot \;\land\; l.\text{jsonrpc} = "\text{2.0}" \;\land\; \text{invalid\_lines} = 0 $$

$$ \text{inline\_bytes}(\text{envelope}) \le 32768 \;\land\; \text{quote\_sha256} = \text{SHA256}(\text{raw slice}) \;\land\; \max|\Delta_{\text{fac}}| \le 10^{-9} $$

$$ \text{status} \in \{\text{QUEUED},\text{RUNNING},\text{DONE},\text{FAILED},\text{TIMEOUT}\} \;\land\; \text{busy\_timeout} = 15000\,\text{ms} \implies \text{WAL\_safe} $$

Thresholds derive from the blueprint: `INLINE_PAYLOAD_CAP_BYTES = 32768`, `SQLITE_BUSY_TIMEOUT_MS = 15000`, `SOPK_RED_FLAG_FLOOR = 0.65`, `FAC_PARITY_TOLERANCE = 1e-9`, `LONG_JOB_DEFAULT_WAIT_MS = 5000`, and `HEALTH_CACHE_TTL_MS = 30000`.

## 3. Base-Weight Failure Root (`impulse_root`)

The base-weight impulse root is the shortcut of treating orchestration as prompt glue: spawning one-shot `opencode run` or regex re-implementations of `BmtcaMatcher`/`DecisionMatrix`/`FcpDag`, inheriting child stdout, and returning a generic success envelope when a dependency is missing. That shortcut produces framing corruption, false green, and shadow math.

This card cures that impulse by pinning execution to sealed binaries and `@fac/core` in-process APIs, by forcing piped subprocess I/O, and by making missing substrates emit typed `FI_MCP_*_UNAVAILABLE` errors instead of placeholders.

## 4. Micro-Nuances & Edge Traps

- `rg` hits containing raw NUL bytes are classified as binary skips (`FI_MCP_BINARY_FILE_SKIPPED`), never silently truncated.
- `fi_rg_search` computes `quote_sha256` over the exact raw disk slice via `parseXmlAttrs`/`computeExactLineSha256`-style bracketing, not over normalized text.
- `job_store.ts` must open with `PRAGMA busy_timeout = 15000` before `journal_mode = WAL` and `quick_check` (H2 Law).
- Timeout or `SIGTERM` sends `SIGTERM` to the whole PGID, waits `REAP_SIGKILL_GRACE_MS`, then escalates to `SIGKILL`; rows become `TIMEOUT`.
- `canon_reader.ts` uses read-only walks only; proposals go through `au_propose_append`, never direct writes (AP-05).
- Path validation in `tool_validator.ts` (`assertSafePath`, `assertNoYamlPath`, `assertProjectSlug`) rejects traversal and YAML extensions before any spawn.

## 5. Cross-Domain Isomorphisms

- FD-1 isolation parallels the JESL D-10 effect-layer rule: live layers must propagate failures, never return dummy constants or swallow effects.
- The 16-tool single surface mirrors FIC-AX-04 engine separation: `fi_rg_search` owns literal disk truth; `fi_ripwire_blast` owns AST symbol resolution and multi-hop blast radius.
- Downward layers follow FAC-AX-11: L3 tools call L2/L1 bridges and L0 substrates only, with zero upward imports or cycles.
- RFC 8259 JSON-only outputs follow JESL D-11 / token-03 and MPSE-MATH-WINS: zero YAML frontmatter, zero tautological equations, balanced `$$...$$`.
- Positive-control substrate health is the MCP analogue of a detector positive control: `> 0` AU cards, HTTP 200 from `:8090`, and parity `<= 1e-9` must be observed.

## 6. Scope Boundary

In scope: `src/` modules `mcp_server.ts`, `contracts.ts`, `runtime_layers.ts`, `tool_validator.ts`, `output_firewall.ts`, `job_store.ts`, `brain_job_supervisor.ts`, `fac_sdk_bridge.ts`, `canon_reader.ts`, `fta_fia_bridge.ts`, `rg_ripwire_bridge.ts`, `substrate_health.ts`, plus `tests/` L1-L3 suites, `skill/SKILL.md`, and `scripts/deploy_mcp.sh`.

Out of scope: mutation of frozen repos (`fasb-cli@e843bef`, `fisb-cli@b66c4f3`, `fractal-architecture-core@c7b8470`, `jesl-v3-kernel@9c23544`, `fia-fta-core@3bc328f`, `fic-runtime-v2@edc1d2f`), any direct write to Brain-2 `KNOWLEDGE_GRAPHS` or Brain-4 `CONTEXT_GRAPHS`, and forbidden `opencode run`/`--print` execution.

## 7. Failure Counterexamples & Verification Gate

Counterexample 1: a tool handler wraps a failing write in `catchAll(() => Effect.void)` and returns `{ ok: 1 }`. The gate must fail closed: `assert silent_swallows_count == 0` and raise `FI_MCP_SILENT_SWALLOW`.

Counterexample 2: `fi_fisb_triage` runs while `:8090` is offline and returns an empty array as success. The correct behavior is a typed `FI_MCP_SUBSTRATE_UNAVAILABLE` error, never a synthetic empty result.

Counterexample 3: a new helper writes `bug_jesl_cards/BUG-0001.jesl.md` or a `.yaml` config. `OutputFirewall` must reject it with `FI_MCP_YAML_FORBIDDEN` and zero files may exist matching `\.ya?ml$|\.jesl\.md$`.

Counterexample 4: `fi_fta_eval` on C1 `BUG-0001` must return `HARD_DENY` with score `-Infinity`; a softened finite score is a VETO failure.

Counterexample 5: `fi_fac_eval` parity drift reaches `1e-8`, above `1e-9`; the tool must fail with `FI_MCP_FAC_PARITY_DRIFT` rather than rounding to green.

Verification gate: run `bun test tests/l1_fac_firewall_wal.test.ts tests/l2_stdio_wire_16tools.test.ts tests/l3_live_substrates.test.ts` and require `invalid_lines == 0`, `fi_jobs` rows present, `:8090` and `ripwire` positive controls passing, then `theatricality-gate --strict-swallows --state-dir ...` emitting `ZERO_REJECTIONS_DETECTED`.

A failing FASB audit exits with code 2 and returns a `SHIP_BLOCKED` receipt; `exit 2` is a recorded blocked verdict, not a server crash. Concurrent `fi_fasb_audit` RUNNING plus `fi_substrate_health` must answer in under 500 ms.

<!-- PASS2_FCP_START -->
## Pass-2 · Phase-2 FCP Matrix & Blast Verdict
- **Verdict:** `FRACTAL_VERIFIED` · `ALLOW` (`matrix_score=0.9069665555555555`)
- **Matched Archetype (272w BM-TCA):** `FAC-AX-09` (`p=0.0053`)
- **Hard Vetoes:** `[]`
- **Downstream Blast Hops:** `h1=2`, `h2=9`, `h3=0`
<!-- PASS2_FCP_END -->
