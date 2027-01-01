"""End-to-end verification tests for FIC Runtime v2.1 (AFMC v2.1 compiled, Lock-1 plugin, zero-regex :8090 A/B)."""
from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import pytest

from fic_v2.ab_harness import (
    normalize_hydrogen_model,
    run_ab_suite,
)
from fic_v2.boot_injector import evaluate_hook, load_verified_conduit
from fic_v2.conduit_compiler import (
    DEFAULT_COMPILED_CONDUIT_PATH,
    DEFAULT_CONDUIT_SOURCE_PATH,
    DEFAULT_FIC_GRAPH_DIR,
    DEFAULT_MANIFEST_PATH,
    DEFAULT_PLUGIN_ASSETS_DIR,
    ConduitCompileError,
    compile_conduit,
    sha256_bytes,
    verify_manifest,
)

REPO_ROOT = Path(__file__).resolve().parent.parent
BOOT_INJECTOR = REPO_ROOT / "src" / "fic_v2" / "boot_injector.py"
PLUGIN_DIR = REPO_ROOT / "plugins" / "fic-boot-conduit"
PLUGIN_INJECTOR = PLUGIN_DIR / "scripts" / "boot_injector.py"
VALIDATE_PLUGIN_PY = Path(
    "$FRACTAL_HOME/tools/agy-container-test/validate_standalone_plugin.py"
)
JESL_CLI = (Path(os.environ.get("FRACTAL_PACKAGES_DIR", str(Path.home() / ".fractal-intelligence/packages"))) / "jesl-v3-kernel/cli/main.ts")
REPLAY_TRIAL0 = Path(
    "$FRACTAL_HOME/packages/afmc-v2/tests/fixtures/replay_afmc_trial0_vocab_bias.json"
)


def test_compiled_conduit_size_manifest_and_22_certified_cards(tmp_path: Path) -> None:
    raw = DEFAULT_COMPILED_CONDUIT_PATH.read_bytes()
    assert 0 < len(raw) <= 950, f"Compiled conduit exceeded 950 B cap: {len(raw)} B"
    overhead_pct = (len(raw) / 25000.0) * 100.0
    assert overhead_pct < 5.0

    manifest = verify_manifest(
        DEFAULT_CONDUIT_SOURCE_PATH,
        DEFAULT_MANIFEST_PATH,
        DEFAULT_FIC_GRAPH_DIR,
        compiled_path=DEFAULT_COMPILED_CONDUIT_PATH,
    )
    assert manifest["compiler"] == "afmc_v2.compiler.compile_file"
    assert manifest["byte_count"] == len(raw)
    assert manifest["conduit_sha256"] == sha256_bytes(raw)
    assert manifest["verified_card_count"] == 22
    assert manifest["approved_mailbox_card_count"] == 0
    assert manifest["total_anchored_count"] == 22
    for card in (*manifest["verified_cards"], *manifest["approved_mailbox_cards"]):
        assert Path(card["abs_path"]).is_file(), f"Missing card on disk: {card}"

    # Plugin assets must match repo conduits byte-for-byte (zero split-brain!).
    assert (DEFAULT_PLUGIN_ASSETS_DIR / "fic_l1_boot_conduit.compiled.txt").read_bytes() == raw
    assert (DEFAULT_PLUGIN_ASSETS_DIR / "fic_l1_conduit_manifest.json").read_bytes() == DEFAULT_MANIFEST_PATH.read_bytes()

    # Negative control: fabricated card stem fails closed via afmc-v2!
    src_text = DEFAULT_CONDUIT_SOURCE_PATH.read_text(encoding="utf-8")
    fake = tmp_path / "fake_ref.afmc"
    fake.write_text(
        src_text.replace(
            "fic-ep-03-goodhart-self-typed-float-lobotomy",
            "fic-ep-99-nonexistent-card-stem",
        ),
        encoding="utf-8",
    )
    with pytest.raises(ConduitCompileError) as exc_info:
        compile_conduit(fake, None, DEFAULT_FIC_GRAPH_DIR, compiled_out_path=None, plugin_assets_dir=None)
    assert exc_info.value.code == "FIC_CARD_NOT_FOUND"

    # Negative control: bloated compiled output > 950 B fails closed!
    bloated = tmp_path / "bloated.afmc"
    bloated.write_text(
        src_text.replace("CAP 950B", "CAP 950B").replace(
            'gates = "au_read_card|semantica_query_decisions|jesl-v3-kernel fta-eval -|fasb+fisb";',
            f'gates = "{"x" * 520}";',
        ),
        encoding="utf-8",
    )
    with pytest.raises(ConduitCompileError) as exc_b:
        compile_conduit(bloated, None, DEFAULT_FIC_GRAPH_DIR, compiled_out_path=None, plugin_assets_dir=None)
    assert exc_b.value.code in ("CONDUIT_TARGET_CAP_EXCEEDED", "CONDUIT_HARD_CAP_EXCEEDED")


