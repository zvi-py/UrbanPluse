# UrbanPulse — Handoff & Architecture Guide

> Belagavi Community + Agent City-Check Platform (`feat/city-community`)

---

## Step 0: Codebase Audit

### (a) Design Tokens & Visual System (Reused Across All New Screens)
Defined in [`frontend/src/tokens/theme.css`](../frontend/src/tokens/theme.css) and [`frontend/src/dashboard-video.css`](../frontend/src/dashboard-video.css):

- **Themes**: `[data-theme="light"]` (default, crisp white) and `[data-theme="dark"]` (Midnight Wine Editorial `#141111`).
- **Base Surfaces**:
  - Light: `--bg-base: #FFFFFF`, `--bg-surface: #FFFFFF`, `--bg-surface-raised: #FAF9F7`, `--border-hairline: #EBE5E2`
  - Dark: `--bg-base: #141111`, `--bg-surface: #1C1717`, `--bg-surface-raised: #251F1F`, `--border-hairline: #2E2525`
- **Typography**:
  - `--font-display`: `"Playfair Display", "Cormorant Garamond", "Instrument Serif", Georgia, serif`
  - `--font-body`: `"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
  - Text tokens: `--text-primary`, `--text-secondary`, `--text-dim`
- **Primary Accent & 4-Agent Color Signatures**:
  - Primary Accent (Wine): `--accent: #930400` (`#E0534F` in dark mode)
  - Traffic Rover: `--agent-traffic: #930400`, bg `--agent-traffic-bg`, border `--agent-traffic-border`
  - Gathering Scout: `--agent-events: #9A243F` (Strawberry `#F9D1D9`), bg `--agent-events-bg`, border `--agent-events-border`
  - Scholar Matcher: `--agent-student: #265B9A` (Heavenly `#95BAEB`), bg `--agent-student-bg`, border `--agent-student-border`
  - Eco Guardian: `--agent-env: #838F58` (Matcha), bg `--agent-env-bg`, border `--agent-env-border`
- **Radii & Cards**:
  - `--radius-sm: 6px`, `--radius-md: 12px`, `--radius-lg: 20px`, `--radius-xl: 24px`, `--radius-pill: 9999px`
  - Standard card: `backgroundColor: 'var(--bg-surface)'`, `border: '1px solid var(--border-hairline)'`, `borderRadius: 'var(--radius-lg)'`, `boxShadow: 'var(--shadow-glass)'`
- **Environment Deep Dive Theme** (`frontend/src/environment.css`): Scoped strictly to `.env-platform`.

### (b) Agent Implementation Status (Real vs CSV vs Stub)
Audited against actual code (the original `README.md` table is outdated):

| Agent / Router | Endpoints | Actual Implementation Today | `source` returned |
|---|---|---|---|
| **Traffic** (`agents/traffic/`) | `GET /traffic/status` | Reads `agents/traffic/data/traffic_sample.csv` (12 Belagavi corridors, congestion scores, incidents), classifies congestion level, returns fixed sample alternate route (`R1`). | `"csv_fallback"` (or `"stub"` if CSV missing) |
| **Events** (`agents/events/`) | `GET /events/nearby`, `/recommend`, `/categories`, `/stats`, `/high-impact`, `/in-range`, `/{id}`; `POST /events/feedback`, `GET /events/profile/{user_id}`; `POST/PUT/DELETE /events` | **REAL** TF-IDF + cosine similarity + Haversine proximity decay + temporal urgency + Rocchio SQLite feedback adaptation over `agents/events/data/events.csv` (58 events). | `"csv_fallback"` |
| **Student** (`agents/student/`) | `GET /student/matches` | **STUB** — `get_student_matches()` returns hardcoded list of 6 Belagavi student peers and 6 campus groups (`student_sample.csv` exists with 12 rows but is unused by the stub). | `"stub"` |
| **Environment** (`agents/environment/`) | `GET /environment/status`, `/overview`, `/wards`, `/wards/{id}`, `/air-quality`, `/weather`, `/noise`, `/anomalies`, `/alerts`, `/trends`, `/reports/export`, `/sources`, `POST /noise/report`, `POST /anomalies/detect` | **REAL** live Open-Meteo Weather + Open-Meteo Air Quality (CAMS) + CPCB NAQI calculation + Isolation Forest AI anomaly detector + 58 municipal wards registry + JSON noise reports store (`noise_reports.json`). | `"live_api"` (when Open-Meteo succeeds) / `"csv_fallback"` / `"stub"` |
| **Gemini AI** (`backend/gemini.py`) | `POST /gemini/chat` | Calls Google Gemini REST API when `GEMINI_API_KEY`/`GOOGLE_API_KEY` or `X-Gemini-Key` is provided; otherwise falls back to deterministic local synthesis grounded in Belagavi snapshot. | `"gemini_api"` or `"local_synthesis"` |
| **Orchestrator** (`backend/main.py`) | `GET /`, `/health`, `/overview` | Direct Python calls to all 4 agents, cross-agent high-attendance traffic/noise alert synthesis. All routers mounted under both `""` and `"/api"`. | `/overview` returns `"stub"` |

