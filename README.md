# Fractal Intelligence Stack (`FractalStack-v2.5.0-Sealed`)

Complete, self-contained **disaster-recovery & multi-harness runtime** for the 9-architecture Fractal Intelligence ecosystem.
Clone `main` to restore the entire stack, upstream substrates (`Ars Umbris`, `Semantica`, `MPSE PBT Kernel`, `JESL`, `System One :8090`), Multi-Brain knowledge graphs, skills, and 5-harness adapters on a brand-new machine — or clone any of the **9 standalone architecture branches** independently without needing `main`.

## Multidimensional Branch Architecture (`10` Branches)

```
┌────────────────────────────────────┐
│  main (Full DR Bridge & Runtime)   │
│  9 pkgs + upstreams + brains +     │
│  17 skills + 5 harness adapters    │
└─────────────────┬──────────────────┘
                  │ 9 standalone
                  │ orphan branches
                  ▼
┌────────────────────────────────────┐
│ 1. fractal-architecture-core (FAC) │
│ 2. fia-fta-core (Py FTA/FIA Math)  │
│ 3. jesl-v3-kernel (0-LLM JESL/FTA) │
│ 4. afmc-v2 (<1KB Boot Compiler)    │
│ 5. fic-runtime-v2 (L1 Boot Plugin) │
│ 6. fasb-cli (Arch System Brain)    │
│ 7. fisb-cli (Impl System Brain)    │
│ 8. fia-engine (Multi-Turn Planner) │
│ 9. fractal-intel-mcp (16 fi_* MCP) │
└────────────────────────────────────┘
```

## Quick Start (Zero-to-Live in 1 Command)

```bash
git clone https://github.com/leviathan-devops/fractal-intelligence.git ~/.fractal-intelligence
cd ~/.fractal-intelligence
./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | all
```

### Start Headless System One (`:8090`) for Semantic JESL Judges
```bash
export GEMINI_API_KEY="<your-gemini-api-key>"
fractal-systemone --host 127.0.0.1 --port 8090 --backend gemini-decisions --model gemini-decision-2
```

### Standalone Single-Architecture Download (No `main` Needed)
Every architecture branch carries its latest audited ship package, vendored workspace dependencies, its own Multi-Brain dataset slice, relevant skills, 5-harness configs, and a standalone `bootstrap.sh`:

| Architecture / Branch | Sealed SHA | Standalone Single-Branch Clone | Role |
|---|---|---|---|
| `fractal-architecture-core` | `fec8998ad301` | `git clone -b fractal-architecture-core --single-branch https://github.com/leviathan-devops/fractal-intelligence.git` | Core 3D BM-TCA [N,P=4,D=6] SDK (TS/Python/Effect) + @fac/brain-core persistent 12-slot warm ACP broker (SQLite+FTS5), anti-bypass Stage-0 Merkle cache, event-driven watchdog & semantic arch gate |
| `fia-fta-core` | `c6c0c29dfa14` | `git clone -b fia-fta-core --single-branch https://github.com/leviathan-devops/fractal-intelligence.git` | Deterministic Python 3.12 FTA/FIA math kernel (tensor-check, matrix-eval, viterbi-solve, cauchy-solve, jesl-eval, anti-lobotomy) |
| `jesl-v3-kernel` | `2c1920845590` | `git clone -b jesl-v3-kernel --single-branch https://github.com/leviathan-devops/fractal-intelligence.git` | Effect-TS JESL v3 0-LLM schema validator, -Infinity FTA evaluator, diagnose & replay kernel |
| `afmc-v2` | `53083604149c` | `git clone -b afmc-v2 --single-branch https://github.com/leviathan-devops/fractal-intelligence.git` | AFMC v2.1 (<1 KB Aether Fractal Machine Code) cognitive boot conduit compiler & verifier |
| `fic-runtime-v2` | `ad3fb99c553f` | `git clone -b fic-runtime-v2 --single-branch https://github.com/leviathan-devops/fractal-intelligence.git` | Fractal Intelligence Core v2.1 L1 boot conduit plugin (<1 KB, 12 axioms + 4 episodes) & zero-regex A/B harness |
| `fasb-cli` | `434a2af6ed70` | `git clone -b fasb-cli --single-branch https://github.com/leviathan-devops/fractal-intelligence.git` | Fractal Architecture System Brain v2.5 — persistent warm ACP shards (8..12 risk-tiered slots), anti-bypass Stage-0 Merkle cache, FTS5 sessions CLI, AST census, WAL swarm DB, and :8090 JESL judges |
| `fisb-cli` | `ed341abf95fa` | `git clone -b fisb-cli --single-branch https://github.com/leviathan-devops/fractal-intelligence.git` | Fractal Implementation System Brain v2.5 — persistent warm ACP shards (8..12 risk-tiered slots), anti-bypass Stage-0 Merkle cache, FTS5 sessions CLI, honest 6-axis Stage-3 tensor, and Semantica seal verification gate |
| `fia-engine` | `8c826c275f73` | `git clone -b fia-engine --single-branch https://github.com/leviathan-devops/fractal-intelligence.git` | Stateful Effect-TS multi-turn Fractal Intelligence Architecture (FIA) planner & typed domain connectors |
| `fractal-intel-mcp` | `fbdc5679b31b` | `git clone -b fractal-intel-mcp --single-branch https://github.com/leviathan-devops/fractal-intelligence.git` | Unified 16-tool fi_* stdio JSON-RPC 2.0 MCP server with coalesced event-driven context pushes (final|macro_phase), persistent FTS5 session queries, and full FASB/FISB/FAC/FIC/FTA/FIA/rg/ripwire bridging across 5 harnesses |

## Repository Layout (`main`)
- `AGENT_BOOT.md` — Zero-assumption resume manual for any AI agent booting from scratch.
- `MANIFEST.json` — Machine-readable inventory of all packages, branches, upstreams, brains, skills, and harnesses.
- `bootstrap.sh` — Portable installer, CLI wrapper generator, MCP/skill wirer, and live 16-tool JSON-RPC smoke verifier.
- `packages/` — All 9 Fractal Stack architectures synchronized with their latest `SHIP_PACKAGES` & `FractalStack-v2.5.0-Sealed`.
- `upstream/` — Self-contained `ars-umbris`, `semantica-context`, `mpse-pbt-kernel`, `psychoscript-runtime`, and `system-one` (`:8090` + JESL/Aether boilerplates).
- `brains/` — Scrubbed Multi-Brain datasets: Brain-2 Ars Umbris (`Fractal_Architecture_Stack`, `Fractal_Intelligence_Core`, `JESL`, `MPSE`), Brain-4 Semantica (`7` fractal decision graphs), Plane-5 Codebase Graphs (`9` repos), and Brain-3 build-log digests (`ER-8`).
- `skills/` — All 17 portable `SKILL.md` workflow specifications.
- `harnesses/` — Drop-in MCP configs and `AGENTS.md`/`GEMINI.md` rule snippets for **Antigravity**, **OpenCode**, **OMP**, **DSH**, and **MiMoCode**.
