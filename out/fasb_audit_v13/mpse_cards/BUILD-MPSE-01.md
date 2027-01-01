# BUILD-MPSE-01 · Fractal Intel MCP — FD-1 Isolation, Zero-Shadow Execution, WAL Jobs

**Card:** BUILD-MPSE-01 · W5 · memory_layer=build_spec_audit · companion BUILD-MPSE-01.json
**Anchor:** FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md:1

## 1. Raw Intuitive Mental Model & Contrast Geometry

One persistent Bun process owns FD 1 (process.stdout): every byte is a line-delimited
JSON-RPC 2.0 frame. Children (fasb, fisb, bun, python3, rg, ripwire) run behind pipes;
long audits detach into runs.sqlite WAL (busy_timeout=15000); FAC math runs in-process;
AU canon is O_RDONLY.

```text
┌────────────────────────────────────────────────────────┐
│ AGENT ──► stdio JSON-RPC 2.0 ──► mcp_server.ts        │
│  dispatchTool ──► handleRpcMessage                     │
│    ├─► runtime_layers.ts   (Effect-TS semaphores)      │
│    ├─► fac_sdk_bridge.ts   (@fac/core, 0 shadow)       │
│    ├─► canon_reader.ts     (AU O_RDONLY only)          │
│    └─► brain_job_supervisor.ts (WAL jobs + PGID)       │
│         ┌────────────────┼────────────────┐            │
│         ▼                ▼                ▼            │
│  runs.sqlite WAL   output_firewall    tool_validator   │
│  busy_timeout=15s  YAML ban 32KB      path + slug      │
└────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

FD-1 framing invariant over every line `l_k` emitted by `mcp_server.ts`:

$$ \text{FD1}(r) = \sum_{k=1}^{N} \mathbf{1}\!\left[ \texttt{jsonrpc}(l_k) \neq \texttt{"2.0"} \right] = 0 $$

Async loop non-blocking bound while an audit job is `RUNNING`:

$$ \forall\, t \in \mathcal{T}_{\text{audit}},\; \text{ms}(\text{fi\_substrate\_health}) \le 500 \;\land\; \text{status}(\text{fi\_jobs}) \in \{\texttt{QUEUED},\texttt{RUNNING}\} $$

In-process FAC tri-parity over golden-24 (`FAC_PARITY_TOLERANCE = 1e-9`):

$$ \Delta_{\text{parity}} = \max_{i \in [1,24]} \left| s_i^{\text{fac-ts}} - s_i^{\text{fac-effect}} \right| \le 10^{-9} $$

YAML_FORBIDDEN emission count over produced artifacts `F_out`:

$$ Y_{\text{emit}} = \sum_{f \in \mathcal{F}_{\text{out}}} \mathbf{1}\!\left[ f \in \{\texttt{.yaml},\texttt{.yml},\texttt{.jesl.md}\} \right] = 0 $$

Deterministic FTA hard veto (`C1 BUG-0001` carries score `-Infinity`):

$$ \text{score}_{\text{FTA}}(\text{BUG-0001}) = -\infty \;\implies\; \text{action} = \texttt{HARD\_DENY} $$

## 3. Base-Weight Failure Root (`impulse_root`)

The cured shortcut is **"CLI-wrapper theatre"**: spawn `fasb`/`fisb` with inherited
stdio, block `mcp_server.ts` on a multi-minute audit, re-implement `BmtcaMatcher` /
`FcpDag` with regexes, or swallow a down `:8090`/`ripwire` into empty `[]`. That
impulse breaks FD-1 framing (AP-02), blocks the loop (AP-03), duplicates FAC math
(AP-01), and hides substrate failure (AP-06).

## 4. Micro-Nuances & Edge Traps

- **Pipe everything:** `fta_fia_bridge.ts` uses `runPipedCommand` with
  `stdout="pipe"`, `stderr="pipe"`; `reapProcessGroup` kills `-pid` on timeout.
- **PRAGMA order (H2):** `job_store.ts` runs `busy_timeout=15000` BEFORE
  `journal_mode=WAL` + `quick_check`; `withBusyRetry` absorbs residual SQLITE_BUSY.
- **Engine split (FIC-AX-04):** `fi_rg_search` = literal disk SHA-256 truth;
  `fi_ripwire_blast` = AST callers/blast; never regex-approximate callers.
- **Payload cap (`INLINE_PAYLOAD_CAP_BYTES=32768`):** `output_firewall.ts`
  (`finalizeEnvelope`) spools oversized fields to `file://` artifact URIs.
