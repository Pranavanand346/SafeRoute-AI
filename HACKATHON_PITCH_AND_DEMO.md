# SafeRoute AI — Hackathon Presentation & Demo Guide

## 1. Problem Statement
Conventional navigation apps optimize for distance, travel time, and traffic—ignoring road-surface distress, sharp rural curves, narrow bridges, weather-induced grip loss, and vehicle-specific hazards.

## 2. Solution & Innovation
SafeRoute AI adds a **road-safety intelligence layer** powered by:
- **Conditional ML Severity Prior (`XGBoost_Binary`):** Trained on 12,316 Indian road-accident records (`Road.csv`, Kaggle) using 10 live-inference-safe features (excluding post-crash & driver-demographic leakage). Validation threshold = `0.4630`; Test Severe Recall = `0.425`, Macro F1 = `0.5253`. *Estimates severity conditional on a crash, not crash occurrence probability.*
- **OSM Road Geometry Intelligence:** Extracts real `LineString` ways, computes curvature from bearing changes, and preserves missing tags as `UNKNOWN` (never `LOW RISK`).
- **Vehicle-Specific Rules:** Two-wheelers (gravel/potholes/night lighting), Cars (curves/visibility), Heavy Vehicles (narrow-bridge `< 5.5m` advisory).
- **Risk-Aware Route Optimizer:** Applies a `3.0x` nonlinear penalty to `HIGH RISK` segments so dangerous short stretches are never hidden by averages.

## 3. Controlled Demonstration Scenario (Chengalpattu / NH-32 Sub-Corridor)
*Validated Sub-Region:* `12.66–12.72°N, 79.94–80.01°E` (120 real OSM ways).
1. Select **Two-Wheeler** on Web (`/dashboard`) or Mobile.
2. Plan route from `12.6819, 79.9888` to `12.7050, 79.9950`.
3. Observe real OSRM geometry (`3.12 km`, `6.0 min`), **6 matched OSM segments**, `max_segment_risk: MEDIUM`, `length_weighted_risk: 0.833`.
4. Submit a hazard report (`pothole`) → status `pending`.
5. Log in as Admin on `/admin` → Verify report → status updates to `verified` and escalates segment risk.

## 4. Known Limitations & Backup Plan
- **PostGIS & Physical Device:** Runtime PostGIS spatial queries (`ST_DWithin`) and physical Android GPS/voice playback require a live Docker PostGIS instance and Android device.
- **External API Outage Backup:** If OSRM or Open-Meteo is unreachable during demo, cached routes/hazards in Mobile `AsyncStorage` and clear `unavailable` weather banners are displayed without fabricating live data.
