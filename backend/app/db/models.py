"""SQLAlchemy + PostGIS database models for SafeRoute AI."""

from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.core.config import settings
from app.db.database import Base

IS_POSTGRES = settings.DATABASE_URL.startswith("postgresql")

if IS_POSTGRES:
    from geoalchemy2 import Geometry

    def geom_col(geom_type: str):
        return Column(Geometry(geom_type, srid=4326), nullable=True)
else:
    def geom_col(geom_type: str):
        return Column(Text, nullable=True)


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(120), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="user")  # user | admin
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    vehicles = relationship("Vehicle", back_populates="owner", cascade="all, delete-orphan")


class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    category = Column(String(32), nullable=False)  # two_wheeler | car | heavy_vehicle
    label = Column(String(100), nullable=False)
    is_default = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    owner = relationship("User", back_populates="vehicles")


class RoadSegment(Base):
    __tablename__ = "road_segments"

    id = Column(Integer, primary_key=True, index=True)
    osm_way_id = Column(String(64), unique=True, nullable=True, index=True)
    name = Column(String(255), nullable=True)
    highway_type = Column(String(64), nullable=True, index=True)
    surface = Column(String(64), nullable=True)
    lanes = Column(Integer, nullable=True)
    width_m = Column(Float, nullable=True)
    is_bridge = Column(Boolean, nullable=False, default=False)
    curvature_score = Column(Float, nullable=True)
    geom = geom_col("LINESTRING")
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class MLModelVersion(Base):
    __tablename__ = "ml_model_versions"

    id = Column(Integer, primary_key=True, index=True)
    version = Column(String(32), unique=True, nullable=False)
    algorithm = Column(String(64), nullable=False)
    metrics_json = Column(JSON, nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)
    trained_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class RiskAssessment(Base):
    __tablename__ = "risk_assessments"

    id = Column(Integer, primary_key=True, index=True)
    segment_id = Column(Integer, ForeignKey("road_segments.id", ondelete="CASCADE"), nullable=False, index=True)
    vehicle_category = Column(String(32), nullable=False)
    risk_level = Column(String(16), nullable=False)  # LOW | MEDIUM | HIGH | UNKNOWN
    ml_severe_probability = Column(Float, nullable=True)
    confidence = Column(String(16), nullable=False)  # HIGH | MEDIUM | LOW | INSUFFICIENT
    explanation_json = Column(JSON, nullable=False)
    model_version_id = Column(Integer, ForeignKey("ml_model_versions.id"), nullable=True)
    assessed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class HazardReport(Base):
    __tablename__ = "hazard_reports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    segment_id = Column(Integer, ForeignKey("road_segments.id", ondelete="SET NULL"), nullable=True, index=True)
    category = Column(String(64), nullable=False)
    description = Column(Text, nullable=True)
    road_name = Column(String(255), nullable=True)
    landmark = Column(String(255), nullable=True)
    address = Column(String(512), nullable=True)
    severity = Column(String(16), nullable=False, default="MEDIUM")
    image_url = Column(String(512), nullable=True)
    photo_urls = Column(JSON, nullable=True)
    idempotency_key = Column(String(64), unique=True, nullable=True, index=True)
    confirmations_count = Column(Integer, nullable=False, default=0)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    status = Column(String(20), nullable=False, default="pending", index=True)  # pending | verified | rejected | resolved | expired
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    geom = geom_col("POINT")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class VerificationRecord(Base):
    __tablename__ = "verification_records"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("hazard_reports.id", ondelete="CASCADE"), nullable=False, index=True)
    admin_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action = Column(String(20), nullable=False)  # verified | rejected | resolved
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Journey(Base):
    __tablename__ = "journeys"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id", ondelete="SET NULL"), nullable=True)
    origin_lat = Column(Float, nullable=False)
    origin_lon = Column(Float, nullable=False)
    dest_lat = Column(Float, nullable=False)
    dest_lon = Column(Float, nullable=False)
    selected_route_summary = Column(JSON, nullable=True)
    started_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    ended_at = Column(DateTime(timezone=True), nullable=True)


class WeatherObservation(Base):
    __tablename__ = "weather_observations"

    id = Column(Integer, primary_key=True, index=True)
    grid_key = Column(String(64), nullable=False, index=True)
    condition = Column(String(64), nullable=False)
    precipitation_mm = Column(Float, nullable=False, default=0.0)
    visibility_m = Column(Float, nullable=True)
    fetched_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    actor_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action = Column(String(64), nullable=False)
    entity_type = Column(String(64), nullable=False)
    entity_id = Column(String(64), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class HazardConfirmation(Base):
    __tablename__ = "hazard_confirmations"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("hazard_reports.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


Index("ix_hazard_reports_lat_lon", HazardReport.latitude, HazardReport.longitude)
