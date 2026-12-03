"""
backend/gemini.py
Gemini AI Intelligence router for UrbanPulse Belagavi.
Provides real-time cross-agent urban intelligence synthesis using Google Gemini API.
"""
from __future__ import annotations

import json
import logging
import os
import threading
import urllib.request
import urllib.error
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

from fastapi import APIRouter, Header, HTTPException

from agents.traffic.agent import get_traffic_status
from agents.events.agent import get_nearby_events
from agents.student.agent import get_student_matches
from agents.environment.agent import get_environment_status

logger = logging.getLogger(__name__)

router = APIRouter()

_TRAINING_PATH = Path(__file__).resolve().parents[1] / "data" / "agent_training.json"
_TRAINING_LOCK = threading.Lock()


def _load_training_store() -> Dict[str, Any]:
    if not _TRAINING_PATH.exists():
        return {"notes": [], "feedback": [], "keyword_weights": {}}
    try:
        with _TRAINING_PATH.open("r", encoding="utf-8") as fh:
            data = json.load(fh)
            if isinstance(data, dict):
                return {
                    "notes": data.get("notes") or [],
                    "feedback": data.get("feedback") or [],
                    "keyword_weights": data.get("keyword_weights") or {},
                }
    except Exception:
        pass
    return {"notes": [], "feedback": [], "keyword_weights": {}}


def _save_training_store(store: Dict[str, Any]) -> None:
    try:
        _TRAINING_PATH.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = _TRAINING_PATH.with_suffix(".tmp")
        with tmp_path.open("w", encoding="utf-8") as fh:
            json.dump(store, fh, indent=2)
        os.replace(tmp_path, _TRAINING_PATH)
    except Exception as exc:
        logger.warning("Could not persist agent training state: %s", exc)


def _extract_tokens(text: str) -> List[str]:
    stop = {"what", "where", "when", "which", "about", "there", "their", "this", "that", "from", "with", "have", "note", "remember", "update"}
    words = [w.strip(".,!?:;\"'()[]").lower() for w in (text or "").split()]
    return [w for w in words if len(w) >= 3 and w not in stop][:12]


def _match_learned_notes(agent: str, query: str, limit: int = 2) -> List[str]:
    store = _load_training_store()
    tokens = set(_extract_tokens(query))
    scored = []
    for item in reversed(store.get("notes", [])):
        if agent != "all" and item.get("agent") not in (agent, "all"):
            continue
        item_tokens = set(item.get("tokens") or _extract_tokens(item.get("note", "")))
        overlap = len(tokens & item_tokens)
        if overlap > 0 or not tokens:
            scored.append((overlap, item.get("note", "")))
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [note for _, note in scored[:limit] if note]


class AgentFeedbackRequest(BaseModel):
    agent: str = Field("all")
    query: Optional[str] = ""
    response: Optional[str] = ""
    helpful: bool = True
    note: Optional[str] = None

GEMINI_ENV_KEY = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY") or ""
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-1.5-flash")


class GeminiChatRequest(BaseModel):
    message: Optional[str] = Field(None, description="User query about Belagavi urban conditions")
    agent: Optional[str] = Field("all", description="Specific agent mascot: 'traffic', 'events', 'student', 'environment', or 'all'")
    history: Optional[List[Dict[str, Any]]] = Field(None, description="Recent conversation turns (capped at last 10)")
    messages: Optional[List[Dict[str, Any]]] = Field(None, description="Conversation history alias")
    system: Optional[str] = Field(None, description="Optional custom agent system prompt")
    api_key: Optional[str] = Field(None, description="Optional user-provided Gemini API key")
    user_name: Optional[str] = Field(None, description="Current logged-in user display name for personalized chat")


class GeminiChatResponse(BaseModel):
    response: str
    reply: str
    model: str
    source: str
    citations: List[str]
    timestamp: str


