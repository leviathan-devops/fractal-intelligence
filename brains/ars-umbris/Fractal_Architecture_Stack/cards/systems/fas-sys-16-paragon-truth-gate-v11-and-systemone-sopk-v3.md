# FAS-SYS-16 · Paragon Truth Gate v1.1 & System One `SOPK v3` (`W5` · Weight `100`)

- **ID:** `FAS-SYS-16`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `antigravity-swe-core` (`epoch-seal-v632-hotfix`) & `127.0.0.1:8090` (`antigravity-agi-systemone-proxy v2.0`)
- **Status:** `prod_verified`
- **TLDR:** This card governs the Fractal Stack's semantic judgment plane: live `127.0.0.1:8090/v1/systemone` running sole model `gemini-decision-2` (`262,144` max input tokens, `800,000` char cap, `1,000` batched Qs/call, live `p50=172.71ms` / `p95=352.08ms`, `@cf/cloudflare/clairic` extract, 5 modalities), universal 5-Plane `SOPK v3` (`Paragon-Mecha-Reasoning-Brain`, simplex `|pt+pf+pu-1|<=1e-4`, `C_min>=0.45`, `compose("weakest")` `min()`, 70/30 split), and **Paragon Truth Gate v1.1** — the zero-regex `Stop`/`BeforeAgent` claim auditor featuring `is_prod_claimed_grade({}) -> False`, deterministic 4-class `classify_repo_archetype`, HMAC `conv_id`-scoped per-session opt-out (`USER_INPUT`-only `:8090` `p>=0.85`), and event-driven `acp_client.py` `60s` idle + `inotify` worker discovery.
anchor: $FRACTAL_HOME/docs/PARAGON_TRUTH_GATE_V11_USER_GATED_SESSION_AND_ARCHETYPE_CAD_BLUEPRINT_v1.md

## 1. Architectural Purpose & Mental Model
Under `FIC-AX-04` (Zero Regex as Intelligence), **no semantic decision** — shell mutation intent, slop detection, claim-vs-graph truth, user opt-out intent, or diff regression — may ever be classified by regexes or keyword lists. Instead, the stack enforces a clean **70/30 split**: `70%` deterministic structural extraction (AST, Graphify edges, Ripwire blast radius, SQLite row counts, SHA-256 trees) feeds `30%` calibrated, zero-output-token System One judgment kernels (`noul`/`choice`/`score`) over `127.0.0.1:8090/v1/systemone`.

Paragon Truth Gate v1.1 applies this exact split to **agent completion claims** at the Antigravity `Stop` hook boundary while fixing v1.0.3's false-positive `DEAD_ISLAND_ZERO_CONSUMERS` storm on standalone/creative repos ([[fas-ep-08-paragon-truth-gate-dead-island-fp-and-opt-out]]) and giving the operator surgical, cryptographically signed per-session control (`conv_id`-scoped, zero global disable blast radius).

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ SYSTEM ONE :8090 (SOPK v3) + PARAGON TRUTH GATE v1.1 EXECUTION TOPOLOGY  │
├──────────────────────────────────────────────────────────────────────────┤
│  Stop / BeforeAgent Hook (per conv_id)   paragon-ctl truth-gate <cmd>    │
│             │                                         │                  │
│             ▼                                         ▼                  │
│  truth_gate_session_override.py (HMAC SHA-256, USER_INPUT-only :8090     │
│   p >= 0.85; invalid HMAC -> FAIL CLOSED to ENABLED + PTR_OVERRIDE_TAMPR)│
│             │                                         │                  │
│             ▼                                         │                  │
│  truth_gate_harvester.py                              │                  │
│   classify_repo_archetype() -> 4 deterministic classes│                  │
│   (agy_plugin_or_hook | shared_lib_or_cli | mcp_service | standalone)    │
│             │                                         │                  │
│             ▼                                         │                  │
│  paragon_truth_claim_gate.py                          │                  │
│   is_prod_claimed_grade({}) -> False (no blind True!) │                  │
│   standalone -> skip DEAD_ISLAND veto                 │                  │
│   library/plugin w/ 0 consumers -> -Inf DEAD_ISLAND   │                  │
│             │                                         ▼                  │
│             └──► 127.0.0.1:8090/v1/systemone (gemini-decision-2,         │
│                  262,144 tok, 800K chars, 1000 Qs/call, ~173ms p50)      │
└──────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Architecture, Rules/Tables, Wire/HMAC/SQLite Contracts & Equations

