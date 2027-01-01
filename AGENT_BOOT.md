# AGENT_BOOT.md — Standalone Branch `fic-runtime-v2` (`FractalStack-v2.5.0-Sealed`)

**Role:** Fractal Intelligence Core v2.1 L1 boot conduit plugin (<1 KB, 12 axioms + 4 episodes) & zero-regex A/B harness
**Sealed Source SHA:** `ad3fb99c553f4398f4ad8216ab5dd72f81e84cdc`
**Full Bundled Stack:** `git clone https://github.com/leviathan-devops/fractal-intelligence.git` (`main` branch)

## Standalone Quick Start (Zero Dependency on `main`)
```bash
git clone --branch fic-runtime-v2 --single-branch https://github.com/leviathan-devops/fractal-intelligence.git fic-runtime-v2
cd fic-runtime-v2
./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
```

## Included Self-Contained Assets
- Root: Complete audited Ship Package + sealed source code (`PACKAGE_AUDIT.md`, `SHIP_MANIFEST.md`, `CHECKPOINT_MANIFEST.md`, `ENGINEERING_REPORT.md`).
- `vendor/`: Direct workspace dependencies (fractal-architecture-core, afmc-v2).
- `brains/ars-umbris/`: Fractal_Intelligence_Core, Fractal_Architecture_Stack
- `brains/semantica/`: fractal-intelligence-core, fractal-intelligence-core-failures
- `brains/codebase-graphs/fic-runtime-v2/`: Plane-5 AST/call graph.
- `brains/build-logs/`: Scrubbed Fractal Stack durable-facts & state digests.
- `skills/`: fractal-consciousness, afmc-v2-compiler, fia-tensor-kernel
- `harnesses/`: Ready-to-wire MCP & rules fragments for Antigravity, OpenCode, OMP, DSH, and MiMoCode.
