from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query, Request

router = APIRouter(prefix="/api/history", tags=["history"])


@router.get("")
def list_history(
    request: Request,
    prediction: str | None = Query(None, pattern="^(Churn|No Churn)$"),
    risk: str | None = Query(None, pattern="^(Low|Medium|High)$"),
    session_id: str | None = Query(None, max_length=64),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
) -> dict:
    return request.app.state.history.list(prediction=prediction, risk=risk, session_id=session_id, limit=limit, offset=offset)


@router.delete("/{record_id}")
def delete_one(record_id: str, request: Request) -> dict:
    if not request.app.state.history.delete(record_id):
        raise HTTPException(status_code=404, detail="History record not found.")
    return {"deleted": 1}


@router.delete("")
def clear_all(request: Request) -> dict:
    return {"deleted": request.app.state.history.clear()}
