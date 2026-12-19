"""Reusable ML Inference Service for SafeRoute AI.

Loads pre-trained model.joblib and preprocessor.joblib once at startup.
Never retrains inside the API.
"""

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List
import joblib
import pandas as pd

from app.core.config import settings


class MLInferenceService:
    def __init__(self, artifacts_dir: str | Path | None = None) -> None:
        self.artifacts_dir = Path(artifacts_dir or settings.ML_ARTIFACTS_DIR)
        self.model = joblib.load(self.artifacts_dir / "model.joblib")
        self.preprocessor = joblib.load(self.artifacts_dir / "preprocessor.joblib")
        self.metadata: Dict[str, Any] = json.loads(
            (self.artifacts_dir / "metadata.json").read_text(encoding="utf-8")
        )
        self.shap_top: List[Dict[str, Any]] = json.loads(
            (self.artifacts_dir / "shap_importance.json").read_text(encoding="utf-8")
        )
        self.threshold: float = float(self.metadata.get("operating_threshold", 0.5))
        self.required_features: List[str] = self.metadata["features"]

    def predict_severity(self, features: Dict[str, Any]) -> Dict[str, Any]:
        """Validate exact feature schema and return severe-class probability + explanation."""
        missing = [f for f in self.required_features if f not in features or features[f] is None]
        if missing:
            raise ValueError(f"Missing required inference features: {missing}")

        row = {f: features[f] for f in self.required_features}
        df = pd.DataFrame([row])
        X = self.preprocessor.transform(df)
        prob_severe = float(self.model.predict_proba(X)[0, 1])
        predicted_class = (
            "Severe (Fatal/Serious)" if prob_severe >= self.threshold else "Slight Injury"
        )

        return {
            "assessment_type": "ml_accident_severity_prior",
            "severe_probability": round(prob_severe, 4),
            "operating_threshold": self.threshold,
            "predicted_class": predicted_class,
            "model_version": self.metadata.get("model_version", "1.0.0"),
            "selected_model": self.metadata.get("selected_model", "XGBoost_Binary"),
            "top_global_drivers": self.shap_top[:5],
            "disclaimer": (
                "Estimates accident severity given conditions if a crash occurs; "
                "not a prediction of crash occurrence probability."
            ),
            "predicted_at": datetime.now(timezone.utc).isoformat(),
        }


ml_service = MLInferenceService()
