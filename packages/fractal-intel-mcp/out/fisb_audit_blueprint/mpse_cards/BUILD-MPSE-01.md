# BUILD-MPSE-01 · Fractal Intelligence Unified MCP — Cognitive Claim & Mode-A Distillation

**Target:** `$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md`
**Companion metadata:** `BUILD-MPSE-01.json` · **Weight tier:** `W5` · **Memory layer:** `build_spec_audit`
**Architectural posture:** `GREENFIELD` `daemon` · single stdio JSON-RPC 2.0 server · 16 typed `fi_*` tools

## 1. Cognitive Claim & Scope

The blueprint claims that Fractal Intelligence Unified MCP (`fractal-intel-mcp`) consolidates six separately deployed Fractal substrates (`FASB`, `FISB`, `FAC`, `FIC`, `FTA`, `FIA`) plus native `rg` and `ripwire` behind one deterministic Bun/Effect-TS stdio JSON-RPC 2.0 server registered as `"fractal-intel"` in `mcp_config.json`.

- Long `FASB`/`FISB` audits execute as detached SQLite WAL jobs; fast math, canon, and code-intelligence calls execute inline with explicit timeout bounds.
- Canon (`FIC`/`JESL`/`MPSE`) and `Semantica` are read-only; outputs are pure RFC 8259 JSON or pure Markdown; YAML is forbidden.
- The server contains zero shadow engines: sealed `fasb`/`fisb` binaries, in-process `@fac/core`, `jesl-v3-kernel`, `fia-fta-core`, `rg`, and `ripwire` provide the real machinery.

## 2. Bound Ars Umbris Axioms & Semantica Guards

| Axiom / Law | Binding to this blueprint |
| :--- | :--- |
| `FIC-AX-01` | Long audits `>10s` become detached `runs.sqlite` anchor jobs; `fi_job_status` polls them without blocking stdio. |
| `FIC-AX-02` | `fi_ripwire_blast` feeds AST caller/callee edges into `@fac/core FcpDag` for Kahn cycle and `H1/H2/H3` blast analysis. |
| `FIC-AX-03` | `@fac/core` BT-TCA, DecisionMatrix, `FcpDag`, `jesl-v3-kernel`, and `fia-fta-core` execute directly; no shadow regex or rank collapse. |
| `FIC-AX-04` | Two-speed separation: `fi_rg_search` is literal disk truth plus `quote_sha256`; `fi_ripwire_blast` is AST symbol resolution only. |
| `FIC-AX-06` | Durable canon laws live on read-only AU cards; ephemeral working state lives only in `runs.sqlite` jobs and per-run artifacts. |
| `FIC-AX-08` | Multi-session safety: WAL with `busy_timeout = 15000`, `MAX_CONCURRENT_FAST = 8`, `MAX_CONCURRENT_AUDITS = 3`. |
| `FIC-AX-09` | Deterministic substrate execution and typed errors replace LLM prose, mock theater, or silent fallback. |
| `FIC-AX-05 / FIC-AX-10` | Fail-closed posture: no hedged or partial success; missing substrate, YAML violation, or veto yields an explicit denial token. |
| `JESL / AU / MPSE` | `YAML_FORBIDDEN`; `D-10/D-11/F023` no LLM tier-1 or channel swallow; MPSE math-wins equations and thresholds. |

No active `Semantica` SEALED decisions are loaded; the Ars Umbris axioms plus the target's own hard substrate physics govern this card.

$$
\mathcal{U}_{mcp} = \bigoplus_{s \in \{FASB,FISB,FAC,FIC,FTA,FIA\}} \mathcal{T}_{s} \;\oplus\; \mathcal{T}_{rg} \;\oplus\; \mathcal{T}_{ripwire}, \qquad \left|\text{payload}_{inline}\right| \le 32768
$$

The disjunction composes six substrates with `rg` and `ripwire` under one bounded payload ceiling and one typed surface.

## 3. Mode-A Architecture & Fail-Closed Decision Flow

