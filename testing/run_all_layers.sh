#!/usr/bin/env bash
# Standardized L0..L7 Testing & Live Hot-Seat Driver for fractal-architecture-core (CT v3.4 / deep-host-testing v2.3)
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
AGY_DATA_ROOT="${AGY_DATA_ROOT:-$(cd "${REPO_ROOT}/../.." && pwd)}"
TOOLS="${AGY_DATA_ROOT}/tools/agy-container-test"
DEFAULT_SPEC="${AGY_DATA_ROOT}/docs/FRACTAL_BRAIN_CORE_EVENT_DRIVEN_AND_SEMANTIC_ARCH_GATE_CAD_BLUEPRINT_v1.md"
RECEIPT_DIR="${AGY_DATA_ROOT}/reports/gfy_fractal_stack_v44_r4/fractal-architecture-core"
mkdir -p "${RECEIPT_DIR}"
LEDGER="${RECEIPT_DIR}/testing_lifecycle_ledger.json"
PRE_LOGS="/tmp/${PROJECT:-fractal-architecture-core}_pre_deploy_logs.json"
HOTSEAT_RECEIPT="${RECEIPT_DIR}/hotseat_receipt.json"
THEATRICALITY_RECEIPT="${RECEIPT_DIR}/theatricality_full_receipt.json"
ARG_RECEIPT="${RECEIPT_DIR}/arg_full_receipt.json"
STAGE="${1:-all}"

case "$STAGE" in
  l0-l4|phase-a)
    (cd "${REPO_ROOT}/fac-ts" && bunx tsc --noEmit)
    (cd "${REPO_ROOT}/brain-core" && bunx tsc --noEmit)
    (cd "${REPO_ROOT}/fac-effect" && bunx tsc --noEmit)
    REPOS_PARENT="$(dirname "${REPO_ROOT}")"
    for ts_sib in fractal-intel-mcp fasb-cli fisb-cli fia-engine; do
      if [[ -d "${REPOS_PARENT}/${ts_sib}" ]]; then
        (cd "${REPOS_PARENT}/${ts_sib}" && bunx tsc --noEmit)
      fi
    done
    for py_sib in fia-fta-core fic-runtime-v2; do
      if [[ -d "${REPOS_PARENT}/${py_sib}/src" ]]; then
        python3 -m compileall -q "${REPOS_PARENT}/${py_sib}/src"
      fi
    done
    (cd "${REPO_ROOT}" && bun run testing/st/st1_watchdog_stream.ts)
    (cd "${REPO_ROOT}" && bun run testing/st/st2_brittle_census.ts)
    (cd "${REPO_ROOT}" && bun run testing/st/st3_semantic_arch_gate.ts)
    (cd "${REPO_ROOT}" && "${REPO_ROOT}/cli/fac-ctl" parity --fixtures "${REPO_ROOT}/fixtures/golden_24.json")
    fate static-preflight --repo "${REPO_ROOT}" --spec "${DEFAULT_SPEC}" --pbt-spec "${REPO_ROOT}/testing/pbt/fac_brain_core_invariants.pbt.ts" --out-dir "${RECEIPT_DIR}"
    python3 "${TOOLS}/goal_closure_ledger.py" run-test-census --repo "${REPO_ROOT}"
    ;;
  l5)
    CONV_ID="${2:?Pass conversation id as arg 2}"
    SPEC_FILE="${3:-${DEFAULT_SPEC}}"
    fate run --repo "${REPO_ROOT}" --spec "${SPEC_FILE}" --allow-network --primary-session-id "${CONV_ID}"
    ;;
  l6-theatricality|theatricality)
    SPEC_FILE="${2:-${DEFAULT_SPEC}}"
    shift
    if [[ $# -ge 1 ]]; then shift; fi
    fate check-theatricality --repo "${REPO_ROOT}" --spec "${SPEC_FILE}" --phase full --out "${THEATRICALITY_RECEIPT}" "$@"
    python3 "${TOOLS}/testing_lifecycle_ledger.py" stamp-theatricality-gate --ledger "${LEDGER}" --src "${REPO_ROOT}" --receipt "${THEATRICALITY_RECEIPT}" --summary "Two-key theatricality gate clean across full fractal-architecture-core repo"
    ;;
  l6-arg|anti-regression)
    BASE_REF="${2:-0be1d62}"
    fate check-regression --repo "${REPO_ROOT}" --base "${BASE_REF}" --blueprint "${REPO_ROOT}/testing/v22_forward_iteration_contract.json" --out "${ARG_RECEIPT}"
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
    python3 "${TOOLS}/hotseat_probe_runner.py" run --manifest "${REPO_ROOT}/testing/hotseat_manifest.json" --src "${REPO_ROOT}" --deploy-ts "${DEPLOY_TS}" --out "${HOTSEAT_RECEIPT}" "${EXTRA_ARGS[@]}"
    ;;
  verify-release-gate)
    python3 "${TOOLS}/testing_lifecycle_ledger.py" verify-release-gate --ledger "${LEDGER}" --src "${REPO_ROOT}" --require-theatricality
    ;;
  stamp-z2)
    DEPLOY_TS="${2:?Pass exact DEPLOY_TS epoch seconds as arg 2}"
    python3 "${TOOLS}/testing_lifecycle_ledger.py" stamp-phase-z2 --ledger "${LEDGER}" --src "${REPO_ROOT}" --deploy-ts "${DEPLOY_TS}" --hotseat-receipt "${HOTSEAT_RECEIPT}" --git-repo "${REPO_ROOT}" --allow-non-daemon --summary "CT v3.4 mechanical L7 hot-seat verified"
    python3 "${TOOLS}/testing_lifecycle_ledger.py" verify-goal-closure --ledger "${LEDGER}" --src "${REPO_ROOT}" --require-theatricality
    ;;
  *)
    echo "Usage: $0 {l0-l4|l5 <conv-id>|l6-theatricality [spec.md]|l6-arg [base-ref]|pre-deploy-snapshot|l7 <deploy-ts> [conv-id] [subagent-transcript] [subagent-id]|stamp-z2 <deploy-ts>}"
    exit 1
    ;;
esac
