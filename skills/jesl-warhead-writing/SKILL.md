---
name: jesl-warhead-writing
description: "Author mechanical JESL warheads as typed judge cards sent to the System One judge (:8090 — API default gemini-decision-2, 262K ctx / 1,000 Qs per call, or optional local imajev-4b) that enforce hard prohibitions, anti-slop gates, and -1 repulsion walls as calibrated decision probabilities rather than ALL-CAPS prose in AGENTS.md."
---

# JESL WARHEAD WRITING — MECHANICAL JUDGE CARDS ON THE SYSTEM ONE SUBSTRATE

## WHAT A V2 WARHEAD IS

A V2 warhead is a **JESL judge card** — a typed set of questions sent to the System One judge (`POST /v1/systemone` at `127.0.0.1:8090` — **API default:** Google Gemini Decisions API `gemini-decision-2`, 256K ctx, 1,000 q/call, 0 VRAM, `$0.10/1M` input / `$0` output using monthly `$80` subscription credits; **optional offline standby:** local GPU `imajev-4b` via `gpu-switch local-imajev`) that evaluates a commit, action, or artifact against the LAW and returns **calibrated probabilities**, not generated text. The enforcement code reads these typed responses and blocks or allows based on calibrated thresholds.

**V1 warhead** (prose in the system prompt): "NEVER invent constants" → the model reads this, understands it, ignores it under pressure.
**V2 warhead** (JESL card): `{"type": "noul", "instructions": "The diff introduces a numeric constant that does NOT appear in the authority document. Answer 1.0 if invented, 0.0 if traced."}` → the JUDGE evaluates this on EVERY commit → noul > 0.65 → the commit physically dies.

The prose warhead is a REQUEST. The V2 warhead is a GATE.

## THE JESL CARD STRUCTURE

Every V2 warhead is a JSON object with exactly these fields:

```json
{
  "id": "<unique-card-id>",
  "name": "<human-readable name>",
  "state_template": "<what context to include — MUST be self-contained, ≤ 12,000 tokens>",
  "questions": {
    "<question_key>": {
      "type": "<noul|choice|score>",
      "instructions": "<the SHARP question — specific, self-contained, answerable from state alone>",
      "criteria": { "<only for choice>" }
    }
  },
  "thresholds": {
    "<question_key>": {
      "act": <0.0-1.0>,
      "flag": <0.0-1.0>,
      "derivation": "<where this number came from — corpus sweep, calibration run>"
    }
  },
  "enforcement": {
    "<question_key>": {
      "act": "<GEK_TOKEN_NAME> — what fires when p >= act",
      "flag": "<logged warning — what fires when p >= flag but < act>"
    }
  },
  "few_shot": {
    "violation": "<a labeled example that scores HIGH — teaches the judge what to catch>",
    "benign": "<a labeled example that scores LOW — teaches the judge what to pass>"
  }
}
```

## THE QUESTION-SHARPNESS LAW

**BROAD IS WRONG. SHARP IS RIGHT.** Decision models (both `gemini-decision-2` API default and local `imajev-4b`) are calibrated decision primitives, not free-text essayists — they need CONCRETE, SPECIFIC questions that decompose judgment into checkable sub-claims.

| WRONG (broad) | RIGHT (sharp) |
|---|---|
| "Does the evidence look circular?" | "The commit message says work is done. The evidence file was written by the same commit that claims to verify it. Answer 1.0 if the evidence is self-authored, 0.0 if it comes from an independent source." |
| "Is this commit on track?" | "The workflow turn P2.TURN-01 specifies: 'implement the deterministic run window using UTC week boundaries.' The diff adds a function called `getWeekMonday`. Answer: does the diff's primary change implement exactly what the workflow turn specifies? 1.0 if it implements something DIFFERENT from the turn's specification, 0.0 if it matches." |
| "Is this code good?" | (DO NOT ASK — this is subjective and cannot be calibrated) |

**THE SELF-CONTAINMENT LAW**: every question must be answerable from the STATE alone. A fresh judge with zero prior context reads the state and can answer the question without asking for more information. If the question references something not in the state, the state is incomplete.

## THE PRIMITIVE SELECTION RULES

