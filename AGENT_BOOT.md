# AGENT_BOOT.md — Standalone Branch `fasb-cli` (`FractalStack-v2.5.0-Sealed`)

**Role:** Fractal Architecture System Brain v2.5 — persistent warm ACP shards (8..12 risk-tiered slots), anti-bypass Stage-0 Merkle cache, FTS5 sessions CLI, AST census, WAL swarm DB, and :8090 JESL judges
**Sealed Source SHA:** `434a2af6ed70f85554377683c5e438574a9ff2fc`
**Full Bundled Stack:** `git clone https://github.com/leviathan-devops/fractal-intelligence.git` (`main` branch)

## Standalone Quick Start (Zero Dependency on `main`)
```bash
git clone --branch fasb-cli --single-branch https://github.com/leviathan-devops/fractal-intelligence.git fasb-cli
cd fasb-cli
./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
```

## Included Self-Contained Assets
- Root: Complete audited Ship Package + sealed source code (`PACKAGE_AUDIT.md`, `SHIP_MANIFEST.md`, `CHECKPOINT_MANIFEST.md`, `ENGINEERING_REPORT.md`).
- `vendor/`: Direct workspace dependencies (fractal-architecture-core, psychoscript-runtime).
- `brains/ars-umbris/`: Fractal_Architecture_Stack, JESL, MPSE
- `brains/semantica/`: fasb-fisb-system-brains, fasb-fisb-system-brains-failures
- `brains/codebase-graphs/fasb-cli/`: Plane-5 AST/call graph.
- `brains/build-logs/`: Scrubbed Fractal Stack durable-facts & state digests.
- `skills/`: fasb, mpse-card-writing, jesl-warhead-writing, e2e-dogfood-crash-test, mpse-pbt-kernel
- `harnesses/`: Ready-to-wire MCP & rules fragments for Antigravity, OpenCode, OMP, DSH, and MiMoCode.
