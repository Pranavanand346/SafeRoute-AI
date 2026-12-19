# SafeRoute AI — Risk Assessment & Routing Methodology (Phase 4)

## 1. Separation of Concerns
1. **ML Accident Severity Prior (`XGBoost_Binary`):** Estimates conditional severity (`Severe [Fatal/Serious]` vs `Slight`) *given* an incident occurs. It **never** predicts crash occurrence probability.
2. **OSM Road Geometry & Attributes:** Curvature score (from bearing changes), `highway_type`, `surface`, `lanes`, `width_m`, `is_bridge`. Missing attributes remain `None` (`UNKNOWN`).
3. **Weather Context (Open-Meteo):** Live precipitation & visibility. If unavailable or stale, marked `unavailable`—never fabricated.
4. **Verified Community Hazards:** Only `status == "verified"` reports escalate segment risk, deduplicated by `(segment_id, category)`. `pending` reports are surfaced separately as `unverified_cautions`.
5. **Vehicle-Specific Rules:**
   - **Two-Wheelers:** Penalizes unpaved/gravel/earth surfaces, wet conditions, sharp curves, and night-time low lighting.
   - **Cars:** Penalizes sharp curves, flood/waterlogging hazards, and poor visibility.
   - **Heavy Vehicles:** Enforces strict compatibility (flags/prohibits narrow bridges `< 5.5 m` or `track`/unsuitable rural roads).

## 2. Segment Risk Classification (`LOW`, `MEDIUM`, `HIGH`, `UNKNOWN`)
- **`UNKNOWN`:** Returned whenever `highway_type` is missing OR both `surface` and `curvature_score` are missing. **Never** defaults to `LOW`.
- **Composite Risk Score `[0.0, 1.0]`:**
  - Base geometry score (`curvature_score * 0.45`, `is_bridge * 0.10`, unpaved surface `+0.20`)
  - ML severity prior contribution (`severe_probability * 0.25`)
  - Weather adjustment (`+0.15` if raining/wet on curves)
  - Verified hazard boost (`+0.30` per unique verified hazard category)
- **Thresholds:** `< 0.35` → `LOW`, `0.35–0.64` → `MEDIUM`, `>= 0.65` → `HIGH`.

## 3. Route-Level Risk Optimisation (Nonlinear Penalty)
- Each route is scored across its matched segments:
  - `LOW` weight = `0.5`, `MEDIUM` weight = `1.5`, `HIGH` weight = `3.0` (nonlinear penalty so short dangerous segments are not hidden by averages).
- Outputs `distance_km`, `duration_min`, `max_segment_risk`, `high_risk_exposure_km`, `high_risk_exposure_pct`, `length_weighted_risk`, `vehicle_compatible`, and `data_confidence`.
- Recommends the **lower estimated-risk** compatible route, or states clearly if only one route is available.
