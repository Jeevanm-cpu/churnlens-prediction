from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel


class WhatIf(BaseModel):
    id: str
    title: str
    description: str
    new_churn_probability: float
    change_points: float
    new_risk_category: Literal["Low", "Medium", "High"]


class DatasetContextItem(BaseModel):
    segment: str
    customers: int
    actual_churn_rate: float


class Interpretation(BaseModel):
    headline: str
    detail: str
    caveat: str


class PredictionResponse(BaseModel):
    id: str
    created_at: str
    session_id: str
    saved_to_history: bool
    prediction: Literal["Churn", "No Churn"]
    prediction_label: Literal[0, 1]
    churn_probability: float
    non_churn_probability: float
    threshold: float
    risk_category: Literal["Low", "Medium", "High"]
    interpretation: Interpretation
    what_if: list[WhatIf]
    dataset_context: list[DatasetContextItem] | None
    warnings: list[str]
    customer: dict[str, Any]


class ErrorDetail(BaseModel):
    field: str | None = None
    message: str


class ErrorResponse(BaseModel):
    error: dict[str, Any]
