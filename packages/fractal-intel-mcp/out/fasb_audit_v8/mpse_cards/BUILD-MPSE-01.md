# BUILD-MPSE-01 · FD-1 Isolation, In-Process FAC, and WAL-Bounded Audit Execution

## 1. Raw Intuitive Mental Model & Contrast Geometry

The MCP server is a **single-writer observation instrument**: all `fasb`, `fisb`, `bun`, `python3`, `rg`, and `ripwire` children run behind pipes, and only serialized JSON-RPC 2.0 frames reach FD 1.

Contrast: a tempting “plain CLI wrapper” would let child output leak onto stdout, inline multi-minute audits, and add regex reimplementations of FAC/FTA math. The blueprint instead separates fast math from long jobs and routes every result through `FiMcpEnvelope`.

```text
┌──────────────────────────────────────────────────┐
│ L3 mcp_server.ts · JSON-RPC 2.0 ► FD 1 only        │
├──────────────────────────────────────────────────┤
│ L2 rg_ripwire_bridge.ts · rg + ripwire AST only    │
│     fac_sdk_bridge.ts · @fac/core, zero shadow       │
├──────────────────────────────────────────────────┤
│ runtime_layers.ts · Effect timeout + semaphores       │
│ brain_job_supervisor.ts · PGID + WAL jobs           │
├──────────────────────────────────────────────────┤
│ L0 FASB/FISB bins · jesl-v3 · fia-fta · AU RO       │
└──────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

**FD-1 law (`AP-02`):** for every stdout line set `L`, all bytes must parse as JSON-RPC 2.0; any child leakage violates the law.

$$ \mathrm{invalid\_lines}(\mathrm{stdout}) = \left|\{L_k \in \mathrm{stdout} \mid \neg(\mathrm{jsonrpc}(L_k)=\text{"2.0"})\}\right| = 0 $$

**Parity law (`FAC-AX-11`, `AP-01`):** FAC math is executed only by frozen `@fac/core`; server-local shadows are forbidden.

$$ \max_{i \in \{1,\dots,24\}} \left| s_{\text{ts}}(i)-s_{\text{effect}}(i) \right| \le 10^{-9} \;\land\; \max_{i \in \{1,\dots,24\}} \left| s_{\text{py}}(i)-s_{\text{effect}}(i) \right| \le 10^{-9} $$

**WAL/async law (`H2`, `R-02`, `R-03`):** long `fi_fasb_audit`/`fi_fisb_audit` calls return a durable `run_id` within `wait_ms` and keep `fi_substrate_health` responsive.

$$ \mathrm{status}(\text{audit}) = \text{RUNNING} \;\land\; \mathrm{wait\_ms} \le 5000 \;\implies\; \mathrm{elapsed}(\text{fi\_substrate\_health}) \le 500\text{ ms} $$

**Blast law (`FIC-AX-04`):** AST edges from `ripwire` feed `FcpDag`; regex calling is not admissible.

$$ H_1(s)=\{v\mid (s,v)\in E\},\; H_2(s)=\{w\in V\setminus H_1(s)\mid \exists v\in H_1(s),(v,w)\in E\},\; \mathrm{cycle}(G)\iff \exists C\subseteq E,\; |C|\ge 1 \land \mathrm{src}(C)=\mathrm{dst}(C) $$

**Fail-closed canon law (`AP-05`):** `canon_reader.ts` is O_RDONLY; empty AU counts yield `FI_MCP_AU_ZERO_RESULTS`.

$$ \mathrm{cards}(\text{AU}) = 0 \;\implies\; \mathrm{error\_token} = \text{FI\_MCP\_AU\_ZERO\_RESULTS} \;\land\; \mathrm{data} = \varnothing $$

## 3. Base-Weight Failure Root (`impulse_root`)

**`impulse_root`:** the base-weight shortcut is “just wrap the CLIs”: let children inherit stdout, run audits inline, copy small FAC formulas locally, and write convenient `.yaml` or `.jesl.md` files.

That shortcut fails at the first real multi-agent load: one `fasb` banner byte breaks the JSON-RPC framing; one inline 90-second audit blocks the stdio loop; one copied `FcpDag`/`BmtcaMatcher` drifts from the frozen kernel; one canon write destroys read-only provenance.

The cure is structural, not stylistic: `runPipedCommand` captures child FDs, `BrainJobSupervisor` persists a WAL row and reaps by PGID, `fac_sdk_bridge.ts` imports the real `@fac/core`, and `OutputFirewall` rejects YAML artifacts before return.

## 4. Micro-Nuances & Edge Traps

- `job_store.ts` must execute `PRAGMA busy_timeout = 15000` **before** `PRAGMA journal_mode = WAL` and `quick_check`; a `SQLITE_BUSY` retry path must preserve the `CHECK(status IN ...)` contract.
- `fta_fia_bridge.ts` and `brain_job_supervisor.ts` spawn with `stdout:"pipe"` and `stderr:"pipe"`, `shell:false`, and kill the whole group via `process.kill(-pid, ...)`; never inherit FD 1.
- `wait_ms > 0` may return an inline result only when the job completes early; otherwise return `RUNNING` plus `run_id` and use `runs.sqlite` plus `log_tail` for observation.
- `output_firewall.ts` enforces `INLINE_PAYLOAD_CAP_BYTES = 32768`, spills oversized payloads into `artifacts/<run_id>/`, and emits clickable `file://` URIs; `.yaml`, `.yml`, and `.jesl.md` are rejected.
- `rg_ripwire_bridge.ts` must filter raw NUL bytes (`\x00`) before JSON parsing, compute `quote_sha256` over the exact disk slice, and never replace `ripwire` AST callers with regex guesses.
- `fac_sdk_bridge.ts`, `canon_reader.ts`, `substrate_health.ts`, and `mcp_server.ts` must avoid `catch {}`/empty `[]` fallbacks; offline `:8090`, missing binaries, and zero-card AU states must surface typed `FI_MCP_*` errors and remediation hints.
- `fac_sdk_bridge.ts` (`listFacCards`, `runFacGolden24Parity`) only lists/evals real FAC JSON+MD cards; parity drift above `1e-9` produces `FI_MCP_FAC_PARITY_DRIFT`, not a warning.
- `substrate_health.ts` (`SubstrateHealthMonitor`, `timedProbe`) uses positive-control thresholds (`> 0` cards, HTTP 200, parity `<= 1e-9`) and caches probes for `HEALTH_CACHE_TTL_MS = 30000`; caching must not mask a hard failure.
- `tool_validator.ts` (`assertSafePath`, `assertNoYamlPath`, `assertProjectSlug`) rejects path escapes and YAML extensions with `FI_MCP_INVALID_INPUT`; `contracts.ts` supplies `makeEnvelope`, `resolveFiMcpPaths`, and derived constants.

