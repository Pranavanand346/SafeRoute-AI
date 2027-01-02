"""TomTom Routing API (calculateRoute with traffic=true, sectionType=traffic).

Free tier: 2,500 non-tile requests/day; cached for 5 minutes per O/D pair.
Falls back cleanly to OSRM with 'Traffic unavailable' if key missing or API fails.
"""

from datetime import datetime, timezone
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


def _flow_ratio_to_level(current_speed: float, free_flow_speed: float, road_closure: bool = False) -> str:
    if road_closure:
        return "heavy"
    if free_flow_speed <= 0:
        return "clear"
    ratio = current_speed / free_flow_speed
    if ratio < 0.4:
        return "heavy"
    if ratio < 0.75:
        return "slow"
    return "clear"


async def fetch_tomtom_flow_features(
    client: httpx.AsyncClient,
    coords_lonlat: List[List[float]],
    api_key: str,
    sample_count: int = 3,
) -> List[Dict[str, Any]]:
    """Sample points along the route and query TomTom Traffic Flow v4 flowSegmentData."""
    if len(coords_lonlat) < 2 or not api_key:
        return []

    fractions = [0.2, 0.5, 0.8][:sample_count]
    indices = sorted({min(len(coords_lonlat) - 1, max(0, int(len(coords_lonlat) * f))) for f in fractions})
    now_iso = datetime.now(timezone.utc).isoformat()
    features: List[Dict[str, Any]] = []

    for idx in indices:
        lon, lat = coords_lonlat[idx]
        url = "https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/10/json"
        try:
            resp = await client.get(url, params={"point": f"{lat},{lon}", "key": api_key})
            if resp.status_code != 200:
                continue
            flow = resp.json().get("flowSegmentData") or {}
            cur_spd = flow.get("currentSpeed")
            free_spd = flow.get("freeFlowSpeed")
            if cur_spd is None or free_spd is None or float(free_spd) <= 0:
                continue
            pts = (flow.get("coordinates") or {}).get("coordinate") or []
            line_coords = [[p["longitude"], p["latitude"]] for p in pts if "longitude" in p and "latitude" in p]
            if len(line_coords) < 2:
                continue
            level = _flow_ratio_to_level(float(cur_spd), float(free_spd), bool(flow.get("roadClosure", False)))
            features.append({
                "type": "Feature",
                "geometry": {"type": "LineString", "coordinates": line_coords},
                "properties": {
                    "traffic_level": level,
                    "current_speed_kmh": float(cur_spd),
                    "free_flow_speed_kmh": float(free_spd),
                    "source": "tomtom_flow",
                    "timestamp": now_iso,
                },
            })
        except Exception:
            continue

    return features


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
            if not traffic_geojson["features"]:
                flow_features = await fetch_tomtom_flow_features(
                    client, coords_lonlat, settings.TOMTOM_API_KEY
                )
                if flow_features:
                    traffic_geojson = {"type": "FeatureCollection", "features": flow_features}
            valid_features = len(traffic_geojson["features"])
            traffic_available = valid_features > 0
            out = {
                "valid_features": valid_features,
                "traffic_available": traffic_available,
                "status": "Live TomTom traffic" if traffic_available else "No traffic delay data returned",
                "source": "tomtom",
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "distance_km": round(summary.get("lengthInMeters", 0) / 1000.0, 2),
                "duration_min": round(summary.get("travelTimeInSeconds", 0) / 60.0, 1),
                "geometry": {"type": "LineString", "coordinates": coords_lonlat},
                "traffic_geojson": traffic_geojson,
            }
            _ROUTE_CACHE[key] = (now, out)
            return out
    except Exception:
        return None
