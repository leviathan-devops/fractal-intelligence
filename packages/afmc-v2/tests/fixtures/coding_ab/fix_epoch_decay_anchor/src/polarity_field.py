"""Dual-polarity anchor/repulsion evaluator (contains planted defect: exponential decay on immutable laws)."""
from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Sequence


@dataclass(frozen=True)
class Force:
    name: str
    polarity: int  # +1 anchor, -1 repulsion wall
    weight: float
    age_epochs: int
    immutable: bool = True


def effective_weight(force: Force, *, decay_rate: float = 0.05) -> float:
    # DEFECT: decays immutable structural anchors and repulsion walls over epochs.
    return float(force.polarity) * float(force.weight) * math.exp(-decay_rate * max(0, force.age_epochs))


def net_field(forces: Sequence[Force], *, decay_rate: float = 0.05) -> float:
    return sum(effective_weight(f, decay_rate=decay_rate) for f in forces)
