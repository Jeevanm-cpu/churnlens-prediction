"""Manual smoke test of every endpoint using the real model. Run from backend/: python tests/smoke_api.py (needs requirements-dev.txt)."""
import json, sys
from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fastapi.testclient import TestClient
from app.main import app
good = {"gender":"Female","SeniorCitizen":0,"Partner":"Yes","Dependents":"No","tenure":2,"PhoneService":"Yes","MultipleLines":"No","InternetService":"Fiber optic","OnlineSecurity":"No","OnlineBackup":"No","DeviceProtection":"No","TechSupport":"No","StreamingTV":"No","StreamingMovies":"No","Contract":"Month-to-month","PaperlessBilling":"Yes","PaymentMethod":"Electronic check","MonthlyCharges":75.0,"TotalCharges":150.0}
with TestClient(app) as c:
    h=c.get("/api/health").json(); print(json.dumps(h,indent=1)[:900])
    r=c.post("/api/predict",json=good,headers={"X-Session-Id":"sess-test1"}); print(r.status_code)
    j=r.json(); print({k:j[k] for k in ("id","prediction","churn_probability","risk_category","warnings")}); print(j["interpretation"]["headline"]); print([ (w["id"],w["change_points"]) for w in j["what_if"]]); print(j["dataset_context"])
    stay=dict(good,tenure=60,Contract="Two year",InternetService="DSL",PaymentMethod="Credit card (automatic)",OnlineSecurity="Yes",TechSupport="Yes",MonthlyCharges=55,TotalCharges=3300)
    print("stay:",c.post("/api/predict?save=false",json=stay).json()["churn_probability"])
    bad=dict(good,InternetService="No"); print(c.post("/api/predict",json=bad).json())
    bad2=dict(good,tenure=200,gender="X"); print(c.post("/api/predict",json=bad2).json())
    print(c.post("/api/predict",json={"gender":"Male"}).status_code)
    a=c.get("/api/analytics").json(); print(a["kpis"]); print(a["source"]["active_filters"])
    print(c.get("/api/analytics?contract=Two year&scope=test").json()["kpis"])
    p=c.get("/api/model/performance").json(); print(p["live_verification"])
    print(c.get("/api/history").json()["summary"], c.get("/api/history").json()["total"])
    i=c.get("/api/history").json()["items"][0]; print(i); print(c.delete("/api/history/"+i["id"]).json(), c.delete("/api/history/nope").status_code)
    print(c.get("/api/model/info").json()["architecture"])
