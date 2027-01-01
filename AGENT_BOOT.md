# AGENT_BOOT.md — Standalone Branch `fractal-architecture-core` (`FractalStack-v2.5.0-Sealed`)

**Role:** Core 3D BM-TCA [N,P=4,D=6] SDK (TS/Python/Effect) + @fac/brain-core persistent 12-slot warm ACP broker (SQLite+FTS5), anti-bypass Stage-0 Merkle cache, event-driven watchdog & semantic arch gate
**Sealed Source SHA:** `fec8998ad301055bbf1bac22fe456d616abd57ef`
**Full Bundled Stack:** `git clone https://github.com/leviathan-devops/fractal-intelligence.git` (`main` branch)

## Standalone Quick Start (Zero Dependency on `main`)
```bash
git clone --branch fractal-architecture-core --single-branch https://github.com/leviathan-devops/fractal-intelligence.git fractal-architecture-core
cd fractal-architecture-core
./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
```

## Included Self-Contained Assets
- Root: Complete audited Ship Package + sealed source code (`PACKAGE_AUDIT.md`, `SHIP_MANIFEST.md`, `CHECKPOINT_MANIFEST.md`, `ENGINEERING_REPORT.md`).
- `vendor/`: Direct workspace dependencies (none required).
- `brains/ars-umbris/`: Fractal_Architecture_Stack, MPSE
- `brains/semantica/`: fractal-intelligence-architecture, fractal-intelligence-core
- `brains/codebase-graphs/fractal-architecture-core/`: Plane-5 AST/call graph.
- `brains/build-logs/`: Scrubbed Fractal Stack durable-facts & state digests.
- `skills/`: fractal-consciousness, mpse-card-writing, mpse-pbt-kernel, arsumbris, semantica-context
- `harnesses/`: Ready-to-wire MCP & rules fragments for Antigravity, OpenCode, OMP, DSH, and MiMoCode.
