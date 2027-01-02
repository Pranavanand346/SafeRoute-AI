"""Community hazard reporting, S3 photo upload, confirmation, and Admin verification routes."""

from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_admin
from app.db.database import get_db
from app.db.models import (
    AuditLog,
    HazardConfirmation,
    HazardReport,
    IS_POSTGRES,
    RoadSegment,
    User,
    VerificationRecord,
)
from app.schemas.schemas import HazardReportCreate, HazardVerifyRequest
from app.services.route_matcher import find_nearest_segment
from app.services.storage_service import get_signed_photo_url, upload_hazard_photo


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

router = APIRouter(tags=["Hazard Reports & Admin"])

EXPIRY_HOURS = {
    "accident": 6,
    "waterlogging": 24,
    "fallen_tree": 48,
    "road_obstruction": 48,
    "other": 24 * 7,
    "pothole": 24 * 30,
    "road_damage": 24 * 30,
    "poor_lighting": 24 * 30,
}


@router.post("/reports/upload-photo")
async def upload_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    raw = await file.read()
    try:
        return upload_hazard_photo(raw, current_user.id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))


@router.post("/reports", status_code=status.HTTP_201_CREATED)
def submit_report(
    payload: HazardReportCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.idempotency_key:
        existing = (
            db.query(HazardReport)
            .filter(HazardReport.idempotency_key == payload.idempotency_key)
            .first()
        )
        if existing:
            return {
                "id": existing.id,
                "segment_id": existing.segment_id,
                "matching_status": "matched" if existing.segment_id else "unmatched",
                "category": existing.category,
                "status": existing.status,
                "note": "Duplicate retry ignored (idempotent).",
            }

    one_hour_ago = datetime.now(timezone.utc) - timedelta(hours=1)
    recent_count = (
        db.query(HazardReport)
        .filter(HazardReport.user_id == current_user.id, HazardReport.created_at >= one_hour_ago)
        .count()
    )
    if recent_count >= 5:
        raise HTTPException(status_code=429, detail="Rate limit exceeded: max 5 reports per hour.")

    seg_id = payload.segment_id
    if seg_id is None:
        geom_expr = func.ST_AsText(RoadSegment.geom).label("geom_wkt") if IS_POSTGRES else RoadSegment.geom.label("geom_wkt")
        db_segs = [
            {"id": row.id, "geom": row.geom_wkt or ""}
            for row in db.query(RoadSegment.id, geom_expr).all()
        ]
        seg_id = find_nearest_segment(payload.latitude, payload.longitude, db_segs)

    hrs = EXPIRY_HOURS.get(payload.category.lower(), 24 * 7)
    expires_at = datetime.now(timezone.utc) + timedelta(hours=hrs)

    report = HazardReport(
        user_id=current_user.id,
        segment_id=seg_id,
        category=payload.category,
        description=payload.description,
        road_name=payload.road_name,
        landmark=payload.landmark,
        address=payload.address,
        severity=payload.severity,
        photo_urls=payload.photo_urls or [],
        idempotency_key=payload.idempotency_key,
        expires_at=expires_at,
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
        "expires_at": report.expires_at.isoformat() if report.expires_at else None,
        "note": "Unverified community report; pending authority review.",
    }


@router.get("/reports/mine")
def list_my_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    items = (
        db.query(HazardReport)
        .filter(HazardReport.user_id == current_user.id)
        .order_by(HazardReport.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        {
            "id": r.id,
            "category": r.category,
            "description": r.description,
            "road_name": r.road_name,
            "landmark": r.landmark,
            "address": r.address,
            "severity": r.severity,
            "status": r.status,
            "confirmations_count": r.confirmations_count,
            "photos": [u for k in (r.photo_urls or []) if (u := get_signed_photo_url(k))],
            "latitude": r.latitude,
            "longitude": r.longitude,
            "created_at": r.created_at.isoformat(),
        }
        for r in items
    ]


@router.get("/reports")
def list_reports(
    status_filter: str | None = None,
    db: Session = Depends(get_db),
):
    q = db.query(HazardReport)
    if status_filter:
        q = q.filter(HazardReport.status == status_filter)
    else:
        q = q.filter(~HazardReport.status.in_(["rejected", "resolved", "expired"]))

    if status_filter not in {"rejected", "resolved", "expired"}:
        now_utc = datetime.now(timezone.utc)
        q = q.filter(or_(HazardReport.expires_at.is_(None), HazardReport.expires_at > now_utc))

    items = q.order_by(HazardReport.created_at.desc()).limit(100).all()
    return [
        {
            "id": r.id,
            "category": r.category,
            "description": r.description,
            "road_name": r.road_name,
            "landmark": r.landmark,
            "severity": r.severity,
            "status": r.status,
            "latitude": r.latitude,
            "longitude": r.longitude,
            "created_at": r.created_at.isoformat(),
        }
        for r in items
    ]


@router.post("/reports/{report_id}/confirm")
def confirm_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = db.query(HazardReport).filter(HazardReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Hazard report not found")
    if report.user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Reporter cannot confirm their own report")
    already = (
        db.query(HazardConfirmation)
        .filter(HazardConfirmation.report_id == report_id, HazardConfirmation.user_id == current_user.id)
        .first()
    )
    if already:
        raise HTTPException(status_code=400, detail="Already confirmed by this user")
    db.add(HazardConfirmation(report_id=report_id, user_id=current_user.id))
    report.confirmations_count += 1
    if report.confirmations_count >= 3 and report.status == "pending":
        report.status = "verified"
    db.commit()
    return {"report_id": report.id, "confirmations_count": report.confirmations_count, "status": report.status}


@router.post("/reports/{report_id}/dismiss")
def dismiss_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = db.query(HazardReport).filter(HazardReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Hazard report not found")
    db.add(AuditLog(actor_id=current_user.id, action="report_not_there", entity_type="hazard_report", entity_id=str(report.id)))
    db.commit()
    return {"report_id": report.id, "status": report.status, "recorded": "not_there"}


@router.delete("/reports/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_own_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = db.query(HazardReport).filter(HazardReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Hazard report not found")
    if report.user_id != current_user.id or report.status != "pending":
        raise HTTPException(status_code=403, detail="Can only delete your own pending reports")
    db.delete(report)
    db.commit()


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
