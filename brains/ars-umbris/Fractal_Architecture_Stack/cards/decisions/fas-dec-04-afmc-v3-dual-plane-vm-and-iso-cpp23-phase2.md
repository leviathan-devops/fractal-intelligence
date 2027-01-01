# FAS-DEC-04 · AFMC v3 Dual-Plane VM & ISO C++23 Phase 2 (`W5` · Weight `98`)

- **ID:** `FAS-DEC-04`
- **Category:** `Decision`
- **Weight Tier:** `W5`
- **Lifecycle:** `PROVISIONAL` (`3943176c`, `5b9fb743`, `39d0c866` — **`BLUEPRINT APPROVED / NOT YET IMPLEMENTED`**)
- **TLDR:** Architectural ruling governing the next-generation `AFMC v3` runtime: strict 3-plane separation across **GPU Loop Silicon** (`M_Theta <= 1024B`), a **Pure Synchronous 36-opcode CPU VM** (`src/vm/`, zero Effect/I/O/subprocesses, `LabelEngine` taint tracking, `FisMmu`), and a **Bun Effect-TS Driver** (`src/driver/`) with zero-bytecode `AFMC1` snapshots. Phase 2 native compilation locks to **Dual-Toolchain Portable Standard ISO C++23** (`ftlc 0.4.28` + `clang++ -O3 -shared -fPIC`), deferring pre-alpha Blood `0.0.19` and excluding Rust.
anchor: $FRACTAL_HOME/docs/DESIGN_BLUEPRINT_AFMC_V3_DUAL_PLANE_BYTECODE_VM.md

## 1. Constitutional Context & Decision Thesis

> [!IMPORTANT]
> **Implementation Status Banner:** `AFMC v3` is **`BLUEPRINT APPROVED / NOT YET IMPLEMENTED`**. Current deployed production tooling on disk is `afmc-v2` (`@db99f6a`, Weight Computer ISA compiler + verifier). Never claim `AFMC v3` opcodes, `FisMmu`, or `.afmbc` execution exist live until built and verified under `FATE v4.4`.

Auditing `anomalyco/psychoscript v0.21.0` alongside live `afmc-v2`, `@fac/core`, and `@fac/brain-core` revealed a fundamental mismatch between *how neural weights execute* and *how deterministic compilers/sandboxes enforce invariants*. Putting I/O, async Effects, network calls, and prompt rendering inside the same VM loop destroys replay determinism, leaks secrets via prompt injection, and makes formal taint verification impossible. Conversely, relying purely on prompt prose triggers the **Hydrogen Cliff** (`FAS-EP-10`: `38/38` ExecISA vs `0/24` prose/XML).

`FAS-DEC-04` partitions `AFMC v3` into three physically isolated planes with one-way typed interfaces:

```text
┌──────────────────────────────────────────────────────────────────────┐
│  PLANE A · GPU LOOP SILICON (Frontier Weight Computer)               │
│  Budget: M_Theta <= 1024 B L1 conduit | Loop Transformer physics     │
│  Target: GLM-5.4 / Gemini 4 / MoE & dense frontier checkpoints       │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │  Structured ISA / Typed Calls Only
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│  PLANE B · PURE SYNC 36-OPCODE CPU VM (src/vm/)                      │
│  ZERO Effect · ZERO I/O · ZERO fetch · ZERO subprocesses             │
│  • LabelEngine (IFC taint lattice)   • FisMmu (paged brain memory)   │
│  • Deterministic .afmbc bytecode     • Zero-bytecode AFMC1 snapshots │
│  • Phase 1: TS/Bun  -->  Phase 2: ISO C++23 (ftlc 0.4.28 + clang++)  │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │  Typed Host Syscall Requests
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│  PLANE C · BUN EFFECT-TS DRIVER (src/driver/)                        │
│  Owns ALL I/O: ACP pools, :8090 judge, SQLite WAL, filesystem, IPC   │
│  Enforces Ring-0 SOCKET_CAGE & emits FractalStreamEvent.v1 NDJSON    │
└──────────────────────────────────────────────────────────────────────┘
```

**Thesis:** Keep the CPU VM mathematically pure, synchronous, side-effect-free, and snapshot-portable (`AFMC1` without embedded bytecode blobs) so it can graduate cleanly from Phase 1 Effect-TS/Bun to Phase 2 ISO C++23 native silicon without changing a single semantic opcode.

