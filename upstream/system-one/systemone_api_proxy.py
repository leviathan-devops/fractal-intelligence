#!/usr/bin/env python3
"""Antigravity AGI — System One Paragon Decisions API Proxy (127.0.0.1:8090).

Zero external pip dependencies (100% Python 3.10+ stdlib).
Drop-in wire-compatible System One engine for `127.0.0.1:8090`:
  - GET  /health
  - POST /v1/systemone   (application/json OR multipart/form-data with PNG/JPG images)
  - POST /v1/extract     (Cloudflare Clairic `@cf/cloudflare/clairic` structured extraction)

Strictly for headless System One decision & extraction kernels (ZERO output-token prose):
  1. gemini-decisions      (DEFAULT) — Google Gemini Decisions API
     (`POST https://generativelanguage.googleapis.com/v1beta/decisions`, model `gemini-decision-2`,
     256K ctx, 1,000 q/call, $0.10/1M input / $0 output, 0 VRAM; uses monthly Gemini API credits via
     `~/.config/systemone/gemini.env` or `GEMINI_API_KEY`; optional cold-standby local GPU `imajev-4b` via `gpu-switch local-imajev`)
  2. cloudflare-clef       (alias: `cloudflare-workers-ai`) — Cloudflare Workers AI System One
     (`POST .../accounts/{CF_ACCOUNT_ID}/ai/run/@cf/cloudflare/clef-2`, plus `clef`/`clef-flash`/`clef-omni`, `typesafe/jev`, and `@cf/cloudflare/clairic` via `/v1/extract`)
  3. typesafe-jev          — Direct TypeSafe AI System One API
     (`POST https://api.typesafe.ai/v1/systemone`, model `jev-latest`, `TYPESAFE_API_KEY`)
  4. deepseek-decisions    — DeepSeek fast structured JSON classifier (`DEEPSEEK_API_KEY`)
  5. openrouter-sys1       — OpenRouter fast non-banned small classifiers (`OPENROUTER_API_KEY`)
  6. deterministic-test    — Zero-network calibrated test backend strictly for offline CI/sandbox smoke

HARD POLICY: Claude / Anthropic models and vendors are permanently banned (`SYSTEMONE_CLAUDE_BANNED`, HTTP 403).
"""
from __future__ import annotations

import argparse
import base64
from datetime import datetime, timezone
import email.parser
import email.policy
import hashlib
import hmac
import http.client
import http.server
import json
import math
import os
import queue
import re
import select
import signal
import socket
import ssl
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import OrderedDict, deque
from pathlib import Path
from typing import Any

API_VERSION = "2.0"
DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 8090
STATE_CHAR_CLAMP = int(os.environ.get("SYSTEMONE_STATE_CHAR_CLAMP", "800000"))
CACHE_MAX = 512
CACHE_TTL_SEC = 300.0
UPSTREAM_TIMEOUT_SEC = 5.5
MIN_REQUEST_TIMEOUT_SEC = 0.2
DEFAULT_CB_FAILURE_THRESHOLD = 5
DEFAULT_CB_COOLDOWN_SEC = 15.0
GD2_USD_PER_MILLION_INPUT = 0.10
DEFAULT_SEALED_ENV_PATH = Path.home() / ".config" / "systemone" / "gemini.env"
DEFAULT_USAGE_STATE_PATH = Path.home() / ".gemini" / "config" / "state" / "systemone_gd2_usage.json"
DEFAULT_GEMINI_DECISIONS_URL = "https://generativelanguage.googleapis.com/v1beta/decisions"
DATA_URI_IMAGE_RE = re.compile(r"data:(image/[\w.+-]+)(?:;[^,;=\s]+=[^,;\s]+)*;base64,([A-Za-z0-9+/=]+)", re.I)
DATA_URI_AUDIO_RE = re.compile(r"data:(audio/[\w.+-]+)(?:;[^,;=\s]+=[^,;\s]+)*;base64,([A-Za-z0-9+/=]+)", re.I)

BANNED_VENDOR_RE = re.compile(r"(?:claude|anthropic)", re.I)

BACKEND_ALIASES = {
    "cloudflare-workers-ai": "cloudflare-clef",
    "cloudflare": "cloudflare-clef",
    "clef": "cloudflare-clef",
    "gemini": "gemini-decisions",
    "gd2": "gemini-decisions",
    "typesafe": "typesafe-jev",
    "jev": "typesafe-jev",
}

DEFAULT_MODELS = {
    "gemini-decisions": "gemini-decision-2",
    "cloudflare-clef": "@cf/cloudflare/clef-2",
    "cloudflare-workers-ai": "@cf/cloudflare/clef-2",
    "typesafe-jev": "jev-latest",
    "deepseek-decisions": "deepseek-chat",
    "openrouter-sys1": "deepseek/deepseek-chat",
    "deterministic-test": "deterministic-sys1-v1",
}

DEFAULT_CLAIRIC_MODEL = "@cf/cloudflare/clairic"

DECISION_SYSTEM_PROMPT = (
    "You are a calibrated System One binary/choice/score decision classifier for an automated software-engineering "
    "enforcement kernel. Evaluate ONLY the facts explicitly present in STATE against each numbered question.\n"
    "Rules:\n"
    "1. Respond with STRICT valid JSON ONLY (no markdown fences, no commentary).\n"
    "2. Output object shape: {\"answers\": {\"<qid>\": ...}} containing EVERY requested question id.\n"
    "3. For type='noul' questions, return:\n"
    "   {\"noul\": <float 0..1>, \"probabilities\": {\"true\": <float>, \"false\": <float>, \"unknown\": <float>}, "
    "\"unknown_probability\": <float 0..1>, \"abstained\": <bool>}\n"
    "   where true + false + unknown == 1.0 and noul == true. Set unknown_probability >= 0.5 and abstained=true "
    "   ONLY when STATE genuinely lacks information to decide.\n"
    "4. For type='choice' questions, pick strictly from the allowed 'choices' array and return:\n"
    "   {\"choice\": \"<allowed_label>\", \"probabilities\": {\"<label>\": <float 0..1>, ...}}.\n"
    "5. For type='score' questions, return {\"score\": <float>, \"probabilities\": {\"<level>\": <float 0..1>, ...}}.\n"
    "6. Be conservative on enforcement triggers: only assign high p_true (>= 0.8) when clear evidence exists in STATE."
)


def canonical_backend(name: str) -> str:
    raw = (name or "gemini-decisions").strip().lower()
    return BACKEND_ALIASES.get(raw, raw)


def _load_env_file(path: Path) -> dict[str, str]:
    out: dict[str, str] = {}
    if not path.is_file():
        return out
    try:
        for raw in path.read_text(encoding="utf-8").splitlines():
            ln = raw.strip()
            if not ln or ln.startswith("#") or "=" not in ln:
                continue
            k, v = ln.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k:
                out[k] = v
    except OSError as exc:
        sys.stderr.write(f"[systemone] env_file_read_error path={path}: {exc}\n")
    return out


def _parse_model_aliases(raw: Any) -> dict[str, str]:
    """Parse explicit model aliases from dict, JSON string, or comma-separated `alias=target` string."""
    out: dict[str, str] = {}
    if isinstance(raw, dict):
        for k, v in raw.items():
            ks, vs = str(k or "").strip().lower(), str(v or "").strip()
            if ks and vs:
                out[ks] = vs
        return out
    text = str(raw or "").strip()
    if not text:
        return out
    if text.startswith("{"):
        try:
            parsed = json.loads(text)
            if isinstance(parsed, dict):
                return _parse_model_aliases(parsed)
        except json.JSONDecodeError as exc:
            sys.stderr.write(f"[systemone] invalid SYSTEMONE_MODEL_ALIASES JSON: {exc}\n")
            return out
    for part in text.split(","):
        item = part.strip()
        if "=" not in item:
            continue
        k, v = item.split("=", 1)
        ks, vs = k.strip().lower(), v.strip()
        if ks and vs:
            out[ks] = vs
    return out


def _parse_allowed_models(raw: Any) -> list[str]:
    if isinstance(raw, (list, tuple, set)):
        return [str(x).strip() for x in raw if str(x or "").strip()]
    text = str(raw or "").strip()
    if not text:
        return []
    if text.startswith("["):
        try:
            parsed = json.loads(text)
            if isinstance(parsed, list):
                return _parse_allowed_models(parsed)
        except json.JSONDecodeError as exc:
            sys.stderr.write(f"[systemone] invalid SYSTEMONE_ALLOWED_MODELS JSON: {exc}\n")
            return []
    return [part.strip() for part in text.split(",") if part.strip()]


def load_runtime_config() -> dict[str, Any]:
    agi_home = Path(os.environ.get("AGY_AGI_HOME", str(Path.home() / ".antigravity-agi"))).expanduser()
    cfg_path = agi_home / "config.json"
    sec_path = agi_home / "secrets.env"
    sealed_path = Path(os.environ.get("SYSTEMONE_ENV_FILE", str(DEFAULT_SEALED_ENV_PATH))).expanduser()
    file_cfg: dict[str, Any] = {}
    if cfg_path.is_file():
        try:
            file_cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
        except Exception as exc:
            sys.stderr.write(f"[systemone] config_parse_error path={cfg_path}: {exc}\n")
            file_cfg = {}
    sealed_secrets = _load_env_file(sealed_path)
    secrets = _load_env_file(sec_path)

    def _get_secret(*keys: str) -> str:
        for k in keys:
            v = (os.environ.get(k) or sealed_secrets.get(k) or secrets.get(k) or "").strip()
            if v:
                return v
        return ""

    s1 = file_cfg.get("systemone") if isinstance(file_cfg.get("systemone"), dict) else {}
    raw_backend = (os.environ.get("SYSTEMONE_BACKEND") or sealed_secrets.get("SYSTEMONE_BACKEND") or s1.get("backend") or "gemini-decisions").strip().lower()
    backend = canonical_backend(raw_backend)
    model = (os.environ.get("SYSTEMONE_MODEL") or sealed_secrets.get("SYSTEMONE_MODEL") or s1.get("model") or DEFAULT_MODELS.get(backend, "gemini-decision-2")).strip()
    extract_model = (os.environ.get("SYSTEMONE_EXTRACT_MODEL") or s1.get("extract_model") or DEFAULT_CLAIRIC_MODEL).strip()
    host = (os.environ.get("SYSTEMONE_HOST") or s1.get("host") or DEFAULT_HOST).strip()
    port = int(os.environ.get("SYSTEMONE_PORT") or s1.get("port") or DEFAULT_PORT)
    raw_aliases = os.environ.get("SYSTEMONE_MODEL_ALIASES") or sealed_secrets.get("SYSTEMONE_MODEL_ALIASES") or s1.get("model_aliases") or {}
    raw_allowed = os.environ.get("SYSTEMONE_ALLOWED_MODELS") or sealed_secrets.get("SYSTEMONE_ALLOWED_MODELS") or s1.get("allowed_models") or []

    return {
        "backend": backend,
        "model": model,
        "extract_model": extract_model,
        "allowed_models": _parse_allowed_models(raw_allowed),
        "model_aliases": _parse_model_aliases(raw_aliases),
        "host": host,
        "port": port,
        "auth_token": _get_secret("SYSTEMONE_AUTH_TOKEN", "SYSTEMONE_BEARER_TOKEN"),
        "gemini_api_key": _get_secret("SYSTEMONE_GEMINI_API_KEY", "GEMINI_API_KEY", "GOOGLE_API_KEY"),
        "gemini_decisions_url": (
            os.environ.get("SYSTEMONE_GEMINI_DECISIONS_URL")
            or sealed_secrets.get("SYSTEMONE_GEMINI_DECISIONS_URL")
            or s1.get("gemini_decisions_url")
            or DEFAULT_GEMINI_DECISIONS_URL
        ).strip(),
        "cf_account_id": _get_secret("CF_ACCOUNT_ID", "CLOUDFLARE_ACCOUNT_ID"),
        "cf_api_token": _get_secret("CF_API_TOKEN", "CLOUDFLARE_API_TOKEN"),
        "typesafe_api_key": _get_secret("TYPESAFE_API_KEY"),
        "deepseek_api_key": _get_secret("DEEPSEEK_API_KEY"),
        "openrouter_api_key": _get_secret("OPENROUTER_API_KEY"),
        "timeout_sec": float(os.environ.get("SYSTEMONE_TIMEOUT_SEC") or s1.get("timeout_sec") or UPSTREAM_TIMEOUT_SEC),
        "cb_failure_threshold": int(os.environ.get("SYSTEMONE_CB_THRESHOLD") or s1.get("cb_failure_threshold") or DEFAULT_CB_FAILURE_THRESHOLD),
        "cb_cooldown_sec": float(os.environ.get("SYSTEMONE_CB_COOLDOWN_SEC") or s1.get("cb_cooldown_sec") or DEFAULT_CB_COOLDOWN_SEC),
        "daily_budget_usd": float(os.environ.get("SYSTEMONE_DAILY_BUDGET_USD") or sealed_secrets.get("SYSTEMONE_DAILY_BUDGET_USD") or "4.0"),
        "monthly_budget_usd": float(os.environ.get("SYSTEMONE_MONTHLY_BUDGET_USD") or sealed_secrets.get("SYSTEMONE_MONTHLY_BUDGET_USD") or "40.0"),
        "usage_state_path": str(os.environ.get("SYSTEMONE_USAGE_STATE_PATH") or DEFAULT_USAGE_STATE_PATH),
    }


