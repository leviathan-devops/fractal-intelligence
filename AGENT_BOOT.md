# AGENT_BOOT.md — Standalone Branch `fractal-intel-mcp` (`FractalStack-v2.5.0-Sealed`)

**Role:** Unified 16-tool fi_* stdio JSON-RPC 2.0 MCP server with coalesced event-driven context pushes (final|macro_phase), persistent FTS5 session queries, and full FASB/FISB/FAC/FIC/FTA/FIA/rg/ripwire bridging across 5 harnesses
**Sealed Source SHA:** `fbdc5679b31bdd84a9b6b3c8a4c720fecbd8eeff`
**Full Bundled Stack:** `git clone https://github.com/leviathan-devops/fractal-intelligence.git` (`main` branch)

## Standalone Quick Start (Zero Dependency on `main`)
```bash
git clone --branch fractal-intel-mcp --single-branch https://github.com/leviathan-devops/fractal-intelligence.git fractal-intel-mcp
cd fractal-intel-mcp
./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
```

## Included Self-Contained Assets
- Root: Complete audited Ship Package + sealed source code (`PACKAGE_AUDIT.md`, `SHIP_MANIFEST.md`, `CHECKPOINT_MANIFEST.md`, `ENGINEERING_REPORT.md`).
- `vendor/`: Direct workspace dependencies (fractal-architecture-core).
- `brains/ars-umbris/`: Fractal_Architecture_Stack, Fractal_Intelligence_Core, JESL, MPSE
- `brains/semantica/`: fractal-intelligence-core, fasb-fisb-system-brains, afmc, fractal-intelligence-architecture
- `brains/codebase-graphs/fractal-intel-mcp/`: Plane-5 AST/call graph.
- `brains/build-logs/`: Scrubbed Fractal Stack durable-facts & state digests.
- `skills/`: fractal-intel-mcp, fasb, fisb, fia-tensor-kernel, afmc-v2-compiler, arsumbris, semantica-context, multibrain-memory-storage
- `harnesses/`: Ready-to-wire MCP & rules fragments for Antigravity, OpenCode, OMP, DSH, and MiMoCode.
