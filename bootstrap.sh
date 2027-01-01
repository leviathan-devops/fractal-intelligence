#!/usr/bin/env bash
set -euo pipefail

# Standalone Self-Contained Bootstrap for `fractal-intel-mcp` (Branch `fractal-intel-mcp` of leviathan-devops/fractal-intelligence)
# Works independently via `git clone --branch fractal-intel-mcp --single-branch https://github.com/leviathan-devops/fractal-intelligence.git` without `main`.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRACTAL_HOME="${FRACTAL_HOME:-$SCRIPT_DIR}"
BIN_DIR="${HOME}/.local/bin"
HARNESS="none"
SKIP_DEPS=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --harness) HARNESS="$2"; shift 2 ;;
    --skip-deps) SKIP_DEPS=1; shift ;;
    -h|--help)
      echo "Usage: ./bootstrap.sh [--harness antigravity|opencode|omp|dsh|mimocode|none] [--skip-deps]"
      exit 0 ;;
    *) echo "Unknown arg: $1" >&2; exit 1 ;;
  esac
done

mkdir -p "$BIN_DIR" "$FRACTAL_HOME/state"
BUN_BIN="$(command -v bun || echo "$HOME/.bun/bin/bun")"
PY_BIN="$(command -v python3 || echo "/usr/bin/python3")"

echo "[fractal-intel-mcp-bootstrap] FRACTAL_HOME=$FRACTAL_HOME"

if [[ "$SKIP_DEPS" -eq 0 ]]; then
  for pkg in "vendor/fractal-architecture-core/fac-ts" "vendor/fractal-architecture-core/fac-effect" "vendor/fractal-architecture-core/brain-core" "."; do
    if [[ -n "$pkg" && -f "$FRACTAL_HOME/$pkg/package.json" && -x "$BUN_BIN" ]]; then
      echo "  -> bun install ($pkg)"
      (cd "$FRACTAL_HOME/$pkg" && "$BUN_BIN" install --no-progress >/dev/null 2>&1 || "$BUN_BIN" install)
    fi
  done

  if [[ -n "" && -x "$PY_BIN" ]]; then
    if [[ ! -d "$FRACTAL_HOME/.venv" ]]; then
      "$PY_BIN" -m venv "$FRACTAL_HOME/.venv"
    fi
    "$FRACTAL_HOME/.venv/bin/pip" install --quiet --upgrade pip setuptools wheel || true
    for pypkg in ; do
      if [[ -n "$pypkg" && -f "$FRACTAL_HOME/$pypkg/pyproject.toml" ]]; then
        echo "  -> pip install -e ($pypkg)"
        "$FRACTAL_HOME/.venv/bin/pip" install --quiet --no-build-isolation --no-deps -e "$FRACTAL_HOME/$pypkg" || true
      fi
    done
  fi
fi

write_wrapper() {
  local wname="$1"
  local wbody="$2"
  cat > "$BIN_DIR/$wname" <<EOF
#!/usr/bin/env bash
export FRACTAL_HOME="$FRACTAL_HOME"
export FRACTAL_PACKAGES_DIR="$FRACTAL_HOME/vendor"
export FRACTAL_AU_DIR="$FRACTAL_HOME/brains/ars-umbris"
export FRACTAL_SEMANTICA_DIR="$FRACTAL_HOME/brains/semantica"
export FI_MCP_STATE_DIR="$FRACTAL_HOME/state/fractal-intel-mcp"
export FI_MCP_FAC_ROOT="$FRACTAL_HOME/vendor/fractal-architecture-core"
export FI_MCP_AU_DIR="$FRACTAL_HOME/brains/ars-umbris"
export FI_MCP_SEMANTICA_DIR="$FRACTAL_HOME/brains/semantica"
export FI_MCP_ALLOWED_ROOTS="$FRACTAL_HOME:\$HOME:/tmp"
export PATH="$BIN_DIR:\$HOME/.bun/bin:\$PATH"
$wbody
EOF
  chmod +x "$BIN_DIR/$wname"
}

write_wrapper "fractal-intel-mcp" "exec \"$BUN_BIN\" run \"$FRACTAL_HOME/src/mcp_server.ts\" \"\$@\""

if [[ "$HARNESS" != "none" ]]; then
  echo "[fractal-intel-mcp-bootstrap] Linking skills for harness=$HARNESS..."
  SKILL_TARGET="$HOME/.agents/skills"
  case "$HARNESS" in
    antigravity) SKILL_TARGET="$HOME/.gemini/config/skills" ;;
    mimocode) SKILL_TARGET="$HOME/.config/mimocode/skills" ;;
    dsh) SKILL_TARGET="$HOME/.dsh/skills" ;;
  esac
  mkdir -p "$SKILL_TARGET"
  if [[ -d "$FRACTAL_HOME/skills" ]]; then
    for sk in "$FRACTAL_HOME/skills"/*; do
      if [[ -f "$sk/SKILL.md" ]]; then
        ln -sfn "$sk" "$SKILL_TARGET/$(basename "$sk")"
      fi
    done
  fi
  echo "  Harness config fragments available at: $FRACTAL_HOME/harnesses/$HARNESS/"
fi

echo "[fractal-intel-mcp-bootstrap] COMPLETE."
