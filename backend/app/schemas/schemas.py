"""Pydantic request and response schemas."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field


class UserRegister(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    role: str


class VehicleCreate(BaseModel):
    category: Literal["two_wheeler", "car", "heavy_vehicle"]
    label: str = Field(min_length=1, max_length=100)
    is_default: bool = False


class VehicleOut(BaseModel):
    id: int
    category: str
    label: str
    is_default: bool


class MLInferenceRequest(BaseModel):
    Hour_of_day: int = Field(ge=0, le=23)
    Day_of_week: str
    Type_of_vehicle: str
    Lanes_or_Medians: str
    Road_allignment: str
    Types_of_Junction: str
    Road_surface_type: str
    Road_surface_conditions: str
    Light_conditions: str
    Weather_conditions: str


class HazardReportCreate(BaseModel):
    category: str = Field(min_length=2, max_length=64)
    description: Optional[str] = None
    road_name: Optional[str] = None
    landmark: Optional[str] = None
    address: Optional[str] = None
    severity: Literal["LOW", "MEDIUM", "HIGH"] = "MEDIUM"
    photo_urls: Optional[List[str]] = Field(default=None, max_length=5)
    idempotency_key: Optional[str] = Field(default=None, max_length=64)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    segment_id: Optional[int] = None


class HazardVerifyRequest(BaseModel):
    action: Literal["verified", "rejected", "resolved"]
    notes: Optional[str] = None


class RoutePlanRequest(BaseModel):
    origin_lat: float = Field(ge=-90, le=90)
    origin_lon: float = Field(ge=-180, le=180)
    dest_lat: float = Field(ge=-90, le=90)
    dest_lon: float = Field(ge=-180, le=180)
    vehicle_category: Literal["two_wheeler", "car", "heavy_vehicle"] = "car"


class JourneyStartRequest(BaseModel):
    vehicle_id: Optional[int] = None
    origin_lat: float
    origin_lon: float
    dest_lat: float
    dest_lon: float
    selected_route_summary: Optional[Dict[str, Any]] = None
