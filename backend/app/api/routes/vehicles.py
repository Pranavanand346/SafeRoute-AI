"""Vehicle management routes."""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.database import get_db
from app.db.models import User, Vehicle
from app.schemas.schemas import VehicleCreate, VehicleOut

router = APIRouter(prefix="/vehicles", tags=["Vehicles"])


@router.post("", response_model=VehicleOut, status_code=status.HTTP_201_CREATED)
def add_vehicle(
    payload: VehicleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.is_default:
        db.query(Vehicle).filter(Vehicle.user_id == current_user.id).update({"is_default": False})
    v = Vehicle(
        user_id=current_user.id,
        category=payload.category,
        label=payload.label,
        is_default=payload.is_default,
    )
    db.add(v)
    db.commit()
    db.refresh(v)
    return VehicleOut(id=v.id, category=v.category, label=v.label, is_default=v.is_default)


@router.get("", response_model=List[VehicleOut])
def list_vehicles(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    items = db.query(Vehicle).filter(Vehicle.user_id == current_user.id).all()
    return [
        VehicleOut(id=v.id, category=v.category, label=v.label, is_default=v.is_default)
        for v in items
    ]


@router.patch("/{vehicle_id}/default", response_model=VehicleOut)
def set_default_vehicle(
    vehicle_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    v = db.query(Vehicle).filter(Vehicle.id == vehicle_id, Vehicle.user_id == current_user.id).first()
    if not v:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    db.query(Vehicle).filter(Vehicle.user_id == current_user.id).update({"is_default": False})
    v.is_default = True
    db.commit()
    db.refresh(v)
    return VehicleOut(id=v.id, category=v.category, label=v.label, is_default=v.is_default)


@router.delete("/{vehicle_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_vehicle(
    vehicle_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    v = db.query(Vehicle).filter(Vehicle.id == vehicle_id, Vehicle.user_id == current_user.id).first()
    if not v:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    db.delete(v)
    db.commit()
