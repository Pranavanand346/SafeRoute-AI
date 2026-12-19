"""Backend unit & integration tests for SafeRoute AI."""

import sys
from pathlib import Path
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.security import hash_password
from app.db.database import Base, SessionLocal, engine
from app.db.models import RoadSegment, User
from app.main import app

Base.metadata.create_all(bind=engine)
client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_ml_inference_and_validation():
    payload = {
        "Hour_of_day": 22,
        "Day_of_week": "Friday",
        "Type_of_vehicle": "Motorcycle",
        "Lanes_or_Medians": "Undivided Two way",
        "Road_allignment": "Sharp curve",
        "Types_of_Junction": "No junction",
        "Road_surface_type": "Gravel roads",
        "Road_surface_conditions": "Wet or damp",
        "Light_conditions": "Darkness - no lighting",
        "Weather_conditions": "Raining",
    }
    r = client.post("/api/v1/ml/predict", json=payload)
    assert r.status_code == 200
    data = r.json()
    assert 0.0 <= data["severe_probability"] <= 1.0
    assert data["assessment_type"] == "ml_accident_severity_prior"
    assert "model_version" in data

    # Missing required field should fail with 422
    bad = payload.copy()
    del bad["Weather_conditions"]
    r_bad = client.post("/api/v1/ml/predict", json=bad)
    assert r_bad.status_code == 422


def test_auth_vehicles_reports_and_rbac():
    # Register & login regular user
    email = "rider_test@saferoute.ai"
    client.post(
        "/api/v1/auth/register",
        json={"email": email, "full_name": "Test Rider", "password": "password123"},
    )
    login = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "password123"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Add vehicle
    v = client.post(
        "/api/v1/vehicles",
        json={"category": "two_wheeler", "label": "Royal Enfield", "is_default": True},
        headers=headers,
    )
    assert v.status_code == 201
    assert v.json()["category"] == "two_wheeler"

    # Submit hazard report
    rep = client.post(
        "/api/v1/reports",
        json={
            "category": "pothole",
            "description": "Deep pothole near curve",
            "latitude": 12.823,
            "longitude": 80.044,
        },
        headers=headers,
    )
    assert rep.status_code == 201
    report_id = rep.json()["id"]
    assert rep.json()["status"] == "pending"

    # Non-admin cannot verify
    forb = client.post(
        f"/api/v1/admin/reports/{report_id}/verify",
        json={"action": "verified", "notes": "Confirmed"},
        headers=headers,
    )
    assert forb.status_code == 403

    # Create admin user in DB and verify
    db = SessionLocal()
    if not db.query(User).filter(User.email == "admin@saferoute.ai").first():
        db.add(
            User(
                email="admin@saferoute.ai",
                full_name="Authority Admin",
                password_hash=hash_password("admin1234"),
                role="admin",
            )
        )
        db.commit()
    db.close()

    admin_login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@saferoute.ai", "password": "admin1234"},
    )
    admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}
    ver = client.post(
        f"/api/v1/admin/reports/{report_id}/verify",
        json={"action": "verified", "notes": "Verified by highway patrol"},
        headers=admin_headers,
    )
    assert ver.status_code == 200
    assert ver.json()["new_status"] == "verified"


def test_road_segment_unknown_and_assessed():
    db = SessionLocal()
    unk = RoadSegment(name="Unmapped Rural Track")
    mapped = RoadSegment(
        name="NH-32 Chengalpattu Curve",
        highway_type="trunk",
        surface="Asphalt roads",
        lanes=2,
        curvature_score=0.75,
    )
    db.add_all([unk, mapped])
    db.commit()
    db.refresh(unk)
    db.refresh(mapped)
    db.close()

    r_unk = client.get(f"/api/v1/roads/segments/{unk.id}/assess?vehicle_category=two_wheeler")
    assert r_unk.status_code == 200
    assert r_unk.json()["risk_level"] == "UNKNOWN"

    r_map = client.get(f"/api/v1/roads/segments/{mapped.id}/assess?vehicle_category=two_wheeler")
    assert r_map.status_code == 200
    assert r_map.json()["risk_level"] in {"MEDIUM", "HIGH"}
