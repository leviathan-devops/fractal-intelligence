#!/usr/bin/env bash
set -euo pipefail
# SPG v4 Deploy & Verification Script — fia-engine (c7b161a / FractalStack-v2.3.0-GFY-FullReleaseUnlock)
PKG_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_REPO="$FRACTAL_HOME/packages/fia-engine"
MODE="${1:---dry-run}"

echo "[DEPLOY:fia-engine] mode=$MODE pkg=$PKG_DIR target=$TARGET_REPO"
test -f "$PKG_DIR/SHIP_MANIFEST.md"
test -f "$PKG_DIR/PACKAGE_AUDIT.md"
test -f "$PKG_DIR/ENGINEERING_REPORT.md"
test -f "$PKG_DIR/reports/phase_b_receipt.json"
test -f "$PKG_DIR/reports/theatricality_full_receipt.json"
test -f "$PKG_DIR/reports/arg_full_receipt.json"
test -f "$PKG_DIR/reports/c1_receipt.json"
test -f "$PKG_DIR/reports/c2_receipt.json"
grep -q "Audit Verdict:.*PASS" "$PKG_DIR/PACKAGE_AUDIT.md"

if [[ "$MODE" == "--dry-run" ]]; then
  echo "[DEPLOY:fia-engine] DRY_RUN_OK head=c7b161a tag=FractalStack-v2.3.0-GFY-FullReleaseUnlock"
  exit 0
fi

if [[ "$MODE" == "--apply" ]]; then
  if [[ -L "$TARGET_REPO" ]]; then
    cp -aL "$TARGET_REPO" "/tmp/fia-engine_backup_$(date +%s)"
  fi
  git -C "$TARGET_REPO" rev-parse --verify "FractalStack-v2.3.0-GFY-FullReleaseUnlock^{commit}" >/dev/null
  echo "[DEPLOY:fia-engine] VERIFIED_TAG_PRESENT=FractalStack-v2.3.0-GFY-FullReleaseUnlock dirty=$(git -C "$TARGET_REPO" status --porcelain | wc -l)"
  exit 0
fi

echo "Usage: $0 [--dry-run|--apply]" >&2
exit 2
