#!/usr/bin/env bash
set -euo pipefail

MODE="${1:---dry-run}"
if [[ "$MODE" != "--dry-run" && "$MODE" != "--apply" ]]; then
  echo "Usage: deploy_mcp.sh [--dry-run|--apply]" >&2
  exit 1
fi

SCRIPT_DIR="$(cd -P "$(dirname "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
REPO_ROOT="$(cd -P "${SCRIPT_DIR}/.." >/dev/null 2>&1 && pwd)"
MCP_CONFIG="${FI_MCP_CONFIG_PATH:-$HOME/.gemini/config/mcp_config.json}"
BUN_BIN="${FI_MCP_BUN_BIN:-$HOME/.bun/bin/bun}"
STATE_DIR="${FI_MCP_STATE_DIR:-$FRACTAL_HOME/state/fractal-intel-mcp}"
LOCAL_BIN="$HOME/.local/bin/fractal-intel-mcp"
SERVER_ENTRY="${REPO_ROOT}/src/mcp_server.ts"
BIN_WRAPPER="${REPO_ROOT}/bin/fractal-intel-mcp"

if [[ ! -f "$SERVER_ENTRY" ]]; then
  echo "FI_MCP_DEPLOY_MISSING_ENTRY: $SERVER_ENTRY" >&2
  exit 2
fi
if [[ ! -x "$BUN_BIN" ]]; then
  echo "FI_MCP_DEPLOY_MISSING_BUN: $BUN_BIN" >&2
  exit 2
fi

PLAN_JSON="$(python3 - "$MCP_CONFIG" "$BUN_BIN" "$SERVER_ENTRY" "$STATE_DIR" "$MODE" <<'PY'
import json, os, sys, tempfile
from pathlib import Path

cfg_path = Path(sys.argv[1])
bun_bin, entry, state_dir, mode = sys.argv[2:6]

if cfg_path.is_file():
    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
else:
    cfg = {"mcpServers": {}}

servers = cfg.setdefault("mcpServers", {})
desired = {
    "command": bun_bin,
    "args": ["run", entry],
    "env": {
        "FI_MCP_STATE_DIR": state_dir,
    },
}
changed = servers.get("fractal-intel") != desired
servers["fractal-intel"] = desired

if mode == "--apply" and changed:
    cfg_path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".mcp_config.", dir=str(cfg_path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(cfg, fh, indent=2)
            fh.write("\n")
        os.replace(tmp_name, cfg_path)
    finally:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)

print(json.dumps({
    "ok": True,
    "mode": mode,
    "mcp_config": str(cfg_path),
    "server_key": "fractal-intel",
    "changed": changed,
    "entry": desired,
}, indent=2))
PY
)"

if [[ "$MODE" == "--apply" ]]; then
  chmod +x "$BIN_WRAPPER"
  mkdir -p "$(dirname "$LOCAL_BIN")" "$STATE_DIR"
  ln -sfn "$BIN_WRAPPER" "$LOCAL_BIN"
fi

echo "$PLAN_JSON"
