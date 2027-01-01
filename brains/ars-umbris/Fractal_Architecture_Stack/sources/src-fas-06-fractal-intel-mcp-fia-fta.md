# Source Hub: `fractal-intel-mcp`, `fia-engine` & `fia-fta-core` (`SRC-FAS-06`)

- **ID:** `SRC-FAS-06`
- **Category:** `Source Hub`
- **Kind:** `source_repo`
- **Status:** `primary`
- **TLDR:** Primary provenance hub for the unified 16-tool `fractal-intel-mcp@7cfbe31` server (`runs.sqlite` WAL supervisor, 12/12 `fi_substrate_health`), Effect-TS stateful planner `fia-engine@f1a2d5b` (`fia_state.sqlite` SHA-256 tamper protection, SWE & Plutus connectors), and Python 3.12 6-verb kernel `fia-fta-core@5cac9f8`.
anchor: $FRACTAL_HOME/packages/fractal-intel-mcp/src/mcp_server.ts

## Primary Disk Artifacts
- `$FRACTAL_HOME/packages/fractal-intel-mcp/src/{mcp_server,contracts,job_store,brain_job_supervisor,fta_fia_bridge,fac_sdk_bridge,canon_reader,rg_ripwire_bridge,output_firewall,substrate_health,tool_validator,runtime_layers}.ts`
- `$FRACTAL_HOME/packages/fia-engine/src/{index,cli,types,planner,store,connectors/swe,connectors/plutus}.ts`
- `$FRACTAL_HOME/packages/fia-fta-core/src/fia_fta_core/{cli,tensor,decision_matrix,solvers,anti_lobotomy,jesl_bridge,__main__}.py`
- `$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md` & `UNIVERSAL_FIA_AND_TENSOR_KERNEL_CAD_BLUEPRINT_v1.md`

## Anchored Canon Cards
- Systems: [[fas-sys-06-fractal-intel-mcp-unified-surface]], [[fas-sys-07-fia-engine-stateful-effect-planner]], [[fas-sys-08-fia-fta-core-python-math-kernel]]
- Foundations & Axioms: [[fas-fnd-05-cauchy-factor-graph-viterbi-and-interval-tree]], [[fas-ax-08-cross-runtime-tri-parity-wire-law]], [[fas-ax-11-downward-one-way-plane-isolation-law]]
- Episodes & Decisions: [[fas-ep-05-wallclock-guillotines-and-brittle-patterns-purge]], [[fas-ep-09-wave4-seven-bypass-classes-and-fate-v44-overhaul]], [[fas-dec-08-honest-spec-vs-code-drift-and-closure-roadmap]]
- Governance: [[MAP]], [[CHARTER]], [[RECORD]]
