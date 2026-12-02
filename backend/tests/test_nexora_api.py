"""Comprehensive automated tests for the NEXORA backend API."""

from datetime import datetime, timedelta, timezone

from tests.conftest import get_auth_headers


# ---------------------------------------------------------------------------
# 1. Database Connectivity & Docs
# ---------------------------------------------------------------------------
def test_health_and_docs_endpoints(client):
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json() == {"status": "healthy", "database": "connected"}

    docs = client.get("/docs")
    assert docs.status_code == 200
    redoc = client.get("/redoc")
    assert redoc.status_code == 200


# ---------------------------------------------------------------------------
# 2. Contact Form Submissions & Validation
# ---------------------------------------------------------------------------
def test_contact_submission_lifecycle_and_validation(client, admin_user):
    # Valid public submission
    res = client.post(
        "/api/v1/contact",
        json={
            "name": "Aarav Sharma",
            "email": "aarav@research.example",
            "organisation": "Environmental Lab",
            "message": "Interested in collaborating on roadside PM2.5 dataset validation.",
        },
    )
    assert res.status_code == 201
    body = res.json()
    assert body["status"] == "new"
    assert body["email_notification_sent"] is False
    contact_id = body["id"]

    # Invalid email rejected
    bad_email = client.post(
        "/api/v1/contact",
        json={
            "name": "Test User",
            "email": "not-an-email",
            "message": "Valid length message here.",
        },
    )
    assert bad_email.status_code == 422

    # Empty/too-short message rejected
    short_msg = client.post(
        "/api/v1/contact",
        json={
            "name": "Test User",
            "email": "valid@example.com",
            "message": "hi",
        },
    )
    assert short_msg.status_code == 422

    # Honeypot spam rejected
    spam = client.post(
        "/api/v1/contact",
        json={
            "name": "Spam Bot",
            "email": "bot@example.com",
            "message": "Buy something right now from our automated message.",
            "website": "http://spam.example",
        },
    )
    assert spam.status_code == 400

    # Admin can inspect and update status
    headers = get_auth_headers(client, admin_user.email, "StrongAdminPass123!")
    listed = client.get("/api/v1/admin/contacts", headers=headers)
    assert listed.status_code == 200
    assert listed.json()["total"] == 1

    patched = client.patch(
        f"/api/v1/admin/contacts/{contact_id}",
        json={"status": "reviewed"},
        headers=headers,
    )
    assert patched.status_code == 200
    assert patched.json()["status"] == "reviewed"

    deleted = client.delete(f"/api/v1/admin/contacts/{contact_id}", headers=headers)
    assert deleted.status_code == 204


# ---------------------------------------------------------------------------
# 3. Authentication, Unauthorized Access & Role Permissions
# ---------------------------------------------------------------------------
def test_auth_and_role_based_access_control(client, admin_user, analyst_user):
    # Wrong password rejected
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": admin_user.email, "password": "WrongPassword!"},
    )
    assert bad_login.status_code == 401

    # Unauthenticated admin route blocked
    unauth = client.get("/api/v1/admin/contacts")
    assert unauth.status_code == 401

    # Analyst cannot access /admin routes (403)
    analyst_headers = get_auth_headers(client, analyst_user.email, "StrongAnalystPass123!")
    me_res = client.get("/api/v1/auth/me", headers=analyst_headers)
    assert me_res.status_code == 200
    assert me_res.json()["role"] == "analyst"

    forbidden = client.get("/api/v1/admin/contacts", headers=analyst_headers)
    assert forbidden.status_code == 403

    forbidden_post = client.post(
        "/api/v1/admin/locations",
        json={
            "location_name": "Unauthorized Node",
            "city": "Delhi",
            "state": "Delhi",
            "country": "India",
            "latitude": 28.6,
            "longitude": 77.2,
        },
        headers=analyst_headers,
    )
    assert forbidden_post.status_code == 403


