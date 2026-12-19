"""Community hazard reporting and Admin verification routes."""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_admin
from app.db.database import get_db
from app.db.models import AuditLog, HazardReport, RoadSegment, User, VerificationRecord
from app.schemas.schemas import HazardReportCreate, HazardVerifyRequest
from app.services.route_matcher import find_nearest_segment

router = APIRouter(tags=["Hazard Reports & Admin"])


@router.post("/reports", status_code=status.HTTP_201_CREATED)
def submit_report(
    payload: HazardReportCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    seg_id = payload.segment_id
    if seg_id is None:
        db_segs = [{"id": s.id, "geom": s.geom} for s in db.query(RoadSegment).all()]
        seg_id = find_nearest_segment(payload.latitude, payload.longitude, db_segs)

    report = HazardReport(
        user_id=current_user.id,
        segment_id=seg_id,
        category=payload.category,
        description=payload.description,
        latitude=payload.latitude,
        longitude=payload.longitude,
        status="pending",
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return {
        "id": report.id,
        "segment_id": report.segment_id,
        "matching_status": "matched" if report.segment_id else "unmatched",
        "category": report.category,
        "status": report.status,
        "note": "Unverified community report; pending authority review.",
    }


@router.get("/reports")
def list_reports(
    status_filter: str | None = None,
    db: Session = Depends(get_db),
):
    q = db.query(HazardReport)
    if status_filter:
        q = q.filter(HazardReport.status == status_filter)
    items = q.order_by(HazardReport.created_at.desc()).limit(100).all()
    return [
        {
            "id": r.id,
            "category": r.category,
            "description": r.description,
            "status": r.status,
            "latitude": r.latitude,
            "longitude": r.longitude,
            "created_at": r.created_at.isoformat(),
        }
        for r in items
    ]


@router.post("/admin/reports/{report_id}/verify")
def verify_report(
    report_id: int,
    payload: HazardVerifyRequest,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    report = db.query(HazardReport).filter(HazardReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Hazard report not found")

    report.status = payload.action
    rec = VerificationRecord(
        report_id=report.id,
        admin_id=admin_user.id,
        action=payload.action,
        notes=payload.notes,
    )
    audit = AuditLog(
        actor_id=admin_user.id,
        action=f"report_{payload.action}",
        entity_type="hazard_report",
        entity_id=str(report.id),
    )
    db.add_all([rec, audit])
    db.commit()
    return {"report_id": report.id, "new_status": report.status, "verified_by": admin_user.email}
