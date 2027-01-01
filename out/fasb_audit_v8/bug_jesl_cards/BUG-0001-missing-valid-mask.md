# BUG-0001 · MISSING_VALID_MASK (`RED_FLAG` · `CRITICAL` · `DEGENERATE_AXIS_VARIANCE`)

- **Machine JESL Card (0-LLM JSON):** `BUG-0001-missing-valid-mask.jesl.json`
- **Disk Location:** `src/runtime_layers.ts:70-71` (`packAuditPlanes`) · **SHA-256:** `d38ca542c8b79a6807b6409772a59dec26cc916d33b689ba63efb43803dff47b`
- **Blast & Graph Context:** Callers=["src/mcp_server.ts:14"] | Community=`comm-01-src` | Node=`node:src/runtime_layers.ts::packAuditPlanes`
- **Violated MPSE Cards:** `BUILD-MPSE-01`, `FAC-AX-01`

## Part 1 · Verbatim Disk Evidence (`rg` Verified)
```typescript
        (launched.job.exit_code !== null && launched.job.exit_code !== 0);
      return {
```

## Full Aether Diagnosis & Failure Psychology
Line src/runtime_layers.ts:70 inside 'packAuditPlanes' silently substitutes 0.0 for missing/null/None/NaN tensor inputs without tracking an explicit ValidMask (valid=false). Downstream cross-attention and variance math cannot distinguish genuine zero measurements from absent data, corrupting scoring across h1=1/h2=0/h3=0 downstream hops.

- **Transcript CoT Causal Trace (`semantica_rca.json`):** `Missing ValidMask silent zero-infill: null or non-finite cell is silently coerced to bare 0.0 instead of setting valid=false in ValidMask.`
- **Observed Mechanical Proof:** Line src/runtime_layers.ts:70 maps null/non-finite cells directly to 0.0 without ValidMask tracking.

## Part 2 · Violated MPSE Laws & Step-by-Step Remediation

### Violation 1 · `BUILD-MPSE-01` — FD-1 Isolation, In-Process FAC, and WAL-Bounded Audit Execution
- **Violated Equation:** $\forall\, c \in \mathcal{T}:\; \text{missing}(c) \implies \mathcal{M}(c) = 0 \;(\text{never } 0.0\text{ infill})$
- **What Was Violated:** MISSING_VALID_MASK (`DEGENERATE_AXIS_VARIANCE`) detected in `src/runtime_layers.ts:70-71`.
- **How It Was Violated (Mechanical AST/Runtime Proof):** Line src/runtime_layers.ts:70 maps null/non-finite cells directly to 0.0 without ValidMask tracking.
- **Why It Was Violated (Failure Psychology):** Missing ValidMask silent zero-infill: null or non-finite cell is silently coerced to bare 0.0 instead of setting valid=false in ValidMask.
- **Exact Engineering Solution:**
  1. Propagate explicit boolean ValidMask (valid=false for null/NaN) via @fac/core makeFacPlaneTensor4x6 instead of infilling 0.0.
  2. **Zero-LLM Verification Gate:** `jq .jesl_verify_card bug_jesl_cards/BUG-0001-missing-valid-mask.jesl.json > /tmp/BUG-0001.verify.json && bun run jesl-v3-kernel/cli/main.ts validate /tmp/BUG-0001.verify.json` AND `bin/fasb audit <target> --spec <spec>` MUST clear `DEGENERATE_AXIS_VARIANCE` with `exit 0`.
### Violation 2 · `FAC-AX-01` — Stratified Tensor ValidMask & Non-Degenerate Axis Variance
- **Violated Equation:** $\forall c \in \mathcal{T}:\; \text{missing}(c) \implies \text{ValidMask}(c) = \text{false}$
- **Axiom Binding:** Secondary invariant breached by `MISSING_VALID_MASK` (`DEGENERATE_AXIS_VARIANCE`) at `src/runtime_layers.ts:70-71`; remediated jointly by Violation 1's fix and cleared when `bin/fasb audit` exits `0`.

<!-- PASS2_FCP_START -->
## Pass-2 · Phase-2 FCP Matrix & Blast Verdict
- **Verdict:** `SHIP_BLOCKED` · `HARD_DENY` (`matrix_score=-Infinity`)
- **Matched Archetype (272w BM-TCA):** `FAC-AX-01` (`p=1.0000`)
- **Hard Vetoes:** `["DEGENERATE_AXIS_VARIANCE","SCHEMA_MISMATCH"]`
- **Downstream Blast Hops:** `h1=1`, `h2=0`, `h3=0`
<!-- PASS2_FCP_END -->
