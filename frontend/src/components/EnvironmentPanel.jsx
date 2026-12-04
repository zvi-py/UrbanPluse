import React, { useMemo, useState, useEffect } from 'react'
import {
  Wind,
  Volume2,
  MapPin,
  Bot,
  Search,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Plus,
  ThumbsUp,
  ArrowUpRight,
} from 'lucide-react'
import WardMap from './environment/WardMap.jsx'
import { BELAGAVI_58_WARDS } from '../data/belagavi58Wards.js'
import { API_BASE, hasBackendApi } from '../utils/apiConfig.js'
import { trainAllAgentsFromActivity } from '../utils/belagaviResponder.js'

const ENV_REPORTS_STORAGE_KEY = 'up_user_env_reports_v1'

const REPORT_AREA_MAP = [
  { label: 'Tilakwadi', wardId: 1 },
  { label: 'Shivabasav Nagar', wardId: 35 },
  { label: 'Udyambag Industrial', wardId: 26 },
  { label: 'Camp / Cantonment', wardId: 5 },
  { label: 'Khade Bazar / CBT', wardId: 30 },
  { label: 'Nehru Nagar', wardId: 40 },
  { label: 'Vadgaon', wardId: 22 },
  { label: 'Shahapur', wardId: 19 },
]

const ISSUE_TYPES = [
  { label: 'Construction / Road Dust', category: 'construction' },
  { label: 'Open Waste Burning', category: 'other' },
  { label: 'Traffic / Loudspeaker Noise', category: 'traffic' },
  { label: 'Factory / Engine Smoke', category: 'industrial' },
]

