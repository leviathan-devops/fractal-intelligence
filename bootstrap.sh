#!/usr/bin/env bash
set -euo pipefail

# Fractal Intelligence Stack — Full Disaster-Recovery Bootstrap (`main`)
# Works on any clean Linux/macOS host with Bun + Python 3.11+ + ripgrep (`rg`).
# Usage:
#   ./bootstrap.sh [--harness antigravity|opencode|omp|dsh|mimocode|all|none] [--skip-deps] [--verify]

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRACTAL_HOME="${FRACTAL_HOME:-$SCRIPT_DIR}"
BIN_DIR="${HOME}/.local/bin"
HARNESS="antigravity"
SKIP_DEPS=0
DO_VERIFY=1

while [[ $# -gt 0 ]]; do
  case "$1" in
    --harness) HARNESS="$2"; shift 2 ;;
    --skip-deps) SKIP_DEPS=1; shift ;;
    --no-verify) DO_VERIFY=0; shift ;;
    --verify) DO_VERIFY=1; shift ;;
    -h|--help)
      echo "Usage: ./bootstrap.sh [--harness antigravity|opencode|omp|dsh|mimocode|all|none] [--skip-deps] [--no-verify]"
      exit 0 ;;
    *) echo "Unknown arg: $1" >&2; exit 1 ;;
  esac
done

mkdir -p "$BIN_DIR" "$FRACTAL_HOME/state/fractal-intel-mcp" "$FRACTAL_HOME/state/au-mailbox/pending" "$FRACTAL_HOME/state/au-mailbox/approved" "$FRACTAL_HOME/state/au-kg-gate"

BUN_BIN="$(command -v bun || echo "$HOME/.bun/bin/bun")"
PY_BIN="$(command -v python3 || echo "/usr/bin/python3")"

echo "[fractal-bootstrap] FRACTAL_HOME=$FRACTAL_HOME"
echo "[fractal-bootstrap] HARNESS=$HARNESS BUN=$BUN_BIN PY=$PY_BIN"

if [[ "$SKIP_DEPS" -eq 0 ]]; then
  if [[ -x "$BUN_BIN" ]]; then
    echo "[fractal-bootstrap] Installing Bun/TypeScript packages..."
    for pkg in \
      "upstream/psychoscript-runtime" \
      "packages/fractal-architecture-core/fac-ts" \
      "packages/fractal-architecture-core/fac-effect" \
      "packages/fractal-architecture-core/brain-core" \
      "packages/jesl-v3-kernel" \
      "upstream/mpse-pbt-kernel" \
      "packages/fasb-cli" \
      "packages/fisb-cli" \
      "packages/fia-engine" \
      "packages/fractal-intel-mcp"; do
      if [[ -f "$FRACTAL_HOME/$pkg/package.json" ]]; then
        echo "  -> bun install ($pkg)"
        (cd "$FRACTAL_HOME/$pkg" && "$BUN_BIN" install --no-progress >/dev/null 2>&1 || "$BUN_BIN" install)
      fi
    done
  else
    echo "[fractal-bootstrap] WARN: bun not found on PATH; install Bun (https://bun.sh) to run TS CLIs & fractal-intel-mcp."
  fi

  if [[ -x "$PY_BIN" ]]; then
    echo "[fractal-bootstrap] Setting up Python venv at $FRACTAL_HOME/.venv ..."
    if [[ ! -d "$FRACTAL_HOME/.venv" ]]; then
      "$PY_BIN" -m venv "$FRACTAL_HOME/.venv"
    fi
    VENV_PIP="$FRACTAL_HOME/.venv/bin/pip"
    "$VENV_PIP" install --quiet --upgrade pip setuptools wheel || true
    echo "  -> pip install core MCP & Semantica runtime deps (mcp<2, numpy, scipy, scikit-learn, pandas, rdflib, networkx, pydantic, pyyaml, requests)"
    "$VENV_PIP" install --quiet "mcp>=1.2,<2" numpy scipy scikit-learn pandas rdflib networkx pydantic pyyaml requests || true
    for pypkg in \
      "packages/fractal-architecture-core/fac-py" \
      "packages/fia-fta-core" \
      "packages/afmc-v2" \
      "packages/fic-runtime-v2" \
      "upstream/semantica-context/lib"; do
      if [[ -f "$FRACTAL_HOME/$pypkg/pyproject.toml" ]]; then
        echo "  -> pip install -e ($pypkg)"
        "$VENV_PIP" install --quiet --no-build-isolation --no-deps -e "$FRACTAL_HOME/$pypkg" || true
      fi
    done
  fi
