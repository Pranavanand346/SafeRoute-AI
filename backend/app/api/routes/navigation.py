"""Routing, weather, and journey management routes."""

import logging
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query

logger = logging.getLogger(__name__)
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.database import get_db
from app.db.models import HazardReport, IS_POSTGRES, Journey, RoadSegment, User
from app.schemas.schemas import JourneyStartRequest, RoutePlanRequest
from app.services.risk_engine import assess_road_segment
from app.services.route_matcher import (
    _parse_linestring_wkt,
    match_route_to_segments,
    point_to_polyline_min_dist_m,
)
from app.services.route_optimizer import compare_routes, score_route
from app.services.routing_service import fetch_osrm_routes
from app.services.traffic_service import fetch_tomtom_traffic_route
from app.services.weather_service import fetch_live_weather

router = APIRouter(tags=["Navigation & Weather"])


def _geom_to_wkt(geom) -> str:
    if geom is None:
        return ""
    if isinstance(geom, str):
        return geom
    try:
        from geoalchemy2.shape import to_shape
        return to_shape(geom).wkt
    except Exception:
        return str(geom)


@router.get("/weather")
async def get_weather(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
):
    return await fetch_live_weather(lat, lon)


@router.post("/routes/plan")
async def plan_routes(payload: RoutePlanRequest, db: Session = Depends(get_db)):
    try:
        routes = await fetch_osrm_routes(
            payload.origin_lat, payload.origin_lon, payload.dest_lat, payload.dest_lon
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Routing service unavailable: {exc}")

    weather = await fetch_live_weather(payload.origin_lat, payload.origin_lon)
    tomtom_route = await fetch_tomtom_traffic_route(
        payload.origin_lat, payload.origin_lon, payload.dest_lat, payload.dest_lon
    )
    has_live_traffic = bool(
        tomtom_route
        and tomtom_route.get("traffic_available")
        and len((tomtom_route.get("traffic_geojson") or {}).get("features", [])) > 0
    )
    traffic = (
        {
            "traffic_available": has_live_traffic,
            "status": tomtom_route["status"],
            "traffic_geojson": tomtom_route["traffic_geojson"],
        }
        if tomtom_route
        else {"traffic_available": False, "status": "Traffic unavailable", "traffic_geojson": None}
    )
    geom_expr = func.ST_AsText(RoadSegment.geom).label("geom_wkt") if IS_POSTGRES else RoadSegment.geom.label("geom_wkt")
    db_segs = [
        {
            "id": row.id,
            "name": row.name,
            "highway_type": row.highway_type,
            "surface": row.surface,
            "lanes": row.lanes,
            "width_m": row.width_m,
            "is_bridge": row.is_bridge,
            "curvature_score": row.curvature_score,
            "geom": row.geom_wkt or "",
        }
        for row in db.query(
            RoadSegment.id,
            RoadSegment.name,
            RoadSegment.highway_type,
            RoadSegment.surface,
            RoadSegment.lanes,
            RoadSegment.width_m,
            RoadSegment.is_bridge,
            RoadSegment.curvature_score,
            geom_expr,
        ).all()
    ]
    now_utc = datetime.now(timezone.utc)
    all_hazards = [
        {
            "id": h.id,
            "segment_id": h.segment_id,
            "category": h.category,
            "description": h.description,
            "severity": h.severity,
            "status": h.status,
            "latitude": h.latitude,
            "longitude": h.longitude,
            "created_at": h.created_at.isoformat() if h.created_at else None,
        }
        for h in db.query(HazardReport).all()
        if not (
            h.expires_at is not None
            and (h.expires_at.replace(tzinfo=timezone.utc) if h.expires_at.tzinfo is None else h.expires_at) <= now_utc
        )
    ]

    scored_routes = []
    for r in routes:
        if tomtom_route and tomtom_route.get("duration_min") is not None and tomtom_route.get("duration_min") > 0 and r.get("route_index") == 0:
            r["osrm_duration_min"] = r.get("duration_min")
            r["duration_min"] = tomtom_route["duration_min"]
            r["traffic_aware"] = has_live_traffic
            for st in r.get("steps") or []:
                st["duration_s"] = None
        else:
            r["traffic_aware"] = False
        coords = r.get("geometry", {}).get("coordinates", [])
        match = match_route_to_segments(coords, db_segs)
        assessments = []
        segment_features = []
        matched_seg_ids = set()

        for seg in match["matched_segments"]:
            matched_seg_ids.add(seg["id"])
            seg_hazards = [h for h in all_hazards if h["segment_id"] == seg["id"]]
            assessment = assess_road_segment(
                seg,
                vehicle_category=payload.vehicle_category,
                weather=weather,
                hazards=seg_hazards,
            )
            assessments.append(assessment)

            pts_latlon = _parse_linestring_wkt(seg.get("geom") or "")
            if pts_latlon:
                segment_features.append({
                    "type": "Feature",
                    "geometry": {
                        "type": "LineString",
                        "coordinates": [[lon, lat] for lat, lon in pts_latlon],
                    },
                    "properties": {
                        "segment_id": seg["id"],
                        "name": seg.get("name"),
                        "risk_level": assessment["risk_level"],
                        "risk_score": assessment.get("risk_score"),
                        "highway_type": seg.get("highway_type"),
                        "surface": seg.get("surface") or "UNKNOWN",
                        "curvature_score": seg.get("curvature_score"),
                        "confidence": assessment.get("data_confidence"),
                        "vehicle_compatible": assessment.get("vehicle_compatible", True),
                    },
                })

        route_hazards = []
        for h in all_hazards:
            if h["status"] in {"rejected", "resolved", "expired"}:
                continue
            if h["latitude"] is None or h["longitude"] is None:
                continue
            dist_m = point_to_polyline_min_dist_m(h["latitude"], h["longitude"], coords)
            if h["segment_id"] in matched_seg_ids or dist_m <= 75.0:
                route_hazards.append({
                    "id": h["id"],
                    "category": h["category"],
                    "latitude": h["latitude"],
                    "longitude": h["longitude"],
                    "severity": h["severity"],
                    "verification_status": h["status"],
                    "source": "community_report",
                    "distance_from_route_m": dist_m,
                    "reported_at": h["created_at"],
                })
        logger.info(
            "Route %s hazards: total_db=%d matched_within_75m=%d",
            r.get("route_index"),
            len(all_hazards),
            len(route_hazards),
        )

        scored = score_route(r, assessments, matched_hazards=route_hazards)
        scored["matched_segment_count"] = match["matched_segment_count"]
        scored["coverage_status"] = match["coverage_status"]
        scored["matched_segments_geojson"] = {
            "type": "FeatureCollection",
            "features": segment_features,
        }
        scored["matched_hazards"] = route_hazards
        scored_routes.append(scored)

    comparison = compare_routes(scored_routes)
    return {
        "vehicle_category": payload.vehicle_category,
        "weather_context": weather,
        "traffic_context": traffic,
        "recommended_route_index": comparison["recommended_route_index"],
        "note": comparison["note"],
        "routes": comparison["routes"],
    }


@router.post("/journeys/start")
def start_journey(
    payload: JourneyStartRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    j = Journey(
        user_id=current_user.id,
        vehicle_id=payload.vehicle_id,
        origin_lat=payload.origin_lat,
        origin_lon=payload.origin_lon,
        dest_lat=payload.dest_lat,
        dest_lon=payload.dest_lon,
        selected_route_summary=payload.selected_route_summary,
    )
    db.add(j)
    db.commit()
    db.refresh(j)
    return {"journey_id": j.id, "started_at": j.started_at.isoformat()}


@router.post("/journeys/{journey_id}/end")
def end_journey(
    journey_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    j = (
        db.query(Journey)
        .filter(Journey.id == journey_id, Journey.user_id == current_user.id)
        .first()
    )
    if not j:
        raise HTTPException(status_code=404, detail="Journey not found")
    j.ended_at = datetime.now(timezone.utc)
    db.commit()
    return {"journey_id": j.id, "ended_at": j.ended_at.isoformat()}


@router.get("/journeys")
def list_journeys(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    items = (
        db.query(Journey)
        .filter(Journey.user_id == current_user.id)
        .order_by(Journey.started_at.desc())
        .limit(50)
        .all()
    )
    return [
        {
            "id": j.id,
            "vehicle_id": j.vehicle_id,
            "origin_lat": j.origin_lat,
            "origin_lon": j.origin_lon,
            "dest_lat": j.dest_lat,
            "dest_lon": j.dest_lon,
            "selected_route_summary": j.selected_route_summary,
            "started_at": j.started_at.isoformat() if j.started_at else None,
            "ended_at": j.ended_at.isoformat() if j.ended_at else None,
        }
        for j in items
    ]
