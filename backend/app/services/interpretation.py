from __future__ import annotations

from app.models.features import CLASSIFICATION_THRESHOLD


def interpret(prediction: str, p: float, risk: str, what_if: list[dict]) -> dict[str, str]:
    pct = p * 100
    if prediction == "Churn":
        headline = f"Likely to churn - {pct:.1f}% churn probability ({risk} risk)"
        detail = (
            f"The DNN's sigmoid output ({p:.3f}) is at or above the {CLASSIFICATION_THRESHOLD:.1f} decision threshold, "
            "so this customer is classified as Churn."
        )
    else:
        headline = f"Likely to stay - {pct:.1f}% churn probability ({risk} risk)"
        detail = (
            f"The DNN's sigmoid output ({p:.3f}) is below the {CLASSIFICATION_THRESHOLD:.1f} decision threshold, "
            "so this customer is classified as No Churn."
        )
    best = [w for w in what_if if w["change_points"] < -0.5][:2]
    if best:
        names = " and ".join(f"'{w['title']}' ({w['change_points']:+.1f} pts)" for w in best)
        detail += f" In model what-if simulations the largest reductions came from {names}."
    elif prediction == "Churn":
        detail += " None of the simulated single changes lowered the probability meaningfully."
    caveat = (
        "The model was trained with balanced class weights to catch more churners (recall 75.09%), which makes it flag more "
        "customers than actually leave (precision 53.42%). Treat the probability as a risk-ranking score, not a calibrated "
        "likelihood. The dataset has no complaints field, so complaints are not part of this prediction."
    )
    return {"headline": headline, "detail": detail, "caveat": caveat}
