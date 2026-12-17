# Dataset folder

`WA_Fn-UseC_-Telco-Customer-Churn.csv` (IBM Telco Customer Churn, 7,043 rows, 21 columns) lives here.

The backend reads it at start-up to power the **Overview** and **Customer analytics** pages. It is scored with the
saved model, so every chart is real. It is *not* needed for single-customer prediction: if the file is missing, the
app still predicts and the analytics pages say the dataset is unavailable.

To use another location set `CHURN_DATASET_PATH` in `backend/.env`.

The dataset has no complaints field, so complaints are not used anywhere in this project.