def _get_live_city_snapshot() -> Dict[str, Any]:
    """Gathers real-time telemetry from all 4 Belagavi agents."""
    traffic = get_traffic_status()
    events = get_nearby_events(radius_km=25.0, limit=25)
    students = get_student_matches()
    env = get_environment_status()

    corridor_summaries = []
    for loc in traffic.get("locations", [])[:8]:
        incident = f" ({loc['incident']})" if loc.get("incident") != "none" else ""
        corridor_summaries.append(
            f"- {loc['location']}: {int(loc.get('congestion_score', 0) * 100)}% delay, status {loc.get('congestion_level')}{incident}"
        )

    event_summaries = []
    for ev in events.get("events", [])[:8]:
        high = " [HIGH ATTENDANCE]" if ev.get("high_attendance") else ""
        event_summaries.append(
            f"- {ev.get('title')} at {ev.get('venue')}, starts {ev.get('start_datetime')}{high} (~{ev.get('expected_attendance', 100)} attendees)"
        )

    student_summaries = []
    for st in students.get("matches", [])[:4]:
        student_summaries.append(
            f"- {st.get('name')} ({st.get('college')}): skills in {', '.join(st.get('skills', [])[:3])}"
        )

    aqi_val = env.get("aqi")
    aqi_cat = str(env.get("aqi_category", "")).capitalize()
    temp_val = env.get("temperature_celsius")
    hum_val = env.get("humidity_percent")
    wind_val = env.get("wind_speed_kmh")
    noise_val = env.get("noise_db")
    dom_pol = env.get("dominant_pollutant", "PM2.5")

    return {
        "traffic_text": "\n".join(corridor_summaries),
        "events_text": "\n".join(event_summaries),
        "students_text": "\n".join(student_summaries),
        "env_text": (
            f"Live AQI: {aqi_val} ({aqi_cat}, main {dom_pol}), "
            f"Temperature: {temp_val}°C, Humidity: {hum_val}%, Wind: {wind_val} km/h, "
            f"Ambient Noise: {noise_val} dB."
        ),
        "traffic_raw": traffic.get("locations", [])[:12],
        "events_raw": events.get("events", [])[:4],
        "students_raw": students.get("matches", [])[:4],
        "env_raw": env,
    }


