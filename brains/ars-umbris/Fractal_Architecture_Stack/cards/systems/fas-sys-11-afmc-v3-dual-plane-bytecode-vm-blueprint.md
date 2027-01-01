# FAS-SYS-11 · AFMC v3 — Dual-Plane Bytecode VM Blueprint (`W5` · Weight `98`)

- **ID:** `FAS-SYS-11`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `AFMC v3` (`BLUEPRINT APPROVED / NOT YET IMPLEMENTED` — `repos/afmc-v3` does NOT exist on disk)
- **Status:** `blueprint_approved`
- **TLDR:** `AFMC v3` upgrades Aether Fractal Machine Code from a static L1 text emitter into a **3-plane Weight-Computer Operating System** defined in `DESIGN_BLUEPRINT_AFMC_V3_DUAL_PLANE_BYTECODE_VM.md` (`730L`, `validator.py 77.3%`, `spec_audit 0/8`). It splits execution across Plane A (GPU Loop Silicon `M_Theta <= 1,024 B` targeting 5 model profiles), Plane B (pure synchronous zero-I/O CPU bytecode VM with 36 packed opcodes, 64-bit NaN-boxed `Slot`s, `FisMmu`, and uncatchable `LabelEngine` taint tracking), and Plane C (Effect-TS Ring-0 driver), with a planned Phase 2 dual-toolchain **ISO C++23** native port (`ftlc` + `clang++`).
anchor: $FRACTAL_HOME/docs/DESIGN_BLUEPRINT_AFMC_V3_DUAL_PLANE_BYTECODE_VM.md

## 1. Architectural Purpose & Mental Model

`afmc-v2` solves prompt compression and static link checking, but it still executes governance outside the instruction stream: a compiled text conduit cannot suspend mid-flight across tool traps, cannot enforce uncatchable taint labels between unverified model weights and emitted truth, and cannot page deep `Ars Umbris` cards on demand under strict budgets. `AFMC v3` solves that by treating LLM weights and host verification as **two distinct planes of one operating system** — with a pure, snapshot-serializable bytecode VM in between.

**Critical Status Honesty:** `AFMC v3` is **`blueprint_approved` ONLY**. Verified live disk check confirms `$FRACTAL_HOME/packages/afmc-v3` **does not exist yet**. Treat every contract below as a frozen architectural blueprint, NOT a deployed binary.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ AFMC v3 — 3-PLANE WEIGHT-COMPUTER OPERATING SYSTEM (BLUEPRINT)         │
├────────────────────────────────────────────────────────────────────────┤
│  PLANE A · GPU LOOP SILICON (M_Theta <= 1,024 B microcode)             │
│    Targets: glm_loop_54 (26+28x2+24) | huginn_reinj | ouro_kv          │
│             gemini4_isa | kimi_kda_wake  (triggers in tokens 0..15)    │
│                               │                                        │
│                      CALL_WEIGHT / wake trap                           │
│                               ▼                                        │
│  PLANE B · PURE SYNC CPU VM (src/vm/ — ZERO I/O, ZERO Effect, 0 subp.) │
│    36 packed u32 opcodes (op:8|a:8|bx:16) | 64-bit NaN-boxed Slots     │
│    FisMmu (tier1_local<=1, tier2_mcp<=2) | InVmMathKernel (@fac/core)  │
│    LabelEngine: WEIGHT_UNVERIFIED -> DECLASSIFY_IF_ALLOW -> RING0_OK   │
│                 (uncatchable THEATRICAL_UNVERIFIED_EMIT at EMIT)       │
│                               │                                        │
│             Stop enum (page_fault | weight_call | socket_8090 |        │
│                        host_tool | label_abort | done)                 │
│                               ▼                                        │
│  PLANE C · BUN / EFFECT-TS RING-0 DRIVER (src/driver/)                 │
│    AFMC1 zero-bytecode snapshots | AFMC_ROUNDTRIP=1 torture loop       │
│    Executes real I/O, :8090, MCP, Psychoscript, & disk AU paging       │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Blueprint Specs — `.afmbc v1`, `AFMC1`, 36 Opcodes & Phase 2 C++23

