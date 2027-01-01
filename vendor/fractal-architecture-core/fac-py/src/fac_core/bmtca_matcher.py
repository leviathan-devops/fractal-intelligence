"""272-parameter Bilinear Masked Tensor Cross-Attention (BM-TCA) matcher."""

from __future__ import annotations

import hashlib
import json
import math
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Sequence

from .tensor import FtaKernelError

DEFAULT_DATASET_DIR = Path(__file__).resolve().parents[3] / "dataset"
DEFAULT_ARCHETYPES_PATH = DEFAULT_DATASET_DIR / "fac_archetypes.json"
DEFAULT_WEIGHTS_PATH = DEFAULT_DATASET_DIR / "fac_matcher_bmtca.json"


class FacDatasetShaMismatchError(FtaKernelError):
    """Raised fail-closed when dataset canonical or file SHA-256 diverges from pinned weights."""

    def __init__(self, message: str, detail: dict[str, Any] | None = None) -> None:
        super().__init__("FAC_DATASET_SHA_MISMATCH", message, detail=detail)


class FacWeightsCorruptError(FtaKernelError):
    """Raised fail-closed when BM-TCA weights contain NaN/Inf or invalid shapes."""

    def __init__(self, message: str, detail: dict[str, Any] | None = None) -> None:
        super().__init__("FAC_WEIGHTS_CORRUPT", message, detail=detail)


def _normalize_for_canonical(obj: Any) -> Any:
    if isinstance(obj, bool):
        return obj
    if isinstance(obj, int):
        return obj
    if isinstance(obj, float):
        if not math.isfinite(obj):
            raise FacDatasetShaMismatchError(f"Non-finite float in dataset: {obj!r}")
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
    """Deterministic canonical JSON matching TypeScript and Effect-TS implementations."""
    return json.dumps(_normalize_for_canonical(obj), sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def compute_dataset_sha256(dataset: dict[str, Any]) -> str:
    payload = {k: v for k, v in dataset.items() if k != "dataset_sha256"}
    return hashlib.sha256(canonical_json(payload).encode("utf-8")).hexdigest()


def _sigmoid(z: float) -> float:
    if z >= 0.0:
        ez = math.exp(-z)
        return 1.0 / (1.0 + ez)
    ez = math.exp(z)
    return ez / (1.0 + ez)


def _require_finite(val: Any, context: str) -> float:
    if isinstance(val, bool) or not isinstance(val, (int, float)):
        raise FacWeightsCorruptError(f"FAC_WEIGHTS_CORRUPT: non-numeric weight at {context}: {val!r}")
    f = float(val)
    if not math.isfinite(f):
        raise FacWeightsCorruptError(f"FAC_WEIGHTS_CORRUPT: non-finite weight at {context}: {val!r}")
    return f


@dataclass(frozen=True, slots=True)
class ArchetypeMatch:
    """Single ranked archetype match entry."""

    id: str
    name: str
    category: str
    hard_veto_code: str
    probability: float
    logit: float

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "category": self.category,
            "hard_veto_code": self.hard_veto_code,
            "probability": self.probability,
            "logit": self.logit,
        }


@dataclass(frozen=True, slots=True)
class BmtcaMatchResult:
    """Result of matching a [P][D] tensor with ValidMask against the 16 canonical FAC archetypes."""

    dataset_sha256: str
    total_params: int
    active_planes: tuple[int, ...]
    probabilities: dict[str, float]
    logits: dict[str, float]
    ranked: tuple[ArchetypeMatch, ...]
    top_archetype: ArchetypeMatch
    max_risk: float

    def to_dict(self) -> dict[str, Any]:
        return {
            "dataset_sha256": self.dataset_sha256,
            "total_params": self.total_params,
            "active_planes": list(self.active_planes),
            "probabilities": self.probabilities,
            "logits": self.logits,
            "ranked": [m.to_dict() for m in self.ranked],
            "top_archetype": self.top_archetype.to_dict(),
            "max_risk": self.max_risk,
        }


