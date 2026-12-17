from __future__ import annotations

import re
from datetime import datetime, timezone

from fastapi import APIRouter, Header, HTTPException, Query, Request

from app.models.features import CLASSIFICATION_THRESHOLD
from app.schemas.customer import CustomerInput
from app.schemas.responses import PredictionResponse
from app.services.history_service import HistoryService
from app.services.interpretation import interpret

router = APIRouter(prefix="/api", tags=["prediction"])

_SESSION_RE = re.compile(r"^[A-Za-z0-9_-]{4,64}$")


@router.post("/predict", response_model=PredictionResponse)
def predict(
    customer: CustomerInput,
    request: Request,
    save: bool = Query(True, description="Store the prediction (minimal fields only) in history."),
    x_session_id: str | None = Header(default=None),
) -> dict:
    state = request.app.state
    ms = state.model_service
    if not ms.ready:
        raise HTTPException(status_code=503, detail=f"Model not available: {ms.load_error or 'not loaded'}")

    result = ms.predict_customer(customer)
    history: HistoryService = state.history
    session_id = x_session_id if x_session_id and _SESSION_RE.match(x_session_id) else "anonymous"
    record_id = history.new_id()
    created_at = datetime.now(timezone.utc).isoformat(timespec="seconds")

    data = customer.model_dump()
    if save:
        rec = history.add(session_id=session_id, result=result, customer=data, record_id=record_id)
        created_at = rec["created_at"]

    return {
        "id": record_id,
        "created_at": created_at,
        "session_id": session_id,
        "saved_to_history": save,
        "prediction": result["prediction"],
        "prediction_label": result["prediction_label"],
        "churn_probability": result["churn_probability"],
        "non_churn_probability": result["non_churn_probability"],
        "threshold": CLASSIFICATION_THRESHOLD,
        "risk_category": result["risk_category"],
        "interpretation": interpret(result["prediction"], result["churn_probability"], result["risk_category"], result["what_if"]),
        "what_if": result["what_if"],
        "dataset_context": state.analytics.dataset_context(data),
        "warnings": result["warnings"],
        "customer": data,
    }
