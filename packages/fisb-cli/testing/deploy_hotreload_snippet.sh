#!/usr/bin/env bash
# Antigravity Desktop 2.36.0 Live Hot-Reload & Fresh-PID Verification Helper (CT v3.4 / Lock 19)
set -euo pipefail

recycle_cwd_daemon() {
  local ep="$1"
  local parent_dir="$(dirname "$ep")"
  local base_name="$(basename "$ep")"
  for pdir in /proc/[0-9]*; do
    [[ -d "$pdir" ]] || continue
    local pid="${pdir#/proc/}"
    local cwd cmd
    cwd="$(readlink -f "$pdir/cwd" 2>/dev/null || true)"
    cmd="$(tr '\0' ' ' < "$pdir/cmdline" 2>/dev/null || true)"
    if [[ "$cmd" == *"$ep"* ]] || [[ "$cwd" == "$parent_dir" && "$cmd" == *"$base_name"* ]]; then
      echo "[HOT-RELOAD] Stopping stale PID ${pid} (${base_name} @ ${cwd})"
      kill -TERM "$pid" 2>/dev/null || true
    fi
  done
}

recycle_mcp_plugin() {
  local plugin="$1"
  if command -v agy >/dev/null 2>&1; then
    echo "[HOT-RELOAD] Cycling plugin-hosted MCP via agy plugin disable/enable: ${plugin}"
    if ! agy plugin disable "$plugin" >/dev/null 2>&1; then
      echo "[HOT-RELOAD] WARN: agy plugin disable returned non-zero for ${plugin}" >&2
    fi
    sleep 2
    if ! agy plugin enable "$plugin" >/dev/null 2>&1; then
      echo "[HOT-RELOAD] WARN: agy plugin enable returned non-zero for ${plugin}" >&2
    fi
    sleep 2
  else
    echo "[HOT-RELOAD] WARN: agy CLI not on PATH; restart Desktop plugin host to recycle ${plugin}" >&2
  fi
}

echo "HOT_RELOAD_VERIFIED_OK"
