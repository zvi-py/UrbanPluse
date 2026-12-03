"""
backend/test_gemini.py
Unit tests for Gemini AI Urban Intelligence synthesis router.
"""
from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)


def test_gemini_status():
    res = client.get("/gemini/status")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "online"
    assert "model" in data
    assert "cross_agent_synthesis" in data["supported_features"]


def test_gemini_briefing():
    res = client.get("/gemini/briefing")
    assert res.status_code == 200
    data = res.json()
    assert "briefing" in data
    assert len(data["briefing"]) > 50
    assert "Belagavi" in data["briefing"] or "transit" in data["briefing"].lower()


def test_gemini_chat_traffic_query():
    res = client.post("/gemini/chat", json={"message": "What is the traffic congestion like near Market Area and what is the detour?"})
    assert res.status_code == 200
    data = res.json()
    assert "response" in data
    assert "Traffic Intelligence" in data["citations"]
    assert "Khade Bazar" in data["response"] or "NH48" in data["response"] or "delay" in data["response"].lower()


def test_gemini_chat_events_query():
    res = client.post("/gemini/chat", json={"message": "What campus fests and gatherings are happening this weekend?"})
    assert res.status_code == 200
    data = res.json()
    assert "Event Intelligence" in data["citations"]
    assert "KLE" in data["response"] or "Festival" in data["response"] or "Hackathon" in data["response"]


def test_gemini_chat_student_query():
    res = client.post("/gemini/chat", json={"message": "Find study partners for machine learning", "agent": "student"})
    assert res.status_code == 200
    data = res.json()
    assert "Student Connectivity" in data["citations"]
    assert "KLE Tech" in data["response"] or "GIT" in data["response"] or "Peer" in data["response"]


def test_gemini_chat_environment_query():
    res = client.post("/gemini/chat", json={"message": "What is the air quality and quietest study ward?", "agent": "environment"})
    assert res.status_code == 200
    data = res.json()
    assert "Environmental Vitals" in data["citations"]
    assert "AQI" in data["response"] or "Ward" in data["response"] or "Camp Area" in data["response"]


def test_gemini_chat_persona_traffic_no_key():
    """Verify persona-specific fallback for Traffic Rover."""
    res = client.post("/gemini/chat", json={"message": "Current corridor delays", "agent": "traffic"})
    assert res.status_code == 200
    data = res.json()
    assert data["source"] == "grounded_local_synthesis"
    assert "Traffic Intelligence" in data["citations"]
    assert "Traffic" in data["response"] or "Corridor" in data["response"]


def test_gemini_chat_persona_events_no_key():
    """Verify persona-specific fallback for Gathering Scout."""
    res = client.post("/gemini/chat", json={"message": "Any cultural events today?", "agent": "events"})
    assert res.status_code == 200
    data = res.json()
    assert data["source"] == "grounded_local_synthesis"
    assert "Event Intelligence" in data["citations"]
    assert "Gathering" in data["response"] or "Festival" in data["response"]


def test_gemini_chat_persona_student_no_key():
    """Verify persona-specific fallback for Scholar Matcher."""
    res = client.post("/gemini/chat", json={"message": "Robotics guilds and project leads", "agent": "student"})
    assert res.status_code == 200
    data = res.json()
    assert data["source"] == "grounded_local_synthesis"
    assert "Student Connectivity" in data["citations"]
    assert "Guild" in data["response"] or "Collegiate" in data["response"]


def test_gemini_chat_persona_environment_no_key():
    """Verify persona-specific fallback for Eco Guardian."""
    res = client.post("/gemini/chat", json={"message": "Quiet study zones in Belagavi", "agent": "environment"})
    assert res.status_code == 200
    data = res.json()
    assert data["source"] == "grounded_local_synthesis"
    assert "Environmental Vitals" in data["citations"]
    assert "AQI" in data["response"] or "Noise" in data["response"] or "Ward" in data["response"]


def test_gemini_chat_with_history():
    """Verify conversation history handling and reply field."""
    res = client.post(
        "/gemini/chat",
        json={
            "agent": "traffic",
            "message": "What about Khanapur Road?",
            "history": [
                {"role": "user", "content": "Hi Rover"},
                {"role": "assistant", "content": "Eyes on the road! Ask me about routes."},
            ],
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert "response" in data
    assert "reply" in data
    assert data["response"] == data["reply"]


def test_gemini_agent_training_note_and_feedback(tmp_path, monkeypatch):
    """Verify inline teaching ('Remember: ...') and feedback recording train agent memory."""
    import backend.gemini as gem_mod
    train_file = tmp_path / "agent_training.json"
    monkeypatch.setattr(gem_mod, "_TRAINING_PATH", train_file)

    teach_res = client.post(
        "/gemini/chat",
        json={"agent": "traffic", "message": "Remember: Tilakwadi 2nd gate is clear after 7pm"},
    )
    assert teach_res.status_code == 200
    assert "Tilakwadi 2nd gate" in teach_res.json()["response"]

    fb_res = client.post(
        "/gemini/feedback",
        json={"agent": "traffic", "query": "Tilakwadi gate status", "helpful": True},
    )
    assert fb_res.status_code == 200
    assert fb_res.json()["status"] == "trained"
    assert fb_res.json()["learned_notes"] == 1

    ask_res = client.post(
        "/gemini/chat",
        json={"agent": "traffic", "message": "Any update on Tilakwadi gate?"},
    )
    assert ask_res.status_code == 200
    assert "Tilakwadi 2nd gate is clear after 7pm" in ask_res.json()["response"]



