import React, { useMemo, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Circle, Polyline, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Clock,
  Compass,
  Navigation,
  Plus,
  Route,
  Search,
  TrainFront,
} from 'lucide-react'
import { trainAllAgentsFromActivity } from '../utils/belagaviResponder.js'

const BELAGAVI_CORRIDORS = [
  {
    id: 'khade-bazar',
    name: 'Khade Bazar – Ganpat Galli – CBT',
    area: 'City Center',
    lat: 15.8595,
    lng: 74.5130,
    baseScore: 0.78,
    speedFreeKmh: 28,
    bottleneck: 'High 2-wheeler & auto density; one-way retail lanes around Maruti Galli & CBT.',
    detour: 'Bypass via Club Road -> Chennamma Circle -> Station Road',
    gateNote: 'One-way market hours 10:00 AM – 9:00 PM',
    tags: ['market', 'bottleneck', 'cbd'],
  },
  {
    id: 'rcc',
    name: 'Rani Channamma Circle (RCC)',
    area: 'Central Merge',
    lat: 15.8565,
    lng: 74.5082,
    baseScore: 0.66,
    speedFreeKmh: 32,
    bottleneck: '6-arm central roundabout convergence connecting Club Rd, Congress Rd & College Rd.',
    detour: 'Use Bogarves outer loop or Camp – Club Rd Cut-through',
    gateNote: 'Signal cycle queue during 5–8 PM',
    tags: ['circle', 'cbd'],
  },
  {
    id: 'congress-rd',
    name: 'Congress Road – Tilakwadi 1st/2nd Gate',
    area: 'Tilakwadi',
    lat: 15.8432,
    lng: 74.5048,
    baseScore: 0.68,
    speedFreeKmh: 36,
    bottleneck: 'Intermittent train crossings at Tilakwadi 1st, 2nd & 3rd Railway Gates cause 8–12 min backups.',
    detour: 'Take Tilakwadi Railway Overbridge (ROB) or RPD -> Hindwadi',
    gateNote: 'Tilakwadi Railway Gate crossing checks active',
    tags: ['railway', 'arterial'],
  },
  {
    id: 'khanapur-rd',
    name: 'Khanapur Road (RPD – Udyambag – Peeranwadi)',
    area: 'Udyambag',
    lat: 15.8295,
    lng: 74.4875,
    baseScore: 0.72,
    speedFreeKmh: 44,
    bottleneck: 'Peak industrial shift & commuter traffic near Udyambag factories and college gates.',
    detour: 'NH-48 Kakati -> Bauxite Rd or Angol – Vadgaon Link',
    gateNote: 'Heavy NWKRTC bus & freight volume 8:30–10:30 AM',
    tags: ['arterial', 'industrial'],
  },
  {
    id: 'kapileshwar',
    name: 'Kapileshwar ROB – Shahapur – Khasbag',
    area: 'Shahapur',
    lat: 15.8475,
    lng: 74.5210,
    baseScore: 0.71,
    speedFreeKmh: 34,
    bottleneck: 'Kapileshwar Bridge merge & evening textile/wholesale traffic into Shahapur.',
    detour: 'Old PB Road -> Fort Circle -> Club Road',
    gateNote: 'Kapileshwar ROB ramp slows at 6–8 PM',
    tags: ['railway', 'market', 'bottleneck'],
  },
  {
    id: 'club-road',
    name: 'Club Road – Camp Cantonment',
    area: 'Camp',
    lat: 15.8648,
    lng: 74.4965,
    baseScore: 0.28,
    speedFreeKmh: 46,
    bottleneck: 'Smooth wide green corridor; reliable bypass around Khade Bazar & Bogarves.',
    detour: 'Primary fast east–west bypass itself',
    gateNote: 'Optimal flow across day',
    tags: ['bypass', 'fast'],
  },
  {
    id: 'nehru-nagar',
    name: 'Nehru Nagar – JNMC – Ashoka Circle',
    area: 'Nehru Nagar',
    lat: 15.8760,
    lng: 74.5165,
    baseScore: 0.44,
    speedFreeKmh: 42,
    bottleneck: 'Ambulance priority near JNMC / KLE Hospital; spikes during large ground events.',
    detour: 'Connect via NH-48 Service Road or Bauxite Road',
    gateNote: 'Event surge near Nehru Nagar Ground',
    tags: ['arterial'],
  },
  {
    id: 'nh48',
    name: 'NH-48 Bypass (Kakati – Gandhi Nagar – Bagewadi)',
    area: 'NH-48',
    lat: 15.8920,
    lng: 74.5390,
    baseScore: 0.24,
    speedFreeKmh: 68,
    bottleneck: 'Fast 6-lane bypass around Belagavi; occasional slowdowns near Gandhi Nagar flyover entry.',
    detour: 'Fastest north–south bypass',
    gateNote: 'Express bypass clear',
    tags: ['bypass', 'highway', 'fast'],
  },
  {
    id: 'station-rd',
    name: 'Station Road – Bogarves – College Road',
    area: 'College Road',
    lat: 15.8515,
    lng: 74.5065,
    baseScore: 0.56,
    speedFreeKmh: 34,
    bottleneck: 'Belagavi Railway Station arrivals & commercial parking near Bogarves.',
    detour: 'Congress Rd -> Hindwadi Cross',
    gateNote: 'Train arrival surges around 7 AM & 7 PM',
    tags: ['cbd', 'railway'],
  },
  {
    id: 'machhe',
    name: 'Machhe – VTU Jnana Sangama Road',
    area: 'Machhe',
    lat: 15.7920,
    lng: 74.4620,
    baseScore: 0.30,
    speedFreeKmh: 52,
    bottleneck: 'Steady semi-urban highway approach south of Peeranwadi.',
    detour: 'Clear approach via Khanapur Hwy',
    gateNote: 'Clear',
    tags: ['highway', 'fast'],
  },
]

