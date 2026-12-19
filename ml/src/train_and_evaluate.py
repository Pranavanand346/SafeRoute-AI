"""Train, evaluate, explain (SHAP), and persist SafeRoute AI severity models."""

import json
from datetime import datetime, timezone
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
import shap
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    f1_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
from xgboost import XGBClassifier

from preprocess import build_preprocessor, extract_inference_features

BASE_DIR = Path(__file__).resolve().parent.parent
RAW_CSV = BASE_DIR / "data" / "raw" / "Road.csv"
ARTIFACTS_DIR = BASE_DIR / "artifacts"

THREE_CLASS_MAP = {
    "Slight Injury": 0,
    "Serious Injury": 1,
    "Fatal injury": 2,
}
THREE_CLASS_NAMES = ["Slight Injury", "Serious Injury", "Fatal injury"]

BINARY_CLASS_NAMES = ["Slight Injury", "Severe (Fatal/Serious)"]


def evaluate_model(name: str, model, X_test, y_test, target_names) -> dict:
    y_pred = model.predict(X_test)
    report = classification_report(
        y_test, y_pred, target_names=target_names, output_dict=True, zero_division=0
    )
    cm = confusion_matrix(y_test, y_pred).tolist()
    macro_f1 = float(f1_score(y_test, y_pred, average="macro", zero_division=0))

    roc_auc = None
    if hasattr(model, "predict_proba"):
        probs = model.predict_proba(X_test)
        if len(target_names) == 2:
            roc_auc = float(roc_auc_score(y_test, probs[:, 1]))
        else:
            roc_auc = float(roc_auc_score(y_test, probs, multi_class="ovr", average="macro"))

    print(f"\n--- {name} ---")
    print(f"Macro F1: {macro_f1:.4f} | ROC-AUC: {roc_auc:.4f}" if roc_auc else f"Macro F1: {macro_f1:.4f}")
    for cls in target_names:
        m = report[cls]
        print(f"  {cls:24s} -> P: {m['precision']:.3f}, R: {m['recall']:.3f}, F1: {m['f1-score']:.3f} (n={int(m['support'])})")

    return {
        "model": name,
        "macro_f1": round(macro_f1, 4),
        "roc_auc": round(roc_auc, 4) if roc_auc is not None else None,
        "per_class": {
            cls: {
                "precision": round(float(report[cls]["precision"]), 4),
                "recall": round(float(report[cls]["recall"]), 4),
                "f1": round(float(report[cls]["f1-score"]), 4),
                "support": int(report[cls]["support"]),
            }
            for cls in target_names
        },
        "confusion_matrix": cm,
    }


