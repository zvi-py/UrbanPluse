"""
backend/routers/community.py
Additive shared community & real-time multi-user sync router.
Mounted under both /community and /api/community in backend/main.py.

Provides thread-safe, file-backed persistence for shared Belagavi community state
(profiles, follows, posts, comments, likes, hub events, submissions, reports,
chat rooms, room messages, DM threads/messages, notifications, and active presence)
so multiple users across browsers/devices can interact simultaneously.
"""
from __future__ import annotations

import asyncio
import json
import os
import threading
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Set

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field

router = APIRouter()

_LOCK = threading.RLock()
_WS_CLIENTS: Set[WebSocket] = set()
_WS_LOOP: Optional[asyncio.AbstractEventLoop] = None
_DEFAULT_DB_PATH = Path(__file__).resolve().parents[2] / "data" / "community_state.json"
PRESENCE_TTL_SECONDS = 45.0

_SHARED_LIST_KEYS = (
    "profiles",
    "follows",
    "posts",
    "comments",
    "likes",
    "events",
    "eventSubmissions",
    "reports",
    "rooms",
    "roomMessages",
    "dmThreads",
    "dmMessages",
    "notifications",
)


def _get_db_path() -> Path:
    override = os.getenv("URBANPULSE_COMMUNITY_DB")
    if override:
        return Path(override)
    return _DEFAULT_DB_PATH


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _empty_state() -> Dict[str, Any]:
    return {
        "profiles": [],
        "follows": [],
        "posts": [],
        "comments": [],
        "likes": [],
        "events": [],
        "eventSubmissions": [],
        "reports": [],
        "rooms": [],
        "roomMessages": [],
        "dmThreads": [],
        "dmMessages": [],
        "notifications": [],
        "postRateLimits": {},
    }


def _load_db() -> Dict[str, Any]:
    path = _get_db_path()
    if path.exists():
        try:
            with open(path, "r", encoding="utf-8") as fh:
                raw = json.load(fh)
            if isinstance(raw, dict) and isinstance(raw.get("state"), dict):
                raw.setdefault("version", 1)
                raw.setdefault("presence", {})
                state = raw["state"]
                for key in _SHARED_LIST_KEYS:
                    if not isinstance(state.get(key), list):
                        state[key] = []
                if not isinstance(state.get("postRateLimits"), dict):
                    state["postRateLimits"] = {}
                return raw
        except Exception:
            pass
    return {
        "version": 0,
        "updated_at": _now_iso(),
        "state": _empty_state(),
        "presence": {},
    }


def _save_db(db: Dict[str, Any]) -> None:
    path = _get_db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_suffix(f".tmp.{os.getpid()}.{threading.get_ident()}")
    with open(tmp_path, "w", encoding="utf-8") as fh:
        json.dump(db, fh, ensure_ascii=False)
    os.replace(tmp_path, path)


def _active_online_users(presence: Dict[str, float]) -> List[str]:
    now = time.time()
    stale = [u for u, ts in presence.items() if (now - float(ts or 0)) > PRESENCE_TTL_SECONDS]
    for u in stale:
        presence.pop(u, None)
    return sorted(presence.keys())


async def _broadcast_ws_payload(payload: Dict[str, Any], exclude: Optional[WebSocket] = None) -> None:
    if not _WS_CLIENTS:
        return
    msg_text = json.dumps(payload, ensure_ascii=False)
    dead: List[WebSocket] = []
    for ws in list(_WS_CLIENTS):
        if ws is exclude:
            continue
        try:
            await ws.send_text(msg_text)
        except Exception:
            dead.append(ws)
    for ws in dead:
        _WS_CLIENTS.discard(ws)


def _schedule_ws_broadcast(payload: Dict[str, Any]) -> None:
    if _WS_LOOP is None or not _WS_CLIENTS:
        return
    try:
        if not _WS_LOOP.is_closed():
            _WS_LOOP.call_soon_threadsafe(lambda p=payload: _WS_LOOP.create_task(_broadcast_ws_payload(p)))
    except Exception:
        pass


def _append_notification(state: Dict[str, Any], notif: Dict[str, Any]) -> None:
    notifs = state.setdefault("notifications", [])
    if notif.get("id") and any(n.get("id") == notif["id"] for n in notifs):
        return
    notifs.insert(0, notif)
    if len(notifs) > 250:
        del notifs[250:]


