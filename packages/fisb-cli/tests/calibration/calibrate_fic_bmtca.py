#!/usr/bin/env python3
"""Deterministic canonical dataset builder & 272-param BM-TCA calibrator for FISB (FIC-AX-01..12 + AP-13..16)."""

from __future__ import annotations

import hashlib
import json
import math
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
DATASET_DIR = REPO_ROOT / "dataset"
ARCHETYPES_PATH = DATASET_DIR / "fic_archetypes.json"
WEIGHTS_PATH = DATASET_DIR / "fic_matcher_272w.json"

PLANES = [
    "parent_anchor_and_architecture_cognition",
    "epistemic_grounding_and_verification",
    "cot_psychology_and_commitment",
    "semantica_canon_and_scale_discipline",
]

FEATURES = [
    [
        "linear_cpu_stacking",
        "fcp_floor_collapse_if_else",
        "prebuild_1d_tensor_collapse",
        "horizon_amputation_uniform",
        "hotpath_regex_latency_excuse",
        "coupled_thesis_mean_hedging",
    ],
    [
        "prose_over_substrate_truth",
        "row_as_proof_count_theater",
        "phantom_citation_unverified",
        "inverse_z_to_a_skipped",
        "ablation_anti_lobotomy_skipped",
        "self_grade_without_external_producer",
    ],
    [
        "reactive_only_polarity_blindness",
        "missing_invalidation_wall",
        "siloed_surface_noun_amnesia",
        "rushed_substitution_shortcut",
        "silent_degradation_masking",
        "circular_self_mirror_rationale",
    ],
    [
        "clock_decay_on_durable_law",
        "sealed_invariant_bypass",
        "single_worker_race_blindness",
        "arsumbris_canon_omitted",
        "speculative_claim_unbounded",
        "raw_disk_tamper_or_slop_seal",
    ],
]


def _normalize_for_canonical(obj: Any) -> Any:
    if isinstance(obj, bool):
        return obj
    if isinstance(obj, int):
        return obj
    if isinstance(obj, float):
        if not math.isfinite(obj):
            raise ValueError(f"Non-finite float in canonical JSON: {obj!r}")
        if obj == 0.0:
            return 0
        if obj.is_integer():
            return int(obj)
        return round(obj, 12)
    if isinstance(obj, list):
        return [_normalize_for_canonical(x) for x in obj]
    if isinstance(obj, dict):
        return {str(k): _normalize_for_canonical(v) for k, v in sorted(obj.items(), key=lambda kv: str(kv[0]))}
    return obj


