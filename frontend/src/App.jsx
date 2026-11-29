import React, { useEffect, useState, useCallback } from 'react'
import AppSidebar from './components/dashboard/AppSidebar.jsx'
import AppHeader from './components/dashboard/AppHeader.jsx'
import DashboardMain from './components/dashboard/DashboardMain.jsx'
import AiInsightsPanel from './components/dashboard/AiInsightsPanel.jsx'
import TrafficPanel from './components/TrafficPanel.jsx'
import EventsPanel from './components/EventsPanel.jsx'
import StudentPanel from './components/StudentPanel.jsx'
import EnvironmentPanel from './components/EnvironmentPanel.jsx'
import CityMap from './components/CityMap.jsx'
import HostEventModal from './components/HostEventModal.jsx'
import GeminiAssistantModal from './components/GeminiAssistantModal.jsx'
import AgentNetworkVisualizer from './components/AgentNetworkVisualizer.jsx'
import EnvironmentDashboard from './components/environment/EnvironmentDashboard.jsx'
import { MOCK_OVERVIEW_DATA } from './mockData.js'

import './dashboard-video.css'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

<<<<<<< Updated upstream
=======
const AGENTS = [
  { key: 'traffic', label: '🚦 Traffic Agent', endpoint: '/traffic/status', dev: 'Developer 1' },
  { key: 'events', label: '🎉 Events Agent', endpoint: '/events/nearby', dev: 'Developer 2' },
  { key: 'student', label: '🎓 Student Agent', endpoint: '/student/matches', dev: 'Developer 3' },
  { key: 'environment', label: '🌿 Environment Agent', endpoint: '/environment/status', dev: 'Developer 4 (Active)' },
]

function AgentBox({ label, data, loading, error, dev, onOpenDeepDive }) {
  const isEnv = label.includes('Environment')

  return (
    <div style={{
      background: isEnv ? '#12352C' : '#172033',
      border: isEnv ? '1.5px solid #10B981' : '1px solid rgba(255, 255, 255, 0.08)',
      margin: '12px',
      padding: '20px',
      borderRadius: '10px',
      minWidth: '320px',
      maxWidth: '520px',
      flex: '1 1 340px',
      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
      color: '#F8FAFC'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>{label}</h3>
        <span style={{ fontSize: '11px', color: '#94A3B8', background: 'rgba(255, 255, 255, 0.04)', padding: '2px 8px', borderRadius: '4px' }}>
          {dev}
        </span>
      </div>

      {loading && <p style={{ color: '#94A3B8', fontSize: '13px' }}>Loading agent telemetry...</p>}
      {error && <p style={{ color: '#EF4444', fontSize: '13px' }}>Error: {error}</p>}
      
      {data && (
        <>
          <div style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '8px', display: 'flex', gap: '12px' }}>
            <span>Source: <strong style={{ color: data.source === 'live_api' ? (isEnv ? '#10B981' : '#22C55E') : '#F59E0B' }}>{data.source}</strong></span>
            <span>Status: <strong style={{ color: isEnv ? '#A7F3D0' : '#60A5FA' }}>{data.status}</strong></span>
          </div>
          <pre style={{
            background: isEnv ? '#0B1714' : '#0B1120',
            border: isEnv ? '1px solid rgba(167, 243, 208, 0.15)' : '1px solid rgba(255, 255, 255, 0.05)',
            padding: '12px',
            borderRadius: '6px',
            overflow: 'auto',
            maxHeight: '220px',
            fontSize: '11.5px',
            color: isEnv ? '#A7F3D0' : '#CBD5E1',
            lineHeight: 1.4
          }}>
            {JSON.stringify(data.data, null, 2)}
          </pre>

          {isEnv && (
            <button
              onClick={onOpenDeepDive}
              style={{
                marginTop: '14px',
                width: '100%',
                padding: '9px 16px',
                background: '#10B981',
                border: 'none',
                borderRadius: '6px',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                boxShadow: '0 2px 10px rgba(16, 185, 129, 0.35)'
              }}
            >
              <span>Launch 58 Wards Environmental Intelligence Platform &rarr;</span>
            </button>
          )}
        </>
      )}
    </div>
  )
}

