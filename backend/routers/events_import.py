"""
backend/routers/events_import.py
Additive endpoint POST /api/events/import-link (and /events/import-link).
Fetches only public Open Graph / meta tags server-side with SSRF protection and a 5s timeout.
Never scrapes behind logins; falls back gracefully when blocked or gated.
"""
from __future__ import annotations

import ipaddress
import socket
from html.parser import HTMLParser
from typing import Any, Dict, Optional
from urllib.parse import urlparse

import requests
from fastapi import APIRouter
from pydantic import BaseModel, Field

router = APIRouter()

REQUEST_TIMEOUT_SEC = 5.0
MAX_BYTES = 512 * 1024  # 512 KB cap


class ImportLinkRequest(BaseModel):
    url: str = Field(..., min_length=1, max_length=1000)


class _MetaTagParser(HTMLParser):
    """Lightweight stdlib HTML meta & title extractor for Open Graph tags."""

    def __init__(self) -> None:
        super().__init__()
        self.meta: Dict[str, str] = {}
        self.in_title = False
        self.title_chunks: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, Optional[str]]]) -> None:
        tag_l = tag.lower()
        if tag_l == "title":
            self.in_title = True
            return
        if tag_l != "meta":
            return
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        key = (attr_map.get("property") or attr_map.get("name") or "").strip().lower()
        val = attr_map.get("content", "").strip()
        if key and val and key not in self.meta:
            self.meta[key] = val

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() == "title":
            self.in_title = False

    def handle_data(self, data: str) -> None:
        if self.in_title:
            self.title_chunks.append(data)

    @property
    def doc_title(self) -> str:
        return "".join(self.title_chunks).strip()


def _detect_source(hostname: str) -> str:
    host = (hostname or "").lower()
    if "instagram.com" in host:
        return "Instagram"
    if "linkedin.com" in host:
        return "LinkedIn"
    if "devfolio.co" in host:
        return "Devfolio"
    if "unstop.com" in host:
        return "Unstop"
    return "Direct"


def _is_disallowed_ip(ip_str: str) -> bool:
    try:
        ip_obj = ipaddress.ip_address(ip_str)
    except ValueError:
        return True
    return (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    )


def validate_public_http_url(raw_url: str) -> tuple[bool, str, str]:
    """
    Validate that URL uses http/https and resolves only to public non-internal IPs.
    Returns (is_valid, normalized_url, error_message).
    """
    trimmed = (raw_url or "").strip()
    parsed = urlparse(trimmed)
    if parsed.scheme.lower() not in ("http", "https"):
        return False, "", "Only http and https URLs are permitted."
    hostname = parsed.hostname
    if not hostname:
        return False, "", "URL is missing a valid hostname."

    host_l = hostname.lower()
    if host_l in ("localhost", "localhost.localdomain") or host_l.endswith((".local", ".internal", ".localhost")):
        return False, "", "Private or local hostnames are blocked."

    # Direct IP literal check
    try:
        ipaddress.ip_address(host_l)
        if _is_disallowed_ip(host_l):
            return False, "", "Private or internal IP addresses are blocked."
        return True, trimmed, ""
    except ValueError:
        pass

    # DNS resolution check to prevent SSRF via internal DNS names
    try:
        infos = socket.getaddrinfo(hostname, parsed.port or (443 if parsed.scheme == "https" else 80), type=socket.SOCK_STREAM)
    except socket.gaierror:
        return False, "", "Could not resolve hostname."

    if not infos:
        return False, "", "Hostname did not resolve to any address."

    for info in infos:
        ip_addr = info[4][0]
        if _is_disallowed_ip(ip_addr):
            return False, "", "Target resolves to a blocked private/internal IP range."

    return True, trimmed, ""


def extract_og_metadata(html_text: str) -> Dict[str, str]:
    parser = _MetaTagParser()
    parser.feed(html_text or "")
    meta = parser.meta
    title = meta.get("og:title") or meta.get("twitter:title") or parser.doc_title or ""
    desc = meta.get("og:description") or meta.get("twitter:description") or meta.get("description") or ""
    image = meta.get("og:image") or meta.get("twitter:image") or ""
    return {
        "title": title[:200].strip(),
        "description": desc[:1000].strip(),
        "image": image[:500].strip(),
    }


def fetch_event_link_metadata(raw_url: str) -> Dict[str, Any]:
    parsed = urlparse((raw_url or "").strip())
    detected_source = _detect_source(parsed.hostname or "")

    ok, safe_url, err = validate_public_http_url(raw_url)
    if not ok:
        return {
            "ok": False,
            "fallback": True,
            "blocked": True,
            "source": detected_source,
            "title": "",
            "description": "",
            "image": "",
            "message": err,
        }

    try:
        # allow_redirects=False so redirects cannot pivot to private IPs
        resp = requests.get(
            safe_url,
            timeout=REQUEST_TIMEOUT_SEC,
            allow_redirects=False,
            stream=True,
            headers={
                "User-Agent": "UrbanPulseLinkPreview/1.0 (+https://urbanpluse.zvii.workers.dev)",
                "Accept": "text/html,application/xhtml+xml",
            },
        )
        if 300 <= resp.status_code < 400:
            loc = resp.headers.get("Location", "")
            ok_redir, _, _ = validate_public_http_url(loc)
            if not ok_redir:
                return {
                    "ok": False,
                    "fallback": True,
                    "source": detected_source,
                    "title": "",
                    "description": "",
                    "image": "",
                    "message": "Page redirected to an unsupported or login-gated URL. Fill in the details manually.",
                }
            resp = requests.get(
                loc,
                timeout=REQUEST_TIMEOUT_SEC,
                allow_redirects=False,
                stream=True,
                headers={"User-Agent": "UrbanPulseLinkPreview/1.0"},
            )

        if resp.status_code in (401, 403, 429) or resp.status_code >= 400:
            return {
                "ok": False,
                "fallback": True,
                "source": detected_source,
                "title": "",
                "description": "",
                "image": "",
                "message": "This platform requires login or blocked automated previews. Please enter the details manually.",
            }

        chunks = []
        total = 0
        for chunk in resp.iter_content(chunk_size=16384):
            if not chunk:
                break
            chunks.append(chunk)
            total += len(chunk)
            if total >= MAX_BYTES:
                break
        html = b"".join(chunks).decode("utf-8", errors="ignore")
        extracted = extract_og_metadata(html)

        if not extracted["title"] and not extracted["description"]:
            return {
                "ok": False,
                "fallback": True,
                "source": detected_source,
                "title": "",
                "description": "",
                "image": "",
                "message": "No public preview metadata was returned (likely login-gated). Please fill in the form manually.",
            }

        return {
            "ok": True,
            "fallback": False,
            "source": detected_source,
            "title": extracted["title"],
            "description": extracted["description"],
            "image": extracted["image"],
            "message": f"Imported preview from {detected_source}. Review and add Belagavi date/venue details.",
        }
    except Exception:
        return {
            "ok": False,
            "fallback": True,
            "source": detected_source,
            "title": "",
            "description": "",
            "image": "",
            "message": "Could not fetch preview within 5s. Fill in the event details manually.",
        }


@router.post("/import-link")
def import_event_link(payload: ImportLinkRequest) -> Dict[str, Any]:
    """
    POST /events/import-link (also mounted at /api/events/import-link).
    Safely fetches public Open Graph tags for a pasted URL with SSRF protection.
    """
    return fetch_event_link_metadata(payload.url)
