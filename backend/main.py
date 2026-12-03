"""
backend/main.py
Central FastAPI orchestrator for UrbanPulse.
Includes all four agent routers and provides /health and /overview endpoints.
DO NOT modify without team-lead approval.
"""
from __future__ import annotations

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.schemas import Alert, AgentResponse, make_response
from backend.gemini import router as gemini_router
from backend.routers.events_import import router as events_import_router
from backend.routers.insights import router as insights_router
from backend.routers.community import router as community_router
from agents.traffic.api import router as traffic_router
from agents.events.api import router as events_router
from agents.student.api import router as student_router
from agents.environment.api import router as environment_router

from agents.traffic.agent import get_traffic_status
from agents.events.agent import get_nearby_events
from agents.student.agent import get_student_matches
from agents.environment.agent import get_environment_status

app = FastAPI(
    title="UrbanPulse API",
    description="Multi-agent AI platform for smart urban life — Belagavi, Karnataka",
    version="0.1.0",
)

# Allow Vite dev servers, Vercel deployments/dev proxy, and Cloudflare Workers origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://urbanpluse.zvii.workers.dev",
    ],
    allow_origin_regex=r"(https://.*\.(vercel\.app|workers\.dev)|http://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?)",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

system_router = APIRouter()


@system_router.get("/")
def root() -> dict:
    return {
        "status": "online",
        "service": "UrbanPulse Multi-Agent AI Platform",
        "region": "Belagavi, Karnataka",
        "docs": "/docs",
        "health": "/health",
        "overview": "/overview",
    }


@system_router.get("/health")
def health() -> dict:
    return {"status": "ok"}


@system_router.get("/overview", response_model=AgentResponse)
def overview() -> AgentResponse:
    """
    Calls all four agent logic functions directly (no HTTP round-trips)
    and returns a combined payload wrapped in the common schema.
    Cross-agent insight: if any event is flagged high_attendance, add
    warning alerts about expected traffic and noise.
    """
    traffic_data = get_traffic_status()
    events_data = get_nearby_events(radius_km=25.0, limit=50)
    student_data = get_student_matches()
    env_data = get_environment_status()

    combined = {
        "traffic": traffic_data,
        "events": events_data,
        "student": student_data,
        "environment": env_data,
    }

    # Cross-agent insight: high-attendance event -> traffic + noise warning
    alerts: list[Alert] = []
    events_list = events_data.get("events", [])
    high_attendance = [e for e in events_list if e.get("high_attendance", False)]
    if high_attendance:
        event_names = ", ".join(e.get("title", "Unknown") for e in high_attendance)
        alerts.append(
            Alert(
                level="warning",
                message=(
                    f"High-attendance event(s) detected: {event_names}. "
                    "Expect increased traffic congestion and elevated noise levels nearby."
                ),
            )
        )

    return make_response(
        agent="traffic",  # overview uses "traffic" as the envelope agent name
        data=combined,
        alerts=alerts,
        source="stub",
    )


_AGENT_MOUNTS = (
    (traffic_router, "/traffic", ["Traffic"]),
    (events_import_router, "/events", ["Events"]),
    (events_router, "/events", ["Events"]),
    (student_router, "/student", ["Student"]),
    (environment_router, "/environment", ["Environment"]),
    (gemini_router, "/gemini", ["Gemini AI"]),
    (insights_router, "/insights", ["Insights"]),
    (community_router, "/community", ["Community"]),
)


def _mount_routes(prefix: str = "") -> None:
    """Mounts system and agent routers under the given path prefix."""
    app.include_router(system_router, prefix=prefix, tags=["System"])
    for router, route_prefix, tags in _AGENT_MOUNTS:
        app.include_router(router, prefix=f"{prefix}{route_prefix}", tags=tags)


# Mount both root paths (local dev & pytest) and /api paths (Vercel services rewrite)
_mount_routes("")
_mount_routes("/api")