### (c) Banners, Taglines, Suffixes, Decorative Pills & Mascot Hover Text
- `frontend/src/components/dashboard/DashboardMain.jsx`:
  - Line 227: Banner pill `"🎓 SGBIT BELAGAVI · AI & DATA SCIENCE"`
  - Line 236: Tagline `"Instagram + LinkedIn + WhatsApp + Maps for Belagavi Students"`
- `frontend/index.html`:
  - Line 9: `<title>UrbanPulse — Smart Urban Life Platform // Belagavi</title>` (`// Belagavi` suffix)
- `frontend/src/components/LoginGate.jsx`:
  - Line 10: `ACCESS_CODE = 'ZSVH'` (with `'ZSVH_VERIFIED'` in `App.jsx` `sessionStorage`)
  - Line 175: Decorative pill `"SGBIT · AI & Data Science Portal"`
- `frontend/src/components/dashboard/AppSidebar.jsx` & `MobileBottomNav.jsx`:
  - Pulsing `LIVE` badge (`animation: 'pulse 1.8s infinite'`) on Student Community nav item; `MascotLayer` / `AgentNetworkVisualizer` decorative pills.
- `frontend/src/components/DraggableAgentCompanions.jsx`:
  - Lines 1191–1221: Floating dark hover badge `{isHovered && !bubble && !isDragging && (...)}` showing `agent.name · agent.tooltipHint`.
  - Line 1124: Native `title` hover tooltip on the mascot container.
  - Note: `frontend/src/mascots/Mascot.jsx` also renders a hover icon (`HoverIconComponent`) and `title`, though `App.jsx` mounts `DraggableAgentCompanions`. Both will be cleaned up so no hover text appears over agents.

### (d) Existing Student Community & Campus Events Views (Baseline for Extension)
- **Student Community** (`frontend/src/components/StudentPanel.jsx`):
  - 3 sub-views: `Find Teammates` (4 seeded project needs persisted in `localStorage` `urbanpulse_project_needs` + "Post a Need" modal + WhatsApp external links with phone numbers), `Student Chat` (5 hardcoded channels + `localStorage` `urbanpulse_discord_messages`), `Live Study Lounge` (mock audio/screen-share room).
  - Needs extension into: community posts feed (`Extra Ticket / Plus-One`, `Project Partner`, `Plan a Meetup / Study Group`, `Ask the City`) with area-level locations, no public phone numbers (in-app DM instead), safety notices, City Check integration, Scholar Matcher partner suggestions, and upgraded Discord-style Rooms.
- **Campus Events** (`frontend/src/components/EventsPanel.jsx` + `DashboardMain.jsx` + `HostEventModal.jsx` + `EventPostModal.jsx`):
  - Flat list from `/events/nearby` + `urbanpulse_hosted_events`, basic search + 6 category filters, expandable score breakdown, `EventPostModal` detail modal, `HostEventModal` submission.
  - Needs extension into: full Events Hub with List / Calendar (Month & Week) / Map views, multi-filters (date range, today/weekend/next 7d, categories, area, free/paid, source), "Interested" tracking, public "Submit an event" + moderation queue, server-side "Paste a link" OG metadata importer (`POST /api/events/import-link` with SSRF protection), `.ics` export, and City Check on event details.

---

## Ambiguities & Architectural Decisions Log
1. **Passcode Gate (`ZSVR`) & Session Key**: Replaced `ZSVH` with `ZSVR` (case-insensitive comparison: `passcode.trim().toUpperCase() === 'ZSVR'`). Updated the `sessionStorage` verification marker to `urbanpulse_auth === 'ZSVR_VERIFIED'` so any older `ZSVH_VERIFIED` browser sessions are immediately invalidated and prompted to re-enter `ZSVR`.
2. **Client-Side Data Service (`frontend/src/services/`)**: Created a single unified service interface supporting both zero-setup `localStorage` persistence (seeded with fictional Belagavi students, posts, rooms, DMs, and ~25 events over the next 6 weeks) and optional Supabase (`VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`) using the exact same method signatures.
3. **No Public Phone Numbers**: Existing `StudentPanel.jsx` exposed mock WhatsApp numbers; replaced public phone-based contact buttons on community posts with in-app **"Message"** buttons opening 1-to-1 DMs.
4. **Offline-Capable City Check**: `data/city_model.json` and `frontend/src/data/cityModel.json` are kept strictly in sync so `services/areaCheck.js` produces identical deterministic results whether calling `POST /api/insights/area-check` or running offline in Cloudflare Workers static hosting.
