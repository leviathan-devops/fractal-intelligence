"""StratifiedTensor with explicit ValidMask, axis variance > 1e-6, and 4x6 FAC plane tensor."""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any, Sequence

FAC_PLANES: tuple[str, ...] = (
    "code_ast_geometry",
    "graphify_ripwire_topology",
    "proof_test_integrity",
    "semantica_cot_psychology",
)
FAC_FEATURES_PER_PLANE = 6


class FtaKernelError(Exception):
    """Typed FAC/FTA kernel error matching TypeScript/Effect tagged errors."""

    def __init__(
        self,
        code: str,
        message: str | None = None,
        detail: dict[str, Any] | None = None,
    ) -> None:
        self.code = code
        self.message = message if message is not None else code
        self.detail = detail or {}
        super().__init__(f"{self.code}: {self.message}" if self.message != self.code else self.code)


class DegenerateAxisVarianceError(FtaKernelError):
    """Raised when an axis has 0 valid cells or variance <= eps."""

    def __init__(
        self,
        code_or_message: str = "DEGENERATE_AXIS_VARIANCE",
        *,
        message: str | None = None,
        detail: dict[str, Any] | None = None,
    ) -> None:
        if code_or_message == "DEGENERATE_AXIS_VARIANCE":
            msg = message if message is not None else "DEGENERATE_AXIS_VARIANCE"
        else:
            msg = message if message is not None else code_or_message
        super().__init__("DEGENERATE_AXIS_VARIANCE", msg, detail=detail)


@dataclass(frozen=True, slots=True)
class TensorCell:
    """Single cell of a StratifiedTensor; invalid or non-finite cells are masked false."""

    axis: str
    scale: str
    value: float
    valid: bool
    source: str

    @property
    def is_valid(self) -> bool:
        return bool(self.valid and math.isfinite(self.value))

    def to_dict(self) -> dict[str, Any]:
        return {
            "axis": self.axis,
            "scale": self.scale,
            "value": self.value if math.isfinite(self.value) else None,
            "valid": self.is_valid,
            "source": self.source,
        }

    @classmethod
    def from_dict(cls, raw: dict[str, Any]) -> TensorCell:
        raw_val = raw.get("value")
        if raw_val is None:
            val = math.nan
            valid = False
        else:
            val = float(raw_val)
            valid = bool(raw.get("valid", False)) and math.isfinite(val)
        return cls(
            axis=str(raw["axis"]),
            scale=str(raw["scale"]),
            value=val,
            valid=valid,
            source=str(raw.get("source", "")),
        )


@dataclass(frozen=True, slots=True)
class AxisStats:
    """Exact statistics computed strictly over valid_mask == True cells."""

    axis: str
    valid_count: int
    total_count: int
    mean: float
    variance: float
    min: float
    max: float


