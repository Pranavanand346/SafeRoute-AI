"""Route-to-segment spatial proximity matcher for OSRM GeoJSON routes."""

import math
from typing import Any, Dict, List, Optional, Tuple


def _parse_linestring_wkt(wkt: str) -> List[Tuple[float, float]]:
    if not wkt or not wkt.startswith("LINESTRING("):
        return []
    inner = wkt[len("LINESTRING(") : -1]
    pts = []
    for pair in inner.split(","):
        parts = pair.strip().split()
        if len(parts) == 2:
            lon, lat = float(parts[0]), float(parts[1])
            pts.append((lat, lon))
    return pts


def match_route_to_segments(
    route_coords_lonlat: List[List[float]],
    db_segments: List[Dict[str, Any]],
    threshold_deg: float = 0.0025,
) -> Dict[str, Any]:
    """Match OSRM route coordinates to DB road segments without duplicates."""
    matched_ids = set()
    matched_segments: List[Dict[str, Any]] = []

    # Sample every 5th route point for fast proximity matching
    sampled = route_coords_lonlat[::5] if len(route_coords_lonlat) > 10 else route_coords_lonlat

    for seg in db_segments:
        if seg["id"] in matched_ids:
            continue
        seg_pts = _parse_linestring_wkt(seg.get("geom") or "")
        if not seg_pts:
            continue
        # Check bounding-box / point proximity
        for r_lon, r_lat in sampled:
            if any(
                math.hypot(r_lat - s_lat, r_lon - s_lon) <= threshold_deg
                for s_lat, s_lon in seg_pts[::3]
            ):
                matched_ids.add(seg["id"])
                matched_segments.append(seg)
                break

    coverage_status = (
        "partial" if matched_segments else "unmapped"
    )
    return {
        "matched_segment_count": len(matched_segments),
        "coverage_status": coverage_status,
        "matched_segments": matched_segments,
    }


def _haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def find_nearest_segment(
    lat: float,
    lon: float,
    db_segments: List[Dict[str, Any]],
    max_dist_m: float = 75.0,
) -> Optional[int]:
    """Return nearest road_segment id within max_dist_m, or None if unmatched."""
    best_id: Optional[int] = None
    best_dist = float("inf")
    for seg in db_segments:
        pts = _parse_linestring_wkt(seg.get("geom") or "")
        for s_lat, s_lon in pts:
            d = _haversine_m(lat, lon, s_lat, s_lon)
            if d < best_dist:
                best_dist = d
                best_id = seg["id"]
    return best_id if best_dist <= max_dist_m else None


def point_to_polyline_min_dist_m(
    lat: float,
    lon: float,
    route_coords_lonlat: List[List[float]],
) -> float:
    """Return minimum distance in metres from (lat, lon) to the OSRM route polyline."""
    if not route_coords_lonlat:
        return float("inf")
    step = 3 if len(route_coords_lonlat) > 30 else 1
    best = float("inf")
    for pt in route_coords_lonlat[::step]:
        d = _haversine_m(lat, lon, pt[1], pt[0])
        if d < best:
            best = d
    return round(best, 1)
