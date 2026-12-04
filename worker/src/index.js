import {
  buildCorridorsForNow,
  fetchLiveBelagaviTelemetry,
  getIstClock,
} from './belagaviData.js'
import {
  loadCommunityDb,
  mutateCommunityDb,
  seedCommunityDb,
  touchPresence,
} from './communityDb.js'
import { generateAgentReply, saveAgentFeedback } from './agentBrain.js'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  })
}

async function readJsonBody(request) {
  try {
    return await request.json()
  } catch {
    return {}
  }
}

async function broadcastHubSync(env, payload) {
  if (!env.COMMUNITY_HUB) return
  try {
    const id = env.COMMUNITY_HUB.idFromName('belagavi-main')
    const stub = env.COMMUNITY_HUB.get(id)
    await stub.fetch('https://hub.internal/broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {}
}

export class CommunityHub {
  constructor(ctx, env) {
    this.ctx = ctx
    this.env = env
  }

  async fetch(request) {
    const url = new URL(request.url)

    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const pair = new WebSocketPair()
      const [client, server] = Object.values(pair)
      this.ctx.acceptWebSocket(server)

      try {
        const snapshot = await loadCommunityDb(this.env.DB, null)
        server.send(
          JSON.stringify({
            type: 'sync',
            version: snapshot.version,
            online_users: snapshot.online_users,
            state: snapshot.state,
          })
        )
      } catch {}

      return new Response(null, { status: 101, webSocket: client })
    }

    if (url.pathname === '/broadcast' && request.method === 'POST') {
      const bodyText = await request.text()
      const sockets = this.ctx.getWebSockets()
      for (const ws of sockets) {
        try {
          ws.send(bodyText)
        } catch {
          try {
            ws.close(1011, 'Send failed')
          } catch {}
        }
      }
      return new Response('ok', { status: 200 })
    }

    return new Response('CommunityHub DO active', { status: 200 })
  }

  async webSocketMessage(ws, rawMessage) {
    try {
      const pkt = JSON.parse(typeof rawMessage === 'string' ? rawMessage : '')
      if (!pkt || typeof pkt !== 'object') return

      if (pkt.type === 'presence' && pkt.username) {
        const uname = String(pkt.username).trim().toLowerCase()
        ws.serializeAttachment({ username: uname })
        const online_users = await touchPresence(this.env.DB, uname, true)
        const snapshot = await loadCommunityDb(this.env.DB, null)
        const syncMsg = JSON.stringify({
          type: 'sync',
          version: snapshot.version,
          online_users,
          state: snapshot.state,
        })
        for (const s of this.ctx.getWebSockets()) {
          try {
            s.send(syncMsg)
          } catch {}
        }
      } else if (pkt.type === 'typing') {
        const out = JSON.stringify(pkt)
        for (const s of this.ctx.getWebSockets()) {
          if (s === ws) continue
          try {
            s.send(out)
          } catch {}
        }
      }
    } catch {}
  }

  async webSocketClose(ws) {
    try {
      const meta = ws.deserializeAttachment()
      if (meta?.username && this.env?.DB) {
        const online_users = await touchPresence(this.env.DB, meta.username, false)
        const snapshot = await loadCommunityDb(this.env.DB, null)
        const syncMsg = JSON.stringify({
          type: 'sync',
          version: snapshot.version,
          online_users,
          state: snapshot.state,
        })
        for (const s of this.ctx.getWebSockets()) {
          if (s === ws) continue
          try {
            s.send(syncMsg)
          } catch {}
        }
      }
    } catch {}
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    const path = url.pathname

    if (request.method === 'OPTIONS' && path.startsWith('/api/')) {
      return new Response(null, { status: 204, headers: CORS_HEADERS })
    }

    // Real-time WebSocket route -> CommunityHub Durable Object
    if (path === '/api/community/ws' || path === '/community/ws') {
      if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
        return jsonResponse({ ok: false, error: 'Expected WebSocket upgrade' }, 426)
      }
      const id = env.COMMUNITY_HUB.idFromName('belagavi-main')
      return env.COMMUNITY_HUB.get(id).fetch(request)
    }

    if (path === '/api/health') {
      const online = await touchPresence(env.DB, '', true).catch(() => [])
      return jsonResponse({ status: 'ok', backend: 'cloudflare-workers-d1-do', online_count: online.length, timestamp: new Date().toISOString() })
    }

    // --- Community D1 + Real-Time Sync Routes ---
    if (path === '/api/community/state' && request.method === 'GET') {
      const sinceRaw = url.searchParams.get('since_version')
      const since = sinceRaw !== null ? Number(sinceRaw) : null
      const data = await loadCommunityDb(env.DB, Number.isFinite(since) ? since : null)
      return jsonResponse(data)
    }

    if (path === '/api/community/seed' && request.method === 'POST') {
      const body = await readJsonBody(request)
      const data = await seedCommunityDb(env.DB, body?.state || {})
      ctx.waitUntil(broadcastHubSync(env, { type: 'sync', version: data.version, online_users: data.online_users, state: data.state }))
      return jsonResponse(data)
    }

    if (path === '/api/community/mutate' && request.method === 'POST') {
      const body = await readJsonBody(request)
      const data = await mutateCommunityDb(env.DB, body?.op || '', body?.actor || '', body?.payload || {})
      if (data.ok) {
        ctx.waitUntil(broadcastHubSync(env, { type: 'sync', version: data.version, online_users: data.online_users, state: data.state }))
      }
      return jsonResponse(data, data.ok ? 200 : 400)
    }

    if (path === '/api/community/presence' && request.method === 'POST') {
      const body = await readJsonBody(request)
      const online_users = await touchPresence(env.DB, body?.username || '', true)
      return jsonResponse({ ok: true, online_users })
    }

    if (path === '/api/community/offline' && request.method === 'POST') {
      const body = await readJsonBody(request)
      const online_users = await touchPresence(env.DB, body?.username || '', false)
      const snapshot = await loadCommunityDb(env.DB, null)
      ctx.waitUntil(broadcastHubSync(env, { type: 'sync', version: snapshot.version, online_users, state: snapshot.state }))
      return jsonResponse({ ok: true, online_users })
    }

    // --- Traffic & Telemetry Routes ---
    if (path === '/api/traffic/status' && request.method === 'GET') {
      const repRes = await env.DB.prepare('SELECT corridor_name, report_type, note, reporter, created_at FROM traffic_reports ORDER BY created_at DESC LIMIT 10').all().catch(() => ({ results: [] }))
      const locations = buildCorridorsForNow(repRes?.results || [])
      const highCount = locations.filter((l) => l.congestion_level === 'high').length
      const avgScore = Number((locations.reduce((s, l) => s + l.congestion_score, 0) / locations.length).toFixed(2))
      return jsonResponse({
        status: 'ok',
        source: 'd1_live_corridors',
        timestamp: new Date().toISOString(),
        data: {
          location_name: 'Belagavi City Center',
          congestion_score: avgScore,
          congestion_level: avgScore >= 0.7 ? 'high' : avgScore >= 0.42 ? 'moderate' : 'low',
          high_congestion: highCount > 0,
          locations,
          alternate_routes: [
            { route_id: 'R1', description: 'NH48 Outer Bypass (Kakati - Yellur)', distance_km: 5.2 },
            { route_id: 'R2', description: 'Club Road (Camp Cantt Bypass)', distance_km: 3.4 },
          ],
        },
      })
    }

    // --- Environment & Climate Live Telemetry + D1 Reports ---
    if (path === '/api/environment/air-quality' && request.method === 'GET') {
      const live = await fetchLiveBelagaviTelemetry()
      return jsonResponse({
        status: 'ok',
        source: live.source,
        data: {
          aqi: live.aqi,
          aqi_category: live.aqi_category,
          dominant_pollutant: live.dominant_pollutant,
          pollutants: {
            pm2_5: live.pm25,
            pm10: live.pm10,
            no2: live.no2,
            so2: live.so2 || 4.2,
            o3: live.o3 || 38.0,
          },
        },
      })
    }

    if (path === '/api/environment/weather' && request.method === 'GET') {
      const live = await fetchLiveBelagaviTelemetry()
      return jsonResponse({
        status: 'ok',
        source: live.source,
        data: {
          temperature_celsius: live.temperature_celsius,
          humidity_percent: live.humidity_percent,
          wind_speed_kmh: live.wind_speed_kmh,
          condition: live.weather_condition,
          precipitation_mm: live.precipitation_mm || 0,
        },
      })
    }

    if (path === '/api/environment/noise' && request.method === 'GET') {
      const rep = await env.DB.prepare('SELECT id, ward_id, ward_name, category, description, votes, created_at FROM env_reports ORDER BY created_at DESC LIMIT 25').all().catch(() => ({ results: [] }))
      return jsonResponse({
        status: 'ok',
        data: {
          average_db: 52.4,
          quietest_spot: 'SGBIT Central Library (36 dB)',
          reports: rep?.results || [],
        },
      })
    }

    if (path === '/api/environment/noise/report' && request.method === 'POST') {
      const body = await readJsonBody(request)
      const id = `env-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      const nowIso = new Date().toISOString()
      await env.DB
        .prepare('INSERT INTO env_reports (id, ward_id, ward_name, category, description, votes, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)')
        .bind(id, Number(body.ward_id || 1), String(body.ward_name || 'Tilakwadi'), String(body.category || 'noise'), String(body.description || ''), nowIso)
        .run()
      return jsonResponse({ ok: true, id })
    }

    // --- Overview & Events ---
    if (path === '/api/events/nearby' && request.method === 'GET') {
      const dbData = await loadCommunityDb(env.DB, null)
      const events = (dbData.state?.events || []).filter((e) => (e.status || 'approved') === 'approved')
      return jsonResponse({
        status: 'ok',
        source: 'd1_events_hub',
        count: events.length,
        data: { events },
      })
    }

    if (path === '/api/events' && request.method === 'POST') {
      const body = await readJsonBody(request)
      const ev = {
        id: `ev-${Date.now()}`,
        title: String(body.title || 'Belagavi Gathering').trim(),
        category: body.category || 'meetup',
        venue: body.venue || body.area || 'Belagavi',
        area: body.area || 'Tilakwadi',
        start: body.start || body.start_datetime || new Date().toISOString(),
        end: body.end || body.end_datetime || '',
        description: body.description || '',
        organizer: body.organizer || 'Community Member',
        source: 'Community',
        is_free: body.is_free !== false,
        status: 'approved',
        interested_users: [],
      }
      const res = await mutateCommunityDb(env.DB, 'review_submission', 'system', {
        subId: `auto-${ev.id}`,
        decision: 'approved',
        approvedEvent: ev,
      })
      if (!res.ok) {
        // Insert straight into community_state.events if no pending submission
        const dbData = await loadCommunityDb(env.DB, null)
        const state = dbData.state
        state.events.unshift(ev)
        await seedCommunityDb(env.DB, state)
      }
      return jsonResponse({ ok: true, event: ev })
    }

    if (path === '/api/overview' && request.method === 'GET') {
      const [dbData, liveTelemetry, tReps] = await Promise.all([
        loadCommunityDb(env.DB, null),
        fetchLiveBelagaviTelemetry(),
        env.DB.prepare('SELECT corridor_name, report_type, note, reporter FROM traffic_reports ORDER BY created_at DESC LIMIT 8').all().catch(() => ({ results: [] })),
      ])
      const locations = buildCorridorsForNow(tReps?.results || [])
      const avgScore = Number((locations.reduce((s, l) => s + l.congestion_score, 0) / locations.length).toFixed(2))
      return jsonResponse({
        status: 'ok',
        source: 'cloudflare_d1_live',
        timestamp: new Date().toISOString(),
        location: { lat: 15.8497, lng: 74.4977 },
        alerts: [
          {
            level: 'info',
            message: `Live Belagavi telemetry connected (${liveTelemetry.aqi} AQI, ${liveTelemetry.temperature_celsius}°C, ${dbData.online_users.length} online now).`,
          },
        ],
        data: {
          traffic: {
            location_name: 'Belagavi City Center',
            congestion_score: avgScore,
            congestion_level: avgScore >= 0.7 ? 'high' : avgScore >= 0.42 ? 'moderate' : 'low',
            high_congestion: locations.some((l) => l.congestion_level === 'high'),
            locations,
          },
          events: {
            events: (dbData.state?.events || []).filter((e) => (e.status || 'approved') === 'approved'),
          },
          student: {
            matches: (dbData.state?.profiles || []).slice(0, 12),
          },
          environment: {
            source: liveTelemetry.source,
            aqi: liveTelemetry.aqi,
            aqi_category: liveTelemetry.aqi_category,
            dominant_pollutant: liveTelemetry.dominant_pollutant,
            temperature_celsius: liveTelemetry.temperature_celsius,
            humidity_percent: liveTelemetry.humidity_percent,
            wind_speed_kmh: liveTelemetry.wind_speed_kmh,
            weather_condition: liveTelemetry.weather_condition,
          },
        },
      })
    }

    // --- Area Check API ---
    if (path === '/api/insights/area-check' && request.method === 'POST') {
      const body = await readJsonBody(request)
      const [dbData, liveTelemetry] = await Promise.all([
        loadCommunityDb(env.DB, null),
        fetchLiveBelagaviTelemetry(),
      ])
      const events = (dbData.state?.events || []).filter((e) => (e.status || 'approved') === 'approved')
      return jsonResponse({
        ok: true,
        verdict: liveTelemetry.aqi > 150 ? 'caution' : 'good',
        data_quality: { aqi: liveTelemetry.source === 'open_meteo_live' ? 'live' : 'baseline' },
        agents: {
          events: { nearby: events.slice(0, 6) },
          environment: { aqi: liveTelemetry.aqi, category: liveTelemetry.aqi_category },
          traffic: { note: 'Check NH-48 bypass or Club Road around event hours.' },
          student: { matching_peers: (dbData.state?.profiles || []).length },
        },
        lat: body?.lat,
        lng: body?.lng,
      })
    }

    // --- Smart AI Agents & Crowd Training Routes ---
    if (path === '/api/gemini/status' && request.method === 'GET') {
      const countRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM agent_notes').first().catch(() => ({ cnt: 0 }))
      return jsonResponse({
        ok: true,
        provider: env.AI ? 'cloudflare-workers-ai' : 'belagavi-grounded',
        trained_notes: Number(countRow?.cnt || 0),
        clock: getIstClock(),
      })
    }

    if (path === '/api/gemini/feedback' && request.method === 'POST') {
      const body = await readJsonBody(request)
      const res = await saveAgentFeedback(env.DB, body || {})
      return jsonResponse(res)
    }

    if (path === '/api/gemini/chat' && request.method === 'POST') {
      const body = await readJsonBody(request)
      const msg = String(body?.message || body?.prompt || '').trim()
      if (!msg) return jsonResponse({ ok: false, error: 'Message is required' }, 400)

      const reply = await generateAgentReply(env, {
        message: msg,
        agent: body?.agent || 'all',
        history: Array.isArray(body?.history) ? body.history : Array.isArray(body?.messages) ? body.messages : [],
        userName: body?.user_name || body?.userName || '',
      })

      return jsonResponse({
        ok: true,
        response: reply.response,
        reply: reply.response,
        model: reply.model,
        source: reply.source,
        citations: [],
        timestamp: new Date().toISOString(),
      })
    }

    if (path.startsWith('/api/')) {
      return jsonResponse({ ok: false, error: `Unknown API route: ${path}` }, 404)
    }

    return env.ASSETS.fetch(request)
  },
}
