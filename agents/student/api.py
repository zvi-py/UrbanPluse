"""
agents/student/api.py
FastAPI router for the Student Agent.
Prefix /student is set by the orchestrator in backend/main.py.
"""
from __future__ import annotations

from typing import Optional
from fastapi import APIRouter, Query

from backend.schemas import Alert, Location, make_response, AgentResponse
from agents.student.agent import get_student_matches

router = APIRouter()

BELAGAVI = Location(lat=15.8497, lng=74.4977)


@router.get("/matches", response_model=AgentResponse)
def student_matches(
    interests: Optional[str] = Query(None, description="Comma-separated interest tags")
) -> AgentResponse:
    """GET /student/matches — Live student interest matchmaking with TF-IDF cosine similarity."""
    target_interests = interests or "machine learning, python, data science, hackathons, open source"
    data = get_student_matches(target_interests=target_interests)
    
    matches_count = len(data.get("matches", []))
    alerts = [
        Alert(
            level="info",
            message=f"{matches_count} students with high interest similarity found across campus.",
        )
    ]
    return make_response(
        agent="student",
        data=data,
        alerts=alerts,
        location=BELAGAVI,
        source=data.get("source", "live_api"),
    )
