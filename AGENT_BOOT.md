# AGENT_BOOT.md — Standalone Branch `afmc-v2` (`FractalStack-v2.5.0-Sealed`)

**Role:** AFMC v2.1 (<1 KB Aether Fractal Machine Code) cognitive boot conduit compiler & verifier
**Sealed Source SHA:** `53083604149cabaaa4c64ce1e47645719a5b63b2`
**Full Bundled Stack:** `git clone https://github.com/leviathan-devops/fractal-intelligence.git` (`main` branch)

## Standalone Quick Start (Zero Dependency on `main`)
```bash
git clone --branch afmc-v2 --single-branch https://github.com/leviathan-devops/fractal-intelligence.git afmc-v2
cd afmc-v2
./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
```

## Included Self-Contained Assets
- Root: Complete audited Ship Package + sealed source code (`PACKAGE_AUDIT.md`, `SHIP_MANIFEST.md`, `CHECKPOINT_MANIFEST.md`, `ENGINEERING_REPORT.md`).
- `vendor/`: Direct workspace dependencies (fractal-architecture-core).
- `brains/ars-umbris/`: Fractal_Architecture_Stack, Fractal_Intelligence_Core
- `brains/semantica/`: afmc, afmc-failures
- `brains/codebase-graphs/afmc-v2/`: Plane-5 AST/call graph.
- `brains/build-logs/`: Scrubbed Fractal Stack durable-facts & state digests.
- `skills/`: afmc-v2-compiler, fractal-consciousness
- `harnesses/`: Ready-to-wire MCP & rules fragments for Antigravity, OpenCode, OMP, DSH, and MiMoCode.