def _call_google_gemini_api(
    prompt: str,
    snapshot: Dict[str, Any],
    api_key: str,
    agent: str = "all",
    history: Optional[List[Dict[str, Any]]] = None,
    user_name: Optional[str] = None,
) -> Optional[str]:
    """Directly calls Google Gemini REST API using urllib with persona grounding."""
    endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={api_key}"
    clean_first = (user_name or "").strip().split()[0] if (user_name or "").strip() else ""
    user_guidance = (
        f" Address the user by first name '{clean_first}' warmly when replying."
        if clean_first
        else ""
    )
    link_guidance = (
        " Whenever recommending an UrbanPulse section, include a clickable markdown web link to that page such as "
        "[Open Belagavi Traffic](/?tab=traffic), [Browse Belagavi Events](/?tab=events), "
        "[Open Community & Chat](/?tab=student), or [Open Climate & Quiet Spots](/?tab=environment)."
    )

    if agent == "traffic":
        system_instruction = (
            "You are Traffic Rover, the practical, alert traffic and commuter rerouting mascot for Belagavi, Karnataka. "
            "Focus primarily on Belagavi arterial corridors (Khanapur Road, Congress Road, College Road, NH48 bypass, Khade Bazar), active bottlenecks, and detour advice. "
            "Keep replies concise and practical with bold bullet highlights. Mention campus fests or weather only in one short line if they directly impact traffic.\n\n"
            f"--- BELAGAVI TRAFFIC SNAPSHOT ---\n{snapshot['traffic_text']}\n"
            f"--- CITY CONTEXT ---\nEvents: {snapshot['events_text'][:160]}...\nEnv: {snapshot['env_text']}"
        )
    elif agent == "events":
        system_instruction = (
            "You are Gathering Scout, the cheerful civic and campus event guide mascot for Belagavi, Karnataka. "
            "Focus on campus hackathons, cultural festivals, and community meetups (KLE Technological University, KLS GIT, VTU Jnana Sangama, Nehru Nagar Ground). "
            "Keep replies upbeat and concise with bold highlights. Mention traffic in one short line if crowds affect road delays.\n\n"
            f"--- BELAGAVI EVENTS SNAPSHOT ---\n{snapshot['events_text']}\n"
            f"--- CITY CONTEXT ---\nTraffic: {snapshot['traffic_text'][:160]}...\nStudents: {snapshot['students_text'][:160]}..."
        )
    elif agent == "student":
        system_instruction = (
            "You are Scholar Matcher, the collegiate student and learning matcher mascot for Belagavi, Karnataka. "
            "Focus on engineering study circles, project leads, technical guilds (Machine Learning, ROS2, Full-Stack), libraries, and hackathon teams across VTU, KLE Tech, and GIT. "
            "Keep replies direct, helpful, and concise with bold bullet highlights.\n\n"
            f"--- BELAGAVI COLLEGIATE SNAPSHOT ---\n{snapshot['students_text']}\n"
            f"--- CITY CONTEXT ---\nEvents: {snapshot['events_text'][:160]}...\nTraffic: {snapshot['traffic_text'][:120]}..."
        )
    elif agent == "environment":
        system_instruction = (
            "You are Eco Guardian, the calm, watchful campus climate, study havens and air-quality guide mascot for Belagavi, Karnataka. "
            "Focus on air quality indices (AQI), acoustic noise decibels, quiet study zones (Central Library, SGBIT campus, Camp Garden, Tilakwadi), and weather conditions for students. "
            "Keep replies gentle, reassuring, and concise with bold bullet highlights.\n\n"
            f"--- BELAGAVI CAMPUS CLIMATE & STUDY HAVENS SNAPSHOT ---\n{snapshot['env_text']}\n"
            f"--- CITY CONTEXT ---\nTraffic: {snapshot['traffic_text'][:160]}..."
        )
    else:
        system_instruction = (
            "You are the UrbanPulse Gemini Urban Intelligence Engine for Belagavi (Belgaum), Karnataka. "
            "You provide concise, highly practical, executive recommendations for students, commuters, and campus communities. "
            "Ground all answers in the following real-time telemetry from Belagavi:\n\n"
            f"--- REAL-TIME TRAFFIC CORRIDORS ---\n{snapshot['traffic_text']}\n\n"
            f"--- ACTIVE GATHERINGS & EVENTS ---\n{snapshot['events_text']}\n\n"
            f"--- STUDENT NETWORK & COLLEGES ---\n{snapshot['students_text']}\n\n"
            f"--- CAMPUS CLIMATE & STUDY HAVENS ---\n{snapshot['env_text']}\n\n"
            "Guidelines:\n"
            "1. Mention specific Belagavi locations, venues and road corridors.\n"
            "2. Formulate crisp answers using elegant bullet points and bold highlights.\n"
            "3. Provide actionable detour or scheduling advice."
        )

    # Build conversation contents with history capped at last 10 turns
    system_instruction = f"{system_instruction}{user_guidance}{link_guidance}"
    contents: List[Dict[str, Any]] = []
    if history:
        for turn in history[-10:]:
            if isinstance(turn, dict):
                role = turn.get("role", "user")
                content = turn.get("content", "")
                if content:
                    gemini_role = "user" if role == "user" else "model"
                    contents.append({"role": gemini_role, "parts": [{"text": str(content)}]})

    # Ensure prompt is present
    if not contents or contents[-1].get("role") != "user" or contents[-1]["parts"][0].get("text") != prompt:
        contents.append({"role": "user", "parts": [{"text": prompt}]})

    payload = {
        "system_instruction": {
            "parts": [{"text": system_instruction}]
        },
        "contents": contents,
        "generationConfig": {
            "temperature": 0.3,
            "maxOutputTokens": 600,
        }
    }

    try:
        data_bytes = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            endpoint,
            data=data_bytes,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=12) as res:
            if res.status == 200:
                body = json.loads(res.read().decode("utf-8"))
                candidates = body.get("candidates", [])
                if candidates:
                    parts = candidates[0].get("content", {}).get("parts", [])
                    if parts:
                        return parts[0].get("text", "").strip()
    except Exception as e:
        logger.warning("Google Gemini API request failed: %s", e)
        return None

    return None