const FALLBACK_DATA = {
  traffic: {
    agent: 'traffic',
    status: 'ok',
    timestamp: new Date().toISOString(),
    location: { lat: 15.8497, lng: 74.4977 },
    data: { congestion_level: 'moderate', average_speed_kmh: 32.5, active_incidents: 1 },
    alerts: [{ level: 'info', message: 'Moderate traffic near College Road.' }],
    source: 'csv_fallback'
  },
  events: {
    agent: 'events',
    status: 'ok',
    timestamp: new Date().toISOString(),
    location: { lat: 15.8497, lng: 74.4977 },
    data: { upcoming_events: [{ title: 'KLE Tech Fest 2024', venue: 'KLE Technological University', attendance: 'high' }] },
    alerts: [{ level: 'info', message: 'High-attendance event active.' }],
    source: 'stub'
  },
  student: {
    agent: 'student',
    status: 'ok',
    timestamp: new Date().toISOString(),
    location: { lat: 15.8497, lng: 74.4977 },
    data: { study_spots: 4, safe_transit_routes: 3, student_density: 'medium' },
    alerts: [{ level: 'info', message: 'Campus transit operating normally.' }],
    source: 'stub'
  },
  environment: {
    agent: 'environment',
    status: 'ok',
    timestamp: new Date().toISOString(),
    location: { lat: 15.8497, lng: 74.4977 },
    data: { aqi: 84.0, aqi_category: 'Moderate', temperature_celsius: 26.4, humidity_percent: 68 },
    alerts: [{ level: 'info', message: 'Continuous urban environmental monitoring active.' }],
    source: 'live_api'
  }
}

