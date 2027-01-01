# afmc-v2 — Checkpoint Manifest

## Checkpoints
- **2026-12-28** · `AFMC-v2.1-GFY-OrganicVerified` — AFMC v2.1 compiler + FAC/JESL verification bridge (`verify_links=False` fail-closed taint propagation, strict `agy-resolve-model` priority, fail-closed unknown `--gate`), verified via FATE v4.4 isolated `bwrap` live CLI compilation against external consumer `fic_l1_boot_conduit.afmc` (22 `@DEEP_REF` cards, 523 B) + real `coding_ab` fixture + 4-mutant Stage 1.5 PBT (`pbt1:`).
- **2026-12-22T22:14:45Z** · `AFMC-v2-Wave1B-ZeroSwallows-SpecAligned-Verified` — Historical Wave 1B B4 checkpoint: AFMC (Aether Fractal Machine Code) bench swallows closed and `docs/AFMC_V2_SPEC.md` authored. (files=18, visual=`visual/AFMC-v2-Wave1B-ZeroSwallows-SpecAligned-Verified.png` sha=`441dccbc2646f9e8`)
- **2026-12-29T16:46:10Z** · `FractalStack-v2.3.0-GFY-FullReleaseUnlock` — GFY v4.4 9/9 RELEASE_GATE_UNLOCKED & Zero-Trust Verified (afmc-v2@a780de3, tree=fc13b1564929, pb1/pbt1/tg1/ar1 PASS, C1=PASS(31) C2=PASS(14), 6db850af verified) (files=153, visual=`visual/FractalStack-v2.3.0-GFY-FullReleaseUnlock.png` sha=`a2712f78ca7cc919`)

## Unified Stack Seal (`FractalStack-v2.4.1-Sealed`)
- **HEAD:** `55ecbe5b61054cf778128f15eae4cc5ac69ddd40`
- **Tags at HEAD:** `FractalStack-v2.3.0-GFY-FullReleaseUnlock, FractalStack-v2.4.1-Sealed`
- **CodeGraph Synced:** `2027-01-01` (`agy-checkpoint sync-graph --codegraph`, `dirty=0`)
- **Remote DR Branch:** `leviathan-devops/fractal-intelligence` branch `afmc-v2`

## Unified Stack Seal (`FractalStack-v2.4.2-Sealed`)
- **HEAD:** `55ecbe5b61054cf778128f15eae4cc5ac69ddd40`
- **Includes:** AG SETUP `seq=#447` live FATE v5/v5.1 fixes