def check_banned_vendor(backend: str, model: str, req_model: str = "") -> str | None:
    for label, val in (("backend", backend), ("model", model), ("request.model", req_model)):
        if val and BANNED_VENDOR_RE.search(val):
            return f"SYSTEMONE_CLAUDE_BANNED: prohibited vendor/model in {label} ({val!r})."
    return None


def resolve_requested_model(
    cfg: dict[str, Any],
    req_model: str,
    *,
    route: str = "/v1/systemone",
) -> tuple[str, str | None, dict[str, Any] | None]:
    """Validate requested model against active backend/configured model and explicit aliases.

    Returns `(effective_model, aliased_from, error_payload)`.
    Unaliased stale models (e.g. `jev`, `canon-gguf`) are rejected fail-closed with HTTP 400
    instead of being silently ignored.
    """
    backend = canonical_backend(str(cfg.get("backend") or "gemini-decisions"))
    if route == "/v1/extract":
        default_model = str(cfg.get("extract_model") or DEFAULT_CLAIRIC_MODEL).strip()
    else:
        default_model = str(cfg.get("model") or DEFAULT_MODELS.get(backend, "gemini-decision-2")).strip()

    req_clean = (req_model or "").strip()
    if not req_clean:
        return default_model, None, None

    aliases = _parse_model_aliases(cfg.get("model_aliases"))
    extra_allowed = _parse_allowed_models(cfg.get("allowed_models"))
    allowed_list: list[str] = []
    for cand in [default_model, *extra_allowed]:
        if cand and cand not in allowed_list:
            allowed_list.append(cand)
    allowed_lookup = {m.lower(): m for m in allowed_list}

    req_low = req_clean.lower()
    if req_low in aliases:
        target = aliases[req_low]
        return target, req_clean, None
    if req_low in allowed_lookup:
        return allowed_lookup[req_low], None, None

    err = {
        "ok": False,
        "api_version": API_VERSION,
        "code": "SYSTEMONE_MODEL_MISMATCH",
        "error": "MODEL_MISMATCH",
        "backend": backend,
        "requested_model": req_clean,
        "effective_model": default_model,
        "allowed_models": allowed_list,
        "detail": (
            f"Requested model {req_clean!r} is not configured for active backend {backend!r} "
            f"(effective model: {default_model!r}). Configure explicit SYSTEMONE_MODEL_ALIASES "
            f"only if legacy model aliasing is intentional."
        ),
    }
    return default_model, None, err


def is_authorized_request(headers: Any, expected_token: str) -> bool:
    """Opt-in constant-time loopback Bearer token guard."""
    token = (expected_token or "").strip()
    if not token:
        return True
    auth_hdr = str(headers.get("Authorization") or "").strip()
    provided = ""
    if auth_hdr.lower().startswith("bearer "):
        provided = auth_hdr[7:].strip()
    if not provided:
        provided = str(headers.get("X-SystemOne-Token") or "").strip()
    if not provided:
        return False
    return hmac.compare_digest(provided.encode("utf-8"), token.encode("utf-8"))


def _clamp01(v: Any, default: float = 0.0) -> float:
    try:
        f = float(v)
    except (TypeError, ValueError):
        return default
    if not math.isfinite(f):
        return default
    return max(0.0, min(1.0, f))


def _parse_finite_prob(v: Any) -> float | None:
    if v is None or isinstance(v, bool):
        return None
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(f):
        return None
    return max(0.0, min(1.0, f))


def _stringify_value(val: Any) -> str:
    if val is None:
        return ""
    if isinstance(val, str):
        return val
    if isinstance(val, (dict, list)):
        return json.dumps(val, ensure_ascii=False)
    return str(val)


def _question_text(qspec: dict[str, Any]) -> str:
    raw = qspec.get("instructions")
    if raw is None or raw == "":
        raw = qspec.get("question")
    return _stringify_value(raw).strip()


def _choice_options(qspec: dict[str, Any]) -> list[str]:
    if isinstance(qspec.get("choices"), list) and qspec["choices"]:
        return [str(c) for c in qspec["choices"]]
    if isinstance(qspec.get("options"), list) and qspec["options"]:
        return [str(c) for c in qspec["options"]]
    if isinstance(qspec.get("criteria"), dict) and qspec["criteria"]:
        return [str(k) for k in qspec["criteria"].keys()]
    return []


def _choice_criteria_map(qspec: dict[str, Any]) -> dict[str, str]:
    if isinstance(qspec.get("criteria"), dict) and qspec["criteria"]:
        return {str(k): _stringify_value(v) for k, v in qspec["criteria"].items()}
    return {opt: "" for opt in _choice_options(qspec)}


def _decode_base64_blob(b64_text: str, label: str = "media") -> bytes | None:
    cleaned = re.sub(r"\s+", "", b64_text or "")
    if not cleaned:
        return None
    try:
        blob = base64.b64decode(cleaned, validate=False)
        return blob if blob else None
    except Exception as exc:
        if os.environ.get("SYSTEMONE_VERBOSE") == "1":
            sys.stderr.write(f"[systemone] base64_decode_error ({label}): {exc}\n")
        return None


def _extract_state_and_inline_media(
    raw_state: Any,
    extra_images: list[tuple[str, bytes]] | None = None,
    extra_audios: list[tuple[str, bytes]] | None = None,
) -> tuple[str, list[tuple[str, bytes]], list[tuple[str, bytes]]]:
    images = list(extra_images or [])
    audios = list(extra_audios or [])

    if isinstance(raw_state, list) and any(
        isinstance(item, dict) and str(item.get("type") or "").strip().lower() in {"text", "image", "audio"}
        for item in raw_state
    ):
        text_chunks: list[str] = []
        for item in raw_state:
            if isinstance(item, str):
                text_chunks.append(item)
                continue
            if not isinstance(item, dict):
                text_chunks.append(_stringify_value(item))
                continue
            ptype = str(item.get("type") or "").strip().lower()
            if ptype == "text":
                text_chunks.append(_stringify_value(item.get("text")))
            elif ptype == "image":
                blob = _decode_base64_blob(str(item.get("data") or ""), "input.image")
                if blob:
                    images.append((str(item.get("mime_type") or "image/png"), blob))
            elif ptype == "audio":
                blob = _decode_base64_blob(str(item.get("data") or ""), "input.audio")
                if blob:
                    audios.append((str(item.get("mime_type") or "audio/mpeg"), blob))
            else:
                text_chunks.append(_stringify_value(item))
        state_str = "\n".join(chunk for chunk in text_chunks if chunk)
    else:
        state_str = _stringify_value(raw_state)

    def _repl_image(match: re.Match[str]) -> str:
        mime = (match.group(1) or "image/png").lower()
        blob = _decode_base64_blob(match.group(2) or "", mime)
        if blob:
            images.append((mime, blob))
            return f"[image {len(images)}]"
        return match.group(0)

    def _repl_audio(match: re.Match[str]) -> str:
        mime = (match.group(1) or "audio/mpeg").lower()
        blob = _decode_base64_blob(match.group(2) or "", mime)
        if blob:
            audios.append((mime, blob))
            return f"[audio {len(audios)}]"
        return match.group(0)

    low_state = state_str.lower()
    if "data:image/" in low_state:
        state_str = DATA_URI_IMAGE_RE.sub(_repl_image, state_str)
    if "data:audio/" in low_state:
        state_str = DATA_URI_AUDIO_RE.sub(_repl_audio, state_str)
    return state_str[:STATE_CHAR_CLAMP], images, audios


def _extract_state_and_inline_images(raw_state: Any, extra_images: list[tuple[str, bytes]]) -> tuple[str, list[tuple[str, bytes]]]:
    state_txt, images, _audios = _extract_state_and_inline_media(raw_state, extra_images=extra_images)
    return state_txt, images


def _score_criteria_list(qspec: dict[str, Any]) -> list[str]:
    if isinstance(qspec.get("criteria"), list) and qspec["criteria"]:
        return [str(x) for x in qspec["criteria"]]
    if isinstance(qspec.get("levels"), list) and qspec["levels"]:
        return [str(x) for x in qspec["levels"]]
    try:
        n = int(qspec.get("levels") or 5)
    except (TypeError, ValueError):
        n = 5
    n = max(2, min(255, n))
    return [str(i) for i in range(1, n + 1)]