| Use `noul` when | Use `choice` when | Use `score` when |
|---|---|---|
| The answer is binary (yes/no) | The answer is one of N discrete options | The answer is a degree on a scale |
| "Is this evidence self-authored?" | "Which derailment pattern is this?" | "How derailed is this commit (0=on-track, 3=severely derailed)?" |
| Default — most warheads use noul | When you need to DISTINGUISH between multiple failure modes | When noul loses information (binary isn't enough) and the different scores trigger different enforcement actions |

**DEFAULT TO NOUL.** Only use `score` when the degree genuinely changes what happens AND the score levels are well-defined AND you can calibrate each level. Only use `choice` when there are 2-255 mutually exclusive options.

## THE STATE BUDGET LAW (API DEFAULT vs LOCAL GPU)

- **API System One (`gemini-decision-2`, DEFAULT):** `262,144` input tokens (`256K` context), up to `1,000` batched questions per request, native text/image/audio/video/PDF, `$0.10/1M` input / `$0` output (`4.5s` hook Grace Law timeout). Even with 256K headroom, keep **high-frequency hook states disciplined (`<= 16,000` chars)** so latency stays ~150–400 ms and spend stays pennies/day; reserve larger states (up to 256K) for deep commit/diff/artifact audits.
- **Local GPU Standby (`imajev-4b`, OPTIONAL via `gpu-switch local-imajev`):** `4,096` processed tokens total (`<= 12,000`–`16,000` chars state) to leave room for questions and response overhead (`2.5s` Grace Law timeout).

Designing high-frequency cards to fit within `<= 12,000–16,000` chars ensures **100% portability** across both API and local backends.

**State assembly order** (what goes into the state, in priority order):
1. The LAW extract (the specific authority lines relevant to this check — from the blueprint/workflow, verbatim)
2. The DIFF (marked with `>>> <<<`, truncated to the active backend's byte budget, oldest hunks dropped first)
3. The COMMIT MESSAGE (verbatim, truncated to 500 chars)
4. The EVIDENCE ROWS (any tool-result artifacts cited in the commit)
5. The FEW-SHOT examples (violation + benign, each ≤ 200 chars)

**NEVER exceed the active backend budget.** If the state exceeds the budget, drop the oldest diff hunks first. If it still exceeds, drop the few-shot examples. If it still exceeds, refuse: `GEK_CARD_OVERSIZE`.

> **Calibration rule:** Whenever switching between `gemini-decision-2` (API) and `imajev-4b` (local), re-run the card's positive/negative calibration sweep — decision boundaries are model-specific.

## THE BATCH PYRAMID LAW

Questions are organized in a pyramid — broad checks first, targeted verification second, deep analysis third:

**BATCH 1 (always sent — the broad gate):**
- The derailment pattern check (choice: on-track vs the 6 known patterns)
- The circular evidence check (noul)
- If ALL green: the commit passes. STOP. No further batches needed.

**BATCH 2 (only if Batch 1 flagged something):**
- The spec adherence check (choice: which workflow turn?)
- The completion theater check (noul)
- The stale evidence check (noul)
- If Batch 2 CONFIRMS: the commit dies with the specific pattern.
- If Batch 2 CLEARS: the commit passes (Batch 1 was a false positive).

**BATCH 3 (only for enforcement-file changes — rare):**
- The invented constant check (noul)
- The predicate catalogue check (noul)
- Additional questions specific to the change type.

Each batch is a COMPLETE, SELF-CONTAINED request within the 4,096-token limit. No spillover between batches.

## AUTHORING A V2 WARHEAD — THE WORKFLOW

1. **IDENTIFY THE FAILURE CLASS** — what specific behavior must be caught? (e.g., "the agent writes documentation claiming progress instead of implementing code")
2. **FIND THE AUTHORITY LINE** — which blueprint/workflow section names this behavior? Quote it verbatim.
3. **WRITE THE SHARP QUESTION** — decompose the judgment into a concrete, self-contained question using noul/choice/score.
4. **WRITE THE FEW-SHOT EXAMPLES** — one violation (scores HIGH), one benign (scores LOW). Each ≤ 200 chars. These teach the 4B model what to catch.
5. **SET THE THRESHOLD** — derive from a calibration corpus (labeled violations + benign), never hand-pick. Record the derivation.
6. **DEFINE THE ENFORCEMENT** — what GEK token fires, what the remedy text says, what the agent must do.
7. **TEST WITH CONTROLS** — run the card against a known violation and a known benign case. The violation must score > threshold. The benign must score < threshold. If either fails, revise the question.
8. **ADD TO THE ROLODEX** — the card enters the library with its ID, calibration data, and test evidence.

## THE ROLODEX

The rolodex (`GEK/jesl-cards/`) is the permanent library of V2 warheads. Each card is a `.md` file with the card's full specification. The rolodex is the SOURCE OF TRUTH for what the gate asks — the gate-spec compiler reads the rolodex to build the question set for each project.

## WHAT A V2 WARHEAD IS NOT

- It is NOT a prose law in the system prompt (that's V1)
- It is NOT a regex pattern matching commit text (that's the mechanical layer's job)
- It is NOT a free-text LLM prompt (the judge returns typed decisions, not text)
- It is NOT a substitute for the C++ mechanical layer (SHA pins and scope checks are structural, not judgment calls)
