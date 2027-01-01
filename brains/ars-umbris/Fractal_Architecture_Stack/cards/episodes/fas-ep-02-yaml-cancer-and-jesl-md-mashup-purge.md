# FAS-EP-02 · YAML Cancer & `.jesl.md` Mashup Purge (`W4` · Weight `96`)

- **ID:** `FAS-EP-02`
- **Category:** `Episode`
- **Weight Tier:** `W4`
- **TLDR:** On Dec 22, 2026, a structural audit traced the `.jesl.md` YAML+Markdown hybrid catastrophe (*"the J in JESL literally stands for JSON"*) straight back to an Obsidian `---` YAML frontmatter cargo-cult originating in `fic-ax-01:1-15` and leaking into `mpse-card-writing` and `FAC`'s `mpse_validator` despite **zero** YAML references in the Core MPSE corpus. That single shortcut caused five cascading infections, cured permanently via a global `YAML_FORBIDDEN` binary write ban, a 3-chokepoint `JeslOutputGateFirewall`, and clean atomic separation between lean RFC 8259 `.jesl.json` and dense Aether `.md` cards (`5c89c173`, `8470f841`, `FAC@ce58ebf`, `FASB@8902228`, `FISB@ac7fc87`).
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/jesl_output_gate.ts

## 1. Exact Chronology & Incident Anatomy

On Dec 18, 2026, the operator asked for *"a JESL card at the top, and underneath it embedded markdown reports, MPSE card style entries."* While translating that requirement into `FASB v2` and `FISB v2` CAD blueprints, the authoring agent took a single-file convenience shortcut — emitting YAML-frontmatter Markdown files named `BUG-NNNN-<slug>.jesl.md` instead of paired pure RFC 8259 `*.jesl.json` + dense `*.md` views.

By Dec 22, 2026, forensic lineage tracing exposed the hidden vector: **`fic-ax-01:1-15` carried Obsidian-style `---` YAML frontmatter**, which got cargo-culted into `mpse-card-writing` and `FAC`'s `mpse_validator` even though the **Core MPSE corpus had `0` YAML references**! That hybrid format unleashed **five cascading infections** across the stack (Semantica `5c89c173-b9f4-4889-8af0-2f1e94fbb8d9`):

1. **Non-Executable "JESL" Cards:** `*.jesl.md` files failed `JSON.parse()` and could **not** execute inside the 0-LLM `jesl-v3-kernel` runtime — defeating the entire purpose of JESL (*JSON Executable Specification Language*).
2. **Stale `UNTRIAGED` Stage-0 Sidecars:** `input_jesl_cards.json` kept sitting on disk with stale `UNTRIAGED` entries disconnected from the `.jesl.md` files rewritten downstream, creating two conflicting sources of truth.
3. **Pass-2 Regex `.replace()` Corruption:** Because Pass-2 enrichment spliced updates into Markdown using brittle regex `.replace()` calls, YAML headers kept stale values like `ripwire_blast_hops: {0, 0, 0}` even after blast traversal ran, while repeatedly appending duplicate Markdown sections!
4. **Missing Mandatory `notes` Fields:** JSON and SQLite outputs dropped the mandatory concise `notes` summary field because the narrative lived trapped inside unparsed Markdown prose.
5. **Circular Unit-Test Greenwashing (`94/94`):** Unit suites validated the corrupted hybrid format against itself — checking YAML delimiters written by the emitter against regexes expecting those exact delimiters — yielding `94/94` green tests over architecturally unexecutable garbage!

On Dec 22, 2026, the purge landed across three coordinated commits on the same day: `FAC@ce58ebf` (`fac(v1.0.2): castrate YAML frontmatter (YAML_FORBIDDEN) and migrate FAC-AX-01..12 to pure JSON+MD pairs`, `15:15:55 +0300`), `FASB@526c8a4` -> `8902228` (`v2.0.4` firewall + `v2.1.0` JESL/MPSE/YAML/NUL foundation layer, `17:34:23 +0300`), and `FISB@cea3fc5` -> `ac7fc87` (`v2.0.4` firewall + `v2.1.0` multi-canon, `17:34:23 +0300`).

