"""Standalone sanity check - run from backend/:  python scripts/verify_artifacts.py

Loads the saved preprocessor + DNN, checks shapes, then (if the CSV is present)
reproduces the notebook's 70/15/15 split and recomputes the test metrics."""
import os, sys
from pathlib import Path

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.analytics_service import AnalyticsService
from app.services.model_service import ChurnModelService


def main() -> int:
    ms = ChurnModelService(); ms.load()
    if not ms.ready:
        print("FAIL:", ms.load_error); return 1
    print("preprocessor:", ms.preprocessor_info)
    print("model input/output:", ms.model_info["input_shape"], ms.model_info["output_shape"])
    an = AnalyticsService(ms); an.load()
    if not an.available:
        print("Dataset check skipped:", an.error); return 0
    v = an.live_verification
    print(f"test records {v['test_records']}  acc {v['accuracy']:.4f}  prec {v['precision']:.4f}  rec {v['recall']:.4f}  f1 {v['f1']:.4f}")
    print("confusion matrix:", v["confusion_matrix"])
    expected = [[592, 184], [70, 211]]
    ok = v["confusion_matrix"] == expected
    print("MATCHES your reported results" if ok else "DIFFERS from reported confusion matrix", expected)
    return 0 if ok else 2


if __name__ == "__main__":
    raise SystemExit(main())
