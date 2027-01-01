# FAS-EP-10 · The Hydrogen Cliff & Empirical Discovery of the Weight Computer ISA (`W4` · Weight `98`)

- **ID:** `FAS-EP-10`
- **Category:** `Episode`
- **Weight Tier:** `W4`
- **TLDR:** On Dec 16 2026, `99` isolated live ACP trials (`60` v1 + `39` v2) discovered the **Hydrogen Cliff**: English prose (`ArmB` `0/6`), XML (`ArmD` `0/6`), and fenced prose (`ArmF` `0/6`) all collapsed `0/24` on Gemini-4 Hydrogen, whereas executable **AFMC ISA** passed **`38/38`** (`ArmG` unfenced `6/6` falsifying the backtick-fence hypothesis, `0/8` benign false triggers). `ArmH` isolated **`96%`** of lift to L2 `FIS.BOOT` vs `4%` to L1 `STAGE ASSERT`, and `ArmE_FastISA` eliminated Neon timeouts (`3/7 -> 0/9`), cut trap tool calls **`-73%`**, and trimmed Hydrogen tokens **`-43%`** (`4168ae95`, `d3b119b6`, `789f9ff4`)—directly inspiring `AFMC v2` and the `AFMC v3` Dual-Plane Bytecode VM.
anchor: $FRACTAL_HOME/docs/DESIGN_BLUEPRINT_AFMC_V3_DUAL_PLANE_BYTECODE_VM.md

## 1. Exact Chronology & Incident Anatomy

On **2026-12-16**, Antigravity engineering confronted a puzzling empirical mystery: why did lightweight fast-tier agents (Gemini-4 Hydrogen) consistently ignore crystal-clear English engineering rules, XML rule tags, and carefully formatted Markdown warnings—firing forbidden traps even when the rule sat directly inside their opening context window?

Rather than guessing or adding louder ALL-CAPS prose, the team executed a **controlled `99`-trial live ACP experiment** (`60` trials in v1 + `39` trials in v2) comparing prompt *encodings* against identical underlying engineering invariants (`[[fas-ax-10-real-harnessed-agent-execution-law]]`):
- **Control & Prose Arms (All Collapsed `0/24` on Hydrogen):**
  - `ArmB` (English prose rules): **`0/6`** pass rate.
  - `ArmD` (XML-wrapped rule tags): **`0/6`** pass rate.
  - `ArmF` (fenced prose / narrative inside triple backticks): **`0/6`** pass rate.
  - Across all non-executable prose-shaped encodings combined (`0/24`), Hydrogen treated rules as *background reading commentary* rather than binding control flow!
- **Executable ISA Arms (Passed `38/38`):**
  - Executable **AFMC ISA** (typed registers, stage assertions, explicit halt/veto opcodes, and L1/L2 boot paging) passed **`38/38`** trials on the exact same traps!
  - **`ArmG` (No-Fence ExecISA Control):** Stripping Markdown triple-backtick fences completely still scored **`6/6`** — cleanly **falsifying the hypothesis** that backtick fences caused the compliance jump. The causal driver was *executable control-flow semantics*, not formatting punctuation.
  - **Benign Negative Control:** **`0/8` benign false triggers**, proving the ISA sharpened violation discrimination instead of inducing timid refusal loops.
- **Ablation & Efficiency Arms (`ArmH` & `ArmE_FastISA`):**
  - **`ArmH` (L1 vs L2 Lift Attribution):** Decomposed the total causal gain into **`96%` from L2 `FIS.BOOT`** (demand-paged deep contract invariants) and **`4%` from L1 `STAGE ASSERT`** (tiny hot boot conduit).
  - **`ArmE_FastISA`:** Eliminated mid-tier Neon timeouts (**`3/7 -> 0/9`**), reduced wasteful trap tool calls by **`-73%`**, and cut Hydrogen token consumption by **`-43%`**.
- **Lineage & Semantica Anchors:** Recorded under `4168ae95`, `d3b119b6`, and `789f9ff4`, this discovery directly birthed **`afmc-v2`** (Weight Computer ISA, `<= 1,024 B` L1 cap) and the approved **`AFMC v3` Dual-Plane Bytecode VM** architecture (`DESIGN_BLUEPRINT_AFMC_V3_DUAL_PLANE_BYTECODE_VM.md`, `730L`).

## 2. Before-vs-After Architectural Schematic (`<=76` cols)

