"""ML inference and model metadata routes."""

from fastapi import APIRouter, HTTPException

from app.schemas.schemas import MLInferenceRequest
from app.services.ml_service import ml_service

router = APIRouter(prefix="/ml", tags=["ML Inference"])


@router.post("/predict")
def predict_severity(payload: MLInferenceRequest):
    try:
        return ml_service.predict_severity(payload.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@router.get("/info")
def get_model_info():
    return ml_service.metadata
