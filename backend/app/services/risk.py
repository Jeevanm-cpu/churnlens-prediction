"""Documented presentation policy. These are NOT trained classes."""
from __future__ import annotations

from app.models.features import CLASSIFICATION_THRESHOLD, RISK_HIGH_FROM, RISK_LOW_BELOW


def risk_category(probability: float) -> str:
    if probability < RISK_LOW_BELOW:
        return "Low"
    if probability < RISK_HIGH_FROM:
        return "Medium"
    return "High"


def classify(probability: float) -> int:
    return int(probability >= CLASSIFICATION_THRESHOLD)


def policy() -> dict:
    return {
        "classification_threshold": CLASSIFICATION_THRESHOLD,
        "risk_bands": [
            {"category": "Low", "rule": f"probability < {RISK_LOW_BELOW:.0%}", "min": 0.0, "max": RISK_LOW_BELOW},
            {"category": "Medium", "rule": f"{RISK_LOW_BELOW:.0%} <= probability < {RISK_HIGH_FROM:.0%}", "min": RISK_LOW_BELOW, "max": RISK_HIGH_FROM},
            {"category": "High", "rule": f"probability >= {RISK_HIGH_FROM:.0%}", "min": RISK_HIGH_FROM, "max": 1.0},
        ],
        "note": "Risk categories are presentation thresholds applied to the model's sigmoid output; they are not separately trained classes.",
    }