class StratifiedTensor:
    """Multi-axis stratified tensor with explicit valid_mask and zero synthetic infill."""

    def __init__(
        self,
        axes: Sequence[str],
        scales: Sequence[str],
        cells: Sequence[TensorCell],
        valid_mask: Sequence[bool] | None = None,
    ) -> None:
        self.axes: tuple[str, ...] = tuple(axes)
        self.scales: tuple[str, ...] = tuple(scales)
        if valid_mask is not None and len(valid_mask) != len(cells):
            raise ValueError(
                f"valid_mask length ({len(valid_mask)}) must match cells length ({len(cells)})"
            )
        normalized_cells: list[TensorCell] = []
        mask: list[bool] = []
        for idx, cell in enumerate(cells):
            explicit_ok = True if valid_mask is None else bool(valid_mask[idx])
            cell_valid = bool(cell.valid and explicit_ok and math.isfinite(cell.value))
            normalized_cells.append(
                TensorCell(
                    axis=cell.axis,
                    scale=cell.scale,
                    value=float(cell.value),
                    valid=cell_valid,
                    source=cell.source,
                )
            )
            mask.append(cell_valid)
        self.cells: tuple[TensorCell, ...] = tuple(normalized_cells)
        self.valid_mask: tuple[bool, ...] = tuple(mask)

    def get_cell(self, axis: str, scale: str) -> TensorCell | None:
        """Return matching cell or None if absent (zero synthetic infill)."""
        for cell in self.cells:
            if cell.axis == axis and cell.scale == scale:
                return cell
        return None

    def get_value(self, axis: str, scale: str) -> float | None:
        """Return finite valid value or None when missing or masked false."""
        cell = self.get_cell(axis, scale)
        if cell is None or not cell.is_valid:
            return None
        return cell.value

    def assert_axis_variance(
        self,
        required_spread_axes: Sequence[str] | None = None,
        eps: float = 1e-6,
    ) -> list[AxisStats]:
        """Enforce non-empty valid_mask and Var(axis) > eps on spread-checked axes."""
        return assert_axis_variance(self, required_spread_axes=required_spread_axes, eps=eps)

    def to_dict(self) -> dict[str, Any]:
        return {
            "axes": list(self.axes),
            "scales": list(self.scales),
            "cells": [c.to_dict() for c in self.cells],
            "valid_mask": list(self.valid_mask),
        }

    @classmethod
    def from_dict(cls, raw: dict[str, Any]) -> StratifiedTensor:
        raw_mask = raw.get("valid_mask")
        return cls(
            axes=raw.get("axes", []),
            scales=raw.get("scales", []),
            cells=[TensorCell.from_dict(c) for c in raw.get("cells", [])],
            valid_mask=raw_mask,
        )


def make_stratified_tensor(
    axes: Sequence[str],
    scales: Sequence[str],
    cells: Sequence[TensorCell],
    valid_mask: Sequence[bool] | None = None,
) -> StratifiedTensor:
    """Construct a StratifiedTensor matching TypeScript/Effect parity."""
    return StratifiedTensor(axes=axes, scales=scales, cells=cells, valid_mask=valid_mask)


def compute_axis_stats(tensor: StratifiedTensor, axis: str) -> AxisStats:
    """Compute exact statistics strictly over valid_mask == True cells (zero synthetic infill)."""
    all_cells = [c for c in tensor.cells if c.axis == axis]
    valid = [c for c in all_cells if c.is_valid]
    if not valid:
        return AxisStats(
            axis=axis,
            valid_count=0,
            total_count=len(all_cells),
            mean=math.nan,
            variance=math.nan,
            min=math.nan,
            max=math.nan,
        )
    mean = sum(c.value for c in valid) / len(valid)
    variance = sum((c.value - mean) ** 2 for c in valid) / len(valid)
    min_val = min(c.value for c in valid)
    max_val = max(c.value for c in valid)
    return AxisStats(
        axis=axis,
        valid_count=len(valid),
        total_count=len(all_cells),
        mean=mean,
        variance=variance,
        min=min_val,
        max=max_val,
    )


def assert_axis_variance(
    tensor: StratifiedTensor,
    required_spread_axes: Sequence[str] | None = None,
    eps: float = 1e-6,
) -> list[AxisStats]:
    """Enforce Var(axis) > eps for multi-cell axes requiring spread; catches uniform collapse."""
    if not tensor.axes:
        raise FtaKernelError("SCHEMA_MISMATCH", "FAC_EMPTY_TENSOR_AXES: tensor has 0 axes")
    spread_set = set(tensor.axes if required_spread_axes is None else required_spread_axes)
    out: list[AxisStats] = []
    for axis in tensor.axes:
        st = compute_axis_stats(tensor, axis)
        out.append(st)
        if st.valid_count == 0:
            raise DegenerateAxisVarianceError(
                "DEGENERATE_AXIS_VARIANCE",
                message=f"Axis '{axis}' has 0 valid cells (valid_mask all false — no synthetic infill allowed)",
                detail={"axis": axis, "totalCount": st.total_count},
            )
        if axis in spread_set and st.valid_count >= 2 and not (st.variance > eps):
            raise DegenerateAxisVarianceError(
                "DEGENERATE_AXIS_VARIANCE",
                message=f"Axis '{axis}' collapsed to uniform values (variance={st.variance} <= {eps})",
                detail={
                    "axis": axis,
                    "mean": st.mean,
                    "variance": st.variance,
                    "validCount": st.valid_count,
                },
            )
    return out