# ---------------------------------------------------------------------------
# 4. Locations, Air Readings, Validation & Demo Labelling
# ---------------------------------------------------------------------------
def test_locations_and_air_quality_crud_and_validation(client, admin_user):
    headers = get_auth_headers(client, admin_user.email, "StrongAdminPass123!")

    # Empty state overview
    empty_ov = client.get("/api/v1/air/overview")
    assert empty_ov.status_code == 200
    assert empty_ov.json()["data_availability_status"] == "no_data_available"

    # Create location
    loc_resp = client.post(
        "/api/v1/admin/locations",
        json={
            "location_name": "Roadside Corridor Test",
            "city": "New Delhi",
            "state": "Delhi",
            "country": "India",
            "latitude": 28.6139,
            "longitude": 77.2090,
            "description": "Test corridor location",
        },
        headers=headers,
    )
    assert loc_resp.status_code == 201
    loc_id = loc_resp.json()["id"]

    # Reject negative PM2.5 reading
    neg = client.post(
        "/api/v1/admin/air/readings",
        json={
            "location_id": loc_id,
            "pm25": -5.0,
            "pm10": 40.0,
            "recorded_at": datetime.now(timezone.utc).isoformat(),
            "data_source": "SIMULATED_TEST",
            "is_demo": True,
        },
        headers=headers,
    )
    assert neg.status_code == 422

    # Create valid reading with missing optional temperature/humidity (must stay null, NOT 0)
    now = datetime.now(timezone.utc)
    created = client.post(
        "/api/v1/admin/air/readings",
        json={
            "location_id": loc_id,
            "pm25": 95.5,
            "pm10": 162.0,
            "temperature": None,
            "humidity": None,
            "recorded_at": now.isoformat(),
            "data_source": "SIMULATED_TEST",
            "is_demo": True,
        },
        headers=headers,
    )
    assert created.status_code == 201
    reading = created.json()
    assert reading["temperature"] is None
    assert reading["humidity"] is None
    assert reading["is_demo"] is True

    # Overview identifies demonstration data explicitly
    ov = client.get("/api/v1/air/overview")
    assert ov.status_code == 200
    ov_data = ov.json()
    assert ov_data["data_availability_status"] == "demonstration_data_only"
    assert "DEMONSTRATION DATA" in ov_data["data_mode_label"]

    # Public filtering
    filtered = client.get(f"/api/v1/air/readings?location_id={loc_id}&pm25_min=90")
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1
    assert filtered.json()["has_demo_data"] is True