Source: `$FRACTAL_HOME/docs/DESIGN_BLUEPRINT_AFMC_V3_DUAL_PLANE_BYTECODE_VM.md` (`730L`, `validator.py 77.3%`, `spec_audit 0/8`):

**Binary `.afmbc v1` Layout (`§4`, lines `212-260`):**
- **24-byte header:** magic `"AFMC"`, `ver = 1`, `format_id: u64` (FNV-1a hash of ISA), `checksum: u64` (payload FNV-1a).
- **Sections:** `TARGETS` (`M_Theta[] <= 1,024 B`), `REFS` (`@DEEP_REF` SHA-256 manifest, zero YAML), `CONSTS` (`MathExpr + FacConsts`), `CODE` (`u32[]` packed as `op:8 | a:8 | bx:16`). Corrupt header/checksum fails with `AFMBC_DECODE_CORRUPT`.

**Zero-Bytecode `AFMC1` Snapshot (`§4`, lines `230-258`):** UTF-8 JSON containing `header` (`format: 1`, `buildId`, `hostsId`, `sourceHash`, `bytecodeHash`, `budgets: {tier1Local, tier2Mcp, maxSteps}`, `activeCallKeys`) and `state` (`pc`, `frames`, `slots`, `label_dag`, `slices`, `call_keys`) with **`0` bytecode words on the wire**. Mismatch fails with `AFMC1_SNAPSHOT_MISMATCH`.

**5-Stage Pure Compiler (`§5`, lines `262-304`):** (1) Lexer + recursive parser extending v2's 14 directives with `@STAGE`, `@TENSOR`, `@CAUCHY`, `@VITERBI`, `@LABEL`; (2) `AFMC-LINK` SHA-256 ref linker + L1→L2 auto-pager; (3) `HardwareLawLint` (5 hardware laws: `L1 <= 1,024 B`, `0` split blocks, triggers in tokens `0..15`, `0` KDA key clashes, `0` YAML); (4a) `LoopTargetEmit` (`M_Theta <= 1,024 B` for 5 profiles: `glm_loop_54` `26+28x2+24`, `huginn_reinj`, `ouro_kv`, `gemini4_isa`, `kimi_kda_wake`); (4b) `BytecodeEmit` (`36` packed opcodes).

**ALL 36 Opcodes Across 4 Families (`§6`, lines `332-360`):**

| Family (Count) | Exact Opcodes |
| :--- | :--- |
| **Core Control (10)** | `PIN_L1`, `STAGE_ENTER`, `STAGE_EXIT`, `JMP`, `JMP_IF_F`, `CALL_FN`, `RET`, `CHECK_BUDGET`, `SUSPEND`, `EMIT` |
| **MMU & Weight/Host Traps (8)** | `LOAD_SLICE`, `PAGE_IN`, `EVICT_SLICE`, `PACK_WAKE`, `CALL_WEIGHT`, `TRAP_8090`, `CALL_TOOL`, `CALL_PSYCHO` |
| **Native MPSE + FAC + FTA Math (10)** | `MPSE_EVAL`, `MPSE_ASSERT`, `TENSOR_MAKE`, `VAR_ASSERT`, `POLARITY_EVAL`, `DAG_BLAST`, `BMTCA_MATCH`, `CAUCHY_SOLVE`, `VITERBI_2BEST`, `DECISION_MATRIX` |
| **Labels & Defect Bisection (8)** | `TAG_LABEL`, `UNION_LABEL`, `ASSERT_LABEL`, `EGRESS_CHECK`, `DECLASSIFY_IF_ALLOW`, `STTGF_GATE`, `BISECT_DEFECT`, `ASSERT_NO_TOY` |

