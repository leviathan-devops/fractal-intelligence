# BUILD-MPSE-01 · Fractal Intelligence Unified MCP Cognitive Containment

Mode-A distillation of the `fractal-intel-mcp` contract: one
deterministic tool surface, sealed substrate execution and a
fail-closed firewall around every agent-visible result.

## 1. Cognitive Claim & Scope

The blueprint claims that six Fractal substrates plus native
`rg` and `ripwire` can share one MCP server without creating
shadow engines, corrupting JSON-RPC framing or mutating canon.

```
┌────────────────────────────────────────────────────────────────┐
│ BUILD-MPSE-01 · FRACTAL-INTEL-MCP COGNITIVE CONTAINMENT       │
├────────────────────────────────────────────────────────────────┤
│ L3 TOOLS ──► SCHEMA GUARD ──► PREFLIGHT (30s TTL)             │
│                  │                    │                        │
│                  ├─ bad/YAML ─► FI_MCP_INVALID_INPUT          │
│                  └─ dead src ─► FI_MCP_*_UNAVAILABLE           │
│                                   │                            │
│ FAST (<5s) ──► IN-PROCESS / SUBPROCESS ──► FIREWALL           │
│ LONG (>5s) ──► runs.sqlite WAL JOB ──► fi_job_status          │
│                                   │                            │
│ OUTPUT FIREWALL ──► PURE JSON-RPC 2.0 ON FD 1 ONLY            │
└────────────────────────────────────────────────────────────────┘
```

Scope covers the 16 typed `fi_*` tools, `runs.sqlite` job state,
read-only `O_RDONLY` canon access and the bounded JSON+MD output
contract; hidden shells, YAML emitters and write verbs are outside.

## 2. Bound Ars Umbris Axioms

- `FIC-AX-09` — deterministic substrate compilation: FASB/FISB run
  as sealed binaries, FAC/FTA/FIA run real kernels, never prose mocks.
- `FIC-AX-04` — strict engine separation: `rg` answers literal disk
  truth and SHA-256 brackets; `ripwire` answers AST blast radius.
- `FIC-AX-07` — anti-lobotomy integrity: positive controls, parity
  drift alarms and hard vetoes replace soft or self-graded success.
- `FIC-AX-08` — multi-session scale invariance: WAL busy timeout,
  bounded semaphores and PID-group reaping protect parallel agents.
- `FIC-AX-10` — structural commitment: missing substrate or veto
  yields a named error token, never an averaged fallback answer.

## 3. Semantica SEALED & Multi-Canon Invariants

- `YAML_FORBIDDEN`: every response is pure RFC 8259 JSON or pure
  Markdown; `.yaml`, `.yml`, frontmatter and `.jesl.md` are rejected.
- `JESL D-10/D-11/F023`: tier-1 deterministic paths contain no
  LLM/Aether/prompt node and no `catchAll(() => Effect.void)` swallow.
- `MPSE-MATH-WINS`: cards use structured JSON plus mathematical
  assertions; prose cannot masquerade as a verifier or invariant.
- Read-only canon: `fi_fic_query` opens AU cards with `O_RDONLY`;
  mutation proposals route only to `au_propose_append` on Brain-2.

## 4. Mathematical Model

FD-1 and YAML containment are conjunctive gates, not scores:

$$
G_{\text{emit}} =
\mathbf{1}\!\left[Y=0 \land R=0 \land \|J\|_{\infty} \le 32768\right]
$$

Latency class is a deterministic partition at five seconds:

$$
L(t)=
\begin{cases}
\text{inline}, & \Delta t_{\text{exec}} \le 5000\text{ms} \\
\text{WAL job}, & \Delta t_{\text{exec}} > 5000\text{ms}
\end{cases}
$$

Positive-control preflight and hard vetoes dominate any score:

$$
V_{\text{gate}} =
\left(\bigwedge_{s \in S}\mathbf{1}[\text{pos}_s > 0]\right)
\land \left(\text{veto}=\varnothing\right)
\implies \text{PASS}
$$

$$
\text{veto}\ne\varnothing \implies V_{\text{gate}}=-\infty
$$

## 5. Execution Path & Tool Contract

- Schema guard rejects unknown args, path escapes and YAML paths
  with `FI_MCP_INVALID_INPUT` before any process spawn.
- Preflight checks every substrate positive-control count; zero or
  unreachable target yields `FI_MCP_*_UNAVAILABLE` or degraded health.
- Fast tools (`fi_fac_eval`, `fi_fic_query`, `fi_fta_eval`,
  `fi_fia_solve`, `fi_rg_search`, `fi_ripwire_blast`) run inline.