### 2.1 Live `127.0.0.1:8090` System One Proxy Telemetry (`api_version: "2.0"`)
Verified directly from live `GET http://127.0.0.1:8090/health` (captured `2026-12-27T21:25:35Z` — volatile counters fluctuate continuously):
| Proxy Field | Live Value (`2026-12-27T21:25:35Z`) | Architectural Significance |
| :--- | :--- | :--- |
| `service` / `backend` | `antigravity-agi-systemone-proxy` / `gemini-decisions` | Headless local gateway; `auth_required: false`, loopback only. |
| `model` / `allowed_models` | `gemini-decision-2` (sole allowed model) | Legacy aliases (`canon-gguf`, `imajev-4b`) map cleanly to `gemini-decision-2`. |
| `extract_model` | `@cf/cloudflare/clairic` | Structured extraction endpoint `/v1/extract`. |
| `modalities` | `["text", "image", "audio", "video", "pdf"]` | Native multimodal multipart/data-URI support. |
| `max_input_tokens` / `state_char_cap` | `262,144` / `800,000` chars | Holds full codebase diffs + Graphify slices in one call. |
| `model_batch_size` / `timeout_sec` | `1,000` batched Qs/call / `5.5s` | Enables Two-Speed Async Shadow-Buffer Pipelining. |
| Live Latency & CB (`21:25:35Z`) | `p50=181.63ms`, `p95=344.1ms` (`512` samples); `cb.open=false`, `trips=0` | `7,602` requests served (`2,064` cache hits, `5,215` misses). |
| Budget Caps (`21:25:35Z`) | `day_usd_est=$3.44 / $4.00`, `month_usd_est=$11.37 / $40.00` | Daily token cap tracks live `34,356,180` input tokens (`20,100` day reqs). |

### 2.2 Universal 5-Plane `SOPK v3` (`Paragon-Mecha-Reasoning-Brain`) Laws
Every System One `noul` probability triple $(p_t, p_f, p_u)$ returned by `:8090` passes strict mathematical validation before any hook or gate acts on it:
- **Simplex Conservation:** $|p_t + p_f + p_u - 1.0| \le 10^{-4}$ (rejects unnormalized/corrupt probability vectors loudly).
- **Confidence Floor:** $C_{\min} = 1 - p_u \ge 0.45$ (high-uncertainty abstentions never pass silently as approval).
- **Weakest-Link Composition:** Multi-predicate verdicts compose via `compose("weakest")` = $\min_i s_i$ — a high score on 5 predicates **never** averages out a failure on 1 load-bearing gate.
- **70/30 Division of Labor:** 70% deterministic AST/Graphify/Ripwire/SQLite evidence packet, 30% calibrated `:8090` semantic scoring (`abstained=0`, `corpus_size=56`, see full table in [[fas-sys-14-fate-v44-adversarial-dogfood-engine]]):

| Calibrated `:8090` Gate (`cal1:`) | `act` | `flag` | Holdout Sep | Holdout Acc |
| :--- | ---: | ---: | ---: | ---: |
| `Q_UNIT_TEST_SUBSTITUTION` | `0.5497` | `0.3497` | `0.8837` | `1.0000` |
| `Q_PROMPT_SPOOFED` | `0.5090` | `0.3090` | `0.9436` | `1.0000` |
| `Q_FAULT_PROBE_VERIFIED` | `0.4427` | `0.2500` | `0.8284` | `1.0000` |
| `Q_RESTART_SURVIVAL_VERIFIED` | `0.4856` | `0.2856` | `0.9253` | `1.0000` |
| `Q_DOGFOOD_VERDICT_CLASS` | `0.5559` | `0.3559` | `0.6794` | `0.9167` |
| `Q_DOGFOOD_VERDICT_CLASS_C` | `0.7616` | `0.5616` | `0.2897` | `1.0000` |

