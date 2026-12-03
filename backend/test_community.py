"""
backend/test_community.py
Tests additive multi-user community sync router mounted under /community and /api/community.
"""
import pytest
from fastapi.testclient import TestClient

from backend.main import app


@pytest.fixture()
def isolated_client(tmp_path, monkeypatch):
    db_file = tmp_path / "community_state.json"
    monkeypatch.setenv("URBANPULSE_COMMUNITY_DB", str(db_file))
    return TestClient(app)


def test_seed_only_initializes_once_and_returns_state(isolated_client):
    r0 = isolated_client.get("/api/community/state")
    assert r0.status_code == 200
    assert r0.json()["version"] == 0

    seed_payload = {
        "state": {
            "profiles": [
                {"username": "aarav_k", "name": "Aarav Kulkarni", "role": "student"},
                {"username": "zaveriya_m", "name": "Zaveriya Mulla", "role": "admin"},
            ],
            "posts": [{"id": "post-1", "author_username": "aarav_k", "title": "Need ML partner"}],
            "rooms": [{"id": "general", "name": "General Belagavi"}],
        }
    }
    r1 = isolated_client.post("/api/community/seed", json=seed_payload)
    assert r1.status_code == 200
    assert r1.json()["version"] == 1
    assert len(r1.json()["state"]["profiles"]) == 2

    # Second seed attempt from another user must NOT overwrite existing state
    r2 = isolated_client.post(
        "/community/seed",
        json={"state": {"profiles": [{"username": "other", "name": "Other"}]}},
    )
    assert r2.status_code == 200
    assert r2.json()["version"] == 1
    assert len(r2.json()["state"]["profiles"]) == 2


def test_multi_user_concurrent_mutations_and_dm_flow(isolated_client):
    isolated_client.post(
        "/api/community/seed",
        json={
            "state": {
                "profiles": [
                    {"username": "u1", "name": "User One", "role": "student"},
                    {"username": "u2", "name": "User Two", "role": "student"},
                    {"username": "u3", "name": "User Three", "role": "student"},
                ],
                "rooms": [{"id": "general", "name": "General"}],
            }
        },
    )

    # User 4 joins dynamically via create_profile
    c_u4 = isolated_client.post(
        "/api/community/mutate",
        json={
            "op": "create_profile",
            "actor": "u4",
            "payload": {"profile": {"username": "u4", "name": "User Four", "role": "student"}},
        },
    )
    assert c_u4.status_code == 200
    assert c_u4.json()["ok"] is True

    # User 1 creates post, User 2 likes & comments, User 3 messages in room, User 4 DMs User 1
    p1 = isolated_client.post(
        "/api/community/mutate",
        json={
            "op": "create_post",
            "actor": "u1",
            "payload": {"post": {"id": "p-live-1", "author_username": "u1", "title": "Hackathon at GIT"}},
        },
    )
    assert p1.json()["ok"] is True

    l2 = isolated_client.post(
        "/api/community/mutate",
        json={"op": "toggle_like", "actor": "u2", "payload": {"postId": "p-live-1"}},
    )
    assert l2.json()["liked"] is True

    c2 = isolated_client.post(
        "/api/community/mutate",
        json={
            "op": "add_comment",
            "actor": "u2",
            "payload": {
                "comment": {"id": "c-1", "post_id": "p-live-1", "author_username": "u2", "body": "Count me in!"}
            },
        },
    )
    assert c2.json()["ok"] is True

    rm3 = isolated_client.post(
        "/api/community/mutate",
        json={
            "op": "send_room_message",
            "actor": "u3",
            "payload": {
                "message": {"id": "rm-1", "room_id": "general", "author_username": "u3", "body": "Hello @u1!"}
            },
        },
    )
    assert rm3.json()["ok"] is True

    dm4 = isolated_client.post(
        "/api/community/mutate",
        json={
            "op": "send_dm_message",
            "actor": "u4",
            "payload": {
                "thread": {"id": "dm-u1-u4", "participants": ["u1", "u4"]},
                "message": {
                    "id": "dmm-1",
                    "thread_id": "dm-u1-u4",
                    "sender_username": "u4",
                    "recipient_username": "u1",
                    "body": "Hey u1, got an extra ticket?",
                    "read": False,
                },
            },
        },
    )
    assert dm4.json()["ok"] is True

    # Poll full state: all 4 users' actions coexist cleanly
    final = isolated_client.get("/api/community/state").json()
    state = final["state"]
    assert {p["username"] for p in state["profiles"]} == {"u1", "u2", "u3", "u4"}
    assert any(p["id"] == "p-live-1" for p in state["posts"])
    assert any(lk["username"] == "u2" and lk["post_id"] == "p-live-1" for lk in state["likes"])
    assert any(c["id"] == "c-1" for c in state["comments"])
    assert any(m["id"] == "rm-1" for m in state["roomMessages"])
    assert any(m["id"] == "dmm-1" for m in state["dmMessages"])
    assert set(final["online_users"]) == {"u1", "u2", "u3", "u4"}

    # Since-version optimization returns unchanged=True
    v = final["version"]
    poll_same = isolated_client.get(f"/api/community/state?since_version={v}").json()
    assert poll_same["unchanged"] is True