function loadUserEnvReports() {
  try {
    const raw = localStorage.getItem(ENV_REPORTS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const QUIET_STUDY_SPOTS = [
  {
    id: 'sgbit-central-lib',
    name: 'SGBIT Central Library (Silent Wing)',
    college: 'S. G. Balekundri Institute of Technology',
    locality: 'Shivabasav Nagar, Belagavi',
    noise_db: 36,
    status: 'Silent',
    seats: 120,
    features: ['Air Conditioned', 'Power Sockets', 'Wi-Fi', 'Quiet Zone'],
    color: '#16A34A',
  },
  {
    id: 'kle-tech-reading-hall',
    name: 'KLE Tech Digital Reading Hall',
    college: 'KLE Technological University',
    locality: 'Udyambag, Belagavi',
    noise_db: 41,
    status: 'Quiet',
    seats: 85,
    features: ['Digital Library', 'Reading Desks', 'Reference Wing'],
    color: '#16A34A',
  },
  {
    id: 'kls-git-pg-lib',
    name: 'KLS GIT Research & Reference Wing',
    college: 'KLS Gogte Institute of Technology',
    locality: 'Udyambag, Belagavi',
    noise_db: 38,
    status: 'Silent',
    seats: 95,
    features: ['Journals', 'Quiet Cabins', 'Power & LAN'],
    color: '#16A34A',
  },
  {
    id: 'tilakwadi-garden-kiosk',
    name: 'Tilakwadi Municipal Study Park',
    college: 'Public Green Zone',
    locality: 'Tilakwadi 3rd Gate, Belagavi',
    noise_db: 44,
    status: 'Calm Outdoor',
    seats: 40,
    features: ['Fresh Air', 'Shaded Benches', 'Morning Sun'],
    color: '#5D673B',
  },
  {
    id: 'central-lib-camp',
    name: 'City Central Library Hall',
    college: 'Belagavi Public Library',
    locality: 'Camp Area, Belagavi',
    noise_db: 39,
    status: 'Silent',
    seats: 70,
    features: ['Public Access', 'Newspapers & Books', 'Quiet Hall'],
    color: '#16A34A',
  },
]

export default function EnvironmentPanel({
  data,
  loading = false,
  error = null,
  onOpenChat,
  initialWardId = null,
  onClearInitialWard = null,
}) {
  const [activeSubTab, setActiveSubTab] = useState('overview') // 'overview' | 'spots' | 'map'
  const [spotFilter, setSpotFilter] = useState('all') // 'all' | 'silent'
  const [spotSearch, setSpotSearch] = useState('')
  const [selectedMapWardId, setSelectedMapWardId] = useState(null)

  useEffect(() => {
    if (initialWardId) {
      setSelectedMapWardId(initialWardId)
      setActiveSubTab('map')
      if (onClearInitialWard) onClearInitialWard()
    }
  }, [initialWardId, onClearInitialWard])
  const [wardCompareMode, setWardCompareMode] = useState('elevated') // 'elevated' | 'cleanest'
  const [liveAq, setLiveAq] = useState(null)
  const [liveWeather, setLiveWeather] = useState(null)
  const [backendNoiseReports, setBackendNoiseReports] = useState([])
  const [userReports, setUserReports] = useState(loadUserEnvReports)
  const [reportArea, setReportArea] = useState('Tilakwadi')
  const [reportIssue, setReportIssue] = useState('Construction / Road Dust')
  const [reportNote, setReportNote] = useState('')
  const [votedReportIds, setVotedReportIds] = useState([])

  useEffect(() => {
    let cancelled = false

    const calcCpcbAqi = (pm25, pm10) => {
      const aqiPm25 =
        pm25 <= 30 ? pm25 * (50 / 30)
          : pm25 <= 60 ? 50 + (pm25 - 30) * (50 / 30)
          : pm25 <= 90 ? 100 + (pm25 - 60) * (100 / 30)
          : pm25 <= 120 ? 200 + (pm25 - 90) * (100 / 30)
          : pm25 <= 250 ? 300 + (pm25 - 120) * (100 / 130)
          : 400 + (pm25 - 250) * (100 / 130)
      const aqiPm10 =
        pm10 <= 50 ? pm10
          : pm10 <= 100 ? 50 + (pm10 - 50)
          : pm10 <= 250 ? 100 + (pm10 - 100) * (100 / 150)
          : pm10 <= 350 ? 200 + (pm10 - 250)
          : pm10 <= 430 ? 300 + (pm10 - 350) * (100 / 80)
          : 400 + (pm10 - 430) * (100 / 70)
      return Math.min(500, Math.round(Math.max(aqiPm25, aqiPm10)))
    }

    async function loadRealTelemetry() {
      let gotBackendAq = false
      let gotBackendWeather = false
      if (hasBackendApi()) {
        try {
          const [aqRes, weatherRes, noiseRes] = await Promise.all([
            fetch(`${API_BASE}/environment/air-quality`).catch(() => null),
            fetch(`${API_BASE}/environment/weather`).catch(() => null),
            fetch(`${API_BASE}/environment/noise`).catch(() => null),
          ])
          if (cancelled) return
          if (aqRes?.ok && (aqRes.headers.get('content-type') || '').includes('application/json')) {
            const aqJson = await aqRes.json()
            if (aqJson?.data?.pollutants) {
              setLiveAq(aqJson.data)
              gotBackendAq = true
            }
          }
          if (weatherRes?.ok && (weatherRes.headers.get('content-type') || '').includes('application/json')) {
            const wJson = await weatherRes.json()
            if (wJson?.data && typeof wJson.data.temperature_celsius === 'number') {
              setLiveWeather(wJson.data)
              gotBackendWeather = true
            }
          }
          if (noiseRes?.ok && (noiseRes.headers.get('content-type') || '').includes('application/json')) {
            const nJson = await noiseRes.json()
            if (Array.isArray(nJson?.data?.reports)) {
              setBackendNoiseReports(nJson.data.reports)
            }
          }
        } catch {}
      }

      // Direct Open-Meteo browser fetch fallback when static-hosted (e.g. Cloudflare Workers) without Python API
      if (!gotBackendAq && !cancelled) {
        try {
          const omAqRes = await fetch(
            'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=15.8497&longitude=74.4977&current=pm10,pm2_5,nitrogen_dioxide,sulphur_dioxide,ozone&hourly=pm10,pm2_5&forecast_days=1&timezone=Asia%2FKolkata'
          )
          if (omAqRes.ok && !cancelled) {
            const d = await omAqRes.json()
            const cur = d?.current || {}
            const pm25 = Number(cur.pm2_5)
            const pm10 = Number(cur.pm10)
            if (Number.isFinite(pm25) && Number.isFinite(pm10)) {
              const hTimes = d?.hourly?.time || []
              const hP25 = d?.hourly?.pm2_5 || []
              const hP10 = d?.hourly?.pm10 || []
              const hourly_aqi = []
              for (let i = 0; i < Math.min(24, hTimes.length); i += 3) {
                if (hP25[i] == null || hP10[i] == null) continue
                const tStr = String(hTimes[i])
                hourly_aqi.push({
                  time: tStr.includes('T') ? tStr.split('T')[1].slice(0, 5) : `${String(i).padStart(2, '0')}:00`,
                  aqi: calcCpcbAqi(Number(hP25[i]), Number(hP10[i])),
                })
              }
              const aqi = calcCpcbAqi(pm25, pm10)
              setLiveAq({
                aqi,
                aqi_category: aqi <= 50 ? 'Good' : aqi <= 100 ? 'Moderate' : aqi <= 200 ? 'Poor' : 'Very Poor',
                dominant_pollutant: 'PM2.5',
                provider: 'Open-Meteo Copernicus CAMS (Live Direct)',
                pollutants: {
                  pm25: { label: 'PM 2.5', value: Number(pm25.toFixed(1)), standard: 60 },
                  pm10: { label: 'PM 10', value: Number(pm10.toFixed(1)), standard: 100 },
                  no2: { label: 'NO2', value: Number((Number(cur.nitrogen_dioxide) || 0).toFixed(1)), standard: 80 },
                  so2: { label: 'SO2', value: Number((Number(cur.sulphur_dioxide) || 0).toFixed(1)), standard: 80 },
                  o3: { label: 'OZONE (O3)', value: Number((Number(cur.ozone) || 0).toFixed(1)), standard: 100 },
                },
                hourly_aqi,
              })
            }
          }
        } catch {}
      }

      if (!gotBackendWeather && !cancelled) {
        try {
          const omWRes = await fetch(
            'https://api.open-meteo.com/v1/forecast?latitude=15.8497&longitude=74.4977&current=temperature_2m,relative_humidity_2m,wind_speed_10m&hourly=temperature_2m,relative_humidity_2m&forecast_days=1&timezone=Asia%2FKolkata'
          )
          if (omWRes.ok && !cancelled) {
            const wd = await omWRes.json()
            const wc = wd?.current || {}
            if (typeof wc.temperature_2m === 'number') {
              const times = wd?.hourly?.time || []
              const temps = wd?.hourly?.temperature_2m || []
              const hums = wd?.hourly?.relative_humidity_2m || []
              const forecast_hours = []
              for (let i = 0; i < Math.min(24, times.length); i += 3) {
                const tStr = String(times[i])
                forecast_hours.push({
                  time: tStr.includes('T') ? tStr.split('T')[1].slice(0, 5) : `${String(i).padStart(2, '0')}:00`,
                  temp: Number((Number(temps[i]) || wc.temperature_2m).toFixed(1)),
                  humidity: Math.round(Number(hums[i]) || wc.relative_humidity_2m || 60),
                })
              }
              setLiveWeather({
                temperature_celsius: Number(wc.temperature_2m.toFixed(1)),
                humidity_percent: Math.round(wc.relative_humidity_2m || 60),
                wind_speed_kmh: Number((wc.wind_speed_10m || 8).toFixed(1)),
                condition: 'Live Open-Meteo',
                provider: 'Open-Meteo Weather (Live Direct)',
                forecast_hours,
              })
            }
          }
        } catch {}
      }
    }
    loadRealTelemetry()
    return () => {
      cancelled = true
    }
  }, [])

  const wardStats = useMemo(() => {
    const monitored = BELAGAVI_58_WARDS.filter((w) => w.is_monitored && typeof w.current_aqi === 'number')
    const cleanest = [...monitored].sort((a, b) => a.current_aqi - b.current_aqi).slice(0, 6)
    const elevated = [...monitored].sort((a, b) => b.current_aqi - a.current_aqi).slice(0, 6)
    const avgAqi = monitored.length
      ? Math.round(monitored.reduce((sum, w) => sum + w.current_aqi, 0) / monitored.length)
      : null
    const calmCount = monitored.filter((w) => typeof w.noise_db === 'number' && w.noise_db <= 60).length
    return { monitored, cleanest, elevated, avgAqi, calmCount }
  }, [])

  const combinedReports = useMemo(() => {
    const mappedBackend = backendNoiseReports.map((r) => ({
      id: r.report_id || `srv-${r.timestamp}`,
      area: r.ward_name || `Ward ${r.ward_id}`,
      issue: r.category ? String(r.category).toUpperCase() : 'NOISE',
      note: r.description,
      time: r.timestamp ? new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Logged',
      votes: r.upvotes || 0,
      source: r.source || 'server',
    }))
    const seenIds = new Set(userReports.map((u) => u.id))
    return [...userReports, ...mappedBackend.filter((b) => !seenIds.has(b.id))]
  }, [userReports, backendNoiseReports])

  const handleSubmitEnvReport = async (e) => {
    e.preventDefault()
    const trimmed = reportNote.trim()
    if (!trimmed) return
    const areaObj = REPORT_AREA_MAP.find((a) => a.label === reportArea) || REPORT_AREA_MAP[0]
    const issueObj = ISSUE_TYPES.find((i) => i.label === reportIssue) || ISSUE_TYPES[0]

    const nextReport = {
      id: `env-rep-${Date.now()}`,
      area: reportArea,
      issue: reportIssue,
      note: trimmed,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      votes: 1,
    }
    const updated = [nextReport, ...userReports].slice(0, 12)
    setUserReports(updated)
    setReportNote('')
    try {
      localStorage.setItem(ENV_REPORTS_STORAGE_KEY, JSON.stringify(updated))
    } catch {}

    trainAllAgentsFromActivity({
      category: 'env_report',
      targetAgents: ['environment', 'traffic'],
      query: `${reportArea} ${reportIssue} ${trimmed}`,
      note: `User reported ${reportIssue} in ${reportArea}: ${trimmed}`,
    })

    if (hasBackendApi()) {
      try {
        await fetch(`${API_BASE}/environment/noise/report`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ward_id: areaObj.wardId,
            ward_name: reportArea,
            category: issueObj.category,
            description: trimmed,
          }),
        })
      } catch {}
    }
  }

  const handleVoteEnvReport = (id) => {
    if (votedReportIds.includes(id)) return
    setVotedReportIds((prev) => [...prev, id])
    const foundUser = userReports.some((r) => r.id === id)
    if (foundUser) {
      const updated = userReports.map((rep) => (rep.id === id ? { ...rep, votes: (rep.votes || 0) + 1 } : rep))
      setUserReports(updated)
      try {
        localStorage.setItem(ENV_REPORTS_STORAGE_KEY, JSON.stringify(updated))
      } catch {}
    }
    trainAllAgentsFromActivity({
      category: 'env_confirm',
      targetAgents: ['environment'],
      query: 'confirmed belagavi environmental alert',
    })
  }

  const jumpToWardOnMap = (wardId) => {
    setSelectedMapWardId(wardId)
    setActiveSubTab('map')
  }

  const filteredSpots = useMemo(() => {
    const q = spotSearch.trim().toLowerCase()
    return QUIET_STUDY_SPOTS.filter((s) => {
      if (spotFilter === 'silent' && s.noise_db > 42) return false
      if (!q) return true
      return `${s.name} ${s.locality} ${s.college}`.toLowerCase().includes(q)
    })
  }, [spotFilter, spotSearch])

  if (loading) {
    return (
      <div className="glass-card" style={{ padding: '32px', height: '320px' }}>
        <div className="skeleton-shimmer" style={{ width: '40%', height: '24px', marginBottom: '20px' }} />
        <div className="skeleton-shimmer" style={{ width: '100%', height: '140px' }} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="glass-card" style={{ padding: '32px', textAlign: 'center' }}>
        <p style={{ color: 'var(--status-critical)', marginBottom: '8px' }}>Air quality &amp; weather unavailable.</p>
        <p style={{ color: 'var(--text-dim)', fontSize: '13px' }}>{error}</p>
      </div>
    )
  }

  const aqi = typeof liveAq?.aqi === 'number'
    ? Math.round(liveAq.aqi)
    : (typeof data?.aqi === 'number' ? Math.round(data.aqi) : null)
  const aqiCategory = liveAq?.aqi_category || data?.aqi_category || (aqi === null ? 'Unavailable' : aqi <= 50 ? 'Good' : aqi <= 100 ? 'Moderate' : 'Poor')
  const temp = typeof liveWeather?.temperature_celsius === 'number'
    ? liveWeather.temperature_celsius
    : (typeof data?.temperature_celsius === 'number' ? data.temperature_celsius : null)
  const humidity = typeof liveWeather?.humidity_percent === 'number'
    ? liveWeather.humidity_percent
    : (typeof data?.humidity_percent === 'number' ? data.humidity_percent : null)
  const noise = typeof data?.noise_db === 'number' ? data.noise_db : null
  const wind = typeof liveWeather?.wind_speed_kmh === 'number'
    ? liveWeather.wind_speed_kmh
    : (typeof data?.wind_speed_kmh === 'number' ? data.wind_speed_kmh : null)
  const dominantPollutant = liveAq?.dominant_pollutant || data?.dominant_pollutant || 'PM2.5'
  const pollutantsMap = liveAq?.pollutants || data?.pollutants || null
  const hourlyAqi = Array.isArray(liveAq?.hourly_aqi) && liveAq.hourly_aqi.length > 0
    ? liveAq.hourly_aqi
    : (Array.isArray(data?.hourly_aqi) ? data.hourly_aqi : [])
  const forecastHours = Array.isArray(liveWeather?.forecast_hours) && liveWeather.forecast_hours.length > 0
    ? liveWeather.forecast_hours
    : (Array.isArray(data?.forecast_hours) ? data.forecast_hours : [])
  const liveProvider = liveAq?.provider || data?.aq_provider || liveWeather?.provider || 'Live Telemetry'
  const anomalyDetected = Boolean(data?.anomaly_detected)
  const weatherCondition = String(liveWeather?.condition || data?.weather_label || data?.weather_condition || 'Updating').replace(/_/g, ' ')

  const radius = 56
  const circumference = 2 * Math.PI * radius
  const normalizedAqi = aqi !== null ? Math.min(Math.max(aqi, 0), 300) : 0
  const strokeDashoffset = circumference - (normalizedAqi / 300) * circumference
  const aqiColor = aqi === null ? '#64748B' : aqi <= 50 ? '#16A34A' : aqi <= 100 ? '#D97706' : '#930400'

  const advisoryText =
    liveAq?.health_advisory ||
    data?.health_advisory ||
    (aqi === null
      ? 'Connecting to live Belagavi air quality feed.'
      : aqi <= 50
      ? 'Air quality across Belagavi is clean and healthy for outdoor walks and sports.'
      : aqi <= 100
      ? 'Air is acceptable across Belagavi. Outdoor activities are comfortable for most people.'
      : 'Elevated particulate levels detected. Sensitive groups should prefer indoor spaces.')

  const subTabs = [
    { id: 'overview', label: 'Air & Weather', icon: Wind },
    { id: 'spots', label: 'Quiet Spots', icon: Volume2 },
    { id: 'map', label: 'Ward Map (58)', icon: MapPin },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Clean Navigation Bar (No emojis) */}
      <div
        className="glass-card"
        style={{
          padding: '10px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {subTabs.map((tab) => {
            const Icon = tab.icon
            const isSelected = activeSubTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 'var(--radius-pill)',
                  border: isSelected ? '1.5px solid var(--agent-env, #5D673B)' : '1px solid var(--border-hairline)',
                  backgroundColor: isSelected ? 'var(--agent-env-bg, #F5F7ED)' : 'transparent',
                  color: isSelected ? 'var(--agent-env, #5D673B)' : 'var(--text-secondary)',
                  fontSize: '12.5px',
                  fontWeight: isSelected ? 700 : 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {onOpenChat && (
          <button
            type="button"
            onClick={() => onOpenChat('environment')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 13px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--agent-env-bg, #F5F7ED)',
              border: '1px solid var(--agent-env-border, #5D673B33)',
              color: 'var(--agent-env, #5D673B)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Bot size={13} />
            <span>Ask Eco Guardian</span>
          </button>
        )}
      </div>

      {/* TAB 1: AIR, POLLUTANTS & COMMUNITY WEATHER */}
      {activeSubTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="glass-card" style={{ padding: '24px 26px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', margin: 0, color: 'var(--text-primary)' }}>
                  Belagavi Air Quality &amp; Weather
                </h3>
                <div style={{ fontSize: '12.5px', color: 'var(--text-dim)', marginTop: '3px' }}>
                  Source: {liveProvider} &bull; {wardStats.monitored.length} monitored Belagavi wards
                </div>
              </div>

              {(() => {
                const isElevatedWatch = aqi !== null ? aqi > 100 : anomalyDetected
                return (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '5px 12px',
                      borderRadius: 'var(--radius-pill)',
                      backgroundColor: isElevatedWatch ? 'rgba(239, 68, 68, 0.1)' : 'rgba(22, 163, 74, 0.1)',
                      border: `1px solid ${isElevatedWatch ? 'rgba(239, 68, 68, 0.35)' : 'rgba(22, 163, 74, 0.35)'}`,
                      color: isElevatedWatch ? '#B91C1C' : '#15803D',
                      fontSize: '11.5px',
                      fontWeight: 700,
                    }}
                  >
                    {isElevatedWatch ? <AlertTriangle size={13} /> : <CheckCircle2 size={13} />}
                    <span>{isElevatedWatch ? 'Elevated Particulates' : aqi !== null && aqi <= 50 ? 'Clean & Healthy Air' : 'Air Quality Normal'}</span>
                  </div>
                )
              })()}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '30px', flexWrap: 'wrap', paddingBottom: '20px', borderBottom: '1px solid var(--border-hairline)' }}>
              <div style={{ position: 'relative', width: '136px', height: '136px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="136" height="136" viewBox="0 0 136 136" style={{ transform: 'rotate(-90deg)' }}>
                  <circle cx="68" cy="68" r={radius} fill="none" stroke="rgba(0,0,0,0.07)" strokeWidth="4.5" />
                  <circle
                    cx="68"
                    cy="68"
                    r={radius}
                    fill="none"
                    stroke={aqiColor}
                    strokeWidth="4.5"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                  />
                </svg>
                <div style={{ position: 'absolute', textAlign: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '2.4rem', color: 'var(--text-primary)', fontWeight: 700, display: 'block', lineHeight: 1 }}>
                    {aqi !== null ? aqi : '—'}
                  </span>
                  <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-dim)', letterSpacing: '0.06em' }}>
                    AQI
                  </span>
                </div>
              </div>

              <div style={{ flex: 1, minWidth: '220px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: aqiColor }} />
                  <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', margin: 0, color: 'var(--text-primary)', textTransform: 'capitalize' }}>
                    {aqiCategory} Air
                  </h4>
                </div>
                <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.55, margin: '0 0 10px 0' }}>
                  {advisoryText} Main pollutant: <strong>{dominantPollutant}</strong>.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '12px', color: 'var(--text-dim)', textTransform: 'capitalize' }}>
                  <span>Weather: <strong style={{ color: 'var(--text-primary)' }}>{weatherCondition}</strong></span>
                  {wardStats.avgAqi !== null && (
                    <span>Ward Baseline Avg: <strong style={{ color: 'var(--text-primary)' }}>{wardStats.avgAqi}</strong></span>
                  )}
                  <span>Calm Wards (&le;60 dB): <strong style={{ color: 'var(--text-primary)' }}>{wardStats.calmCount}/{wardStats.monitored.length}</strong></span>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
              {[
                { label: 'Temperature', val: temp !== null ? `${temp}°C` : '—', sub: 'Open-Meteo live reading' },
                { label: 'Humidity', val: humidity !== null ? `${humidity}%` : '—', sub: 'Relative humidity' },
                { label: 'Noise Level', val: noise !== null ? `${noise} dB` : '—', sub: noise !== null && noise <= 55 ? 'Calm residential' : 'City ambient sensor' },
                { label: 'Wind Speed', val: wind !== null ? `${wind} km/h` : '—', sub: wind !== null && wind >= 10 ? 'Good dispersion' : 'Light wind' },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    padding: '14px 16px',
                    borderRadius: '10px',
                    backgroundColor: 'var(--bg-surface-raised)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                    {item.label}
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>
                    {item.val}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '2px' }}>
                    {item.sub}
                  </div>
                </div>
              ))}
            </div>

            {/* Real Measured Pollutants from Open-Meteo / CPCB */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Live Pollutant Readings vs CPCB Safe Limits
                </span>
                <span style={{ fontSize: '11.5px', color: 'var(--text-dim)' }}>
                  Measured in ug/m3 (Open-Meteo CAMS / CPCB)
                </span>
              </div>
              {pollutantsMap ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '10px' }}>
                  {['pm25', 'pm10', 'no2', 'so2', 'o3']
                    .map((key) => pollutantsMap[key])
                    .filter((pol) => pol && typeof pol.value === 'number' && typeof pol.standard === 'number')
                    .map((pol) => {
                      const pct = Math.min(100, Math.round((pol.value / pol.standard) * 100))
                      const barColor = pct >= 90 ? '#B91C1C' : pct >= 65 ? '#D97706' : '#16A34A'
                      const badgeText = pct >= 90 ? 'Near Limit' : pct >= 65 ? 'Moderate' : 'Safe'
                      return (
                        <div
                          key={pol.label}
                          style={{
                            padding: '12px 14px',
                            borderRadius: '10px',
                            backgroundColor: 'var(--bg-surface-raised)',
                            border: '1px solid var(--border-hairline)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '7px',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>{pol.label}</div>
                            <span style={{ fontSize: '10.5px', fontWeight: 700, color: barColor, backgroundColor: `${barColor}15`, padding: '2px 7px', borderRadius: '999px' }}>
                              {badgeText}
                            </span>
                          </div>
                          <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                            {pol.value} <span style={{ fontWeight: 500, fontSize: '11px', color: 'var(--text-dim)' }}>/ {pol.standard} ug/m3</span>
                          </div>
                          <div style={{ width: '100%', height: '6px', borderRadius: '999px', backgroundColor: 'rgba(26, 25, 24, 0.08)', overflow: 'hidden' }}>
                            <div style={{ width: `${pct}%`, height: '100%', borderRadius: '999px', backgroundColor: barColor }} />
                          </div>
                        </div>
                      )
                    })}
                </div>
              ) : (
                <div style={{ padding: '14px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', fontSize: '12.5px', color: 'var(--text-dim)' }}>
                  Waiting for live Open-Meteo pollutant sensor response from backend.
                </div>
              )}
            </div>
          </div>

          {/* 2-COLUMN SECTION: REAL HOURLY FORECAST + NEIGHBORHOOD COMPARISON */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '16px' }}>
            {/* Real Open-Meteo Hourly Forecast */}
            <div className="glass-card" style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {(() => {
                const bestSlot = hourlyAqi.length > 0
                  ? [...hourlyAqi].sort((a, b) => a.aqi - b.aqi)[0]
                  : null
                return (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                      <Clock size={15} color="var(--agent-env, #5D673B)" />
                      <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', margin: 0, color: 'var(--text-primary)' }}>
                        Today&apos;s Live Hourly Air &amp; Weather
                      </h4>
                    </div>
                    {bestSlot && (
                      <span style={{ fontSize: '11px', fontWeight: 700, color: '#15803D', backgroundColor: 'rgba(22, 163, 74, 0.1)', padding: '3px 8px', borderRadius: '999px' }}>
                        Cleanest: {bestSlot.time} ({bestSlot.aqi} AQI)
                      </span>
                    )}
                  </div>
                )
              })()}

              {hourlyAqi.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(8, hourlyAqi.length)}, 1fr)`, gap: '6px', alignItems: 'end', height: '120px', paddingTop: '10px' }}>
                  {(() => {
                    const points = hourlyAqi.slice(0, 8)
                    const maxVal = Math.max(...points.map((p) => p.aqi), 40)
                    return points.map((pt) => {
                      const hPct = Math.min(100, Math.max(20, Math.round((pt.aqi / maxVal) * 86)))
                      const color = pt.aqi <= 50 ? '#16A34A' : pt.aqi <= 100 ? '#D97706' : '#B91C1C'
                      return (
                        <div key={pt.time} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', height: '100%', justifyContent: 'flex-end' }}>
                          <span style={{ fontSize: '10px', fontWeight: 700, color }}>{pt.aqi}</span>
                          <div style={{ width: '100%', maxWidth: '24px', height: `${hPct}%`, minHeight: '12px', borderRadius: '5px 5px 2px 2px', backgroundColor: `${color}CC` }} />
                          <span style={{ fontSize: '10px', color: 'var(--text-dim)', fontWeight: 600 }}>{pt.time}</span>
                        </div>
                      )
                    })
                  })()}
                </div>
              ) : (
                <div style={{ padding: '14px', borderRadius: '8px', backgroundColor: 'var(--bg-surface-raised)', fontSize: '12px', color: 'var(--text-dim)' }}>
                  Hourly Copernicus CAMS air forecast not currently cached offline.
                </div>
              )}

              {forecastHours.length > 0 && (
                <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: '10px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {forecastHours.slice(0, 6).map((fh) => (
                    <span
                      key={fh.time}
                      style={{
                        fontSize: '11px',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        backgroundColor: 'var(--bg-surface-raised)',
                        border: '1px solid var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <strong>{fh.time}</strong> · {fh.temp}°C · {fh.humidity}%
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Neighborhood Comparison Table */}
            <div className="glass-card" style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', margin: 0, color: 'var(--text-primary)' }}>
                  Belagavi Area Readings
                </h4>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {[
                    { id: 'elevated', label: 'Highest AQI' },
                    { id: 'cleanest', label: 'Cleanest' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setWardCompareMode(mode.id)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '999px',
                        border: wardCompareMode === mode.id ? '1px solid var(--agent-env, #5D673B)' : '1px solid var(--border-hairline)',
                        backgroundColor: wardCompareMode === mode.id ? 'var(--agent-env-bg, #F4F6EE)' : 'transparent',
                        color: wardCompareMode === mode.id ? 'var(--agent-env, #5D673B)' : 'var(--text-secondary)',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                {(wardCompareMode === 'cleanest' ? wardStats.cleanest : wardStats.elevated).map((w) => {
                  const tone = w.current_aqi > 180 ? '#B91C1C' : w.current_aqi > 100 ? '#B45309' : '#15803D'
                  return (
                    <div
                      key={w.ward_id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        padding: '8px 11px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--bg-surface-raised)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          Ward {w.ward_number}: {w.locality}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                          {w.temperature_celsius || 26.5}°C · {w.noise_db || 55} dB
                        </div>
                      </div>
                      <span style={{ fontSize: '11.5px', fontWeight: 700, color: tone, backgroundColor: `${tone}15`, padding: '2px 8px', borderRadius: '999px', whiteSpace: 'nowrap' }}>
                        {w.current_aqi} AQI
                      </span>
                      <button
                        type="button"
                        onClick={() => jumpToWardOnMap(w.ward_id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          padding: '4px 9px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-hairline)',
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-primary)',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <span>Map</span>
                        <ArrowUpRight size={11} />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* COMMUNITY POLLUTION & NOISE REPORTER */}
          <div className="glass-card" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', margin: 0, color: 'var(--text-primary)' }}>
                Community Dust, Smoke &amp; Noise Reports
              </h4>
              <p style={{ fontSize: '12px', color: 'var(--text-dim)', margin: '2px 0 0 0' }}>
                Spot burning waste, road dust, or heavy loudspeaker noise in Belagavi? Log a quick local alert.
              </p>
            </div>

            <form
              onSubmit={handleSubmitEnvReport}
              style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}
            >
              <select
                aria-label="Select Belagavi locality"
                value={reportArea}
                onChange={(e) => setReportArea(e.target.value)}
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                {REPORT_AREA_MAP.map((item) => (
                  <option key={item.label} value={item.label}>{item.label}</option>
                ))}
              </select>

              <select
                aria-label="Select environmental issue type"
                value={reportIssue}
                onChange={(e) => setReportIssue(e.target.value)}
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                {ISSUE_TYPES.map((issue) => (
                  <option key={issue.label} value={issue.label}>{issue.label}</option>
                ))}
              </select>

              <input
                type="text"
                value={reportNote}
                onChange={(e) => setReportNote(e.target.value)}
                placeholder="Describe street dust, smoke, or noise issue..."
                style={{
                  flex: 1,
                  minWidth: '210px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-primary)',
                  fontSize: '12.5px',
                }}
              />

              <button
                type="submit"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'var(--accent, #930400)',
                  color: '#FFFFFF',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Plus size={14} />
                <span>Log Report</span>
              </button>
            </form>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '10px' }}>
              {combinedReports.length === 0 ? (
                <div style={{ padding: '14px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', fontSize: '12px', color: 'var(--text-dim)' }}>
                  No community environmental reports logged yet. Submit an observation above to notify Eco Guardian and neighbors.
                </div>
              ) : (
                combinedReports.slice(0, 6).map((rep) => {
                  const isVoted = votedReportIds.includes(rep.id)
                  return (
                  <div
                    key={rep.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--bg-surface-raised)',
                      border: '1px solid var(--border-hairline)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                        <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>{rep.area}</span>
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            padding: '2px 7px',
                            borderRadius: '999px',
                            backgroundColor: 'rgba(180, 83, 9, 0.12)',
                            color: '#B45309',
                          }}
                        >
                          {rep.issue}
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                        {rep.note}
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: 'var(--text-dim)' }}>
                      <span>{rep.time}</span>
                      <button
                        type="button"
                        onClick={() => handleVoteEnvReport(rep.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '3px 8px',
                          borderRadius: '999px',
                          border: isVoted ? '1px solid var(--agent-env, #5D673B)' : '1px solid var(--border-hairline)',
                          backgroundColor: isVoted ? 'var(--agent-env-bg, #F4F6EE)' : 'var(--bg-surface)',
                          color: isVoted ? 'var(--agent-env, #5D673B)' : 'var(--text-secondary)',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <ThumbsUp size={11} />
                        <span>{isVoted ? 'Confirmed' : 'Confirm'} ({rep.votes})</span>
                      </button>
                    </div>
                  </div>
                )
              })
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: QUIET SPOTS */}
      {activeSubTab === 'spots' && (
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', margin: 0, color: 'var(--text-primary)' }}>
                Quiet Reading &amp; Work Spots in Belagavi
              </h3>
              <p style={{ fontSize: '12.5px', color: 'var(--text-dim)', margin: '3px 0 0 0' }}>
                Measured noise levels across Belagavi libraries and shaded parks (calm target: under 45 dB)
              </p>
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative' }}>
                <Search size={13} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
                <input
                  type="text"
                  value={spotSearch}
                  onChange={(e) => setSpotSearch(e.target.value)}
                  placeholder="Search area or spot..."
                  style={{ padding: '6px 10px 6px 28px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
                />
              </div>
              <button
                type="button"
                onClick={() => setSpotFilter((v) => (v === 'all' ? 'silent' : 'all'))}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-pill)',
                  border: spotFilter === 'silent' ? '1px solid var(--agent-env, #5D673B)' : '1px solid var(--border-hairline)',
                  backgroundColor: spotFilter === 'silent' ? 'var(--agent-env-bg, #F5F7ED)' : 'transparent',
                  color: spotFilter === 'silent' ? 'var(--agent-env, #5D673B)' : 'var(--text-secondary)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {spotFilter === 'silent' ? 'Showing Under 42 dB' : 'Filter Under 42 dB'}
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '12px' }}>
            {filteredSpots.map((spot) => (
              <div
                key={spot.id}
                style={{
                  padding: '16px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>{spot.name}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>{spot.locality}</div>
                  </div>
                  <span style={{ padding: '3px 9px', borderRadius: '999px', backgroundColor: `${spot.color}18`, color: spot.color, fontWeight: 700, fontSize: '11.5px', whiteSpace: 'nowrap' }}>
                    {spot.noise_db} dB · {spot.status}
                  </span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                  {spot.features.map((feat) => (
                    <span
                      key={feat}
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-pill)',
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {feat}
                    </span>
                  ))}
                </div>

                <div style={{ fontSize: '11px', color: 'var(--text-dim)', borderTop: '1px solid var(--border-hairline)', paddingTop: '8px', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Capacity: <strong>{spot.seats} seats</strong></span>
                  <span style={{ color: spot.color, fontWeight: 600 }}>Open</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: BELAGAVI 58 WARDS MAP */}
      {activeSubTab === 'map' && (
        <div className="glass-card" style={{ padding: '20px', overflow: 'hidden' }}>
          <div style={{ marginBottom: '12px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', margin: 0, color: 'var(--text-primary)' }}>
              Belagavi 58 Wards Air &amp; Noise Map
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-dim)', margin: '2px 0 0 0' }}>
              Click any ward on the map to inspect local air quality and conditions
            </p>
          </div>
          <div style={{ height: '580px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-hairline)' }}>
            <WardMap
              wards={BELAGAVI_58_WARDS}
              selectedWardId={selectedMapWardId}
              onSelectWard={(w) => setSelectedMapWardId(w?.ward_id || null)}
            />
          </div>
        </div>
      )}
    </div>
  )
}
