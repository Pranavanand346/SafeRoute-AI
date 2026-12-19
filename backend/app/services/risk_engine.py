"""Transparent, vehicle-aware Road Segment Risk Engine."""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.services.ml_service import ml_service


def assess_road_segment(
    segment: Dict[str, Any],
    vehicle_category: str = "car",
    weather: Optional[Dict[str, Any]] = None,
    hazards: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """Assess a single road segment with strict separation of ML, geometry, weather, and hazards."""
    now = datetime.now(timezone.utc)
    hazards = hazards or []

    # Separate verified vs unverified hazards, deduplicating by category
    verified_cats = sorted({h["category"] for h in hazards if h.get("status") == "verified"})
    unverified_cats = sorted({h["category"] for h in hazards if h.get("status") == "pending"})

    missing_fields = []
    if not segment.get("highway_type"):
        missing_fields.append("highway_type")
    if not segment.get("surface"):
        missing_fields.append("surface")
    if segment.get("curvature_score") is None:
        missing_fields.append("curvature_score")

    # Never classify insufficiently supported segments as LOW,
    # BUT do not hide known verified hazards behind UNKNOWN.
    if (
        not segment.get("highway_type")
        or (segment.get("surface") is None and segment.get("curvature_score") is None)
    ) and not verified_cats:
        return {
            "segment_id": segment.get("id"),
            "vehicle_category": vehicle_category,
            "risk_level": "UNKNOWN",
            "risk_score": None,
            "vehicle_compatible": True,
            "data_confidence": "INSUFFICIENT",
            "missing_fields": missing_fields,
            "contributing_factors": ["Insufficient OSM road attributes"],
            "unverified_cautions": unverified_cats,
            "assessment_method": "insufficient_data_guard",
            "model_version": ml_service.metadata.get("model_version", "1.0.0"),
            "assessed_at": now.isoformat(),
        }

    # Heavy-vehicle strict compatibility check
    width_m = segment.get("width_m")
    is_bridge = bool(segment.get("is_bridge", False))
    highway_type = segment.get("highway_type", "")
    vehicle_compatible = True
    incompatibility_reasons = []
    if vehicle_category == "heavy_vehicle":
        if is_bridge and width_m is not None and width_m < 5.5:
            vehicle_compatible = False
            incompatibility_reasons.append(f"Narrow bridge ({width_m}m < 5.5m)")
        if highway_type in {"track", "path", "footway"}:
            vehicle_compatible = False
            incompatibility_reasons.append(f"Unsuitable road class ({highway_type})")

    # ML severity prior (conditional on crash, NOT crash probability)
    vehicle_map = {
        "two_wheeler": "Motorcycle",
        "car": "Automobile",
        "heavy_vehicle": "Lorry (41?100Q)",
    }
    weather_cond = "Normal"
    surface_cond = "Dry"
    weather_status = "unavailable"
    if weather and weather.get("is_live"):
        weather_status = "live"
        if weather.get("condition") == "Raining" or (weather.get("precipitation_mm") or 0) > 0:
            weather_cond = "Raining"
            surface_cond = "Wet or damp"

    ml_out = ml_service.predict_severity({
        "Hour_of_day": now.hour,
        "Day_of_week": now.strftime("%A"),
        "Type_of_vehicle": vehicle_map[vehicle_category],
        "Lanes_or_Medians": "Double carriageway (median)" if (segment.get("lanes") or 0) >= 4 else "Undivided Two way",
        "Road_allignment": "Sharp curve" if (segment.get("curvature_score") or 0) > 0.6 else "Tangent road with flat terrain",
        "Types_of_Junction": "No junction",
        "Road_surface_type": segment.get("surface") or "Unknown",
        "Road_surface_conditions": surface_cond,
        "Light_conditions": "Daylight" if 6 <= now.hour <= 18 else "Darkness - no lighting",
        "Weather_conditions": weather_cond,
    })

    # Transparent rule-based scoring
    score = 0.0
    factors: List[str] = []

    curv = float(segment.get("curvature_score") or 0.0)
    score += curv * 0.45
    if curv >= 0.5:
        factors.append(f"High road curvature ({curv:.2f})")

    surface = (segment.get("surface") or "").lower()
    if surface in {"gravel", "earth", "sand", "unpaved", "dirt"}:
        penalty = 0.25 if vehicle_category == "two_wheeler" else 0.15
        score += penalty
        factors.append(f"Unpaved/loose surface ({surface})")

    if is_bridge:
        score += 0.10
        factors.append("Bridge structure")

    score += float(ml_out["severe_probability"]) * 0.25
    if weather_cond == "Raining":
        score += 0.15
        factors.append("Live rainfall / wet surface")

    if verified_cats:
        score += min(0.30 * len(verified_cats), 0.60)
        factors.append(f"Verified hazards: {', '.join(verified_cats)}")

    if not vehicle_compatible:
        score = max(score, 0.85)
        factors.extend(incompatibility_reasons)

    score = round(min(score, 1.0), 3)
    risk_level = "HIGH" if score >= 0.65 else ("MEDIUM" if score >= 0.35 else "LOW")
    confidence = "HIGH" if (not missing_fields and weather_status == "live") else ("MEDIUM" if len(missing_fields) <= 1 else "LOW")

    return {
        "segment_id": segment.get("id"),
        "vehicle_category": vehicle_category,
        "risk_level": risk_level,
        "risk_score": score,
        "vehicle_compatible": vehicle_compatible,
        "data_confidence": confidence,
        "missing_fields": missing_fields,
        "weather_status": weather_status,
        "contributing_factors": factors,
        "verified_hazards": verified_cats,
        "unverified_cautions": unverified_cats,
        "ml_severity_prior": ml_out,
        "assessment_method": "combined_ml_geometry_rules",
        "model_version": ml_out["model_version"],
        "assessed_at": now.isoformat(),
    }