```text
┌──────────────────────────────────────────────────────────┐
│ L3  MCP SURFACE: 16 typed fi_* tools over JSON-RPC 2.0     │
│   ├─ FAST (<5s): fac/fic/fta/fia/rg/ripwire                │
│   └─ LONG (>5s): fasb/fisb ─► runs.sqlite WAL              │
│        └─ fi_job_status polls run_id; artifacts file://    │
├──────────────────────────────────────────────────────────┤
│ L2  rg literal SHA-256 · ripwire AST+FcpDag · :8090        │
│ L1  Effect-TS service graph · semaphores 8 fast / 3 audit │
│ L0  sealed bins · @fac/core · RO AU canon · FTA/FIA · WAL  │
└──────────────────────────────────────────────────────────┘
```

The runtime is a downward-only dependency graph: `L3 -> L2/L1 -> L0`, with no upward import and one registration point.

1. Validate arguments in `src/tool_validator.ts`; reject unknown args, path escapes, and YAML extensions with `FI_MCP_INVALID_INPUT`.
2. Run substrate positive-control preflight with a 30s TTL; dead binary or zero-count substrate returns `FI_MCP_*_UNAVAILABLE`.
3. Route by latency: fast calls run inline under `Effect.timeoutFail`; long audits persist a `QUEUED`/`RUNNING` row in `runs.sqlite` and return `run_id`.
4. Pass every result through `src/output_firewall.ts` to block YAML, `.jesl.md`, bad JSON, and oversized inline payloads before serializing JSON-RPC to FD 1.

## 4. Equations, Thresholds & Contracts

$$
\mathcal{G}_{tool}(x) =
\begin{cases}
\text{ALLOW} & \text{if } h_{sub}(x) > 0 \land |y(x)| \le 32768 \land Y(x) = 0 \\
\text{HARD\_DENY} & \text{if } h_{sub}(x) = 0 \lor Y(x) > 0 \lor \text{exit}(x) = 2 \lor x \notin \mathcal{R}_{root}
\end{cases}
$$

Concurrency and timeout invariants:

$$
C_{fast} \le 8,\quad C_{audit} \le 3,\quad \tau_{kill} \ge 3\,\text{s},\quad \text{busy\_timeout} = 15000\,\text{ms}
$$

$$
\tau_{reap} = \tau_{sigterm} + 3\,\text{s} \;\implies\; \text{status}_{job} = \text{TIMEOUT} \;\land\; \text{token} = \text{FI\_MCP\_TIMEOUT\_EXCEEDED}
$$

- Output firewall rejects `YAML_FORBIDDEN` and truncates fields `>32 KB` to disk bundle pointers; FAC parity drift `>1e-9` yields `FI_MCP_FAC_PARITY_DRIFT`.
- Triage marks `RED_FLAG >= 0.65`; offline `:8090` gives `FI_MCP_SYSTEMONE_UNAVAILABLE`; zero AU cards gives `FI_MCP_AU_ZERO_RESULTS`.
- `fi_fac_eval` cycle yields `FAC_DAG_CYCLE`; invalid rank yields `FI_MCP_TENSOR_INVALID`; slop candidate yields `FISB_SLOP_SEAL_BLOCKED`.
- `fi_substrate_health` requires every substrate count `> 0`; any failure yields `FI_MCP_SUBSTRATE_DEGRADED`.
- SQLite opens with `PRAGMA busy_timeout = 15000` before `PRAGMA journal_mode = WAL` and `PRAGMA quick_check`; each audit gets `artifacts/<run_id>/`.

## 5. WAL Job Lifecycle & Concrete Substrate Anchors

| Stage | Mechanized action | Failure token |
| :--- | :--- | :--- |
| `fi_*` request | schema/invariant guard rejects unknown arg, path escape, YAML extension | `FI_MCP_INVALID_INPUT` |
| Substrate preflight | 30s cached positive control; count `> 0` | `FI_MCP_*_UNAVAILABLE` |
| Fast route | inline `Effect.timeoutFail` under 5s | `FI_MCP_TIMEOUT_EXCEEDED` |
| Long route | detached WAL job in `runs.sqlite`; optional `wait_ms` | `SHIP_BLOCKED` / `COGNITIVE_VIOLATION` |
| `fi_job_status` | reads `run_id`, `pid_alive`, receipt, `log_tail` | `FI_MCP_RUN_NOT_FOUND` |
| Output firewall | blocks YAML/`.jesl.md`/bad JSON; bounds inline `<=32 KB` | `YAML_FORBIDDEN` |
| Code intel | `rg` + `quote_sha256` vs `ripwire` AST + `FcpDag` | `FI_MCP_PATH_OUT_OF_BOUNDS` / `FI_MCP_RIPWIRE_UNAVAILABLE` |

