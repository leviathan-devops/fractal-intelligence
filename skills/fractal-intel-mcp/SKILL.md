---
name: fractal-intel-mcp
description: Unified Fractal Intelligence MCP server (`fi_*` 16 tools) for FASB/FISB audits, in-process FAC SDK evaluation, read-only FIC/JESL/MPSE canon queries, deterministic FTA/FIA solvers, quote-SHA256 ripgrep, and AST ripwire blast analysis.
---

# Fractal Intelligence Unified MCP (`fractal-intel-mcp`)

Single stdio JSON-RPC 2.0 server consolidating all six Fractal substrates plus `rg` and `ripwire`. Every tool returns a bounded RFC 8259 JSON `FiMcpEnvelope` (`<= 32768 B` inline, overflow spilled to `file://` URIs).

## Tool Routing Table (16 `fi_*` Tools)

- **Health & Positive Controls:** `fi_substrate_health({ deep_parity?: true })` — verifies `> 0` positive controls across all 12 required substrates (`sopk`, `acp`, `fac`, `fic`, `fasb`, `fisb`, `fta`, `fia`, `rg`, `ripwire`, `afmc_v2`, `fia_engine`).
- **Brain-2 Read-Only Canon (`O_RDONLY`):** `fi_fic_query({ corpus: "fic"|"jesl"|"mpse"|"conduit"|"all", query?, card_id?, limit? })`.
- **FAC SDK (0-LLM In-Process):**
  - `fi_fac_query({ mode: "list"|"card"|"archetypes"|"parity", id? })`
  - `fi_fac_eval({ op: "bmtca"|"matrix"|"dag_blast"|"mpse_validate", payload })`
- **Deterministic Math (0-LLM Subprocess):**
  - `fi_fta_eval({ op: "validate"|"fta-eval"|"diagnose"|"replay", input_json })`
  - `fi_fia_solve({ op: "tensor-check"|"matrix-eval"|"viterbi-solve"|"cauchy-solve"|"anti-lobotomy", payload })`
- **Code Intelligence (FIC-AX-04 Split):**
  - `fi_rg_search({ pattern, path, glob?, max_matches?, verify_sha256?, flag_yaml? })` — literal disk truth + `quote_sha256`
  - `fi_ripwire_blast({ repo, symbol, mode: "find"|"callers"|"impact"|"explore", max_hops? })` — AST call graph + `@fac/core` `FcpDag` blast
- **FASB/FISB Audits (Async WAL via `fractal_jobs.sqlite`, auto-migrating legacy `runs.sqlite`):**
  - `fi_fasb_audit` / `fi_fisb_audit` — waits up to `wait_ms` (default `5000ms`), then returns `run_id`
  - `fi_job_status({ run_id, include_bugs? })` — polls WAL job state, PID liveness, verdict, and log tail
  - `fi_fasb_triage` / `fi_fasb_blast` / `fi_fisb_triage` / `fi_fisb_drift` / `fi_fisb_seal_check`

## Hard Rules

- Zero YAML writes or `.jesl.md` outputs (`FI_MCP_YAML_FORBIDDEN`).
- Zero mutation of Brain-2 `KNOWLEDGE_GRAPHS/` or Brain-4 `CONTEXT_GRAPHS/`.
- Zero `opencode run` / `--print` subprocesses.