## 5. Cross-Domain Isomorphisms

- **Single-writer bus:** FD 1 is the sole JSON-RPC 2.0 channel; no child log may become protocol framing.
- **Durable queue:** `fi_jobs` WAL rows plus `fi_job_status` keep long audits observable across request timeouts.
- **Immutable archive:** AU cards opened `O_RDONLY` keep canon evidence unmutated by every query tool.
- **Dual-sensor code intel:** `rg` handles literal disk truth; `ripwire` handles AST symbol structure and blast radius.
- **Fail-closed gate:** typed error tokens replace silent degradation, so missing substrates are visible, never false green.

## 6. Scope Boundary

Included: one persistent Bun stdio MCP process (`mcp_server.ts` `handleMessage`) exposing the 16 `fi_*` tools; in-process `@fac/core` evaluation; RO AU FIC/JESL/MPSE canon queries; detached `fasb`/`fisb` audit jobs over `runs.sqlite`; deterministic `jesl-v3-kernel` and `fia-fta-core` calls; `rg` + `ripwire` code intelligence; substrate health probes.

Excluded: mutation of `fasb-cli`, `fisb-cli`, `fractal-architecture-core`, `jesl-v3-kernel`, `fia-fta-core`, Brain-2 `KNOWLEDGE_GRAPHS`, or Brain-4 `CONTEXT_GRAPHS`; `opencode run`/`--print`; YAML output; shadow FAC classes; more than 3 concurrent long audits or 8 concurrent fast tools without explicit gate revision.

The boundary is intentionally physical: writable state lives only under `FI_MCP_STATE_DIR` (`runs.sqlite` and `artifacts/`); all substrate binaries and canon trees remain frozen inputs.

## 7. Failure Counterexamples & Verification Gate

- **Counterexample 1 (FD-1 leak):** child `python3` prints a warning to stdout; the next line is not JSON-RPC. Gate: `bun test` parses every line, `assert(invalid_lines == 0)`, and fails the wire suite with `exit 2` on any leak.
- **Counterexample 2 (FTA veto):** C1 `BUG-0001` is passed to `fi_fta_eval` and returns `ok=true` with a finite score. Gate: expected `HARD_DENY` with `-Infinity`; any other result is a `VETO` and must stop the build.
- **Counterexample 3 (shadow module):** a new `class BmtcaMatcher` appears under `src/`. Gate: `rg` shadow scan count must equal `0`; `fac_sdk_bridge.ts` must import `@fac/core` instead.
- **Counterexample 4 (canon mutation):** `canon_reader.ts` calls `writeFile` or accepts a `.yaml` target. Gate: static scan yields `writeFile`/`appendFile`/`unlink` count `0`; firewall returns `FI_MCP_YAML_FORBIDDEN`.
- **Counterexample 5 (blocked loop):** an audit is `RUNNING` in `fi_jobs` while `fi_substrate_health` takes more than `500 ms`. Gate: `assert(elapsed_health <= 500)` fails, proving the async WAL partition is broken.
- **Counterexample 6 (silent fallback):** `:8090` is offline and `fi_fasb_triage` returns `lane_counts: { red_flag: 0 }`. Gate: must fail closed with `FI_MCP_SYSTEMONE_UNAVAILABLE`; a silent empty result is a `VETO` and `exit 2`.

<!-- PASS2_FCP_START -->
## Pass-2 · Phase-2 FCP Matrix & Blast Verdict
- **Verdict:** `SHIP_BLOCKED` · `HARD_DENY` (`matrix_score=-Infinity`)
- **Matched Archetype (272w BM-TCA):** `FAC-AX-01` (`p=1.0000`)
- **Hard Vetoes:** `["DEGENERATE_AXIS_VARIANCE","SCHEMA_MISMATCH"]`
- **Downstream Blast Hops:** `h1=2`, `h2=9`, `h3=0`
<!-- PASS2_FCP_END -->