def normalize_answers(
    questions: dict[str, dict[str, Any]],
    raw_answers: dict[str, Any],
) -> dict[str, dict[str, Any]]:
    """Enforce exact System One response invariants (finite [0,1] simplex, null on missing/abstained, never 0.0 fabrication)."""
    out: dict[str, dict[str, Any]] = {}
    for qid, qspec in questions.items():
        qtype = str(qspec.get("type") or qspec.get("kind") or "noul").strip().lower()
        ans = raw_answers.get(qid)
        if not isinstance(ans, dict):
            if qtype == "choice":
                out[qid] = {
                    "type": "choice",
                    "choice": None,
                    "status": "UNAVAILABLE",
                    "probabilities": {},
                    "confidence": 0.0,
                    "abstained": True,
                }
            elif qtype == "score":
                out[qid] = {
                    "type": "score",
                    "score": None,
                    "status": "UNAVAILABLE",
                    "probabilities": {},
                    "confidence": 0.0,
                    "abstained": True,
                }
            elif qtype == "multi":
                out[qid] = {
                    "type": "multi",
                    "labels": [],
                    "status": "UNAVAILABLE",
                    "probabilities": {},
                    "threshold": float(qspec.get("threshold", 0.5)),
                    "unknown_probabilities": {},
                    "abstained": True,
                }
            else:
                out[qid] = {
                    "type": "noul",
                    "noul": None,
                    "status": "UNAVAILABLE",
                    "probabilities": {"true": 0.0, "false": 0.0, "unknown": 1.0},
                    "unknown_probability": 1.0,
                    "abstained": True,
                }
            continue

        if qtype == "multi":
            thresh = float(qspec.get("threshold", 0.5))
            raw_probs = ans.get("probabilities") if isinstance(ans.get("probabilities"), dict) else {}
            clean_probs = {str(k): round(_clamp01(v, 0.0), 4) for k, v in raw_probs.items()}
            labels = [k for k, v in clean_probs.items() if v > thresh + 1e-9]
            unk_probs = ans.get("unknown_probabilities") if isinstance(ans.get("unknown_probabilities"), dict) else {k: 0.0 for k in clean_probs}
            abstained = bool(ans.get("abstained", False)) or (not clean_probs)
            status = str(ans.get("status") or ("ABSTAINED" if abstained else "OK"))
            out[qid] = {
                "type": "multi",
                "labels": [] if abstained else labels,
                "status": status,
                "probabilities": clean_probs,
                "threshold": thresh,
                "unknown_probabilities": {str(k): round(_clamp01(v, 0.0), 4) for k, v in unk_probs.items()},
                "abstained": abstained,
            }
            continue

        if qtype == "choice":
            allowed = _choice_options(qspec)
            ch = str(ans.get("choice") or ans.get("selected") or ans.get("answer") or "").strip()
            raw_probs = ans.get("probabilities") if isinstance(ans.get("probabilities"), dict) else {}
            clean_probs: dict[str, float] = {}
            for k, v in raw_probs.items():
                ks = str(k)
                if not allowed or ks in allowed:
                    clean_probs[ks] = round(_clamp01(v, 0.0), 4)
            if allowed and ch not in allowed:
                if clean_probs:
                    ch = max(clean_probs.items(), key=lambda kv: kv[1])[0]
                else:
                    ch = ""
            if ch and not clean_probs:
                clean_probs[ch] = 0.9
            abstained = bool(ans.get("abstained", False)) or (not bool(ch))
            item: dict[str, Any] = {
                "type": "choice",
                "choice": None if abstained else ch,
                "status": "ABSTAINED" if abstained else "OK",
                "probabilities": clean_probs,
                "abstained": abstained,
            }
            if "confidence" in ans:
                item["confidence"] = round(_clamp01(ans.get("confidence"), 0.0), 4)
            elif clean_probs:
                item["confidence"] = max(clean_probs.values())
            out[qid] = item
            continue

        if qtype == "score":
            raw_probs = ans.get("probabilities") if isinstance(ans.get("probabilities"), dict) else {}
            clean_probs = {str(k): round(_clamp01(v, 0.0), 4) for k, v in raw_probs.items()}
            raw_score = ans.get("score", ans.get("expected_score", ans.get("value")))
            sc: float | None = None
            abstained = bool(ans.get("abstained", False))
            if raw_score is not None and not isinstance(raw_score, bool):
                try:
                    parsed_sc = float(raw_score)
                    if math.isfinite(parsed_sc):
                        sc = round(parsed_sc, 4)
                    else:
                        abstained = True
                except (TypeError, ValueError):
                    abstained = True
            else:
                abstained = True
            item = {
                "type": "score",
                "score": None if abstained else sc,
                "status": "ABSTAINED" if abstained else "OK",
                "probabilities": clean_probs,
                "abstained": abstained,
            }
            if isinstance(ans.get("legend"), dict):
                item["legend"] = ans["legend"]
            if "confidence" in ans:
                item["confidence"] = round(_clamp01(ans.get("confidence"), 0.0), 4)
            out[qid] = item
            continue

        # noul question normalization (supports Gemini Decisions `noul`, Cloudflare Clef `yes_probability`, & imajev `probabilities`)
        probs = ans.get("probabilities") if isinstance(ans.get("probabilities"), dict) else {}
        p_t_raw = ans.get("noul")
        if p_t_raw is None or isinstance(p_t_raw, bool):
            p_t_raw = ans.get("yes_probability")
        if p_t_raw is None or isinstance(p_t_raw, bool):
            p_t_raw = probs.get("true", probs.get("yes", probs.get("True")))
        p_t_val = _parse_finite_prob(p_t_raw)

        p_unk_raw = ans.get("unknown_probability", ans.get("unknown_prob", probs.get("unknown")))
        p_unk_bad = (p_unk_raw is not None) and (_parse_finite_prob(p_unk_raw) is None)
        p_unk = _clamp01(p_unk_raw, 0.0) if (p_unk_raw is not None and not p_unk_bad) else (1.0 if p_unk_bad else 0.0)

        p_false_raw = probs.get("false", probs.get("no", probs.get("False")))
        p_false_bad = (p_false_raw is not None) and (_parse_finite_prob(p_false_raw) is None)

        if p_t_val is None or p_unk_bad or p_false_bad:
            out[qid] = {
                "type": "noul",
                "noul": None,
                "status": "ABSTAINED",
                "probabilities": {"true": 0.0, "false": 0.0, "unknown": 1.0},
                "unknown_probability": 1.0,
                "abstained": True,
            }
            continue

        p_true = p_t_val
        p_false = (
            _clamp01(p_false_raw, max(0.0, 1.0 - p_true - p_unk))
            if p_false_raw is not None
            else max(0.0, 1.0 - p_true - p_unk)
        )
        total = p_true + p_false + p_unk
        if total <= 0.0 or not math.isfinite(total):
            r_true, r_false, r_unk = 0.0, 0.0, 1.0
            abstained = True
        else:
            p_true, p_false, p_unk = p_true / total, p_false / total, p_unk / total
            r_true = round(p_true, 4)
            r_unk = round(p_unk, 4)
            if r_true + r_unk > 1.0:
                r_unk = round(max(0.0, 1.0 - r_true), 4)
                r_false = 0.0
            else:
                r_false = round(max(0.0, 1.0 - r_true - r_unk), 4)
            abstained = bool(ans.get("abstained", False)) or (r_unk >= 0.45)

        item = {
            "type": "noul",
            "noul": None if abstained else r_true,
            "status": "ABSTAINED" if abstained else "OK",
            "probabilities": {
                "true": r_true,
                "false": r_false,
                "unknown": r_unk,
            },
            "unknown_probability": r_unk,
            "abstained": abstained,
        }
        if "confidence" in ans:
            conf_val = _parse_finite_prob(ans.get("confidence"))
            if conf_val is not None:
                item["confidence"] = round(conf_val, 4)
        out[qid] = item
    return out


def _extract_json_object(text: str) -> dict[str, Any]:
    s = (text or "").strip()
    if s.startswith("```"):
        s = re.sub(r"^```(?:json)?\s*", "", s)
        s = re.sub(r"\s*```$", "", s)
    try:
        obj = json.loads(s)
        return obj if isinstance(obj, dict) else {}
    except json.JSONDecodeError:
        m = re.search(r"\{[\s\S]*\}", s)
        if m:
            try:
                obj = json.loads(m.group(0))
                return obj if isinstance(obj, dict) else {}
            except json.JSONDecodeError as exc:
                if os.environ.get("SYSTEMONE_VERBOSE") == "1":
                    sys.stderr.write(f"[systemone] json_extract_fallback_error: {exc}\n")
    return {}


def build_user_prompt(state: str, questions: dict[str, dict[str, Any]]) -> str:
    payload = {
        "STATE": (state or "")[:STATE_CHAR_CLAMP],
        "QUESTIONS": questions,
    }
    return json.dumps(payload, ensure_ascii=False)


def _encode_noul_criteria_gd(raw_criteria: Any) -> dict[str, str] | None:
    if not isinstance(raw_criteria, dict) or not raw_criteria:
        return None
    out: dict[str, str] = {}
    t_desc = raw_criteria.get("true_description", raw_criteria.get("true"))
    f_desc = raw_criteria.get("false_description", raw_criteria.get("false"))
    if t_desc is not None:
        out["true_description"] = _stringify_value(t_desc)
    if f_desc is not None:
        out["false_description"] = _stringify_value(f_desc)
    return out or None


def build_gemini_decisions_request_mapped(
    model: str,
    state: str,
    questions: dict[str, dict[str, Any]],
    images: list[tuple[str, bytes]] | None = None,
    audios: list[tuple[str, bytes]] | None = None,
    *,
    decisions_url: str | None = None,
) -> tuple[str, dict[str, Any], dict[str, Any]]:
    """Build native Google Gemini Decisions API request (`POST /v1beta/decisions`, model `gemini-decision-2`, 0 output tokens).

    Returns `(url, body, key_plan)` where `key_plan` maps positional `q0..qN` wire keys back
    to original caller `<qid>`s (including `multi` fan-out labels) so arbitrary caller keys
    (e.g. file paths with `/` and `.`, >64 chars) never trigger Decisions API key validation errors.
    """
    clamped_state = (state or "")[:STATE_CHAR_CLAMP]
    if not clamped_state.strip():
        clamped_state = "(empty state)"
    if images or audios:
        input_parts: list[dict[str, Any]] = [{"type": "text", "text": clamped_state}]
        for mime, blob in (images or []):
            input_parts.append({
                "type": "image",
                "mime_type": mime or "image/png",
                "data": base64.b64encode(blob).decode("ascii"),
            })
        for mime, blob in (audios or []):
            input_parts.append({
                "type": "audio",
                "mime_type": mime or "audio/mpeg",
                "data": base64.b64encode(blob).decode("ascii"),
            })
        input_val: Any = input_parts
    else:
        input_val = clamped_state

    wire_questions: dict[str, dict[str, Any]] = {}
    direct_map: dict[str, str] = {}
    multi_map: dict[str, dict[str, Any]] = {}
    idx = 0

    for qid, qspec in questions.items():
        qtype = str(qspec.get("type") or qspec.get("kind") or "noul").strip().lower()
        inst = _question_text(qspec)
        if qtype == "multi":
            crit_map = _choice_criteria_map(qspec)
            thresh = float(qspec.get("threshold", 0.5))
            sub_keys: dict[str, str] = {}
            for label, desc in crit_map.items():
                wk = f"q{idx}"
                idx += 1
                sub_inst = f"{inst} — Does label '{label}' apply? {desc}".strip()
                wire_questions[wk] = {"type": "noul", "instructions": sub_inst}
                sub_keys[wk] = label
            multi_map[qid] = {"threshold": thresh, "sub_keys": sub_keys}
            continue

        wk = f"q{idx}"
        idx += 1
        direct_map[wk] = qid
        if qtype == "choice":
            wire_questions[wk] = {
                "type": "choice",
                "instructions": inst,
                "criteria": _choice_criteria_map(qspec),
            }
        elif qtype == "score":
            wire_questions[wk] = {
                "type": "score",
                "instructions": inst,
                "criteria": _score_criteria_list(qspec),
            }
        else:
            q_obj: dict[str, Any] = {"type": "noul", "instructions": inst}
            gd_crit = _encode_noul_criteria_gd(qspec.get("criteria"))
            if gd_crit:
                q_obj["criteria"] = gd_crit
            wire_questions[wk] = q_obj

    body: dict[str, Any] = {
        "model": model or "gemini-decision-2",
        "input": input_val,
        "questions": wire_questions,
    }
    return (decisions_url or DEFAULT_GEMINI_DECISIONS_URL), body, {
        "direct": direct_map,
        "multi": multi_map,
    }


def decode_gemini_decisions_answers(
    raw_answers: dict[str, Any],
    key_plan: dict[str, Any],
) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for wk, orig_qid in (key_plan.get("direct") or {}).items():
        if wk in raw_answers and isinstance(raw_answers[wk], dict):
            out[orig_qid] = raw_answers[wk]
    for orig_qid, meta in (key_plan.get("multi") or {}).items():
        thresh = float(meta.get("threshold", 0.5))
        probs: dict[str, float] = {}
        unk: dict[str, float] = {}
        sub_keys = meta.get("sub_keys") or {}
        present = 0
        for wk, label in sub_keys.items():
            sub = raw_answers.get(wk)
            parsed_noul = _parse_finite_prob(sub.get("noul")) if isinstance(sub, dict) else None
            if parsed_noul is not None:
                probs[label] = parsed_noul
                unk[label] = 0.0
                present += 1
            else:
                probs[label] = 0.0
                unk[label] = 1.0
        abstained = (len(sub_keys) > 0 and present == 0)
        labels = [] if abstained else [lbl for lbl, p in probs.items() if p > thresh + 1e-9]
        out[orig_qid] = {
            "type": "multi",
            "labels": labels,
            "status": "UNAVAILABLE" if abstained else "OK",
            "probabilities": probs,
            "threshold": thresh,
            "unknown_probabilities": unk,
            "abstained": abstained,
        }
    return out


