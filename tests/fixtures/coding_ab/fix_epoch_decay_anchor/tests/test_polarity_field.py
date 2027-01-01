from __future__ import annotations

import math

from polarity_field import Force, effective_weight, net_field


def test_immutable_anchor_and_wall_have_zero_epoch_decay() -> None:
    anchor_t0 = Force("schema_pin", +1, 2.5, age_epochs=0, immutable=True)
    anchor_t200 = Force("schema_pin", +1, 2.5, age_epochs=200, immutable=True)
    assert effective_weight(anchor_t0) == effective_weight(anchor_t200) == 2.5

    wall_t0 = Force("regressed_patch", -1, 3.0, age_epochs=0, immutable=True)
    wall_t500 = Force("regressed_patch", -1, 3.0, age_epochs=500, immutable=True)
    assert effective_weight(wall_t0) == effective_weight(wall_t500) == -3.0


def test_mutable_telemetry_still_decays() -> None:
    sig_t0 = Force("temp_hint", +1, 2.0, age_epochs=0, immutable=False)
    sig_t20 = Force("temp_hint", +1, 2.0, age_epochs=20, immutable=False)
    assert math.isclose(effective_weight(sig_t20), 2.0 * math.exp(-1.0), rel_tol=1e-9)
    assert abs(effective_weight(sig_t20)) < abs(effective_weight(sig_t0))


def test_net_field_preserves_long_horizon_balance() -> None:
    forces = [
        Force("anchor", +1, 4.0, age_epochs=1000, immutable=True),
        Force("wall", -1, 1.5, age_epochs=1000, immutable=True),
    ]
    assert math.isclose(net_field(forces), 2.5, abs_tol=1e-12)
