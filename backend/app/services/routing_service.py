"""OSRM routing service behind a clean provider interface."""

from typing import Any, Dict, List
import httpx

from app.core.config import settings


async def fetch_osrm_routes(
    origin_lat: float,
    origin_lon: float,
    dest_lat: float,
    dest_lon: float,
    alternatives: bool = True,
) -> List[Dict[str, Any]]:
    """Query OSRM for feasible driving routes."""
    coords = f"{origin_lon},{origin_lat};{dest_lon},{dest_lat}"
    url = f"{settings.OSRM_BASE_URL}/route/v1/driving/{coords}"
    params = {
        "alternatives": "true" if alternatives else "false",
        "overview": "full",
        "geometries": "geojson",
        "steps": "true",
    }
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(url, params=params)
        resp.raise_for_status()
        payload = resp.json()
        routes = []
        for idx, r in enumerate(payload.get("routes", [])):
            steps = []
            for leg in r.get("legs", []):
                for st in leg.get("steps", []):
                    man = st.get("maneuver", {})
                    m_type = man.get("type", "continue")
                    m_mod = man.get("modifier", "")
                    road_name = st.get("name") or "road"
                    instr = f"{m_type} {m_mod} onto {road_name}".replace("  ", " ").strip().capitalize()
                    steps.append({
                        "instruction": instr,
                        "distance_m": round(st.get("distance", 0)),
                        "duration_s": round(st.get("duration", 0)),
                        "location": man.get("location"),
                    })
            routes.append({
                "route_index": idx,
                "distance_km": round(r["distance"] / 1000.0, 2),
                "duration_min": round(r["duration"] / 60.0, 1),
                "geometry": r["geometry"],
                "steps": steps,
            })
        return routes