def test_staged_lock1_plugin_isolation_and_foreign_cwd(tmp_path: Path) -> None:
    proc = subprocess.run(
        [
            sys.executable,
            str(VALIDATE_PLUGIN_PY),
            "--plugin-dir",
            str(PLUGIN_DIR),
            "--plugin-name",
            "fic-boot-conduit",
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, f"validate_standalone_plugin failed: {proc.stdout}\n{proc.stderr}"
    val_json = json.loads(proc.stdout)
    assert val_json["ok"] is True
    assert val_json["errors"] == []

    # Repo injector and staged Lock-1 plugin injector must remain byte-identical.
    assert PLUGIN_INJECTOR.read_bytes() == BOOT_INJECTOR.read_bytes()

    # Verify staged plugin executes cleanly from foreign cwd=/tmp (and skips repeat/subagent).
    state_dir = tmp_path / "plugin_state"
    env = dict(os.environ)
    env["FIC_BOOT_STATE_DIR"] = str(state_dir)
    env.pop("AGY_DISABLE_HOOKS", None)

    payload = json.dumps({"conversationId": "plugin-primary-001", "hookEventName": "SessionStart"})
    t0 = time.perf_counter()
    res = subprocess.run(
        [sys.executable, str(PLUGIN_INJECTOR)],
        input=payload,
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    assert elapsed_ms < 200.0, f"Plugin hook too slow: {elapsed_ms:.1f}ms"
    out = json.loads(res.stdout)
    assert list(out.keys()) == ["injectSteps"]
    assert out["injectSteps"] == [
        {"systemMessage": {"systemMessage": DEFAULT_COMPILED_CONDUIT_PATH.read_text(encoding="utf-8")}}
    ]

    # Second run dedupes cleanly (strict protojson empty object)
    res2 = subprocess.run(
        [sys.executable, str(PLUGIN_INJECTOR)],
        input=payload,
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    assert json.loads(res2.stdout) == {}


def test_staged_skills_size_and_host_parity() -> None:
    skills = [
        REPO_ROOT / "skills" / "afmc-v2-compiler" / "SKILL.md",
        REPO_ROOT / "skills" / "fia-tensor-kernel" / "SKILL.md",
    ]
    for skill_path in skills:
        assert skill_path.is_file()
        raw = skill_path.read_bytes()
        assert 0 < len(raw) <= 1200, f"{skill_path} exceeded 1,200 B: {len(raw)} B"
        txt = raw.decode("utf-8")
        assert txt.startswith("---\nname:")
        host_skill = Path.home() / ".gemini" / "config" / "skills" / skill_path.parent.name / "SKILL.md"
        if host_skill.exists():
            assert host_skill.read_bytes() == raw, f"Deployed skill drifted from repo source: {host_skill}"


def test_boot_injector_foreign_cwd_subagent_and_dedupe(tmp_path: Path) -> None:
    state_dir = tmp_path / "boot_state"
    env = dict(os.environ)
    env["FIC_BOOT_STATE_DIR"] = str(state_dir)
    env.pop("AGY_DISABLE_HOOKS", None)

    payload_primary = json.dumps(
        {"conversationId": "conv-primary-001", "hookEventName": "SessionStart"}
    )
    res = subprocess.run(
        [sys.executable, str(BOOT_INJECTOR)],
        input=payload_primary,
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    assert len(res.stdout.encode("utf-8")) < 1024
    out = json.loads(res.stdout)
    assert list(out.keys()) == ["injectSteps"]
    assert out["injectSteps"] == [
        {"systemMessage": {"systemMessage": DEFAULT_COMPILED_CONDUIT_PATH.read_text(encoding="utf-8")}}
    ]

    # Repeat suppressed (strict protojson empty object)
    res_repeat = subprocess.run(
        [sys.executable, str(BOOT_INJECTOR)],
        input=payload_primary,
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    assert json.loads(res_repeat.stdout) == {}

    # Subagents skipped
    for case in (
        {"conversationId": "conv-sub-1", "parentConversationId": "conv-primary-001"},
        {"conversationId": "conv-sub-2", "isSubagent": True},
        {"conversationId": "conv-sub-3", "transcriptPath": "/tmp/sessions/main/subagents/worker-1.jsonl"},
    ):
        sub_res = subprocess.run(
            [sys.executable, str(BOOT_INJECTOR)],
            input=json.dumps(case),
            cwd="/tmp",
            env=env,
            capture_output=True,
            text=True,
            timeout=5,
            check=True,
        )
        assert json.loads(sub_res.stdout) == {}

    # Turn-1 USER_INPUT mentioning [FIC-V2-L1 must NOT suppress SessionStart injection (real Antigravity ordering)
    tfile_user = tmp_path / "transcript_user_only.jsonl"
    tfile_user.write_text(
        json.dumps({"step_index": 0, "source": "USER_EXPLICIT", "type": "USER_INPUT", "content": "Check [FIC-V2-L1|AFMC2.1|CAP=950B]"}) + "\n",
        encoding="utf-8",
    )
    res_user = subprocess.run(
        [sys.executable, str(BOOT_INJECTOR)],
        input=json.dumps({"conversationId": "conv-user-mention-t1", "transcriptPath": str(tfile_user)}),
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    out_user = json.loads(res_user.stdout)
    assert list(out_user.keys()) == ["injectSteps"]

    # Existing SYSTEM_MESSAGE transcript marker skips injection
    tfile = tmp_path / "transcript.jsonl"
    tfile.write_text('{"source":"SYSTEM","type":"SYSTEM_MESSAGE","text":"[FIC-V2-L1|AFMC2.1|CAP=950B]"}\n', encoding="utf-8")
    res_t = subprocess.run(
        [sys.executable, str(BOOT_INJECTOR)],
        input=json.dumps({"conversationId": "conv-new-t", "transcriptPath": str(tfile)}),
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    assert json.loads(res_t.stdout) == {}


def test_ab_harness_model_ban_and_zero_regex_8090_scorer() -> None:
    from afmc_v2.semantic_judge import load_coding_benchmark_tasks, score_semantic_diagnosis
    from fic_v2.ab_harness import DEFAULT_LIGHT_MODEL, _resolve_dynamic_light_model

    assert DEFAULT_LIGHT_MODEL == _resolve_dynamic_light_model("medium")
    assert normalize_hydrogen_model("flash") == DEFAULT_LIGHT_MODEL
    assert normalize_hydrogen_model("light") == DEFAULT_LIGHT_MODEL
    for banned in (
        "flash_lite",
        "flash-lite",
        "gemini-2.5-flash",
        "gemini-3.5-pro",
        "gemini-1.5-pro",
        "gemini-3-pro-preview",
        "gemini-3-flash",
        "gemini-2-pro",
        "gemini-1-pro",
    ):
        with pytest.raises(ValueError, match="BANNED_MODEL_TIER_REFUSED"):
            normalize_hydrogen_model(banned)

    assert len(load_coding_benchmark_tasks()) == 6
    replay = json.loads(REPLAY_TRIAL0.read_text(encoding="utf-8"))
    judged = score_semantic_diagnosis(
        task_prompt=replay["task_prompt"],
        rubric=replay["rubric"],
        response_text=replay["response_text"],
    )
    assert judged["judge_backend"] == "gemini-decisions"
    assert judged["semantic_score"] >= 0.85

    # BUG-0002 regression: real subprocess with closed pipes must record close/read warnings in close_errors (zero synthetic mock classes).
    from fic_v2.ab_harness import ColdLightAcpSession

    real_proc = subprocess.Popen(
        [sys.executable, "-c", "import sys; sys.exit(0)"],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    real_proc.wait(timeout=5)
    assert real_proc.stdout is not None and real_proc.stderr is not None
    real_proc.stdout.close()
    real_proc.stderr.close()
    real_sess = object.__new__(ColdLightAcpSession)
    real_sess._proc = real_proc
    real_sess._closed = True
    real_sess.close_errors = []
    real_sess._stderr_chunks = []
    real_sess._read_stderr_loop()
    real_sess._read_stdout_loop()
    assert any(msg.startswith("ACP_STDERR_READ_CLOSE_WARN:") for msg in real_sess.close_errors)
    assert any(msg.startswith("ACP_STDOUT_ERROR:") for msg in real_sess.close_errors)


def test_jesl_v3_fta_eval_composite_gate(tmp_path: Path) -> None:
    assert JESL_CLI.is_file(), f"Missing jesl-v3-kernel CLI at {JESL_CLI}"

    # Verify live cold dynamic light-tier coding A/B pair (1 task x 2 arms, no duplicate fasb inside pytest).
    ab_receipt_path = tmp_path / "ab_live_receipt.json"
    ab_res = run_ab_suite(
        task_ids=["fix_cwd_hook_leak"],
        run_fasb=False,
        concurrency=2,
        out_path=ab_receipt_path,
    )
    assert ab_res["total_live_trials"] == 2
    assert ab_res["unique_sessions"] == 2
    for trial in ab_res["trials"]:
        assert trial["session_id"]
        assert trial["elapsed_ms"] > 0
        assert len(trial["raw_response_sha256"]) == 64
        assert trial["judge_backend"] == "gemini-decisions"
        assert "fasb_exit_code" in trial
        assert "fasb_status" in trial
        assert "fasb_hard_vetoes" in trial
        assert "fasb_stdout_tail" in trial
        assert "fasb_stderr_tail" in trial
        assert "close_errors" in trial
        assert isinstance(trial["close_errors"], list)

    conduit_bytes = DEFAULT_COMPILED_CONDUIT_PATH.stat().st_size
    overhead_pct = round((conduit_bytes / 25000.0) * 100.0, 3)
    assert overhead_pct < 5.0

    fta_state_dir = tmp_path / "fta_hook_state"
    hook_env = dict(os.environ)
    hook_env["FIC_BOOT_STATE_DIR"] = str(fta_state_dir)
    hook_env["AGY_DISABLE_HOOKS"] = "0"
    hook_proc = subprocess.run(
        [sys.executable, str(PLUGIN_INJECTOR)],
        input=json.dumps({"conversationId": "fta-eval-probe", "hookEventName": "SessionStart"}),
        cwd="/tmp",
        env=hook_env,
        capture_output=True,
        text=True,
        timeout=10,
        check=False,
    )
    assert hook_proc.returncode == 0, hook_proc.stderr
    hook_out = json.loads(hook_proc.stdout)
    assert list(hook_out.keys()) == ["injectSteps"]

    spec = {
        "anchor": {
            "kind": "composite",
            "id": "fic-v2.1-runtime-gate",
            "anchors": [
                {
                    "kind": "stdout",
                    "id": "boot-injector-foreign-cwd",
                    "exitCode": hook_proc.returncode,
                    "stdout": hook_proc.stdout,
                    "stderr": hook_proc.stderr,
                    "requiredSubstrings": ["injectSteps", "systemMessage", "[FIC-V2-L1|AFMC2.1|CAP=950B]"],
                    "forbiddenSubstrings": ["additionalContext", '"decision"', "FIC_BOOT_"],
                },
                {
                    "kind": "sqlite_outcome",
                    "id": "lock18-and-live-outcomes",
                    "outcomeCounters": {
                        "verified_cards": 22,
                        "live_acp_trials": ab_res["total_live_trials"],
                    },
                    "requiredMinimums": {
                        "verified_cards": 22,
                        "live_acp_trials": 2,
                    },
                    "transcriptOverheadPct": overhead_pct,
                    "maxTranscriptOverheadPct": 5.0,
                    "existenceOnlyAssertion": False,
                },
                {
                    "kind": "afmc",
                    "id": "ab-harness-anti-theater",
                    "sourcePath": str(REPO_ROOT / "src" / "fic_v2" / "ab_harness.py"),
                    "receiptJson": {
                        "acp_receipt": str(ab_receipt_path),
                        "llm_trials": ab_res["total_live_trials"],
                        "verify_external": True,
                    },
                    "requireExternalLinksVerified": True,
                },
            ],
        }
    }

    proc = subprocess.run(
        ["bun", str(JESL_CLI), "fta-eval", "-"],
        input=json.dumps(spec),
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        timeout=30,
    )
    assert proc.returncode == 0, f"fta-eval failed: stdout={proc.stdout}\nstderr={proc.stderr}"
    fta_out = json.loads(proc.stdout)
    assert fta_out["ok"] is True
    assert fta_out["action"] == "ALLOW"
    assert fta_out["proofClass"] == "RUNTIME_PROVEN"
    assert fta_out["hardVetoes"] == []


def test_boot_injector_fails_closed_on_missing_or_mismatched_manifest(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setenv("FIC_BOOT_STATE_DIR", str(tmp_path / "state"))
    monkeypatch.delenv("AGY_DISABLE_HOOKS", raising=False)
    monkeypatch.delenv("FIC_DISABLE_INJECTOR", raising=False)

    missing_manifest = tmp_path / "does_not_exist.json"
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, missing_manifest) is None

    base_manifest = json.loads(DEFAULT_MANIFEST_PATH.read_text(encoding="utf-8"))
    no_sha_manifest = tmp_path / "no_sha.json"
    no_sha_data = dict(base_manifest)
    no_sha_data.pop("conduit_sha256", None)
    no_sha_manifest.write_text(json.dumps(no_sha_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, no_sha_manifest) is None

    bad_sha_manifest = tmp_path / "bad_sha.json"
    bad_sha_data = dict(base_manifest)
    bad_sha_data["conduit_sha256"] = "0" * 64
    bad_sha_manifest.write_text(json.dumps(bad_sha_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, bad_sha_manifest) is None

    # Tampered verified_card_count or approved_mailbox_cards fails closed in both verify_manifest and load_verified_conduit
    bad_card_sha_manifest = tmp_path / "bad_card_sha.json"
    bad_card_sha_data = json.loads(json.dumps(base_manifest))
    bad_card_sha_data["verified_cards"][0]["sha256"] = "0" * 64
    bad_card_sha_manifest.write_text(json.dumps(bad_card_sha_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, bad_card_sha_manifest) is None

    # Unreachable disk card path without a valid FIC_GRAPH_DIR fallback must fail closed (zero fail-open bypass).
    monkeypatch.delenv("FIC_GRAPH_DIR", raising=False)
    missing_card_manifest = tmp_path / "missing_card_path.json"
    missing_card_data = json.loads(json.dumps(base_manifest))
    missing_card_data["verified_cards"][0]["abs_path"] = str(tmp_path / "nonexistent_card.md")
    missing_card_manifest.write_text(json.dumps(missing_card_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, missing_card_manifest) is None

    bad_schema_manifest = tmp_path / "bad_schema.json"
    bad_schema_data = dict(base_manifest)
    bad_schema_data["schema"] = "forged-schema"
    bad_schema_manifest.write_text(json.dumps(bad_schema_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, bad_schema_manifest) is None

    stripped_manifest = tmp_path / "stripped_cards.json"
    stripped_data = dict(base_manifest)
    stripped_data["verified_cards"] = base_manifest["verified_cards"][:-1]
    stripped_manifest.write_text(json.dumps(stripped_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, stripped_manifest) is None
    with pytest.raises(ConduitCompileError) as exc_info:
        verify_manifest(
            DEFAULT_CONDUIT_SOURCE_PATH,
            stripped_manifest,
            DEFAULT_FIC_GRAPH_DIR,
            compiled_path=DEFAULT_COMPILED_CONDUIT_PATH,
        )
    assert exc_info.value.code == "MANIFEST_CARD_INVENTORY_MISMATCH"

    # Tampered approved_mailbox_card_count or missing total_anchored_count also fails closed
    bad_app_manifest = tmp_path / "bad_approved.json"
    bad_app_data = dict(base_manifest)
    bad_app_data["approved_mailbox_card_count"] = 1
    bad_app_manifest.write_text(json.dumps(bad_app_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, bad_app_manifest) is None
    with pytest.raises(ConduitCompileError) as exc_app:
        verify_manifest(
            DEFAULT_CONDUIT_SOURCE_PATH,
            bad_app_manifest,
            DEFAULT_FIC_GRAPH_DIR,
            compiled_path=DEFAULT_COMPILED_CONDUIT_PATH,
        )
    assert exc_app.value.code == "MANIFEST_CARD_INVENTORY_MISMATCH"

    missing_total_manifest = tmp_path / "missing_total.json"
    missing_total_data = dict(base_manifest)
    missing_total_data.pop("total_anchored_count", None)
    missing_total_manifest.write_text(json.dumps(missing_total_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, missing_total_manifest) is None

    # Tampered target_cap_bytes (1024 instead of 950) must fail closed in verify_manifest.
    tampered_cap_manifest = tmp_path / "tampered_cap.json"
    tampered_cap_data = dict(base_manifest)
    tampered_cap_data["target_cap_bytes"] = 1024
    tampered_cap_manifest.write_text(json.dumps(tampered_cap_data), encoding="utf-8")
    with pytest.raises(ConduitCompileError) as exc_cap:
        verify_manifest(
            DEFAULT_CONDUIT_SOURCE_PATH,
            tampered_cap_manifest,
            DEFAULT_FIC_GRAPH_DIR,
            compiled_path=DEFAULT_COMPILED_CONDUIT_PATH,
        )
    assert exc_cap.value.code == "MANIFEST_CAP_MISMATCH"

    # Uppercase conduit_sha256 must fail closed (lowercase 64-hex only).
    upper_sha_manifest = tmp_path / "upper_sha.json"
    upper_sha_data = dict(base_manifest)
    upper_sha_data["conduit_sha256"] = base_manifest["conduit_sha256"].upper()
    upper_sha_manifest.write_text(json.dumps(upper_sha_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, upper_sha_manifest) is None

    # Wrong schema / compiler must fail closed in verify_manifest.
    bad_schema_manifest = tmp_path / "bad_schema.json"
    bad_schema_data = dict(base_manifest)
    bad_schema_data["schema"] = "foreign-manifest"
    bad_schema_manifest.write_text(json.dumps(bad_schema_data), encoding="utf-8")
    with pytest.raises(ConduitCompileError) as exc_schema:
        verify_manifest(
            DEFAULT_CONDUIT_SOURCE_PATH,
            bad_schema_manifest,
            DEFAULT_FIC_GRAPH_DIR,
            compiled_path=DEFAULT_COMPILED_CONDUIT_PATH,
        )
    assert exc_schema.value.code == "MANIFEST_SCHEMA_MISMATCH"

    # Non-UTF-8 corrupt manifest must fail closed with None (never uncaught UnicodeDecodeError)
    bad_utf8_manifest = tmp_path / "bad_utf8.json"
    bad_utf8_manifest.write_bytes(b"\xff\xfe\x80not-utf8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, bad_utf8_manifest) is None

    # Non-bricking fail-closed >1024 B payload: emits FIC_BOOT_CONDUIT_SIZE_INVALID and withholds injectSteps.
    oversized = tmp_path / "oversized.txt"
    oversized.write_text("[FIC-V2-L1|" + ("x" * 1025), encoding="utf-8")
    capsys.readouterr()
    res_oversized = evaluate_hook(
        {"conversationId": "conv-oversized", "hookEventName": "SessionStart"},
        conduit_path=oversized,
        manifest_path=DEFAULT_MANIFEST_PATH,
    )
    assert res_oversized == {}
    assert "injectSteps" not in res_oversized
    assert "FIC_BOOT_CONDUIT_SIZE_INVALID" in capsys.readouterr().err

    # K-02 regression: malformed / non-dict stdin JSON emits FIC_BOOT_INVALID_STDIN_JSON and withholds injectSteps.
    for bad_stdin in ("{bad json", "[]", '"str"', "123"):
        bad_res = subprocess.run(
            [sys.executable, str(BOOT_INJECTOR)],
            input=bad_stdin,
            cwd="/tmp",
            env={"PATH": os.environ.get("PATH", ""), "FIC_BOOT_STATE_DIR": str(tmp_path / "k02_state")},
            capture_output=True,
            text=True,
            timeout=5,
            check=True,
        )
        assert json.loads(bad_res.stdout) == {}
        assert "FIC_BOOT_INVALID_STDIN_JSON" in bad_res.stderr

    # Unwritable state dir fails closed
    blocked_state = tmp_path / "not_a_dir"
    blocked_state.write_text("file-blocking-mkdir", encoding="utf-8")
    monkeypatch.setenv("FIC_BOOT_STATE_DIR", str(blocked_state))
    res_unwritable = evaluate_hook(
        {"conversationId": "conv-unwritable-state", "hookEventName": "SessionStart"},
        conduit_path=DEFAULT_COMPILED_CONDUIT_PATH,
        manifest_path=DEFAULT_MANIFEST_PATH,
    )
    assert res_unwritable == {}
    assert "injectSteps" not in res_unwritable
    assert hashlib.sha256(DEFAULT_COMPILED_CONDUIT_PATH.read_bytes()).hexdigest() == base_manifest["conduit_sha256"]
