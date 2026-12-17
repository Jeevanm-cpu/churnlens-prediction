"""Reliable loading of the two trained artifacts.

Why this module exists (findings from inspecting ``preprocessor.pkl``):

1. The file is a plain ``joblib`` dump of a scikit-learn ``ColumnTransformer``
   (StandardScaler + OneHotEncoder). It is *not* a dill dump.
2. It contains exactly one reference to dill: ``dill._dill._load_type('slice')``
   (used for ``ColumnTransformer.output_indices_``). Google Colab imports dill,
   which is why that reference leaked into the pickle.
3. Separately, scikit-learn >= 1.7 renamed internal classes
   (``_RemainderColsList``), so a pickle made with 1.6.1 cannot be restored by
   newer versions. The fix is to pin ``scikit-learn==1.6.1`` - installing dill
   does not help with that.

We therefore (a) pin scikit-learn 1.6.1, (b) install dill (so the pickle loads
natively) and (c) fall back to a tiny, safe shim for the single ``_load_type``
reference if dill is not importable, so the app still starts.
"""
from __future__ import annotations

import builtins
import logging
import sys
import types
from pathlib import Path
from typing import Any

import joblib

from app.core.config import settings
from app.models.features import FEATURE_ORDER

log = logging.getLogger("churn.loader")


class ArtifactError(RuntimeError):
    """Raised with a human-readable message when an artifact cannot be used."""


def _ensure_dill_compat() -> str:
    """Make ``dill._dill._load_type`` resolvable. Returns 'dill' or 'shim'."""
    try:
        import dill  # noqa: F401

        return "dill"
    except ImportError:
        pass

    def _load_type(name: str) -> Any:
        # dill only uses this for plain builtin types such as ``slice``.
        value = getattr(builtins, name, None)
        if not isinstance(value, type):
            raise ArtifactError(f"Unsupported dill type reference in preprocessor: {name!r}")
        return value

    dill_mod = types.ModuleType("dill")
    inner = types.ModuleType("dill._dill")
    inner._load_type = _load_type  # type: ignore[attr-defined]
    dill_mod._dill = inner  # type: ignore[attr-defined]
    sys.modules.setdefault("dill", dill_mod)
    sys.modules.setdefault("dill._dill", inner)
    log.warning("dill is not installed - using built-in compatibility shim for the preprocessor.")
    return "shim"


def load_preprocessor(path: Path | None = None) -> tuple[Any, dict[str, Any]]:
    import sklearn

    path = Path(path or settings.preprocessor_path)
    if not path.is_file():
        raise ArtifactError(f"Preprocessor not found at {path}. Place preprocessor.pkl in backend/artifacts/.")

    mode = _ensure_dill_compat()
    try:
        pre = joblib.load(path)
    except AttributeError as exc:
        if "_RemainderColsList" in str(exc) or "_RemainderColsList" in repr(exc):
            raise ArtifactError(
                f"scikit-learn {sklearn.__version__} cannot read a preprocessor pickled with "
                f"{settings.expected_sklearn}. Run: pip install scikit-learn=={settings.expected_sklearn}"
            ) from exc
        raise ArtifactError(f"Could not load preprocessor: {exc}") from exc
    except ModuleNotFoundError as exc:
        raise ArtifactError(f"Missing module while loading preprocessor: {exc}. Run: pip install -r requirements.txt") from exc

    # ---- verify it is exactly what training produced ----
    names = list(getattr(pre, "feature_names_in_", []))
    if names != FEATURE_ORDER:
        raise ArtifactError(f"Preprocessor feature order mismatch.\nexpected={FEATURE_ORDER}\nfound={names}")
    out_dim = len(pre.get_feature_names_out())
    if out_dim != settings.expected_input_dim:
        raise ArtifactError(f"Preprocessor outputs {out_dim} features, expected {settings.expected_input_dim}.")

    info = {
        "sklearn_runtime": sklearn.__version__,
        "sklearn_expected": settings.expected_sklearn,
        "sklearn_match": sklearn.__version__ == settings.expected_sklearn,
        "dill_mode": mode,
        "input_features": len(names),
        "output_features": out_dim,
    }
    if not info["sklearn_match"]:
        log.warning("scikit-learn %s != %s (training version)", sklearn.__version__, settings.expected_sklearn)
    return pre, info


def load_model(path: Path | None = None) -> tuple[Any, dict[str, Any]]:
    path = Path(path or settings.model_path)
    if not path.is_file():
        raise ArtifactError(f"Model not found at {path}. Place customer_churn_dnn.keras in backend/artifacts/.")
    try:
        import keras  # noqa: F401  (Keras 3, bundled with TensorFlow >= 2.16)
        import tensorflow as tf

        model = tf.keras.models.load_model(path, compile=False)  # inference only; weights untouched
    except Exception as exc:  # noqa: BLE001
        raise ArtifactError(f"Could not load Keras model: {exc}") from exc

    shape = tuple(model.input_shape)
    if shape[-1] != settings.expected_input_dim:
        raise ArtifactError(f"Model expects {shape[-1]} inputs, expected {settings.expected_input_dim}.")
    if tuple(model.output_shape)[-1] != 1:
        raise ArtifactError("Model output is not a single sigmoid neuron.")

    import keras as _keras

    layers = []
    for layer in model.layers:
        entry: dict[str, Any] = {"type": type(layer).__name__, "name": layer.name}
        cfg = layer.get_config()
        if "units" in cfg:
            entry["units"] = cfg["units"]
        if "activation" in cfg and isinstance(cfg["activation"], str):
            entry["activation"] = cfg["activation"]
        if "rate" in cfg:
            entry["rate"] = cfg["rate"]
        entry["params"] = int(layer.count_params())
        layers.append(entry)

    info = {
        "input_shape": list(shape),
        "output_shape": list(model.output_shape),
        "parameters": int(model.count_params()),
        "layers": layers,
        "tensorflow": tf.__version__,
        "keras": _keras.__version__,
    }
    return model, info
