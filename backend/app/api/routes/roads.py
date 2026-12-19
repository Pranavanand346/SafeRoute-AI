"""Road segment intelligence and risk assessment routes."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import HazardReport, RoadSegment
from app.services.risk_engine import assess_road_segment

router = APIRouter(prefix="/roads", tags=["Road Intelligence"])


@router.get("/segments")
def list_segments(limit: int = Query(50, le=200), db: Session = Depends(get_db)):
    segments = db.query(RoadSegment).limit(limit).all()
    return [
        {
            "id": s.id,
            "osm_way_id": s.osm_way_id,
            "name": s.name,
            "highway_type": s.highway_type,
            "surface": s.surface,
            "lanes": s.lanes,
            "width_m": s.width_m,
            "is_bridge": s.is_bridge,
            "curvature_score": s.curvature_score,
        }
        for s in segments
    ]


@router.get("/segments/{segment_id}/assess")
def assess_segment(
    segment_id: int,
    vehicle_category: str = Query("car", pattern="^(two_wheeler|car|heavy_vehicle)$"),
    db: Session = Depends(get_db),
):
    seg = db.query(RoadSegment).filter(RoadSegment.id == segment_id).first()
    if not seg:
        raise HTTPException(status_code=404, detail="Road segment not found")

    hazards = (
        db.query(HazardReport)
        .filter(HazardReport.segment_id == segment_id)
        .all()
    )
    return assess_road_segment(
        segment={
            "id": seg.id,
            "name": seg.name,
            "highway_type": seg.highway_type,
            "surface": seg.surface,
            "lanes": seg.lanes,
            "width_m": seg.width_m,
            "is_bridge": seg.is_bridge,
            "curvature_score": seg.curvature_score,
        },
        vehicle_category=vehicle_category,
        hazards=[{"id": h.id, "category": h.category, "status": h.status} for h in hazards],
    )
