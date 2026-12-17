# Churnlens: Customer Churn Prediction Platform

A React + FastAPI web app that serves your **trained** Deep Neural Network (`customer_churn_dnn.keras`) and your **fitted** preprocessing pipeline (`preprocessor.pkl`) for the IBM Telco Customer Churn dataset. Nothing is retrained, replaced or refitted.

| Layer | Stack |
|---|---|
| Frontend | React 18, Vite 5, Tailwind CSS 3, Framer Motion, Recharts, Lucide, React Router 7 |
| Backend | FastAPI, Pydantic v2, TensorFlow 2.20 / Keras 3, scikit-learn 1.6.1, pandas, NumPy, joblib, dill |
| Storage | SQLite (prediction history) |

> **Dataset limitation:** the IBM Telco dataset has **no complaints field**. Complaints were not used to train the model and are not used anywhere in this app.

---

## 1. Quick start

You need **Python 3.10 to 3.13** (TensorFlow 2.20 has no Python 3.14 build) and **Node.js 18+**.

**Terminal 1: backend (http://127.0.0.1:8000)**
```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt    # first install downloads TensorFlow (~600 MB)
python scripts/verify_artifacts.py # optional: proves the model + preprocessor load and reproduce your metrics
python -m uvicorn app.main:app --port 8000
```

**Terminal 2: frontend (http://localhost:5173)**
```bash
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173**. The status pill in the top bar turns green ("Model online") when the API is ready.

Shortcuts: `start-backend.sh` / `start-frontend.sh` (macOS/Linux) and `start-backend.bat` / `start-frontend.bat` (Windows) do the same thing.

In development Vite proxies `/api` to `127.0.0.1:8000`, so no CORS setup is needed. Interactive API docs: http://127.0.0.1:8000/docs

### Production-style run
```bash
cd frontend && npm run build && npm run preview   # http://127.0.0.1:4173, still proxies /api to :8000
```
If you host the API on another domain, set `VITE_API_BASE_URL` (see `frontend/.env.example`) before building and add the site's origin to `CHURN_CORS_ORIGINS` (see `backend/.env.example`).

---

## 2. The artifact compatibility problem, and the fix

I inspected `preprocessor.pkl` opcode by opcode instead of guessing. Findings:

1. It is a **plain `joblib` dump of a scikit-learn `ColumnTransformer`** (`StandardScaler` on 4 numeric columns plus `OneHotEncoder` on 15 categorical columns, 19 inputs and 45 outputs). It is *not* a dill dump.
2. It contains **exactly one dill reference**: `dill._dill._load_type('slice')`, used for `ColumnTransformer.output_indices_`. Colab had dill loaded when you saved it, which is why the reference leaked in.
3. The earlier `AttributeError: _RemainderColsList` is a **different problem**: scikit-learn 1.7+ changed internal classes, so a pickle from 1.6.1 cannot be read by 1.9.1. Installing dill does **not** fix that. Only pinning `scikit-learn==1.6.1` does.

What the project does (`backend/app/services/artifact_loader.py`):

* Pins `scikit-learn==1.6.1` and installs `dill==0.4.0`, so the pickle loads natively.
* If dill is ever missing, it installs a small shim that resolves only `_load_type('slice')`. The app still starts, and it logs a warning.
* If scikit-learn is the wrong version, it fails with a plain message: *"scikit-learn X cannot read a preprocessor pickled with 1.6.1. Run: pip install scikit-learn==1.6.1"*.
* At start-up it verifies the 19 feature names and their exact order, that the encoder outputs 45 columns, that the model input shape is `(None, 45)` with one sigmoid output, and that a real forward pass returns a probability in [0, 1].
* The model is loaded with `compile=False` (inference only); weights are untouched.

---

## 3. Features and pages

| Page | What it does |
|---|---|
| **Overview** | KPIs (total, predicted churners, predicted non-churners, average churn probability, high-risk), model metrics, churn / contract / monthly-charge / tenure charts, interactive filters (contract, internet, payment, gender, tenure range, all data vs held-out test set), recent prediction activity |
| **Predict churn** | Five-section form covering all 19 model features. Dependent fields adjust automatically (no phone service, no internet service). Total charges can be estimated. Starter profiles fill the form only; the model computes every result |
| **Prediction results** | Churn / No Churn, churn and non-churn probability, animated gauge, risk band, plain-language interpretation, customer summary, real segment churn rates from the CSV, and "what-if" retention simulations |
| **Customer analytics** | Churn split, risk bands, churn by contract, tenure, internet service and payment method, monthly-charges distribution, churn-probability distribution, with the same filters |
| **Model performance** | Your exact test metrics, confusion matrix (original / improved), original vs improved comparison, training and validation accuracy and loss curves |
| **History** | Saved predictions with filters, single delete, clear all |
| **About** | Problem, dataset, preprocessing, architecture (read live from the loaded model), training, class imbalance, metrics, limitations, future work |

### Where every number comes from

* **Predictions**: your saved preprocessor, then your saved DNN, then the sigmoid output. Class is Churn at probability >= 0.5. Nothing is hard-coded.
* **Risk bands** (presentation policy, not trained classes): Low < 30%, Medium 30% to < 60%, High >= 60%.
* **Test metrics** (accuracy 75.97%, precision 53.42%, recall 75.09%, F1 62.43%; confusion matrix `[[592,184],[70,211]]`) come from your notebook outputs in `backend/artifacts/evaluation_results.json`. At start-up the backend **recomputes** them from the saved model and the reproduced 70/15/15 split (`random_state=42`), and the Performance page shows a "re-verified" badge only if they match.
* **Training curves** were parsed verbatim from the epoch logs stored in your notebook's outputs (`training_history.json`: 15 epochs for the improved model, 12 for the original, rounded to 4 decimals as Keras printed them). Nothing is simulated.
* **Analytics** are computed from your CSV and scored by the real model. "All customers" includes the 70% of rows the model trained on, so use *Held-out test set* for out-of-sample numbers. The UI says so.
* **What-if simulations** re-run the model with one input changed. They describe what the model learned, not proven cause and effect.
* Because of class weighting, probabilities are inflated relative to true likelihoods. Treat them as a **risk ranking**. About half of flagged customers are false alarms (precision 53.42%).

---

## 4. REST API

| Method | Path | Notes |
|---|---|---|
| POST | `/api/predict?save=true` | Body: the 19 features (exact training names). Optional header `X-Session-Id`. Returns prediction, probabilities, risk, interpretation, what-ifs, dataset context, warnings |
| GET | `/api/health` | Model / preprocessor / dataset status and library versions |
| GET | `/api/analytics` | Query: `contract`, `internet_service`, `payment_method`, `gender`, `scope=all\|test`, `tenure_min`, `tenure_max` |
| GET | `/api/history` | Query: `prediction`, `risk`, `session_id`, `limit`, `offset` |
| DELETE | `/api/history/{id}` and `/api/history` | Delete one record / clear all |
| GET | `/api/model/performance` | Evaluation, training history, live verification |
| GET | `/api/model/info` | Features, layers read from the loaded model, risk policy |

**Validation** (Pydantic, HTTP 422 with `{"error": {"code", "message", "details": [{"field", "message"}]}}`): exact category values, tenure 0 to 72 (whole months), monthly charges 0 to 500, total charges 0 to 100,000, no NaN or Infinity, no unknown fields, and consistency rules (`MultipleLines` must be "No phone service" iff `PhoneService` = No; all six add-ons must be "No internet service" iff `InternetService` = No). Out-of-range or odd-looking values that are still legal produce `warnings`, not errors. Unknown categories can never reach the encoder, and the encoder itself uses `handle_unknown='ignore'`.

**Privacy:** history stores only the result, a random session id, contract, internet service, tenure and monthly charge. Gender, age, partner, dependents, payment method and other personal fields are never persisted.

---

## 5. Project structure

```
customer-churn-prediction/
├── backend/
│   ├── app/
│   │   ├── main.py                  FastAPI app, lifespan loading, error handlers
│   │   ├── core/config.py           environment-independent paths and settings
│   │   ├── models/features.py       19-feature contract, risk policy constants
│   │   ├── schemas/                 Pydantic request / response models
│   │   ├── routes/                  predict, history, system (health, analytics, model)
│   │   └── services/                artifact_loader, model_service, analytics_service,
│   │                                history_service (SQLite), risk, interpretation
│   ├── artifacts/                   customer_churn_dnn.keras, preprocessor.pkl,
│   │                                evaluation_results.json, training_history.json
│   ├── scripts/verify_artifacts.py  standalone load + metric reproduction check
│   ├── tests/smoke_api.py           end-to-end API smoke test (needs requirements-dev.txt)
│   ├── requirements.txt, requirements-dev.txt, .env.example
├── frontend/
│   ├── src/{components,pages,layouts,services,hooks,lib}
│   ├── package.json, package-lock.json, vite.config.js, tailwind.config.js, .env.example
├── data/                            put the Telco CSV here (included) + README
├── start-backend.sh/.bat, start-frontend.sh/.bat
└── README.md, .gitignore
```

---

## 6. What was and was not tested

Tested in the build environment (Linux, Python 3.13, Node 22):

* Preprocessor and model load; encoded width 45; model input `(None, 45)`; loading with real dill, with the shim, and the clear error under scikit-learn 1.9.1.
* Test metrics reproduced from the saved artifacts: accuracy 0.759697, precision 0.534177, recall 0.750890, F1 0.624260, confusion matrix `[[592,184],[70,211]]`, identical to your notebook.
* Every endpoint against the live model, including validation failures (422), history create / filter / delete, and analytics filters.
* Frontend production build, plus a scripted browser run (Chromium) through all seven pages: submit predictions, apply filters, delete history, mobile viewport (no horizontal overflow), no console errors.
* `npm audit --omit=dev`: 0 vulnerabilities. Dev-tooling advisories (Vite 5 / esbuild dev server, PostCSS) remain; they affect only the local dev server.

**Not tested:** Windows and macOS (the `.bat` scripts are untested), Python versions other than 3.13, GPU execution, other browsers than Chromium, and multi-user or production deployment. The first backend start takes about 10 to 20 seconds while TensorFlow loads and the 7,043 rows are scored.

## 7. Troubleshooting

* **"Cannot reach the API"**: start the backend first; check http://127.0.0.1:8000/api/health.
* **`_RemainderColsList` error**: wrong scikit-learn. Run `pip install scikit-learn==1.6.1`.
* **Analytics say "dataset unavailable"**: the CSV is missing from `data/`. Prediction still works.
* **Port in use**: `python -m uvicorn app.main:app --port 8001` and set `VITE_PROXY_TARGET=http://127.0.0.1:8001` before `npm run dev`.
* **TensorFlow will not install**: use Python 3.10 to 3.13 (not 3.14), 64-bit.