def build_gemini_decisions_request(
    model: str,
    state: str,
    questions: dict[str, dict[str, Any]],
    images: list[tuple[str, bytes]] | None = None,
    audios: list[tuple[str, bytes]] | None = None,
) -> tuple[str, dict[str, Any]]:
    """Backwards-compatible wrapper returning `(url, body)`."""
    url, body, _plan = build_gemini_decisions_request_mapped(model, state, questions, images=images, audios=audios)
    return url, body


def build_gemini_generate_request(
    model: str,
    state: str,
    questions: dict[str, dict[str, Any]],
    images: list[tuple[str, bytes]] | None = None,
    audios: list[tuple[str, bytes]] | None = None,
) -> tuple[str, dict[str, Any]]:
    """Fallback builder strictly when user explicitly pins a non-decision Gemini generateContent model."""
    parts: list[dict[str, Any]] = []
    for mime, blob in (images or []):
        parts.append({
            "inlineData": {
                "mimeType": mime or "image/png",
                "data": base64.b64encode(blob).decode("ascii"),
            }
        })
    for mime, blob in (audios or []):
        parts.append({
            "inlineData": {
                "mimeType": mime or "audio/mpeg",
                "data": base64.b64encode(blob).decode("ascii"),
            }
        })
    parts.append({"text": build_user_prompt(state, questions)})
    body: dict[str, Any] = {
        "systemInstruction": {"parts": [{"text": DECISION_SYSTEM_PROMPT}]},
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {
            "temperature": 0.0,
            "responseMimeType": "application/json",
            "thinkingConfig": {"thinkingBudget": 0},
        },
    }
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    return url, body


def build_cloudflare_clef_request(
    account_id: str,
    model: str,
    state: str,
    questions: dict[str, dict[str, Any]],
    images: list[tuple[str, bytes]] | None = None,
) -> tuple[str, dict[str, Any]]:
    """Build native Cloudflare Workers AI Clef / TypeSafe Jev decision request (`@cf/cloudflare/clef-2`, `clef`, `clef-flash`, `clef-omni`, `typesafe/jev`)."""
    eff_model = (model or "@cf/cloudflare/clef-2").strip()
    url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/{eff_model}"
    wire_questions: dict[str, dict[str, Any]] = {}
    for qid, qspec in questions.items():
        qtype = str(qspec.get("type") or "noul").strip().lower()
        inst = _question_text(qspec)
        if qtype == "choice":
            wire_questions[qid] = {
                "type": "choice",
                "instructions": inst,
                "criteria": _choice_criteria_map(qspec),
            }
        elif qtype == "score":
            levels = _score_criteria_list(qspec)
            wire_questions[qid] = {
                "type": "score",
                "instructions": inst,
                "criteria": levels,
            }
        else:
            q_obj: dict[str, Any] = {
                "type": "noul",
                "instructions": inst,
            }
            if isinstance(qspec.get("criteria"), dict) and qspec["criteria"]:
                q_obj["criteria"] = qspec["criteria"]
            wire_questions[qid] = q_obj
    body: dict[str, Any] = {
        "state": (state or "")[:STATE_CHAR_CLAMP],
        "questions": wire_questions,
    }
    if images:
        body["images"] = [base64.b64encode(blob).decode("ascii") for _, blob in images]
    return url, body


def build_cloudflare_clairic_request(
    account_id: str,
    model: str,
    state: str,
    fields: dict[str, dict[str, Any]],
) -> tuple[str, dict[str, Any]]:
    """Build native Cloudflare Workers AI Clairic extraction request (`@cf/cloudflare/clairic`)."""
    eff_model = (model or DEFAULT_CLAIRIC_MODEL).strip()
    url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/{eff_model}"
    body = {
        "state": (state or "")[:STATE_CHAR_CLAMP],
        "fields": fields,
    }
    return url, body


def build_typesafe_jev_request(
    model: str,
    state: str,
    questions: dict[str, dict[str, Any]],
) -> tuple[str, dict[str, Any]]:
    """Build direct TypeSafe AI System One Jev request (`POST https://api.typesafe.ai/v1/systemone`)."""
    wire_questions: dict[str, dict[str, Any]] = {}
    for qid, qspec in questions.items():
        qtype = str(qspec.get("type") or "noul").strip().lower()
        inst = _question_text(qspec)
        if qtype == "choice":
            wire_questions[qid] = {
                "type": "choice",
                "instructions": inst,
                "criteria": _choice_criteria_map(qspec),
            }
        elif qtype == "score":
            wire_questions[qid] = {
                "type": "score",
                "instructions": inst,
                "criteria": _score_criteria_list(qspec),
            }
        else:
            q_obj: dict[str, Any] = {"type": "noul", "instructions": inst}
            if isinstance(qspec.get("criteria"), dict) and qspec["criteria"]:
                q_obj["criteria"] = qspec["criteria"]
            wire_questions[qid] = q_obj
    body = {
        "model": model or "jev-latest",
        "state": (state or "")[:STATE_CHAR_CLAMP],
        "questions": wire_questions,
    }
    return "https://api.typesafe.ai/v1/systemone", body


def build_openai_compat_request(
    url: str,
    model: str,
    state: str,
    questions: dict[str, dict[str, Any]],
) -> tuple[str, dict[str, Any]]:
    body = {
        "model": model,
        "temperature": 0.0,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": DECISION_SYSTEM_PROMPT},
            {"role": "user", "content": build_user_prompt(state, questions)},
        ],
    }
    return url, body


# Backwards-compatible aliases for existing callers/tests
build_gemini_request = build_gemini_decisions_request
build_cloudflare_request = build_cloudflare_clef_request


def evaluate_deterministic_test(state: str, questions: dict[str, dict[str, Any]]) -> dict[str, Any]:
    """Offline deterministic classifier strictly for CI & clean-room smoke testing."""
    st_low = (state or "").lower()
    out: dict[str, Any] = {}
    for qid, qspec in questions.items():
        qtype = str(qspec.get("type") or "noul").lower()
        qtxt = _question_text(qspec).lower()
        if qtype == "choice":
            choices = _choice_options(qspec)
            chosen = choices[0] if choices else ""
            for c in choices:
                if c.lower() in st_low:
                    chosen = c
                    break
            out[qid] = {"choice": chosen, "probabilities": {c: (0.9 if c == chosen else 0.05) for c in choices}}
            continue
        if qtype == "score":
            levels = _score_criteria_list(qspec)
            mid = round((len(levels) + 1) / 2.0, 2)
            out[qid] = {"score": mid, "probabilities": {lv: round(1.0 / max(len(levels), 1), 4) for lv in levels}}
            continue
        q_tokens = [t for t in re.findall(r"[a-z0-9_]{4,}", qtxt) if t not in {"does", "state", "that", "this", "with", "from", "have", "been", "true", "false", "whether"}]
        if not q_tokens:
            p = 0.5
        else:
            hits = sum(1 for t in q_tokens if t in st_low)
            ratio = hits / max(len(q_tokens), 1)
            p = 0.92 if ratio >= 0.45 else (0.12 if ratio <= 0.15 else 0.52)
        out[qid] = {
            "noul": p,
            "probabilities": {"true": p, "false": round(max(0.0, 0.96 - p), 4), "unknown": 0.04},
            "unknown_probability": 0.04,
            "abstained": False,
        }
    return out


class _ClientDisconnectedError(Exception):
    """Raised when the downstream HTTP client closes its connection before response delivery."""


class _UpstreamHttpError(RuntimeError):
    """Raised on non-2xx upstream HTTP responses with exact status preserved for circuit breaking."""

    def __init__(self, status: int, detail: str) -> None:
        super().__init__(f"HTTP {status}: {detail}")
        self.status = int(status)
        self.detail = detail


class _UpstreamTimeoutError(TimeoutError):
    """Raised when an upstream System One call exceeds the aligned request/server timeout budget."""


class _RequestCancelContext:
    """Per-request cancellation token capable of aborting an in-flight upstream TCP socket."""

    def __init__(self) -> None:
        self.event = threading.Event()
        self._lock = threading.Lock()
        self._active_conn: http.client.HTTPConnection | None = None

    def is_cancelled(self) -> bool:
        return self.event.is_set()

    def set_active_conn(self, conn: http.client.HTTPConnection | None) -> None:
        with self._lock:
            self._active_conn = conn
            if self.event.is_set() and conn is not None:
                self._abort_conn_unlocked(conn)

    def cancel(self) -> None:
        self.event.set()
        with self._lock:
            if self._active_conn is not None:
                self._abort_conn_unlocked(self._active_conn)

    @staticmethod
    def _abort_conn_unlocked(conn: http.client.HTTPConnection) -> None:
        sock = getattr(conn, "sock", None)
        if sock is not None:
            try:
                sock.shutdown(socket.SHUT_RDWR)
            except OSError as exc:
                if os.environ.get("SYSTEMONE_VERBOSE") == "1":
                    sys.stderr.write(f"[systemone] upstream_abort_shutdown: {exc}\n")


def _is_client_disconnected(sock: Any) -> bool:
    """Non-blocking EOF check on a client TCP socket."""
    if sock is None:
        return True
    try:
        readable, _, errored = select.select([sock], [], [sock], 0.0)
        if errored:
            return True
        if readable:
            peek = sock.recv(1, socket.MSG_PEEK)
            if peek == b"":
                return True
    except (BlockingIOError, InterruptedError):
        return False
    except OSError:
        return True
    return False


def _watch_client_disconnect(
    sock: Any,
    cancel_ctx: _RequestCancelContext,
    done_event: threading.Event,
    poll_sec: float = 0.05,
) -> None:
    while not done_event.is_set() and not cancel_ctx.is_cancelled():
        if _is_client_disconnected(sock):
            cancel_ctx.cancel()
            return
        done_event.wait(poll_sec)


def _resolve_request_timeout(headers: Any, req_obj: dict[str, Any], cfg: dict[str, Any]) -> float:
    server_cap = max(MIN_REQUEST_TIMEOUT_SEC, float(cfg.get("timeout_sec", UPSTREAM_TIMEOUT_SEC)))
    hint_sec: float | None = None
    hdr_ms = str(headers.get("X-SystemOne-Timeout-Ms") or "").strip() if headers is not None else ""
    hdr_s = str(headers.get("X-Timeout-Sec") or "").strip() if headers is not None else ""
    raw_body_s = req_obj.get("timeout_sec")
    if hdr_ms:
        try:
            v = float(hdr_ms) / 1000.0
            if math.isfinite(v) and v > 0:
                hint_sec = v
        except (TypeError, ValueError):
            hint_sec = None
    elif hdr_s:
        try:
            v = float(hdr_s)
            if math.isfinite(v) and v > 0:
                hint_sec = v
        except (TypeError, ValueError):
            hint_sec = None
    elif raw_body_s is not None and not isinstance(raw_body_s, bool):
        try:
            v = float(raw_body_s)
            if math.isfinite(v) and v > 0:
                hint_sec = v
        except (TypeError, ValueError):
            hint_sec = None
    if hint_sec is None:
        return server_cap
    return max(MIN_REQUEST_TIMEOUT_SEC, min(server_cap, hint_sec))