const BELAGAVI_HUBS = [
  { id: 'rcc', name: 'Rani Channamma Circle (RCC / CBT)', lat: 15.8565, lng: 74.5082, area: 'City Center' },
  { id: 'khade', name: 'Khade Bazar / Kirloskar Rd', lat: 15.8595, lng: 74.5130, area: 'City Center' },
  { id: 'tilakwadi', name: 'Tilakwadi / RPD Cross', lat: 15.8405, lng: 74.5045, area: 'Tilakwadi' },
  { id: 'udyambag', name: 'Udyambag / KLE Tech / GIT', lat: 15.8260, lng: 74.4910, area: 'Udyambag' },
  { id: 'camp', name: 'Camp / Fort Road', lat: 15.8648, lng: 74.4965, area: 'Camp' },
  { id: 'nehru', name: 'Nehru Nagar / JNMC Medical', lat: 15.8760, lng: 74.5165, area: 'Nehru Nagar' },
  { id: 'shahapur', name: 'Shahapur / Khasbag', lat: 15.8455, lng: 74.5220, area: 'Shahapur' },
  { id: 'vadgaon', name: 'Vadgaon / Angol', lat: 15.8340, lng: 74.5210, area: 'Vadgaon' },
  { id: 'machhe', name: 'Machhe / VTU Highway', lat: 15.7860, lng: 74.4580, area: 'Machhe' },
  { id: 'airport', name: 'Sambra Airport / NH-48 Exit', lat: 15.8605, lng: 74.6140, area: 'NH-48' },
]

const TIME_WINDOWS = [
  { id: 'live', label: 'Live Telemetry', mult: 1.0 },
  { id: 'morning', label: 'Morning Rush (9–11 AM)', mult: 1.18 },
  { id: 'evening', label: 'Evening Market (5–8 PM)', mult: 1.25 },
  { id: 'offpeak', label: 'Midday / Night', mult: 0.72 },
]

const HOURLY_PROFILE = [
  { h: '6a', val: 22 },
  { h: '8a', val: 58 },
  { h: '9a', val: 82 },
  { h: '10a', val: 79 },
  { h: '12p', val: 52 },
  { h: '2p', val: 48 },
  { h: '4p', val: 64 },
  { h: '6p', val: 88 },
  { h: '7p', val: 84 },
  { h: '9p', val: 51 },
  { h: '11p', val: 20 },
]

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(Math.min(1, a)))
}