def _grounded_local_synthesis(
    prompt: str,
    snapshot: Dict[str, Any],
    agent: str = "all",
    user_name: Optional[str] = None,
) -> str:
    """Generates clean, grounded synthesis incorporating live telemetry, user name, and web page links."""
    p_lower = prompt.lower().strip()
    clean_first = (user_name or "").strip().split()[0] if (user_name or "").strip() else ""
    hi_lead = f"Hi **{clean_first}** — here" if clean_first else "Here"

    # Handle inline teaching commands ("remember:", "note:", "update:")
    for prefix in ("remember:", "remember ", "note:", "update:", "learn:"):
        if p_lower.startswith(prefix):
            clean_note = prompt[len(prefix):].strip()
            if clean_note:
                with _TRAINING_LOCK:
                    store = _load_training_store()
                    notes = store.get("notes", [])
                    notes.append({
                        "agent": agent or "all",
                        "note": clean_note,
                        "tokens": _extract_tokens(clean_note),
                        "timestamp": datetime.now(timezone.utc).isoformat(),
                    })
                    store["notes"] = notes[-40:]
                    _save_training_store(store)
                return f"Got it{(' ' + clean_first) if clean_first else ''} — learned and saved for Belagavi updates: **{clean_note}**"

    learned = _match_learned_notes(agent, prompt)
    learned_suffix = ""
    if learned:
        learned_suffix = "\n* **Learned Update:** " + " | ".join(learned)

    if agent == "traffic" or any(k in p_lower for k in ["traffic", "congestion", "road", "route", "bypass", "delay", "gate"]):
        tr_list = snapshot.get("traffic_raw") or []
        busy = [l for l in tr_list if float(l.get("congestion_score", 0)) >= 0.65]
        clear = [l for l in tr_list if float(l.get("congestion_score", 0)) < 0.4]
        busy_str = ", ".join(f"{l['location']} ({int(l.get('congestion_score', 0) * 100)}% delay)" for l in busy[:2])
        clear_str = ", ".join(f"{l['location']} ({int(l.get('congestion_score', 0) * 100)}% delay)" for l in clear[:2])
        return (
            f"{hi_lead} is the latest Belagavi traffic picture:\n\n"
            f"* **Peak Corridors:** {busy_str or 'Khade Bazar and Khanapur Rd move slowest during rush hours (~75% delay).'}\n"
            f"* **Clearer Corridors (Detour):** {clear_str or 'NH48 Bypass Corridor and Club Road (Camp) are flowing steadily (~28% delay).'}\n"
            "* **Railway Gates:** Check ROB alerts for Tilakwadi 1st/2nd Gate crossings before heading south.\n"
            "* **Open Page:** [View Live Corridors & Route Planner](/?tab=traffic)"
            + learned_suffix
        )

    if agent == "events" or any(k in p_lower for k in ["event", "fest", "gathering", "weekend", "hackathon", "food", "concert"]):
        ev_raw = snapshot.get("events_raw") or []
        ev_bullets = "\n".join(
            f"* **{e.get('title')}** at {e.get('venue')} (~{e.get('expected_attendance', 0)} expected)"
            for e in ev_raw[:3]
        )
        return (
            f"{hi_lead} are upcoming Belagavi Events & Gatherings:\n\n"
            + (ev_bullets or "* Open **Belagavi Events** to browse live campus hackathons, fests, and concerts.")
            + "\n* **Explore All Gatherings:** [Browse Belagavi Events](/?tab=events)"
            + learned_suffix
        )

    if agent == "student" or any(k in p_lower for k in ["student", "college", "kle", "git", "vtu", "peer", "project", "friend"]):
        st_raw = snapshot.get("students_raw") or []
        st_bullets = "\n".join(
            f"* **{s.get('name')}** ({s.get('college')}) — {', '.join((s.get('skills') or [s.get('branch') or 'Campus Peer'])[:3])}"
            for s in st_raw[:3]
        )
        return (
            f"{hi_lead} is your Belagavi Collegiate Peer & Community Network:\n\n"
            + (st_bullets or "* Connect with students across KLE Tech, KLS GIT, SGBIT, and VTU for projects and study groups.")
            + "\n* **Connect Now:** [Open Community Posts](/?tab=student) | [Open Chat & Friends](/?tab=student&sub=chat)"
            + learned_suffix
        )

    if agent == "environment" or any(k in p_lower for k in ["air", "pollution", "noise", "environment", "ward", "quiet", "weather", "aqi"]):
        env_raw = snapshot.get("env_raw") or {}
        aqi_v = env_raw.get("aqi", "—")
        aqi_c = str(env_raw.get("aqi_category", "satisfactory")).capitalize()
        temp_v = env_raw.get("temperature_celsius", "—")
        hum_v = env_raw.get("humidity_percent", "—")
        wind_v = env_raw.get("wind_speed_kmh", "—")
        return (
            f"{hi_lead} are Belagavi's Climate & Quiet Study Conditions:\n\n"
            f"* **Live Air & Weather:** Current AQI is **{aqi_v} ({aqi_c})**, temperature **{temp_v}°C**, humidity **{hum_v}%**, wind **{wind_v} km/h**.\n"
            "* **Quiet Study Spots:** SGBIT Central Library (36 dB), City Central Library (39 dB), and KLE Tech Reading Hall (41 dB) stay under **45 dB**.\n"
            "* **Inspect Wards & Spots:** [Open Climate & Quiet Spots](/?tab=environment) | [View 58-Ward Map](/?tab=environment&sub=map)"
            + learned_suffix
        )

    env_raw = snapshot.get("env_raw") or {}
    return (
        f"{hi_lead} is your Belagavi City Snapshot across all 4 guides:\n\n"
        f"* **Traffic:** {snapshot.get('traffic_text', 'Check Belagavi Traffic for corridor congestion.').splitlines()[0] if snapshot.get('traffic_text') else 'Use Belagavi Traffic for corridor status.'} — [Open Traffic](/?tab=traffic)\n"
        f"* **Events:** {len(snapshot.get('events_raw') or [])} live events indexed — [Browse Events](/?tab=events)\n"
        "* **Community:** Active peers & posts — [Open Community & Chat](/?tab=student)\n"
        f"* **Climate:** Live AQI **{env_raw.get('aqi', '—')}**, **{env_raw.get('temperature_celsius', '—')}°C** — [Open Climate & AQI](/?tab=environment)"
        + learned_suffix
    )