## 2. Exact Binding Invariants, Semantica Decision IDs & Rejected Alternatives

| Semantica ID | Graph | State | Bound Constitutional Invariant |
| :--- | :--- | :--- | :--- |
| `3943176c` | `afmc` | `PROVISIONAL` | Architects `AFMC v3` Dual-Plane Bytecode VM after auditing `psychoscript v0.21.0` + Dec-27 `@fac/core` & `@fac/brain-core`: 3-plane split, 36-opcode ISA, `FisMmu`, `LabelEngine`, zero-bytecode `AFMC1` snapshots. |
| `5b9fb743` | `afmc` | `PROVISIONAL` | Selects Phase 2 native compilation target for `src/vm/`: **ISO C++23** (`ftlc 0.4.28` 41x fast static CLI + `clang++ -O3 -shared -fPIC` `.so` ASan/UBSan); defers pre-alpha Blood `0.0.19`; excludes Rust. |
| `39d0c866` | `afmc` | `PROVISIONAL` | Aligns `AFMC v3` compilation and Day-1 proving tracks directly to open-source Loop Transformer runtime physics (fixed `M_Theta <= 1024B` recurrent state footprint). |

**Binding Design Invariants:**
1. `VM_ZERO_SIDE_EFFECT_PURITY`: Every file inside `src/vm/` has `0` imports of `effect`, `node:fs`, `node:child_process`, `Bun.spawn`, or `fetch`. All external effects emit typed syscall frames upward/outward to `src/driver/`.
2. `ZERO_BYTECODE_AFMC1_SNAPSHOTS`: Serialized `AFMC1` pause/resume snapshots store pure machine state (registers, `FisMmu` pages, `LabelEngine` taint tags, program counter, content hash) — **never** executable bytecode blobs — eliminating deserialization code-injection attacks.
3. `M_THETA_1024B_CAP`: The GPU-facing L1 conduit compiles strictly inside `M_Theta <= 1024 B`, aligned with `afmc-v2` and `fic-runtime-v2` (`553 B` live baseline, `2.212%` Lock-18 overhead).
4. `DUAL_TOOLCHAIN_CPP23_PORTABILITY`: Phase 2 native VM source compiles cleanly under **both**:
   - `ftlc 0.4.28` (41x faster static CLI compilation for rapid iteration / dogfooding), AND
   - `clang++ -O3 -shared -fPIC` producing a Bun FFI / Python `ctypes` `.so` verified under ASan/UBSan.

**Rejected Alternatives:**
- **Rust for Phase 2 Native VM:** Excluded per operator & `5b9fb743` ruling — slower static iteration loops relative to `ftlc 0.4.28` + `clang++`, heavier borrow-checker friction for compact arena/MMU pointer graphs, and unnecessary toolchain sprawl alongside existing C/C++ native tooling.
- **Blood `0.0.19` for Phase 2 Native VM:** **Deferred** (not permanently banned) because compiler version `0.0.19` is pre-alpha; revisit only after Blood reaches stable ABI, sanitizer parity, and zero-regression conformance suites.
- **Embedding Effect-TS Fibers Inside VM Opcode Dispatch:** Rejected because async fiber semantics inside bytecode execution destroy synchronous step determinism, break zero-bytecode snapshot equivalence, and complicate taint propagation (`LabelEngine`).
- **Allowing Serialized Bytecode Inside Snapshots:** Rejected because snapshot resume turns untrusted disk/IPC state into arbitrary opcode execution.

## 3. Why Rejected Paths Fail (`impulse_root`)

When extending a scripting/prompt compiler into a durable VM, engineers instinctively choose either **one mega-runtime** ("let opcodes call `fetch()` directly") or **hype-driven language selection** ("rewrite it in Rust/alpha-lang on day 1"). Both fail predictably:
1. **Effect Leakage Kills Replayability:** If opcode `0x14` can call a live network endpoint, replaying a trace against a snapshot produces different state every time, breaking FATE Stage 1.5 PBT mutant-killing and C2 deterministic replay.
2. **Premature Native Rewrite Delays Ground Truth:** Writing C++23 before Phase 1 TS/Bun proves the 36-opcode semantics under real ACP workloads locks bugs into manual memory management before the ISA stabilizes.
3. **Unproven Toolchain Risk:** Building critical infrastructure atop a `0.0.19` compiler turns every VM bug into a two-variable debugging nightmare (VM bug vs compiler bug).