class _HttpsKeepAlivePool:
    """Thread-safe HTTP/HTTPS pool with aligned deadlines, cancel-on-disconnect, and bounded 429/5xx backoff."""

    def __init__(self, max_per_host: int = 16) -> None:
        self._lock = threading.Lock()
        self._pools: dict[tuple[str, str, int], queue.LifoQueue[http.client.HTTPConnection]] = {}
        self._max_per_host = max_per_host
        self._ssl_ctx = ssl.create_default_context()

    def _get_pool(self, scheme: str, host: str, port: int) -> queue.LifoQueue[http.client.HTTPConnection]:
        key = (scheme, host, port)
        with self._lock:
            q = self._pools.get(key)
            if q is None:
                q = queue.LifoQueue(maxsize=self._max_per_host)
                self._pools[key] = q
            return q

    def _safe_close(self, conn: http.client.HTTPConnection | None) -> None:
        if conn is None:
            return
        try:
            conn.close()
        except Exception as exc:
            if os.environ.get("SYSTEMONE_VERBOSE") == "1":
                sys.stderr.write(f"[systemone] upstream_close_error: {exc}\n")

    def post_json(
        self,
        url: str,
        body: dict[str, Any],
        headers: dict[str, str],
        timeout: float,
        *,
        cancel_ctx: _RequestCancelContext | None = None,
    ) -> dict[str, Any]:
        parsed = urllib.parse.urlsplit(url)
        scheme = (parsed.scheme or "https").lower()
        if scheme not in {"http", "https"}:
            return _http_post_json(url, body, headers, timeout)
        host = parsed.hostname or ""
        port = parsed.port or (443 if scheme == "https" else 80)
        path = parsed.path + (f"?{parsed.query}" if parsed.query else "")
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        req_headers = {
            "Content-Type": "application/json",
            "Connection": "keep-alive",
            "Content-Length": str(len(data)),
            **headers,
        }
        pool = self._get_pool(scheme, host, port)
        deadline = time.perf_counter() + max(timeout, MIN_REQUEST_TIMEOUT_SEC)
        last_err: Exception | None = None

        for attempt in range(3):
            if cancel_ctx is not None and cancel_ctx.is_cancelled():
                raise _ClientDisconnectedError("Client disconnected before upstream attempt")
            remaining = deadline - time.perf_counter()
            if remaining <= 0.05:
                raise _UpstreamTimeoutError(f"Upstream timeout budget ({timeout:.2f}s) exhausted")
            conn: http.client.HTTPConnection | None = None
            reused = False
            try:
                try:
                    conn = pool.get_nowait()
                    reused = True
                    conn.timeout = remaining
                    if conn.sock is not None:
                        conn.sock.settimeout(remaining)
                except queue.Empty:
                    if scheme == "https":
                        conn = http.client.HTTPSConnection(host, port, timeout=remaining, context=self._ssl_ctx)
                    else:
                        conn = http.client.HTTPConnection(host, port, timeout=remaining)

                if cancel_ctx is not None:
                    cancel_ctx.set_active_conn(conn)
                conn.request("POST", path, body=data, headers=req_headers)
                resp = conn.getresponse()
                raw = resp.read()
                if cancel_ctx is not None:
                    cancel_ctx.set_active_conn(None)

                status = resp.status
                retry_after = resp.getheader("Retry-After")
                keep = (resp.getheader("Connection") or "").lower() != "close"
                if keep and (cancel_ctx is None or not cancel_ctx.is_cancelled()):
                    try:
                        pool.put_nowait(conn)
                        conn = None
                    except queue.Full:
                        self._safe_close(conn)
                        conn = None
                if conn is not None:
                    self._safe_close(conn)
                    conn = None

                if cancel_ctx is not None and cancel_ctx.is_cancelled():
                    raise _ClientDisconnectedError("Client disconnected while awaiting upstream response")

                if status in {429, 502, 503, 504} and attempt < 2:
                    parsed_ra: float | None = None
                    if retry_after:
                        try:
                            val = float(retry_after)
                            if math.isfinite(val) and val >= 0:
                                parsed_ra = val
                        except ValueError:
                            parsed_ra = None
                    wait_s = min(1.5, parsed_ra if parsed_ra is not None else (0.25 * (2 ** attempt)))
                    if time.perf_counter() + wait_s < deadline - 0.15:
                        if cancel_ctx is not None:
                            if cancel_ctx.event.wait(wait_s):
                                raise _ClientDisconnectedError("Client disconnected during retry backoff")
                        else:
                            time.sleep(wait_s)
                        continue
                if status >= 400:
                    raise _UpstreamHttpError(status, raw.decode("utf-8", errors="replace")[:400])
                return json.loads(raw.decode("utf-8", errors="replace"))
            except _ClientDisconnectedError:
                if cancel_ctx is not None:
                    cancel_ctx.set_active_conn(None)
                self._safe_close(conn)
                raise
            except (TimeoutError, socket.timeout) as exc:
                if cancel_ctx is not None:
                    cancel_ctx.set_active_conn(None)
                self._safe_close(conn)
                if cancel_ctx is not None and cancel_ctx.is_cancelled():
                    raise _ClientDisconnectedError("Client disconnected during upstream wait") from exc
                raise _UpstreamTimeoutError(f"Upstream request timed out after {timeout:.2f}s") from exc
            except (http.client.RemoteDisconnected, http.client.BadStatusLine, BrokenPipeError, ConnectionResetError, OSError) as exc:
                if cancel_ctx is not None:
                    cancel_ctx.set_active_conn(None)
                self._safe_close(conn)
                if cancel_ctx is not None and cancel_ctx.is_cancelled():
                    raise _ClientDisconnectedError("Client disconnected during upstream I/O") from exc
                last_err = exc
                if (reused or attempt == 0) and (deadline - time.perf_counter()) > 0.15:
                    continue
                raise
        raise last_err or _UpstreamTimeoutError(f"Upstream POST failed within {timeout:.2f}s")


_HTTPS_POOL = _HttpsKeepAlivePool()


