"""Inference service: raw customer -> saved preprocessor -> trained DNN -> sigmoid."""
from __future__ import annotations

import logging
import threading
from typing import Any, Sequence

import numpy as np
import pandas as pd

from app.models.features import FEATURE_ORDER, TRAINING_RANGES
from app.schemas.customer import CustomerInput
from app.services.artifact_loader import load_model, load_preprocessor
from app.services.risk import classify, risk_category

log = logging.getLogger("churn.model")


class ChurnModelService:
    def __init__(self) -> None:
        self.model: Any = None
        self.preprocessor: Any = None
        self.model_info: dict[str, Any] = {}
        self.preprocessor_info: dict[str, Any] = {}
        self.load_error: str | None = None
        self._lock = threading.Lock()  # Keras inference is not guaranteed thread-safe
        self._known_categories: dict[str, set[str]] = {}

    # ------------------------------------------------------------------ load
    def load(self) -> None:
        try:
            self.preprocessor, self.preprocessor_info = load_preprocessor()
            self.model, self.model_info = load_model()
            cat = self.preprocessor.named_transformers_["cat"]
            self._known_categories = {
                c: set(map(str, cats)) for c, cats in zip(cat.feature_names_in_, cat.categories_)
            }
            # Smoke test: a real forward pass must succeed and return a probability.
            probe = self.predict_proba(self._probe_frame())
            assert probe.shape == (1,) and 0.0 <= float(probe[0]) <= 1.0
            self.load_error = None
            log.info("Model + preprocessor ready (input dim %s).", self.model_info["input_shape"][-1])
        except Exception as exc:  # noqa: BLE001
            self.load_error = str(exc)
            self.model = None
            self.preprocessor = None
            log.exception("Artifact loading failed")

    @property
    def ready(self) -> bool:
        return self.model is not None and self.preprocessor is not None

    @staticmethod
    def _probe_frame() -> pd.DataFrame:
        row = {
            "gender": "Female", "SeniorCitizen": 0, "Partner": "Yes", "Dependents": "No", "tenure": 12,
            "PhoneService": "Yes", "MultipleLines": "No", "InternetService": "DSL", "OnlineSecurity": "No",
            "OnlineBackup": "Yes", "DeviceProtection": "No", "TechSupport": "No", "StreamingTV": "No",
            "StreamingMovies": "No", "Contract": "Month-to-month", "PaperlessBilling": "Yes",
            "PaymentMethod": "Electronic check", "MonthlyCharges": 50.0, "TotalCharges": 600.0,
        }
        return pd.DataFrame([row], columns=FEATURE_ORDER)

    # ------------------------------------------------------------- inference
    def predict_proba(self, df: pd.DataFrame) -> np.ndarray:
        """Return churn probabilities (sigmoid outputs) for a dataframe of raw features."""
        if not self.ready:
            raise RuntimeError(self.load_error or "Model is not loaded.")
        df = df[FEATURE_ORDER]  # enforce the exact training column order
        x = self.preprocessor.transform(df)
        x = np.asarray(x, dtype=np.float32)
        if x.shape[1] != self.model_info.get("input_shape", [None, 45])[-1]:
            raise RuntimeError(f"Encoded feature width {x.shape[1]} does not match the model input.")
        with self._lock:
            out = self.model.predict(x, batch_size=1024, verbose=0)
        return np.asarray(out, dtype=np.float64).reshape(-1)

    def warnings_for(self, c: CustomerInput) -> list[str]:
        warns: list[str] = []
        for col, known in self._known_categories.items():
            if str(getattr(c, col)) not in known:
                warns.append(f"'{getattr(c, col)}' is not a category seen in training for {col}; it is encoded as all zeros.")
        lo, hi = TRAINING_RANGES["MonthlyCharges"]
        if not lo <= c.MonthlyCharges <= hi:
            warns.append(f"MonthlyCharges ${c.MonthlyCharges:,.2f} is outside the training range (${lo}-${hi}); the prediction is an extrapolation.")
        _, hi_t = TRAINING_RANGES["TotalCharges"]
        if c.TotalCharges > hi_t:
            warns.append(f"TotalCharges ${c.TotalCharges:,.2f} exceeds the training maximum (${hi_t:,.2f}); the prediction is an extrapolation.")
        if c.tenure == 0 and c.TotalCharges > c.MonthlyCharges * 1.5:
            warns.append("Tenure is 0 months but TotalCharges is high - check the values.")
        elif c.tenure > 0:
            expected = c.tenure * c.MonthlyCharges
            if expected > 0 and (c.TotalCharges < 0.3 * expected or c.TotalCharges > 2.5 * expected):
                warns.append(
                    f"TotalCharges (${c.TotalCharges:,.2f}) is far from tenure x MonthlyCharges (~${expected:,.2f}). "
                    "That is possible after plan changes, but please double-check."
                )
        return warns

    # ------------------------------------------------------------ scenarios
    @staticmethod
    def _scenarios(c: CustomerInput) -> list[tuple[str, str, str, dict[str, Any]]]:
        """(id, title, description, field changes) - only scenarios that change the input."""
        s: list[tuple[str, str, str, dict[str, Any]]] = []
        has_internet = c.InternetService != "No"
        if c.Contract == "Month-to-month":
            s.append(("contract_1y", "Move to a one-year contract", "Contract: Month-to-month -> One year", {"Contract": "One year"}))
            s.append(("contract_2y", "Move to a two-year contract", "Contract: Month-to-month -> Two year", {"Contract": "Two year"}))
        elif c.Contract == "One year":
            s.append(("contract_2y", "Move to a two-year contract", "Contract: One year -> Two year", {"Contract": "Two year"}))
        if has_internet and c.TechSupport == "No":
            s.append(("tech_support", "Add Tech Support", "TechSupport: No -> Yes", {"TechSupport": "Yes"}))
        if has_internet and c.OnlineSecurity == "No":
            s.append(("online_security", "Add Online Security", "OnlineSecurity: No -> Yes", {"OnlineSecurity": "Yes"}))
        if has_internet and c.OnlineSecurity == "No" and c.TechSupport == "No":
            s.append(("protect_bundle", "Add Security + Tech Support bundle", "OnlineSecurity and TechSupport: No -> Yes",
                      {"OnlineSecurity": "Yes", "TechSupport": "Yes"}))
        if c.PaymentMethod in ("Electronic check", "Mailed check"):
            s.append(("auto_pay", "Switch to automatic bank payment", f"PaymentMethod: {c.PaymentMethod} -> Bank transfer (automatic)",
                      {"PaymentMethod": "Bank transfer (automatic)"}))
        if c.PaperlessBilling == "Yes":
            s.append(("paper_billing", "Switch to paper billing", "PaperlessBilling: Yes -> No", {"PaperlessBilling": "No"}))
        if c.MonthlyCharges > 0:
            s.append(("price_10", "10% lower monthly charge", f"MonthlyCharges: ${c.MonthlyCharges:,.2f} -> ${c.MonthlyCharges * 0.9:,.2f} (TotalCharges unchanged)",
                      {"MonthlyCharges": round(c.MonthlyCharges * 0.9, 2)}))
        return s

    def predict_customer(self, c: CustomerInput) -> dict[str, Any]:
        base = c.model_dump()
        scenarios = self._scenarios(c)
        rows = [base] + [{**base, **chg} for *_, chg in scenarios]
        probs = self.predict_proba(pd.DataFrame(rows, columns=FEATURE_ORDER))

        p = float(probs[0])
        label = classify(p)
        what_if = []
        for (sid, title, desc, _), sp in zip(scenarios, probs[1:]):
            sp = float(sp)
            what_if.append({
                "id": sid, "title": title, "description": desc,
                "new_churn_probability": sp,
                "change_points": round((sp - p) * 100, 2),
                "new_risk_category": risk_category(sp),
            })
        what_if.sort(key=lambda r: r["change_points"])
        return {
            "prediction": "Churn" if label else "No Churn",
            "prediction_label": label,
            "churn_probability": p,
            "non_churn_probability": 1.0 - p,
            "risk_category": risk_category(p),
            "warnings": self.warnings_for(c),
            "what_if": what_if,
        }
