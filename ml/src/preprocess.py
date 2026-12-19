"""Consistent preprocessing pipeline for SafeRoute AI (Training & Inference)."""

from typing import List
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

NUMERIC_FEATURES: List[str] = ["Hour_of_day"]

CATEGORICAL_FEATURES: List[str] = [
    "Day_of_week",
    "Type_of_vehicle",
    "Lanes_or_Medians",
    "Road_allignment",
    "Types_of_Junction",
    "Road_surface_type",
    "Road_surface_conditions",
    "Light_conditions",
    "Weather_conditions",
]

ALL_INFERENCE_FEATURES: List[str] = NUMERIC_FEATURES + CATEGORICAL_FEATURES


def extract_inference_features(df: pd.DataFrame) -> pd.DataFrame:
    """Extract and normalize the 10 live-inference features from raw Road.csv or inference input."""
    out = pd.DataFrame(index=df.index)

    if "Hour_of_day" in df.columns:
        out["Hour_of_day"] = pd.to_numeric(df["Hour_of_day"], errors="coerce")
    elif "Time" in df.columns:
        parsed = pd.to_datetime(df["Time"], format="%H:%M:%S", errors="coerce")
        out["Hour_of_day"] = parsed.dt.hour
    else:
        out["Hour_of_day"] = 12

    for col in CATEGORICAL_FEATURES:
        if col in df.columns:
            out[col] = df[col].fillna("Unknown").astype(str).str.strip()
        else:
            out[col] = "Unknown"

    return out[ALL_INFERENCE_FEATURES]


def build_preprocessor() -> ColumnTransformer:
    """Build sklearn ColumnTransformer for numeric + categorical features."""
    numeric_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )

    categorical_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="constant", fill_value="Unknown")),
            ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ]
    )

    return ColumnTransformer(
        transformers=[
            ("num", numeric_transformer, NUMERIC_FEATURES),
            ("cat", categorical_transformer, CATEGORICAL_FEATURES),
        ],
        remainder="drop",
    )
