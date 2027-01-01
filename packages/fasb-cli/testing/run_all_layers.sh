#!/usr/bin/env bash
# Standardized L0..L7 Testing & Live Hot-Seat Driver for fasb-cli (CT v3.4 / deep-host-testing v2.3)
set -euo pipefail
REPO_ROOT="$FRACTAL_HOME/packages/fasb-cli"
TOOLS="$AGY_DATA_ROOT/tools/agy-container-test"
CT_SCRIPTS="$HOME/.gemini/config/skills/authoritative-container-testing-framework/scripts"
LEDGER="${REPO_ROOT}/testing/.testing_lifecycle_ledger.json"
PRE_LOGS="/tmp/${PROJECT:-fasb-cli}_pre_deploy_logs.json"
HOTSEAT_RECEIPT="${REPO_ROOT}/testing/.hotseat_receipt.json"
THEATRICALITY_RECEIPT="${REPO_ROOT}/testing/.theatricality_receipt.json"
STAGE="${1:-all}"

case "$STAGE" in
  l0-l4|phase-a)
    python3 "${TOOLS}/goal_closure_ledger.py" run-test-census --repo "${REPO_ROOT}"
    ;;
  l6-theatricality|theatricality)
    SPEC_FILE="${2:?Pass spec/blueprint markdown path as arg 2}"
    if [[ $# -ge 2 ]]; then shift 2; fi
    python3 "${TOOLS}/theatricality_gate.py" --repo "${REPO_ROOT}" --src "$FRACTAL_HOME/packages/fasb-cli/src" --spec "${SPEC_FILE}" --out "${THEATRICALITY_RECEIPT}" "$@"
    python3 "${TOOLS}/testing_lifecycle_ledger.py" stamp-theatricality-gate --ledger "${LEDGER}" --src "$FRACTAL_HOME/packages/fasb-cli/src" --receipt "${THEATRICALITY_RECEIPT}" --summary "Lock 20 zero rejections detected"
    ;;
  pre-deploy-snapshot)
    python3 "${TOOLS}/hotseat_probe_runner.py" snapshot-logs --manifest "${REPO_ROOT}/testing/hotseat_manifest.json" --out "${PRE_LOGS}"
    ;;
  l7|hotseat)
    DEPLOY_TS="${2:?Pass exact DEPLOY_TS epoch seconds captured at deploy time as arg 2}"
    CONV_ID="${3:-}"
    SUBAGENT_TR="${4:-}"
    SUBAGENT_ID="${5:-}"
    EXTRA_ARGS=()
    [[ -f "${PRE_LOGS}" ]] && EXTRA_ARGS+=(--pre-log-snapshot "${PRE_LOGS}")
    [[ -n "${CONV_ID}" ]] && EXTRA_ARGS+=(--primary-session "${CONV_ID}")
    [[ -n "${SUBAGENT_TR}" ]] && EXTRA_ARGS+=(--subagent-transcript "${SUBAGENT_TR}" --subagent-id "${SUBAGENT_ID}")
    python3 "${TOOLS}/hotseat_probe_runner.py" run --manifest "${REPO_ROOT}/testing/hotseat_manifest.json" --src "$FRACTAL_HOME/packages/fasb-cli/src" --deploy-ts "${DEPLOY_TS}" --out "${HOTSEAT_RECEIPT}" "${EXTRA_ARGS[@]}"
    ;;
  verify-release-gate)
    python3 "${TOOLS}/testing_lifecycle_ledger.py" verify-release-gate --ledger "${LEDGER}" --src "$FRACTAL_HOME/packages/fasb-cli/src" --require-theatricality
    ;;
  stamp-z2)
    DEPLOY_TS="${2:?Pass exact DEPLOY_TS epoch seconds as arg 2}"
    python3 "${TOOLS}/testing_lifecycle_ledger.py" stamp-phase-z2 --ledger "${LEDGER}" --src "$FRACTAL_HOME/packages/fasb-cli/src" --deploy-ts "${DEPLOY_TS}" --hotseat-receipt "${HOTSEAT_RECEIPT}" --git-repo "${REPO_ROOT}" --allow-non-daemon --summary "CT v3.4 mechanical L7 hot-seat verified"
    python3 "${TOOLS}/testing_lifecycle_ledger.py" verify-goal-closure --ledger "${LEDGER}" --src "$FRACTAL_HOME/packages/fasb-cli/src" --require-theatricality
    ;;
  *)
    echo "Usage: $0 {l0-l4|l5 <conv-id>|l6-theatricality <spec.md> [extra args]|pre-deploy-snapshot|l7 <deploy-ts> [conv-id] [subagent-transcript] [subagent-id]|stamp-z2 <deploy-ts>}"
    exit 1
    ;;
esac