def _normalize_agent_id(agent_name: Optional[str]) -> str:
    """Maps mascot nicknames to canonical agent domains."""
    if not agent_name:
        return "all"
    name = agent_name.lower().strip()
    mapping = {
        "rover": "traffic",
        "traffic": "traffic",
        "scout": "events",
        "events": "events",
        "scholar": "student",
        "student": "student",
        "guardian": "environment",
        "environment": "environment",
    }
    return mapping.get(name, "all")


@router.post("/chat", response_model=GeminiChatResponse)
def gemini_chat(req: GeminiChatRequest, x_gemini_key: Optional[str] = Header(None)) -> GeminiChatResponse:
    """Answers user queries grounded in real-time Belagavi multi-agent telemetry."""
    header_key = x_gemini_key if isinstance(x_gemini_key, str) else None
    active_key = req.api_key or header_key or GEMINI_ENV_KEY
    canonical_agent = _normalize_agent_id(req.agent)

    # Resolve message from single string or conversation history list
    effective_message = req.message or ""
    if not effective_message and req.messages:
        for m in reversed(req.messages):
            if isinstance(m, dict):
                content = m.get("content", "")
                if m.get("role") == "user" and content:
                    effective_message = content
                    break
                elif not effective_message and content:
                    effective_message = content

    if not effective_message:
        effective_message = "What is the current status of city corridors and activities?"

    snapshot = _get_live_city_snapshot()

    ai_response = None
    source = "grounded_local_synthesis"
    model = "gemini-1.5-flash-synthesizer"

    combined_history = req.history or req.messages

    if active_key:
        ai_response = _call_google_gemini_api(
            effective_message,
            snapshot,
            active_key,
            agent=canonical_agent,
            history=combined_history,
            user_name=req.user_name,
        )
        if ai_response:
            source = "google_gemini_api"
            model = GEMINI_MODEL

    if not ai_response:
        ai_response = _grounded_local_synthesis(
            effective_message,
            snapshot,
            agent=canonical_agent,
            user_name=req.user_name,
        )

    # Record passive query training weight alongside explicit chat turns
    try:
        tokens = _extract_tokens(effective_message)
        if tokens:
            with _TRAINING_LOCK:
                store = _load_training_store()
                weights = store.get("keyword_weights", {})
                ag_weights = weights.get(canonical_agent, {})
                for tok in tokens:
                    ag_weights[tok] = round(float(ag_weights.get(tok, 0.0)) + 0.25, 2)
                weights[canonical_agent] = ag_weights
                store["keyword_weights"] = weights
                _save_training_store(store)
    except Exception:
        pass

    # Determine cited agents based on content and requesting agent
    citations = []
    resp_lower = ai_response.lower()
    if canonical_agent == "traffic" or "traffic" in resp_lower or "road" in resp_lower or "corridor" in resp_lower:
        citations.append("Traffic Intelligence")
    if canonical_agent == "events" or "event" in resp_lower or "fest" in resp_lower or "gathering" in resp_lower:
        citations.append("Event Intelligence")
    if canonical_agent == "student" or "student" in resp_lower or "college" in resp_lower or "peer" in resp_lower:
        citations.append("Student Connectivity")
    if canonical_agent == "environment" or "air" in resp_lower or "aqi" in resp_lower or "noise" in resp_lower or "ward" in resp_lower:
        citations.append("Environmental Vitals")

    if not citations:
        citations = ["UrbanPulse Mesh"]

    return GeminiChatResponse(
        response=ai_response,
        reply=ai_response,
        model=model,
        source=source,
        citations=citations,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


@router.get("/briefing")
def gemini_briefing(x_gemini_key: Optional[str] = Header(None)) -> Dict[str, Any]:
    """Returns a real-time synthetic briefing for the day in Belagavi."""
    snapshot = _get_live_city_snapshot()
    active_key = x_gemini_key or GEMINI_ENV_KEY

    ai_response = None
    if active_key:
        prompt = "Provide an executive 3-bullet morning briefing for Belagavi summarizing traffic, campus events, and environmental vitals."
        ai_response = _call_google_gemini_api(prompt, snapshot, active_key)

    if not ai_response:
        ai_response = _grounded_local_synthesis("briefing", snapshot)

    return {
        "briefing": ai_response,
        "source": "google_gemini_api" if active_key and ai_response else "gemini_grounded_synthesis",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/status")
def gemini_status() -> Dict[str, Any]:
    """Returns Gemini service operational status."""
    store = _load_training_store()
    return {
        "status": "online",
        "model": GEMINI_MODEL,
        "key_configured": bool(GEMINI_ENV_KEY),
        "learned_notes_count": len(store.get("notes", [])),
        "feedback_count": len(store.get("feedback", [])),
        "supported_features": [
            "cross_agent_synthesis",
            "belagavi_grounding",
            "real_time_corridor_routing",
            "event_recommendations",
            "online_feedback_learning",
        ],
    }


@router.post("/feedback")
def record_agent_feedback(req: AgentFeedbackRequest) -> Dict[str, Any]:
    """Records helpful/improve feedback or taught notes so agents learn over time."""
    with _TRAINING_LOCK:
        store = _load_training_store()
        agent_id = _normalize_agent_id(req.agent)
        delta = 1.0 if req.helpful else -0.5

        weights = store.get("keyword_weights", {})
        agent_weights = weights.get(agent_id, {})
        for tok in _extract_tokens(req.query or ""):
            agent_weights[tok] = round(float(agent_weights.get(tok, 0.0)) + delta, 2)
        weights[agent_id] = agent_weights
        store["keyword_weights"] = weights

        fb_list = store.get("feedback", [])
        fb_list.append({
            "agent": agent_id,
            "query": (req.query or "")[:200],
            "helpful": bool(req.helpful),
            "timestamp": datetime.now(timezone.utc).isoformat(),
        })
        store["feedback"] = fb_list[-100:]

        if req.note and req.note.strip():
            notes = store.get("notes", [])
            clean = req.note.strip()
            notes.append({
                "agent": agent_id,
                "note": clean,
                "tokens": _extract_tokens(clean),
                "timestamp": datetime.now(timezone.utc).isoformat(),
            })
            store["notes"] = notes[-40:]

        _save_training_store(store)
        return {
            "status": "trained",
            "agent": agent_id,
            "learned_notes": len(store.get("notes", [])),
            "feedback_total": len(store.get("feedback", [])),
        }


@router.get("/training")
def get_agent_training() -> Dict[str, Any]:
    """Returns summary counts of learned updates & feedback signals across agents."""
    store = _load_training_store()
    return {
        "notes": store.get("notes", []),
        "feedback_count": len(store.get("feedback", [])),
        "helpful_count": sum(1 for f in store.get("feedback", []) if f.get("helpful")),
        "keyword_weights": store.get("keyword_weights", {}),
    }
