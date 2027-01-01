# AGENT_BOOT.md — Standalone Branch `fia-fta-core` (`FractalStack-v2.5.0-Sealed`)

**Role:** Deterministic Python 3.12 FTA/FIA math kernel (tensor-check, matrix-eval, viterbi-solve, cauchy-solve, jesl-eval, anti-lobotomy)
**Sealed Source SHA:** `c6c0c29dfa142e5065c1e4f3c44168cb95a9f268`
**Full Bundled Stack:** `git clone https://github.com/leviathan-devops/fractal-intelligence.git` (`main` branch)

## Standalone Quick Start (Zero Dependency on `main`)
```bash
git clone --branch fia-fta-core --single-branch https://github.com/leviathan-devops/fractal-intelligence.git fia-fta-core
cd fia-fta-core
./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
```

## Included Self-Contained Assets
- Root: Complete audited Ship Package + sealed source code (`PACKAGE_AUDIT.md`, `SHIP_MANIFEST.md`, `CHECKPOINT_MANIFEST.md`, `ENGINEERING_REPORT.md`).
- `vendor/`: Direct workspace dependencies (fractal-architecture-core).
- `brains/ars-umbris/`: Fractal_Architecture_Stack, Fractal_Intelligence_Core
- `brains/semantica/`: fractal-intelligence-architecture, fractal-intelligence-core
- `brains/codebase-graphs/fia-fta-core/`: Plane-5 AST/call graph.
- `brains/build-logs/`: Scrubbed Fractal Stack durable-facts & state digests.
- `skills/`: fia-tensor-kernel, fractal-consciousness, mpse-pbt-kernel
- `harnesses/`: Ready-to-wire MCP & rules fragments for Antigravity, OpenCode, OMP, DSH, and MiMoCode.
