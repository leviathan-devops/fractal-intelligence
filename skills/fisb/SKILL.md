---
name: fisb
description: Proactive pre-build cognitive & epistemic auditor (FISB v2.4) built on @fac/brain-core across Brain-2 Ars Umbris FIC + JESL + MPSE multi-canon, Brain-4 SEALED WHY invariants, live rg disk truth, SOPK :8090 pre-filtering (RED_FLAG>=0.65), zero-regex `:8090` 5-veto spec guard (`SPEC_MISSING_LIVE_DOGFOOD_CONTRACT`, `ARCH_BRITTLE_DESIGN_VETO`, `UNIT_TEST_SUBSTITUTION_BANNED`, `TOY_FIXTURE_DOGFOOD_SUBSTITUTION`, `FASB_BLAST_EMPTY_SEEDS`), honest 6-axis Stage-3 tensor (0 synthetic jitter), `FractalStreamEvent.v1` NDJSON streaming, and the 3-chokepoint pure-JSON JESL firewall (`YAML_FORBIDDEN`).
---

# FISB v2.4 — Fractal Intelligence System Brain CLI

Run `fisb` from anywhere via `fisb`.

## Commands

- **Pre-build / report / transcript cognitive audit:**
  `bin/fisb audit <target> [--spec <blueprint.md>] [--transcript <transcript.jsonl>] [--ndjson] [--project <slug>] [--out <dir>]`
  - Evaluates specs/blueprints via structural section extraction + batched `:8090` 5-veto spec guard (`jesl_mpse_semantic_judge.ts`, ZERO English negation/keyword regex detectors per `FIC-AX-04`), proactively blocking specs that propose fixed wall-clock stream timeouts, busy-polling, stdout brace-scraping, YAML hybrids, unit-test-only verification plans (`UNIT_TEST_SUBSTITUTION_BANNED`, `SPEC_MISSING_LIVE_DOGFOOD_CONTRACT`), 1-file toy dogfood targets (`TOY_FIXTURE_DOGFOOD_SUBSTITUTION`), or empty-seed blasts (`--require-seeds` / `FASB_BLAST_EMPTY_SEEDS`).
  - Runs event-driven ACP sessions over `@fac/brain-core` `IdleHeartbeatWatchdog`, computes honest 6-axis Stage-3 tensors (`0` synthetic jitter; `validMask=false` on unmeasured axes), emits 5 Pass-1 -> Pass-2 annotated artifacts (`mpse_cards/BUILD-MPSE-01.{json,md}` + `j_in/C-*.jesl.json`, `bug_jesl_cards/BUG-NNNN-<slug>.{jesl.json,md}`, `thanatos_report.md`, `semantica_rca.json`, `claim_graph.json`) + `audit_receipt.json` + `aether_runs.sqlite`.
  - Enforces the 3-chokepoint `JeslOutputGateFirewall` (pure RFC 8259 `.jesl.json` with mandatory plain-English `notes` + zero-LLM `tier: 1` `jesl_verify_card` + `fta_eval_spec`, paired with dense Aether `.md`, ZERO `.jesl.md`, ZERO YAML).
  - Exit `0` = `FIC_ALIGNED` | Exit `2` = `COGNITIVE_VIOLATION` (`-Infinity` veto), `UNIT_TEST_SUBSTITUTION_BANNED`, `TOY_FIXTURE_DOGFOOD_SUBSTITUTION`, `FASB_BLAST_EMPTY_SEEDS`, `ARCH_BRITTLE_DESIGN_VETO`, `SPEC_MISSING_LIVE_DOGFOOD_CONTRACT`, `JESL_OUTPUT_GATE_FIREWALL_BLOCKED` / `YAML_FORBIDDEN`, or `FISB_AU_SUBSTRATE_ZERO` / `FISB_SYSTEMONE_UNAVAILABLE`.
- **Stage-0 + Stage-1 (:8090) claim triage only:**
  `bin/fisb triage <target> [--spec <file>] [--project <slug>]`
- **Brain-4 SEALED invariant drift check:**
  `bin/fisb drift --project <slug>`
- **Brain-4 PROVISIONAL seal-grounding gate:**
  `bin/fisb seal-check --project <slug> [--candidate <decision.json>]`
  - Blocks vague slop (`FISB_SLOP_SEAL_BLOCKED`, exit `2`); allows grounded decisions (`EXIT=0`).

## Embedded Pure-JSON Schemas (ZERO YAML)

- Build MPSE card schema: `templates/build_mpse_card.schema.json`
- Atomic JESL bug card schema: `templates/atomic_bug_card.schema.json`
- Stage-0 input claim/drift/seal JESL card schema: `templates/input_jesl_card.schema.json`