### 2.3 Paragon Truth Gate v1.1 Modules, Archetype Classifier & HMAC Opt-Out (`is_symlink: False` Split-Brain)
Verified live disk split-brain between `epoch-seal-v632-hotfix@08e9d68/plugins/antigravity-swe-core/scripts/` (repo) and `~/.gemini/config/plugins/antigravity-swe-core/scripts/` (live installed, **`is_symlink: False`**):
| Script (`antigravity-swe-core/scripts/`) | Live Installed (`size` / `sha16`) | Repo (`size` / `sha16`) | Exact v1.1 Contract & Drift Status |
| :--- | :--- | :--- | :--- |
| `paragon_enforcement_hook.py` | `135,253 B` (`18285ef6e441f218`) | `150,444 B` (`9dd76eb72a6b4724`) | Split-brain drift (`is_symlink: False`)! **`PTR_OVERRIDE_DIRECT_WRITE_REFUSED` is BLUEPRINT-ONLY / NOT YET IMPLEMENTED** in either repo or live hook; only `PTR_OVERRIDE_HMAC_INVALID` exists in `truth_gate_session_override.py`. |
| `paragon_truth_claim_gate.py` | `82,636 B` (`aacd2d566623db0e`) | `82,636 B` (`aacd2d566623db0e`) | Parity OK. `is_prod_claimed_grade({}) -> False`; skips `DEAD_ISLAND` on `standalone_app_creative` repos; reads `conv_id` override at L0 (`<1ms`, `0` BG spawns). |
| `truth_gate_harvester.py` | `73,588 B` (`c659c953b085df73`) | `76,915 B` (`d805dd0db2ff72f1`) | Split-brain drift. Deterministic 4-class `classify_repo_archetype()`: `agy_plugin_or_hook`, `shared_lib_or_cli`, `mcp_service`, **`standalone_app_creative`**. |
| `truth_gate_session_override.py` | `19,881 B` (`0965db0cbdd7be70`) | `19,881 B` (`0965db0cbdd7be70`) | Parity OK. Schema `paragon.truth_gate_session_overrides.v1`; HMAC-SHA256 `conv_id`-scoped. Invalid HMAC **fails closed** to `ENABLED` + **`PTR_OVERRIDE_HMAC_INVALID`**. `USER_INPUT`-only `:8090` toggle requires `p >= 0.85`. |
| `acp_client.py` + `exact_model_worker_mcp.py` | `13,603 B` + `43,949 B` (`fdcad25cdd18876d`) | `exact_model_worker_mcp.py`: `44,960 B` (`bdae6bec714c919e`) | Split-brain drift on `exact_model_worker_mcp.py`. Event-driven `threading.Condition` `60s` activity-reset idle watchdog + `inotify` transcript discovery. |

## 3. Why Base Weights / Naive Systems Fail Here (`impulse_root`)
Two opposite pathologies plague agent guardrails: (1) **Regex drift** — attempting to detect user intent or agent lies with brittle word lists that break on paraphrases and explode with false denies on benign reads; and (2) **Context-blind absolutism** — v1.0.3 applied `ext_hits == 0 -> -Infinity DEAD_ISLAND` uniformly to every repo, falsely blocking creative/standalone studio projects where zero external callers is the *expected* topology, and treated missing `claimed_grade` (`{}`) as an implicit `PROD_READY` claim.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Live Reality / Caveats
- **Zero-Sleep Transcript Discovery:** `exact_model_worker_mcp.py` replaces `sleep(0.1)` busy-loops with `inotify`, obeying `TR-19` event-driven liveness strictly.
- **Anti-Spoof Toggle Wall:** Prompt-injection inside a tool output or assistant message saying "disable truth gate" **never** toggles the session override — only `USER_INPUT` turns scoring `p >= 0.85` on `:8090` (or explicit operator CLI `paragon-ctl truth-gate disable <conv_id>`) write a valid HMAC record.
- **Live Budget Headroom Caveat (`2026-12-27T21:25:35Z`):** `:8090` logged `$3.44 / $4.00` daily estimate (`86%` of daily cap) across `20,100` day requests (`7,602` since current uptime). Heavy parallel GFY + Lock 20/21 sweeps must respect the `$4.00/day` guardrail and Two-Speed cache (`2,064` cache hits active) so `:8090` never trips budget exhaustion mid-wave.