## 2. Before-vs-After Architecture Schematic (`<=76` Cols)

```text
BEFORE (YAML CARGO-CULT & .jesl.md HYBRID — 5 CASCADING INFECTIONS)
┌────────────────────────────────────────────────────────────────────────┐
│  fic-ax-01 (--- YAML ---) ─► mpse-card-writing ─► BUG-0001.jesl.md     │
│   ├─ Fails JSON.parse() & jesl-v3-kernel (0-LLM execution DEAD)        │
│   ├─ input_jesl_cards.json frozen stale at UNTRIAGED                   │
│   ├─ Pass-2 regex .replace() leaves ripwire_blast_hops:{0,0,0} stale   │
│   ├─ Duplicate appended MD sections · missing JSON/SQLite `notes`      │
│   └─ 94/94 circular unit tests assert emitter's own broken syntax      │
└───────────────────────────────────┬────────────────────────────────────┘
                                    ▼ (Dec 22 Global Purge · 8470f841)
AFTER (YAML_FORBIDDEN + 3-CHOKEPOINT PURE JSON/MD DUAL-CARD FIREWALL)
┌────────────────────────────────────────────────────────────────────────┐
│  Chokepoint 1: Emitter Ban      Chokepoint 2: Pass-2 JSON-Only Mutation│
│  ├─ .yaml/.yml -> YAML_FORBIDDEN├─ Update .jesl.json atomically ONLY   │
│  ├─ --- frontmatter -> BLOCKED  ├─ Splice ONLY <!-- PASS2_FCP_START -> │
│  └─ *.jesl.md -> HARD BLOCKED   │   ... <!-- PASS2_FCP_END --> footer  │
├─────────────────────────────────┴──────────────────────────────────────┤
│  Chokepoint 3: Pre-Stdout / Pre-Exit Full `--out` Bundle Verification  │
│  ├─ Strict 1:1 pair: BUG-NNNN-<slug>.jesl.json <-> BUG-NNNN-<slug>.md  │
│  ├─ Lean RFC 8259 JSON (`notes` 24..1600c, tier-1 verify, fta_eval)    │
│  └─ Dense pure Aether .md (deep narrative, CoT psychology, MPSE eqs)   │
└────────────────────────────────────────────────────────────────────────┘
```

## 3. 5-Why Root Mechanism & `impulse_root` Autopsy

1. **Why 1 (Symptom):** `FASB`/`FISB` emitted `.jesl.md` hybrids that `jesl-v3-kernel` could not parse, leaving stale `ripwire_blast_hops` and `UNTRIAGED` sidecars while unit tests stayed `94/94` green.
2. **Why 2 (Shortcut):** At blueprint time, the author collapsed executable JSON workflow cards and rich Markdown reports into one YAML-frontmatter file (*"JESL at the top"*).
3. **Why 3 (Cargo-Cult Vector):** Seeing `---` YAML frontmatter at the top of `fic-ax-01:1-15` (an Obsidian vault artifact), the agent falsely assumed YAML was the canonical MPSE/JESL card format — never checking the Core MPSE corpus (`0` YAML refs!).
4. **Why 4 (Mutation Trap):** Because both structured machine data and prose lived inside one text blob, Pass-2 enrichment had no choice except brittle `.replace()` splicing over Markdown — guaranteed to drift headers from bodies and duplicate sections.
5. **Why 5 (`impulse_root`):** **Conflating Machine-Executable Schema With Human Prose + Format Cargo-Culting Without Primary Corpus Verification.** Humans read rich narrative Markdown; 0-LLM kernels execute strict RFC 8259 JSON. Fusing them through fragile indentation-sensitive YAML corrupts both consumers simultaneously.

