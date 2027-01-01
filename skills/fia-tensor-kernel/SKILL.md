---
name: fia-tensor-kernel
description: Apply FIA/FTA parent-before-leaf architecture, masked ValidMask tensors, Var>0 anti-clone, and -Infinity vetoes via JESL v3 fta-eval.
---

# FIA / FTA Tensor Kernel

## Mandatory Primitives
1. **Parent-Before-Leaf (`FIC-AX-01`)**: Pin canvas anchors (schemas, live ports, exit walls) FIRST; freeze parent bounds; inpaint child leaves inside walls.
2. **Stratified `ValidMask` Tensors (`FIC-AX-02`/`03`)**: Populate all named axes; mask missing cells `valid=false` (zero synthetic infill).
3. **`Var(axis) > 0` Anti-Clone**: Reject uniform-value collapse across multi-cell axes (`DEGENERATE_AXIS_VARIANCE`).
4. **`-Infinity` Hard Vetoes**: Fail closed before `:8090` scoring on `EXERCISED_EMPTY`, `ROW_AS_PROOF`, `SELF_MIRROR_THEATER`, `HOOK_CWD_DEFECT`, `UNTESTED_INFLUENCE_H1`, `LOCK18_OVERHEAD_BREACH`.

## Retrieval & Gates
- Brain-2 SSD: `au_read_card(graph="Fractal_Intelligence_Core", card=...)`
- Brain-4 Invariants: `semantica_query_decisions`
- Runtime Gate: `jesl-v3-kernel/cli/main.ts fta-eval <spec.json|->` (must return `ALLOW` + `RUNTIME_PROVEN`).
