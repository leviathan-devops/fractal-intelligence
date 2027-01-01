# AGENT_BOOT.md — Standalone Branch `fia-engine` (`FractalStack-v2.5.0-Sealed`)

**Role:** Stateful Effect-TS multi-turn Fractal Intelligence Architecture (FIA) planner & typed domain connectors
**Sealed Source SHA:** `8c826c275f73c187adf14b772c9e5fe60979a9de`
**Full Bundled Stack:** `git clone https://github.com/leviathan-devops/fractal-intelligence.git` (`main` branch)

## Standalone Quick Start (Zero Dependency on `main`)
```bash
git clone --branch fia-engine --single-branch https://github.com/leviathan-devops/fractal-intelligence.git fia-engine
cd fia-engine
./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
```

## Included Self-Contained Assets
- Root: Complete audited Ship Package + sealed source code (`PACKAGE_AUDIT.md`, `SHIP_MANIFEST.md`, `CHECKPOINT_MANIFEST.md`, `ENGINEERING_REPORT.md`).
- `vendor/`: Direct workspace dependencies (fractal-architecture-core).
- `brains/ars-umbris/`: Fractal_Architecture_Stack, Fractal_Intelligence_Core
- `brains/semantica/`: fractal-intelligence-architecture, fractal-intelligence-core
- `brains/codebase-graphs/fia-engine/`: Plane-5 AST/call graph.
- `brains/build-logs/`: Scrubbed Fractal Stack durable-facts & state digests.
- `skills/`: fia-tensor-kernel, fractal-consciousness, e2e-dogfood-crash-test, mpse-pbt-kernel
- `harnesses/`: Ready-to-wire MCP & rules fragments for Antigravity, OpenCode, OMP, DSH, and MiMoCode.
