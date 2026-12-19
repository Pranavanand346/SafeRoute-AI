"""OpenStreetMap Overpass API extractor for SafeRoute AI.

Extracts real road-network ways, computes geometric curvature from coordinates,
and preserves missing OSM attributes as None (UNKNOWN).
"""

import json
import math
from typing import Any, Dict, List, Optional, Tuple
import httpx


OVERPASS_URL = "https://overpass-api.de/api/interpreter"


def _haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _bearing_deg(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dl = math.radians(lon2 - lon1)
    y = math.sin(dl) * math.cos(p2)
    x = math.cos(p1) * math.sin(p2) - math.sin(p1) * math.cos(p2) * math.cos(dl)
    return (math.degrees(math.atan2(y, x)) + 360) % 360


def compute_curvature_score(coords: List[Tuple[float, float]]) -> Optional[float]:
    """Compute normalized curvature score [0.0, 1.0] from bearing changes."""
    if len(coords) < 3:
        return 0.0 if len(coords) == 2 else None
    total_angle = 0.0
    total_len_m = 0.0
    for i in range(len(coords) - 1):
        total_len_m += _haversine_m(coords[i][0], coords[i][1], coords[i + 1][0], coords[i + 1][1])
    if total_len_m < 10.0:
        return 0.0
    for i in range(len(coords) - 2):
        b1 = _bearing_deg(coords[i][0], coords[i][1], coords[i + 1][0], coords[i + 1][1])
        b2 = _bearing_deg(coords[i + 1][0], coords[i + 1][1], coords[i + 2][0], coords[i + 2][1])
        diff = abs(b2 - b1)
        if diff > 180:
            diff = 360 - diff
        total_angle += diff
    # Normalize: >= 90 deg per 200m => ~1.0
    deg_per_100m = (total_angle / total_len_m) * 100.0
    return round(min(deg_per_100m / 45.0, 1.0), 3)


def _parse_width(raw: Optional[str]) -> Optional[float]:
    if not raw:
        return None
    try:
        cleaned = raw.lower().replace("m", "").strip().split()[0]
        return float(cleaned)
    except Exception:
        return None


def _parse_lanes(raw: Optional[str]) -> Optional[int]:
    if not raw:
        return None
    try:
        return int(float(raw.split(";")[0].strip()))
    except Exception:
        return None


async def fetch_osm_segments(
    south: float = 12.66,
    west: float = 79.94,
    north: float = 12.72,
    east: float = 80.01,
    limit: int = 120,
) -> List[Dict[str, Any]]:
    """Query Overpass API for real road segments in the prototype corridor."""
    query = f"""
    [out:json][timeout:25];
    (
      way["highway"~"^(trunk|primary|secondary|tertiary|unclassified|residential)$"]({south},{west},{north},{east});
    );
    out body geom {limit};
    """
    async with httpx.AsyncClient(
        timeout=30.0,
        headers={"User-Agent": "SafeRouteAI/1.0 (IITM Road Safety Hackathon)"},
    ) as client:
        resp = await client.post(OVERPASS_URL, data={"data": query})
        resp.raise_for_status()
        elements = resp.json().get("elements", [])

    segments: List[Dict[str, Any]] = []
    for el in elements:
        if el.get("type") != "way" or "geometry" not in el:
            continue
        tags = el.get("tags", {})
        coords = [(pt["lat"], pt["lon"]) for pt in el["geometry"]]
        wkt_pts = ", ".join(f"{lon} {lat}" for lat, lon in coords)
        segments.append({
            "osm_way_id": str(el["id"]),
            "name": tags.get("name") or tags.get("ref"),
            "highway_type": tags.get("highway"),
            "surface": tags.get("surface"),  # None if missing -> UNKNOWN
            "lanes": _parse_lanes(tags.get("lanes")),
            "width_m": _parse_width(tags.get("width")),
            "is_bridge": tags.get("bridge") in {"yes", "viaduct", "true"},
            "curvature_score": compute_curvature_score(coords),
            "geom_wkt": f"LINESTRING({wkt_pts})",
            "coords": coords,
        })
    return segments
