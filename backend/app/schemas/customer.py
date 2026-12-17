from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

YesNo = Literal["Yes", "No"]
AddOn = Literal["Yes", "No", "No internet service"]

ADDON_FIELDS = (
    "OnlineSecurity",
    "OnlineBackup",
    "DeviceProtection",
    "TechSupport",
    "StreamingTV",
    "StreamingMovies",
)


class CustomerInput(BaseModel):
    """The 19 raw model inputs, named exactly as in the training dataframe."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    gender: Literal["Female", "Male"]
    SeniorCitizen: Literal[0, 1]
    Partner: YesNo
    Dependents: YesNo
    tenure: int = Field(ge=0, le=72, description="Months with the company (training range 0-72).")
    PhoneService: YesNo
    MultipleLines: Literal["Yes", "No", "No phone service"]
    InternetService: Literal["DSL", "Fiber optic", "No"]
    OnlineSecurity: AddOn
    OnlineBackup: AddOn
    DeviceProtection: AddOn
    TechSupport: AddOn
    StreamingTV: AddOn
    StreamingMovies: AddOn
    Contract: Literal["Month-to-month", "One year", "Two year"]
    PaperlessBilling: YesNo
    PaymentMethod: Literal[
        "Electronic check",
        "Mailed check",
        "Bank transfer (automatic)",
        "Credit card (automatic)",
    ]
    MonthlyCharges: float = Field(ge=0, le=500, allow_inf_nan=False)
    TotalCharges: float = Field(ge=0, le=100000, allow_inf_nan=False)

    @model_validator(mode="after")
    def _check_service_consistency(self) -> "CustomerInput":
        # Phone service <-> MultipleLines
        if self.PhoneService == "No" and self.MultipleLines != "No phone service":
            raise ValueError("MultipleLines must be 'No phone service' when PhoneService is 'No'.")
        if self.PhoneService == "Yes" and self.MultipleLines == "No phone service":
            raise ValueError("MultipleLines cannot be 'No phone service' when PhoneService is 'Yes'.")

        # Internet service <-> add-ons
        for name in ADDON_FIELDS:
            value = getattr(self, name)
            if self.InternetService == "No" and value != "No internet service":
                raise ValueError(f"{name} must be 'No internet service' when InternetService is 'No'.")
            if self.InternetService != "No" and value == "No internet service":
                raise ValueError(f"{name} cannot be 'No internet service' when the customer has internet service.")
        return self