**Pure VM Invariants (`§6`, lines `305-382`):**
- `src/vm/` is **100% synchronous, zero I/O, zero Effect fibers, zero `jesl` subprocesses**. Any non-pure import fails `L0` CI (`AP-04`, blueprint `:720`).
- **64-bit NaN-boxed `Slot`s:** `f64 | Obj | Str | Token | Lbl | Tensor | Matrix | SliceTombstone`.
- **Fuel & Atomic Fault:** `fuel <= 10,000` (`AFMC_STEP_EXCEEDED`); `pc`/`sp` stay intact across `PAGE_FAULT` so resuming replays cleanly.
- **`FisMmu` Slice Budgets:** Hard caps `tier1_local <= 1` AND `tier2_mcp <= 2` (`AFMC_BUDGET_STARVE` if exceeded).
- **`LabelEngine` Taint Lattice:** Outputs from `CALL_WEIGHT` carry `WEIGHT_UNVERIFIED`. Reaching `EMIT` without passing `DECLASSIFY_IF_ALLOW` (upgrading to `RING0_PROVEN`) fires an **uncatchable** `LABEL_ABORT` with `THEATRICAL_UNVERIFIED_EMIT`.

**4 Day-1 Proving Tracks:** (1) `STTGF` egress firewall; (2) `FIC+AUCS` `FisMmu` paging; (3) Coding Egress Interlock (`WEIGHT_UNVERIFIED -> DECLASSIFY_IF_ALLOW`); (4) `AFMC-FCP` Coroutine (`AFMC_ROUNDTRIP=1` kill/snapshot/restore).

**Phase 2 Native Dual-Toolchain ISO C++23 (`§9, §12, §13`, lines `504-514, 651, 674`):**
- **`ftlc` (`rysana-os/ftlc v0.4.28`, `1786465`):** Fast static CLI executable ONLY (blueprint explicitly forbids expecting an `.so` from `ftlc` at `:510-511`).
- **`clang++ -shared`:** C-ABI `.so` shared library compiled with ASan/UBSan sanitizers.
- **Explicit Exclusions:** Pre-alpha **Blood `0.0.19`** is deferred (`:514`); **Rust** is excluded in favor of ISO C++23 dual-toolchain parity.

## 3. Why Base Weights / Naive Designs Fail Here (`impulse_root`)

1. **Mixing I/O Inside the VM Core:** If a VM calls `fetch()` or `Effect` directly, it can no longer emit deterministic zero-bytecode `AFMC1` snapshots or port cleanly to C++23. Separating Plane B (`src/vm/`, pure sync) from Plane C (`src/driver/`, Effect-TS I/O) preserves round-trip determinism.
2. **Catchable Security Labels:** If a model-generated script can `try/catch` around a taint warning, theatrical claims leak into emitted truth. Making `THEATRICAL_UNVERIFIED_EMIT` an uncatchable `LABEL_ABORT` prevents self-certification at the ISA level.
3. **Expecting Unproven Toolchains to Ship Shared Libs:** Specifying `ftlc` to emit `.so` libraries or building Day-1 on pre-alpha Blood `0.0.19` guarantees build failure. The blueprint pins `ftlc` for static CLI + `clang++` for `.so` ASan/UBSan.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Status

| Fact / Gap | Exact Source | Reality Check |
| :--- | :--- | :--- |
| **`repos/afmc-v3` does NOT exist** | Live disk check | Verified absent (`No such file or directory`). **Zero runtime lines exist yet.** Do NOT claim `AFMC v3` is implemented or tested. |
| **Phase 1 precedes Phase 2 C++23** | Blueprint `:4, :662` | Phase 1 (pure TS VM + Bun Effect-TS driver + `AFMC_ROUNDTRIP=1` + frozen golden conformance JSON) must pass `L0..L7` (`T-1..T-6`) BEFORE porting to C++23. |
| **Risk `CRITICAL` — impure `src/vm/` import** | Blueprint `:720` | Accidental Effect fiber or host I/O import inside `src/vm/` destroys snapshot integrity and C++23 portability; mitigated by static `L0` import-purity gate `AP-04`. |
| **Open dependency on `afmc-v2` & `jesl-v3`** | `FAS-SYS-10`, `FAS-SYS-12` | Upstream Phase 6A defects in `afmc-v2` and `jesl-v3-kernel` should be closed before locking Day-1 conformance fixtures. |

