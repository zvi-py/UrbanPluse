"""
backend/routers/insights.py
Multi-agent City Check endpoint: correlates overlapping events, estimated traffic
congestion, ambient noise/AQI/weather, and peer collaboration density for Belagavi.
"""
from __future__ import annotations

import csv
import json
import math
import os
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional

import requests
from fastapi import APIRouter, HTTPException

from backend.schemas import (
    AreaCheckAgentsBundle,
    AreaCheckAlternative,
    AreaCheckDataQuality,
    AreaCheckEnvironmentInsight,
    AreaCheckEventsInsight,
    AreaCheckNearbyEvent,
    AreaCheckRequest,
    AreaCheckResponse,
    AreaCheckStudentInsight,
    AreaCheckTrafficInsight,
)

router = APIRouter()

_ROOT_DIR = Path(__file__).resolve().parents[2]
_CITY_MODEL_PATH = _ROOT_DIR / "data" / "city_model.json"
_EVENTS_CSV_PATH = _ROOT_DIR / "agents" / "events" / "data" / "events.csv"

_CATEGORY_ALIASES = {
    "college_fest": "fest",
    "cultural": "fest",
    "music": "concert",
    "live_music": "concert",
    "professional": "talk",
    "wellness": "club",
}

_QUIET_PURPOSES = {"study", "project", "meetup"}


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Great-circle distance between two lat/lng coordinates in kilometres."""
    r = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lng = math.radians(lng2 - lng1)
    a = (
        math.sin(d_lat / 2.0) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lng / 2.0) ** 2
    )
    return 2.0 * r * math.asin(min(1.0, math.sqrt(a)))


@lru_cache(maxsize=1)
def load_city_model() -> Dict[str, Any]:
    with _CITY_MODEL_PATH.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def _load_csv_events() -> List[Dict[str, Any]]:
    if not _EVENTS_CSV_PATH.exists():
        return []
    rows: List[Dict[str, Any]] = []
    with _EVENTS_CSV_PATH.open("r", encoding="utf-8", newline="") as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            try:
                lat = float(row.get("lat") or 0)
                lng = float(row.get("lng") or 0)
            except (TypeError, ValueError):
                continue
            if not lat and not lng:
                continue
            try:
                attendance = int(float(row.get("expected_attendance") or 0))
            except (TypeError, ValueError):
                attendance = 100
            rows.append(
                {
                    "event_id": row.get("event_id") or "",
                    "title": row.get("title") or "Local event",
                    "category": (row.get("category") or "social").strip().lower(),
                    "venue": row.get("venue") or "Belagavi",
                    "lat": lat,
                    "lng": lng,
                    "start": row.get("start_datetime") or "",
                    "end": row.get("end_datetime") or "",
                    "expected_attendance": attendance,
                    "expectedSize": row.get("expectedSize") or "",
                }
            )
    return rows


def _parse_iso_utc(raw: str) -> datetime:
    text = (raw or "").strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    dt = datetime.fromisoformat(text)
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _normalize_size(ev: Dict[str, Any]) -> str:
    explicit = str(ev.get("expectedSize") or "").strip().lower()
    if explicit in ("small", "medium", "large", "very large"):
        return explicit
    att = int(ev.get("expected_attendance") or 0)
    if att >= 2500:
        return "very large"
    if att >= 800:
        return "large"
    if att >= 200:
        return "medium"
    return "small"


def _windows_overlap(a_start: datetime, a_end: datetime, b_start: datetime, b_end: datetime) -> bool:
    if a_start == a_end:
        return b_start <= a_start <= b_end
    if b_start == b_end:
        return a_start <= b_start <= a_end
    return a_start < b_end and a_end > b_start


def _maybe_fetch_live_aqi(lat: float, lng: float) -> Optional[int]:
    api_key = os.getenv("OPENWEATHER_API_KEY", "").strip()
    if not api_key:
        return None
    try:
        resp = requests.get(
            "https://api.openweathermap.org/data/2.5/air_pollution",
            params={"lat": lat, "lon": lng, "appid": api_key},
            timeout=2.5,
        )
        if resp.status_code != 200:
            return None
        payload = resp.json()
        aqi_index = payload.get("list", [{}])[0].get("main", {}).get("aqi")
        # Map OpenWeather 1..5 scale to standard AQI approximate midpoints
        scale_map = {1: 30, 2: 65, 3: 110, 4: 160, 5: 220}
        return scale_map.get(int(aqi_index)) if aqi_index is not None else None
    except Exception:
        return None


def compute_area_check(
    req: AreaCheckRequest,
    events_override: Optional[List[Dict[str, Any]]] = None,
    peers_override: Optional[List[Dict[str, Any]]] = None,
) -> AreaCheckResponse:
    """Compute unified 4-agent City Check insight for a planned location/time window."""
    model = load_city_model()
    now_utc = datetime.now(timezone.utc)

    try:
        win_start = _parse_iso_utc(req.start) if (req.start or "").strip() else now_utc
        win_end = (
            _parse_iso_utc(req.end)
            if (req.end or "").strip()
            else (win_start + timedelta(hours=2))
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=f"Invalid start/end ISO timestamp: {exc}") from exc

    if win_end < win_start:
        raise HTTPException(status_code=422, detail="end timestamp must be after or equal to start timestamp")

    areas = model["areas"]
    nearest_area = min(
        areas,
        key=lambda area: haversine_km(req.lat, req.lng, float(area["lat"]), float(area["lng"])),
    )

    all_events = events_override if events_override is not None else _load_csv_events()
    radius_km = req.radius_m / 1000.0
    category_boosts = model["category_noise_boost_db"]
    size_factors = model["size_factors"]
    thresholds = model["thresholds"]

    nearby_events: List[AreaCheckNearbyEvent] = []
    impacts: List[Dict[str, Any]] = []

    for ev in all_events:
        try:
            ev_lat = float(ev["lat"])
            ev_lng = float(ev["lng"])
            ev_start = _parse_iso_utc(str(ev["start"]))
            ev_end = _parse_iso_utc(str(ev["end"])) if str(ev.get("end") or "").strip() else (ev_start + timedelta(hours=3))
        except (KeyError, TypeError, ValueError):
            continue

        dist_km = haversine_km(req.lat, req.lng, ev_lat, ev_lng)
        if dist_km > radius_km:
            continue
        if not _windows_overlap(win_start, win_end, ev_start, ev_end):
            continue

        raw_cat = str(ev.get("category") or "social").strip().lower()
        cat_key = _CATEGORY_ALIASES.get(raw_cat, raw_cat)
        cat_boost = float(category_boosts.get(cat_key, category_boosts["default"]))
        size_key = _normalize_size(ev)
        size_factor = float(size_factors.get(size_key, 0.5))
        dist_m = dist_km * 1000.0
        impact = size_factor * max(0.25, 1.0 - (dist_m / max(float(req.radius_m), 1.0)))
        noise_contrib = cat_boost * size_factor * max(0.35, 1.0 - (dist_m / max(float(req.radius_m), 1.0)) * 0.6)
        attendance = int(ev.get("expected_attendance") or 100)

        nearby_events.append(
            AreaCheckNearbyEvent(
                event_id=str(ev.get("event_id") or ev.get("id") or ""),
                title=str(ev.get("title") or "Local event"),
                category=raw_cat,
                venue=str(ev.get("venue") or "Belagavi"),
                lat=ev_lat,
                lng=ev_lng,
                start=str(ev.get("start") or ""),
                end=str(ev.get("end") or ""),
                expected_attendance=attendance,
                distance_km=round(dist_km, 2),
            )
        )
        impacts.append(
            {
                "impact": impact,
                "noise_contrib": noise_contrib,
                "attendance": attendance,
                "distance_km": dist_km,
            }
        )

    nearby_events.sort(key=lambda item: (-item.expected_attendance, item.distance_km))

    congestion = min(
        0.98,
        float(nearest_area["baseline_congestion"]) + sum(0.36 * item["impact"] for item in impacts),
    )
    traffic_score = int(round(congestion * 100))
    if traffic_score >= int(round(thresholds["congestion_avoid"] * 100)):
        traffic_level = "high"
    elif traffic_score >= int(round(thresholds["congestion_caution"] * 100)):
        traffic_level = "moderate"
    else:
        traffic_level = "low"

    max_noise_boost = max((item["noise_contrib"] for item in impacts), default=0.0)
    extra_crowd_boost = min(8.0, 3.0 * max(0, len(impacts) - 1))
    noise_db = int(round(min(105.0, float(nearest_area["baseline_noise_db"]) + max_noise_boost + extra_crowd_boost)))

    live_aqi = _maybe_fetch_live_aqi(req.lat, req.lng)
    base_aqi = live_aqi if live_aqi is not None else int(nearest_area["baseline_aqi"])
    aqi = int(round(base_aqi + min(65.0, sum(24.0 * item["impact"] for item in impacts))))

    weather = nearest_area["weather_baseline"]
    weather_summary = f"{weather['temp_c']}°C · {weather['condition']} · Wind {weather['wind_kph']} km/h"

    peers = peers_override if peers_override is not None else model.get("student_peers", [])
    req_skills = {s.strip().lower() for s in (req.skills or []) if s and s.strip()}
    if req_skills:
        matched_peers = [
            p
            for p in peers
            if any(
                rs in str(sk).lower() or str(sk).lower() in rs
                for rs in req_skills
                for sk in (p.get("skills") or [])
            )
        ]
    else:
        matched_peers = [
            p
            for p in peers
            if str(p.get("area") or "").strip().lower() == str(nearest_area["name"]).strip().lower()
        ] or list(peers)
    matching_peers_count = len(matched_peers)

    purpose = (req.purpose or "meetup").strip().lower()
    is_quiet_purpose = purpose in _QUIET_PURPOSES
    max_attendance = max((item["attendance"] for item in impacts), default=0)
    nearest_ev_dist_km = min((item["distance_km"] for item in impacts), default=99.0)

    if (
        (
            is_quiet_purpose
            and (
                noise_db >= int(thresholds["noise_avoid_study_db"])
                or traffic_score >= int(round(thresholds["congestion_avoid"] * 100))
                or (len(nearby_events) > 0 and max_attendance >= 2000 and nearest_ev_dist_km <= 1.2)
            )
        )
        or traffic_score >= 82
        or aqi >= int(thresholds["aqi_avoid"])
    ):
        verdict = "avoid"
    elif (
        noise_db >= int(thresholds["noise_caution_db"])
        or traffic_score >= int(round(thresholds["congestion_caution"] * 100))
        or len(nearby_events) > 0
        or aqi >= int(thresholds["aqi_caution"])
    ):
        verdict = "caution"
    else:
        verdict = "good"

    reasons: List[str] = []
    if nearby_events:
        top = nearby_events[0]
        reasons.append(
            f"{top.title} (~{top.expected_attendance:,} expected, {top.distance_km} km away) overlaps your time window."
        )
    if traffic_level in ("high", "moderate"):
        alt_route = (nearest_area.get("alternate_routes") or ["nearby bypass roads"])[0]
        reasons.append(
            f"Traffic Rover estimates {traffic_score}% congestion around {nearest_area['name']}; bypass via {alt_route}."
        )
    else:
        reasons.append(
            f"Traffic Rover estimates smooth arterial flow ({traffic_score}% load) around {nearest_area['name']}."
        )

    if noise_db >= int(thresholds["noise_caution_db"]):
        reasons.append(
            f"Eco Guardian estimates elevated ambient noise (~{noise_db} dB) and AQI {aqi} during the overlap."
        )
    else:
        reasons.append(
            f"Eco Guardian estimates calm sound levels (~{noise_db} dB) and AQI {aqi} ({weather_summary})."
        )

    if verdict == "avoid":
        summary = (
            f"Avoid {nearest_area['name']} for a {purpose} right now — "
            f"{nearby_events[0].title if nearby_events else 'heavy congestion'} pushes traffic to {traffic_score}% and noise to ~{noise_db} dB. Pick one of the quieter spots below."
        )
    elif verdict == "caution":
        summary = (
            f"Caution near {nearest_area['name']} — overlapping activity ({traffic_score}% traffic load, ~{noise_db} dB noise). Plan a buffer or shift to a quieter lane nearby."
        )
    else:
        summary = (
            f"Good spot for a {purpose} around {nearest_area['name']} — light traffic ({traffic_score}%), low noise (~{noise_db} dB), and no clashing large events."
        )

    # Filter quieter alternatives strictly outside any overlapping event impact zone
    alternatives: List[AreaCheckAlternative] = []
    candidate_venues = []
    for venue in model.get("quiet_venues", []):
        v_lat = float(venue["lat"])
        v_lng = float(venue["lng"])
        inside_impact = any(
            haversine_km(v_lat, v_lng, ev.lat, ev.lng) * 1000.0 <= float(req.radius_m)
            for ev in nearby_events
        )
        if inside_impact:
            continue
        dist_from_req = round(haversine_km(req.lat, req.lng, v_lat, v_lng), 2)
        score_rank = dist_from_req * 4.0 + float(venue.get("baseline_noise_db", 48)) * 0.4
        candidate_venues.append((score_rank, dist_from_req, venue))

    candidate_venues.sort(key=lambda row: row[0])
    for _, dist_km, venue in candidate_venues[:3]:
        tags = list(venue.get("tags") or [])
        why = (
            f"Outside active event crowd zones, ~{venue.get('baseline_noise_db', 46)} dB quiet, "
            f"{dist_km} km away in {venue['area']} ({', '.join(tags[:3])})."
        )
        alternatives.append(
            AreaCheckAlternative(
                name=venue["name"],
                area=venue["area"],
                lat=float(venue["lat"]),
                lng=float(venue["lng"]),
                distance_km=dist_km,
                why=why,
                tags=tags,
            )
        )

    traffic_headline = (
        f"{traffic_score}% estimated load around {nearest_area['name']}"
        if traffic_level != "low"
        else f"Clear flow (~{traffic_score}% load) near {nearest_area['name']}"
    )
    env_headline = f"~{noise_db} dB noise · AQI {aqi}"
    events_headline = (
        f"{len(nearby_events)} overlapping event(s) within {round(radius_km, 1)} km"
        if nearby_events
        else f"No overlapping events within {round(radius_km, 1)} km"
    )
    student_headline = (
        f"{matching_peers_count} student peer(s) match your skills"
        if req_skills
        else f"{matching_peers_count} active student peers in Belagavi network"
    )

    has_live_traffic = bool(os.getenv("TRAFFIC_API_KEY", "").strip())

    return AreaCheckResponse(
        verdict=verdict,
        summary=summary,
        reasons=reasons,
        agents=AreaCheckAgentsBundle(
            traffic=AreaCheckTrafficInsight(
                score=traffic_score,
                level=traffic_level,
                headline=traffic_headline,
                alternate_routes=list(nearest_area.get("alternate_routes") or []),
            ),
            environment=AreaCheckEnvironmentInsight(
                aqi=aqi,
                noise_db=noise_db,
                weather_summary=weather_summary,
                headline=env_headline,
            ),
            events=AreaCheckEventsInsight(
                nearby=nearby_events[:6],
                headline=events_headline,
            ),
            student=AreaCheckStudentInsight(
                matching_peers_count=matching_peers_count,
                headline=student_headline,
            ),
        ),
        alternatives=alternatives,
        data_quality=AreaCheckDataQuality(
            traffic="live" if has_live_traffic else "estimated",
            noise="estimated",
            aqi="live" if live_aqi is not None else "seeded",
        ),
        generated_at=now_utc.isoformat(),
    )


@router.post("/area-check", response_model=AreaCheckResponse)
def post_area_check(payload: AreaCheckRequest) -> AreaCheckResponse:
    """Run all 4 Belagavi agents against a planned meetup/event location and window."""
    return compute_area_check(payload)