>>>>>>> Stashed changes
export default function App() {
  const [activeTab, setActiveTab] = useState('overview') // 'overview' | 'student' | 'events' | 'traffic' | 'environment' | 'agents_core' | 'map'
  const [searchQuery, setSearchQuery] = useState('')
  const [isHostModalOpen, setIsHostModalOpen] = useState(false)
  const [isGeminiModalOpen, setIsGeminiModalOpen] = useState(false)

  const [theme, setTheme] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search)
        const paramTheme = params.get('theme')
        if (paramTheme === 'light' || paramTheme === 'dark') {
          return paramTheme
        }
      }
      return localStorage.getItem('urbanpulse_theme') || 'light'
    } catch {
      return 'light'
    }
  })

  const [overview, setOverview] = useState(null)
  const [eventsData, setEventsData] = useState(null)
  const [trafficData, setTrafficData] = useState(null)
  const [agentSources, setAgentSources] = useState({
    traffic: 'csv_fallback',
    events: 'csv_fallback',
    student: 'stub',
    environment: 'csv_fallback',
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isMock, setIsMock] = useState(false)

  // Apply theme to document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem('urbanpulse_theme', theme)
    } catch {}
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      // 1. Fetch main /overview
      const res = await fetch(`${API_BASE}/overview`)
      if (!res.ok) {
        throw new Error(`Overview returned HTTP ${res.status}`)
      }
      const json = await res.json()
      setOverview(json)
      setIsMock(false)

      if (json?.data?.traffic) {
        setTrafficData(json.data.traffic)
      }

      // Update environment source from overview payload if present
      if (json?.data?.environment?.source) {
        setAgentSources((prev) => ({
          ...prev,
          environment: json.data.environment.source,
        }))
      }

      // 2. Fetch /events/nearby to get the full dataset & honest source
      try {
        const eventsRes = await fetch(`${API_BASE}/events/nearby?radius_km=25&limit=50`)
        if (eventsRes.ok) {
          const eventsJson = await eventsRes.json()
          setEventsData(eventsJson.data)
          if (eventsJson.source) {
            setAgentSources((prev) => ({ ...prev, events: eventsJson.source }))
          }
        }
      } catch (e) {
        console.warn('Could not load specific /events/nearby endpoint:', e)
      }

      // 3. Fetch /traffic/status
      try {
        const trafficRes = await fetch(`${API_BASE}/traffic/status`)
        if (trafficRes.ok) {
          const tJson = await trafficRes.json()
          if (tJson.data) {
            setTrafficData(tJson.data)
          }
          if (tJson.source) {
            setAgentSources((prev) => ({ ...prev, traffic: tJson.source }))
          }
        }
      } catch {}
    } catch (err) {
      console.warn('Backend unavailable, engaging elegant fallback:', err)
      setError('Backend telemetry unavailable. Engaging baseline projection.')
      setOverview(MOCK_OVERVIEW_DATA)
      setEventsData(MOCK_OVERVIEW_DATA.data.events)
      setTrafficData(MOCK_OVERVIEW_DATA.data.traffic)
      setIsMock(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // If user opens the 58-Ward environment platform
  if (activeTab === 'environment') {
    return (
      <EnvironmentDashboard
        onBackToOrchestrator={() => setActiveTab('overview')}
      />
    )
  }

  // Extract agent payloads gracefully
  const resolvedTrafficData = trafficData || overview?.data?.traffic
  const envData = overview?.data?.environment
  const studentData = overview?.data?.student
  const resolvedEvents = eventsData || overview?.data?.events
  const alerts = overview?.alerts || []

  return (
<<<<<<< Updated upstream
    <div className="video-dashboard-layout">
      {/* 1. Left Fixed Sidebar */}
      <AppSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenHostModal={() => setIsHostModalOpen(true)}
        onOpenGeminiModal={() => setIsGeminiModalOpen(true)}
        theme={theme}
      />

      {/* Main Column (Header + Dynamic Stage) */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, height: '100vh', overflow: 'hidden' }}>
        {/* 2. Top Header matching Video Frame 5 & 6 */}
        <AppHeader
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onRefresh={fetchData}
          loading={loading}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenGeminiModal={() => setIsGeminiModalOpen(true)}
          alertCount={alerts.length || 3}
        />

        {/* 3. Center Area (Dashboard Stage) */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* Main Content Area */}
          {activeTab === 'overview' && (
            <DashboardMain
              overview={overview}
              eventsData={resolvedEvents}
              trafficData={resolvedTrafficData}
              envData={envData}
              studentData={studentData}
              alerts={alerts}
              onOpenHostModal={() => setIsHostModalOpen(true)}
              onOpenGeminiModal={() => setIsGeminiModalOpen(true)}
              onSelectTab={setActiveTab}
              theme={theme}
              agentSources={agentSources}
            />
          )}

          {activeTab === 'student' && (
            <div style={{ flex: 1, padding: '28px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>Student Connectivity & Peer Matcher</h2>
                <button
                  onClick={() => setActiveTab('overview')}
                  style={{ background: 'transparent', border: theme === 'light' ? '1px solid #CBD5E1' : '1px solid #334155', color: theme === 'light' ? '#0F172A' : '#F8FAFC', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}
                >
                  &larr; Back to Dashboard
                </button>
              </div>
              <StudentPanel
                data={studentData}
                loading={loading && !overview}
                error={!studentData && !loading ? 'No peer network telemetry available.' : null}
              />
            </div>
          )}

          {activeTab === 'events' && (
            <div style={{ flex: 1, padding: '28px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>Discover Gatherings & Campus Activities</h2>
                <button
                  onClick={() => setActiveTab('overview')}
                  style={{ background: 'transparent', border: theme === 'light' ? '1px solid #CBD5E1' : '1px solid #334155', color: theme === 'light' ? '#0F172A' : '#F8FAFC', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}
                >
                  &larr; Back to Dashboard
                </button>
              </div>
              <EventsPanel
                data={resolvedEvents}
                loading={loading && !overview}
                error={!resolvedEvents && !loading ? 'No gathering telemetry available.' : null}
              />
            </div>
          )}

          {activeTab === 'traffic' && (
            <div style={{ flex: 1, padding: '28px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>Traffic Intelligence & Corridor Congestion</h2>
                <button
                  onClick={() => setActiveTab('overview')}
                  style={{ background: 'transparent', border: theme === 'light' ? '1px solid #CBD5E1' : '1px solid #334155', color: theme === 'light' ? '#0F172A' : '#F8FAFC', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}
                >
                  &larr; Back to Dashboard
                </button>
              </div>
              <TrafficPanel
                data={resolvedTrafficData}
                loading={loading && !overview}
                error={!resolvedTrafficData && !loading ? 'No traffic telemetry available.' : null}
              />
            </div>
          )}

          {activeTab === 'agents_core' && (
            <div style={{ flex: 1, padding: '28px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>Four Intelligent Agents · Autonomous Architecture</h2>
                <button
                  onClick={() => setActiveTab('overview')}
                  style={{ background: 'transparent', border: theme === 'light' ? '1px solid #CBD5E1' : '1px solid #334155', color: theme === 'light' ? '#0F172A' : '#F8FAFC', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}
                >
                  &larr; Back to Dashboard
                </button>
              </div>
              <AgentNetworkVisualizer
                agentSources={agentSources}
                onSelectAgent={setActiveTab}
                onOpenGeminiModal={() => setIsGeminiModalOpen(true)}
              />
            </div>
          )}

          {activeTab === 'map' && (
            <div style={{ flex: 1, padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ width: '16px', height: '2px', backgroundColor: 'var(--accent)' }} />
                  <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--accent)' }}>
                    Geospatial Telemetry Mesh
                  </span>
                </div>
                <button
                  onClick={() => setActiveTab('overview')}
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                    color: 'var(--text-primary)',
                    padding: '6px 16px',
                    borderRadius: 'var(--radius-pill)',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: 700,
                    transition: 'all 0.15s ease',
                  }}
                >
                  &larr; Back to Dashboard
                </button>
              </div>
              <div style={{ flex: 1, minHeight: '620px', borderRadius: 'var(--radius-xl)', overflow: 'hidden', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', padding: '20px 24px' }}>
                <CityMap
                  events={resolvedEvents}
                  trafficData={resolvedTrafficData}
                  theme={theme}
                  onOpenGeminiModal={() => setIsGeminiModalOpen(true)}
                  onOpenHostModal={() => setIsHostModalOpen(true)}
                />
              </div>
            </div>
          )}
        </div>
=======
    <div style={{
      background: '#0B1120',
      minHeight: '100vh',
      color: '#F8FAFC',
      padding: '24px 32px'
    }}>
      {/* Header with Switcher */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        paddingBottom: '20px',
        marginBottom: '24px'
      }}>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '24px', fontWeight: 700, color: '#F8FAFC' }}>
            🌆 UrbanPulse Multi-Agent Orchestrator
          </h1>
          <p style={{ margin: 0, fontSize: '13px', color: '#94A3B8' }}>
            Multi-agent AI platform for smart urban life — Belagavi, Karnataka
          </p>
        </div>

        <button
          onClick={() => setViewMode('environment')}
          style={{
            padding: '10px 20px',
            background: 'linear-gradient(135deg, #10B981 0%, #064E3B 100%)',
            border: 'none',
            borderRadius: '8px',
            color: '#FFFFFF',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 4px 15px rgba(16, 185, 129, 0.35)'
          }}
        >
          🌿 Switch to Environment Intelligence Platform &rarr;
        </button>
>>>>>>> Stashed changes
      </div>

      {/* Host Event Slide-over Modal Form */}
      <HostEventModal
        isOpen={isHostModalOpen}
        onClose={() => setIsHostModalOpen(false)}
        onEventCreated={fetchData}
      />

      {/* Gemini AI Urban Assistant Modal */}
      <GeminiAssistantModal
        isOpen={isGeminiModalOpen}
        onClose={() => setIsGeminiModalOpen(false)}
      />
    </div>
  )
}
