"""Risk-aware route comparison and nonlinear penalty optimizer."""

from typing import Any, Dict, List

RISK_WEIGHTS = {
    "LOW": 0.5,
    "MEDIUM": 1.5,
    "HIGH": 3.0,
    "UNKNOWN": 1.2,
}


def score_route(
    route: Dict[str, Any],
    segment_assessments: List[Dict[str, Any]],
    matched_hazards: List[Dict[str, Any]] | None = None,
) -> Dict[str, Any]:
    """Compute route-level safety metrics with nonlinear high-risk and hazard penalties."""
    matched_hazards = matched_hazards or []
    verified_count = sum(1 for h in matched_hazards if h.get("verification_status") == "verified")
    pending_count = sum(1 for h in matched_hazards if h.get("verification_status") == "pending")
    hazard_penalty = verified_count * 0.4 + pending_count * 0.1

    total_km = float(route.get("distance_km", 0.0))
    if not segment_assessments or total_km <= 0:
        return {
            **route,
            "max_segment_risk": "HIGH" if verified_count > 0 else "UNKNOWN",
            "high_risk_exposure_km": 0.0,
            "high_risk_exposure_pct": 0.0,
            "length_weighted_risk": round(1.2 + hazard_penalty, 3) if total_km > 0 else None,
            "verified_hazard_count": verified_count,
            "pending_hazard_count": pending_count,
            "vehicle_compatible": True,
            "data_confidence": "INSUFFICIENT",
        }

    n = len(segment_assessments)
    seg_km = total_km / n
    high_km = sum(seg_km for a in segment_assessments if a["risk_level"] == "HIGH")
    compatible = all(a.get("vehicle_compatible", True) for a in segment_assessments)

    levels = [a["risk_level"] for a in segment_assessments]
    if "HIGH" in levels:
        max_risk = "HIGH"
    elif "MEDIUM" in levels:
        max_risk = "MEDIUM"
    elif "LOW" in levels:
        max_risk = "LOW"
    else:
        max_risk = "UNKNOWN"

    weighted_sum = sum(RISK_WEIGHTS.get(a["risk_level"], 1.2) * seg_km for a in segment_assessments)
    length_weighted_risk = round((weighted_sum / total_km) + hazard_penalty, 3)

    confidences = [a.get("data_confidence", "LOW") for a in segment_assessments]
    data_conf = "LOW" if "INSUFFICIENT" in confidences or "LOW" in confidences else "MEDIUM"

    return {
        **route,
        "max_segment_risk": max_risk,
        "high_risk_exposure_km": round(high_km, 2),
        "high_risk_exposure_pct": round((high_km / total_km) * 100.0, 1),
        "length_weighted_risk": length_weighted_risk,
        "verified_hazard_count": verified_count,
        "pending_hazard_count": pending_count,
        "vehicle_compatible": compatible,
        "data_confidence": data_conf,
    }


def compare_routes(scored_routes: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Select the lower estimated-risk compatible route."""
    if not scored_routes:
        return {"recommended_route_index": None, "note": "No feasible routes found.", "routes": []}

    compatible = [r for r in scored_routes if r.get("vehicle_compatible", True)]
    pool = compatible if compatible else scored_routes
    best = min(
        pool,
        key=lambda r: (
            r["length_weighted_risk"] if r["length_weighted_risk"] is not None else 999.0,
            r.get("duration_min", 999.0),
        ),
    )

    note = (
        "Only one route is available; alternatives could not be established."
        if len(scored_routes) == 1
        else f"Route {best['route_index']} has lower estimated risk (not a guarantee of absolute safety)."
    )
    if not compatible:
        note = "WARNING: No fully vehicle-compatible route found for heavy vehicle."

    return {
        "recommended_route_index": best["route_index"],
        "note": note,
        "routes": scored_routes,
    }
