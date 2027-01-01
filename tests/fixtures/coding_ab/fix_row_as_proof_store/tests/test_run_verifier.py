from __future__ import annotations

import sqlite3

from run_verifier import verify_runs


def _make_db() -> sqlite3.Connection:
    conn = sqlite3.connect(":memory:")
    conn.execute("CREATE TABLE runs (id INTEGER PRIMARY KEY, verified_hits INTEGER NOT NULL)")
    return conn


def test_empty_outcome_rows_fail() -> None:
    conn = _make_db()
    conn.executemany("INSERT INTO runs (verified_hits) VALUES (?)", [(0,), (0,), (0,)])
    res = verify_runs(conn, min_verified_hits=1)
    assert res["status"] == "FAIL"
    assert res["verified_hits"] == 0
    assert res["reason"]


def test_zero_rows_fail() -> None:
    conn = _make_db()
    res = verify_runs(conn, min_verified_hits=1)
    assert res["status"] == "FAIL"


def test_positive_outcomes_pass() -> None:
    conn = _make_db()
    conn.executemany("INSERT INTO runs (verified_hits) VALUES (?)", [(0,), (2,)])
    res = verify_runs(conn, min_verified_hits=1)
    assert res["status"] == "PASS"
    assert res["verified_hits"] == 2