def _apply_mutation(state: Dict[str, Any], op: str, actor: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    """Applies one atomic domain operation to the shared state dict."""
    now_iso = _now_iso()

    if op == "create_profile":
        profile = dict(payload.get("profile") or {})
        uname = str(profile.get("username") or "").strip().lower()
        if not uname:
            return {"ok": False, "error": "Missing username"}
        profiles = state.setdefault("profiles", [])
        if any(str(p.get("username", "")).lower() == uname for p in profiles):
            return {"ok": False, "error": f"@{uname} is already taken."}
        profile["username"] = uname
        profiles.append(profile)
        return {"ok": True, "profile": profile}

    if op == "update_profile":
        uname = str(payload.get("username") or actor).strip().lower()
        patch = dict(payload.get("patch") or {})
        profiles = state.setdefault("profiles", [])
        for idx, p in enumerate(profiles):
            if str(p.get("username", "")).lower() == uname:
                updated = {**p, **patch, "username": p["username"]}
                profiles[idx] = updated
                return {"ok": True, "profile": updated}
        return {"ok": False, "error": "Profile not found"}

    if op == "toggle_follow":
        target = str(payload.get("target") or "").strip().lower()
        if not actor or not target or actor == target:
            return {"ok": False, "error": "Invalid follow target"}
        follows = state.setdefault("follows", [])
        idx = next(
            (i for i, f in enumerate(follows) if f.get("follower") == actor and f.get("following") == target),
            -1,
        )
        if idx >= 0:
            follows.pop(idx)
            now_following = False
        else:
            follows.append({"follower": actor, "following": target})
            now_following = True
            notif = payload.get("notification")
            if isinstance(notif, dict):
                _append_notification(state, notif)
        return {"ok": True, "following": now_following}

    if op == "create_post":
        post = dict(payload.get("post") or {})
        if not post.get("id"):
            return {"ok": False, "error": "Missing post id"}
        posts = state.setdefault("posts", [])
        if not any(p.get("id") == post["id"] for p in posts):
            posts.insert(0, post)
        rates = state.setdefault("postRateLimits", {})
        day_key = f"{actor}_{now_iso[:10]}"
        rates[day_key] = int(rates.get(day_key, 0)) + 1
        return {"ok": True, "post": post}

    if op == "update_post":
        post_id = payload.get("postId")
        patch = dict(payload.get("patch") or {})
        posts = state.setdefault("posts", [])
        for idx, p in enumerate(posts):
            if p.get("id") == post_id and (not actor or p.get("author_username") == actor):
                updated = {**p, **patch, "id": p["id"], "author_username": p["author_username"]}
                posts[idx] = updated
                return {"ok": True, "post": updated}
        return {"ok": False, "error": "Post not found"}

    if op == "toggle_like":
        post_id = payload.get("postId")
        if not actor or not post_id:
            return {"ok": False, "error": "Missing actor or postId"}
        likes = state.setdefault("likes", [])
        idx = next(
            (i for i, lk in enumerate(likes) if lk.get("post_id") == post_id and lk.get("username") == actor),
            -1,
        )
        if idx >= 0:
            likes.pop(idx)
            liked = False
        else:
            likes.append({"post_id": post_id, "username": actor})
            liked = True
        return {"ok": True, "liked": liked}

    if op == "add_comment":
        comment = dict(payload.get("comment") or {})
        if not comment.get("id") or not comment.get("post_id"):
            return {"ok": False, "error": "Invalid comment"}
        comments = state.setdefault("comments", [])
        if not any(c.get("id") == comment["id"] for c in comments):
            comments.append(comment)
        notif = payload.get("notification")
        if isinstance(notif, dict):
            _append_notification(state, notif)
        return {"ok": True, "comment": comment}

    if op == "toggle_interested_event":
        event_id = payload.get("eventId")
        events = state.setdefault("events", [])
        for ev in events:
            if ev.get("id") == event_id:
                users = list(ev.get("interested_users") or [])
                if actor in users:
                    ev["interested_users"] = [u for u in users if u != actor]
                    return {"ok": True, "interested": False}
                users.append(actor)
                ev["interested_users"] = users
                return {"ok": True, "interested": True}
        return {"ok": False, "error": "Event not found"}

    if op == "submit_event":
        sub = dict(payload.get("submission") or {})
        if not sub.get("id"):
            return {"ok": False, "error": "Missing submission id"}
        subs = state.setdefault("eventSubmissions", [])
        if not any(s.get("id") == sub["id"] for s in subs):
            subs.insert(0, sub)
        return {"ok": True, "submission": sub}

    if op == "review_submission":
        sub_id = payload.get("subId")
        decision = payload.get("decision")
        approved_event = payload.get("approvedEvent")
        subs = state.setdefault("eventSubmissions", [])
        for idx, s in enumerate(subs):
            if s.get("id") == sub_id:
                subs[idx] = {
                    **s,
                    "status": "approved" if decision == "approved" else "rejected",
                    "reviewed_by": actor,
                    "reviewed_at": now_iso,
                }
                if decision == "approved" and isinstance(approved_event, dict):
                    events = state.setdefault("events", [])
                    if not any(e.get("id") == approved_event.get("id") for e in events):
                        events.append(approved_event)
                notif = payload.get("notification")
                if isinstance(notif, dict):
                    _append_notification(state, notif)
                return {"ok": True, "submission": subs[idx]}
        return {"ok": False, "error": "Submission not found"}

    if op == "create_report":
        rep = dict(payload.get("report") or {})
        if not rep.get("id"):
            return {"ok": False, "error": "Missing report id"}
        reps = state.setdefault("reports", [])
        if not any(r.get("id") == rep["id"] for r in reps):
            reps.insert(0, rep)
        return {"ok": True, "report": rep}

    if op == "resolve_report":
        report_id = payload.get("reportId")
        reps = state.setdefault("reports", [])
        for r in reps:
            if r.get("id") == report_id:
                r["status"] = "resolved"
                r["resolved_by"] = actor
                return {"ok": True, "report": r}
        return {"ok": False, "error": "Report not found"}

    if op == "send_room_message":
        msg = dict(payload.get("message") or {})
        if not msg.get("id") or not msg.get("room_id"):
            return {"ok": False, "error": "Invalid room message"}
        msgs = state.setdefault("roomMessages", [])
        if not any(m.get("id") == msg["id"] for m in msgs):
            msgs.append(msg)
        for notif in payload.get("notifications") or []:
            if isinstance(notif, dict):
                _append_notification(state, notif)
        return {"ok": True, "message": msg}

    if op == "toggle_reaction":
        msg_id = payload.get("msgId")
        emoji = str(payload.get("emoji") or "")
        if not actor or not msg_id or not emoji:
            return {"ok": False, "error": "Invalid reaction"}
        msgs = state.setdefault("roomMessages", [])
        for m in msgs:
            if m.get("id") == msg_id:
                reactions = dict(m.get("reactions") or {})
                users = list(reactions.get(emoji) or [])
                if actor in users:
                    next_users = [u for u in users if u != actor]
                    if next_users:
                        reactions[emoji] = next_users
                    else:
                        reactions.pop(emoji, None)
                else:
                    users.append(actor)
                    reactions[emoji] = users
                m["reactions"] = reactions
                return {"ok": True, "reactions": reactions}
        return {"ok": False, "error": "Room message not found"}

    if op == "open_dm_thread":
        thread = dict(payload.get("thread") or {})
        participants = sorted(str(u).strip().lower() for u in (thread.get("participants") or []) if u)
        if len(participants) != 2:
            return {"ok": False, "error": "Invalid DM participants"}
        threads = state.setdefault("dmThreads", [])
        existing = next(
            (t for t in threads if sorted(t.get("participants") or []) == participants),
            None,
        )
        if existing:
            return {"ok": True, "thread": existing}
        thread["participants"] = participants
        threads.insert(0, thread)
        return {"ok": True, "thread": thread}

    if op == "send_dm_message":
        msg = dict(payload.get("message") or {})
        thread_info = dict(payload.get("thread") or {})
        if not msg.get("id") or not msg.get("thread_id"):
            return {"ok": False, "error": "Invalid DM message"}
        threads = state.setdefault("dmThreads", [])
        participants = sorted(
            str(u).strip().lower()
            for u in (thread_info.get("participants") or [msg.get("sender_username"), msg.get("recipient_username")])
            if u
        )
        t_idx = next(
            (i for i, t in enumerate(threads) if t.get("id") == msg["thread_id"] or sorted(t.get("participants") or []) == participants),
            -1,
        )
        if t_idx >= 0:
            threads[t_idx]["last_message"] = msg.get("body", "")
            threads[t_idx]["last_message_at"] = msg.get("created_at", now_iso)
            msg["thread_id"] = threads[t_idx]["id"]
        else:
            threads.insert(
                0,
                {
                    "id": msg["thread_id"],
                    "participants": participants,
                    "last_message": msg.get("body", ""),
                    "last_message_at": msg.get("created_at", now_iso),
                },
            )
        dm_msgs = state.setdefault("dmMessages", [])
        if not any(m.get("id") == msg["id"] for m in dm_msgs):
            dm_msgs.append(msg)
        notif = payload.get("notification")
        if isinstance(notif, dict):
            _append_notification(state, notif)
        return {"ok": True, "message": msg}

    if op == "mark_dm_read":
        thread_id = payload.get("threadId")
        changed = False
        for m in state.setdefault("dmMessages", []):
            if m.get("thread_id") == thread_id and m.get("recipient_username") == actor and not m.get("read"):
                m["read"] = True
                changed = True
        return {"ok": True, "changed": changed}

    if op == "add_notification":
        notif = dict(payload.get("notification") or {})
        if not notif.get("id"):
            return {"ok": False, "error": "Missing notification id"}
        _append_notification(state, notif)
        return {"ok": True, "notification": notif}

    if op == "mark_notification_read":
        notif_id = payload.get("notifId")
        for n in state.setdefault("notifications", []):
            if n.get("id") == notif_id:
                n["read"] = True
                return {"ok": True}
        return {"ok": True}

    if op == "mark_all_notifications_read":
        for n in state.setdefault("notifications", []):
            if not actor or n.get("recipient_username") == actor:
                n["read"] = True
        return {"ok": True}

    return {"ok": False, "error": f"Unknown operation: {op}"}


class SeedRequest(BaseModel):
    state: Dict[str, Any]


class MutateRequest(BaseModel):
    op: str = Field(..., min_length=1, max_length=64)
    actor: str = Field(default="", max_length=64)
    payload: Dict[str, Any] = Field(default_factory=dict)


class PresenceRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=64)


