---
name: runtime-proof-classification
description: "Classify every mechanism of a built system as RUNTIME-PROVEN / EXERCISED-EMPTY / TEST-PROVEN-ONLY by counting live rows and reading the running process, so \"what actually works in runtime\" is answered per-mechanism instead of per-claim. Use when the operator asks what is legitimately validated/confirmed working, when a report would otherwise blend green tests with live behavior, or before any \"the system does X in production\" statement."
---

# Runtime-Proof Classification

## ANTIGRAVITY ADAPTATION (`v2.0` FATE — Automated 3-Bucket Proof Table in `crash_test_dossier.md`)
- **Engine:** `~/.local/bin/fate` (`fate run` v4.5, `30/30 F01..F30`, `TR-01..TR-20`) + `mpse-pbt-kernel` (`~/.local/bin/pbt run` -> mandatory Pillar 1 `pbt1:` HMAC receipt, `Var>0`, `100%` mutants killed) + `agy_container_test` MCP (`bwrap --unshare-pid --die-with-parent`, `simulateHost=true`, ZERO host config write mounts).
- **Runtime Evidence Stores (Pillar 1 `pbt1:` + All 4 Exported SQLite DBs + `pb1:` Raw Archives):**
  - Exported container transcripts & audits: `<export_dir>/{container_transcript.jsonl,runtime_audit.jsonl,exec_audit.jsonl}` + `hook_injections/*`
  - Exported 4 SQLite DBs: `<export_dir>/{verify_gate,epoch_continuity,tencentdb_runtime,epoch_trajectory}.sqlite`
  - Auto-compiled 3-bucket table (`RUNTIME-PROVEN` / `EXERCISED-EMPTY` / `TEST-PROVEN-ONLY`): `<report_dir>/<project>_crash_test_dossier.md` §3
- **Host Safety Law:** Experimental hooks are NEVER promoted to `~/.gemini/config/plugins/` until every claimed mechanism is `RUNTIME-PROVEN` inside simulated-host `fate run` and verified by C1/C2.


Answer "what is 100% legitimately working in runtime?" with a per-mechanism ledger, not a vibe
and not a test count. A green suite plus a running loop is NOT proof that a decision path works.

## When to use

- Operator asks what is validated / confirmed / "legit" / actually working.
- A report is about to blend "tests pass" with "the system does X".
- Before any claim of the form "the machinery does X in production".
- Complements (does not replace) `liveness-gate` (binary: does it run at all) and
  `library-vs-runtime-gap-audit` (library vs system). This skill classifies EACH mechanism.

## The three classes

| class | definition | the evidence that earns it |
|---|---|---|
| **RUNTIME-PROVEN** | verified across Pillar 1 (`pbt1:` from `mpse-pbt-kernel`: `Var>0`, `100%` mutants killed) AND observed executing live through the real multi-file consumer surface per `/e2e-dogfood-crash-test` Gates 1–7 and `fate run` v4.5 (PID `lstart >= mtime`, negative/restart control, out-of-band DB/pixel `read_file`, `0` zombies, event-driven activity-reset liveness) | `pbt1:` receipt + live consumer run + out-of-band DB/pixel artifact + PID-mtime proof pasted this turn |
| **EXERCISED-EMPTY** | the code runs (every tick / every call) but its data path has never carried a row, so the DECISION it makes has never been made | `SELECT COUNT(*)` = **0** on the table that feeds it (NON-EVIDENCE -> REJECTED) |
| **TEST-PROVEN ONLY / UNIT-MOCK (`NON_EVIDENCE`)** | unit tests, mocks, `--dry-run`, or isolated sub-component checks pass; the live consumer surface never executed it | **FORBIDDEN AS COMPLETION PROOF** — classify `NON_EVIDENCE (REJECTED)` until live E2E dogfood runs |

## Procedure (all steps THIS turn)

1. **Enumerate the mechanisms**, one row each — not modules, mechanisms: the projection, the loop,
   the cursor, the planner, the gate, the executor, the verifier, the attributor, the CLI.
2. **Count the live rows** feeding each one. Open the real store read-only and count per table.
   A zero is the finding, not a footnote.
3. **Read the running process**, never a status row: for daemons/agents, check the process and its
   output artifact. A bookkeeping row can stay `running` forever (see `ao-review-rail-verdicts`).
4. **Look for the empty-input smoking gun**: a derived hash/signature over an empty set is a
   fingerprint of never-exercised. `planHash == sha256("")` (`e3b0c44298fc1c14`) means the planner
   ran on ZERO nodes; `dupes=0, gaps=0, processed=500` over inputs containing neither proves nothing.
5. **Assign exactly one class per mechanism** and name the evidence inline. No blending, no
   "basically working", no rounding a test-proven path up to runtime-proven.
6. **State the boundary in one line**: which mechanisms are runtime-proven, and which are built
   and validated but never exercised.

## Anti-patterns

| anti-pattern | reality |
|---|---|
| "the factory plans merges" (tests green, table empty) | EXERCISED-EMPTY; say so in those words |
| citing a green suite as runtime proof | a test proves the shape you wrote; it does not prove the path carries data |
| reading a status column as liveness | poll the process + its artifact |
| sweeping 0-row tables out of the report | the zeros ARE the answer |
| labelling everything green | one class per mechanism, with its count |

## Reusable one-liner for the report

> The machinery that is runtime-proven is <X, Y, Z>. The <A, B> paths are built, tested and green —
> but <table>=0, so they have never made a production decision. That is the boundary between
> "built and validated" and "confirmed working in runtime".

## Verified instance (2026-09-21, jarvis-upper)

`pr_node=9` (railway RUNTIME-PROVEN) + `rail_seq=('ao-events',336)` (rail RUNTIME-PROVEN) +
`verify()` returning both polarities live (RUNTIME-PROVEN) — while `pr_edge=0, gate_pass=0,
bug_record=0, kick=0` made the merge-order and bug-attribution mechanisms EXERCISED-EMPTY,
not "working in production".