fi

echo "[fractal-bootstrap] Installing portable CLI launchers into $BIN_DIR ..."
write_wrapper() {
  local name="$1"
  local body="$2"
  cat > "$BIN_DIR/$name" <<EOF
#!/usr/bin/env bash
export FRACTAL_HOME="$FRACTAL_HOME"
export FRACTAL_PACKAGES_DIR="$FRACTAL_HOME/packages"
export FRACTAL_AU_DIR="$FRACTAL_HOME/brains/ars-umbris"
export FRACTAL_SEMANTICA_DIR="$FRACTAL_HOME/brains/semantica"
export FRACTAL_AU_MAILBOX="$FRACTAL_HOME/state/au-mailbox"
export FI_MCP_STATE_DIR="$FRACTAL_HOME/state/fractal-intel-mcp"
export FI_MCP_FAC_ROOT="$FRACTAL_HOME/packages/fractal-architecture-core"
export FI_MCP_AU_DIR="$FRACTAL_HOME/brains/ars-umbris"
export FI_MCP_SEMANTICA_DIR="$FRACTAL_HOME/brains/semantica"
export FI_MCP_FASB_BIN="$BIN_DIR/fasb"
export FI_MCP_FISB_BIN="$BIN_DIR/fisb"
export FI_MCP_JESL_CLI="$FRACTAL_HOME/packages/jesl-v3-kernel/cli/main.ts"
export FI_MCP_FIA_CORE_SRC="$FRACTAL_HOME/packages/fia-fta-core/src"
export FI_MCP_FIC_RUNTIME_DIR="$FRACTAL_HOME/packages/fic-runtime-v2"
export FI_MCP_AFMC_V2_DIR="$FRACTAL_HOME/packages/afmc-v2"
export FI_MCP_AFMC_V2_BIN="$BIN_DIR/afmc-v2"
export FI_MCP_FIA_ENGINE_DIR="$FRACTAL_HOME/packages/fia-engine"
export FI_MCP_FIA_ENGINE_BIN="$BIN_DIR/fia-engine"
export FI_MCP_FIA_FTA_CORE_BIN="$BIN_DIR/fia-fta-core"
export FI_MCP_PYTHON_BIN="$FRACTAL_HOME/.venv/bin/python"
export FI_MCP_ALLOWED_ROOTS="$FRACTAL_HOME:\$HOME:/tmp"
export OMP_KNOWLEDGE_GRAPHS_ROOT="$FRACTAL_HOME/brains/ars-umbris"
export OMP_CONTEXT_GRAPHS_ROOT="$FRACTAL_HOME/brains/semantica"
export OMP_AU_MAILBOX="$FRACTAL_HOME/state/au-mailbox"
export OMP_AU_KG_GATE_HOME="$FRACTAL_HOME/state/au-kg-gate"
export PATH="$BIN_DIR:\$HOME/.bun/bin:\$PATH"
$body
EOF
  chmod +x "$BIN_DIR/$name"
}

write_wrapper "fasb" "exec \"$BUN_BIN\" run \"$FRACTAL_HOME/packages/fasb-cli/src/cli.ts\" \"\$@\""
write_wrapper "fisb" "exec \"$BUN_BIN\" run \"$FRACTAL_HOME/packages/fisb-cli/src/cli.ts\" \"\$@\""
write_wrapper "jesl" "exec \"$BUN_BIN\" run \"$FRACTAL_HOME/packages/jesl-v3-kernel/cli/main.ts\" \"\$@\""
write_wrapper "fia-engine" "exec \"$BUN_BIN\" run \"$FRACTAL_HOME/packages/fia-engine/src/cli.ts\" \"\$@\""
write_wrapper "fractal-intel-mcp" "exec \"$BUN_BIN\" run \"$FRACTAL_HOME/packages/fractal-intel-mcp/src/mcp_server.ts\" \"\$@\""
write_wrapper "pbt" "exec \"$BUN_BIN\" run \"$FRACTAL_HOME/upstream/mpse-pbt-kernel/src/cli.ts\" \"\$@\""
write_wrapper "fractal-systemone" "exec \"$PY_BIN\" \"$FRACTAL_HOME/upstream/system-one/systemone_api_proxy.py\" \"\$@\""
write_wrapper "arsumbris-mcp" "exec \"$FRACTAL_HOME/.venv/bin/python\" \"$FRACTAL_HOME/upstream/ars-umbris/arsumbris_mcp_server.py\" \"\$@\""
write_wrapper "semantica-mcp" "PYTHONPATH=\"$FRACTAL_HOME/upstream/semantica-context/lib:$FRACTAL_HOME/upstream/semantica-context/mcp:\${PYTHONPATH:-}\" exec \"$FRACTAL_HOME/.venv/bin/python\" \"$FRACTAL_HOME/upstream/semantica-context/mcp/server.py\" \"\$@\""