## 4. Micro-Nuances, Enforcement Hooks & Override/Supersession Protocol

- **Relationship to Quarantined `afmc-v1` & Live `afmc-v2`:** `afmc-v1` was superseded by `d07b8cf5` (`FAS-DEC-05`). `afmc-v2` (`@db99f6a`) remains the *only* live compiler/verifier on disk today; `AFMC v3` extends its architecture cleanly rather than discarding its empirical Hydrogen Cliff findings (`FAS-EP-10`).
- **Strict Pure-Core Boundary Check:** Once Phase 1 begins, CI / Lock 21 ARG must enforce an AST import wall guaranteeing `src/vm/` never imports `src/driver/`, `effect`, or I/O APIs.
- **Snapshot Version Integrity:** `AFMC1` snapshots must bind the exact SHA-256 of the immutable `.afmbc` program binary externally — rejecting resume if the program hash mismatches (`SNAPSHOT_PROGRAM_MISMATCH`).
- **Override / Supersession Protocol:** These 3 records remain `PROVISIONAL` (`3943176c`, `5b9fb743`, `39d0c866`) until Phase 1 ships with live `FATE v4.4` + `C1/C2` PASS receipts, at which point they graduate to `SEALED` — or are amended via `OVERRIDES` if Phase 1 empirical telemetry forces an opcode or Phase 2 toolchain change.

## 5. Cross-System Impact Table

| System / Plane | Role Under `FAS-DEC-04` | Current State (`2026-12-27`) |
| :--- | :--- | :--- |
| `afmc-v2` (`@db99f6a`) | Live predecessor compiler, `link_verifier`, `semantic_judge` | **LIVE** (open C1/C2 items in `FAS-DEC-08`) |
| `afmc-v3` Blueprint (`730L`) | Frozen design spec for 3-plane 36-opcode VM | **APPROVED / NOT YET IMPLEMENTED** |
| `jesl-v3-kernel` (`@902fabe`) | Deterministic Effect-TS IR & error contract reference | **LIVE** (informs `src/driver/` design) |
| `fic-runtime-v2` (`@6f81b7e`) | Live `553 B` L1 boot conduit consumer (`M_Theta <= 1024B`) | **LIVE** (proves GPU budget envelope) |
| `@fac/core` & `@fac/brain-core` | Frozen math & event-driven driver substrate | **LIVE** (reused in `src/driver/`) |
| `Blood 0.0.19` | Candidate future native backend | **DEFERRED** (pre-alpha) |
| `Rust` | Rejected Phase 2 target | **EXCLUDED** |

## 6. Verification & Audit Commands

```bash
# 1. Confirm live AFMC v3 blueprint exists & inspect length
wc -l $FRACTAL_HOME/docs/DESIGN_BLUEPRINT_AFMC_V3_DUAL_PLANE_BYTECODE_VM.md

# 2. Verify all 3 AFMC v3 Semantica decisions remain PROVISIONAL (not prematurely sealed)
python3 -c '
import json
ls = json.load(open("$FRACTAL_HOME/brains/semantica/afmc/lifecycle_state.json"))["decisions"]
for k, v in ls.items():
  if k[:8] in ("3943176c","5b9fb743","39d0c866"):
    print(k[:8], v["lifecycle"], v["scenario"][:85])
'

# 3. Verify live predecessor afmc-v2 is operational (not claiming v3 exists)
env -i afmc-v2 --help | head -n 20 || true
```

## 7. Provenance & Graph Links

- **Live Blueprint:** `$FRACTAL_HOME/docs/DESIGN_BLUEPRINT_AFMC_V3_DUAL_PLANE_BYTECODE_VM.md` (`730L`)
- **Related Axioms:** [[fas-ax-10-real-harnessed-agent-execution-law]], [[fas-ax-11-downward-one-way-plane-isolation-law]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]]
- **Related Systems:** [[fas-sys-09-fic-runtime-v2-boot-conduit-and-ab]], [[fas-sys-10-afmc-v2-compiler-and-weight-computer-isa]], [[fas-sys-11-afmc-v3-dual-plane-bytecode-vm-blueprint]], [[fas-sys-12-jesl-v3-kernel-effect-runtime]]
- **Related Episodes & Sources:** [[fas-ep-10-hydrogen-cliff-and-weight-computer-empirical-discovery]], [[fas-dec-05-semantica-90-decision-constitutional-registry]], [[src-fas-08-afmc-v3-dual-plane-vm-blueprint]]
