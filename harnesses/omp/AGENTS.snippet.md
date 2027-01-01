# Fractal Intelligence Stack — Harness Agent Rules (fractal-architecture-core)

## Operating Invariants
1. **Unified Fractal MCP (`fractal-intel`):** Use the 16 `fi_*` tools for architecture/codebase audits (`fi_fasb_audit`, `fi_fasb_triage`, `fi_fasb_blast`), spec-vs-code drift & seal verification (`fi_fisb_audit`, `fi_fisb_drift`, `fi_fisb_seal_check`), FAC SDK (`fi_fac_query`, `fi_fac_eval`), Brain-2 canon (`fi_fic_query`), deterministic FTA/FIA solvers (`fi_fta_eval`, `fi_fia_solve`), quote-SHA256 disk search (`fi_rg_search`), AST blast (`fi_ripwire_blast`), and `fi_substrate_health`.
2. **Zero Regex as Intelligence (`FIC-AX-04`):** Reserve regex strictly for deterministic wire syntax (JSON, SHAs, file paths). Route semantic/intent judgments to JESL typed judge cards on System One (`http://127.0.0.1:8090/v1/systemone`) + AST (`ripwire`/`graphify`).
3. **Zero Unit Tests as Proof:** Never submit unit tests, mocks, `--dry-run`, or 1-file synthetic toys as production proof. Verify with: (a) Property-Based Testing (`pbt run` via `mpse-pbt-kernel`), (b) live multi-file dogfooding (`e2e-dogfood-crash-test`), and (c) isolated container crash-testing.
4. **Event-Driven Liveness:** Never wrap active streams in fixed wall-clock timeouts; use activity-reset idle watchdogs (`StreamIdleWatchdog` / `PyStreamWatchdog`) and typed NDJSON/JSON-RPC only.
5. **Zero YAML on Canon/JESL/MPSE:** Pure RFC 8259 JSON + pure Markdown only (`YAML_FORBIDDEN`).
6. **Multi-Brain Read Discipline:** Query Brain-2 Ars Umbris (`Fractal_Architecture_Stack`, `Fractal_Intelligence_Core`, `JESL`, `MPSE`) and Brain-4 Semantica `SEALED` laws before modifying core invariants.
