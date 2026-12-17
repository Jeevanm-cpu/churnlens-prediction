"""Feature contract of the trained model.

The order below is the exact column order the ColumnTransformer was fitted
with (checked against ``preprocessor.feature_names_in_`` at start-up).
"""
from __future__ import annotations

FEATURE_ORDER: list[str] = [
    "gender",
    "SeniorCitizen",
    "Partner",
    "Dependents",
    "tenure",
    "PhoneService",
    "MultipleLines",
    "InternetService",
    "OnlineSecurity",
    "OnlineBackup",
    "DeviceProtection",
    "TechSupport",
    "StreamingTV",
    "StreamingMovies",
    "Contract",
    "PaperlessBilling",
    "PaymentMethod",
    "MonthlyCharges",
    "TotalCharges",
]

NUMERIC_FEATURES = ["SeniorCitizen", "tenure", "MonthlyCharges", "TotalCharges"]

ADDON_FEATURES = [
    "OnlineSecurity",
    "OnlineBackup",
    "DeviceProtection",
    "TechSupport",
    "StreamingTV",
    "StreamingMovies",
]

# Ranges observed in the IBM Telco dataset (used only for *warnings*).
TRAINING_RANGES = {
    "tenure": (0, 72),
    "MonthlyCharges": (18.25, 118.75),
    "TotalCharges": (0.0, 8684.8),
}

# Presentation-only risk policy (NOT trained classes).
CLASSIFICATION_THRESHOLD = 0.5
RISK_LOW_BELOW = 0.30
RISK_HIGH_FROM = 0.60
