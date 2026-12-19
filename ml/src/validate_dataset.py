"""Dataset validation script for SafeRoute AI (Phase 2).

Inspects the downloaded Kaggle dataset, copies it to ml/data/raw/,
and prints exact record counts, columns, missing values, class distribution,
and temporal/geographic coverage.
"""

import json
import shutil
from pathlib import Path
import pandas as pd

CACHE_DIR = Path(r"C:\Users\prana\.cache\kagglehub\datasets\s3programmer\road-accident-severity-in-india\versions\1")
RAW_DIR = Path(__file__).resolve().parent.parent / "data" / "raw"
PROCESSED_DIR = Path(__file__).resolve().parent.parent / "data" / "processed"


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

    csv_files = list(CACHE_DIR.glob("*.csv"))
    if not csv_files:
        raise FileNotFoundError(f"No CSV files found in {CACHE_DIR}")

    for f in csv_files:
        dest = RAW_DIR / f.name
        if not dest.exists():
            shutil.copy2(f, dest)
        print(f"Found CSV: {f.name} ({f.stat().st_size:,} bytes)")

    primary_csv = RAW_DIR / csv_files[0].name
    df = pd.read_csv(primary_csv)

    print(f"\n=== DATASET SUMMARY: {primary_csv.name} ===")
    print(f"Rows: {len(df):,}")
    print(f"Columns ({len(df.columns)}): {list(df.columns)}")

    print("\n=== COLUMN DETAILS & MISSING VALUES ===")
    col_info = []
    for col in df.columns:
        null_count = int(df[col].isna().sum())
        null_pct = round(null_count / len(df) * 100, 2)
        nunique = int(df[col].nunique(dropna=True))
        sample_vals = [str(x) for x in df[col].dropna().unique()[:4]]
        col_info.append({
            "column": col,
            "dtype": str(df[col].dtype),
            "null_count": null_count,
            "null_pct": null_pct,
            "nunique": nunique,
            "samples": sample_vals,
        })
        print(f"- {col} ({df[col].dtype}): {null_count} nulls ({null_pct}%), {nunique} unique | samples: {sample_vals}")

    # Check target column
    target_candidates = [c for c in df.columns if "severity" in c.lower()]
    print(f"\n=== TARGET CANDIDATES: {target_candidates} ===")
    target_dist = {}
    if target_candidates:
        tcol = target_candidates[0]
        vc = df[tcol].value_counts(dropna=False)
        for k, v in vc.items():
            pct = round(v / len(df) * 100, 2)
            target_dist[str(k)] = {"count": int(v), "pct": pct}
            print(f"  {k}: {v:,} ({pct}%)")

    report = {
        "source": "Kaggle: s3programmer/road-accident-severity-in-india",
        "url": "https://www.kaggle.com/datasets/s3programmer/road-accident-severity-in-india",
        "file": primary_csv.name,
        "rows": len(df),
        "columns_count": len(df.columns),
        "columns": col_info,
        "target_column": target_candidates[0] if target_candidates else None,
        "target_distribution": target_dist,
    }

    report_path = PROCESSED_DIR / "dataset_validation_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"\nSaved validation report to {report_path}")


if __name__ == "__main__":
    main()