def _http_post_json(url: str, body: dict[str, Any], headers: dict[str, str], timeout: float) -> dict[str, Any]:
    data = json.dumps(body, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json", **headers}, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="replace"))


def call_upstream_backend_with_usage(
    cfg: dict[str, Any],
    state: str,
    questions: dict[str, dict[str, Any]],
    images: list[tuple[str, bytes]] | None = None,
    audios: list[tuple[str, bytes]] | None = None,
    *,
    timeout_sec: float | None = None,
    cancel_ctx: _RequestCancelContext | None = None,
) -> tuple[dict[str, Any], dict[str, Any]]:
    backend = canonical_backend(cfg["backend"])
    model = cfg["model"]
    timeout = max(MIN_REQUEST_TIMEOUT_SEC, float(timeout_sec if timeout_sec is not None else cfg.get("timeout_sec", UPSTREAM_TIMEOUT_SEC)))
    est_tokens = max(1, (len(state or "") + len(json.dumps(questions, ensure_ascii=False))) // 4)

    if backend == "deterministic-test":
        return evaluate_deterministic_test(state, questions), {
            "input_tokens": est_tokens,
            "total_input_tokens": est_tokens,
            "total_output_tokens": 0,
            "total_tokens": est_tokens,
        }

    if backend == "gemini-decisions":
        key = cfg.get("gemini_api_key") or ""
        if not key:
            raise RuntimeError("GEMINI_API_KEY_MISSING: set SYSTEMONE_GEMINI_API_KEY in ~/.config/systemone/gemini.env")
        if "decision" in model.lower():
            url, body, key_plan = build_gemini_decisions_request_mapped(
                model,
                state,
                questions,
                images=images,
                audios=audios,
                decisions_url=str(cfg.get("gemini_decisions_url") or DEFAULT_GEMINI_DECISIONS_URL),
            )
            parsed = _HTTPS_POOL.post_json(url, body, {"x-goog-api-key": key}, timeout, cancel_ctx=cancel_ctx)
            raw_answers = parsed.get("answers") if isinstance(parsed.get("answers"), dict) else {}
            mapped_answers = decode_gemini_decisions_answers(raw_answers, key_plan)
            raw_usage = parsed.get("usage") if isinstance(parsed.get("usage"), dict) else {}
            in_tok = int(raw_usage.get("total_input_tokens", raw_usage.get("input_tokens", est_tokens)))
            usage = {
                "input_tokens": in_tok,
                "total_input_tokens": in_tok,
                "total_output_tokens": int(raw_usage.get("total_output_tokens", 0)),
                "total_tokens": int(raw_usage.get("total_tokens", in_tok)),
            }
            if isinstance(raw_usage.get("input_tokens_by_modality"), list):
                usage["input_tokens_by_modality"] = raw_usage["input_tokens_by_modality"]
            return mapped_answers, usage
        url, body = build_gemini_generate_request(model, state, questions, images=images, audios=audios)
        parsed = _HTTPS_POOL.post_json(url, body, {"x-goog-api-key": key}, timeout, cancel_ctx=cancel_ctx)
        cands = parsed.get("candidates") or []
        parts = (((cands[0] or {}).get("content") or {}).get("parts") or []) if cands else []
        txt = "".join(str(p.get("text") or "") for p in parts if isinstance(p, dict))
        obj = _extract_json_object(txt)
        ans = obj.get("answers") if isinstance(obj.get("answers"), dict) else obj
        um = parsed.get("usageMetadata") if isinstance(parsed.get("usageMetadata"), dict) else {}
        in_tok = int(um.get("promptTokenCount", est_tokens))
        return ans, {"input_tokens": in_tok, "total_input_tokens": in_tok, "total_output_tokens": int(um.get("candidatesTokenCount", 0))}

    if backend == "cloudflare-clef":
        acct = cfg.get("cf_account_id") or ""
        tok = cfg.get("cf_api_token") or ""
        if not acct or not tok:
            raise RuntimeError("CF_CREDENTIALS_MISSING: set CF_ACCOUNT_ID and CF_API_TOKEN in ~/.antigravity-agi/secrets.env")
        url, body = build_cloudflare_clef_request(acct, model, state, questions, images=images)
        parsed = _HTTPS_POOL.post_json(url, body, {"Authorization": f"Bearer {tok}"}, timeout, cancel_ctx=cancel_ctx)
        result = parsed.get("result") if isinstance(parsed.get("result"), dict) else parsed
        if isinstance(result.get("answers"), dict):
            return result["answers"], {"input_tokens": est_tokens, "total_input_tokens": est_tokens, "total_output_tokens": 0}
        txt = str(result.get("response") or "")
        obj = _extract_json_object(txt)
        ans = obj.get("answers") if isinstance(obj.get("answers"), dict) else obj
        return ans, {"input_tokens": est_tokens, "total_input_tokens": est_tokens, "total_output_tokens": 0}

    if backend == "typesafe-jev":
        key = cfg.get("typesafe_api_key") or ""
        if not key:
            raise RuntimeError("TYPESAFE_API_KEY_MISSING: set TYPESAFE_API_KEY in ~/.antigravity-agi/secrets.env")
        url, body = build_typesafe_jev_request(model, state, questions)
        parsed = _HTTPS_POOL.post_json(url, body, {"Authorization": f"Bearer {key}"}, timeout, cancel_ctx=cancel_ctx)
        u = parsed.get("usage") if isinstance(parsed.get("usage"), dict) else {"input_tokens": est_tokens}
        return (parsed.get("answers") if isinstance(parsed.get("answers"), dict) else {}), u

    if backend == "deepseek-decisions":
        key = cfg.get("deepseek_api_key") or ""
        if not key:
            raise RuntimeError("DEEPSEEK_API_KEY_MISSING: set DEEPSEEK_API_KEY in ~/.antigravity-agi/secrets.env")
        url, body = build_openai_compat_request("https://api.deepseek.com/chat/completions", model, state, questions)
        parsed = _HTTPS_POOL.post_json(url, body, {"Authorization": f"Bearer {key}"}, timeout, cancel_ctx=cancel_ctx)
        choices = parsed.get("choices") or []
        txt = str((((choices[0] or {}).get("message") or {}).get("content") or "")) if choices else ""
        obj = _extract_json_object(txt)
        ans = obj.get("answers") if isinstance(obj.get("answers"), dict) else obj
        u = parsed.get("usage") if isinstance(parsed.get("usage"), dict) else {}
        in_tok = int(u.get("prompt_tokens", est_tokens))
        return ans, {"input_tokens": in_tok, "total_input_tokens": in_tok, "total_output_tokens": int(u.get("completion_tokens", 0))}

    if backend == "openrouter-sys1":
        key = cfg.get("openrouter_api_key") or ""
        if not key:
            raise RuntimeError("OPENROUTER_API_KEY_MISSING: set OPENROUTER_API_KEY in ~/.antigravity-agi/secrets.env")
        url, body = build_openai_compat_request("https://openrouter.ai/api/v1/chat/completions", model, state, questions)
        headers = {
            "Authorization": f"Bearer {key}",
            "HTTP-Referer": "https://github.com/antigravity-agi/antigravity-agi",
            "X-Title": "Antigravity AGI System One",
        }
        parsed = _HTTPS_POOL.post_json(url, body, headers, timeout, cancel_ctx=cancel_ctx)
        choices = parsed.get("choices") or []
        txt = str((((choices[0] or {}).get("message") or {}).get("content") or "")) if choices else ""
        obj = _extract_json_object(txt)
        ans = obj.get("answers") if isinstance(obj.get("answers"), dict) else obj
        u = parsed.get("usage") if isinstance(parsed.get("usage"), dict) else {}
        in_tok = int(u.get("prompt_tokens", est_tokens))
        return ans, {"input_tokens": in_tok, "total_input_tokens": in_tok, "total_output_tokens": int(u.get("completion_tokens", 0))}

    raise RuntimeError(f"UNSUPPORTED_SYSTEMONE_BACKEND: {backend!r}")


def call_upstream_backend(
    cfg: dict[str, Any],
    state: str,
    questions: dict[str, dict[str, Any]],
    images: list[tuple[str, bytes]] | None = None,
    audios: list[tuple[str, bytes]] | None = None,
) -> dict[str, Any]:
    ans, _usage = call_upstream_backend_with_usage(cfg, state, questions, images=images, audios=audios)
    return ans


def call_clairic_extract(
    cfg: dict[str, Any],
    state: str,
    fields: dict[str, dict[str, Any]],
    model_override: str = "",
    *,
    timeout_sec: float | None = None,
    cancel_ctx: _RequestCancelContext | None = None,
) -> dict[str, Any]:
    backend = canonical_backend(cfg["backend"])
    extract_model = (model_override or cfg.get("extract_model") or DEFAULT_CLAIRIC_MODEL).strip()
    if backend == "deterministic-test":
        return {
            fid: {"value": None, "confidence": 0.5, "p_null": 0.5, "type": str(fspec.get("type") or "text")}
            for fid, fspec in fields.items()
        }
    acct = cfg.get("cf_account_id") or ""
    tok = cfg.get("cf_api_token") or ""
    if not acct or not tok:
        raise RuntimeError("CF_CREDENTIALS_MISSING: Cloudflare Clairic extraction requires CF_ACCOUNT_ID and CF_API_TOKEN in ~/.antigravity-agi/secrets.env")
    url, body = build_cloudflare_clairic_request(acct, extract_model, state, fields)
    timeout = max(MIN_REQUEST_TIMEOUT_SEC, float(timeout_sec if timeout_sec is not None else cfg.get("timeout_sec", UPSTREAM_TIMEOUT_SEC)))
    parsed = _HTTPS_POOL.post_json(url, body, {"Authorization": f"Bearer {tok}"}, timeout, cancel_ctx=cancel_ctx)
    result = parsed.get("result") if isinstance(parsed.get("result"), dict) else parsed
    return result.get("fields") if isinstance(result.get("fields"), dict) else result


def parse_multipart_request_media(
    content_type: str,
    raw_body: bytes,
) -> tuple[dict[str, Any], list[tuple[str, bytes]], list[tuple[str, bytes]]]:
    msg_bytes = f"Content-Type: {content_type}\r\nMIME-Version: 1.0\r\n\r\n".encode("utf-8") + raw_body
    msg = email.parser.BytesParser(policy=email.policy.default).parsebytes(msg_bytes)
    payload: dict[str, Any] = {}
    images: list[tuple[str, bytes]] = []
    audios: list[tuple[str, bytes]] = []
    if msg.is_multipart():
        for part in msg.iter_parts():
            cd = part.get("Content-Disposition") or ""
            ct = part.get_content_type() or "application/octet-stream"
            data = part.get_payload(decode=True) or b""
            if 'name="payload"' in cd or 'name="request"' in cd or 'name="body"' in cd or ct == "application/json":
                try:
                    parsed_payload = json.loads(data.decode("utf-8", errors="replace"))
                    if isinstance(parsed_payload, dict):
                        payload = parsed_payload
                except json.JSONDecodeError as exc:
                    if os.environ.get("SYSTEMONE_VERBOSE") == "1":
                        sys.stderr.write(f"[systemone] multipart_json_error: {exc}\n")
            elif ct.startswith("image/") or 'name="image"' in cd or 'name="image[]"' in cd or 'name="images"' in cd:
                eff_ct = ct if ct.startswith("image/") else "image/png"
                if data:
                    images.append((eff_ct, data))
            elif ct.startswith("audio/") or 'name="audio"' in cd or 'name="audio[]"' in cd or 'name="audios"' in cd:
                eff_ct = ct if ct.startswith("audio/") else "audio/mpeg"
                if data:
                    audios.append((eff_ct, data))
    return payload, images, audios


def parse_multipart_request(content_type: str, raw_body: bytes) -> tuple[dict[str, Any], list[tuple[str, bytes]]]:
    payload, images, _audios = parse_multipart_request_media(content_type, raw_body)
    return payload, images


def _collect_json_media_items(
    raw_val: Any,
    data_uri_re: re.Pattern[str],
    default_mime: str,
) -> list[tuple[str, bytes]]:
    items: list[Any]
    if isinstance(raw_val, list):
        items = raw_val
    elif isinstance(raw_val, (str, dict)):
        items = [raw_val]
    else:
        return []
    out: list[tuple[str, bytes]] = []
    for entry in items:
        if isinstance(entry, str):
            compact = re.sub(r"\s+", "", entry.strip())
            m = data_uri_re.match(compact)
            if m:
                blob = _decode_base64_blob(m.group(2) or "", default_mime)
                if blob:
                    out.append(((m.group(1) or default_mime).lower(), blob))
        elif isinstance(entry, dict):
            raw_b64 = str(entry.get("data") or entry.get("base64") or "")
            if raw_b64.strip().lower().startswith("data:"):
                compact = re.sub(r"\s+", "", raw_b64.strip())
                m = data_uri_re.match(compact)
                if m:
                    blob = _decode_base64_blob(m.group(2) or "", default_mime)
                    if blob:
                        out.append(((m.group(1) or default_mime).lower(), blob))
            else:
                blob = _decode_base64_blob(raw_b64, default_mime)
                if blob:
                    mime = str(entry.get("mime_type") or entry.get("mimeType") or entry.get("content_type") or default_mime).lower()
                    out.append((mime, blob))
    return out


class SystemOneProxyState:
    def __init__(self, cfg: dict[str, Any]) -> None:
        self.cfg = cfg
        self.started_at = time.time()
        self.lock = threading.Lock()
        self.cache: OrderedDict[str, tuple[float, dict[str, Any]]] = OrderedDict()
        self.requests_served = 0
        self.cache_hits = 0
        self.cache_misses = 0
        self.cache_evictions = 0
        self.client_disconnects = 0
        self._latencies_ms: deque[float] = deque(maxlen=512)
        self.cb_failure_threshold = max(1, int(cfg.get("cb_failure_threshold", DEFAULT_CB_FAILURE_THRESHOLD)))
        self.cb_cooldown_sec = max(0.1, float(cfg.get("cb_cooldown_sec", DEFAULT_CB_COOLDOWN_SEC)))
        self._cb_consecutive_failures = 0
        self._cb_open_until = 0.0
        self._cb_trips = 0
        self.usage_path = Path(str(cfg.get("usage_state_path") or DEFAULT_USAGE_STATE_PATH)).expanduser()
        self.daily_budget_usd = float(cfg.get("daily_budget_usd", 4.0))
        self.monthly_budget_usd = float(cfg.get("monthly_budget_usd", 40.0))
        self.budget_state = self._load_usage_state()
        self._last_flush = 0.0

    def _today_month(self) -> tuple[str, str]:
        now = datetime.now(timezone.utc)
        return now.strftime("%Y-%m-%d"), now.strftime("%Y-%m")

    def _load_usage_state(self) -> dict[str, Any]:
        day, month = self._today_month()
        base = {
            "day": day,
            "month": month,
            "day_input_tokens": 0,
            "month_input_tokens": 0,
            "day_requests": 0,
            "month_requests": 0,
        }
        try:
            if self.usage_path.is_file():
                d = json.loads(self.usage_path.read_text(encoding="utf-8"))
                if isinstance(d, dict):
                    if d.get("day") == day:
                        base["day_input_tokens"] = int(d.get("day_input_tokens", 0))
                        base["day_requests"] = int(d.get("day_requests", 0))
                    if d.get("month") == month:
                        base["month_input_tokens"] = int(d.get("month_input_tokens", 0))
                        base["month_requests"] = int(d.get("month_requests", 0))
        except Exception as exc:
            if os.environ.get("SYSTEMONE_VERBOSE") == "1":
                sys.stderr.write(f"[systemone] usage_state_load_error: {exc}\n")
        return base

    def _roll_windows_locked(self) -> None:
        day, month = self._today_month()
        if self.budget_state["day"] != day:
            self.budget_state["day"] = day
            self.budget_state["day_input_tokens"] = 0
            self.budget_state["day_requests"] = 0
        if self.budget_state["month"] != month:
            self.budget_state["month"] = month
            self.budget_state["month_input_tokens"] = 0
            self.budget_state["month_requests"] = 0

    def budget_snapshot(self) -> dict[str, Any]:
        with self.lock:
            self._roll_windows_locked()
            day_usd = round((self.budget_state["day_input_tokens"] / 1_000_000.0) * GD2_USD_PER_MILLION_INPUT, 5)
            month_usd = round((self.budget_state["month_input_tokens"] / 1_000_000.0) * GD2_USD_PER_MILLION_INPUT, 5)
            return {
                **self.budget_state,
                "day_usd_est": day_usd,
                "month_usd_est": month_usd,
                "daily_budget_usd": self.daily_budget_usd,
                "monthly_budget_usd": self.monthly_budget_usd,
            }

    def check_budget_exceeded(self) -> str | None:
        if canonical_backend(self.cfg.get("backend") or "") == "deterministic-test":
            return None
        snap = self.budget_snapshot()
        if self.daily_budget_usd > 0 and snap["day_usd_est"] >= self.daily_budget_usd:
            return f"SYSTEMONE_BUDGET_EXCEEDED: daily est ${snap['day_usd_est']:.4f} >= ${self.daily_budget_usd:.2f}"
        if self.monthly_budget_usd > 0 and snap["month_usd_est"] >= self.monthly_budget_usd:
            return f"SYSTEMONE_BUDGET_EXCEEDED: monthly est ${snap['month_usd_est']:.4f} >= ${self.monthly_budget_usd:.2f}"
        return None

    def _write_usage_snapshot(self, snap: dict[str, Any]) -> None:
        try:
            self.usage_path.parent.mkdir(parents=True, exist_ok=True)
            tmp = self.usage_path.with_suffix(".tmp")
            tmp.write_text(json.dumps(snap, indent=2), encoding="utf-8")
            tmp.replace(self.usage_path)
        except OSError as exc:
            if os.environ.get("SYSTEMONE_VERBOSE") == "1":
                sys.stderr.write(f"[systemone] usage_state_flush_error: {exc}\n")

    def flush_usage(self) -> None:
        with self.lock:
            self._roll_windows_locked()
            self._last_flush = time.time()
            snap = dict(self.budget_state)
        self._write_usage_snapshot(snap)

    def record_usage(self, input_tokens: int) -> None:
        now = time.time()
        with self.lock:
            self._roll_windows_locked()
            self.budget_state["day_input_tokens"] += max(0, int(input_tokens))
            self.budget_state["month_input_tokens"] += max(0, int(input_tokens))
            self.budget_state["day_requests"] += 1
            self.budget_state["month_requests"] += 1
            if (now - self._last_flush) >= 1.0:
                self._last_flush = now
                snap: dict[str, Any] | None = dict(self.budget_state)
            else:
                snap = None
        if snap is not None:
            self._write_usage_snapshot(snap)

    def record_latency(self, ms: float) -> None:
        if math.isfinite(ms) and ms >= 0.0:
            with self.lock:
                self._latencies_ms.append(round(ms, 2))

    def latency_snapshot(self) -> dict[str, Any]:
        with self.lock:
            vals = sorted(self._latencies_ms)
        if not vals:
            return {"samples": 0, "p50": 0.0, "p95": 0.0}
        n = len(vals)
        p50 = vals[min(n - 1, int(0.50 * (n - 1)))]
        p95 = vals[min(n - 1, int(0.95 * (n - 1)))]
        return {"samples": n, "p50": p50, "p95": p95}

    def record_client_disconnect(self) -> None:
        with self.lock:
            self.client_disconnects += 1

    def check_circuit_open(self) -> float | None:
        now = time.monotonic()
        with self.lock:
            if self._cb_open_until > now:
                return self._cb_open_until - now
            return None

    def record_upstream_success(self) -> None:
        with self.lock:
            self._cb_consecutive_failures = 0
            self._cb_open_until = 0.0

    def record_upstream_transient_failure(self) -> None:
        now = time.monotonic()
        with self.lock:
            self._cb_consecutive_failures += 1
            if self._cb_consecutive_failures >= self.cb_failure_threshold:
                self._cb_open_until = now + self.cb_cooldown_sec
                self._cb_trips += 1

    def circuit_snapshot(self) -> dict[str, Any]:
        now = time.monotonic()
        with self.lock:
            rem = max(0.0, self._cb_open_until - now)
            return {
                "open": rem > 0.0,
                "remaining_sec": round(rem, 2),
                "consecutive_failures": self._cb_consecutive_failures,
                "threshold": self.cb_failure_threshold,
                "cooldown_sec": self.cb_cooldown_sec,
                "trips": self._cb_trips,
            }

    def cache_get(self, key: str) -> dict[str, Any] | None:
        now = time.time()
        with self.lock:
            entry = self.cache.get(key)
            if not entry:
                self.cache_misses += 1
                return None
            ts, val = entry
            if (now - ts) > CACHE_TTL_SEC:
                self.cache.pop(key, None)
                self.cache_evictions += 1
                self.cache_misses += 1
                return None
            self.cache.move_to_end(key)
            self.cache_hits += 1
            return val

    def cache_put(self, key: str, val: dict[str, Any]) -> None:
        with self.lock:
            self.cache[key] = (time.time(), val)
            self.cache.move_to_end(key)
            while len(self.cache) > CACHE_MAX:
                self.cache.popitem(last=False)
                self.cache_evictions += 1


class _ReusableThreadingHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True

    def __init__(self, server_address: tuple[str, int], RequestHandlerClass: Any, proxy_state: SystemOneProxyState | None = None) -> None:
        self._proxy_state = proxy_state
        super().__init__(server_address, RequestHandlerClass)

    def handle_error(self, request: Any, client_address: Any) -> None:
        exc = sys.exc_info()[1]
        if isinstance(exc, (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, TimeoutError)):
            if self._proxy_state is not None:
                self._proxy_state.record_client_disconnect()
            if os.environ.get("SYSTEMONE_VERBOSE") == "1":
                sys.stderr.write(f"[systemone] client_disconnect {client_address}: {type(exc).__name__}\n")
            return
        super().handle_error(request, client_address)


def make_handler(proxy_state: SystemOneProxyState):
    class Handler(http.server.BaseHTTPRequestHandler):
        def setup(self) -> None:
            super().setup()
            try:
                cfg_timeout = float(proxy_state.cfg.get("timeout_sec", UPSTREAM_TIMEOUT_SEC))
                self.connection.settimeout(max(cfg_timeout + 2.0, 8.0))
            except OSError as exc:
                if os.environ.get("SYSTEMONE_VERBOSE") == "1":
                    sys.stderr.write(f"[systemone] socket_timeout_setup_error: {exc}\n")

        def log_message(self, fmt: str, *args: Any) -> None:
            if os.environ.get("SYSTEMONE_VERBOSE") == "1":
                sys.stderr.write(f"[systemone] {fmt % args}\n")

        def _send_json(self, status: int, obj: dict[str, Any], *, extra_headers: dict[str, str] | None = None) -> bool:
            if _is_client_disconnected(self.connection):
                proxy_state.record_client_disconnect()
                return False
            raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            try:
                self.send_response(status)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(raw)))
                if extra_headers:
                    for hk, hv in extra_headers.items():
                        self.send_header(hk, hv)
                self.end_headers()
                self.wfile.write(raw)
                return True
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, TimeoutError, OSError) as exc:
                proxy_state.record_client_disconnect()
                if os.environ.get("SYSTEMONE_VERBOSE") == "1":
                    sys.stderr.write(f"[systemone] send_client_disconnected: {type(exc).__name__}\n")
                return False

        def _require_auth(self) -> bool:
            auth_token = str(proxy_state.cfg.get("auth_token") or "").strip()
            if is_authorized_request(self.headers, auth_token):
                return True
            self._send_json(
                401,
                {
                    "ok": False,
                    "api_version": API_VERSION,
                    "code": "SYSTEMONE_UNAUTHORIZED",
                    "error": "UNAUTHORIZED",
                    "detail": "Valid loopback Bearer token required.",
                },
                extra_headers={"WWW-Authenticate": "Bearer"},
            )
            return False

        def do_GET(self) -> None:  # noqa: N802
            route = self.path.split("?", 1)[0].rstrip("/")
            if route in {"/health", ""}:
                cfg = proxy_state.cfg
                backend = canonical_backend(cfg["backend"])
                banned = check_banned_vendor(backend, cfg["model"])
                if banned:
                    self._send_json(403, {"ok": False, "api_version": API_VERSION, "code": "SYSTEMONE_CLAUDE_BANNED", "detail": banned})
                    return
                key_ok = (
                    backend == "deterministic-test"
                    or (backend == "gemini-decisions" and bool(cfg.get("gemini_api_key")))
                    or (backend == "cloudflare-clef" and bool(cfg.get("cf_account_id")) and bool(cfg.get("cf_api_token")))
                    or (backend == "typesafe-jev" and bool(cfg.get("typesafe_api_key")))
                    or (backend == "deepseek-decisions" and bool(cfg.get("deepseek_api_key")))
                    or (backend == "openrouter-sys1" and bool(cfg.get("openrouter_api_key")))
                )
                auth_token = str(cfg.get("auth_token") or "").strip()
                auth_required = bool(auth_token)
                if auth_required and not is_authorized_request(self.headers, auth_token):
                    self._send_json(200, {
                        "ok": True,
                        "status": "ok",
                        "api_version": API_VERSION,
                        "service": "antigravity-agi-systemone-proxy",
                        "ready": key_ok,
                        "auth_required": True,
                        "redacted": True,
                    })
                    return
                is_gd2 = backend == "gemini-decisions" and "decision" in str(cfg["model"]).lower()
                extra_allowed = _parse_allowed_models(cfg.get("allowed_models"))
                allowed_models = [cfg["model"], *[m for m in extra_allowed if m != cfg["model"]]]
                self._send_json(200, {
                    "ok": True,
                    "status": "ok",
                    "api_version": API_VERSION,
                    "service": "antigravity-agi-systemone-proxy",
                    "runtime": "gemini-decisions-api" if is_gd2 else backend,
                    "backend": backend,
                    "model": cfg["model"],
                    "allowed_models": allowed_models,
                    "model_aliases": _parse_model_aliases(cfg.get("model_aliases")),
                    "extract_model": cfg.get("extract_model") or DEFAULT_CLAIRIC_MODEL,
                    "modalities": ["text", "image", "audio", "video", "pdf"] if is_gd2 else ["text", "image"],
                    "image_contract": "multipart/form-data: image[] + request",
                    "media_contract": "multipart/form-data (image[], audio[]) | JSON data:image/* & data:audio/* inline URIs",
                    "state_char_cap": STATE_CHAR_CLAMP,
                    "timeout_sec": float(cfg.get("timeout_sec", UPSTREAM_TIMEOUT_SEC)),
                    "max_input_tokens": 262144 if is_gd2 else 16384,
                    "model_batch_size": 1000 if is_gd2 else 16,
                    "endpoints": ["/health", "/v1/models", "/v1/systemone", "/v1/extract"],
                    "auth_required": auth_required,
                    "credentials_configured": key_ok,
                    "ready": key_ok,
                    "uptime_sec": round(time.time() - proxy_state.started_at, 1),
                    "requests_served": proxy_state.requests_served,
                    "cache_hits": proxy_state.cache_hits,
                    "cache_misses": proxy_state.cache_misses,
                    "cache_evictions": proxy_state.cache_evictions,
                    "client_disconnects": proxy_state.client_disconnects,
                    "latency_ms": proxy_state.latency_snapshot(),
                    "circuit_breaker": proxy_state.circuit_snapshot(),
                    "budget": proxy_state.budget_snapshot(),
                })
                return
            if route == "/v1/models":
                if not self._require_auth():
                    return
                cfg = proxy_state.cfg
                extra_allowed = _parse_allowed_models(cfg.get("allowed_models"))
                allowed_models = [cfg["model"], *[m for m in extra_allowed if m != cfg["model"]]]
                self._send_json(200, {
                    "api_version": API_VERSION,
                    "model": cfg["model"],
                    "allowed_models": allowed_models,
                    "model_aliases": _parse_model_aliases(cfg.get("model_aliases")),
                    "backend": canonical_backend(cfg["backend"]),
                    "loaded": True,
                    "max_options": 255,
                    "max_questions": 1000,
                    "max_input_tokens": 262144,
                })
                return
            self._send_json(404, {"ok": False, "api_version": API_VERSION, "error": "NOT_FOUND"})

        def do_POST(self) -> None:  # noqa: N802
            route = self.path.split("?", 1)[0].rstrip("/")
            if route not in {"/v1/systemone", "/v1/extract"}:
                self._send_json(404, {"ok": False, "api_version": API_VERSION, "error": "NOT_FOUND"})
                return
            if not self._require_auth():
                return
            t0 = time.perf_counter()
            try:
                clen = int(self.headers.get("Content-Length") or "0")
            except ValueError:
                self._send_json(400, {"ok": False, "api_version": API_VERSION, "error": "BAD_CONTENT_LENGTH"})
                return
            if clen <= 0 or clen > 20 * 1024 * 1024:
                self._send_json(400, {"ok": False, "api_version": API_VERSION, "error": "BAD_CONTENT_LENGTH"})
                return
            try:
                raw_body = self.rfile.read(clen)
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, TimeoutError, OSError):
                proxy_state.record_client_disconnect()
                return
            ctype = (self.headers.get("Content-Type") or "").lower()
            images: list[tuple[str, bytes]] = []
            audios: list[tuple[str, bytes]] = []
            if "multipart/form-data" in ctype:
                req_obj, images, audios = parse_multipart_request_media(self.headers.get("Content-Type") or "", raw_body)
            else:
                try:
                    req_obj = json.loads(raw_body.decode("utf-8", errors="replace"))
                except json.JSONDecodeError:
                    self._send_json(400, {"ok": False, "api_version": API_VERSION, "error": "BAD_JSON"})
                    return

            if not isinstance(req_obj, dict):
                self._send_json(400, {"ok": False, "api_version": API_VERSION, "error": "BAD_JSON_OBJECT"})
                return

            cfg = proxy_state.cfg
            backend = canonical_backend(cfg["backend"])
            req_model = str(req_obj.get("model") or "")
            banned = check_banned_vendor(backend, cfg["model"], req_model)
            if banned:
                self._send_json(403, {"ok": False, "api_version": API_VERSION, "code": "SYSTEMONE_CLAUDE_BANNED", "detail": banned})
                return

            effective_model, aliased_from, model_err = resolve_requested_model(cfg, req_model, route=route)
            if model_err is not None:
                self._send_json(400, model_err)
                return
            banned_effective = check_banned_vendor(backend, effective_model, req_model)
            if banned_effective:
                self._send_json(403, {"ok": False, "api_version": API_VERSION, "code": "SYSTEMONE_CLAUDE_BANNED", "detail": banned_effective})
                return

            raw_state = req_obj.get("state") if "state" in req_obj else req_obj.get("input", "")
            images.extend(_collect_json_media_items(req_obj.get("images"), DATA_URI_IMAGE_RE, "image/png"))
            audios.extend(_collect_json_media_items(req_obj.get("audios"), DATA_URI_AUDIO_RE, "audio/mpeg"))
            audios.extend(_collect_json_media_items(req_obj.get("audio"), DATA_URI_AUDIO_RE, "audio/mpeg"))
            state_txt, images, audios = _extract_state_and_inline_media(raw_state, extra_images=images, extra_audios=audios)
            eff_timeout = _resolve_request_timeout(self.headers, req_obj, cfg)

            if route == "/v1/extract":
                fields = req_obj.get("fields")
                if not isinstance(fields, dict):
                    self._send_json(400, {"ok": False, "api_version": API_VERSION, "error": "MISSING_FIELDS_DICT"})
                    return
                cancel_ctx = _RequestCancelContext()
                done_evt = threading.Event()
                watcher = threading.Thread(
                    target=_watch_client_disconnect,
                    args=(self.connection, cancel_ctx, done_evt),
                    daemon=True,
                )
                watcher.start()
                try:
                    extracted = call_clairic_extract(
                        cfg,
                        state_txt,
                        fields,
                        model_override=effective_model,
                        timeout_sec=eff_timeout,
                        cancel_ctx=cancel_ctx,
                    )
                    proxy_state.requests_served += 1
                    ms = round((time.perf_counter() - t0) * 1000, 2)
                    proxy_state.record_latency(ms)
                    resp_extract: dict[str, Any] = {
                        "ok": True,
                        "api_version": API_VERSION,
                        "backend": backend,
                        "model": effective_model,
                        "fields": extracted,
                        "latency_ms": ms,
                    }
                    if aliased_from:
                        resp_extract["aliased_from"] = aliased_from
                    self._send_json(200, resp_extract)
                except _ClientDisconnectedError:
                    proxy_state.record_client_disconnect()
                except _UpstreamTimeoutError as exc:
                    self._send_json(504, {
                        "ok": False,
                        "api_version": API_VERSION,
                        "code": "SYSTEMONE_UPSTREAM_TIMEOUT",
                        "backend": backend,
                        "detail": str(exc),
                    })
                except Exception as exc:
                    self._send_json(503, {
                        "ok": False,
                        "api_version": API_VERSION,
                        "code": "SYSTEMONE_EXTRACT_UNAVAILABLE",
                        "backend": backend,
                        "detail": f"{type(exc).__name__}: {exc}",
                    })
                finally:
                    done_evt.set()
                return

            if not isinstance(req_obj.get("questions"), dict):
                self._send_json(400, {"ok": False, "api_version": API_VERSION, "error": "MISSING_QUESTIONS_DICT"})
                return

            questions = req_obj["questions"]
            if not questions:
                empty_resp: dict[str, Any] = {
                    "ok": True,
                    "api_version": API_VERSION,
                    "backend": backend,
                    "model": effective_model,
                    "answers": {},
                    "usage": {"input_tokens": 0, "total_input_tokens": 0, "total_output_tokens": 0, "total_ms": 0.0},
                    "latency_ms": 0.0,
                }
                if aliased_from:
                    empty_resp["aliased_from"] = aliased_from
                self._send_json(200, empty_resp)
                return

            cache_key = ""
            if not images and not audios:
                canonical = json.dumps(
                    {
                        "v": API_VERSION,
                        "b": backend,
                        "m": effective_model,
                        "cv": str(req_obj.get("card_version") or ""),
                        "pv": str(req_obj.get("prompt_version") or ""),
                        "pkv": str(req_obj.get("packet_version") or ""),
                        "s": state_txt,
                        "q": questions,
                    },
                    sort_keys=True,
                )
                cache_key = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
                cached = proxy_state.cache_get(cache_key)
                if cached is not None:
                    proxy_state.requests_served += 1
                    ms = round((time.perf_counter() - t0) * 1000, 2)
                    proxy_state.record_latency(ms)
                    c_usage = dict(cached.get("usage") or {"input_tokens": 0, "total_input_tokens": 0, "total_output_tokens": 0})
                    c_usage["total_ms"] = ms
                    cached_out = {**cached, "usage": c_usage, "cached": True, "latency_ms": ms}
                    if aliased_from:
                        cached_out["aliased_from"] = aliased_from
                    self._send_json(200, cached_out)
                    return

            budget_err = proxy_state.check_budget_exceeded()
            if budget_err:
                self._send_json(429, {
                    "ok": False,
                    "api_version": API_VERSION,
                    "code": "SYSTEMONE_BUDGET_EXCEEDED",
                    "backend": backend,
                    "detail": budget_err,
                })
                return

            cb_remaining = proxy_state.check_circuit_open()
            if cb_remaining is not None:
                self._send_json(
                    503,
                    {
                        "ok": False,
                        "api_version": API_VERSION,
                        "code": "SYSTEMONE_CIRCUIT_OPEN",
                        "backend": backend,
                        "retry_after_sec": round(cb_remaining, 2),
                        "detail": f"Upstream circuit breaker open for {cb_remaining:.2f}s after consecutive transient errors.",
                    },
                    extra_headers={"Retry-After": str(max(1, int(math.ceil(cb_remaining))))},
                )
                return

            eff_cfg = cfg if effective_model == cfg.get("model") else {**cfg, "model": effective_model}
            cancel_ctx = _RequestCancelContext()
            done_evt = threading.Event()
            watcher = threading.Thread(
                target=_watch_client_disconnect,
                args=(self.connection, cancel_ctx, done_evt),
                daemon=True,
            )
            watcher.start()
            try:
                raw_answers, usage = call_upstream_backend_with_usage(
                    eff_cfg,
                    state_txt,
                    questions,
                    images=images,
                    audios=audios,
                    timeout_sec=eff_timeout,
                    cancel_ctx=cancel_ctx,
                )
                proxy_state.record_upstream_success()
                norm = normalize_answers(questions, raw_answers if isinstance(raw_answers, dict) else {})
                ms = round((time.perf_counter() - t0) * 1000, 2)
                proxy_state.record_latency(ms)
                usage = dict(usage or {})
                usage.setdefault("input_tokens", int(usage.get("total_input_tokens", 0)))
                usage.setdefault("total_input_tokens", int(usage["input_tokens"]))
                usage.setdefault("total_output_tokens", 0)
                usage["total_ms"] = ms
                proxy_state.record_usage(int(usage["input_tokens"]))
                resp_obj: dict[str, Any] = {
                    "ok": True,
                    "api_version": API_VERSION,
                    "backend": backend,
                    "model": effective_model,
                    "answers": norm,
                    "usage": usage,
                    "cached": False,
                    "latency_ms": ms,
                }
                if cache_key:
                    proxy_state.cache_put(cache_key, resp_obj)
                resp_out = {**resp_obj, "aliased_from": aliased_from} if aliased_from else resp_obj
                proxy_state.requests_served += 1
                self._send_json(200, resp_out)
            except _ClientDisconnectedError:
                proxy_state.record_client_disconnect()
            except _UpstreamTimeoutError as exc:
                proxy_state.record_upstream_transient_failure()
                self._send_json(504, {
                    "ok": False,
                    "api_version": API_VERSION,
                    "code": "SYSTEMONE_UPSTREAM_TIMEOUT",
                    "backend": backend,
                    "detail": str(exc),
                })
            except _UpstreamHttpError as exc:
                if exc.status == 429 or exc.status >= 500:
                    proxy_state.record_upstream_transient_failure()
                self._send_json(503, {
                    "ok": False,
                    "api_version": API_VERSION,
                    "code": "SYSTEMONE_BACKEND_UNAVAILABLE",
                    "backend": backend,
                    "upstream_status": exc.status,
                    "detail": f"{type(exc).__name__}: {exc}",
                })
            except Exception as exc:
                proxy_state.record_upstream_transient_failure()
                self._send_json(503, {
                    "ok": False,
                    "api_version": API_VERSION,
                    "code": "SYSTEMONE_BACKEND_UNAVAILABLE",
                    "backend": backend,
                    "detail": f"{type(exc).__name__}: {exc}",
                })
            finally:
                done_evt.set()

    return Handler


