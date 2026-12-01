"""Tests for POST /api/insights/area-check and compute_area_check."""
from __future__ import annotations

from fastapi.testclient import TestClient

from backend.main import app
from backend.routers.insights import compute_area_check, haversine_km
from backend.schemas import AreaCheckRequest

client = TestClient(app)


def test_area_check_no_events_returns_good_verdict():
    # Camp area on a quiet date with no overlapping events in events.csv
    resp = client.post(
        "/api/insights/area-check",
        json={
            "lat": 15.862,
            "lng": 74.491,
            "start": "2027-03-15T10:00:00Z",
            "end": "2027-03-15T12:00:00Z",
            "purpose": "study",
            "radius_m": 2000,
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["verdict"] == "good"
    assert body["agents"]["events"]["nearby"] == []
    assert body["agents"]["traffic"]["level"] == "low"
    assert len(body["alternatives"]) == 3


def test_area_check_big_nearby_fest_triggers_avoid_for_study():
    # Overlaps E001 KLE Tech Fest (2026-11-16 09:00..18:00, Udyambag 15.853, 74.501, 6000 expected)
    resp = client.post(
        "/api/insights/area-check",
        json={
            "lat": 15.853,
            "lng": 74.501,
            "start": "2026-11-16T11:00:00Z",
            "end": "2026-11-16T13:00:00Z",
            "purpose": "study",
            "radius_m": 2000,
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["verdict"] == "avoid"
    assert len(body["agents"]["events"]["nearby"]) >= 1
    assert body["agents"]["traffic"]["score"] >= 75
    assert body["agents"]["environment"]["noise_db"] >= 85
    assert any("KLE Tech Fest" in r for r in body["reasons"])


def test_area_check_time_non_overlap_returns_good():
    # Same spot as E001 (2026-11-16 09:00..18:00) but evening 19:00..21:00 -> no overlap
    resp = client.post(
        "/insights/area-check",
        json={
            "lat": 15.853,
            "lng": 74.501,
            "start": "2026-11-16T19:00:00Z",
            "end": "2026-11-16T21:00:00Z",
            "purpose": "meetup",
            "radius_m": 2000,
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["verdict"] == "good"
    assert body["agents"]["events"]["nearby"] == []


def test_alternatives_exclude_impact_zone():
    radius_m = 2000
    res = compute_area_check(
        AreaCheckRequest(
            lat=15.853,
            lng=74.501,
            start="2026-11-16T10:00:00Z",
            end="2026-11-16T12:00:00Z",
            purpose="study",
            radius_m=radius_m,
        )
    )
    assert res.verdict == "avoid"
    assert len(res.alternatives) > 0
    for alt in res.alternatives:
        for ev in res.agents.events.nearby:
            dist_m = haversine_km(alt.lat, alt.lng, ev.lat, ev.lng) * 1000.0
            assert dist_m > radius_m


def test_moderate_workshop_triggers_caution_not_avoid():
    # Single small/medium workshop (~80 people) right at venue -> caution
    custom_events = [
        {
            "event_id": "T-MED",
            "title": "AI Hands-On Clinic",
            "category": "workshop",
            "venue": "Hindwadi Studio",
            "lat": 15.8415,
            "lng": 74.5095,
            "start": "2027-04-01T14:00:00Z",
            "end": "2027-04-01T17:00:00Z",
            "expected_attendance": 320,
        }
    ]
    res = compute_area_check(
        AreaCheckRequest(
            lat=15.8415,
            lng=74.5095,
            start="2027-04-01T15:00:00Z",
            end="2027-04-01T16:30:00Z",
            purpose="study",
            radius_m=2000,
        ),
        events_override=custom_events,
    )
    assert res.verdict == "caution"
    assert len(res.agents.events.nearby) == 1


def test_concert_for_study_triggers_avoid_by_noise():
    custom_events = [
        {
            "event_id": "T-CONCERT",
            "title": "Outdoor Bass Night",
            "category": "concert",
            "venue": "Nehru Nagar Ground",
            "lat": 15.8497,
            "lng": 74.4977,
            "start": "2027-04-02T18:00:00Z",
            "end": "2027-04-02T22:00:00Z",
            "expected_attendance": 1200,
        }
    ]
    res = compute_area_check(
        AreaCheckRequest(
            lat=15.8497,
            lng=74.4977,
            start="2027-04-02T19:00:00Z",
            end="2027-04-02T21:00:00Z",
            purpose="study",
            radius_m=2000,
        ),
        events_override=custom_events,
    )
    assert res.verdict == "avoid"
    assert res.agents.environment.noise_db >= 85


def test_student_skill_matching_count():
    res = compute_area_check(
        AreaCheckRequest(
            lat=15.862,
            lng=74.491,
            start="2027-05-01T10:00:00Z",
            end="2027-05-01T12:00:00Z",
            purpose="project",
            skills=["react", "python"],
        ),
        events_override=[],
    )
    assert res.agents.student.matching_peers_count >= 3
    assert "match your skills" in res.agents.student.headline


def test_data_quality_never_falsely_claims_live_without_keys(monkeypatch):
    monkeypatch.delenv("TRAFFIC_API_KEY", raising=False)
    monkeypatch.delenv("OPENWEATHER_API_KEY", raising=False)
    res = compute_area_check(
        AreaCheckRequest(
            lat=15.862,
            lng=74.491,
            start="2027-05-01T10:00:00Z",
            end="2027-05-01T12:00:00Z",
            purpose="meetup",
        ),
        events_override=[],
    )
    assert res.data_quality.traffic == "estimated"
    assert res.data_quality.noise == "estimated"
    assert res.data_quality.aqi == "seeded"


def test_invalid_inputs_return_422():
    bad_lat = client.post(
        "/api/insights/area-check",
        json={"lat": 120.0, "lng": 74.5, "start": "2027-01-01T10:00:00Z", "end": "2027-01-01T12:00:00Z"},
    )
    assert bad_lat.status_code == 422

    bad_range = client.post(
        "/api/insights/area-check",
        json={"lat": 15.85, "lng": 74.5, "start": "2027-01-01T14:00:00Z", "end": "2027-01-01T12:00:00Z"},
    )
    assert bad_range.status_code == 422
