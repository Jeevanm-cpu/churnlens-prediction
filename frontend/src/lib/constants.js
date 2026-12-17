// Mirrors the backend feature contract (19 raw inputs, exact training names).
export const YES_NO = ['Yes', 'No']
export const ADDON_OPTIONS = ['Yes', 'No']
export const ADDON_FIELDS = ['OnlineSecurity', 'OnlineBackup', 'DeviceProtection', 'TechSupport', 'StreamingTV', 'StreamingMovies']

export const FEATURE_LABELS = {
  gender: 'Gender', SeniorCitizen: 'Senior citizen', Partner: 'Partner', Dependents: 'Dependents', tenure: 'Tenure',
  PhoneService: 'Phone service', MultipleLines: 'Multiple lines', InternetService: 'Internet service',
  OnlineSecurity: 'Online security', OnlineBackup: 'Online backup', DeviceProtection: 'Device protection',
  TechSupport: 'Tech support', StreamingTV: 'Streaming TV', StreamingMovies: 'Streaming movies', Contract: 'Contract',
  PaperlessBilling: 'Paperless billing', PaymentMethod: 'Payment method', MonthlyCharges: 'Monthly charges', TotalCharges: 'Total charges',
}

export const CONTRACTS = ['Month-to-month', 'One year', 'Two year']
export const PAYMENTS = ['Electronic check', 'Mailed check', 'Bank transfer (automatic)', 'Credit card (automatic)']
export const INTERNET = ['DSL', 'Fiber optic', 'No']

export const DEFAULT_CUSTOMER = {
  gender: 'Female', SeniorCitizen: 0, Partner: 'Yes', Dependents: 'No', tenure: 12,
  PhoneService: 'Yes', MultipleLines: 'No', InternetService: 'DSL',
  OnlineSecurity: 'No', OnlineBackup: 'No', DeviceProtection: 'No', TechSupport: 'No', StreamingTV: 'No', StreamingMovies: 'No',
  Contract: 'Month-to-month', PaperlessBilling: 'Yes', PaymentMethod: 'Electronic check',
  MonthlyCharges: 70, TotalCharges: 840,
}

// Starter inputs only - the prediction for each is always computed by the trained model.
export const STARTERS = [
  {
    id: 'new-fiber', title: 'New fiber customer', hint: '2 months, month-to-month, e-check',
    values: { ...DEFAULT_CUSTOMER, gender: 'Male', Partner: 'No', tenure: 2, InternetService: 'Fiber optic', MultipleLines: 'No',
      Contract: 'Month-to-month', PaymentMethod: 'Electronic check', MonthlyCharges: 75, TotalCharges: 150 },
  },
  {
    id: 'loyal-dsl', title: 'Long-term DSL customer', hint: '60 months, two-year, auto-pay',
    values: { ...DEFAULT_CUSTOMER, Partner: 'Yes', Dependents: 'Yes', tenure: 60, InternetService: 'DSL', OnlineSecurity: 'Yes', TechSupport: 'Yes',
      OnlineBackup: 'Yes', Contract: 'Two year', PaperlessBilling: 'No', PaymentMethod: 'Credit card (automatic)', MonthlyCharges: 58, TotalCharges: 3480 },
  },
  {
    id: 'phone-only', title: 'Phone-only customer', hint: 'No internet, one-year contract',
    values: { ...DEFAULT_CUSTOMER, SeniorCitizen: 1, tenure: 30, InternetService: 'No', MultipleLines: 'Yes',
      OnlineSecurity: 'No internet service', OnlineBackup: 'No internet service', DeviceProtection: 'No internet service',
      TechSupport: 'No internet service', StreamingTV: 'No internet service', StreamingMovies: 'No internet service',
      Contract: 'One year', PaperlessBilling: 'No', PaymentMethod: 'Mailed check', MonthlyCharges: 25, TotalCharges: 750 },
  },
]
