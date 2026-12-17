"""Dataset analytics computed from the REAL IBM Telco CSV and scored by the REAL model.

Nothing here is illustrative. If the CSV is missing, ``available`` is False and
the API says so instead of inventing numbers.

The cleaning mirrors the notebook exactly:
  * drop customerID
  * TotalCharges -> numeric (coerce), NaN -> 0.0
  * Churn Yes/No -> 1/0
  * stratified 70/15/15 split, random_state=42 (used to identify the 1,057 test rows)
"""
from __future__ import annotations

import logging
import threading
from typing import Any

import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split

from app.core.config import settings
from app.models.features import CLASSIFICATION_THRESHOLD, FEATURE_ORDER, RISK_HIGH_FROM, RISK_LOW_BELOW
from app.services.model_service import ChurnModelService

log = logging.getLogger("churn.analytics")

FILTERABLE = {
    "contract": "Contract",
    "internet_service": "InternetService",
    "payment_method": "PaymentMethod",
    "gender": "gender",
}
TENURE_BUCKETS = [(0, 12, "0-12"), (13, 24, "13-24"), (25, 36, "25-36"), (37, 48, "37-48"), (49, 60, "49-60"), (61, 72, "61-72")]


class AnalyticsService:
    def __init__(self, model_service: ChurnModelService) -> None:
        self.ms = model_service
        self.df: pd.DataFrame | None = None  # cleaned data + prob + split
        self.error: str | None = None
        self.live_verification: dict[str, Any] | None = None
        self._lock = threading.Lock()

    # ------------------------------------------------------------------ load
    def load(self) -> None:
        path = settings.dataset_path
        if not path.is_file():
            self.error = f"Dataset not found at {path}. Copy WA_Fn-UseC_-Telco-Customer-Churn.csv into data/ to enable analytics."
            log.warning(self.error)
            return
        if not self.ms.ready:
            self.error = "Model is not loaded, so the dataset cannot be scored."
            return
        try:
            raw = pd.read_csv(path)
            data = raw.drop(columns=["customerID"])
            data["TotalCharges"] = pd.to_numeric(data["TotalCharges"], errors="coerce").fillna(0.0)
            data["Churn"] = data["Churn"].map({"Yes": 1, "No": 0})
            X, y = data.drop(columns=["Churn"]), data["Churn"]

            # Reproduce the notebook split to flag the held-out test rows.
            idx = np.arange(len(data))
            _, tmp, _, y_tmp = train_test_split(idx, y, test_size=0.30, random_state=42, stratify=y)
            _, test_idx, _, _ = train_test_split(tmp, y_tmp, test_size=0.50, random_state=42, stratify=y_tmp)

            probs = self.ms.predict_proba(X[FEATURE_ORDER])
            df = data.copy()
            df["prob"] = probs
            df["pred"] = (probs >= CLASSIFICATION_THRESHOLD).astype(int)
            df["split"] = "train/val"
            df.loc[df.index[test_idx], "split"] = "test"
            df["tenure_bucket"] = pd.cut(
                df["tenure"], bins=[-1] + [b[1] for b in TENURE_BUCKETS], labels=[b[2] for b in TENURE_BUCKETS]
            )
            self.df = df
            self.error = None

            t = df[df["split"] == "test"]
            cm = confusion_matrix(t["Churn"], t["pred"], labels=[0, 1])
            self.live_verification = {
                "test_records": int(len(t)),
                "accuracy": float(accuracy_score(t["Churn"], t["pred"])),
                "precision": float(precision_score(t["Churn"], t["pred"])),
                "recall": float(recall_score(t["Churn"], t["pred"])),
                "f1": float(f1_score(t["Churn"], t["pred"])),
                "confusion_matrix": cm.tolist(),
                "note": "Recomputed at start-up from the saved model + preprocessor on the reproduced 15% test split (random_state=42).",
            }
            log.info("Dataset scored: %d rows; reproduced test accuracy %.4f", len(df), self.live_verification["accuracy"])
        except Exception as exc:  # noqa: BLE001
            self.error = f"Could not prepare dataset analytics: {exc}"
            self.df = None
            log.exception("Dataset analytics failed")

    @property
    def available(self) -> bool:
        return self.df is not None

    # --------------------------------------------------------------- helpers
    @staticmethod
    def _group(df: pd.DataFrame, col: str, order: list[str] | None = None) -> list[dict[str, Any]]:
        out = []
        cats = order or sorted(df[col].dropna().unique().tolist())
        for cat in cats:
            g = df[df[col] == cat]
            n = len(g)
            out.append({
                "category": str(cat),
                "total": n,
                "actual_churn": int(g["Churn"].sum()),
                "actual_churn_rate": float(g["Churn"].mean()) if n else 0.0,
                "predicted_churn": int(g["pred"].sum()),
                "avg_probability": float(g["prob"].mean()) if n else 0.0,
            })
        return out

    def dataset_context(self, customer: dict[str, Any]) -> list[dict[str, Any]] | None:
        """Real churn rates from the CSV for the segments this customer belongs to."""
        if not self.available:
            return None
        df = self.df
        assert df is not None
        ctx = []
        for label, col in (("Contract", "Contract"), ("Internet service", "InternetService"), ("Payment method", "PaymentMethod")):
            seg = df[df[col] == customer[col]]
            if len(seg):
                ctx.append({"segment": f"{label}: {customer[col]}", "customers": int(len(seg)), "actual_churn_rate": float(seg["Churn"].mean())})
        for lo, hi, name in TENURE_BUCKETS:
            if lo <= customer["tenure"] <= hi:
                seg = df[(df["tenure"] >= lo) & (df["tenure"] <= hi)]
                ctx.append({"segment": f"Tenure: {name} months", "customers": int(len(seg)), "actual_churn_rate": float(seg["Churn"].mean())})
        ctx.append({"segment": "All customers", "customers": int(len(df)), "actual_churn_rate": float(df["Churn"].mean())})
        return ctx

    # ------------------------------------------------------------- analytics
    def analytics(self, filters: dict[str, str | None], scope: str = "all", tenure_min: int = 0, tenure_max: int = 72) -> dict[str, Any]:
        if not self.available:
            return {"available": False, "message": self.error or "Dataset analytics unavailable."}
        df = self.df
        assert df is not None
        base = df
        if scope == "test":
            base = base[base["split"] == "test"]
        for key, val in filters.items():
            if val and val != "All":
                base = base[base[FILTERABLE[key]] == val]
        base = base[(base["tenure"] >= tenure_min) & (base["tenure"] <= tenure_max)]
        n = len(base)

        full = df
        options = {k: sorted(full[c].unique().tolist()) for k, c in FILTERABLE.items()}
        active = {k: v for k, v in filters.items() if v and v != "All"}
        if scope == "test":
            active["scope"] = "test split only"
        if tenure_min > 0 or tenure_max < 72:
            active["tenure"] = f"{tenure_min}-{tenure_max} months"

        meta = {
            "file": settings.dataset_path.name,
            "dataset_rows": int(len(full)),
            "rows_in_view": int(n),
            "scope": scope,
            "active_filters": active,
            "note": (
                "Real records from the supplied IBM Telco CSV, scored by the trained DNN. "
                "'All' includes the 70% of rows the model was trained/validated on, so predicted counts are not out-of-sample; "
                "use scope=test for the 1,057 held-out records."
            ),
        }
        if n == 0:
            return {"available": True, "source": meta, "empty": True, "filter_options": options}

        probs = base["prob"]
        kpis = {
            "total_customers": int(n),
            "actual_churners": int(base["Churn"].sum()),
            "actual_non_churners": int((1 - base["Churn"]).sum()),
            "actual_churn_rate": float(base["Churn"].mean()),
            "predicted_churners": int(base["pred"].sum()),
            "predicted_non_churners": int((1 - base["pred"]).sum()),
            "avg_churn_probability": float(probs.mean()),
            "high_risk_customers": int((probs >= RISK_HIGH_FROM).sum()),
            "medium_risk_customers": int(((probs >= RISK_LOW_BELOW) & (probs < RISK_HIGH_FROM)).sum()),
            "low_risk_customers": int((probs < RISK_LOW_BELOW).sum()),
        }

        # monthly charges histogram ($10 bins)
        lo = int(np.floor(base["MonthlyCharges"].min() / 10) * 10)
        hi = int(np.ceil((base["MonthlyCharges"].max() + 0.01) / 10) * 10)
        edges = list(range(lo, hi + 10, 10))
        cut = pd.cut(base["MonthlyCharges"], bins=edges, right=False)
        mc = []
        for interval in cut.cat.categories:
            g = base[cut == interval]
            mc.append({
                "bin": f"${int(interval.left)}-{int(interval.right)}", "min": int(interval.left), "max": int(interval.right),
                "churn": int(g["Churn"].sum()), "no_churn": int((1 - g["Churn"]).sum()),
                "avg_probability": float(g["prob"].mean()) if len(g) else 0.0,
            })

        # probability histogram (10 bins)
        pb = []
        for i in range(10):
            a, b = i / 10, (i + 1) / 10
            m = (probs >= a) & (probs < b) if i < 9 else (probs >= a) & (probs <= b)
            g = base[m]
            pb.append({"bin": f"{i*10}-{(i+1)*10}%", "min": a, "max": b, "churn": int(g["Churn"].sum()), "no_churn": int((1 - g["Churn"]).sum())})

        tenure = []
        for _, _, name in TENURE_BUCKETS:
            g = base[base["tenure_bucket"] == name]
            n_g = len(g)
            tenure.append({
                "category": name, "total": n_g, "actual_churn": int(g["Churn"].sum()),
                "actual_churn_rate": float(g["Churn"].mean()) if n_g else 0.0,
                "predicted_churn": int(g["pred"].sum()), "avg_probability": float(g["prob"].mean()) if n_g else 0.0,
            })

        return {
            "available": True,
            "empty": False,
            "source": meta,
            "filter_options": options,
            "kpis": kpis,
            "churn_distribution": [
                {"label": "No Churn", "actual": kpis["actual_non_churners"], "predicted": kpis["predicted_non_churners"]},
                {"label": "Churn", "actual": kpis["actual_churners"], "predicted": kpis["predicted_churners"]},
            ],
            "risk_distribution": [
                {"category": "Low", "count": kpis["low_risk_customers"]},
                {"category": "Medium", "count": kpis["medium_risk_customers"]},
                {"category": "High", "count": kpis["high_risk_customers"]},
            ],
            "contract": self._group(base, "Contract", ["Month-to-month", "One year", "Two year"]),
            "internet_service": self._group(base, "InternetService", ["DSL", "Fiber optic", "No"]),
            "payment_method": self._group(base, "PaymentMethod", ["Electronic check", "Mailed check", "Bank transfer (automatic)", "Credit card (automatic)"]),
            "tenure": tenure,
            "monthly_charges": mc,
            "probability_distribution": pb,
        }