- `fi_fasb_audit` and `fi_fisb_audit` honor `wait_ms`, otherwise
  persist a `RUNNING` row in `runs.sqlite` and return `run_id`.
- `fi_job_status` reads WAL state, probes `pid_alive`, returns bounded
  bug summaries and disk `file://` artifact pointers.
- Output firewall scans bytes for YAML, raw stdout corruption and
  oversize payloads; fields above 32 KB move to a bundle pointer.
- Every child invocation uses argv arrays with `shell: false`, and
  child stdout/stderr never writes to MCP FD 1.
- `PRAGMA busy_timeout=15000` runs before WAL mode and quick check.
- Semaphores cap fast spawns at 8 and audit spawns at 3; timeout or
  signal kills the process group then marks `TIMEOUT`.
- `fi_fic_query` counts zero loaded canon cards as
  `FI_MCP_AU_ZERO_RESULTS`; no empty-success shortcut exists.
- `fi_fac_query` parity delta above `1e-9` raises
  `FI_MCP_FAC_PARITY_DRIFT`; FAC math stays `@fac/core` in-process.
- `fi_fta_eval` maps a hard veto to `FI_MCP_FTA_HARD_VETO` and
  `-Infinity`; `fi_fia_solve` rejects non-zero solver exit.
- `fi_substrate_health` requires a positive count for each listed
  substrate; any failed probe returns `FI_MCP_SUBSTRATE_DEGRADED`.

## 6. Claim Anchors & Provenance

- FD-1 isolation and detached WAL audits: blueprint lines 18-20.
- Sealed `fasb`/`fisb` binaries only, no `opencode run`: lines 25-26.
- Pure JSON or Markdown output, YAML forbidden: lines 27-28.
- Downward-only plane dependency law: line 68.
- Zero business-logic duplication across substrates: line 109.
- Preflight positive controls and typed errors: lines 123-124.
- Output firewall and 32 KB bounding: lines 136-140.
- SQLite WAL pragma ordering: line 193.
- Semaphore caps and orphan process reaper: lines 222-223.
- `rg` versus `ripwire` engine separation and `shell: false`:
  lines 257-258.
- FAC parity threshold and direct SDK execution: lines 299-300.
- FTA `-Infinity` veto and FIA solver rejection: lines 302-303.
- Health matrix positive-control requirement: line 306.

## 7. Failure Counterexamples & Verification Gate

1. A child process lets `fasb` print progress to FD 1; the JSON-RPC
   frame parser desynchronizes. Gate: raw FD-1 byte audit must show
   zero non-frame writes, otherwise `HARD_DENY` and exit 2.
2. A caller requests `.yaml` output or frontmatter. Gate: schema and
   output firewall must reject with `FI_MCP_INVALID_INPUT`; any YAML
   byte is an exit 2 failure, never a warning.
3. `:8090` or an AU mount is down but the tool returns an empty list.
   Gate: positive control `count == 0` must emit the named
   `FI_MCP_*_UNAVAILABLE` or `FI_MCP_AU_ZERO_RESULTS` token.
4. Callers use regex on source instead of AST. Gate: fixture with
   same-named symbols in comments and calls must prove
   `fi_ripwire_blast` matches AST edges, not text lines.
5. FAC parity drift exceeds `1e-9` or FTA reports a hard veto. Gate:
   emit `FI_MCP_FAC_PARITY_DRIFT` or `FI_MCP_FTA_HARD_VETO`; a veto
   score is `-Infinity` and the ship gate exits 2.
6. Parallel sessions hammer SQLite and spawn audits. Gate: stress
   run must show zero `SQLITE_BUSY`, spawn counts `<= 8` fast and
   `<= 3` audits, and no surviving orphan process group.

Verification gate: run `fi_substrate_health({deep_parity:true})`, then
execute positive and negative fixtures for FD-1 isolation, YAML
rejection, offline `:8090`, empty AU canon, parity drift and FTA
veto. Any failed positive control, leaked byte, swallowed error or
non-JSON frame returns `HARD_DENY` with process exit 2; no result may
be reported as healthy while a substrate count is zero.

<!-- PASS2_FCP_START -->
## Pass-2 · Phase-2 FCP Matrix & Blast Verdict
- **Verdict:** `FIC_ALIGNED` · `ALLOW` (`matrix_score=0.9115251470588235`)
- **Matched Archetype (272w BM-TCA):** `FIC-AP-14_PREBUILD_1D_COLLAPSE` (`p=0.0014`)
- **Hard Vetoes:** `[]`
- **Downstream Blast Hops:** `h1=0`, `h2=0`, `h3=0`
<!-- PASS2_FCP_END -->
