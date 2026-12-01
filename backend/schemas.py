"""
backend/schemas.py
Shared Pydantic response schema — single source of truth.
Every agent endpoint MUST return AgentResponse using make_response().
DO NOT modify without team-lead approval.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, List, Literal, Optional

from pydantic import BaseModel, Field

AgentName = Literal["traffic", "events", "student", "environment"]
AlertLevel = Literal["info", "warning", "critical"]
SourceType = Literal["live_api", "csv_fallback", "stub"]
StatusType = Literal["ok", "error"]


class Location(BaseModel):
    lat: float
    lng: float


class Alert(BaseModel):
    level: AlertLevel
    message: str


class AgentResponse(BaseModel):
    agent: AgentName
    status: StatusType
    timestamp: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )
    location: Optional[Location] = None
    data: Any
    alerts: List[Alert] = Field(default_factory=list)
    source: SourceType = "stub"


def make_response(
    agent: AgentName,
    data: Any,
    alerts: Optional[List[Alert]] = None,
    location: Optional[Location] = None,
    source: SourceType = "stub",
    status: StatusType = "ok",
) -> AgentResponse:
    """Helper so agents never hand-build the response dict."""
    return AgentResponse(
        agent=agent,
        status=status,
        location=location,
        data=data,
        alerts=alerts or [],
        source=source,
    )


class AreaCheckRequest(BaseModel):
    lat: float = Field(..., ge=-90.0, le=90.0)
    lng: float = Field(..., ge=-180.0, le=180.0)
    start: str = ""
    end: str = ""
    purpose: str = "meetup"
    radius_m: int = Field(default=2000, ge=100, le=25000)
    skills: List[str] = Field(default_factory=list)


class AreaCheckTrafficInsight(BaseModel):
    score: int = Field(..., ge=0, le=100)
    level: Literal["low", "moderate", "high"]
    headline: str
    alternate_routes: List[str] = Field(default_factory=list)


class AreaCheckEnvironmentInsight(BaseModel):
    aqi: int
    noise_db: int
    weather_summary: str
    headline: str


class AreaCheckNearbyEvent(BaseModel):
    event_id: str
    title: str
    category: str
    venue: str
    lat: float
    lng: float
    start: str
    end: str
    expected_attendance: int
    distance_km: float


class AreaCheckEventsInsight(BaseModel):
    nearby: List[AreaCheckNearbyEvent] = Field(default_factory=list)
    headline: str


class AreaCheckStudentInsight(BaseModel):
    matching_peers_count: int
    headline: str


class AreaCheckAgentsBundle(BaseModel):
    traffic: AreaCheckTrafficInsight
    environment: AreaCheckEnvironmentInsight
    events: AreaCheckEventsInsight
    student: AreaCheckStudentInsight


class AreaCheckAlternative(BaseModel):
    name: str
    area: str
    lat: float
    lng: float
    distance_km: float
    why: str
    tags: List[str] = Field(default_factory=list)


class AreaCheckDataQuality(BaseModel):
    traffic: Literal["estimated", "live"] = "estimated"
    noise: Literal["estimated"] = "estimated"
    aqi: Literal["live", "seeded"] = "seeded"


class AreaCheckResponse(BaseModel):
    verdict: Literal["good", "caution", "avoid"]
    summary: str
    reasons: List[str] = Field(default_factory=list)
    agents: AreaCheckAgentsBundle
    alternatives: List[AreaCheckAlternative] = Field(default_factory=list)
    data_quality: AreaCheckDataQuality
    generated_at: str

