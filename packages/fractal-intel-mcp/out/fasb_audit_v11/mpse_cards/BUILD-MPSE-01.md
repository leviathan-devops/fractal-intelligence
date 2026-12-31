# BUILD-MPSE-01 · fractal-intel-mcp FD-1 Isolation, RO Canon & Async WAL Invariants

## 1. Raw Intuitive Mental Model & Contrast Geometry

fractal-intel-mcp is one persistent Bun stdio process exposing 16 typed fi_*
tools over line-delimited JSON-RPC 2.0. Only serialized envelopes may touch
FD 1; every child (fasb, fisb, bun, python3, rg, ripwire) is piped and reaped.
Contrast: a naive CLI wrapper lets child stdout pollute FD 1, blocks the
stdio loop on multi-minute audits, and re-implements FAC math in regex.

```text
┌──────────────────────────────────────────────────────────┐
│ FD-1 ISOLATION · 16 fi_* TOOLS (src/mcp_server.ts)       │
│   initialize/tools/list ──► runtime_layers.ts dispatch   │
│     ├─► fac_sdk_bridge.ts   in-process @fac/core 0-LLM   │
│     ├─► canon_reader.ts     O_RDONLY AU FIC/JESL/MPSE    │
│     ├─► brain_job_supervisor.ts ──► runs.sqlite WAL      │
│     ├─► fta_fia_bridge.ts   piped jesl-v3 / python3 fia  │
│     └─► rg_ripwire_bridge.ts  rg SHA256 + ripwire AST    │
│   output_firewall.ts ──► pure RFC 8259 JSON / .md        │
└──────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

Every tool return obeys the bounded payload and zero-YAML invariants:

$$ \forall t \in \text{fi\_*} : \text{bytes}(\text{data}_t) \le 32768 \land \text{yaml\_hits}_t = 0 $$

Long audits persist before blocking; concurrency and reap bounds:

$$ \text{wait\_ms} \le 5000 \implies \text{fi\_jobs}[\text{status}=\text{RUNNING}] \land \text{busy\_timeout}=15000 $$

H2 Law ordering: PRAGMA busy_timeout = 15000 runs BEFORE journal_mode = WAL
and quick_check. FAC parity tolerance is 1e-9; SOPK red-flag floor is 0.65.
Hard-veto evaluation maps any veto to -Infinity score and HARD_DENY:

$$ \text{vetoes} \ne \emptyset \implies \text{score} = -\infty \land \text{action} = \text{HARD\_DENY} $$

## 3. Base-Weight Failure Root (impulse_root)

The cured base impulse is "wrap the CLIs and move on": spawning opencode run,
inheriting stdout, returning empty arrays when :8090 or ripwire is down,
and writing YAML/.jesl.md artifacts because markdown frontmatter is convenient.
contracts.ts pins thresholds; output_firewall.ts blocks YAML; tool_validator.ts
rejects path escapes and .yaml/.yml inputs; substrate_health.ts emits typed
FI_MCP_*_UNAVAILABLE instead of silent degradation.

## 4. Micro-Nuances & Edge Traps

- FD 1 is sacred: AP-02 forbids any stray byte; every child uses stdout="pipe".
- parseLooseJson and assertBinary in brain_job_supervisor.ts normalize receipt
  reads and fail closed when the sealed fasb/fisb binary is absent.
- withBusyRetry in job_store.ts retries SQLITE_BUSY; appendEvent/updateJob
  keep fi_jobs rows live without blocking concurrent fi_substrate_health.
- canon_reader.ts uses walkMarkdownFilesReadOnly/readTextReadOnly only;
  AP-05 bans writeFile/appendFile/unlink mutation of AU canon.
- scanForYamlViolations and finalizeEnvelope in output_firewall.ts cap inline
  payloads at 32768 bytes and spill full artifacts to file:// URIs.
- rg_ripwire_bridge.ts computes quote_sha256 over exact disk slices;
  buildGraphFromAroundXml feeds edges to FcpDag for cycle detection.
- reapProcessGroup kills -pid SIGTERM then SIGKILL after grace on timeout.
- executeToolInner maps errors to FiMcpError tokens, never catchAll void.

## 5. Cross-Domain Isomorphisms

FD-1 isolation mirrors a single-writer mailbox: producers (subprocesses) write
to private buffers, only the router emits wire frames. The async WAL job store
mirrors durable outbox + poll semantics used in distributed task queues.
Read-only canon mirrors O_RDONLY content-addressed storage with proposals
routed elsewhere (au_propose_append).

## 6. Scope Boundary

In scope: src/mcp_server.ts, contracts.ts, runtime_layers.ts, tool_validator.ts,
output_firewall.ts, job_store.ts, brain_job_supervisor.ts, fac_sdk_bridge.ts,
canon_reader.ts, fta_fia_bridge.ts, rg_ripwire_bridge.ts, substrate_health.ts.
Out of scope: mutating frozen fasb-cli, fisb-cli, fractal-architecture-core,
jesl-v3-kernel, fia-fta-core, or writing Brain-2/Brain-4 canon directories.

## 7. Failure Counterexamples & Verification Gate

Counterexample A (FD-1 corruption): a child inherits stdout and prints
"auditing..." before JSON-RPC; the L2 wire test asserts every line parses and
jsonrpc === "2.0" — such a build must exit 2 under AP-02.
Counterexample B (shadow math): defining class BmtcaMatcher inside src/
violates AP-01 and must fail the meta_audit_gate, not pass via regex.
Counterexample C (silent fallback): if :8090 is offline and fi_fasb_triage
returns [] instead of FI_MCP_SYSTEMONE_UNAVAILABLE, the strict-swallows gate
rejects it. Counterexample D (YAML write): a tool emitting .yaml or
YAML frontmatter must be rejected with FI_MCP_YAML_FORBIDDEN by assertOutputClean.
Counterexample E (veto looseness): a C1 BUG-0001 input returning score 0
instead of -Infinity and HARD_DENY fails fi_fta_eval.

Verification gate: bun test must run L1/L2/L3 suites; fasb audit reports 0
bugs; fisb audit reports 0 violations; fi_substrate_health proves > 0
positive controls across all 10 substrates; missing binary returns typed
FI_MCP_*_UNAVAILABLE (exit 2 on failed phase gate).

<!-- PASS2_FCP_START -->
## Pass-2 · Phase-2 FCP Matrix & Blast Verdict
- **Verdict:** `FRACTAL_VERIFIED` · `ALLOW` (`matrix_score=0.80921475`)
- **Matched Archetype (272w BM-TCA):** `FAC-AX-09` (`p=0.0051`)
- **Hard Vetoes:** `[]`
- **Downstream Blast Hops:** `h1=2`, `h2=9`, `h3=0`
<!-- PASS2_FCP_END -->