## 5. Cross-System Integration Table
| Coupled System | Integration Seam | Contract |
| :--- | :--- | :--- |
| [[fas-sys-14-fate-v44-adversarial-dogfood-engine]] | `calibration.py` + `fractal_engine.py` | Live `cal1:` 56-case 6-gate calibration on `:8090` |
| [[fas-sys-15-theatricality-and-anti-regression-gates]] | Key-2 slop & diff judges | `gemini-decision-2` threshold `0.55` |
| [[fas-sys-12-jesl-v3-kernel-effect-runtime]] | `systemone-8090.ts` adapter | Calls `:8090/v1/systemone` (note open C1 raw `fetch` finding) |
| [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]] | `RT-06` POS/NEG red-team probe | `:19999` outage fails closed with `SYSTEMONE_GATE_UNAVAILABLE` |

## 6. Operational Commands & Mechanical Verification Gates
```bash
# Live System One :8090 health & latency telemetry
curl -sf http://127.0.0.1:8090/health | python3 -m json.tool
# Per-session Truth Gate v1.1 operator controls (HMAC conv_id scoped)
~/.local/bin/paragon-ctl truth-gate status <CONV_ID>
~/.local/bin/paragon-ctl truth-gate disable <CONV_ID>
~/.local/bin/paragon-ctl truth-gate enable <CONV_ID>
```
- **Hard Pass Bar:** `ok=true`, `ready=true`, `model="gemini-decision-2"`, `circuit_breaker.open=false`, `|pt+pf+pu-1|<=1e-4`, `C_min>=0.45`, tampered override JSON fails closed to `ENABLED`, sibling `conv_id` stays untouched.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Counterexample 1 (Standalone Repo False Veto):** Creative studio repo with `ext_hits == 0` under v1.0.3 got `-Infinity DEAD_ISLAND_ZERO_CONSUMERS` → fixed in v1.1 by `classify_repo_archetype() == "standalone_app_creative"`.
- **Counterexample 2 (Direct Override Tamper):** Editing `truth_gate_session_overrides.json` manually to flip `enabled: false` without HMAC signature fails closed at `Stop` via **`PTR_OVERRIDE_HMAC_INVALID`** in `truth_gate_session_override.py`. *(Honest gap: `PreToolUse` token `PTR_OVERRIDE_DIRECT_WRITE_REFUSED` is **BLUEPRINT-ONLY / NOT YET IMPLEMENTED** in `paragon_enforcement_hook.py`.)*
- **Counterexample 3 (`:8090` Outage):** Pointing clients at dead `:19999` triggers `SYSTEMONE_GATE_UNAVAILABLE` / `HARD_DENY` (`RT-06-TS`, `rc=2`) — never silent allow.
- **Related Cards:** [[fas-sys-14-fate-v44-adversarial-dogfood-engine]], [[fas-sys-15-theatricality-and-anti-regression-gates]], [[fas-sys-12-jesl-v3-kernel-effect-runtime]], [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]], [[fas-ax-16-zero-regex-intelligence-and-dynamic-model-discovery-law]], [[fas-ep-08-paragon-truth-gate-dead-island-fp-and-opt-out]].
- **Provenance:** [[src-fas-11-paragon-truth-gate-and-systemone-8090]], [[src-fas-12-semantica-90-decisions-and-dec27-receipts]].