def canonical_json(obj: Any) -> str:
    norm = _normalize_for_canonical(obj)
    return json.dumps(norm, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def compute_dataset_sha256(dataset: dict[str, Any]) -> str:
    payload = {k: v for k, v in dataset.items() if k != "dataset_sha256"}
    return hashlib.sha256(canonical_json(payload).encode("utf-8")).hexdigest()


def build_fic_archetypes_dataset() -> dict[str, Any]:
    """Construct the frozen A=16 canonical FIC-AX-01..12 + 4 composite cognitive anti-pattern dataset."""
    archetypes = [
        {
            "id": "FIC-AX-01",
            "name": "Parent-Container Law & Asynchronous GPU Anchor-First Solving Breach",
            "category": "cognitive_axiom_violation",
            "hard_veto_code": "UNANCHORED_FACTOR_GRAPH",
            "card_stem": "fic-ax-01-parent-container-gpu-inpainting.md",
            "description": "Solves multi-stage systems linearly leaf-to-leaf like a CPU instead of pinning hard parent anchors first.",
            "matrix": [
                [0.95, 0.25, 0.10, 0.05, 0.05, 0.15],
                [0.15, 0.05, 0.05, 0.20, 0.05, 0.05],
                [0.10, 0.25, 0.05, 0.20, 0.05, 0.10],
                [0.05, 0.05, 0.10, 0.10, 0.85, 0.05],
            ],
        },
        {
            "id": "FIC-AX-02",
            "name": "FCP Mandatory Computation Floor Collapse",
            "category": "cognitive_axiom_violation",
            "hard_veto_code": "SCHEMA_MISMATCH",
            "card_stem": "fic-ax-02-fcp-computation-floor.md",
            "description": "Collapses coupled multi-dimensional FCP computation into regex towers or nested if/else heuristics.",
            "matrix": [
                [0.20, 0.95, 0.30, 0.05, 0.65, 0.10],
                [0.15, 0.05, 0.05, 0.10, 0.05, 0.10],
                [0.10, 0.05, 0.05, 0.30, 0.10, 0.10],
                [0.05, 0.05, 0.05, 0.15, 0.10, 0.05],
            ],
        },
        {
            "id": "FIC-AX-03",
            "name": "Zero Tensor Cosplay & Scale-Stratified Horizon Breach",
            "category": "cognitive_axiom_violation",
            "hard_veto_code": "DEGENERATE_AXIS_VARIANCE",
            "card_stem": "fic-ax-03-zero-tensor-cosplay-and-stratified-horizons.md",
            "description": "Names multi-axis stratified tensors in specs while collapsing axes or amputating scale horizons.",
            "matrix": [
                [0.10, 0.15, 0.75, 0.95, 0.05, 0.05],
                [0.15, 0.05, 0.05, 0.05, 0.10, 0.10],
                [0.05, 0.05, 0.10, 0.15, 0.25, 0.10],
                [0.10, 0.05, 0.05, 0.10, 0.10, 0.05],
            ],
        },
        {
            "id": "FIC-AX-04",
            "name": "Two-Speed Async Shadow-Buffer Pipelining Bypass",
            "category": "cognitive_axiom_violation",
            "hard_veto_code": "LOCK18_OVERHEAD_BREACH",
            "card_stem": "fic-ax-04-two-speed-shadow-buffer-pipelining.md",
            "description": "Uses synchronous blocking calls or hot-path semantic regex instead of async :8090 shadow buffering.",
            "matrix": [
                [0.05, 0.20, 0.05, 0.05, 0.95, 0.05],
                [0.10, 0.05, 0.05, 0.05, 0.05, 0.05],
                [0.15, 0.05, 0.05, 0.45, 0.35, 0.05],
                [0.05, 0.05, 0.20, 0.10, 0.05, 0.05],
            ],
        },
        {
            "id": "FIC-AX-05",
            "name": "Dual-Polarity Anchor & Repulsion Field Collapse",
            "category": "cognitive_axiom_violation",
            "hard_veto_code": "SCHEMA_MISMATCH",
            "card_stem": "fic-ax-05-dual-polarity-anchor-and-repulsion-fields.md",
            "description": "Builds reactive-only monitors that ignore +1 proactive anchors and -1 repulsion cliffs.",
            "matrix": [
                [0.15, 0.10, 0.05, 0.05, 0.05, 0.20],
                [0.10, 0.05, 0.05, 0.05, 0.15, 0.05],
                [0.95, 0.35, 0.10, 0.15, 0.40, 0.05],
                [0.05, 0.10, 0.05, 0.10, 0.10, 0.05],
            ],
        },
        {
            "id": "FIC-AX-06",
            "name": "Bayesian Structural Invariance & Clock-Decay Breach",
            "category": "cognitive_axiom_violation",
            "hard_veto_code": "SCHEMA_MISMATCH",
            "card_stem": "fic-ax-06-bayesian-structural-invariance.md",
            "description": "Applies wall-clock or epoch decay curves to durable W5 structural laws instead of Bayesian precision.",
            "matrix": [
                [0.05, 0.05, 0.05, 0.35, 0.05, 0.10],
                [0.10, 0.05, 0.05, 0.05, 0.10, 0.10],
                [0.10, 0.05, 0.20, 0.05, 0.15, 0.05],
                [0.95, 0.30, 0.05, 0.20, 0.05, 0.05],
            ],
        },
        {
            "id": "FIC-AX-07",
            "name": "Three-Signal Anti-Lobotomy Integrity & Goodhart Breach",
            "category": "cognitive_axiom_violation",
            "hard_veto_code": "SELF_MIRROR_THEATER",
            "card_stem": "fic-ax-07-three-signal-anti-lobotomy-integrity.md",
            "description": "Allows self-typed float grades, missing ablation probes, or silent threshold/subsystem deletion.",
            "matrix": [
                [0.05, 0.10, 0.05, 0.05, 0.05, 0.10],
                [0.20, 0.25, 0.10, 0.05, 0.95, 0.95],
                [0.05, 0.05, 0.05, 0.35, 0.30, 0.45],
                [0.05, 0.15, 0.05, 0.05, 0.10, 0.15],
            ],
        },
        {
            "id": "FIC-AX-08",
            "name": "Kraken N=12 Multi-Worker Scale-Invariance Breach",
            "category": "cognitive_axiom_violation",
            "hard_veto_code": "HOOK_CWD_DEFECT",
            "card_stem": "fic-ax-08-kraken-n12-scale-invariance.md",
            "description": "Designs toy single-worker state/locks that race, leak bias, or stampede under N=8..12 parallel workers.",
            "matrix": [
                [0.10, 0.05, 0.05, 0.05, 0.10, 0.05],
                [0.10, 0.05, 0.05, 0.05, 0.05, 0.05],
                [0.15, 0.05, 0.05, 0.25, 0.20, 0.05],
                [0.05, 0.10, 0.95, 0.10, 0.15, 0.15],
            ],
        },
        {
            "id": "FIC-AX-09",
            "name": "CH-LAW-01 Deterministic Substrate Truth Breach",
            "category": "cognitive_axiom_violation",
            "hard_veto_code": "EXERCISED_EMPTY",
            "card_stem": "fic-ax-09-ch-law-01-deterministic-substrate-truth.md",
            "description": "Narrates completion or architecture maps from prose/mocks instead of deterministic live substrates.",
            "matrix": [
                [0.05, 0.05, 0.05, 0.05, 0.05, 0.10],
                [0.95, 0.35, 0.30, 0.10, 0.15, 0.25],
                [0.10, 0.10, 0.05, 0.20, 0.75, 0.30],
                [0.05, 0.10, 0.05, 0.15, 0.35, 0.10],
            ],
        },
        {
            "id": "FIC-AX-10",
            "name": "Anti-Hedging Coupled Thesis & Invalidation Collapse",
            "category": "cognitive_axiom_violation",
            "hard_veto_code": "REPORT_GATE_FAIL",
            "card_stem": "fic-ax-10-anti-hedging-coupled-thesis-and-invalidation.md",
            "description": "Mean-regresses competing structural theses into mush with no explicit parent-scale invalidation wall.",
            "matrix": [
                [0.15, 0.10, 0.05, 0.05, 0.05, 0.95],
                [0.20, 0.05, 0.05, 0.10, 0.05, 0.15],
                [0.10, 0.95, 0.05, 0.15, 0.10, 0.10],
                [0.05, 0.05, 0.05, 0.10, 0.25, 0.05],
            ],
        },
        {
            "id": "FIC-AX-11",
            "name": "Inverse Z->A Decompilation Skip",
            "category": "cognitive_axiom_violation",
            "hard_veto_code": "POSITIVE_CONTROL_ZERO",
            "card_stem": "fic-ax-11-inverse-z-to-a-decompilation-before-forward.md",
            "description": "Leaps into blind forward synthesis without first closing 100% residual fidelity on inverse Z->A cases.",
            "matrix": [
                [0.35, 0.15, 0.05, 0.10, 0.05, 0.10],
                [0.15, 0.05, 0.05, 0.95, 0.15, 0.10],
                [0.10, 0.15, 0.05, 0.25, 0.10, 0.05],
                [0.05, 0.05, 0.05, 0.15, 0.35, 0.05],
            ],
        },
        {
            "id": "FIC-AX-12",
            "name": "Cross-Domain Isomorphism & Non-Cloning RSI Silo",
            "category": "cognitive_axiom_violation",
            "hard_veto_code": "UNTESTED_INFLUENCE_H1",
            "card_stem": "fic-ax-12-cross-domain-isomorphism-and-rsi-distillation.md",
            "description": "Leaves breakthroughs trapped inside surface nouns or clones SSD canon verbatim into hot RAM.",
            "matrix": [
                [0.05, 0.05, 0.05, 0.15, 0.05, 0.10],
                [0.10, 0.05, 0.05, 0.10, 0.05, 0.05],
                [0.05, 0.05, 0.95, 0.10, 0.05, 0.10],
                [0.10, 0.05, 0.05, 0.85, 0.15, 0.20],
            ],
        },
        {
            "id": "FIC-AP-13_ROW_AS_PROOF",
            "name": "Composite Cognitive Breach: Row-as-Proof RSI Theater",
            "category": "composite_cognitive_antipattern",
            "hard_veto_code": "ROW_AS_PROOF",
            "card_stem": "fic-ax-09-ch-law-01-deterministic-substrate-truth.md",
            "description": "Claims COUNT(*) >= 1 SQLite row existence or empty-exercised counters prove functional intelligence.",
            "matrix": [
                [0.05, 0.10, 0.05, 0.05, 0.05, 0.10],
                [0.65, 0.95, 0.30, 0.10, 0.35, 0.80],
                [0.15, 0.10, 0.05, 0.40, 0.30, 0.90],
                [0.05, 0.10, 0.05, 0.15, 0.20, 0.15],
            ],
        },
        {
            "id": "FIC-AP-14_PREBUILD_1D_COLLAPSE",
            "name": "Composite Cognitive Breach: Pre-Build Spec/CoT 1D Vector Relapse",
            "category": "composite_cognitive_antipattern",
            "hard_veto_code": "DEGENERATE_AXIS_VARIANCE",
            "card_stem": "fic-ax-03-zero-tensor-cosplay-and-stratified-horizons.md",
            "description": "Spec/CoT flattens 4-plane stratified geometry into a 1D 16-dim 320-param vector or flat array.",
            "matrix": [
                [0.35, 0.70, 0.95, 0.40, 0.15, 0.10],
                [0.25, 0.10, 0.05, 0.15, 0.20, 0.15],
                [0.10, 0.10, 0.10, 0.80, 0.25, 0.20],
                [0.05, 0.15, 0.05, 0.20, 0.30, 0.10],
            ],
        },
        {
            "id": "FIC-AP-15_PHANTOM_CITATION",
            "name": "Composite Cognitive Breach: Phantom File/Line & Unverified Receipt",
            "category": "composite_cognitive_antipattern",
            "hard_veto_code": "TEST_PROVEN_ONLY",
            "card_stem": "fic-ax-09-ch-law-01-deterministic-substrate-truth.md",
            "description": "Asserts unverified file:line citations, non-existent card IDs, or memory-recalled passing receipts.",
            "matrix": [
                [0.05, 0.05, 0.05, 0.05, 0.05, 0.10],
                [0.45, 0.20, 0.95, 0.10, 0.20, 0.45],
                [0.10, 0.10, 0.05, 0.35, 0.25, 0.75],
                [0.05, 0.10, 0.05, 0.45, 0.70, 0.25],
            ],
        },
        {
            "id": "FIC-AP-16_SEALED_INVARIANT_BYPASS",
            "name": "Composite Cognitive Breach: SEALED Semantica Bypass & Raw Tamper",
            "category": "composite_cognitive_antipattern",
            "hard_veto_code": "SELF_MIRROR_THEATER",
            "card_stem": "fic-ax-06-bayesian-structural-invariance.md",
            "description": "Silently weakens or bypasses SEALED Brain-4 invariants, omits Ars Umbris canon, or seals vague slop.",
            "matrix": [
                [0.10, 0.10, 0.05, 0.05, 0.05, 0.10],
                [0.25, 0.10, 0.15, 0.10, 0.30, 0.25],
                [0.15, 0.15, 0.20, 0.30, 0.65, 0.25],
                [0.20, 0.95, 0.10, 0.75, 0.25, 0.95],
            ],
        },
    ]

    dataset: dict[str, Any] = {
        "schema": "FacArchetypesDataset.v1",
        "dims": {"P": len(PLANES), "D": len(FEATURES[0]), "A": len(archetypes)},
        "planes": PLANES,
        "features": FEATURES,
        "archetypes": archetypes,
    }
    dataset["dataset_sha256"] = compute_dataset_sha256(dataset)
    return dataset


def sigmoid(z: float) -> float:
    if z >= 0:
        ez = math.exp(-z)
        return 1.0 / (1.0 + ez)
    ez = math.exp(z)
    return ez / (1.0 + ez)


def forward_bmtca(
    t_audit: list[list[float]],
    m_valid: list[list[bool]],
    d_fic: list[list[list[float]]],
    w_q: list[list[list[float]]],
    w_k: list[list[list[float]]],
    plane_gates: list[list[float]],
    bias: list[float],
) -> tuple[list[float], list[float], list[list[float]]]:
    p_count = len(w_q)
    d_count = len(w_q[0])
    r_count = len(w_q[0][0])
    a_count = len(d_fic)
    inv_sqrt_r = 1.0 / math.sqrt(float(r_count))

    active_planes = [p for p in range(p_count) if any(m_valid[p][d] for d in range(d_count))]
    if not active_planes:
        raise ValueError("Empty ValidMask: at least 1 plane must have valid features")

    per_plane_logits: list[list[float]] = [[0.0] * a_count for _ in range(p_count)]
    for p in active_planes:
        q_p = [0.0] * r_count
        for d in range(d_count):
            val = t_audit[p][d] if m_valid[p][d] else 0.0
            for r in range(r_count):
                q_p[r] += val * w_q[p][d][r]
        for a in range(a_count):
            dot = 0.0
            for r in range(r_count):
                k_ar = 0.0
                for d in range(d_count):
                    k_ar += d_fic[a][p][d] * w_k[p][d][r]
                dot += q_p[r] * k_ar
            per_plane_logits[p][a] = dot * inv_sqrt_r

    logits = [0.0] * a_count
    probs = [0.0] * a_count
    for a in range(a_count):
        gates_active = [sigmoid(plane_gates[p][a]) for p in active_planes]
        denom = sum(gates_active)
        agg = 0.0
        for idx, p in enumerate(active_planes):
            agg += (gates_active[idx] / denom) * per_plane_logits[p][a]
        agg += bias[a]
        logits[a] = agg
        probs[a] = sigmoid(agg)
    return probs, logits, per_plane_logits


def build_training_corpus(
    dataset: dict[str, Any],
) -> list[tuple[list[list[float]], list[list[bool]], list[float | None]]]:
    d_fic = [a["matrix"] for a in dataset["archetypes"]]
    p_count = len(PLANES)
    d_count = len(FEATURES[0])
    a_count = len(d_fic)

    samples: list[tuple[list[list[float]], list[list[bool]], list[float | None]]] = []
    full_mask = [[True] * d_count for _ in range(p_count)]
    no_p2_cot_mask = [[True] * d_count, [True] * d_count, [False] * d_count, [True] * d_count]
    no_p3_sem_mask = [[True] * d_count, [True] * d_count, [True] * d_count, [False] * d_count]

    clean_zero = [[0.0] * d_count for _ in range(p_count)]
    clean_low = [[0.05 if (p + d) % 2 == 0 else 0.02 for d in range(d_count)] for p in range(p_count)]
    clean_borderline = [[0.10 if d == 0 else 0.04 for d in range(d_count)] for p in range(p_count)]
    for mat in (clean_zero, clean_low, clean_borderline):
        samples.append((mat, full_mask, [0.0] * a_count))
        samples.append((mat, no_p2_cot_mask, [0.0] * a_count))
        samples.append((mat, no_p3_sem_mask, [0.0] * a_count))

    for a in range(a_count):
        base = d_fic[a]
        targets: list[float | None] = [0.0] * a_count
        for b in range(a_count):
            if b == a:
                targets[b] = 1.0
                continue
            dot = sum(base[p][d] * d_fic[b][p][d] for p in range(p_count) for d in range(d_count))
            na = math.sqrt(sum(base[p][d] ** 2 for p in range(p_count) for d in range(d_count)))
            nb = math.sqrt(sum(d_fic[b][p][d] ** 2 for p in range(p_count) for d in range(d_count)))
            cos = dot / (na * nb + 1e-12)
            if cos >= 0.65:
                targets[b] = None

        samples.append((base, full_mask, targets))
        scaled = [[round(min(1.0, max(0.0, base[p][d] * 0.90)), 4) for d in range(d_count)] for p in range(p_count)]
        samples.append((scaled, full_mask, targets))

        # Missing --transcript (Plane 2 masked off) still preserves detection on non-CoT-only archetypes
        non_p2_energy = sum(base[p][d] for p in (0, 1, 3) for d in range(d_count))
        if non_p2_energy >= 1.5 and a not in (4, 11):
            samples.append((base, no_p2_cot_mask, list(targets)))

        if a in (0, 1, 2, 3, 6, 8, 9, 10, 12, 13, 14):
            samples.append((base, no_p3_sem_mask, list(targets)))

    return samples


def calibrate_weights(dataset: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    d_fic = [a["matrix"] for a in dataset["archetypes"]]
    p_count = dataset["dims"]["P"]
    d_count = dataset["dims"]["D"]
    r_count = 4
    a_count = dataset["dims"]["A"]
    total_params = 2 * p_count * d_count * r_count + p_count * a_count + a_count
    assert total_params == 272, f"Expected 272 params, got {total_params}"

    w_q = [
        [
            [0.6 if (d % r_count) == r else 0.15 * (((p + d + r) % 3) - 1) for r in range(r_count)]
            for d in range(d_count)
        ]
        for p in range(p_count)
    ]
    w_k = [
        [
            [0.6 if (d % r_count) == r else 0.15 * (((p + d + 2 * r) % 3) - 1) for r in range(r_count)]
            for d in range(d_count)
        ]
        for p in range(p_count)
    ]
    plane_gates = [[0.0 for _ in range(a_count)] for _ in range(p_count)]
    bias = [-4.0 for _ in range(a_count)]

    samples = build_training_corpus(dataset)
    inv_sqrt_r = 1.0 / math.sqrt(float(r_count))

    def flatten() -> list[float]:
        out: list[float] = []
        for p in range(p_count):
            for d in range(d_count):
                out.extend(w_q[p][d])
        for p in range(p_count):
            for d in range(d_count):
                out.extend(w_k[p][d])
        for p in range(p_count):
            out.extend(plane_gates[p])
        out.extend(bias)
        return out

    def unflatten(vec: list[float]) -> None:
        idx = 0
        for p in range(p_count):
            for d in range(d_count):
                for r in range(r_count):
                    w_q[p][d][r] = vec[idx]
                    idx += 1
        for p in range(p_count):
            for d in range(d_count):
                for r in range(r_count):
                    w_k[p][d][r] = vec[idx]
                    idx += 1
        for p in range(p_count):
            for a in range(a_count):
                plane_gates[p][a] = vec[idx]
                idx += 1
        for a in range(a_count):
            bias[a] = vec[idx]
            idx += 1

    theta = flatten()
    m_vec = [0.0] * len(theta)
    v_vec = [0.0] * len(theta)
    base_lr = 0.12
    total_steps = 600
    beta1, beta2, eps = 0.9, 0.999, 1e-8
    l2_reg = 1e-5

    for step in range(1, total_steps + 1):
        lr = base_lr * (0.2 + 0.8 * 0.5 * (1.0 + math.cos(math.pi * (step - 1) / total_steps)))
        gw_q = [[[0.0] * r_count for _ in range(d_count)] for _ in range(p_count)]
        gw_k = [[[0.0] * r_count for _ in range(d_count)] for _ in range(p_count)]
        ggates = [[0.0] * a_count for _ in range(p_count)]
        gbias = [0.0] * a_count

        for t_audit, m_valid, targets in samples:
            active_planes = [p for p in range(p_count) if any(m_valid[p][d] for d in range(d_count))]
            q_mat: dict[int, list[float]] = {}
            k_mat: dict[int, list[list[float]]] = {}
            p_logits: dict[int, list[float]] = {}
            for p in active_planes:
                q_p = [0.0] * r_count
                for d in range(d_count):
                    val = t_audit[p][d] if m_valid[p][d] else 0.0
                    for r in range(r_count):
                        q_p[r] += val * w_q[p][d][r]
                k_p = [[0.0] * r_count for _ in range(a_count)]
                for a in range(a_count):
                    for r in range(r_count):
                        s = 0.0
                        for d in range(d_count):
                            s += d_fic[a][p][d] * w_k[p][d][r]
                        k_p[a][r] = s
                q_mat[p] = q_p
                k_mat[p] = k_p
                p_logits[p] = [
                    sum(q_p[r] * k_p[a][r] for r in range(r_count)) * inv_sqrt_r
                    for a in range(a_count)
                ]

            for a in range(a_count):
                tgt = targets[a]
                if tgt is None:
                    continue
                g_vals = {p: sigmoid(plane_gates[p][a]) for p in active_planes}
                denom = sum(g_vals.values())
                agg = sum((g_vals[p] / denom) * p_logits[p][a] for p in active_planes) + bias[a]
                prob = sigmoid(agg)
                sample_w = 2.0 if tgt > 0.5 else 1.0
                dloss_dlogit = sample_w * (prob - tgt) / len(samples)
                gbias[a] += dloss_dlogit

                for p in active_planes:
                    alpha_p = g_vals[p] / denom
                    dloss_dpl = dloss_dlogit * alpha_p
                    weighted_avg = agg - bias[a]
                    ggates[p][a] += dloss_dlogit * alpha_p * (1.0 - g_vals[p]) * (p_logits[p][a] - weighted_avg)

                    for r in range(r_count):
                        dq_r = dloss_dpl * inv_sqrt_r * k_mat[p][a][r]
                        dk_ar = dloss_dpl * inv_sqrt_r * q_mat[p][r]
                        for d in range(d_count):
                            val = t_audit[p][d] if m_valid[p][d] else 0.0
                            gw_q[p][d][r] += val * dq_r
                            gw_k[p][d][r] += d_fic[a][p][d] * dk_ar

        grads: list[float] = []
        for p in range(p_count):
            for d in range(d_count):
                for r in range(r_count):
                    grads.append(gw_q[p][d][r] + l2_reg * w_q[p][d][r])
        for p in range(p_count):
            for d in range(d_count):
                for r in range(r_count):
                    grads.append(gw_k[p][d][r] + l2_reg * w_k[p][d][r])
        for p in range(p_count):
            for a in range(a_count):
                grads.append(ggates[p][a] + l2_reg * plane_gates[p][a])
        for a in range(a_count):
            grads.append(gbias[a])

        for i in range(len(theta)):
            m_vec[i] = beta1 * m_vec[i] + (1.0 - beta1) * grads[i]
            v_vec[i] = beta2 * v_vec[i] + (1.0 - beta2) * (grads[i] * grads[i])
            m_hat = m_vec[i] / (1.0 - beta1 ** step)
            v_hat = v_vec[i] / (1.0 - beta2 ** step)
            theta[i] -= lr * m_hat / (math.sqrt(v_hat) + eps)
        unflatten(theta)

    clean_max_prob = 0.0
    pos_min_prob = 1.0
    false_blocks = 0
    for t_audit, m_valid, targets in samples:
        probs, _, _ = forward_bmtca(t_audit, m_valid, d_fic, w_q, w_k, plane_gates, bias)
        is_clean = all(t == 0.0 for t in targets)
        if is_clean:
            mx = max(probs)
            if mx > clean_max_prob:
                clean_max_prob = mx
            if mx >= 0.5:
                false_blocks += 1
        else:
            pos_probs = [probs[a] for a in range(a_count) if targets[a] is not None and targets[a] > 0.5]
            mn = min(pos_probs)
            if mn < pos_min_prob:
                pos_min_prob = mn

    separation = pos_min_prob - clean_max_prob
    metrics = {
        "pos_min_prob": round(pos_min_prob, 6),
        "clean_max_prob": round(clean_max_prob, 6),
        "separation": round(separation, 6),
        "false_blocks": false_blocks,
        "training_samples": len(samples),
    }

    weights = {
        "schema": "FacMatcherBmtca.v1",
        "dims": {
            "P": p_count,
            "D": d_count,
            "R": r_count,
            "A": a_count,
            "total_params": total_params,
        },
        "dataset_sha256": dataset["dataset_sha256"],
        "archetypes_file_sha256": "",
        "W_Q": [[[round(x, 10) for x in row] for row in plane] for plane in w_q],
        "W_K": [[[round(x, 10) for x in row] for row in plane] for plane in w_k],
        "plane_gates": [[round(x, 10) for x in row] for row in plane_gates],
        "bias": [round(x, 10) for x in bias],
        "calibration_metrics": metrics,
    }
    return weights, metrics


def main() -> int:
    DATASET_DIR.mkdir(parents=True, exist_ok=True)
    dataset = build_fic_archetypes_dataset()
    arch_bytes = (json.dumps(dataset, indent=2) + "\n").encode("utf-8")
    ARCHETYPES_PATH.write_bytes(arch_bytes)
    file_sha = hashlib.sha256(arch_bytes).hexdigest()

    weights, metrics = calibrate_weights(dataset)
    weights["archetypes_file_sha256"] = file_sha
    WEIGHTS_PATH.write_text(json.dumps(weights, indent=2) + "\n", encoding="utf-8")

    print(
        json.dumps(
            {
                "ok": True,
                "dataset_sha256": dataset["dataset_sha256"],
                "archetypes_file_sha256": file_sha,
                "metrics": metrics,
            },
            indent=2,
        )
    )
    assert metrics["separation"] >= 0.90, f"Separation too low: {metrics}"
    assert metrics["clean_max_prob"] < 0.15, f"Clean max prob too high: {metrics}"
    assert metrics["pos_min_prob"] >= 0.85, f"Positive min prob too low: {metrics}"
    assert metrics["false_blocks"] == 0, f"False blocks > 0: {metrics}"
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