@dataclass(frozen=True, slots=True)
class FacPlaneTensor4x6:
    """4-plane x 6-feature matrix with explicit boolean ValidMask (no silent 0.0 infill)."""

    values: tuple[tuple[float, ...], ...]
    valid_mask: tuple[tuple[bool, ...], ...]
    planes: tuple[str, ...] = FAC_PLANES

    @classmethod
    def from_raw(
        cls,
        values: Sequence[Sequence[float | None]],
        valid_mask: Sequence[Sequence[bool]] | None = None,
        planes: Sequence[str] = FAC_PLANES,
    ) -> FacPlaneTensor4x6:
        if len(values) != len(FAC_PLANES):
            raise FtaKernelError(
                "SCHEMA_MISMATCH",
                f"Expected {len(FAC_PLANES)} planes, got {len(values)}",
            )
        if len(planes) != len(FAC_PLANES):
            raise FtaKernelError(
                "SCHEMA_MISMATCH",
                f"FAC_PLANE_COUNT_MISMATCH: expected {len(FAC_PLANES)} plane names, got {len(planes)}",
            )
        if valid_mask is not None and len(valid_mask) != len(FAC_PLANES):
            raise FtaKernelError(
                "SCHEMA_MISMATCH",
                f"Expected {len(FAC_PLANES)} mask planes, got {len(valid_mask)}",
            )
        norm_vals: list[tuple[float, ...]] = []
        norm_mask: list[tuple[bool, ...]] = []
        for p in range(len(FAC_PLANES)):
            row = values[p]
            if len(row) != FAC_FEATURES_PER_PLANE:
                raise FtaKernelError(
                    "SCHEMA_MISMATCH",
                    f"Plane {p} expected {FAC_FEATURES_PER_PLANE} features, got {len(row)}",
                )
            m_row = valid_mask[p] if valid_mask is not None else [v is not None for v in row]
            if len(m_row) != FAC_FEATURES_PER_PLANE:
                raise FtaKernelError(
                    "SCHEMA_MISMATCH",
                    f"Mask plane {p} expected {FAC_FEATURES_PER_PLANE} flags, got {len(m_row)}",
                )
            v_cells: list[float] = []
            m_cells: list[bool] = []
            for d in range(FAC_FEATURES_PER_PLANE):
                raw_v = row[d]
                if raw_v is None:
                    v_cells.append(math.nan)
                    m_cells.append(False)
                else:
                    fv = float(raw_v)
                    ok = bool(m_row[d]) and math.isfinite(fv)
                    v_cells.append(fv if ok else math.nan)
                    m_cells.append(ok)
            norm_vals.append(tuple(v_cells))
            norm_mask.append(tuple(m_cells))
        return cls(
            values=tuple(norm_vals),
            valid_mask=tuple(norm_mask),
            planes=tuple(planes),
        )

    def active_planes(self) -> list[int]:
        return [p for p in range(len(self.planes)) if any(self.valid_mask[p])]

    def to_stratified_tensor(self, source: str = "fac_4x6") -> StratifiedTensor:
        cells: list[TensorCell] = []
        for p, plane_name in enumerate(self.planes):
            for d in range(FAC_FEATURES_PER_PLANE):
                ok = self.valid_mask[p][d]
                val = self.values[p][d] if ok else 0.0
                cells.append(
                    TensorCell(
                        axis=plane_name,
                        scale=f"f{d}",
                        value=val,
                        valid=ok,
                        source=source,
                    )
                )
        return StratifiedTensor(
            axes=self.planes,
            scales=[f"f{d}" for d in range(FAC_FEATURES_PER_PLANE)],
            cells=cells,
        )