# ---------------------------------------------------------------------------
# 5. Analytics (Summary, Missing-Data Detection, Trends, Anomalies, Compare) & Reports
# ---------------------------------------------------------------------------
def test_analytics_missing_data_anomalies_and_reports(client, admin_user, analyst_user):
    admin_headers = get_auth_headers(client, admin_user.email, "StrongAdminPass123!")
    analyst_headers = get_auth_headers(client, analyst_user.email, "StrongAnalystPass123!")

    # Create two locations
    loc1 = client.post(
        "/api/v1/admin/locations",
        json={
            "location_name": "Corridor Alpha (Demo)",
            "city": "Delhi",
            "state": "Delhi",
            "country": "India",
            "latitude": 28.61,
            "longitude": 77.20,
        },
        headers=admin_headers,
    ).json()["id"]

    loc2 = client.post(
        "/api/v1/admin/locations",
        json={
            "location_name": "Buffer Beta (Demo)",
            "city": "Chandigarh",
            "state": "Chandigarh",
            "country": "India",
            "latitude": 30.73,
            "longitude": 76.77,
        },
        headers=admin_headers,
    ).json()["id"]

    base_time = datetime(2026, 11, 20, 0, 0, tzinfo=timezone.utc)
    # Insert readings with an intentional time gap and one statistical spike on loc1
    loc1_series = [
        (0, 60.0, 110.0, 22.0, None),
        (3, 62.0, 115.0, None, 50.0),
        (6, 59.0, 108.0, 23.0, 48.0),
        (9, 61.0, 112.0, 25.0, 45.0),
        # Gap: skip hour 12 and 15 (9 hours gap vs 3h median)
        (18, 63.0, 114.0, 24.0, 47.0),
        (21, 240.0, 390.0, 21.0, 52.0),  # Statistical outlier
    ]
    for offset_h, pm25, pm10, temp, hum in loc1_series:
        r = client.post(
            "/api/v1/admin/air/readings",
            json={
                "location_id": loc1,
                "pm25": pm25,
                "pm10": pm10,
                "temperature": temp,
                "humidity": hum,
                "recorded_at": (base_time + timedelta(hours=offset_h)).isoformat(),
                "data_source": "SIMULATED_DEMO_DATASET",
                "is_demo": True,
            },
            headers=admin_headers,
        )
        assert r.status_code == 201

    # Add baseline readings on loc2
    for offset_h in (0, 3, 6, 9):
        client.post(
            "/api/v1/admin/air/readings",
            json={
                "location_id": loc2,
                "pm25": 30.0,
                "pm10": 55.0,
                "recorded_at": (base_time + timedelta(hours=offset_h)).isoformat(),
                "data_source": "SIMULATED_DEMO_DATASET",
                "is_demo": True,
            },
            headers=admin_headers,
        )

    # Summary checks missing counts & real math
    summary = client.get(f"/api/v1/analytics/summary?location_id={loc1}")
    assert summary.status_code == 200
    s_json = summary.json()
    assert s_json["records_analyzed"] == 6
    assert s_json["pm25"]["min"] == 59.0
    assert s_json["pm25"]["max"] == 240.0
    assert s_json["missing_data"]["missing_temperature_count"] == 1
    assert s_json["missing_data"]["missing_humidity_count"] == 1
    assert s_json["missing_data"]["detected_time_gap_count"] == 1
    assert "DEMONSTRATION DATA" in s_json["data_label"]

    # Trends & comparison & hotspots
    trends = client.get(f"/api/v1/analytics/trends?granularity=daily&location_id={loc1}")
    assert trends.status_code == 200
    assert len(trends.json()["points"]) == 1

    compare = client.get("/api/v1/analytics/compare")
    assert compare.status_code == 200
    assert compare.json()["location_count"] == 2

    hotspots = client.get("/api/v1/analytics/hotspots")
    assert hotspots.status_code == 200
    assert len(hotspots.json()["hotspots"]) == 2

    # Anomaly detection identifies the 240.0 spike with scientific disclaimer
    anomalies = client.get(f"/api/v1/analytics/anomalies?location_id={loc1}")
    assert anomalies.status_code == 200
    a_json = anomalies.json()
    assert a_json["anomalies_detected"] >= 1
    assert "Do NOT confirm" in a_json["disclaimer"] or "do NOT confirm" in a_json["disclaimer"]

    # Analyst can generate and download PDF report
    rep_res = client.post(
        "/api/v1/reports/generate",
        json={
            "location_id": loc1,
            "date_from": (base_time - timedelta(hours=1)).isoformat(),
            "date_to": (base_time + timedelta(hours=24)).isoformat(),
            "include_demo": True,
        },
        headers=analyst_headers,
    )
    assert rep_res.status_code == 201
    rep_json = rep_res.json()
    assert "DEMONSTRATION DATA WARNING" in rep_json["report_data"]["demonstration_warning"]

    pdf_res = client.get(f"/api/v1/reports/{rep_json['id']}/pdf", headers=analyst_headers)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert pdf_res.content.startswith(b"%PDF")


# ---------------------------------------------------------------------------
# 6. Rate Limiting on Contact Submissions
# ---------------------------------------------------------------------------
def test_contact_rate_limiting_enforced(client):
    payload = {
        "name": "Rate Test",
        "email": "ratelimit@example.com",
        "message": "Testing rate limit enforcement on the public contact form.",
    }
    for _ in range(5):
        resp = client.post("/api/v1/contact", json=payload)
        assert resp.status_code == 201

    blocked = client.post("/api/v1/contact", json=payload)
    assert blocked.status_code == 429

