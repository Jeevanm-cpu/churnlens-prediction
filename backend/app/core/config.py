"""Central configuration. All paths are resolved relative to this file, so the
project works from any working directory and on any operating system."""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[2]
PROJECT_DIR = BACKEND_DIR.parent


def _path_from_env(name: str, default: Path) -> Path:
    raw = os.getenv(name)
    if not raw:
        return default
    p = Path(raw).expanduser()
    return p if p.is_absolute() else (BACKEND_DIR / p).resolve()


def _load_dotenv() -> None:
    """Tiny .env reader (no extra dependency). Real environment variables win."""
    env_file = BACKEND_DIR / ".env"
    if not env_file.is_file():
        return
    for line in env_file.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_dotenv()


@dataclass(frozen=True)
class Settings:
    app_name: str = "Customer Churn Prediction API"
    version: str = "1.0.0"

    artifacts_dir: Path = field(default_factory=lambda: _path_from_env("CHURN_ARTIFACTS_DIR", BACKEND_DIR / "artifacts"))
    model_path: Path = field(default_factory=lambda: _path_from_env("CHURN_MODEL_PATH", BACKEND_DIR / "artifacts" / "customer_churn_dnn.keras"))
    preprocessor_path: Path = field(default_factory=lambda: _path_from_env("CHURN_PREPROCESSOR_PATH", BACKEND_DIR / "artifacts" / "preprocessor.pkl"))
    dataset_path: Path = field(default_factory=lambda: _path_from_env("CHURN_DATASET_PATH", PROJECT_DIR / "data" / "WA_Fn-UseC_-Telco-Customer-Churn.csv"))
    db_path: Path = field(default_factory=lambda: _path_from_env("CHURN_DB_PATH", BACKEND_DIR / "storage" / "history.db"))

    cors_origins: tuple[str, ...] = field(
        default_factory=lambda: tuple(
            o.strip()
            for o in os.getenv(
                "CHURN_CORS_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
            ).split(",")
            if o.strip()
        )
    )

    # Expected values of the training environment (documented in README).
    expected_sklearn: str = "1.6.1"
    expected_input_dim: int = 45
    expected_feature_count: int = 19


settings = Settings()
