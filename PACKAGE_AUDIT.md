# Package Audit — fractal-intel-mcp (v2.4.0)

- **Audit Verdict:** **PASS** (`HEAD -> 2249e4d1cfb69cb61959cfc5bd73efbf63401cad`)
- **Audited At (UTC):** `2026-12-30T02:33:58Z`
- **Checkpoint Tag:** `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` (`dirty=0`)
- **A0 Release Gate (`RELEASE_GATE_UNLOCKED`):** `PASS` (`pb1` + `pbt1` + `tg1` + `ar1` + `C1=PASS` + `C2=PASS` + Blind Zero-Trust `ca3e3f8f`)
- **A1 Engineering Report (`show_me_completeness_audit.py --mode runtime-audit`):** `PASS`
- **A2 Artifact SHA Parity:** `PASS` (`118` artifacts hashed post-redaction)
- **A3 Deploy Script Present & Executable:** `PASS`
- **A4 Zero Leaked Secrets Post-Redaction:** `PASS` (`hits=0`)
- **A5 Doc Line Counts:** `BUILD_REPORT.md=5276L`, `DEBUG_LOG.md=3144L`, `FULL_BUILD_CONTEXT.md=6379L`, `ENGINEERING_REPORT.md=210L`, `SHIP_MANIFEST.md=74L`, `GIT_HISTORY.md=57L`

## Engineering Report Audit Output
```text
{
  "draft": "$FRACTAL_HOME/packages/fractal-intel-mcp/ENGINEERING_REPORT.md",
  "hooks": [],
  "cli": {
    "expected": [],
    "missing": []
  },
  "actions": {
    "expected": [],
    "missing": []
  },
  "mcp": {
    "expected": [
      "fi_fac_eval",
      "fi_fac_query",
      "fi_fasb_audit",
      "fi_fasb_blast",
      "fi_fasb_triage",
      "fi_fia_solve",
      "fi_fic_query",
      "fi_fisb_audit",
      "fi_fisb_drift",
      "fi_fisb_seal_check",
      "fi_fisb_triage",
      "fi_fta_eval",
      "fi_job_status",
      "fi_rg_search",
      "fi_ripwire_blast",
      "fi_substrate_health"
    ],
    "missing": []
  },
  "ascii": {
    "diagram_blocks": 3,
    "edge_diagram_blocks": 3,
    "diagram_lines": 113,
    "errors": []
  },
  "slop": {
    "mode": "runtime-audit",
    "line_count": 210,
    "nonblank_lines": 179,
    "diagram_lines": 113,
    "schematic_ratio": 0.6313,
    "table_rows": 10,
    "table_ratio": 0.0559,
    "hash_soup_hits": 0,
    "max_prose_run": 1,
    "code_anchors_count": 27,
    "broken_file_links": [],
    "local_image_embeds": 0,
    "has_carousel": false,
    "discord_clean": false,
    "require_container_tui": false
  },
  "failures": [],
  "verdict": "PASS"
}
SHOW_ME_AUDIT: PASS (failures=0) [EXIT=0]
```
