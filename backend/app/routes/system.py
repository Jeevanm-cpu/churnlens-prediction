from __future__ import annotations

import json
import sys

from fastapi import APIRouter, Query, Request

from app.core.config import settings
from app.models.features import FEATURE_ORDER
from app.services.risk import policy

router = APIRouter(prefix="/api", tags=["system"])


@router.get("/health")
def health(request: Request) -> dict:
    s = request.app.state
    ms, an = s.model_service, s.analytics
    status = "ok" if ms.ready else "degraded"
    return {
        "status": status,
        "model_loaded": ms.ready,
        "preprocessor_loaded": ms.preprocessor is not None,
        "model_input_shape": ms.model_info.get("input_shape"),
        "model_error": ms.load_error,
        "dataset_available": an.available,
        "dataset_message": None if an.available else an.error,
        "history_records": s.history.count(),
        "versions": {
            "python": sys.version.split()[0],
            "tensorflow": ms.model_info.get("tensorflow"),
            "keras": ms.model_info.get("keras"),
            "scikit_learn": ms.preprocessor_info.get("sklearn_runtime"),
            "scikit_learn_expected": settings.expected_sklearn,
            "scikit_learn_match": ms.preprocessor_info.get("sklearn_match"),
            "dill_mode": ms.preprocessor_info.get("dill_mode"),
            "api": settings.version,
        },
    }


@router.get("/analytics")
def analytics(
    request: Request,
    contract: str | None = Query(None),
    internet_service: str | None = Query(None),
    payment_method: str | None = Query(None),
    gender: str | None = Query(None),
    scope: str = Query("all", pattern="^(all|test)$"),
    tenure_min: int = Query(0, ge=0, le=72),
    tenure_max: int = Query(72, ge=0, le=72),
) -> dict:
    return request.app.state.analytics.analytics(
        {"contract": contract, "internet_service": internet_service, "payment_method": payment_method, "gender": gender},
        scope=scope, tenure_min=tenure_min, tenure_max=tenure_max,
    )


def _load_json(name: str) -> dict | None:
    p = settings.artifacts_dir / name
    if not p.is_file():
        return None
    return json.loads(p.read_text(encoding="utf-8"))


@router.get("/model/performance")
def performance(request: Request) -> dict:
    s = request.app.state
    ev = _load_json("evaluation_results.json")
    hist = _load_json("training_history.json")
    return {
        "evaluation": ev,
        "training_history": hist,
        "live_verification": s.analytics.live_verification,
        "history_available": hist is not None,
    }


@router.get("/model/info")
def model_info(request: Request) -> dict:
    s = request.app.state
    ms = s.model_service
    return {
        "features": FEATURE_ORDER,
        "architecture": ms.model_info.get("layers"),
        "input_shape": ms.model_info.get("input_shape"),
        "parameters": ms.model_info.get("parameters"),
        "preprocessor": ms.preprocessor_info,
        "risk_policy": policy(),
        "limitations": {
            "complaints_field": "The IBM Telco dataset has no customer-complaints field; complaints were NOT used for training or prediction.",
        },
    }
