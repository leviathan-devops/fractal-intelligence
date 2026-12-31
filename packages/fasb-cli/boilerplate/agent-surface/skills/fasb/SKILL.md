---
name: fasb
description: "Run FASB v2.1.1 (Fractal Architecture System Brain) reactive codebase audits over FAC + JESL + MPSE foundations (YAML_FORBIDDEN, tier-1 LLM leaks, stub *Live layers, channel swallows, NUL bytes), SOPK :8090 pre-filtering (RED_FLAG>=0.65), Effect-TS + PsychoScript Thanatos analysis, 3-chokepoint pure-JSON JESL firewall, and FAC v1.0.2 4x6 FCP DecisionMatrix gating via `bin/fasb`."
---

# FASB v2.1.1 — Fractal Architecture System Brain CLI

Run `fasb` directly from any working directory (including `/tmp`) to verify claimed builds against frozen specs, `@fac/core` 4x6 masked tensors, Kahn `FcpDag` acyclicity, disk-verified quotes, and pure RFC 8259 JESL verification cards.

## CLI Entrypoint

Binary: `fasb`

```bash
fasb audit <target> [--spec <file>] [--transcript <jsonl>] [--project <slug>] [--out <dir>]
fasb triage <target> [--spec <file>] [--out <dir>]
fasb blast <audit-dir>
fasb inspect <audit-dir>
```

## Two-Stage Split, Output-Gate Firewall & Exit Codes

1. **Stage 0 + 1 (`M_spec` + `:8090` SOPK):** Mints pure `mpse_cards/BUILD-MPSE-01.json` + `BUILD-MPSE-01.md` (G0..G5 validated, zero YAML) and post-SOPK reconciled `mpse_cards/j_in/J-NNNN.jesl.json` cards triaged into `CLEAN | WARNING | RED_FLAG` via `:8090/v1/systemone`.
2. **Stage 2 (Effect-TS + PsychoScript Thanatos):** Runs persistent `opencode acp` sessions + structural detectors (`TENSOR_COSPLAY_1D`, `MISSING_VALID_MASK`, `HEADLESS_OPENCODE_RUN`, `FAC_SDK_BYPASS`, `FAC_DAG_CYCLE`) with `rg` byte-exact quote verification (`DiskQuoteBracket`), emitting 1:1 `BUG-NNNN-<slug>.jesl.json` (lean machine contract w/ mandatory plain-English `notes` + zero-LLM `tier: 1` `jesl_verify_card` + `fta_eval_spec`) + `BUG-NNNN-<slug>.md` (full dense Aether report, zero YAML) through **Chokepoint 1** (`JeslOutputGateFirewall`).
3. **Stage 3 (`FAC v1.0.2` Phase-2 FCP):** Packs 4x6 `FacPlaneTensor4x6` (with `ValidMask[3]=false` when `--transcript` is omitted), executes `runFacAuditPipeline`, fires Layer-2B `ESCALATE_CELL` on borderline scores, mutates `pass2_fcp_enrichment` structurally across all 5 artifacts (**Chokepoint 2**, 100% byte-idempotent, zero `.replace()`), and passes **Chokepoint 3** pre-stdout `--out` tree verification (`0` YAML, `0` `.jesl.md`).

- **`exit 0` (`FRACTAL_VERIFIED`):** `0` atomic bugs and `0` `-Infinity` hard vetoes.
- **`exit 2` (`SHIP_BLOCKED` / Fail-Closed):** Any hard veto (`DEGENERATE_AXIS_VARIANCE`, `ROW_AS_PROOF`, `SELF_MIRROR_THEATER`, `SCHEMA_MISMATCH`), atomic bug, firewall violation (`JESL_OUTPUT_GATE_FIREWALL_BLOCKED`, `YAML_FORBIDDEN`), or lost substrate (`FASB_SYSTEMONE_UNAVAILABLE`, `FASB_GRAPH_POSITIVE_ZERO`, `FASB_RIPWIRE_UNAVAILABLE`, `FASB_FABRICATED_CITATION`).

## Five Emitted Artifacts (`--out` · Pure JSON + Pure MD · ZERO YAML)

1. `mpse_cards/BUILD-MPSE-01.json` + `mpse_cards/BUILD-MPSE-01.md` + `mpse_cards/j_in/J-*.jesl.json` (schema: `templates/build_mpse_card.schema.json`)
2. `bug_jesl_cards/BUG-NNNN-<slug>.jesl.json` + `bug_jesl_cards/BUG-NNNN-<slug>.md` (schema: `templates/atomic_bug_card.schema.json`)
3. `thanatos_report.md` (bounded Pass-2 footer)
4. `semantica_rca.json` (with `notes` + `pass2_fcp_enrichment`)
5. `graphify_bugs.json` (+ `audit_receipt.json` & `aether_runs.sqlite`)
