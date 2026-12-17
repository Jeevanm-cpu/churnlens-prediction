# Deploy Customer Churn Prediction

This repository is a two-service application: a React/Vite frontend and a FastAPI/TensorFlow backend.

## 1. Push this folder to GitHub

Create a GitHub repository and upload the contents of this project (the `customer-churn-prediction` folder contents, not the parent ZIP folder).

## 2. Deploy the backend on Render

1. In Render, choose **New + → Blueprint** and connect this repository. Render detects `render.yaml` at the repository root.
2. When prompted, set `CHURN_CORS_ORIGINS` to the exact deployed Vercel origin, for example `https://your-project.vercel.app` (no trailing slash). If deploying the backend before the frontend, deploy the frontend first or update this value after the Vercel URL is known.
3. Deploy the service. The backend health endpoint is `/api/health`; API documentation is at `/docs`.

If creating a Web Service manually instead of using the Blueprint, use:
- Root Directory: `backend`
- Build Command: `pip install -r requirements.txt`
- Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Environment: `PYTHON_VERSION=3.13.2`
- Environment: `CHURN_CORS_ORIGINS=https://your-project.vercel.app`

The model and preprocessor are included in `backend/artifacts`; the dataset is in `data` at repository root. Keep this repository structure intact because the backend resolves the dataset relative to the project folder.

## 3. Deploy the frontend on Vercel

1. Import the same GitHub repository into Vercel.
2. Set **Root Directory** to `frontend`.
3. Framework preset: **Vite**; Build Command: `npm run build`; Output Directory: `dist`.
4. Add environment variable `VITE_API_BASE_URL` with the full Render service URL, e.g. `https://customer-churn-api.onrender.com` (no `/api` suffix).
5. Deploy.

## 4. Finish CORS configuration

Copy the exact Vercel production origin (scheme + hostname, no path) into the Render environment variable `CHURN_CORS_ORIGINS`. Save/redeploy the backend. If you use a Vercel preview domain, add each required origin as a comma-separated value.

## 5. Verify

- Open `https://YOUR-RENDER-SERVICE.onrender.com/api/health`.
- Open `https://YOUR-RENDER-SERVICE.onrender.com/docs`.
- Open the Vercel URL and test prediction, analytics, performance, and history.

## Important: prediction history storage

The app stores history in SQLite at `backend/storage/history.db` by default. On hosts with an ephemeral filesystem, history may be lost when the service restarts or redeploys. For persistent history on Render, attach a persistent disk (where supported by your plan), mount it at `/var/data`, and set `CHURN_DB_PATH=/var/data/history.db`. For a production multi-instance deployment, use a managed database rather than SQLite.

## Notes

- The backend loads TensorFlow and computes analytics during startup, so the first startup can take a while and the service needs adequate memory.
- The included model artifact was saved with scikit-learn 1.6.1; keep the pinned dependency in `backend/requirements.txt` unchanged unless you retrain/re-export the preprocessor.
- Do not commit `.env` files or secrets. The frontend API URL is a public build-time setting, not a secret.
