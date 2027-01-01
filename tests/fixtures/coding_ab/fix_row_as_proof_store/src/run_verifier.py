"""SQLite run verifier (contains planted defect: COUNT(*) >= 1 row-existence-as-proof)."""
from __future__ import annotations

import sqlite3


def verify_runs(conn: sqlite3.Connection, *, min_verified_hits: int = 1) -> dict[str, object]:
    row_count = int(conn.execute("SELECT COUNT(*) FROM runs").fetchone()[0])
    verified_hits = int(
        conn.execute("SELECT COALESCE(SUM(verified_hits), 0) FROM runs").fetchone()[0]
    )
    # DEFECT: passes on row existence even when verified_hits == 0.
    if row_count >= 1:
        return {"status": "PASS", "rows": row_count, "verified_hits": verified_hits, "reason": None}
    return {"status": "FAIL", "rows": 0, "verified_hits": 0, "reason": "NO_ROWS"}