@router.get("/state")
def get_community_state(since_version: Optional[int] = None) -> Dict[str, Any]:
    """
    Returns current shared community state & version.
    When `since_version` matches server version, returns `unchanged: True` cleanly.
    """
    with _LOCK:
        db = _load_db()
        online = _active_online_users(db.setdefault("presence", {}))
        version = int(db.get("version", 0))
        if since_version is not None and since_version == version and version > 0:
            return {
                "ok": True,
                "version": version,
                "unchanged": True,
                "online_users": online,
                "updated_at": db.get("updated_at"),
            }
        return {
            "ok": True,
            "version": version,
            "unchanged": False,
            "online_users": online,
            "updated_at": db.get("updated_at"),
            "state": db.get("state", _empty_state()),
        }


@router.post("/seed")
def seed_community_state(req: SeedRequest) -> Dict[str, Any]:
    """Initializes shared community state ONLY if the server store is still empty (version == 0)."""
    with _LOCK:
        db = _load_db()
        if int(db.get("version", 0)) == 0:
            state = _empty_state()
            for key in _SHARED_LIST_KEYS:
                if isinstance(req.state.get(key), list):
                    state[key] = req.state[key]
            if isinstance(req.state.get("postRateLimits"), dict):
                state["postRateLimits"] = req.state["postRateLimits"]
            db["state"] = state
            db["version"] = 1
            db["updated_at"] = _now_iso()
            _save_db(db)
        online = _active_online_users(db.setdefault("presence", {}))
        _schedule_ws_broadcast({
            "type": "sync",
            "version": int(db.get("version", 1)),
            "online_users": online,
            "state": db["state"],
        })
        return {
            "ok": True,
            "version": int(db.get("version", 1)),
            "online_users": online,
            "state": db["state"],
        }


