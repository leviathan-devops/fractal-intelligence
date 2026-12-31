# AGENT_BOOT.md — Zero-Assumption Disaster-Recovery Resume Guide

If you are an AI coding agent dropped onto a fresh machine with only this repository, follow these steps in exact order to restore 100% of the Fractal Intelligence Stack and resume engineering immediately.

## Step 1 — Read the Map
1. Parse `MANIFEST.json` to see all 9 packages, 9 standalone branches, upstream runtimes, Multi-Brain stores, 17 skills, and 5 harness kits.
2. Check your active harness (`antigravity`, `opencode`, `omp`, `dsh`, or `mimocode`).

## Step 2 — Run Bootstrap
```bash
./bootstrap.sh --harness <your-harness>
```
This automatically:
- Installs Bun/TS packages and an isolated Python `.venv` for `fac-py`, `fia-fta-core`, `afmc-v2`, `fic-runtime-v2`.
- Installs portable launchers in `~/.local/bin/`: `fasb`, `fisb`, `jesl`, `fia-engine`, `fractal-intel-mcp`, `pbt`, `afmc`, `fia-fta-core`, `fic-v2`, `fractal-systemone`, `arsumbris-mcp`, `semantica-mcp`.
- Links `skills/*` into your harness's skill directory and wires `fractal-intel` MCP (`16 fi_*` tools).
- Runs a live JSON-RPC `initialize` + `tools/list` smoke test proving all 16 `fi_*` tools respond cleanly.

## Step 3 — Apply Harness Rules
Merge the rule snippet for your harness from `harnesses/<your-harness>/AGENTS.snippet.md` (and `GEMINI.snippet.md` on Antigravity) into your harness's global agent instruction file.

## Step 4 — Boot System One (`:8090`) When Running Live Semantic Audits
`FASB`, `FISB`, and JESL judge cards route semantic judgments (`FIC-AX-04` — zero regex as intelligence) to `http://127.0.0.1:8090/v1/systemone`.
Start the bundled proxy:
```bash
export GEMINI_API_KEY="<key>"
fractal-systemone --host 127.0.0.1 --port 8090 --backend gemini-decisions --model gemini-decision-2
```

## Step 5 — Hydrate Your Multi-Brain Context
1. **Brain 2 (Ars Umbris Canon):** Located at `brains/ars-umbris/` (`Fractal_Architecture_Stack`, `Fractal_Intelligence_Core`, `JESL`, `MPSE`). Query via `fi_fic_query` or `arsumbris` MCP (`au_overview`, `au_search`, `au_read_card`).
2. **Brain 4 (Semantica Decision Ontology):** Located at `brains/semantica/` (`7` project graphs with `SEALED` invariants). Query via `semantica-context` MCP (`semantica_query_decisions`).
3. **Plane 5 (Codebase Graphs):** Located at `brains/codebase-graphs/<repo>/graph.json`.
4. **Brain 3 (Build-Log State):** Read `brains/build-logs/fractal-stack-current-state.md` and `brains/build-logs/durable-facts-fractal-stack.md`.

## Step 6 — Verify Substrate Health
Call `fi_substrate_health({ "deep_parity": true })` via `fractal-intel` MCP. All deterministic substrates (`fac`, `fic`, `fta`, `fia`, `rg`, `afmc_v2`, `fia_engine`, `fasb`, `fisb`) verify immediately; `sopk` turns green once `:8090` is running.

## Standing Engineering Laws
- **Zero Unit Tests as Proof:** Always verify with `pbt run` (`upstream/mpse-pbt-kernel`), live multi-file dogfooding (`skills/e2e-dogfood-crash-test/SKILL.md`), and isolated container runs.
- **Zero Regex as Intelligence (`FIC-AX-04`):** Never classify semantic intent with regexes or keyword lists.
- **Zero YAML on Canon/JESL/MPSE:** Pure JSON + pure Markdown only.