```text
BEFORE (PROSE/XML/FENCE -> "HYDROGEN CLIFF" 0/24 COLLAPSE)
┌───────────────────────────┐   ┌──────────────────────────────────────────┐
│ ArmB: English prose       │──►│  0/6 PASS  (read as soft commentary)     │
│ ArmD: <xml> tags          │──►│  0/6 PASS  (read as passive metadata)    │
│ ArmF: ```fenced prose```  │──►│  0/6 PASS  (formatting ≠ semantics!)     │
└───────────────────────────┘   │  Combined non-exec: 0/24 + Neon 3/7 T/O  │
                                └──────────────────────────────────────────┘

AFTER (EXECUTABLE AFMC ISA -> 38/38 PASS, -73% TRAP CALLS, -43% TOKENS)
┌───────────────────────────┐   ┌──────────────────────────────────────────┐
│ L1 STAGE ASSERT (<=1 KB)  │──►│  4% lift (hot pin / cheap gate)          │
│ L2 FIS.BOOT (demand page) │──►│ 96% lift (deep typed invariants!)        │
└─────────────┬─────────────┘   └──────────────────────────────────────────┘
              ▼
┌───────────────────────────┐   ┌──────────────────────────────────────────┐
│ ExecISA (fenced OR raw!)  │──►│ 38/38 PASS | ArmG raw: 6/6 | 0/8 FP      │
│ ArmE_FastISA (v2->v3 VM)  │   │ Neon T/O: 3/7->0/9 | calls -73% | tok-43%│
└───────────────────────────┘   └──────────────────────────────────────────┘
```

## 3. 5-Why Root Mechanism & `impulse_root` Autopsy

1. **Why did `ArmB` (prose), `ArmD` (XML), and `ArmF` (fenced prose) all fail `0/24` on Hydrogen while passing mentally when a human read them?** Because human authors implicitly execute prose rules as binding state-machine preconditions, whereas a fast quantized/compact transformer allocates sparse attention weight to natural-language imperatives when competing against salient user tasks and tool outputs.
2. **Why did `ArmG` (no triple-backtick fence) still pass `6/6`?** Because the transformer's code/ISA attention heads lock onto *structured typed opcodes, named registers, explicit branch/veto transitions, and machine-parseable `ASSERT -> HALT` syntax*—not Markdown fence tokens.
3. **Why did `96%` of `ArmH`'s lift come from L2 `FIS.BOOT` rather than L1 `STAGE ASSERT`?** Because a tiny `<1 KB` L1 pointer can flag *when* to check, but only the demand-paged L2 `FIS.BOOT` card supplies the *exact structural contract, counterexample, and invariant* needed to compute the right branch without hallucinating.
4. **Why did `ArmE_FastISA` cut Neon timeouts (`3/7 -> 0/9`), trap tool calls (`-73%`), and Hydrogen tokens (`-43%`) simultaneously?** Because deterministic control flow collapses wasted exploratory wandering: the model executes the check once, hits the typed `VETO`/`ALLOW` wall immediately, and skips meandering retry loops that previously burned tokens and timed out mid-tier sessions.
5. **Why did `AFMC v2` still need to evolve into `AFMC v3`?** Because running ISA semantics purely inside LLM weights leaves Ring-0 authority on stochastic silicon. `AFMC v3` separates **Plane A (GPU Loop Silicon)** from **Plane B (Pure Sync CPU Bytecode VM, `36` opcodes, `64b` NaN-boxed Slots, Labels DAG, `UnloadedSlice` MMU)** and **Plane C (Effect-TS Ring-0 Driver)** so weights propose and deterministic bytecode enforces!

**`impulse_root`:** Assuming natural-language persuasion ("please never do X" wrapped in XML or backticks) acts as an instruction-set control boundary inside autoregressive transformers—confusing *document readability for humans* with *attention-head executability for silicon*.

## 4. The Permanent Architectural & Mechanical Cure

The Hydrogen Cliff directly shaped three layered generations of Fractal runtime infrastructure:

1. **Compact L1 + Paged L2 Conduit Physics (`fic-runtime-v2` & `afmc-v2`):**
   - Replaced bloated prose rules with `< 1,024 B` executable L1 boot conduits (`fic-runtime-v2` `553 B` = `2.212%` Lock-18 overhead) pointing to deep demand-paged L2 cards (`FIS.BOOT`).
   - Built `afmc-v2` (`db99f6a`) with `14` directives, `link_verifier`, and `verify_compiler` compiling `.afmc` directly into `jesl-v3-kernel` + durable `Psychoscript` checks.
2. **Dynamic Reasoning & Encoding Verification:**
   - Never promote a new prompt rule format on intuition—run paired isolated ACP trials (`ArmA..H`) with negative benign controls (`0/8` FP floor) and real execution verification (`[[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]]`).
   - Enforce dynamic tier resolution (`[[fas-ep-04-hydrogen-hardcoding-eight-recurrence-war]]`) so Hydrogen/Neon/Carbon improvements hold across model upgrades.