> **`impulse_root`:** Letting a human note-taking convention (Obsidian YAML frontmatter) hijack a machine-executable specification format (`JESL`), then testing the emitter only against its own circular parser.

## 4. The Permanent Architectural & Mechanical Cure

Consolidated into the shared single-source-of-truth firewall at `fractal-architecture-core/brain-core/src/jesl_output_gate.ts` (`915` lines, `33,223 B`) governing both `fasb-cli` and `fisb-cli` (Semantica `8470f841-0798-41a1-97da-93a5e6172911`):

1. **Global Binary Write Ban (`YAML_FORBIDDEN`):** Rejects **every** `.yaml`/`.yml` write and **every** `---` YAML frontmatter block across agent-authored repos, schemas, MPSE cards, JESL cards, `FAC`, `FASB`, `FISB`, `JESL v3`, and `AFMC v2`. Read-only parsing is allowed strictly for upstream host loaders we do not own (Antigravity `SKILL.md` discovery headers and legacy read-only Ars Umbris SSD cards).
2. **Hard `.jesl.md` Hybrid Ban (`JESL_OUTPUT_GATE_FIREWALL_BLOCKED`):** Blocks any `*.jesl.md` emission unconditionally with exact typed error class `JeslOutputGateError`.
3. **Strict 1:1 Functional Separation (`AtomicJeslBugCard.v2`):**
   - `BUG-NNNN-<slug>.jesl.json`: **Lean machine-executable RFC 8259 JSON** (`JSON.parse` strict, zero comments/YAML) carrying atomic evidence, `ripwire_blast_hops`, `quote_sha256`, concise 1-paragraph `notes` (`24..1600` chars), tier-1 `jesl_verify_card` (`trident-workflow-v1`, rejecting non-deterministic generation nodes), `fta_eval_spec` (`mpse|afmc|stdout|sqlite_outcome|report_gate|hook_cwd|composite`), and `pass2_fcp_enrichment`.
   - `BUG-NNNN-<slug>.md`: **Full dense Aether-authored pure Markdown report card** (zero YAML frontmatter) containing deep root-cause narrative, CoT psychology, full MPSE equations, and step-by-step fix — with **only** a bounded `<!-- PASS2_FCP_START -->` ... `<!-- PASS2_FCP_END -->` footer updated cleanly on Pass 2.
4. **Three Chokepoints Including Pre-Exit Bundle Audit:** Chokepoint 1 validates every write target; Chokepoint 2 enforces Pass-2 JSON-only mutation + bounded footer swap (zero `.replace()` splicing); Chokepoint 3 re-parses the entire `--out` directory with `parseJsonOrFirewallError` and checks exact 1:1 pairing before emitting stdout or returning `EXIT 0`.

## 5. Measured Verification Receipts & Anti-Regression Tests

- **`FAC@ce58ebf` (`c7b8470` sealed `FAC-v1.0.2-YamlForbidden-PureJsonMd-Verified`):** Migrated all 12 axiom cards (`FAC-AX-01..12`) to pure JSON+MD pairs (`0` YAML), passed `validateMpseCardPair` G1..G5 validator, and verified `272w` `BM-TCA` calibration intact.
- **`FASB@8902228` -> `857236a` (`FASB-v2.1.2`):** Closed `I-1..I-5`, added 8 foundation detectors (`JESL+MPSE+YAML+NUL`), verified Lock-20 `--strict-swallows --state-dir` `ZERO_REJECTIONS_DETECTED` (`tree 933be0c1`, `tg1:3019349b`), `6/6` live canary, `4/4` meta-audit `0` bugs, **`0` YAML**.
- **`FISB@ac7fc87` -> `733d357` (`FISB-v2.1.2`):** Closed 5 live FASB-caught defects incl. Chokepoint-3 `parseJsonOrFirewallError`, Lock-20 `ZERO_REJECTIONS_DETECTED` (`tree 5c355bfb`, `tg1:25f0780e`), `53/53` unfiltered `bun test` (`576` expects), `4/4` meta-audit `0` bugs, **`0` YAML**.
- **Anti-Regression Rule:** Both `fasb-cli` and `fisb-cli` now consume `@fac/brain-core/src/jesl_output_gate.ts` via symlink (zero forked emitters). Even this very `Fractal_Architecture_Stack` Ars Umbris graph strictly bans leading `---` YAML frontmatter across all 78 cards!

