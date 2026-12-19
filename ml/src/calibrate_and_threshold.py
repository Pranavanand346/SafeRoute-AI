"""Evaluate probability calibration and select operating threshold on validation set only."""

import json
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import brier_score_loss, precision_recall_curve
from sklearn.model_selection import train_test_split

from preprocess import extract_inference_features

BASE_DIR = Path(__file__).resolve().parent.parent
RAW_CSV = BASE_DIR / "data" / "raw" / "Road.csv"
ARTIFACTS_DIR = BASE_DIR / "artifacts"


def main() -> None:
    df = pd.read_csv(RAW_CSV)
    X_raw = extract_inference_features(df)
    y_3class = df["Accident_severity"].map(
        {"Slight Injury": 0, "Serious Injury": 1, "Fatal injury": 2}
    ).values
    y_binary = (df["Accident_severity"] != "Slight Injury").astype(int).values

    idx = np.arange(len(df))
    idx_train, idx_temp = train_test_split(
        idx, test_size=0.30, random_state=42, stratify=y_3class
    )
    idx_val, _ = train_test_split(
        idx_temp, test_size=0.50, random_state=42, stratify=y_3class[idx_temp]
    )

    preprocessor = joblib.load(ARTIFACTS_DIR / "preprocessor.joblib")
    model = joblib.load(ARTIFACTS_DIR / "model.joblib")

    X_val = preprocessor.transform(X_raw.iloc[idx_val])
    y_val = y_binary[idx_val]

    probs_val = model.predict_proba(X_val)[:, 1]
    brier = float(brier_score_loss(y_val, probs_val))

    precisions, recalls, thresholds = precision_recall_curve(y_val, probs_val)
    f1s = 2 * (precisions[:-1] * recalls[:-1]) / np.maximum(precisions[:-1] + recalls[:-1], 1e-9)
    best_idx = int(np.argmax(f1s))
    selected_threshold = float(thresholds[best_idx])

    print(f"Validation Brier Score: {brier:.4f}")
    print(
        f"Selected Validation Threshold: {selected_threshold:.4f} "
        f"(Val Precision={precisions[best_idx]:.3f}, Val Recall={recalls[best_idx]:.3f}, Val F1={f1s[best_idx]:.3f})"
    )

    meta_path = ARTIFACTS_DIR / "metadata.json"
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    meta["operating_threshold"] = round(selected_threshold, 4)
    meta["validation_brier_score"] = round(brier, 4)
    meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
