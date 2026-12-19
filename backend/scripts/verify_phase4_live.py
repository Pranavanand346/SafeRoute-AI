"""Live Phase 4 verification: OSRM route -> OSM DB segment matching & vehicle comparison."""

import asyncio
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.db.database import SessionLocal
from app.db.models import RoadSegment
from app.services.risk_engine import assess_road_segment
from app.services.route_matcher import match_route_to_segments
from app.services.route_optimizer import compare_routes, score_route
from app.services.routing_service import fetch_osrm_routes


async def main() -> None:
    routes = await fetch_osrm_routes(12.6819, 79.9888, 12.7050, 79.9950, alternatives=True)
    print(f"OSRM returned {len(routes)} route(s).")

    db = SessionLocal()
    db_segs = [
        {
            "id": s.id,
            "name": s.name,
            "highway_type": s.highway_type,
            "surface": s.surface,
            "lanes": s.lanes,
            "width_m": s.width_m,
            "is_bridge": s.is_bridge,
            "curvature_score": s.curvature_score,
            "geom": s.geom,
        }
        for s in db.query(RoadSegment).all()
    ]
    db.close()

    for vehicle in ["two_wheeler", "heavy_vehicle"]:
        scored = []
        for r in routes:
            coords = r["geometry"]["coordinates"]
            match = match_route_to_segments(coords, db_segs)
            assessments = [assess_road_segment(seg, vehicle_category=vehicle) for seg in match["matched_segments"]]
            s = score_route(
                {"route_index": r["route_index"], "distance_km": r["distance_km"], "duration_min": r["duration_min"]},
                assessments,
            )
            s["matched_segments"] = match["matched_segment_count"]
            s["coverage_status"] = match["coverage_status"]
            scored.append(s)
        comp = compare_routes(scored)
        print(f"\n=== Vehicle: {vehicle} ===")
        print(json.dumps(comp, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