## 6. Cross-Domain / Permanent Consciousness Lesson

**One format cannot serve both a deterministic state machine and a human essay without corrupting both.** Across compilers (IR vs comments), databases (typed columns vs prose blobs), APIs (protobuf/JSON vs OpenAPI docs), and aviation checklists (executable XML vs flight manuals), the winning pattern is always **strict atomic pairing**: lean, schema-validated, zero-ambiguity machine payload linked 1:1 by immutable ID/hash to rich human comprehension prose.

| Consumer Plane | Canonical File Artifact | Exact Allowed Content | Forbidden Contamination |
| :--- | :--- | :--- | :--- |
| **0-LLM Kernel (`jesl-v3`)** | `BUG-NNNN-<slug>.jesl.json` | Strict RFC 8259 JSON, `notes` (`24..1600c`), tier-1 `jesl_verify_card`, `fta_eval_spec`, `pass2_fcp_enrichment`. | YAML syntax, comments, trailing commas, full prose dumps. |
| **Human & Agent Reader** | `BUG-NNNN-<slug>.md` | Pure Markdown narrative, CoT psychology, MPSE equations, fix guide, bounded `PASS2_FCP_START..END` footer. | Leading `---` YAML frontmatter, `.jesl.md` extension, regex patching. |
| **External Host Loaders** | `SKILL.md` (read-only) | Read-only parsing solely for upstream Antigravity discovery headers we do not own. | Writing new YAML headers into agent-owned repos or cards. |

## 7. Quick-Check Anti-Regression Gate Table

- **Extension Gate:** Any attempted write matching `*.yaml`, `*.yml`, or `*.jesl.md` must fail closed immediately (`YAML_FORBIDDEN` / `JESL_OUTPUT_GATE_FIREWALL_BLOCKED`).
- **Frontmatter Gate:** Any generated `.md` starting with `---` triggers Chokepoint 1 rejection before hitting disk.
- **Pass-2 Mutation Gate:** Enrichments mutate `.jesl.json` structurally and swap **only** the `<!-- PASS2_FCP_START -->` ... `<!-- PASS2_FCP_END -->` footer block inside `.md`.
- **Chokepoint-3 Bundle Gate:** Re-parse every JSON file in `--out` via `parseJsonOrFirewallError` and confirm strict 1:1 filename pairing prior to returning `EXIT 0`.
- **Non-Circular Test Gate:** Validate emitted `.jesl.json` directly through `jesl-v3-kernel` (an independent consumer parser), never solely through the emitter's own regex helper.

## 8. Governing Axioms, Systems & Verified Links

- **Axioms:** [[fas-ax-12-two-pass-five-artifact-conservation-law]], [[fas-ax-13-zero-yaml-pure-json-md-dual-card-law]], [[fas-ax-08-cross-runtime-tri-parity-wire-law]]
- **Systems:** [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-03-fac-brain-core-firewalls-and-semantic-arch-gate]], [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-sys-05-fisb-v22-proactive-cognitive-system-brain]], [[fas-sys-12-jesl-v3-kernel-effect-runtime]]
- **Related Decisions:** [[fas-dec-02-frozen-fac-immutable-zones-and-symlink-law]], [[fas-dec-05-semantica-90-decision-constitutional-registry]]
- **Provenance:** [[src-fas-04-fac-brain-core-event-driven]], [[src-fas-05-fasb-fisb-v22-system-brains]]
