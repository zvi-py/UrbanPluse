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

---

## Implementation Summary (Phases 1–7)

### Phase 1 — Cleanup & Passcode Update (`ZSVR`)
- Updated [`frontend/src/components/LoginGate.jsx`](../frontend/src/components/LoginGate.jsx) and [`frontend/src/App.jsx`](../frontend/src/App.jsx) from `ZSVH` to case-insensitive `ZSVR` (`sessionStorage` key `urbanpulse_auth === 'ZSVR_VERIFIED'`).
- Removed institutional subtitles/banners, pulsing `LIVE` badges, mascot hover text overlays, and `// Belagavi` title suffix across `index.html`, `DashboardMain.jsx`, `AppSidebar.jsx`, `MobileBottomNav.jsx`, `AgentNetworkVisualizer.jsx`, `DraggableAgentCompanions.jsx`, `Mascot.jsx`, and `AgentLineup.jsx`.

### Phase 2 — Community Identity, Profiles, People, Follows, Blocks, Reports & DMs
- Added [`docs/supabase-schema.sql`](supabase-schema.sql) with tables and Row Level Security policies.
- Added [`frontend/src/utils/sanitize.js`](../frontend/src/utils/sanitize.js) for XSS-safe text sanitization, URL protocol checks, Indian phone/private-address PII blocking, and `.ics` calendar export.
- Added unified persistence layer (`frontend/src/services/{seedData.js,localStore.js,supabaseStore.js,dataService.js}`) defaulting cleanly to `localStorage` and auto-switching to Supabase when `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` are configured.
- Built [`CreateProfileModal.jsx`](../frontend/src/components/community/CreateProfileModal.jsx), [`ProfileModal.jsx`](../frontend/src/components/community/ProfileModal.jsx), [`PeopleDirectory.jsx`](../frontend/src/components/community/PeopleDirectory.jsx), [`DirectMessagesView.jsx`](../frontend/src/components/community/DirectMessagesView.jsx), [`NotificationsModal.jsx`](../frontend/src/components/community/NotificationsModal.jsx), [`UserAvatar.jsx`](../frontend/src/components/community/UserAvatar.jsx), and [`ReportDialog.jsx`](../frontend/src/components/community/ReportDialog.jsx).

### Phase 3 — Belagavi Events Hub & Link Metadata Importer
- Added [`backend/routers/events_import.py`](../backend/routers/events_import.py) (`POST /events/import-link` & `/api/events/import-link`) using stdlib `html.parser`, private/loopback IP SSRF blocking, 5s timeout, and graceful login-wall fallback + 4 tests in [`backend/test_event_import.py`](../backend/test_event_import.py).
- Added [`data/event_feeds.json`](../data/event_feeds.json) (opt-in RSS/ICS feed config, disabled by default).
- Upgraded [`EventsPanel.jsx`](../frontend/src/components/EventsPanel.jsx) & [`EventPostModal.jsx`](../frontend/src/components/EventPostModal.jsx) with List / Month+Week Calendar ([`EventsCalendarView.jsx`](../frontend/src/components/events/EventsCalendarView.jsx)) / Map views, category/area/source/free filters, Interested count, `.ics` export, `"Submit an event"` ([`SubmitEventModal.jsx`](../frontend/src/components/events/SubmitEventModal.jsx)), and moderator queue ([`ModerationQueueModal.jsx`](../frontend/src/components/events/ModerationQueueModal.jsx)).

### Phase 4 — Structured Community Posts Feed
- Built [`CommunityFeed.jsx`](../frontend/src/components/community/CommunityFeed.jsx) and [`PostComposerModal.jsx`](../frontend/src/components/community/PostComposerModal.jsx) supporting 4 post types (`ticket` with face-value safety notice, `project` with peer skill recommendations, `meetup`, `ask`), filters, status toggles (`open`/`filled`/`closed`), likes, inline comments, saves, sharing, rate limiting (5 posts/hour), and City Check slots.

### Phase 5 — Multi-Agent City Check & Map Impact Zones
- Created synced city model files [`data/city_model.json`](../data/city_model.json) and [`frontend/src/data/cityModel.json`](../frontend/src/data/cityModel.json).
- Added [`backend/routers/insights.py`](../backend/routers/insights.py) (`POST /insights/area-check` & `/api/insights/area-check`) + additive Pydantic models in [`backend/schemas.py`](../backend/schemas.py) + 9 pytest tests in [`backend/test_area_check.py`](../backend/test_area_check.py).
- Built JS fallback engine [`areaCheckEngine.js`](../frontend/src/services/areaCheckEngine.js), service wrapper [`areaCheck.js`](../frontend/src/services/areaCheck.js), 3-fixture parity test [`areaCheck.test.mjs`](../frontend/src/services/areaCheck.test.mjs), and 4-mascot [`CityCheckPanel.jsx`](../frontend/src/components/community/CityCheckPanel.jsx) wired into feeds, post composer, and event details.
- Added `"Impact Zones"` Leaflet `Circle` toggle layer in [`CityMap.jsx`](../frontend/src/components/CityMap.jsx).

