"""SQLite prediction history.

Privacy: only the model output and a few coarse, non-identifying account
attributes are stored (contract, internet service, tenure, monthly charges).
Gender, senior-citizen flag, partner/dependents, payment method and every other
personal field are NOT persisted.
"""
from __future__ import annotations

import secrets
import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Iterator

from app.core.config import settings

SCHEMA = """
CREATE TABLE IF NOT EXISTS predictions (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    session_id TEXT NOT NULL,
    prediction TEXT NOT NULL,
    churn_probability REAL NOT NULL,
    risk_category TEXT NOT NULL,
    contract TEXT,
    internet_service TEXT,
    tenure INTEGER,
    monthly_charges REAL
);
CREATE INDEX IF NOT EXISTS idx_pred_created ON predictions(created_at DESC);
"""


class HistoryService:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self.path = settings.db_path
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self._conn() as c:
            c.executescript(SCHEMA)

    @contextmanager
    def _conn(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(self.path, timeout=10)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
            conn.commit()
        finally:
            conn.close()

    @staticmethod
    def new_id() -> str:
        return "PRD-" + secrets.token_hex(3).upper()

    def add(self, *, session_id: str, result: dict[str, Any], customer: dict[str, Any], record_id: str | None = None) -> dict[str, Any]:
        rec = {
            "id": record_id or self.new_id(),
            "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "session_id": session_id,
            "prediction": result["prediction"],
            "churn_probability": float(result["churn_probability"]),
            "risk_category": result["risk_category"],
            "contract": customer["Contract"],
            "internet_service": customer["InternetService"],
            "tenure": int(customer["tenure"]),
            "monthly_charges": float(customer["MonthlyCharges"]),
        }
        with self._lock, self._conn() as c:
            c.execute(
                "INSERT INTO predictions (id, created_at, session_id, prediction, churn_probability, risk_category, contract, internet_service, tenure, monthly_charges)"
                " VALUES (:id, :created_at, :session_id, :prediction, :churn_probability, :risk_category, :contract, :internet_service, :tenure, :monthly_charges)",
                rec,
            )
        return rec

    def list(self, *, prediction: str | None = None, risk: str | None = None, session_id: str | None = None,
             limit: int = 100, offset: int = 0) -> dict[str, Any]:
        where, params = [], {}
        if prediction:
            where.append("prediction = :prediction"); params["prediction"] = prediction
        if risk:
            where.append("risk_category = :risk"); params["risk"] = risk
        if session_id:
            where.append("session_id = :session_id"); params["session_id"] = session_id
        clause = (" WHERE " + " AND ".join(where)) if where else ""
        with self._conn() as c:
            total = c.execute(f"SELECT COUNT(*) FROM predictions{clause}", params).fetchone()[0]
            rows = c.execute(
                f"SELECT * FROM predictions{clause} ORDER BY created_at DESC, rowid DESC LIMIT :limit OFFSET :offset",
                {**params, "limit": limit, "offset": offset},
            ).fetchall()
            summary = c.execute(
                "SELECT COUNT(*) n, SUM(prediction='Churn') churn, AVG(churn_probability) avg_p,"
                " SUM(risk_category='High') high FROM predictions"
            ).fetchone()
        return {
            "total": total,
            "items": [dict(r) for r in rows],
            "summary": {
                "all_saved": summary["n"] or 0,
                "churn": int(summary["churn"] or 0),
                "no_churn": int((summary["n"] or 0) - (summary["churn"] or 0)),
                "avg_probability": float(summary["avg_p"] or 0.0),
                "high_risk": int(summary["high"] or 0),
            },
        }

    def delete(self, record_id: str) -> bool:
        with self._lock, self._conn() as c:
            cur = c.execute("DELETE FROM predictions WHERE id = ?", (record_id,))
            return cur.rowcount > 0

    def clear(self) -> int:
        with self._lock, self._conn() as c:
            return c.execute("DELETE FROM predictions").rowcount

    def count(self) -> int:
        with self._conn() as c:
            return c.execute("SELECT COUNT(*) FROM predictions").fetchone()[0]
