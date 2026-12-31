---
name: fasb
description: "Run FASB v2.4 (Fractal Architecture System Brain) reactive codebase audits over @fac/brain-core + FAC + JESL + MPSE foundations: 100% AST-wide Stage-0 coverage, E2E Live Dogfood Proof Plane (`E2E_DOGFOOD_PROOF_MISSING` — unit-test-only claims banned), live v2.4 anti-bypass vetoes (`UNIT_TEST_SUBSTITUTION_BANNED`, `TOY_FIXTURE_DOGFOOD_SUBSTITUTION`, `--require-seeds`, `FASB_BLAST_EMPTY_SEEDS`), AST + :8090 JESL Semantic Architecture Gate (`ARCH_BRITTLE_DESIGN_VETO` killing wall-clock stream timeouts, sleepSync/polling, stdout brace-scraping, sibling clones), SOPK :8090 pre-filtering (`RED_FLAG>=0.65`), 3-chokepoint pure-JSON/MD firewall (`YAML_FORBIDDEN`), honest 6-axis `FacPlaneTensor4x6` (0 synthetic jitter), and `FractalStreamEvent.v1` NDJSON streaming via `bin/fasb`."
---

# FASB v2.4 — Fractal Architecture System Brain CLI

Run `fasb` directly from any working directory (including `/tmp`) to verify claimed builds against frozen specs, 100% AST-wide repo coverage, live `e2e-dogfood-crash-test` runtime proofs, `@fac/core` 4x6 masked tensors, Kahn `FcpDag` acyclicity, disk-verified quotes, and pure RFC 8259 JESL verification cards.

## CLI Entrypoint

Binary: `fasb`

```bash
fasb audit <target> [--spec <file>] [--transcript <jsonl>] [--runtime-proof <proof.json>] [--require-dogfood] [--ndjson] [--project <slug>] [--out <dir>]
fasb triage <target> [--spec <file>] [--ndjson] [--out <dir>]
fasb blast <audit-dir> [--require-seeds]
fasb inspect <audit-dir>
```

## Four-Plane Non-Regressing Pipeline, Output-Gate Firewall & Exit Codes

1. **Stage 0 + 1 (`100%` AST Repo Census + `:8090` SOPK & Semantic Architecture Gate):** Scans `100%` of production `.ts`/`.py` files (`ast_repo_census.ts` — zero 8-file/15% sampling blind spots), runs batched `:8090` JESL v2.1 semantic architecture & JESL/MPSE detectors (`ARCH_BRITTLE_DESIGN_VETO` on wall-clock stream timeouts, `Bun.sleepSync`/polling, stdout brace-scraping, sibling copy-paste, and `FIC-AX-04` regex-as-intelligence), and mints pure `mpse_cards/BUILD-MPSE-01.{json,md}` + `j_in/J-NNNN.jesl.json` (`RED_FLAG >= 0.65`).
2. **Stage 2 (Event-Driven Thanatos + E2E Dogfood Proof Plane):** Runs event-driven `opencode acp` sessions over `@fac/brain-core` `IdleHeartbeatWatchdog` (zero fixed wall-clock guillotines), verifies live consumer dogfood receipts (`e2e_dogfood_proof_plane.ts`: consumer surface, PID `lstart >= mtime`, negative/restart control, out-of-band DB/pixel proof, `0` zombies — unit-test-only claims fail closed with `E2E_DOGFOOD_PROOF_MISSING`), and emits 1:1 `BUG-NNNN-<slug>.{jesl.json,md}` through **Chokepoint 1** (`JeslOutputGateFirewall`, `rg` `DiskQuoteBracket`).
3. **Stage 3 (`FAC` Honest 6-Axis Phase-2 FCP):** Packs 4x6 `FacPlaneTensor4x6` from 6 real measured axes (ZERO synthetic `+0.00x` jitter; unmeasured cells strictly `value=null, validMask=false`), executes `runFacAuditPipeline`, mutates `pass2_fcp_enrichment` structurally (**Chokepoint 2**, byte-idempotent, zero `.replace()`), and passes **Chokepoint 3** (`0` YAML, `0` `.jesl.md`).

- **`exit 0` (`FRACTAL_VERIFIED`):** `0` atomic bugs, `0` `-Infinity` hard vetoes, and verified live E2E dogfood proof (when auditing claimed-prod targets).
- **`exit 2` (`SHIP_BLOCKED` / Fail-Closed):** Any hard veto (`UNIT_TEST_SUBSTITUTION_BANNED`, `TOY_FIXTURE_DOGFOOD_SUBSTITUTION`, `FASB_BLAST_EMPTY_SEEDS`, `ARCH_BRITTLE_DESIGN_VETO`, `E2E_DOGFOOD_PROOF_MISSING`, `DEGENERATE_AXIS_VARIANCE`, `ROW_AS_PROOF`, `SELF_MIRROR_THEATER`, `SCHEMA_MISMATCH`), atomic bug, firewall violation (`JESL_OUTPUT_GATE_FIREWALL_BLOCKED`, `YAML_FORBIDDEN`), or lost substrate (`FASB_SYSTEMONE_UNAVAILABLE`, `FASB_GRAPH_POSITIVE_ZERO`, `FASB_RIPWIRE_UNAVAILABLE`, `FASB_FABRICATED_CITATION`).

## Live v2.4 Anti-Bypass Tokens

- `UNIT_TEST_SUBSTITUTION_BANNED`: Rejects unit tests (`bun test`, `pytest`, `vitest`, `jest`, mocks, `--dry-run`) substituted for `mpse-pbt-kernel` (`pbt1:`) + live E2E dogfood proof.
- `TOY_FIXTURE_DOGFOOD_SUBSTITUTION`: Rejects 1-file toy fixtures or synthetic scratch targets masquerading as real multi-file dogfood proof.
- `--require-seeds` / `FASB_BLAST_EMPTY_SEEDS`: `fasb blast --require-seeds` fails closed (`FASB_BLAST_EMPTY_SEEDS`) whenever `seedCount == 0`.

## Five Emitted Artifacts (`--out` · Pure JSON + Pure MD · ZERO YAML)

1. `mpse_cards/BUILD-MPSE-01.json` + `mpse_cards/BUILD-MPSE-01.md` + `mpse_cards/j_in/J-*.jesl.json` (schema: `templates/build_mpse_card.schema.json`)
2. `bug_jesl_cards/BUG-NNNN-<slug>.jesl.json` + `bug_jesl_cards/BUG-NNNN-<slug>.md` (schema: `templates/atomic_bug_card.schema.json`)
3. `thanatos_report.md` (bounded Pass-2 footer)
4. `semantica_rca.json` (with `notes` + `pass2_fcp_enrichment`)
5. `graphify_bugs.json` (+ `audit_receipt.json` & `aether_runs.sqlite`)
