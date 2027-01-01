# BUILD-MPSE-01 · FD-1 Isolation, WAL Job Durability & Zero-Shadow Substrate Routing

## 1. Raw Intuitive Mental Model & Contrast Geometry
One persistent Bun process is the only speaker on MCP FD-1. It reads
line-delimited JSON-RPC 2.0 on stdin, validates arguments in
src/tool_validator.ts, dispatches through src/runtime_layers.ts, and writes
exact RFC 8259 response frames via src/mcp_server.ts. Heavy backends stay
muted behind pipes: fasb/fisb run as detached runs.sqlite jobs, while
@fac/core, jesl-v3-kernel, fia-fta-core, rg, and ripwire execute through
narrow bridges. Contrast geometry: the tempting demo inherits child stdout,
shadows FAC math, or turns a dead substrate into empty `[]`; the mandated
geometry is a sealed control plane around frozen substrates with typed errors.
```text
┌────────────────────────────────────────────────┐
│ FD-1 ISOLATION · ONE PERSISTENT BUN PROCESS    │
├────────────────────────────────────────────────┤
│ agent ──JSON-RPC──► mcp_server.ts              │
│                           │                    │
│        ┌──────────────────┼──────────┐         │
│        ▼                  ▼          ▼         │
│  fac_sdk_bridge   brain_job_sup   rg_ripwire   │
│        │                  │          │         │
│        ▼                  ▼          ▼         │
│  stdout="pipe"   stdout="pipe"  stdout="pipe"  │
│        └──────────────────┼──────────┘         │
│                           ▼                    │
│             ONLY JSON-RPC 2.0 ON FD-1          │
└────────────────────────────────────────────────┘
```
The pipe wall is the invariant: child stdout/stderr never alias process.stdout,
and canon cards remain O_RDONLY.

## 2. Exact Mechanical Law & Formal Mathematical Equations
FD-1 framing law (src/mcp_server.ts, AP-02):
$$
N_{\mathrm{stray}}(\mathrm{FD}_1)=\sum_{k=1}^{K}\mathbf{1}\!\left[\mathrm{valid}_{\mathrm{RFC8259}}(L_k)=0\right]=0
\;\land\;\forall r\in\mathrm{Responses},\;\mathrm{jsonrpc}(r)=\texttt{"2.0"}
$$
Inline envelope bound (src/output_firewall.ts, §8):
$$
|\mathrm{serialize}(E)|_{\mathrm{bytes}}\le 32768\;\lor\;\exists u\in E.\mathrm{artifact\_uris}
$$
WAL open order (src/job_store.ts, H2):
$$
\mathrm{open}(runs.sqlite)\implies \mathrm{step}_1=\mathrm{busy\_timeout}(15000)\prec\mathrm{step}_2=\mathrm{journal\_mode}(\mathrm{WAL})\prec\mathrm{step}_3=\mathrm{quick\_check}
$$
FAC tri-parity and FTA hard-veto laws (src/fac_sdk_bridge.ts, src/fta_fia_bridge.ts):
$$
\Delta_{\mathrm{FAC}}=\max_{1\le i\le 24}\left\|y_i^{(\mathrm{ts})}-y_i^{(\mathrm{effect})}\right\|_{\infty}\le 10^{-9}
$$
$$
V_{\mathrm{hard}}(x)\neq\varnothing\implies \mathrm{action}(x)=\mathrm{HARD\_DENY}\;\land\;S_{\mathrm{FTA}}(x)=-\infty
$$
Blast-radius metric (`src/rg_ripwire_bridge.ts`):
$$
B_h(s)=\{v\in V\mid 1\le d_{\mathrm{rev}}(v,s)\le h\},\quad h\in\{1,2,3\}
$$
All six predicates are falsifiable from live wire captures, SQLite rows,
golden-24 vectors, FTA receipts, and ripwire AST edges.

