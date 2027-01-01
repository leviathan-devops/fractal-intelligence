#!/usr/bin/env bash
# Antigravity Desktop Live Hot-Reload & Fresh-PID Verification Helper
# Fail-closed: never emits an unconditional pass token; requires an explicit target and verifies PID lstart >= file mtime.
set -euo pipefail

recycle_cwd_daemon() {
  local ep="${1:?Pass absolute daemon entrypoint path}"
  [[ -e "$ep" ]] || { echo "[HOT-RELOAD] ERROR: entrypoint not found: ${ep}" >&2; return 2; }
  local parent_dir base_name stopped=0 self_script
  parent_dir="$(dirname "$ep")"
  base_name="$(basename "$ep")"
  self_script="$(basename "$0")"
  for pdir in /proc/[0-9]*; do
    [[ -d "$pdir" ]] || continue
    local pid="${pdir#/proc/}"
    [[ "$pid" == "$$" || "$pid" == "$PPID" ]] && continue
    local cwd cmd
    cwd="$(readlink -f "$pdir/cwd" 2>/dev/null)" || continue
    cmd="$(tr '\0' ' ' < "$pdir/cmdline" 2>/dev/null)" || continue
    [[ "$cmd" == *"$self_script"* ]] && continue
    if [[ "$cmd" == *"$ep"* ]] || [[ "$cwd" == "$parent_dir" && "$cmd" == *"$base_name"* ]]; then
      echo "[HOT-RELOAD] Stopping stale PID ${pid} (${base_name} @ ${cwd})"
      if kill -TERM "$pid" 2>/dev/null; then
        stopped=$((stopped + 1))
      elif [[ -d "/proc/$pid" ]]; then
        echo "[HOT-RELOAD] WARN: unable to signal PID ${pid} (${base_name})" >&2
      fi
    fi
  done
  echo "[HOT-RELOAD] Stopped ${stopped} stale process(es) for ${ep}"
}

recycle_mcp_plugin() {
  local plugin="${1:?Pass plugin name}"
  command -v agy >/dev/null 2>&1 || { echo "[HOT-RELOAD] ERROR: agy CLI not on PATH" >&2; return 2; }
  echo "[HOT-RELOAD] Cycling plugin-hosted MCP via agy plugin disable/enable: ${plugin}"
  agy plugin disable "$plugin"
  sleep 2
  agy plugin enable "$plugin"
  sleep 2
  echo "[HOT-RELOAD] Plugin recycled: ${plugin}"
}

verify_fresh_pid() {
  local ep="${1:?Pass absolute deployed entrypoint path}"
  [[ -f "$ep" ]] || { echo "[HOT-RELOAD] ERROR: missing deployed file ${ep}" >&2; return 2; }
  local mtime_epoch self_script best_pid="" best_lstart=-1
  mtime_epoch="$(stat -c %Y "$ep")"
  self_script="$(basename "$0")"
  for pdir in /proc/[0-9]*; do
    [[ -d "$pdir" ]] || continue
    local pid="${pdir#/proc/}"
    [[ "$pid" == "$$" || "$pid" == "$PPID" ]] && continue
    local cmd
    cmd="$(tr '\0' ' ' < "$pdir/cmdline" 2>/dev/null)" || continue
    [[ "$cmd" == *"$self_script"* ]] && continue
    if [[ "$cmd" == *"$ep"* ]]; then
      local lstart_raw lstart_epoch
      lstart_raw="$(ps -p "$pid" -o lstart= 2>/dev/null)" || continue
      [[ -n "${lstart_raw// }" ]] || continue
      lstart_epoch="$(date -d "$lstart_raw" +%s 2>/dev/null)" || continue
      if (( lstart_epoch > best_lstart )); then
        best_lstart="$lstart_epoch"
        best_pid="$pid"
      fi
    fi
  done
  if [[ -z "$best_pid" ]]; then
    echo "[HOT-RELOAD] ERROR: no live PID running ${ep}" >&2
    return 2
  fi
  if (( best_lstart < mtime_epoch )); then
    echo "[HOT-RELOAD] ERROR: stale PID ${best_pid} started at ${best_lstart} < mtime ${mtime_epoch}" >&2
    return 2
  fi
  echo "[HOT-RELOAD] VERIFIED_FRESH_PID pid=${best_pid} lstart=${best_lstart} mtime=${mtime_epoch} ep=${ep}"
}

CMD="${1:-}"
case "$CMD" in
  recycle-daemon)
    shift
    recycle_cwd_daemon "$@"
    ;;
  recycle-plugin)
    shift
    recycle_mcp_plugin "$@"
    ;;
  verify-pid)
    shift
    verify_fresh_pid "$@"
    ;;
  *)
    echo "Usage: $0 {recycle-daemon <entrypoint>|recycle-plugin <plugin>|verify-pid <entrypoint>}" >&2
    exit 2
    ;;
esac
