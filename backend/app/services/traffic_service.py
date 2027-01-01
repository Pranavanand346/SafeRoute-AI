"""TomTom Routing API (calculateRoute with traffic=true, sectionType=traffic).

Free tier: 2,500 non-tile requests/day; cached for 5 minutes per O/D pair.
Falls back cleanly to OSRM with 'Traffic unavailable' if key missing or API fails.
"""

import time
from typing import Any, Dict, List, Optional, Tuple
import httpx

from app.core.config import settings

_ROUTE_CACHE: Dict[str, Tuple[float, Dict[str, Any]]] = {}
CACHE_TTL_S = 300


def _delay_to_level(magnitude: int) -> str:
    if magnitude <= 0:
        return "clear"
    if magnitude <= 2:
        return "slow"
    return "heavy"


def build_traffic_sections_geojson(
    coords_lonlat: List[List[float]], sections: List[Dict[str, Any]]
) -> Dict[str, Any]:
    """Build GeoJSON FeatureCollection for TomTom traffic sections only."""
    features = []
    for sec in sections:
        if sec.get("sectionType") != "TRAFFIC":
            continue
        start = int(sec.get("startPointIndex", 0))
        end = int(sec.get("endPointIndex", 0))
        if end <= start or end >= len(coords_lonlat):
            continue
        mag = int(sec.get("magnitudeOfDelay", 0))
        features.append({
            "type": "Feature",
            "geometry": {
                "type": "LineString",
                "coordinates": coords_lonlat[start : end + 1],
            },
            "properties": {
                "traffic_level": _delay_to_level(mag),
                "magnitude_of_delay": mag,
            },
        })
    return {"type": "FeatureCollection", "features": features}


async def fetch_tomtom_traffic_route(
    orig_lat: float, orig_lon: float, dest_lat: float, dest_lon: float
) -> Optional[Dict[str, Any]]:
    """Fetch TomTom route with per-section live traffic delays."""
    if not settings.TOMTOM_API_KEY:
        return None

    key = f"{round(orig_lat, 3)},{round(orig_lon, 3)}->{round(dest_lat, 3)},{round(dest_lon, 3)}"
    now = time.time()
    if key in _ROUTE_CACHE and now - _ROUTE_CACHE[key][0] < CACHE_TTL_S:
        return _ROUTE_CACHE[key][1]

    url = (
        f"https://api.tomtom.com/routing/1/calculateRoute/"
        f"{orig_lat},{orig_lon}:{dest_lat},{dest_lon}/json"
    )
    params = {
        "key": settings.TOMTOM_API_KEY,
        "traffic": "true",
        "sectionType": "traffic",
        "instructionsType": "text",
    }
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json()
            r0 = (data.get("routes") or [])[0]
            summary = r0.get("summary", {})
            legs = r0.get("legs", [])
            pts = legs[0].get("points", []) if legs else []
            coords_lonlat = [[p["longitude"], p["latitude"]] for p in pts]
            traffic_geojson = build_traffic_sections_geojson(
                coords_lonlat, r0.get("sections", [])
            )
            valid_features = len(traffic_geojson["features"])
            traffic_available = valid_features > 0
            out = {
                "valid_features": valid_features,
                "traffic_available": traffic_available,
                "status": "Live TomTom traffic" if traffic_available else "No traffic delay data returned",
                "distance_km": round(summary.get("lengthInMeters", 0) / 1000.0, 2),
                "duration_min": round(summary.get("travelTimeInSeconds", 0) / 60.0, 1),
                "geometry": {"type": "LineString", "coordinates": coords_lonlat},
                "traffic_geojson": traffic_geojson,
            }
            _ROUTE_CACHE[key] = (now, out)
            return out
    except Exception:
        return None
