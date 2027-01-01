#!/usr/bin/env bash
set -euo pipefail
# SPG v4 Deploy & Verification Script — fasb-cli (856eb7b / FractalStack-v2.3.0-GFY-FullReleaseUnlock)
PKG_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_REPO="$FRACTAL_HOME/packages/fasb-cli"
MODE="${1:---dry-run}"

echo "[DEPLOY:fasb-cli] mode=$MODE pkg=$PKG_DIR target=$TARGET_REPO"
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
  echo "[DEPLOY:fasb-cli] DRY_RUN_OK head=856eb7b tag=FractalStack-v2.3.0-GFY-FullReleaseUnlock"
  exit 0
fi

if [[ "$MODE" == "--apply" ]]; then
  if [[ -L "$TARGET_REPO" ]]; then
    cp -aL "$TARGET_REPO" "/tmp/fasb-cli_backup_$(date +%s)"
  fi
  git -C "$TARGET_REPO" rev-parse --verify "FractalStack-v2.3.0-GFY-FullReleaseUnlock^{commit}" >/dev/null
  echo "[DEPLOY:fasb-cli] VERIFIED_TAG_PRESENT=FractalStack-v2.3.0-GFY-FullReleaseUnlock dirty=$(git -C "$TARGET_REPO" status --porcelain | wc -l)"
  exit 0
fi

echo "Usage: $0 [--dry-run|--apply]" >&2
exit 2