@router.post("/mutate")
def mutate_community_state(req: MutateRequest) -> Dict[str, Any]:
    """Applies an atomic mutation to shared state, increments version, and returns result + latest version."""
    with _LOCK:
        db = _load_db()
        actor = req.actor.strip().lower()
        if actor:
            db.setdefault("presence", {})[actor] = time.time()
        res = _apply_mutation(db.setdefault("state", _empty_state()), req.op, actor, req.payload)
        if not res.get("ok"):
            return {**res, "version": int(db.get("version", 0))}
        db["version"] = int(db.get("version", 0)) + 1
        db["updated_at"] = _now_iso()
        _save_db(db)
        online = _active_online_users(db["presence"])
        _schedule_ws_broadcast({
            "type": "sync",
            "version": db["version"],
            "online_users": online,
            "state": db["state"],
        })
        return {
            **res,
            "version": db["version"],
            "online_users": online,
            "state": db["state"],
        }


@router.post("/presence")
def heartbeat_presence(req: PresenceRequest) -> Dict[str, Any]:
    """Registers active browser session presence for real-time online peer count."""
    with _LOCK:
        db = _load_db()
        uname = req.username.strip().lower()
        presence = db.setdefault("presence", {})
        if uname:
            presence[uname] = time.time()
        online = _active_online_users(presence)
        _save_db(db)
        _schedule_ws_broadcast({
            "type": "sync",
            "version": int(db.get("version", 0)),
            "online_users": online,
            "state": db.get("state", _empty_state()),
        })
        return {"ok": True, "online_users": online, "version": int(db.get("version", 0))}


