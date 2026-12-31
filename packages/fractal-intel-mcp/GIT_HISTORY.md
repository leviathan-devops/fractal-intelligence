# Git History — fractal-intel-mcp (v2.4.0)

- **Branch:** `main`
- **HEAD:** `2249e4d1cfb69cb61959cfc5bd73efbf63401cad`
- **Sealed Tag:** `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` (`dirty=0`)

## Recent Commits
```text
2249e4d checkpoint(FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed): GFY v4.5 non-toy + PBT (206t,5/5mut) + S1..S3 live dogfood + anti-bypass sealed (fractal-intel-mcp@7f1fc31, tree=7bb1d8b49e99, pb1/pbt1/tg1/ar1 PASS, C1=PASS(34) C2=PASS(9), ZT ca3e3f8f verified)
7f1fc31 fix(fractal-intel-mcp): guard legacy quarantine to genuine corruption, normalize fiaCoreRoot file path, trim UTF-8 continuation bytes
53fe60b fix(fractal-intel-mcp): close C1-F2/F3/F5/F6/F7 and RG_SEARCH_OVERFLOW_FALSE_FAIL
88636e6 fix(fractal-intel-mcp): latch NDJSON_PROTOCOL_CORRUPT precedence, fail QUEUED row on spawn error, guard jeslRoot depth
e27a94b fix(fractal-intel-mcp): close C1-F1..F6 (live SOPK cards floor guard, full frozen write roots, post-spawn PGID cleanup, preserved overflow/stream/SOPK/AU tokens, FIA object root validation)
099c0ca fix(fractal-intel-mcp): close C1-F1/F2 (fail-closed H2/H3 ripwire hop errors, bound supervisor lineBuffer at 1 MiB)
d679587 fix(fractal-intel-mcp): restore unconditional YAML frontmatter check, sync flag_yaml doc, harden replay/SOPK/stream errors
792de44 fix(fractal-intel-mcp): restore extractReceiptMeta->parseStrictJsonOrNdjson edge, fix flag_yaml self-block exemption, and guard H2/H3 ripwire stream error (ARG v3.13)
dfd1ed5 fix(fractal-intel-mcp): close final C1 findings (remove silent skip in L1 SHIP_BLOCKED inspect, restore AP-03 <500ms FI_MCP_LOOP_BLOCKED in L2/L3)
35271b0 fix(fractal-intel-mcp): close C1-01..C1-06 (strict AuditRunReceipt.v1, fail-closed empty-seed blast, cumulative 1MiB overflow, YAML text-only exemption, multi-hop ripwire FcpDag)
3f39d4c fix(fractal-intel-mcp): isolate legacy runs.sqlite quarantine from canonical write fail-closed FI_MCP_SQLITE_CORRUPT
0608273 fix(fractal-intel-mcp): quarantine corrupt legacy runs.sqlite, prefer opencode broker bridge, wire anti-bypass schema + FIMCP-PBT-05
a6d6a99 checkpoint(FractalStack-v2.3.0-GFY-FullReleaseUnlock): GFY v4.4 9/9 RELEASE_GATE_UNLOCKED & Zero-Trust Verified (fractal-intel-mcp@da6aa44, tree=335b4783f38d, pb1/pbt1/tg1/ar1 PASS, C1=PASS(31) C2=PASS(10), 6db850af verified)
da6aa44 fix(fractal-intel-mcp): align TOOL_REQUIRED_SUBSTRATES with spec 3.1 and fail-closed cumulative >1MiB bridge stdout overflow
a505cf5 fix(fractal-intel-mcp): enforce uniform fac preflight, strict FASB/FISB NDJSON verdict envelope, and single-frame stream unwrap
98d28a3 fix(fractal-intel-mcp): prioritize TIMEOUT over partial corrupt receipt and align fractal_jobs.sqlite docs
4d83dad feat(fractal-intel-mcp): auto-migrate legacy runs.sqlite fi_jobs and fi_job_events into fractal_jobs.sqlite on first boot
939bf6b fix(fractal-intel-mcp): restore DEFAULT_BRIDGE_TAIL_CHARS to 1_048_576 to prevent head-truncation of 256KiB-1MiB JSON bridge responses
994ea9c fix(fractal-intel-mcp): fail closed on FTA_BRIDGE_STREAM_OVERFLOW across bridges and exempt rg match text on flag_yaml
05a76c6 fix(fractal-intel-mcp): default canonical jobs DB to fractal_jobs.sqlite (C1-01) and remove spool full-stdout buffer in fta_fia_bridge (C1-02)
9ff4b01 fix(fractal-intel-mcp): scope preflight to queried corpus/eval, bound single-line stream buffer, classify non-timeout signal deaths as FAILED
0181da5 fix(fractal-intel-mcp): guard spool fd/tempdir cleanup, preserve COGNITIVE_WARNING token and FiMcpError in onStdoutLine
9e36e6b fix(fractal-intel-mcp): strict sqlite filename regex and disk-spooled zero-RAM-buffer bridge
a8ba1cd fix(fractal-intel-mcp): support FI_MCP_JOBS_DB_NAME=fractal_jobs.sqlite, fail-closed stream errors, 64KiB line-streamed bridge
49a134b fix(supervisor): prepend acpBin and ripwireBin dirs to child PATH
```

## Diff vs v2.3.0
```text
CHECKPOINT_MANIFEST.md                             |   1 +
 VISUAL_CHECKPOINTS_LOG.md                          |   1 +
 src/brain_job_supervisor.ts                        | 361 ++++++++++++++-------
 src/contracts.ts                                   |  15 +-
 src/fac_sdk_bridge.ts                              |  12 +-
 src/fta_fia_bridge.ts                              |  65 ++--
 src/job_store.ts                                   | 140 +++++++-
 src/output_firewall.ts                             |  11 +-
 src/rg_ripwire_bridge.ts                           |  74 ++++-
 src/runtime_layers.ts                              |   6 +-
 src/substrate_health.ts                            |  16 +-
 src/tool_validator.ts                              |  28 +-
 testing/pbt/fractal_intel_mcp_invariants.pbt.ts    | 137 +++++++-
 tests/l1_fac_firewall_wal.test.ts                  |  44 ++-
 tests/l2_stdio_wire_16tools.test.ts                |   9 +-
 tests/l3_live_audits.test.ts                       |   8 +-
 ...2.4.0-RealWorldDogfood-PBT-AntiBypassSealed.png | Bin 0 -> 65960 bytes
 visual/runtime-state.png                           | Bin 164215 -> 65960 bytes
 18 files changed, 752 insertions(+), 176 deletions(-)
```
