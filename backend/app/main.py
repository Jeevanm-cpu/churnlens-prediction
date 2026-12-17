"""FastAPI entry point.  Run from the backend/ folder:

    uvicorn app.main:app --reload --port 8000
"""
from __future__ import annotations

import os

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")
os.environ.setdefault("TF_ENABLE_ONEDNN_OPTS", "0")

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.config import settings
from app.routes import history, predict, system
from app.services.analytics_service import AnalyticsService
from app.services.history_service import HistoryService
from app.services.model_service import ChurnModelService

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("churn.api")


@asynccontextmanager
async def lifespan(app: FastAPI):
    ms = ChurnModelService()
    ms.load()
    analytics = AnalyticsService(ms)
    analytics.load()
    app.state.model_service = ms
    app.state.analytics = analytics
    app.state.history = HistoryService()
    log.info("Startup complete: model_ready=%s dataset=%s", ms.ready, analytics.available)
    yield


app = FastAPI(title=settings.app_name, version=settings.version, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


def _field_path(loc: tuple) -> str:
    parts = [str(p) for p in loc if p not in ("body", "query")]
    return ".".join(parts) if parts else ""


@app.exception_handler(RequestValidationError)
async def validation_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    details = []
    for e in exc.errors():
        msg = e.get("msg", "Invalid value")
        if msg.startswith("Value error, "):
            msg = msg[len("Value error, "):]
        details.append({"field": _field_path(e.get("loc", ())) or None, "message": msg})
    return JSONResponse(status_code=422, content={"error": {"code": "validation_error", "message": "The customer data is invalid.", "details": details}})


@app.exception_handler(StarletteHTTPException)
async def http_handler(_: Request, exc: StarletteHTTPException) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"error": {"code": f"http_{exc.status_code}", "message": str(exc.detail), "details": []}})


@app.exception_handler(Exception)
async def unhandled_handler(_: Request, exc: Exception) -> JSONResponse:
    log.exception("Unhandled error")
    return JSONResponse(status_code=500, content={"error": {"code": "internal_error", "message": "Unexpected server error.", "details": []}})


app.include_router(system.router)
app.include_router(predict.router)
app.include_router(history.router)


@app.get("/", include_in_schema=False)
def root() -> dict:
    return {"service": settings.app_name, "docs": "/docs", "health": "/api/health"}