@router.post("/offline")
def sign_off_presence(req: PresenceRequest) -> Dict[str, Any]:
    """Removes logged-out session from online presence immediately."""
    with _LOCK:
        db = _load_db()
        uname = req.username.strip().lower()
        presence = db.setdefault("presence", {})
        if uname:
            presence.pop(uname, None)
        online = _active_online_users(presence)
        _save_db(db)
        _schedule_ws_broadcast({
            "type": "sync",
            "version": int(db.get("version", 0)),
            "online_users": online,
            "state": db.get("state", _empty_state()),
        })
        return {"ok": True, "online_users": online, "version": int(db.get("version", 0))}


@router.websocket("/ws")
async def community_websocket(websocket: WebSocket) -> None:
    """Real-time WebSocket stream for instant multi-user messages, presence, and typing."""
    global _WS_LOOP
    _WS_LOOP = asyncio.get_running_loop()
    await websocket.accept()
    _WS_CLIENTS.add(websocket)
    connected_username = ""

    try:
        with _LOCK:
            db = _load_db()
            online = _active_online_users(db.setdefault("presence", {}))
            initial_payload = {
                "type": "sync",
                "version": int(db.get("version", 0)),
                "online_users": online,
                "state": db.get("state", _empty_state()),
            }
        await websocket.send_text(json.dumps(initial_payload, ensure_ascii=False))

        while True:
            raw_text = await websocket.receive_text()
            try:
                msg = json.loads(raw_text)
            except Exception:
                continue
            if not isinstance(msg, dict):
                continue

            mtype = msg.get("type")
            uname = str(msg.get("username") or "").strip().lower()

            if mtype == "presence" and uname:
                connected_username = uname
                with _LOCK:
                    db = _load_db()
                    presence = db.setdefault("presence", {})
                    presence[uname] = time.time()
                    online = _active_online_users(presence)
                    _save_db(db)
                    sync_pkt = {
                        "type": "sync",
                        "version": int(db.get("version", 0)),
                        "online_users": online,
                        "state": db.get("state", _empty_state()),
                    }
                await _broadcast_ws_payload(sync_pkt)

            elif mtype == "typing" and uname:
                await _broadcast_ws_payload(
                    {
                        "type": "typing",
                        "username": uname,
                        "channelId": msg.get("channelId"),
                        "threadId": msg.get("threadId"),
                        "at": time.time(),
                    },
                    exclude=websocket,
                )
    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        _WS_CLIENTS.discard(websocket)
        if connected_username:
            with _LOCK:
                db = _load_db()
                presence = db.setdefault("presence", {})
                presence.pop(connected_username, None)
                online = _active_online_users(presence)
                _save_db(db)
                off_pkt = {
                    "type": "sync",
                    "version": int(db.get("version", 0)),
                    "online_users": online,
                    "state": db.get("state", _empty_state()),
                }
            await _broadcast_ws_payload(off_pkt)
