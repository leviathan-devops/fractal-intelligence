---
name: afmc-v2-compiler
description: Compile, validate, and inject <1 KB AFMC v2 L1 boot conduits with verified Brain-2 disk card anchors and <5% Lock-18 overhead.
---

# AFMC v2 L1 Conduit Compiler

## Hard Contracts
- **L1 Budget**: Compiled conduit MUST be `<= 1,024` bytes (`<= 950` bytes target). Never load multi-KB forced-read packs at boot.
- **Disk-Verified `deep_ref`**: Every `fic-ax-*` / `fic-ep-*` / `src-*` stem MUST resolve on disk in `Fractal_Intelligence_Core/{cards,episodes,sources}/<stem>.md`.
- **Foreign-CWD Safe**: `boot_injector.py` resolves paths from `Path(__file__).resolve()`, skips subagents (`parentConversationId`, `/subagents/`), suppresses re-injection spam, and keeps Lock-18 transcript overhead `< 5%`.
- **Anti-Theater**: Reject self-mirroring probes (`SELF_MIRROR_THEATER`), `EXERCISED_EMPTY` zero-trial runs, and `ROW_AS_PROOF` existence assertions.

## Commands
- Compile & verify manifest: `python3 -m fic_v2.conduit_compiler`
- Gate via JESL v3: `bun $FRACTAL_HOME/packages/jesl-v3-kernel/cli/main.ts fta-eval -`
