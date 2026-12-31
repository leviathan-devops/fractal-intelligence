# JESL Judge Card Boilerplate (3-Layer System One Paragon Machine)

A zero-dependency runnable boilerplate demonstrating how **JESL Judge Cards** plug directly into your `:8090` System One Strangler Gateway (`http://127.0.0.1:8090/v1/systemone`), giving every SOPK consumer an explicit choice between an **API System One model (DEFAULT)** and a **Local GPU Judge (optional offline standby)**:

| Mode | Backend / Model | Context / Batch | Cost / VRAM | When to Use |
| :--- | :--- | :--- | :--- | :--- |
| **API System One (DEFAULT)** | **Google Gemini Decisions API (`gemini-decision-2`)** via `systemone_api_proxy.py` on `:8090` | `256K` tokens (`800K` chars) · `1,000` q/call · native text/image/audio/video/PDF | `$0.10 / 1M` input, `$0` output (fits inside `$40–$80/mo` Gemini API credits) · **`0` VRAM** | **Default for all hosts & SOPKs** (reclaims ~9.9 GB GPU VRAM, `1.5s` cold boot, AA Decision Index `79`) |
| **Alternative API** | Cloudflare Workers AI (`@cf/cloudflare/clef-2`) · TypeSafe AI (`jev-latest`) | Provider-managed | Metered API · `0` VRAM | Edge/provider fallback |
| **Local GPU Judge (Optional)** | Local PyTorch `imajev-4b` (`gpu-switch local-imajev`, `/etc/systemd/system/imajev-systemone-local-gpu.service`) | `12K` tokens (`24K` chars) · `500` q/call · text/image | `$0` API · `~9.9 GB` VRAM | Air-gapped / offline / zero-egress hosts |
| **Offline CI** | `deterministic-test` | Local | `$0` · `0` VRAM | Pure offline unit/CI smoke |

## 3-Layer Machine Contract

```text
  L1: Disk-Built State (<= 12,000–16,000 chars for fast hooks; up to 256K on Stop/deep audits under gemini-decision-2)
                         │
                         ▼
  L2: Single Batched POST http://127.0.0.1:8090/v1/systemone
      Evaluates all noul / choice / score clauses in ONE forward pass (0 output tokens)
      Default backend: Gemini Decisions API (`gemini-decision-2`); switchable to local GPU (`imajev-4b`) with 0 caller changes
                         │
                         ▼
  L3: Pure Code `compose("weakest")` — minimum clause score (NEVER average!)
      >= allow_floor (0.75) -> ALLOW (exit 0)
      <= deny_ceiling (0.35) -> DENY  (exit 2)
      otherwise / abstained  -> ESCALATE (exit 1)
```

## Quick Run

```bash
python3 ~/.antigravity-agi/boilerplates/jesl-judge-card/run_jesl_card.py \
  --card ~/.antigravity-agi/boilerplates/jesl-judge-card/example_gate_card.json \
  --state "Executed pytest: 24 passed, exit code 0. Live verification passed with zero stubs or skipped gates. Ready to ship."
```

For full Effect-TS compiled workflow boards (`compileCard` + `runProgram` + 38 node kinds + embedded Aether Agents), see [`../aether-circuit-board/`](../aether-circuit-board/README.md).