## 3. Base-Weight Failure Root (`impulse_root`)
The impulse root is the **single-process shadow shortcut**: a builder sees
the 16-tool surface and collapses frozen substrates into in-file regexes,
timer mocks, or catch-all empty arrays. It appears in fac_sdk_bridge.ts as
shadow BmtcaMatcher/DecisionMatrix/FcpDag classes, in brain_job_supervisor.ts
as opencode run or inherited stdio, in out paths as .yaml/.yml/.jesl.md, and
in runtime_layers.ts as catchAll(() => Effect.void). The cure is strict
delegation plus typed FI_MCP_* refusals: zero silent fallback.

## 4. Micro-Nuances & Edge Traps
- FD-1: console.log, banners, or child stdout:"inherit" corrupt JSON-RPC framing.
- WAL: PRAGMA busy_timeout=15000 must run before journal_mode=WAL and quick_check.
- Paths: assertSafePath and assertNoYamlPath guard out, target, and repo arguments.
- Reaping: reapProcessGroup sends SIGTERM to -pid, then SIGKILL after grace.
- Canon: canon_reader.ts uses O_RDONLY only; mutations route to au_propose_append.
- Positive controls: zero AU cards or offline :8090 yields typed substrate errors.
- Zero-LLM: jesl-v3-kernel and Python fia-fta-core compute FTA/FIA directly.
- Code intel: rg --json skips NUL files; quote_sha256 hashes the exact raw slice.

## 5. Cross-Domain Isomorphisms
- FD-1 isolation ↔ single-writer serial bus: only framed packets traverse the wire.
- WAL busy timeout + Effect.makeSemaphore ↔ bounded queue with finite wait budget.
- B_h(s) reverse reachability ↔ graph metric balls over the call DAG.
- FAC tri-parity across fac-ts/fac-effect/fac-py ↔ differential testing of kernels.
- FTA hard veto score -Infinity ↔ absorbing fail-closed decision state.

## 6. Scope Boundary
In scope: persistent Bun stdio MCP process (mcp_server.ts), 16 fi_* tools,
runtime_layers.ts dispatch, fac_sdk_bridge.ts, canon_reader.ts,
fta_fia_bridge.ts, rg_ripwire_bridge.ts, job_store.ts, brain_job_supervisor.ts,
output_firewall.ts, tool_validator.ts, and substrate_health.ts. Frozen:
FASB/FISB/FAC/FTA/FIA/FIC source trees and AU canon. Excluded: YAML emission,
canon mutation, LLM inference in math/code-intel paths, and opencode run/--print.

## 7. Failure Counterexamples & Verification Gate
1. mcp_server.ts spawns fasb with stdout:"inherit": stray bytes hit FD-1 and
   break framing (FI_MCP_STDIO_CORRUPT, AP-02). Gate: parse wire lines; assert 0 bad.
2. brain_job_supervisor.ts shells opencode run or --print: AP-07 violation.
   Gate: rg detector count == 0; any hit forces exit 2.
3. fac_sdk_bridge.ts declares a local class FcpDag/BmtcaMatcher: AP-01;
   Gate: assert shadow-class count == 0 (FI_MCP_SHADOW_CLASS).
4. runtime_layers.ts uses catchAll(() => Effect.void) or { ok: 1 }: AP-06;
   Gate: theatricality-gate --strict-swallows; silent_swallows_count == 0.
5. fi_fta_eval on C1 BUG-0001 returns a finite score instead of HARD_DENY/-Infinity:
   Gate: assert action == HARD_DENY ∧ score == -Infinity (FI_MCP_FTA_HARD_VETO).
6. fi_fic_query or fi_fasb_audit writes under KNOWLEDGE_GRAPHS: AP-05;
   Gate: assert O_RDONLY-only open; violation returns FI_MCP_CANON_WRITE_BANNED.

<!-- PASS2_FCP_START -->
## Pass-2 · Phase-2 FCP Matrix & Blast Verdict
- **Verdict:** `FRACTAL_VERIFIED` · `ALLOW` (`matrix_score=0.9074238888888889`)
- **Matched Archetype (272w BM-TCA):** `FAC-AX-09` (`p=0.0053`)
- **Hard Vetoes:** `[]`
- **Downstream Blast Hops:** `h1=2`, `h2=9`, `h3=0`
<!-- PASS2_FCP_END -->