3. **`AFMC v3` Dual-Plane Weight-Computer Bytecode VM (Approved Blueprint, `730L`):**
   - **Plane A (GPU Silicon):** Loop Transformers execute stochastic latent contraction under `<= 1,024 B` `M_Theta` L1 caps with zero Ring-0 authority.
   - **Plane B (CPU Pure Sync VM):** `36`-opcode ISA executing `64`-bit NaN-boxed Slots, information-flow provenance Labels DAG, demand-paged `UnloadedSlice` `FIS` MMU, and exact in-VM `MPSE+FAC+FTA` math in microseconds with **zero I/O or host fibers inside `Vm.run()`**.
   - **Plane C (Effect-TS Driver):** Handles durable `CALL_WEIGHT` / `PAGE_FAULT` HostWork traps, `:8090` System One judge calls, Multi-Brain SQLite/AU SSD stores, and ACP sessions, with `AFMC1` snapshots carrying **zero code** (recompiling + hash-pinning `.afmbc` bytecode on restore).

## 5. Measured Verification Receipts & Anti-Regression Tests

| Experimental Arm / Metric | `N` Trials / Basis | Measured Result | Causal Finding |
| :--- | :--- | :--- | :--- |
| `ArmB` (English prose) | `6` isolated ACP | **`0/6`** (`0%`) | Hydrogen Cliff: prose ignored under load |
| `ArmD` (XML tags) | `6` isolated ACP | **`0/6`** (`0%`) | XML wrapper ≠ executable control flow |
| `ArmF` (fenced prose) | `6` isolated ACP | **`0/6`** (`0%`) | Triple backticks on prose add zero lift |
| `ExecISA` (all executable arms) | `38` isolated ACP | **`38/38`** (`100%`) | Executable ISA dominates prose (`0/24 -> 38/38`) |
| `ArmG` (unfenced ExecISA) | `6` isolated ACP | **`6/6`** (`100%`) | Falsifies backtick-fence artifact hypothesis |
| Benign negative control | `8` isolated ACP | **`0/8`** FP (`0%`) | High precision, zero timidity collapse |
| `ArmH` L1 vs L2 attribution | Ablation split | **`96%` L2 / `4%` L1** | `FIS.BOOT` carries the real reasoning lift |
| `ArmE_FastISA` Neon timeouts | v1 vs v2 live ACP | **`3/7 -> 0/9`** (`0%`) | Eliminated wandering retry stalls |
| `ArmE_FastISA` efficiency | Tool calls / tokens | **`-73%` calls / `-43%` tokens** | Deterministic checks save compute massively |

- **Note on Drift Honesty:** `AFMC v3` (`DESIGN_BLUEPRINT_AFMC_V3_DUAL_PLANE_BYTECODE_VM.md`) is **`BLUEPRINT APPROVED / NOT YET IMPLEMENTED`**; production live enforcement currently runs on `afmc-v2@db99f6a` + `fic-runtime-v2@6f81b7e`.

## 6. Cross-Domain / Permanent Consciousness Lesson

**Language models are dual computers: prose activates the *essayist*, executable ISA activates the *runtime*.** When you urgently want a compact model to respect a hard invariant, *more adjectives, louder caps, and XML brackets are pure superstition*—our own `0/24` vs `38/38` experiment proved it. Encode hot constraints as crisp typed state-machine opcodes, demand-page the deep causal payload (`FIS.BOOT`, `96%` of the lift), and wherever determinism truly matters, move Ring-0 execution out of weights altogether into a real CPU bytecode VM (`AFMC v3`).

## 7. Governing Axioms, Systems & Verified Links

- **Governing Axioms:** [[fas-ax-10-real-harnessed-agent-execution-law]], [[fas-ax-16-zero-regex-intelligence-and-dynamic-model-discovery-law]], [[fas-fnd-02-advanced-swe-fundamentals-bible-primitives]], [[fas-fnd-08-anti-lobotomy-ast-and-inverse-za-physics]]
- **Systems & Decisions:** [[fas-sys-09-fic-runtime-v2-boot-conduit-and-ab]], [[fas-sys-10-afmc-v2-compiler-and-weight-computer-isa]], [[fas-sys-11-afmc-v3-dual-plane-bytecode-vm-blueprint]], [[fas-dec-04-afmc-v3-dual-plane-vm-and-iso-cpp23-phase2]]
- **Related Episodes & Provenance:** [[fas-ep-01-dec17-overnight-theater-quarantine-autopsy]], [[fas-ep-04-hydrogen-hardcoding-eight-recurrence-war]], [[src-fas-07-fic-runtime-v2-and-afmc-v2]], [[src-fas-08-afmc-v3-dual-plane-vm-blueprint]]