## 5. Cross-System Coupling & Integration Table

| Coupled System | Direction | Planned Contract / Seam |
| :--- | :--- | :--- |
| `afmc-v2` (`FAS-SYS-10`) | Predecessor | Reuses all 14 directives & Hydrogen Cliff hardware laws (`M_Theta <= 1,024 B`). |
| `fractal-architecture-core` (`FAS-SYS-01`) | `InVmMathKernel` | Composes `@fac/core` primitives (`StratifiedTensor`, `CauchyFactorGraph`, `Viterbi`, `DecisionMatrix`). |
| `jesl-v3-kernel` (`FAS-SYS-12`) | Plane C trap target | `TRAP_8090` and `STTGF_GATE` integrate with `:8090` and `JESL` verification drivers. |
| `Ars Umbris` (`Brain 2`) | `FisMmu` pager | `PAGE_IN` / `EVICT_SLICE` load verified cards under `tier1_local<=1, tier2_mcp<=2`. |
| `FATE v4.4` (`FAS-SYS-14`) | `T-6` gate | Full `L0..L7` `bwrap` container + `TG == ZERO_REJECTIONS_DETECTED` + `FASB`. |

## 6. Operational Commands & Blueprint Inspection

```bash
# Confirm blueprint file integrity (NOT an implemented repo)
ls -la $FRACTAL_HOME/docs/DESIGN_BLUEPRINT_AFMC_V3_DUAL_PLANE_BYTECODE_VM.md
wc -l $FRACTAL_HOME/docs/DESIGN_BLUEPRINT_AFMC_V3_DUAL_PLANE_BYTECODE_VM.md

# Confirm repos/afmc-v3 is NOT yet created
test ! -d $FRACTAL_HOME/packages/afmc-v3 && echo "CONFIRMED: blueprint_approved only"
```

**Execution Sequence (`§12`):** Scaffold `repos/afmc-v3/` -> Phase 1 pure TS `src/vm/` + `src/compiler/` + `src/driver/` -> pass `T-1..T-6` (`AFMC_ROUNDTRIP=1` kill/snapshot/restore at every trap) -> freeze golden JSON -> Phase 2 ISO C++23 (`ftlc` static CLI + `clang++ -shared` ASan/UBSan).

## 7. Failure Counterexamples, Provenance & Related Cards

- **Counterexample A (Claiming Blueprint as Built):** Earlier summaries across AI stacks occasionally blur `blueprint_approved` with deployed code. `FAS-SYS-11` explicitly pins `repos/afmc-v3` as non-existent.
- **Counterexample B (Leaking Bytecode Into Snapshots):** Putting `CODE` words inside `AFMC1` snapshots breaks tamper isolation and inflates wire state; `AFMC1` carries strictly `sourceHash` + `bytecodeHash` + VM execution state.
- **Counterexample C (Silently Bypassing `WEIGHT_UNVERIFIED`):** Under `LabelEngine`, calling `EMIT` on an undeclassified weight output throws uncatchable `THEATRICAL_UNVERIFIED_EMIT` — closing the structural loophole behind self-certified hallucinated proof.
- **Provenance:** `DESIGN_BLUEPRINT_AFMC_V3_DUAL_PLANE_BYTECODE_VM.md` (`730L`, `validator.py 77.3%`, `spec_audit 0/8`), `FAS-DEC-04` (dual-plane VM & ISO C++23 Phase 2 ruling).
- **Related Cards:** [[fas-sys-10-afmc-v2-compiler-and-weight-computer-isa]], [[fas-sys-09-fic-runtime-v2-boot-conduit-and-ab]], [[fas-sys-12-jesl-v3-kernel-effect-runtime]], [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-14-fate-v44-adversarial-dogfood-engine]], [[fas-dec-04-afmc-v3-dual-plane-vm-and-iso-cpp23-phase2]], [[fas-ep-10-hydrogen-cliff-and-weight-computer-empirical-discovery]], [[src-fas-08-afmc-v3-dual-plane-vm-blueprint]].