def create_server(cfg: dict[str, Any] | None = None) -> tuple[http.server.ThreadingHTTPServer, SystemOneProxyState]:
    c = dict(cfg or load_runtime_config())
    c["backend"] = canonical_backend(str(c.get("backend") or "gemini-decisions"))
    banned = check_banned_vendor(c["backend"], str(c.get("model") or ""))
    if banned:
        raise ValueError(banned)
    pstate = SystemOneProxyState(c)
    httpd = _ReusableThreadingHTTPServer((c["host"], int(c["port"])), make_handler(pstate), proxy_state=pstate)
    return httpd, pstate


def main() -> int:
    parser = argparse.ArgumentParser(description="Antigravity AGI System One Decisions API Proxy (:8090)")
    parser.add_argument("--host", default=None)
    parser.add_argument("--port", type=int, default=None)
    parser.add_argument("--backend", default=None)
    parser.add_argument("--model", default=None)
    args = parser.parse_args()

    cfg = load_runtime_config()
    if args.host:
        cfg["host"] = args.host
    if args.port:
        cfg["port"] = args.port
    if args.backend:
        cfg["backend"] = canonical_backend(args.backend)
        if not args.model:
            cfg["model"] = DEFAULT_MODELS.get(cfg["backend"], cfg["model"])
    if args.model:
        cfg["model"] = args.model.strip()

    try:
        httpd, pstate = create_server(cfg)
    except ValueError as exc:
        print(json.dumps({"ok": False, "code": "SYSTEMONE_CLAUDE_BANNED", "detail": str(exc)}), file=sys.stderr)
        return 2

    def _stop(_sig: int, _frame: Any) -> None:
        threading.Thread(target=httpd.shutdown, daemon=True).start()

    signal.signal(signal.SIGTERM, _stop)
    signal.signal(signal.SIGINT, _stop)

    print(
        json.dumps({
            "ok": True,
            "api_version": API_VERSION,
            "listening": f"http://{cfg['host']}:{cfg['port']}",
            "backend": cfg["backend"],
            "model": cfg["model"],
            "auth_required": bool(str(cfg.get("auth_token") or "").strip()),
        }),
        flush=True,
    )
    try:
        httpd.serve_forever()
    finally:
        pstate.flush_usage()
        httpd.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
