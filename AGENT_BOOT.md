# AGENT_BOOT.md — Standalone Branch `jesl-v3-kernel` (`FractalStack-v2.5.0-Sealed`)

**Role:** Effect-TS JESL v3 0-LLM schema validator, -Infinity FTA evaluator, diagnose & replay kernel
**Sealed Source SHA:** `2c192084559032d89c8ad5469479f652fd9d5384`
**Full Bundled Stack:** `git clone https://github.com/leviathan-devops/fractal-intelligence.git` (`main` branch)

## Standalone Quick Start (Zero Dependency on `main`)
```bash
git clone --branch jesl-v3-kernel --single-branch https://github.com/leviathan-devops/fractal-intelligence.git jesl-v3-kernel
cd jesl-v3-kernel
./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
```

## Included Self-Contained Assets
- Root: Complete audited Ship Package + sealed source code (`PACKAGE_AUDIT.md`, `SHIP_MANIFEST.md`, `CHECKPOINT_MANIFEST.md`, `ENGINEERING_REPORT.md`).
- `vendor/`: Direct workspace dependencies (fractal-architecture-core).
- `brains/ars-umbris/`: JESL, Fractal_Architecture_Stack
- `brains/semantica/`: fractal-intelligence-core, fractal-intelligence-architecture
- `brains/codebase-graphs/jesl-v3-kernel/`: Plane-5 AST/call graph.
- `brains/build-logs/`: Scrubbed Fractal Stack durable-facts & state digests.
- `skills/`: jesl-warhead-writing, mpse-card-writing, fia-tensor-kernel, aether-circuit-schematic
- `harnesses/`: Ready-to-wire MCP & rules fragments for Antigravity, OpenCode, OMP, DSH, and MiMoCode.
