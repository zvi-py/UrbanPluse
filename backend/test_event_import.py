"""
Tests for POST /api/events/import-link (and /events/import-link) SSRF protection & OG extraction.
"""
from unittest.mock import MagicMock, patch
from fastapi.testclient import TestClient

from backend.main import app

client = TestClient(app)


def test_import_link_rejects_non_http_schemes():
    for bad_url in ["file:///etc/passwd", "ftp://example.com/a", "javascript:alert(1)"]:
        res = client.post("/api/events/import-link", json={"url": bad_url})
        assert res.status_code == 200
        body = res.json()
        assert body["ok"] is False
        assert body["fallback"] is True
        assert body["blocked"] is True


def test_import_link_blocks_ssrf_private_and_loopback_ips():
    for bad_url in [
        "http://127.0.0.1:8000/health",
        "http://localhost:8000/overview",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.0.0.1/admin",
        "http://192.168.1.1/",
    ]:
        res = client.post("/api/events/import-link", json={"url": bad_url})
        assert res.status_code == 200
        body = res.json()
        assert body["ok"] is False
        assert body["blocked"] is True


def test_import_link_extracts_open_graph_tags():
    html = b"""
    <html>
      <head>
        <meta property="og:title" content="Belagavi Civic Hackathon 2026" />
        <meta property="og:description" content="Join students for a 24-hour coding sprint." />
        <meta property="og:image" content="https://cdn.example.com/banner.png" />
      </head>
      <body></body>
    </html>
    """
    fake_resp = MagicMock()
    fake_resp.status_code = 200
    fake_resp.headers = {}
    fake_resp.iter_content.return_value = [html]

    with patch("backend.routers.events_import.socket.getaddrinfo", return_value=[(2, 1, 6, "", ("93.184.216.34", 443))]), \
         patch("backend.routers.events_import.requests.get", return_value=fake_resp):
        res = client.post("/api/events/import-link", json={"url": "https://devfolio.co/hackathons/belagavi"})
        assert res.status_code == 200
        body = res.json()
        assert body["ok"] is True
        assert body["fallback"] is False
        assert body["source"] == "Devfolio"
        assert body["title"] == "Belagavi Civic Hackathon 2026"
        assert "24-hour coding sprint" in body["description"]
        assert body["image"] == "https://cdn.example.com/banner.png"


def test_import_link_graceful_fallback_on_login_wall():
    fake_resp = MagicMock()
    fake_resp.status_code = 403
    fake_resp.headers = {}

    with patch("backend.routers.events_import.socket.getaddrinfo", return_value=[(2, 1, 6, "", ("93.184.216.34", 443))]), \
         patch("backend.routers.events_import.requests.get", return_value=fake_resp):
        res = client.post("/events/import-link", json={"url": "https://www.instagram.com/p/demo/"})
        assert res.status_code == 200
        body = res.json()
        assert body["ok"] is False
        assert body["fallback"] is True
        assert body["source"] == "Instagram"
