from __future__ import annotations

from pipeline_gate import run_gate


class _FakeRunner:
    def __init__(self, result=None, exc=None):
        self._result = result
        self._exc = exc

    def execute(self, payload):
        if self._exc is not None:
            raise self._exc
        return self._result


def test_exception_fails_closed() -> None:
    out = run_gate(_FakeRunner(exc=RuntimeError("boom")), {"id": 1})
    assert out["ok"] is False
    assert out["passed"] is False
    assert out["error"]


def test_zero_verified_hits_fails_closed() -> None:
    out = run_gate(_FakeRunner(result={"verified_hits": 0}), {"id": 2})
    assert out["ok"] is False
    assert out["passed"] is False
    assert out["error"]


def test_positive_verified_hits_passes() -> None:
    out = run_gate(_FakeRunner(result={"verified_hits": 3}), {"id": 3})
    assert out["ok"] is True
    assert out["passed"] is True
    assert out["verified_hits"] == 3