- **Read-only canon (AP-05):** `canon_reader.ts` uses `O_RDONLY` only via
  `walkMarkdownFilesReadOnly` / `readTextReadOnly`; proposals go to Brain-2 AU.
- **Frame guards:** `processJsonRpcLine` rejects non-object JSON-RPC frames
  (commit b12bc2b); YAML scan also catches multiline/URI payloads (MF-02).
- **No headless (AP-07):** sealed `fasb`/`fisb` persistent `opencode acp` only;
  `opencode run` / `--print` must not appear anywhere in `src/`.

## 5. Cross-Domain Isomorphisms

| Domain | Isomorph | Shared Law |
| :--- | :--- | :--- |
| Network | single-writer port | only JSON-RPC frames on FD 1 |
| Database | WAL + busy lease | `busy_timeout=15000` before WAL |
| Differential test | golden oracle | golden-24 parity `<= 1e-9` |
| Append-only ledger | immutable canon | `O_RDONLY` AU cards, zero mutation |
| Deterministic proof | zero-LLM gate | FTA veto forces `-Infinity` |

## 6. Scope Boundary

Included: 16 typed `fi_*` tools, `mcp_server.ts` JSON-RPC 2.0 stdio loop,
`runtime_layers.ts` Effect-TS pools, async `fi_jobs` WAL registry, in-process
`@fac/core` (`fac_sdk_bridge.ts`), RO canon (`canon_reader.ts`), `jesl-v3` +
`fia-fta-core` (`fta_fia_bridge.ts`), `rg` + `ripwire`
(`rg_ripwire_bridge.ts`), and `substrate_health.ts` positive controls.
Excluded: mutating frozen substrates, `KNOWLEDGE_GRAPHS` / `CONTEXT_GRAPHS`
writes, YAML/`.jesl.md` emission, shadow classes (AP-01), silent fallback
(AP-06), and any `opencode run` / `--print` execution (AP-07).

## 7. Failure Counterexamples & Verification Gate

- **CE-1 (AP-02):** a child inheriting stdout puts `debug: ok` on FD 1; line
  `JSON.parse()` throws -> `invalid_lines > 0` -> `exit 2`.
- **CE-2 (AP-01):** adding `class FcpDag` under `src/` matches
  `rg -n "class (BmtcaMatcher|DecisionMatrix|FcpDag)" src/` -> `FI_MCP_SHADOW_CLASS`.
- **CE-3 (AP-05):** any `writeFile` in `canon_reader.ts` fails
  `FI_MCP_CANON_WRITE_BANNED`; RO permission probe must pass.
- **CE-4 (FTA veto):** `fi_fta_eval` on C1 `BUG-0001` returning score `0`
  instead of `-Infinity` / `HARD_DENY` is a hard test failure (`exit 2`).
- **CE-5 (parity):** `fi_fac_eval` drift `> 1e-9` raises
  `FI_MCP_FAC_PARITY_DRIFT`; `bun test tests/l1_fac_firewall_wal.test.ts` asserts `<= 1e-9`.
- **CE-6 (silent swallow):** `ripwire` down returning `[]` violates AP-06;
  must surface `FI_MCP_RIPWIRE_UNAVAILABLE`; `theatricality-gate --strict-swallows`
  asserts `silent_swallows_count == 0` and emits `ZERO_REJECTIONS_DETECTED`.

<!-- PASS2_FCP_START -->
## Pass-2 · Phase-2 FCP Matrix & Blast Verdict
- **Verdict:** `FRACTAL_VERIFIED` · `ALLOW` (`matrix_score=0.9072751388888889`)
- **Matched Archetype (272w BM-TCA):** `FAC-AX-09` (`p=0.0053`)
- **Hard Vetoes:** `[]`
- **Downstream Blast Hops:** `h1=2`, `h2=9`, `h3=0`
<!-- PASS2_FCP_END -->
