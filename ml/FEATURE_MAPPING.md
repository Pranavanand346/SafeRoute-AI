# SafeRoute AI — Inference Feature Mapping & Provenance

## 1. Dataset Provenance & Geographical Limitation
- **Dataset:** `Road.csv` from Kaggle (`s3programmer/road-accident-severity-in-india`).
- **Records:** 12,316 accident records, 32 columns.
- **Provenance & Limitation:** The CSV contains no GPS coordinates, state names, or highway numbers. It cannot be assumed to be geographically representative of all Indian rural roads and highways.
- **Model Scope:** This model is an **Accident Severity Classifier** trained on historical accident records—it estimates severity distribution *given* road/weather/vehicle conditions, **not** the probability of an accident occurring on a road segment.

---

## 2. Live-Inference Feature Mapping (10 Features)

| Dataset Column | Live Data Source | Transformation Logic | Reliability |
|---|---|---|---|
| `Hour_of_day` (from `Time`) | System Clock / Route ETA | Extract integer hour `0–23` | **Reliable** |
| `Day_of_week` | System Clock / Route ETA | Weekday name (`Monday`–`Sunday`) | **Reliable** |
| `Type_of_vehicle` | User Vehicle Selection | Map `two_wheeler` → `Motorcycle`, `car` → `Automobile`, `heavy_vehicle` → `Lorry (41?100Q)` | **Approximate** (grouped into 3 categories) |
| `Lanes_or_Medians` | OSM `lanes` & `oneway` / `divided` | `oneway=yes` → `One way`; `lanes>=4` → `Double carriageway (median)`; else `Undivided Two way`; missing → `Unknown` | **Approximate** |
| `Road_allignment` | OSM Geometry (Curvature & Elevation) | Computed curvature/grade → `Tangent road with flat terrain` / `Steep grade` / `Sharp curve`; missing → `Unknown` | **Approximate** |
| `Types_of_Junction` | OSM `junction` / node degree | Node degree >= 3 → `Crossing` / `T Shape` / `Y Shape`; `junction=roundabout` → `O Shape`; else `No junction` | **Reliable** |
| `Road_surface_type` | OSM `surface` tag | `asphalt`/`paved` → `Asphalt roads`; `gravel` → `Gravel roads`; `dirt`/`earth` → `Earth roads`; missing → `Unknown` | **Reliable when tagged** (often missing in rural India) |
| `Road_surface_conditions` | Open-Meteo `precipitation` | `precip > 0` → `Wet or damp`; else `Dry` | **Reliable** |
| `Light_conditions` | System Clock + Sunrise/Sunset | Daytime → `Daylight`; Night → `Darkness - no lighting` (rural default) or `Darkness - lights lit` | **Approximate** |
| `Weather_conditions` | Open-Meteo `weather_code` | Clear → `Normal`; Rain → `Raining`; Fog → `Fog or mist`; Wind+Rain → `Raining and Windy` | **Reliable** |

### Excluded Feature
- **`Area_accident_occured`**: Excluded from live inference because OSM `highway` tags alone cannot reliably distinguish residential, office, industrial, or recreational land-use without dense, consistent landuse polygons.