function getLevelMeta(score) {
  if (score >= 0.7) {
    return { label: 'Heavy', color: '#930400', bg: 'rgba(147, 4, 0, 0.1)', border: 'rgba(147, 4, 0, 0.35)' }
  }
  if (score >= 0.45) {
    return { label: 'Moderate', color: '#B45309', bg: 'rgba(217, 119, 6, 0.12)', border: 'rgba(217, 119, 6, 0.35)' }
  }
  return { label: 'Smooth', color: '#16A34A', bg: 'rgba(34, 197, 94, 0.12)', border: 'rgba(34, 197, 94, 0.35)' }
}

function MapFlyTo({ center }) {
  const map = useMap()
  React.useEffect(() => {
    if (center && Array.isArray(center)) {
      map.flyTo(center, 14, { duration: 0.65 })
    }
  }, [center, map])
  return null
}

const REPORTS_STORAGE_KEY = 'up_belagavi_traffic_reports_v1'

export default function TrafficPanel({
  data,
  eventsData = [],
  theme = 'light',
  loading = false,
  error = null,
  onOpenChat = null,
}) {
  const [selectedId, setSelectedId] = useState('khade-bazar')
  const [filterMode, setFilterMode] = useState('all') // 'all' | 'heavy' | 'moderate' | 'smooth' | 'bypass' | 'railway'
  const [searchQuery, setSearchQuery] = useState('')
  const [timeWindow, setTimeWindow] = useState('live')

  // Route Planner State
  const [fromId, setFromId] = useState('khade')
  const [toId, setToId] = useState('udyambag')
  const [travelMode, setTravelMode] = useState('two_wheeler') // 'two_wheeler' | 'car' | 'bus'

  // Crowdsourced Road Reports
  const [roadReports, setRoadReports] = useState(() => {
    try {
      const saved = localStorage.getItem(REPORTS_STORAGE_KEY)
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })
  const [showReportForm, setShowReportForm] = useState(false)
  const [repCorridorId, setRepCorridorId] = useState('congress-rd')
  const [repType, setRepType] = useState('Railway Gate Closed')
  const [repNote, setRepNote] = useState('')

  const timeMult = TIME_WINDOWS.find((t) => t.id === timeWindow)?.mult || 1.0
  const backendLocs = Array.isArray(data?.locations) ? data.locations : []

  // Merge backend telemetry with detailed Belagavi corridor definitions
  const corridors = useMemo(() => {
    return BELAGAVI_CORRIDORS.map((c) => {
      const matchedBackend = backendLocs.find((b) => {
        const bl = String(b.location || '').toLowerCase()
        return (
          bl.includes(c.area.toLowerCase()) ||
          c.name.toLowerCase().includes(bl.split('(')[0].trim().toLowerCase())
        )
      })
      const activeReps = roadReports.filter((r) => r.corridorId === c.id)
      const repBoost = Math.min(0.24, activeReps.length * 0.14)
      const rawScore = matchedBackend ? Number(matchedBackend.congestion_score) : c.baseScore
      const score = Math.min(0.98, Math.max(0.1, rawScore * timeMult + repBoost))
      const meta = getLevelMeta(score)
      const avgSpeedKmh = Math.max(9, Math.round(c.speedFreeKmh * (1 - score * 0.62)))
      const delayMins = Math.round(score * 16)
      return {
        ...c,
        score,
        meta,
        avgSpeedKmh,
        delayMins,
        backendIncident: matchedBackend?.incident && matchedBackend.incident !== 'none' ? matchedBackend.incident : '',
        activeReports: activeReps,
      }
    })
  }, [backendLocs, roadReports, timeMult])

  const filteredCorridors = useMemo(() => {
    return corridors.filter((c) => {
      if (filterMode === 'heavy' && c.score < 0.7) return false
      if (filterMode === 'moderate' && (c.score < 0.45 || c.score >= 0.7)) return false
      if (filterMode === 'smooth' && c.score >= 0.45) return false
      if (filterMode === 'bypass' && !c.tags.includes('bypass')) return false
      if (filterMode === 'railway' && !c.tags.includes('railway')) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const hay = `${c.name} ${c.area} ${c.bottleneck} ${c.detour}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [corridors, filterMode, searchQuery])

  const selectedCorridor = corridors.find((c) => c.id === selectedId) || corridors[0]
  const citySaturation = Math.round((corridors.reduce((acc, c) => acc + c.score, 0) / corridors.length) * 100)
  const cityAvgSpeed = Math.round(corridors.reduce((acc, c) => acc + c.avgSpeedKmh, 0) / corridors.length)
  const worstCorridor = [...corridors].sort((a, b) => b.score - a.score)[0]
  const heavyCount = corridors.filter((c) => c.score >= 0.7).length

  // Planned route calculation between Belagavi hubs
  const routePlan = useMemo(() => {
    const from = BELAGAVI_HUBS.find((h) => h.id === fromId) || BELAGAVI_HUBS[0]
    const to = BELAGAVI_HUBS.find((h) => h.id === toId) || BELAGAVI_HUBS[3]
    const straightKm = haversineKm(from.lat, from.lng, to.lat, to.lng)
    const roadKm = Math.max(0.8, Number((straightKm * 1.28).toFixed(1)))

    // Evaluate corridors near midpoint to adjust route congestion
    const midLat = (from.lat + to.lat) / 2
    const midLng = (from.lng + to.lng) / 2
    const nearbyCorridors = corridors.filter((c) => haversineKm(midLat, midLng, c.lat, c.lng) <= 3.2)
    const avgRouteCongestion = nearbyCorridors.length
      ? nearbyCorridors.reduce((acc, c) => acc + c.score, 0) / nearbyCorridors.length
      : 0.45

    const modeBaseSpeed = travelMode === 'two_wheeler' ? 34 : travelMode === 'bus' ? 23 : 30
    const effectiveSpeed = Math.max(11, modeBaseSpeed * (1 - avgRouteCongestion * 0.48))
    const etaMins = Math.max(4, Math.round((roadKm / effectiveSpeed) * 60))
    const freeMins = Math.max(3, Math.round((roadKm / modeBaseSpeed) * 60))
    const delayMins = Math.max(0, etaMins - freeMins)

    const bypassKm = Number((roadKm * 1.18).toFixed(1))
    const bypassSpeed = modeBaseSpeed * 0.88
    const bypassEta = Math.max(4, Math.round((bypassKm / bypassSpeed) * 60))

    // Check nearby Belagavi events from overview/CSV
    const evList = Array.isArray(eventsData) ? eventsData : eventsData?.events || []
    const overlappingEvents = evList.filter((ev) => {
      if (!Number.isFinite(Number(ev.lat)) || !Number.isFinite(Number(ev.lng))) return false
      return (
        haversineKm(from.lat, from.lng, Number(ev.lat), Number(ev.lng)) <= 2.0 ||
        haversineKm(to.lat, to.lng, Number(ev.lat), Number(ev.lng)) <= 2.0
      )
    })

    const suggestsBypass = avgRouteCongestion >= 0.58 || delayMins >= 4
    const bypassCorridor = corridors.find((c) => c.id === 'club-road') || corridors[5]
    const primaryDesc = `Direct city arterial (${from.area} → ${to.area})`
    const bypassDesc = `Via ${roadKm > 5 ? 'NH-48 Outer Bypass' : 'Club Road – Camp Corridor'} (avoids Khade Bazar / Market)`

    return {
      from,
      to,
      roadKm,
      etaMins,
      delayMins,
      bypassKm,
      bypassEta,
      suggestsBypass,
      primaryDesc,
      bypassDesc,
      nearbyCorridors,
      overlappingEvents: overlappingEvents.slice(0, 2),
      polyline: [
        [from.lat, from.lng],
        [to.lat, to.lng],
      ],
      bypassPolyline: [
        [from.lat, from.lng],
        [bypassCorridor.lat, bypassCorridor.lng],
        [to.lat, to.lng],
      ],
    }
  }, [fromId, toId, travelMode, corridors, eventsData])

  const handleSubmitReport = (e) => {
    e.preventDefault()
    const target = BELAGAVI_CORRIDORS.find((c) => c.id === repCorridorId)
    const entry = {
      id: `trep-${Date.now()}`,
      corridorId: repCorridorId,
      corridorName: target?.name || 'Belagavi Corridor',
      type: repType,
      note: repNote.trim() || `${repType} reported near ${target?.area || 'Belagavi'}`,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
    const next = [entry, ...roadReports].slice(0, 15)
    setRoadReports(next)
    try {
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(next))
    } catch {}
    trainAllAgentsFromActivity({
      category: 'traffic_report',
      targetAgents: ['traffic', 'events'],
      query: `${entry.corridorName} ${entry.type} ${entry.note}`,
      note: `Road alert at ${entry.corridorName}: ${entry.note}`,
    })
    setRepNote('')
    setShowReportForm(false)
    setSelectedId(repCorridorId)
  }

  const isLight = theme === 'light'
  const cityMeta = getLevelMeta(citySaturation / 100)

  if (loading) {
    return (
      <div className="glass-card" style={{ padding: '36px', height: '320px' }}>
        <div className="skeleton-shimmer" style={{ width: '40%', height: '24px', marginBottom: '20px' }} />
        <div className="skeleton-shimmer" style={{ width: '70%', height: '64px', marginBottom: '28px' }} />
        <div className="skeleton-shimmer" style={{ width: '100%', height: '140px' }} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="glass-card" style={{ padding: '36px', textAlign: 'center' }}>
        <p style={{ color: 'var(--status-critical)', marginBottom: '8px' }}>Traffic telemetry paused.</p>
        <p style={{ color: 'var(--text-dim)', fontSize: '13px' }}>{error}</p>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 1. Top Control Bar: Time Window + Quick Actions */}
      <div
        className="glass-card"
        style={{
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Clock size={13} /> TRAFFIC WINDOW:
          </span>
          {TIME_WINDOWS.map((tw) => (
            <button
              key={tw.id}
              type="button"
              onClick={() => setTimeWindow(tw.id)}
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--radius-pill)',
                border: timeWindow === tw.id ? '1px solid var(--accent)' : '1px solid var(--border-hairline)',
                backgroundColor: timeWindow === tw.id ? 'var(--accent-light)' : 'transparent',
                color: timeWindow === tw.id ? 'var(--accent)' : 'var(--text-secondary)',
                fontSize: '11.5px',
                fontWeight: timeWindow === tw.id ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              {tw.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setShowReportForm((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '7px 14px',
              borderRadius: 'var(--radius-pill)',
              border: 'none',
              backgroundColor: 'var(--accent)',
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Plus size={13} />
            <span>Report Road Issue</span>
          </button>

          {onOpenChat && (
            <button
              type="button"
              onClick={() => onOpenChat('traffic')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '7px 13px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface-raised)',
                color: 'var(--accent)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Bot size={13} />
              <span>Ask Traffic Rover</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Road Report Drawer */}
      {showReportForm && (
        <form
          onSubmit={handleSubmitReport}
          className="glass-card"
          style={{
            padding: '16px 20px',
            border: '1.5px solid var(--accent)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '10px',
            alignItems: 'end',
          }}
        >
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Belagavi Junction / Corridor
            </label>
            <select
              value={repCorridorId}
              onChange={(e) => setRepCorridorId(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
            >
              {BELAGAVI_CORRIDORS.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Condition
            </label>
            <select
              value={repType}
              onChange={(e) => setRepType(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
            >
              <option value="Railway Gate Closed">Railway Gate Closed</option>
              <option value="Heavy Traffic Jam">Heavy Traffic Jam</option>
              <option value="Road Work / Diversion">Road Work / Diversion</option>
              <option value="Waterlogging">Waterlogging</option>
              <option value="Event / Procession Crowd">Event / Procession Crowd</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Details (optional)
            </label>
            <input
              type="text"
              value={repNote}
              onChange={(e) => setRepNote(e.target.value)}
              placeholder="e.g. 2nd Gate closed for freight train"
              style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
            />
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="submit"
              style={{ padding: '8px 16px', borderRadius: 'var(--radius-pill)', border: 'none', backgroundColor: 'var(--accent)', color: '#FFFFFF', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
            >
              Publish Alert
            </button>
            <button
              type="button"
              onClick={() => setShowReportForm(false)}
              style={{ padding: '8px 12px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'transparent', color: 'var(--text-secondary)', fontSize: '12px', cursor: 'pointer' }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* 2. Belagavi KPI Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
        <div className="glass-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Belagavi City Saturation
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '6px' }}>
            <span className="numeral-serif" style={{ fontSize: '30px', fontWeight: 700, color: cityMeta.color }}>
              {citySaturation}%
            </span>
            <span style={{ fontSize: '11.5px', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', backgroundColor: cityMeta.bg, color: cityMeta.color }}>
              {cityMeta.label}
            </span>
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '4px' }}>
            Across {corridors.length} arterial corridors
          </div>
        </div>

        <div className="glass-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Avg Arterial Speed
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '6px' }}>
            <span className="numeral-serif" style={{ fontSize: '30px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {cityAvgSpeed}
            </span>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>km/h</span>
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '4px' }}>
            NH-48 bypass clear at ~{corridors.find((c) => c.id === 'nh48')?.avgSpeedKmh || 58} km/h
          </div>
        </div>

        <div className="glass-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Peak Bottleneck Now
          </div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--accent)', marginTop: '8px', lineHeight: 1.25 }}>
            {worstCorridor.name}
          </div>
          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '5px' }}>
            {Math.round(worstCorridor.score * 100)}% load · +{worstCorridor.delayMins} min delay · {heavyCount} heavy corridor(s)
          </div>
        </div>

        <div className="glass-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <TrainFront size={13} color="var(--accent)" /> Railway Gates &amp; ROBs
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '8px' }}>
            Tilakwadi 1st/2nd &amp; Kapileshwar ROB
          </div>
          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {roadReports.some((r) => r.type.includes('Railway'))
              ? 'Active gate closure reported — use ROB'
              : 'Use Tilakwadi Overbridge during rail crossing windows'}
          </div>
        </div>
      </div>

      {/* 3. Interactive Belagavi Route Planner + Live Corridor Map */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '18px', alignItems: 'stretch' }}>
        {/* Left: Route Planner */}
        <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Route size={17} color="var(--accent)" />
              <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                Belagavi Route &amp; ETA Planner
              </h3>
            </div>
            <div style={{ display: 'flex', gap: '4px' }}>
              {[
                { id: 'two_wheeler', label: '2W' },
                { id: 'car', label: 'Car' },
                { id: 'bus', label: 'Bus' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setTravelMode(m.id)}
                  style={{
                    padding: '4px 9px',
                    borderRadius: '6px',
                    border: travelMode === m.id ? '1px solid var(--accent)' : '1px solid var(--border-hairline)',
                    backgroundColor: travelMode === m.id ? 'var(--accent-light)' : 'transparent',
                    color: travelMode === m.id ? 'var(--accent)' : 'var(--text-secondary)',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-dim)', marginBottom: '4px' }}>
                From (Belagavi)
              </label>
              <select
                aria-label="Route origin"
                value={fromId}
                onChange={(e) => setFromId(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
              >
                {BELAGAVI_HUBS.map((h) => (
                  <option key={h.id} value={h.id}>{h.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-dim)', marginBottom: '4px' }}>
                To (Belagavi)
              </label>
              <select
                aria-label="Route destination"
                value={toId}
                onChange={(e) => setToId(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
              >
                {BELAGAVI_HUBS.map((h) => (
                  <option key={h.id} value={h.id}>{h.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Primary vs Recommended Bypass Option */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: 'var(--bg-surface-raised)',
                border: `1px solid ${routePlan.suggestsBypass ? 'var(--border-hairline)' : 'var(--agent-env)'}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <div>
                <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {routePlan.primaryDesc}
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
                  {routePlan.roadKm} km · {routePlan.delayMins > 0 ? `+${routePlan.delayMins} min congestion delay` : 'Smooth flow'}
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: '18px', fontWeight: 800, color: routePlan.delayMins >= 5 ? '#930400' : 'var(--text-primary)' }}>
                  {routePlan.etaMins} min
                </div>
                <div style={{ fontSize: '10px', color: 'var(--text-dim)' }}>Direct</div>
              </div>
            </div>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: routePlan.suggestsBypass ? 'rgba(22, 163, 74, 0.08)' : 'var(--bg-surface-raised)',
                border: `1px solid ${routePlan.suggestsBypass ? '#16A34A' : 'var(--border-hairline)'}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '999px', backgroundColor: '#16A34A', color: '#FFFFFF' }}>
                    BYPASS
                  </span>
                  <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {routePlan.bypassDesc}
                  </span>
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
                  {routePlan.bypassKm} km · Steady speeds, avoids market signals
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#16A34A' }}>
                  {routePlan.bypassEta} min
                </div>
                <div style={{ fontSize: '10px', color: '#16A34A', fontWeight: 700 }}>Detour</div>
              </div>
            </div>
          </div>

          {routePlan.overlappingEvents.length > 0 && (
            <div style={{ padding: '10px 12px', borderRadius: '8px', backgroundColor: 'rgba(217, 119, 6, 0.1)', border: '1px solid rgba(217, 119, 6, 0.35)', fontSize: '11.5px', color: '#92400E', display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>
                <strong>Event Surge Near Route:</strong> {routePlan.overlappingEvents.map((e) => e.title).join(', ')} — allow extra buffer near venue gates.
              </span>
            </div>
          )}

          {/* Hourly Belagavi Peak Pattern */}
          <div style={{ paddingTop: '6px', borderTop: '1px solid var(--border-hairline)' }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: '8px' }}>
              Typical Hourly Belagavi Peak Load (6 AM – 11 PM)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${HOURLY_PROFILE.length}, 1fr)`, gap: '6px', alignItems: 'end', height: '58px' }}>
              {HOURLY_PROFILE.map((slot) => {
                const col = slot.val >= 75 ? '#930400' : slot.val >= 50 ? '#D97706' : '#16A34A'
                return (
                  <div key={slot.h} title={`${slot.h}: ${slot.val}% typical load`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', height: '100%', justifyContent: 'flex-end' }}>
                    <div style={{ width: '100%', height: `${Math.round((slot.val / 100) * 40)}px`, backgroundColor: col, borderRadius: '3px 3px 0 0', opacity: 0.85 }} />
                    <span style={{ fontSize: '9px', color: 'var(--text-dim)' }}>{slot.h}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right: Interactive Belagavi Corridor Map */}
        <div className="glass-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Compass size={15} color="var(--accent)" />
              <span style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                Belagavi Corridor Map — {selectedCorridor.area}
              </span>
            </div>
            <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
              Click any junction to inspect
            </span>
          </div>

          <div style={{ height: '330px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-hairline)' }}>
            <MapContainer
              center={[selectedCorridor.lat, selectedCorridor.lng]}
              zoom={13}
              scrollWheelZoom={false}
              style={{ width: '100%', height: '100%', backgroundColor: isLight ? '#F8FAFC' : '#090D16' }}
            >
              <MapFlyTo center={[selectedCorridor.lat, selectedCorridor.lng]} />
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution="&copy; OpenStreetMap contributors"
              />
              {/* Route & Bypass Polylines */}
              <Polyline positions={routePlan.polyline} pathOptions={{ color: '#930400', weight: 4, opacity: 0.85 }} />
              <Polyline positions={routePlan.bypassPolyline} pathOptions={{ color: '#16A34A', weight: 3, dashArray: '6 6', opacity: 0.9 }} />

              {corridors.map((c) => {
                const isSel = c.id === selectedCorridor.id
                return (
                  <React.Fragment key={c.id}>
                    <Circle
                      center={[c.lat, c.lng]}
                      radius={isSel ? 750 : 480}
                      pathOptions={{
                        color: c.meta.color,
                        fillColor: c.meta.color,
                        fillOpacity: isSel ? 0.24 : 0.12,
                        weight: isSel ? 2 : 1,
                      }}
                    />
                    <CircleMarker
                      center={[c.lat, c.lng]}
                      radius={isSel ? 9 : 6}
                      pathOptions={{ color: '#FFFFFF', weight: 2, fillColor: c.meta.color, fillOpacity: 1 }}
                      eventHandlers={{ click: () => setSelectedId(c.id) }}
                    >
                      <Popup>
                        <div style={{ fontSize: '12px', minWidth: '185px' }}>
                          <div style={{ fontWeight: 800, color: c.meta.color }}>{c.name}</div>
                          <div style={{ marginTop: '3px' }}>
                            Saturation: <strong>{Math.round(c.score * 100)}% ({c.meta.label})</strong> · {c.avgSpeedKmh} km/h
                          </div>
                          <div style={{ marginTop: '4px', color: '#475569' }}>{c.bottleneck}</div>
                          <div style={{ marginTop: '4px', fontWeight: 600 }}>Detour: {c.detour}</div>
                        </div>
                      </Popup>
                    </CircleMarker>
                  </React.Fragment>
                )
              })}
            </MapContainer>
          </div>

          <div style={{ padding: '10px 12px', borderRadius: '8px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', fontSize: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700, color: 'var(--text-primary)' }}>
              <span>{selectedCorridor.name}</span>
              <span style={{ color: selectedCorridor.meta.color }}>{Math.round(selectedCorridor.score * 100)}% Load · {selectedCorridor.avgSpeedKmh} km/h</span>
            </div>
            <div style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>{selectedCorridor.bottleneck}</div>
            <div style={{ color: '#16A34A', fontWeight: 600, marginTop: '3px', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <ArrowRight size={12} /> <span>Best bypass: {selectedCorridor.detour}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. All 10 Belagavi Corridors Live Board + Active User Road Reports */}
      <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Navigation size={16} color="var(--accent)" />
            <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
              Belagavi Corridors &amp; Junction Status ({filteredCorridors.length})
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <Search size={13} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search road, circle, gate..."
                style={{ padding: '6px 10px 6px 28px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
              />
            </div>

            {[
              { id: 'all', label: 'All' },
              { id: 'heavy', label: 'Heavy' },
              { id: 'moderate', label: 'Moderate' },
              { id: 'smooth', label: 'Smooth' },
              { id: 'railway', label: 'Railway Gates' },
              { id: 'bypass', label: 'NH-48 / Bypass' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                style={{
                  padding: '5px 11px',
                  borderRadius: 'var(--radius-pill)',
                  border: filterMode === f.id ? '1px solid var(--accent)' : '1px solid var(--border-hairline)',
                  backgroundColor: filterMode === f.id ? 'var(--accent-light)' : 'transparent',
                  color: filterMode === f.id ? 'var(--accent)' : 'var(--text-secondary)',
                  fontSize: '11.5px',
                  fontWeight: filterMode === f.id ? 700 : 500,
                  cursor: 'pointer',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {roadReports.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '10px 12px', borderRadius: '10px', backgroundColor: 'rgba(147, 4, 0, 0.06)', border: '1px solid rgba(147, 4, 0, 0.25)' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: '#930400', textTransform: 'uppercase' }}>
              Live Road Alerts Reported
            </div>
            {roadReports.slice(0, 3).map((rep) => (
              <div key={rep.id} style={{ fontSize: '12px', color: 'var(--text-primary)', display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                <span><strong>{rep.type}</strong> · {rep.corridorName} — {rep.note}</span>
                <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>{rep.createdAt}</span>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '12px' }}>
          {filteredCorridors.map((c) => {
            const pct = Math.round(c.score * 100)
            const isSel = c.id === selectedCorridor.id
            return (
              <div
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                style={{
                  padding: '14px 16px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--bg-surface-raised)',
                  border: isSel ? `1.5px solid ${c.meta.color}` : '1px solid var(--border-hairline)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>{c.name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>{c.area} · Avg {c.avgSpeedKmh} km/h</div>
                  </div>
                  <span style={{ fontSize: '11px', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', backgroundColor: c.meta.bg, color: c.meta.color, flexShrink: 0 }}>
                    {pct}% · {c.meta.label}
                  </span>
                </div>

                <div style={{ width: '100%', height: '5px', borderRadius: '3px', backgroundColor: 'var(--border-hairline)', overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', backgroundColor: c.meta.color, borderRadius: '3px' }} />
                </div>

                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  {c.bottleneck}
                </div>

                <div style={{ fontSize: '11px', color: 'var(--text-dim)', display: 'flex', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
                  <span>Detour: <strong style={{ color: 'var(--text-primary)' }}>{c.detour}</strong></span>
                  {c.delayMins > 0 && <span style={{ color: c.meta.color, fontWeight: 700 }}>+{c.delayMins} min</span>}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