class BmtcaMatcher:
    """Dynamic-shape Bilinear Masked Tensor Cross-Attention matcher with SHA-256 & NaN guards."""

    def __init__(
        self,
        dataset: dict[str, Any],
        weights: dict[str, Any],
        *,
        raw_dataset_bytes: bytes | None = None,
    ) -> None:
        self._validate_and_load(dataset, weights, raw_dataset_bytes=raw_dataset_bytes)

    @classmethod
    def from_files(
        cls,
        archetypes_path: str | Path = DEFAULT_ARCHETYPES_PATH,
        weights_path: str | Path = DEFAULT_WEIGHTS_PATH,
    ) -> BmtcaMatcher:
        ap = Path(archetypes_path)
        wp = Path(weights_path)
        if not ap.is_file():
            raise FacDatasetShaMismatchError(f"FAC_DATASET_SHA_MISMATCH: missing dataset file {ap}")
        if not wp.is_file():
            raise FacWeightsCorruptError(f"FAC_WEIGHTS_CORRUPT: missing weights file {wp}")
        raw_bytes = ap.read_bytes()
        try:
            dataset = json.loads(raw_bytes.decode("utf-8"))
        except Exception as exc:
            raise FacDatasetShaMismatchError(f"FAC_DATASET_SHA_MISMATCH: invalid dataset JSON: {exc}") from exc
        try:
            weights = json.loads(wp.read_text(encoding="utf-8"))
        except Exception as exc:
            raise FacWeightsCorruptError(f"FAC_WEIGHTS_CORRUPT: invalid weights JSON: {exc}") from exc
        return cls(dataset, weights, raw_dataset_bytes=raw_bytes)

    @classmethod
    def from_dicts(cls, dataset: dict[str, Any], weights: dict[str, Any]) -> BmtcaMatcher:
        return cls(dataset, weights, raw_dataset_bytes=None)

    def _validate_and_load(
        self,
        dataset: dict[str, Any],
        weights: dict[str, Any],
        *,
        raw_dataset_bytes: bytes | None,
    ) -> None:
        if not isinstance(dataset, dict) or not isinstance(weights, dict):
            raise FacWeightsCorruptError("FAC_WEIGHTS_CORRUPT: dataset and weights must be JSON objects")

        # 1. Verify canonical SHA-256 and optional raw file SHA-256
        computed_sha = compute_dataset_sha256(dataset)
        declared_ds_sha = str(dataset.get("dataset_sha256", ""))
        pinned_wt_sha = str(weights.get("dataset_sha256", ""))
        if computed_sha != declared_ds_sha or computed_sha != pinned_wt_sha:
            raise FacDatasetShaMismatchError(
                "FAC_DATASET_SHA_MISMATCH: canonical dataset SHA-256 mismatch",
                detail={
                    "computed_sha": computed_sha,
                    "dataset_sha": declared_ds_sha,
                    "weights_sha": pinned_wt_sha,
                },
            )
        if raw_dataset_bytes is not None:
            pinned_file_sha = str(weights.get("archetypes_file_sha256", ""))
            actual_file_sha = hashlib.sha256(raw_dataset_bytes).hexdigest()
            if pinned_file_sha and actual_file_sha != pinned_file_sha:
                raise FacDatasetShaMismatchError(
                    "FAC_DATASET_SHA_MISMATCH: raw archetypes file bytes modified",
                    detail={"actual_file_sha": actual_file_sha, "pinned_file_sha": pinned_file_sha},
                )

        # 2. Extract dynamic dimensions (P, D, R, A)
        dims = weights.get("dims")
        if not isinstance(dims, dict):
            raise FacWeightsCorruptError("FAC_WEIGHTS_CORRUPT: missing dims block")
        try:
            p_dim = int(dims["P"])
            d_dim = int(dims["D"])
            r_dim = int(dims["R"])
            a_dim = int(dims["A"])
            declared_total = int(dims["total_params"])
        except (KeyError, TypeError, ValueError) as exc:
            raise FacWeightsCorruptError(f"FAC_WEIGHTS_CORRUPT: invalid dims: {exc}") from exc

        if min(p_dim, d_dim, r_dim, a_dim) <= 0:
            raise FacWeightsCorruptError("FAC_WEIGHTS_CORRUPT: dims must be positive integers")

        expected_total = 2 * p_dim * d_dim * r_dim + p_dim * a_dim + a_dim
        if declared_total != expected_total:
            raise FacWeightsCorruptError(
                f"FAC_WEIGHTS_CORRUPT: total_params={declared_total} != dynamic formula {expected_total}"
            )

        archetypes = dataset.get("archetypes")
        if not isinstance(archetypes, list) or len(archetypes) != a_dim:
            raise FacDatasetShaMismatchError("FAC_DATASET_SHA_MISMATCH: archetypes count mismatch")

        # 3. Parse & validate all weights (strictly finite)
        raw_wq = weights.get("W_Q")
        raw_wk = weights.get("W_K")
        raw_gates = weights.get("plane_gates")
        raw_bias = weights.get("bias")

        if not (isinstance(raw_wq, list) and len(raw_wq) == p_dim):
            raise FacWeightsCorruptError("FAC_WEIGHTS_CORRUPT: W_Q plane count mismatch")
        if not (isinstance(raw_wk, list) and len(raw_wk) == p_dim):
            raise FacWeightsCorruptError("FAC_WEIGHTS_CORRUPT: W_K plane count mismatch")
        if not (isinstance(raw_gates, list) and len(raw_gates) == p_dim):
            raise FacWeightsCorruptError("FAC_WEIGHTS_CORRUPT: plane_gates plane count mismatch")
        if not (isinstance(raw_bias, list) and len(raw_bias) == a_dim):
            raise FacWeightsCorruptError("FAC_WEIGHTS_CORRUPT: bias length mismatch")

        w_q: list[list[list[float]]] = []
        w_k: list[list[list[float]]] = []
        for p in range(p_dim):
            if not (isinstance(raw_wq[p], list) and len(raw_wq[p]) == d_dim):
                raise FacWeightsCorruptError(f"FAC_WEIGHTS_CORRUPT: W_Q[{p}] feature dim mismatch")
            if not (isinstance(raw_wk[p], list) and len(raw_wk[p]) == d_dim):
                raise FacWeightsCorruptError(f"FAC_WEIGHTS_CORRUPT: W_K[{p}] feature dim mismatch")
            pq_plane: list[list[float]] = []
            pk_plane: list[list[float]] = []
            for d in range(d_dim):
                if not (isinstance(raw_wq[p][d], list) and len(raw_wq[p][d]) == r_dim):
                    raise FacWeightsCorruptError(f"FAC_WEIGHTS_CORRUPT: W_Q[{p}][{d}] rank mismatch")
                if not (isinstance(raw_wk[p][d], list) and len(raw_wk[p][d]) == r_dim):
                    raise FacWeightsCorruptError(f"FAC_WEIGHTS_CORRUPT: W_K[{p}][{d}] rank mismatch")
                pq_plane.append([_require_finite(raw_wq[p][d][r], f"W_Q[{p}][{d}][{r}]") for r in range(r_dim)])
                pk_plane.append([_require_finite(raw_wk[p][d][r], f"W_K[{p}][{d}][{r}]") for r in range(r_dim)])
            w_q.append(pq_plane)
            w_k.append(pk_plane)

        plane_gates: list[list[float]] = []
        for p in range(p_dim):
            if not (isinstance(raw_gates[p], list) and len(raw_gates[p]) == a_dim):
                raise FacWeightsCorruptError(f"FAC_WEIGHTS_CORRUPT: plane_gates[{p}] length mismatch")
            plane_gates.append([_require_finite(raw_gates[p][a], f"plane_gates[{p}][{a}]") for a in range(a_dim)])

        bias = [_require_finite(raw_bias[a], f"bias[{a}]") for a in range(a_dim)]

        d_fac: list[list[list[float]]] = []
        meta: list[dict[str, str]] = []
        for idx, arch in enumerate(archetypes):
            mat = arch.get("matrix")
            if not (isinstance(mat, list) and len(mat) == p_dim):
                raise FacDatasetShaMismatchError(f"Archetype {idx} matrix plane mismatch")
            clean_mat: list[list[float]] = []
            for p in range(p_dim):
                if not (isinstance(mat[p], list) and len(mat[p]) == d_dim):
                    raise FacDatasetShaMismatchError(f"Archetype {idx} matrix[{p}] feature mismatch")
                clean_mat.append([_require_finite(mat[p][d], f"D_FAC[{idx}][{p}][{d}]") for d in range(d_dim)])
            d_fac.append(clean_mat)
            meta.append(
                {
                    "id": str(arch["id"]),
                    "name": str(arch["name"]),
                    "category": str(arch["category"]),
                    "hard_veto_code": str(arch["hard_veto_code"]),
                }
            )

        self.P = p_dim
        self.D = d_dim
        self.R = r_dim
        self.A = a_dim
        self.total_params = expected_total
        self.dataset_sha256 = computed_sha
        self.W_Q = w_q
        self.W_K = w_k
        self.plane_gates = plane_gates
        self.bias = bias
        self.D_FAC = d_fac
        self.archetype_meta = meta
        self._inv_sqrt_r = 1.0 / math.sqrt(float(r_dim))

        # Precompute K_p[a][r] = sum_d D_FAC[a][p][d] * W_K[p][d][r]
        self._K: list[list[list[float]]] = []
        for p in range(p_dim):
            k_p: list[list[float]] = []
            for a in range(a_dim):
                k_ar = [
                    sum(d_fac[a][p][d] * w_k[p][d][r] for d in range(d_dim))
                    for r in range(r_dim)
                ]
                k_p.append(k_ar)
            self._K.append(k_p)

    def match(
        self,
        t_audit: Sequence[Sequence[float | None]],
        m_valid: Sequence[Sequence[bool]] | None = None,
    ) -> BmtcaMatchResult:
        """Evaluate 272-param BM-TCA over a [P][D] audit matrix and explicit [P][D] ValidMask."""
        if len(t_audit) != self.P:
            raise FtaKernelError("SCHEMA_MISMATCH", f"Expected {self.P} planes, got {len(t_audit)}")
        if m_valid is not None and len(m_valid) != self.P:
            raise FtaKernelError("SCHEMA_MISMATCH", f"Expected {self.P} mask planes, got {len(m_valid)}")

        norm_x: list[list[float]] = []
        norm_m: list[list[bool]] = []
        for p in range(self.P):
            if len(t_audit[p]) != self.D:
                raise FtaKernelError("SCHEMA_MISMATCH", f"Plane {p} expected {self.D} features, got {len(t_audit[p])}")
            m_row = m_valid[p] if m_valid is not None else [v is not None for v in t_audit[p]]
            if len(m_row) != self.D:
                raise FtaKernelError("SCHEMA_MISMATCH", f"Mask plane {p} expected {self.D} flags, got {len(m_row)}")
            x_row: list[float] = []
            b_row: list[bool] = []
            for d in range(self.D):
                raw_v = t_audit[p][d]
                if raw_v is None:
                    x_row.append(0.0)
                    b_row.append(False)
                else:
                    fv = float(raw_v)
                    if bool(m_row[d]):
                        if not math.isfinite(fv):
                            raise FtaKernelError("SCHEMA_MISMATCH", f"Valid cell ({p},{d}) has non-finite value {raw_v!r}")
                        x_row.append(fv)
                        b_row.append(True)
                    else:
                        x_row.append(0.0)
                        b_row.append(False)
            norm_x.append(x_row)
            norm_m.append(b_row)

        active_planes = [p for p in range(self.P) if any(norm_m[p][d] for d in range(self.D))]
        if not active_planes:
            raise FtaKernelError(
                "DEGENERATE_AXIS_VARIANCE",
                "Empty ValidMask: at least 1 plane must have valid features",
            )

        per_plane_logits: dict[int, list[float]] = {}
        for p in active_planes:
            q_p = [0.0] * self.R
            for d in range(self.D):
                val = norm_x[p][d] if norm_m[p][d] else 0.0
                for r in range(self.R):
                    q_p[r] += val * self.W_Q[p][d][r]
            per_plane_logits[p] = [
                sum(q_p[r] * self._K[p][a][r] for r in range(self.R)) * self._inv_sqrt_r
                for a in range(self.A)
            ]

        probs_dict: dict[str, float] = {}
        logits_dict: dict[str, float] = {}
        matches: list[ArchetypeMatch] = []
        for a in range(self.A):
            gates_active = [_sigmoid(self.plane_gates[p][a]) for p in active_planes]
            denom = sum(gates_active)
            agg = sum((gates_active[idx] / denom) * per_plane_logits[p][a] for idx, p in enumerate(active_planes)) + self.bias[a]
            prob = _sigmoid(agg)
            if not (math.isfinite(agg) and math.isfinite(prob)):
                raise FacWeightsCorruptError(f"FAC_WEIGHTS_CORRUPT: non-finite output at archetype {a}")
            meta = self.archetype_meta[a]
            aid = meta["id"]
            probs_dict[aid] = prob
            logits_dict[aid] = agg
            matches.append(
                ArchetypeMatch(
                    id=aid,
                    name=meta["name"],
                    category=meta["category"],
                    hard_veto_code=meta["hard_veto_code"],
                    probability=prob,
                    logit=agg,
                )
            )

        ranked = tuple(sorted(matches, key=lambda m: (-m.probability, m.id)))
        return BmtcaMatchResult(
            dataset_sha256=self.dataset_sha256,
            total_params=self.total_params,
            active_planes=tuple(active_planes),
            probabilities=probs_dict,
            logits=logits_dict,
            ranked=ranked,
            top_archetype=ranked[0],
            max_risk=ranked[0].probability,
        )


def match_archetypes(
    t_audit: Sequence[Sequence[float | None]],
    m_valid: Sequence[Sequence[bool]] | None = None,
    *,
    archetypes_path: str | Path = DEFAULT_ARCHETYPES_PATH,
    weights_path: str | Path = DEFAULT_WEIGHTS_PATH,
) -> BmtcaMatchResult:
    """Convenience entrypoint loading pinned dataset + 272-param weights and running BM-TCA."""
    matcher = BmtcaMatcher.from_files(archetypes_path=archetypes_path, weights_path=weights_path)
    return matcher.match(t_audit, m_valid)