for pybin in afmc afmc-v2 fia-fta-core fic-v2; do
  if [[ -x "$FRACTAL_HOME/.venv/bin/$pybin" ]]; then
    write_wrapper "$pybin" "exec \"$FRACTAL_HOME/.venv/bin/$pybin\" \"\$@\""
  fi
done

wire_harness() {
  local target="$1"
  echo "[fractal-bootstrap] Wiring harness: $target"
  "$PY_BIN" - "$target" "$FRACTAL_HOME" "$BUN_BIN" "$PY_BIN" <<'PY'
import argparse
import ast
import json, os, pathlib, sys

target, fhome, bun_bin, py_bin = sys.argv[1:5]
home = pathlib.Path.home()
skills_src = pathlib.Path(fhome) / "skills"

def link_skills(dest_dir: pathlib.Path):
    dest_dir.mkdir(parents=True, exist_ok=True)
    if not skills_src.is_dir():
        return
    for sk in sorted(skills_src.iterdir()):
        if not (sk / "SKILL.md").is_file():
            continue
        link = dest_dir / sk.name
        if link.is_symlink() or link.exists():
            continue
        link.symlink_to(sk)

def merge_json(path: pathlib.Path, updater):
    path.parent.mkdir(parents=True, exist_ok=True)
    data = json.loads(path.read_text()) if path.is_file() else {}
    updater(data)
    path.write_text(json.dumps(data, indent=2) + "\n")

mcp_env = {
    "FRACTAL_HOME": fhome,
    "FRACTAL_PACKAGES_DIR": f"{fhome}/packages",
    "FRACTAL_AU_DIR": f"{fhome}/brains/ars-umbris",
    "FRACTAL_SEMANTICA_DIR": f"{fhome}/brains/semantica",
    "FI_MCP_STATE_DIR": f"{fhome}/state/fractal-intel-mcp",
    "FI_MCP_FAC_ROOT": f"{fhome}/packages/fractal-architecture-core",
    "FI_MCP_AU_DIR": f"{fhome}/brains/ars-umbris",
    "FI_MCP_SEMANTICA_DIR": f"{fhome}/brains/semantica",
    "FI_MCP_FASB_BIN": str(home / ".local/bin/fasb"),
    "FI_MCP_FISB_BIN": str(home / ".local/bin/fisb"),
    "FI_MCP_JESL_CLI": f"{fhome}/packages/jesl-v3-kernel/cli/main.ts",
    "FI_MCP_FIA_CORE_SRC": f"{fhome}/packages/fia-fta-core/src",
    "FI_MCP_FIC_RUNTIME_DIR": f"{fhome}/packages/fic-runtime-v2",
    "FI_MCP_AFMC_V2_DIR": f"{fhome}/packages/afmc-v2",
    "FI_MCP_FIA_ENGINE_DIR": f"{fhome}/packages/fia-engine",
    "FI_MCP_ALLOWED_ROOTS": f"{fhome}:{home}:/tmp",
}
mcp_script = f"{fhome}/packages/fractal-intel-mcp/src/mcp_server.ts"

if target == "antigravity":
    link_skills(home / ".gemini/config/skills")
    def upd(d):
        s = d.setdefault("mcpServers", {})
        s["fractal-intel"] = {"command": bun_bin, "args": ["run", mcp_script], "env": mcp_env}
        s.setdefault("arsumbris", {
            "command": f"{fhome}/.venv/bin/python" if pathlib.Path(f"{fhome}/.venv/bin/python").exists() else py_bin,
            "args": [f"{fhome}/upstream/ars-umbris/arsumbris_mcp_server.py"],
            "env": {"OMP_KNOWLEDGE_GRAPHS_ROOT": f"{fhome}/brains/ars-umbris", "OMP_AU_MAILBOX": f"{fhome}/state/au-mailbox"},
        })
        s.setdefault("semantica-context", {
            "command": f"{fhome}/.venv/bin/python" if pathlib.Path(f"{fhome}/.venv/bin/python").exists() else py_bin,
            "args": [f"{fhome}/upstream/semantica-context/mcp/server.py"],
            "env": {
                "OMP_CONTEXT_GRAPHS_ROOT": f"{fhome}/brains/semantica",
                "PYTHONPATH": f"{fhome}/upstream/semantica-context/lib:{fhome}/upstream/semantica-context/mcp",
            },
        })
    merge_json(home / ".gemini/config/mcp_config.json", upd)

elif target == "omp":
    link_skills(home / ".agents/skills")
    def upd(d):
        s = d.setdefault("mcpServers", {})
        s["fractal-intel"] = {"command": bun_bin, "args": ["run", mcp_script], "env": mcp_env}
    merge_json(home / ".omp/agent/mcp.json", upd)

elif target == "opencode":
    link_skills(home / ".agents/skills")
    def upd(d):
        m = d.setdefault("mcp", {})
        s = m.setdefault("servers", {})
        s["fractal-intel"] = {"type": "local", "command": [bun_bin, "run", mcp_script], "environment": mcp_env}
    merge_json(home / ".config/opencode/opencode.json", upd)

elif target == "mimocode":
    link_skills(home / ".config/mimocode/skills")
    cfg = home / ".config/mimocode/mimocode.jsonc"
    if not cfg.exists():
        cfg.parent.mkdir(parents=True, exist_ok=True)
        cfg.write_text(json.dumps({
            "mcp": {"fractal-intel": {"type": "local", "command": [bun_bin, "run", mcp_script], "environment": mcp_env}}
        }, indent=2) + "\n")
    else:
        print(f"  NOTE: Existing {cfg} preserved; merge harnesses/mimocode/mimocode.fragment.jsonc manually or via JSONC editor.")

elif target == "dsh":
    link_skills(home / ".dsh/skills")
    patch = home / ".dsh/fractal-intel.patch.json"
    patch.parent.mkdir(parents=True, exist_ok=True)
    patch.write_text(json.dumps([{
        "insert": [{
            "id": "mcp-server-fractal-intel",
            "name": "@deepseek-ai/dsh-mcp-manager/server",
            "config": {
                "serverName": "fractal-intel",
                "transport": "stdio",
                "command": bun_bin,
                "args": ["run", mcp_script],
                "env": mcp_env,
                "startupTimeoutMs": 20000,
                "toolCallTimeoutMs": 120000,
            },
        }]
    }], indent=2) + "\n")
PY
}

if [[ "$HARNESS" == "all" ]]; then
  for h in antigravity opencode omp dsh mimocode; do wire_harness "$h"; done
elif [[ "$HARNESS" != "none" ]]; then
  wire_harness "$HARNESS"
fi

if [[ "$DO_VERIFY" -eq 1 && -x "$BUN_BIN" ]]; then
  echo "[fractal-bootstrap] Running live post-install smoke check (JSON-RPC initialize + tools/list)..."
  printf '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"bootstrap-verify","version":"1.0"}}}\n{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}\n' \
    | "$BIN_DIR/fractal-intel-mcp" \
    | "$PY_BIN" -c 'import argparse
import ast
import json,sys; lines=[json.loads(l) for l in sys.stdin if l.strip().startswith("{")]; tools=[t["name"] for l in lines for t in l.get("result",{}).get("tools",[])]; assert len(tools)==16, f"Expected 16 tools, got {len(tools)}: {tools}"; print(f"[fractal-bootstrap] LIVE MCP OK: {len(tools)}/16 fi_* tools active")'
fi

echo "[fractal-bootstrap] COMPLETE. Add $BIN_DIR to PATH if not already present."
echo "[fractal-bootstrap] Next: read $FRACTAL_HOME/AGENT_BOOT.md"
