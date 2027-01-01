# BUG-0004 · SEMANTIC_SPEC_BETRAYAL (`RED_FLAG` · `HIGH` · `SCHEMA_MISMATCH`)

- **Machine JESL Card (0-LLM JSON):** `BUG-0004-semantic-spec-betrayal.jesl.json`
- **Disk Location:** `src/substrate_health.ts:171-171` (`SubstrateHealthMonitor.check`) · **SHA-256:** `e4cd694bf91327a8422df0607671402fc6f3979890d88a91388f03ba09dae664`
- **Blast & Graph Context:** Callers=["src/runtime_layers.ts:23"] | Community=`comm-01-src` | Node=`node:src/substrate_health.ts::SubstrateHealthMonitor.check`
- **Violated MPSE Cards:** `BUILD-MPSE-01`, `FAC-AX-11`, `FAC-AX-01`

## Part 1 · Verbatim Disk Evidence (`rg` Verified)
```typescript
        const ok = doc.ok === true && doc.matrixMatched === true && typeof doc.maxAbsDiff === "number" && doc.maxAbsDiff <= 1e-6;
```

## Full Aether Diagnosis & Failure Psychology
BUILD-MPSE-01 and the spec's FAC_PARITY_TOLERANCE require parity drift <= 1e-9, but the fia_engine parity-check probe treats maxAbsDiff <= 1e-6 as healthy, loosening the bound by three orders of magnitude. A parity regression such as 5e-7 is 500x above the allowed tolerance yet fi_substrate_health reports the substrate healthy, producing a fail-open false green instead of FI_MCP_SUBSTRATE_DEGRADED. Callers relying on fi_substrate_health as the positive-control gate are impacted.

- **Transcript CoT Causal Trace (`semantica_rca.json`):** `Using a loose 1e-6 floating-point epsilon instead of the canon-derived 1e-9 FAC_PARITY_TOLERANCE.`
- **Observed Mechanical Proof:** fia_engine health probe evaluates doc.maxAbsDiff <= 1e-6 at line 171, accepting drift up to 1000x the specified tolerance.

## Part 2 · Violated MPSE Laws & Step-by-Step Remediation

### Violation 1 · `BUILD-MPSE-01` — FD-1 Isolation, In-Process FAC, and WAL-Bounded Audit Execution
- **Violated Equation:** $∀i |s_ts(i)-s_effect(i)| <= 1e-9$
- **What Was Violated:** SEMANTIC_SPEC_BETRAYAL (`SCHEMA_MISMATCH`) detected in `src/substrate_health.ts:171-171`.
- **How It Was Violated (Mechanical AST/Runtime Proof):** fia_engine health probe evaluates doc.maxAbsDiff <= 1e-6 at line 171, accepting drift up to 1000x the specified tolerance.
- **Why It Was Violated (Failure Psychology):** Using a loose 1e-6 floating-point epsilon instead of the canon-derived 1e-9 FAC_PARITY_TOLERANCE.
- **Exact Engineering Solution:**
  1. fia_engine parity probe must set ok only when typeof doc.maxAbsDiff === "number" && doc.maxAbsDiff <= 1e-9.
  2. **Zero-LLM Verification Gate:** `jq .jesl_verify_card bug_jesl_cards/BUG-0004-semantic-spec-betrayal.jesl.json > /tmp/BUG-0004.verify.json && bun run jesl-v3-kernel/cli/main.ts validate /tmp/BUG-0004.verify.json` AND `bin/fasb audit <target> --spec <spec>` MUST clear `SCHEMA_MISMATCH` with `exit 0`.
### Violation 2 · `FAC-AX-11` — Downward One-Way Plane Isolation & Zero Orphan Modules
- **Violated Equation:** $\forall (u \to v) \in E:\; \text{layer}(u) \ge \text{layer}(v)$
- **Axiom Binding:** Secondary invariant breached by `SEMANTIC_SPEC_BETRAYAL` (`SCHEMA_MISMATCH`) at `src/substrate_health.ts:171-171`; remediated jointly by Violation 1's fix and cleared when `bin/fasb audit` exits `0`.
### Violation 3 · `FAC-AX-01` — Stratified Tensor ValidMask & Non-Degenerate Axis Variance
- **Violated Equation:** $\forall c \in \mathcal{T}:\; \text{missing}(c) \implies \text{ValidMask}(c) = \text{false}$
- **Axiom Binding:** Secondary invariant breached by `SEMANTIC_SPEC_BETRAYAL` (`SCHEMA_MISMATCH`) at `src/substrate_health.ts:171-171`; remediated jointly by Violation 1's fix and cleared when `bin/fasb audit` exits `0`.

<!-- PASS2_FCP_START -->
## Pass-2 · Phase-2 FCP Matrix & Blast Verdict
- **Verdict:** `SHIP_BLOCKED` · `HARD_DENY` (`matrix_score=-Infinity`)
- **Matched Archetype (272w BM-TCA):** `FAC-AX-01` (`p=1.0000`)
- **Hard Vetoes:** `["DEGENERATE_AXIS_VARIANCE","SCHEMA_MISMATCH"]`
- **Downstream Blast Hops:** `h1=1`, `h2=1`, `h3=0`
<!-- PASS2_FCP_END -->