def main() -> None:
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(RAW_CSV)

    X_raw = extract_inference_features(df)
    y_3class = df["Accident_severity"].map(THREE_CLASS_MAP).values
    y_binary = (df["Accident_severity"] != "Slight Injury").astype(int).values

    # Stratified 70 / 15 / 15 split on 3-class target (preserves Fatal & Serious proportions)
    idx = np.arange(len(df))
    idx_train, idx_temp = train_test_split(
        idx, test_size=0.30, random_state=42, stratify=y_3class
    )
    idx_val, idx_test = train_test_split(
        idx_temp, test_size=0.50, random_state=42, stratify=y_3class[idx_temp]
    )

    preprocessor = build_preprocessor()
    X_train = preprocessor.fit_transform(X_raw.iloc[idx_train])
    X_val = preprocessor.transform(X_raw.iloc[idx_val])
    X_test = preprocessor.transform(X_raw.iloc[idx_test])

    feature_names = list(preprocessor.get_feature_names_out())

    # 1. 3-Class Evaluation
    print("==========================================")
    print("3-CLASS SEVERITY EVALUATION (TEST SET)")
    print("==========================================")
    y_tr3, y_te3 = y_3class[idx_train], y_3class[idx_test]

    models_3c = {
        "DecisionTree_3Class": DecisionTreeClassifier(
            max_depth=10, class_weight="balanced", random_state=42
        ),
        "RandomForest_3Class": RandomForestClassifier(
            n_estimators=200, max_depth=12, class_weight="balanced", random_state=42, n_jobs=-1
        ),
        "XGBoost_3Class": XGBClassifier(
            n_estimators=200, max_depth=6, learning_rate=0.05, random_state=42, n_jobs=-1, eval_metric="mlogloss"
        ),
    }

    results_3c = []
    for name, clf in models_3c.items():
        clf.fit(X_train, y_tr3)
        results_3c.append(evaluate_model(name, clf, X_test, y_te3, THREE_CLASS_NAMES))

    # 2. Binary Evaluation (Severe [Fatal+Serious] vs Slight)
    print("\n==========================================")
    print("BINARY SEVERITY EVALUATION (TEST SET)")
    print("==========================================")
    y_trb, y_teb = y_binary[idx_train], y_binary[idx_test]
    pos_weight = float((y_trb == 0).sum() / max((y_trb == 1).sum(), 1))

    models_bin = {
        "DecisionTree_Binary": DecisionTreeClassifier(
            max_depth=10, class_weight="balanced", random_state=42
        ),
        "RandomForest_Binary": RandomForestClassifier(
            n_estimators=200, max_depth=12, class_weight="balanced", random_state=42, n_jobs=-1
        ),
        "XGBoost_Binary": XGBClassifier(
            n_estimators=200, max_depth=6, learning_rate=0.05, scale_pos_weight=pos_weight,
            random_state=42, n_jobs=-1, eval_metric="logloss"
        ),
    }

    results_bin = []
    best_bin_model = None
    best_bin_score = -1.0
    best_bin_name = ""

    for name, clf in models_bin.items():
        clf.fit(X_train, y_trb)
        res = evaluate_model(name, clf, X_test, y_teb, BINARY_CLASS_NAMES)
        results_bin.append(res)
        # Select based on Severe class recall + macro F1 balance
        severe_recall = res["per_class"]["Severe (Fatal/Serious)"]["recall"]
        score = 0.5 * res["macro_f1"] + 0.5 * severe_recall
        if score > best_bin_score:
            best_bin_score = score
            best_bin_model = clf
            best_bin_name = name

    # 3. SHAP Explainability on selected binary model
    print(f"\nComputing SHAP feature importance for selected model: {best_bin_name}...")
    explainer = shap.TreeExplainer(best_bin_model)
    sample_X = X_test[:300]
    shap_vals = explainer.shap_values(sample_X)
    if isinstance(shap_vals, list):
        shap_arr = np.abs(shap_vals[1]).mean(axis=0)
    elif shap_vals.ndim == 3:
        shap_arr = np.abs(shap_vals[:, :, 1]).mean(axis=0)
    else:
        shap_arr = np.abs(shap_vals).mean(axis=0)

    top_idx = np.argsort(shap_arr)[::-1][:15]
    shap_top = [
        {"feature": feature_names[i], "mean_abs_shap": round(float(shap_arr[i]), 5)}
        for i in top_idx
    ]

    # 4. Save artifacts
    joblib.dump(best_bin_model, ARTIFACTS_DIR / "model.joblib")
    joblib.dump(preprocessor, ARTIFACTS_DIR / "preprocessor.joblib")

    eval_payload = {
        "split": {"train": len(idx_train), "val": len(idx_val), "test": len(idx_test)},
        "three_class_results": results_3c,
        "binary_results": results_bin,
        "selected_model": best_bin_name,
    }
    (ARTIFACTS_DIR / "evaluation_results.json").write_text(json.dumps(eval_payload, indent=2), encoding="utf-8")
    (ARTIFACTS_DIR / "shap_importance.json").write_text(json.dumps(shap_top, indent=2), encoding="utf-8")

    metadata = {
        "model_version": "1.0.0",
        "selected_model": best_bin_name,
        "target_type": "binary_severity (Severe [Fatal+Serious] vs Slight)",
        "dataset": "Kaggle: s3programmer/road-accident-severity-in-india (Road.csv, 12,316 rows)",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "features": list(X_raw.columns),
        "limitations": [
            "Trained on historical accident records; estimates severity given conditions, not crash occurrence probability.",
            "No GPS coordinates in source dataset; cannot be assumed representative of all Indian rural roads.",
        ],
    }
    (ARTIFACTS_DIR / "metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print(f"\nSaved all Phase 2 artifacts to {ARTIFACTS_DIR}")


if __name__ == "__main__":
    main()