### Phase 6 — Community Chat Rooms
- Built [`RoomsView.jsx`](../frontend/src/components/community/RoomsView.jsx) inside `StudentPanel.jsx` covering `#general`, `#hackathons`, `#tickets-and-plus-ones`, `#project-partners`, `#study-groups`, `#belagavi-hangouts`, and auto event rooms, with 5-minute author grouping, clickable avatars, message replies, emoji reactions, `@mentions`, typing indicator, unread badges, online member list, Enter/Shift+Enter keyboard ergonomics, and message reporting.

---

## Real vs Mocked vs Estimated Matrix

| Capability | Status Today | Details / Honesty Label |
|---|---|---|
| Weather & Air Quality (`agents/environment/`) | **Live API** (Open-Meteo + CAMS) with CSV/stub fallback | Real telemetry when network reaches `api.open-meteo.com`. |
| Events Search & Recommendations (`agents/events/`) | **Real TF-IDF Engine over CSV** | Operates over `agents/events/data/events.csv`; Events Hub UI adds ~25 upcoming seeded Belagavi events + user submissions. |
| Link Metadata Importer (`POST /api/events/import-link`) | **Live HTTP + SSRF-safe HTML Parser** | Parses OpenGraph `<meta>` tags cleanly; returns graceful manual fallback on login-walled sites (Instagram/LinkedIn). |
| Traffic Corridors & Congestion Score (`agents/traffic/` & City Check) | **Estimated / CSV** | Computed deterministically from `traffic_sample.csv` and `city_model.json` baselines + overlapping event attendance decay (`data_quality.traffic: "estimated"`). Never labelled live unless `TRAFFIC_API_KEY` is provided. |
| Ambient Noise & City Check AQI (`POST /api/insights/area-check`) | **Estimated Noise / Seeded AQI** (Live AQI if `OPENWEATHER_API_KEY` set) | Noise boost computed from `category_noise_boost_db` & `size_factors` (`data_quality.noise: "estimated"`). UI shows `"estimated offline"` when FastAPI backend is unreachable. |
| Community Auth, Posts, DMs, Rooms | **Seeded `localStorage` (Default) or Supabase** | Zero-setup `localStorage` persistence with demo Belagavi profiles out of the box; switches to `@supabase/supabase-js` when build env vars are configured. |

---

## Environment Variables (`.env.example`)
All variables may remain blank for local development:
- `GEMINI_API_KEY` / `GOOGLE_API_KEY`: Optional Gemini synthesis key for `/gemini/chat`.
- `OPENWEATHER_API_KEY`: Optional OpenWeather Air Pollution API key (upgrades City Check AQI from `"seeded"` to `"live"`).
- `TRAFFIC_API_KEY`: Optional flag/key if integrating an external traffic feed in the future.
- `VITE_API_BASE_URL`: Backend URL for Vite builds hosted separately from FastAPI (defaults to `http://localhost:8000` in dev, `/api` same-origin in production).
- `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`: Optional Supabase project credentials (build-time Vite vars).

---

## Local Setup & Verification

```powershell
# Backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m uvicorn backend.main:app --reload

# Frontend
cd frontend
npm install
npm run dev

# Verification Checks
.\venv\Scripts\python.exe -m pytest -q
node --test frontend/src/services/areaCheck.test.mjs
cd frontend && npm run build
```

---

## Supabase Setup (Optional Shared Persistence)
1. Create a Supabase project and run [`docs/supabase-schema.sql`](supabase-schema.sql) in the SQL Editor (creates tables and Row Level Security policies).
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `frontend/.env` (or Cloudflare Workers build environment variables).
3. Rebuild (`npm run build`); `dataService.js` automatically switches from `localStore` to `supabaseStore`.

## Deployment Notes (Cloudflare Workers + External FastAPI)
- Cloudflare Workers serves static assets from `frontend/dist` (`wrangler.jsonc`).
- If deploying FastAPI externally (e.g., Render/Railway/Fly.io), set `VITE_API_BASE_URL=https://your-fastapi-host.example.com` before running `npm run build` so `EventsHub`, `import-link`, and `area-check` reach the backend. Without a live backend, City Check falls back automatically to `frontend/src/data/cityModel.json` and displays `estimated offline`.
- **Important Sync Warning**: Whenever you update venues, baselines, or thresholds in [`data/city_model.json`](../data/city_model.json), copy the exact same JSON to [`frontend/src/data/cityModel.json`](../frontend/src/data/cityModel.json) so backend and offline calculations remain identical.

## Known Limitations & Safety Guardrails
- Never scrapes Instagram or LinkedIn; password/login walls degrade cleanly to manual event entry.
- Zero payment processing; ticket/plus-one posts carry a face-value safety notice and block Indian phone numbers & private street addresses via `sanitize.js`.
- Demo profiles include a `role` field (`admin`/`moderator`) solely to exercise `ModerationQueueModal` in `localStorage` mode; real multi-user moderation should verify roles via Supabase RLS.
- Interactive verification in headless Chrome could not run in this environment because local Chrome DevTools (`DevToolsActivePort`) was unavailable; verified via `pytest`, `node --test`, `vite build`, and HTTP `vite preview` serving checks instead.