- Server entry `src/mcp_server.ts`; validator `src/tool_validator.ts`; Effect graph `src/runtime_layers.ts`; firewall `src/output_firewall.ts`; job supervisor `src/job_supervisor.ts`.
- Sealed binaries: `repos/fasb-cli/bin/fasb@e843bef`, `repos/fisb-cli/bin/fisb@b66c4f3`, `repos/fractal-architecture-core@c7b8470`.
- Read-only canon under `KNOWLEDGE_GRAPHS/Fractal_Intelligence_Core` (24), `JESL` (107), `MPSE` (113); FTA `jesl-v3-kernel@9c23544`; FIA `fia-fta-core@3bc328f`; live `:8090/v1/systemone`.

## 6. Counterexample Analysis

1. **YAML leakage:** writing a `.yaml` file or YAML frontmatter violates `YAML_FORBIDDEN` and must return `HARD_DENY`/`YAML_FORBIDDEN`; the target emits only pure JSON or Markdown.
2. **Blocking stdio loop:** executing a multi-minute `fi_fasb_audit` inline or letting child stdout reach FD 1 corrupts JSON-RPC framing; the target requires detached WAL jobs plus FD-1 capture.
3. **Regex caller approximation:** using `fi_rg_search` to infer callers violates `FIC-AX-04` and drops multi-hop AST edges; `fi_ripwire_blast` plus `FcpDag` is required.
4. **Silent fallback:** returning a mocked zero/scalar result when `:8090` is offline or a binary is missing violates zero-silent-degradation; a typed `FI_MCP_*` token and remediation hint must surface.
5. **CLI or shell substitution:** invoking `opencode run`/`--print` or shell-interpolated argv is absent by code; only persistent `opencode acp` and `Bun.spawn([...argv])` with `shell: false` are allowed.
6. **Prose-memory green claim:** asserting health from prose instead of `fi_substrate_health` positive controls and JSON receipts violates `FIC-AX-09`.

## 7. Failure Counterexamples & Verification Gate

This card is a design distillation, not an execution claim; the target has not been run here. Required acceptance predicates:

1. `fi_substrate_health` reports `healthy == true` and every substrate count `> 0`; absence of `FI_MCP_SUBSTRATE_DEGRADED`.
2. A failing audit with `EXIT=2` produces `SHIP_BLOCKED` for FASB or `COGNITIVE_VIOLATION` for FISB, never a green envelope.
3. FTA hard veto yields score `-Infinity` and `FI_MCP_FTA_HARD_VETO`; FAC cycle yields `FAC_DAG_CYCLE`; slop candidate yields `FISB_SLOP_SEAL_BLOCKED`.
4. Output audit finds zero `.yaml`/`.yml`/`.jesl.md` files and zero frontmatter; any YAML hit is `HARD_DENY`.
5. Failure injection for missing binaries, offline `:8090`, empty AU graph, and path escape each returns a typed error and nonzero/exit 2.
6. Load probe with parallel sessions respects `MAX_CONCURRENT_FAST=8` and `MAX_CONCURRENT_AUDITS=3`, avoids `SQLITE_BUSY`, and reaps timed-out process groups to `TIMEOUT`.

```text
GATE := healthy ∧ payload_ok ∧ yaml==0 ∧ no_silent_fallback
VERDICT := PASS if GATE else HARD_DENY(exit 2)
VETO := FTA hard veto -> score = -Infinity and FI_MCP_FTA_HARD_VETO
```

Gate verdict: PASS only when every predicate is mechanically true; otherwise exit 2 with `HARD_DENY` and no partial success claim.

<!-- PASS2_FCP_START -->
## Pass-2 · Phase-2 FCP Matrix & Blast Verdict
- **Verdict:** `FIC_ALIGNED` · `ALLOW` (`matrix_score=0.8242941176470588`)
- **Matched Archetype (272w BM-TCA):** `FIC-AP-14_PREBUILD_1D_COLLAPSE` (`p=0.0019`)
- **Hard Vetoes:** `[]`
- **Downstream Blast Hops:** `h1=0`, `h2=0`, `h3=0`
<!-- PASS2_FCP_END -->
