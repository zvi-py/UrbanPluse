import React, { useEffect, useState, useCallback, useMemo } from 'react'
import 'leaflet/dist/leaflet.css'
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
import AgentChatbotModal from './components/AgentChatbotModal.jsx'
import GeminiAssistantModal from './components/GeminiAssistantModal.jsx'
import DraggableAgentCompanions from './components/DraggableAgentCompanions.jsx'
import MobileBottomNav from './components/MobileBottomNav.jsx'
import AgentNetworkVisualizer from './components/AgentNetworkVisualizer.jsx'
import EnvironmentDashboard from './components/environment/EnvironmentDashboard.jsx'
import ProfileDataVaultModal from './components/dashboard/ProfileDataVaultModal.jsx'
import LoginGate from './components/LoginGate.jsx'
import CreateProfileModal from './components/community/CreateProfileModal.jsx'
import ProfileModal from './components/community/ProfileModal.jsx'
import NotificationsModal from './components/community/NotificationsModal.jsx'
import CityCheckPanel from './components/community/CityCheckPanel.jsx'
import { dataService } from './services/dataService.js'
import { MOCK_OVERVIEW_DATA } from './mockData.js'
import { API_BASE } from './utils/apiConfig.js'

import './dashboard-video.css'

export default function App() {
  const [activeTab, setActiveTab] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search)
        const tab = params.get('tab')
        if (tab && ['overview', 'student', 'events', 'traffic', 'environment', 'agents_core', 'map'].includes(tab)) {
          return tab
        }
      }
    } catch {}
    return 'overview'
  }) // 'overview' | 'student' | 'events' | 'traffic' | 'environment' | 'agents_core' | 'map'
  const [searchQuery, setSearchQuery] = useState('')
  const [isHostModalOpen, setIsHostModalOpen] = useState(false)
  const [isAssistantModalOpen, setIsAssistantModalOpen] = useState(false)
  const [isDataVaultOpen, setIsDataVaultOpen] = useState(false)
  const [profileModalUsername, setProfileModalUsername] = useState(null)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [studentSubView, setStudentSubView] = useState('feed')
  const [dmTargetUser, setDmTargetUser] = useState(null)
  const [communityTick, setCommunityTick] = useState(0)

  useEffect(() => {
    return dataService.subscribe(() => setCommunityTick((t) => t + 1))
  }, [])

  const currentProfile = dataService.getCurrentProfile()
  const unreadDms = dataService.getDmUnreadCount()
  const unreadNotifications = dataService.getUnreadNotificationCount()

  const handleOpenProfile = useCallback((username) => {
    const target = username || dataService.getCurrentUsername()
    if (target) setProfileModalUsername(target)
  }, [])

  const handleStartDm = useCallback((username) => {
    setDmTargetUser(username)
    setStudentSubView('dms')
    setActiveTab('student')
  }, [])
  const [activeChatAgent, setActiveChatAgent] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search)
        const agentParam = params.get('agent')
        if (agentParam && ['traffic', 'events', 'student', 'environment'].includes(agentParam)) {
          return agentParam
        }
      }
    } catch {}
    return null
  }) // null | 'traffic' | 'events' | 'student' | 'environment'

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

  const [overview, setOverview] = useState(MOCK_OVERVIEW_DATA)
  const [eventsData, setEventsData] = useState(MOCK_OVERVIEW_DATA?.data?.events)
  const [trafficData, setTrafficData] = useState(MOCK_OVERVIEW_DATA?.data?.traffic)
  const [agentSources, setAgentSources] = useState({
    traffic: 'csv_fallback',
    events: 'csv_fallback',
    student: 'stub',
    environment: 'csv_fallback',
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isMock, setIsMock] = useState(false)
  const [eventRefreshTick, setEventRefreshTick] = useState(0)
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      return typeof window !== 'undefined' && sessionStorage.getItem('urbanpulse_auth') === 'ZSVR_VERIFIED'
    } catch {
      return false
    }
  })

  const handleUnlock = useCallback(() => {
    try {
      sessionStorage.setItem('urbanpulse_auth', 'ZSVR_VERIFIED')
    } catch {}
    setIsAuthenticated(true)
  }, [])

  const handleLock = useCallback(() => {
    try {
      sessionStorage.removeItem('urbanpulse_auth')
    } catch {}
    setIsAuthenticated(false)
  }, [])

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
      setEventRefreshTick((t) => t + 1)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Extract agent payloads gracefully and merge locally hosted events from Data Vault
  const resolvedTrafficData = trafficData || overview?.data?.traffic
  const envData = overview?.data?.environment
  const studentData = overview?.data?.student
  const resolvedEvents = useMemo(() => {
    const base = eventsData || overview?.data?.events
    let localHosted = []
    try {
      const raw = localStorage.getItem('urbanpulse_hosted_events')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) localHosted = parsed
      }
    } catch {}
    if (!localHosted.length) return base
    if (Array.isArray(base)) return [...localHosted, ...base]
    const list = Array.isArray(base?.events) ? base.events : []
    return { ...(base || {}), events: [...localHosted, ...list] }
  }, [eventsData, overview, eventRefreshTick])
  const alerts = overview?.alerts || []

  // Derive per-agent signal alerts from live telemetry
  const signals = useMemo(() => {
    const sigs = {}

    // Rover signal: high congestion or active corridor incident
    const hasTrafficAlert = Boolean(
      resolvedTrafficData?.high_congestion ||
      resolvedTrafficData?.congestion_level === 'high' ||
      resolvedTrafficData?.locations?.some(
        (l) => l.congestion_score >= 0.75 || (l.incident && l.incident !== 'none')
      )
    )
    if (hasTrafficAlert) {
      sigs.traffic = 'High congestion bottleneck detected on Khade Bazar / Market Area corridor.'
    }

    // Scout signal: event with high attendance
    const rawEvents = Array.isArray(resolvedEvents?.events)
      ? resolvedEvents.events
      : Array.isArray(resolvedEvents)
      ? resolvedEvents
      : []
    const highEvent = rawEvents.find(
      (e) => e.high_attendance || (e.expected_attendance && e.expected_attendance >= 2000)
    )
    if (highEvent) {
      sigs.events = `Major crowd gathering: ${highEvent.title} (~${highEvent.expected_attendance || '2,000+'} attendees) at ${highEvent.venue || 'Belagavi'}.`
    }

    // Scholar signal: verified student peer matches
    const matchCount = studentData?.matches?.length || studentData?.all_matches?.length || 0
    if (matchCount > 0) {
      sigs.student = `${matchCount} verified collegiate peer matches available across SGBIT, KLE Tech & KLS GIT.`
    }

    // Guardian signal: environmental anomaly or elevated AQI
    const hasEnvAlert = Boolean(
      envData?.anomaly_detected ||
      (envData?.active_anomalies_count && envData.active_anomalies_count > 0) ||
      (envData?.aqi && envData.aqi > 55)
    )
    if (hasEnvAlert) {
      sigs.environment = 'Campus Climate alert: fresh air & quiet study spots monitored across Belagavi student zones.'
    }

    return sigs
  }, [resolvedTrafficData, resolvedEvents, studentData, envData])

  if (!isAuthenticated) {
    return (
      <LoginGate
        onUnlock={handleUnlock}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    )
  }

  return (
    <>
      <div className="video-dashboard-layout">
        {/* 1. Left Fixed Sidebar */}
        <AppSidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenHostModal={() => setIsHostModalOpen(true)}
          onOpenChat={(agent) => setActiveChatAgent(agent || 'traffic')}
          onOpenProfile={() => handleOpenProfile()}
          currentProfile={currentProfile}
          unreadDms={unreadDms}
          theme={theme}
        />

      {/* Main Column (Header + Dynamic Stage) */}
      <div className="app-main-column" style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, height: '100vh', overflow: 'hidden' }}>
        {/* 2. Top Header */}
        <AppHeader
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onRefresh={fetchData}
          loading={loading}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenChat={(agent) => setActiveChatAgent(agent || 'traffic')}
          onOpenAssistant={() => setIsAssistantModalOpen(true)}
          onOpenProfile={() => handleOpenProfile()}
          currentProfile={currentProfile}
          unreadNotifications={unreadNotifications}
          onOpenNotifications={() => setIsNotificationsOpen(true)}
          onLock={handleLock}
          alertCount={alerts.length || 3}
        />

        {/* 3. Center Area (Dashboard Stage) */}
        <div className="app-stage-container" style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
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
              onOpenChat={(agent) => setActiveChatAgent(agent || 'traffic')}
              onSelectTab={setActiveTab}
              theme={theme}
              agentSources={agentSources}
            />
          )}

          {activeTab === 'student' && (
            <div style={{ flex: 1, padding: '24px 28px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                    Belagavi Student Community · Feed, Rooms, People &amp; DMs
                  </h2>
                  <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '2px' }}>
                    Share tickets, find project partners, plan meetups with City Check, and message peers across Belagavi
                  </div>
                </div>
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
                onOpenChat={(agent) => setActiveChatAgent(agent || 'student')}
                activeSubView={studentSubView}
                onChangeSubView={setStudentSubView}
                dmTargetUser={dmTargetUser}
                onClearDmTarget={() => setDmTargetUser(null)}
                onOpenProfile={handleOpenProfile}
                onStartDm={handleStartDm}
                renderPostCityCheck={(post, onUseAlt) => (
                  <CityCheckPanel
                    lat={post.lat}
                    lng={post.lng}
                    area={post.area}
                    start={post.dateTime}
                    purpose={post.type === 'ticket' ? 'ticket' : post.type === 'project' ? 'project' : 'meetup'}
                    skills={post.tags || []}
                    onSelectAlternative={onUseAlt}
                  />
                )}
                renderComposerCityCheck={({ lat, lng, start, purpose, skills, onSelectAlternative }) => (
                  <CityCheckPanel
                    lat={lat}
                    lng={lng}
                    start={start}
                    purpose={purpose}
                    skills={skills}
                    onSelectAlternative={onSelectAlternative}
                    autoRun
                    title="Live City Check Preview"
                  />
                )}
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
                trafficData={resolvedTrafficData}
                theme={theme}
                loading={loading && !overview}
                error={!resolvedEvents && !loading ? 'No gathering telemetry available.' : null}
                onOpenHostModal={() => setIsHostModalOpen(true)}
                onOpenProfile={handleOpenProfile}
                onOpenChat={(agent) => setActiveChatAgent(agent || 'events')}
                renderCityCheck={(ev) => (
                  <CityCheckPanel
                    lat={ev.lat}
                    lng={ev.lng}
                    area={ev.area || ev.venue}
                    start={ev.start || ev.start_datetime}
                    end={ev.end || ev.end_datetime}
                    purpose="meetup"
                    autoRun
                    title="4-Agent Impact & Quieter Nearby Options"
                  />
                )}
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
                onOpenChat={(agent) => setActiveChatAgent(agent || 'traffic')}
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
                  onOpenChat={(agent) => setActiveChatAgent(agent || 'traffic')}
                  onOpenHostModal={() => setIsHostModalOpen(true)}
                />
              </div>
            </div>
          )}

          {activeTab === 'environment' && (
            <div style={{ flex: 1, padding: '24px 28px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                    Campus Climate, Fresh Air & Quiet Study Spots
                  </h2>
                  <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '2px' }}>
                    Real-time Air Quality (AQI), weather forecasts, library quiet zones, and campus environmental intelligence
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('overview')}
                  style={{ background: 'transparent', border: theme === 'light' ? '1px solid #CBD5E1' : '1px solid #334155', color: theme === 'light' ? '#0F172A' : '#F8FAFC', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}
                >
                  &larr; Back to Dashboard
                </button>
              </div>
              <EnvironmentPanel
                data={envData}
                loading={loading && !overview}
                error={!envData && !loading ? 'No environmental telemetry available.' : null}
                theme={theme}
                onOpenChat={(agent) => setActiveChatAgent(agent || 'environment')}
              />
            </div>
          )}
            </div>
          </div>
        </div>

      {/* 4. Live Draggable 3D Mascot Companions (Click to chat, drag anywhere) */}
      <DraggableAgentCompanions
        signals={signals}
        onOpenChat={(agent) => setActiveChatAgent(agent || 'traffic')}
      />

      {/* 5. Domain-Specialized Mascot Chatbot Modal */}
      <AgentChatbotModal
        isOpen={Boolean(activeChatAgent)}
        onClose={() => setActiveChatAgent(null)}
        agent={activeChatAgent || 'traffic'}
        onSelectAgent={(ag) => setActiveChatAgent(ag)}
      />

      {/* 6. Host Event Slide-over Modal Form */}
      <HostEventModal
        isOpen={isHostModalOpen}
        onClose={() => setIsHostModalOpen(false)}
        onEventCreated={fetchData}
      />

      {/* 7. Multi-Agent All-City Executive Briefing Assistant */}
      <GeminiAssistantModal
        isOpen={isAssistantModalOpen}
        onClose={() => setIsAssistantModalOpen(false)}
      />

      {/* 8. First-Run Create Profile Gate */}
      <CreateProfileModal
        isOpen={!currentProfile}
        onComplete={() => setCommunityTick((t) => t + 1)}
      />

      {/* 9. Instagram + LinkedIn Style Profile Modal */}
      <ProfileModal
        isOpen={Boolean(profileModalUsername)}
        username={profileModalUsername}
        onClose={() => setProfileModalUsername(null)}
        onOpenProfile={handleOpenProfile}
        onStartDm={handleStartDm}
        onOpenDataVault={() => {
          setProfileModalUsername(null)
          setIsDataVaultOpen(true)
        }}
      />

      {/* 10. Notifications Drawer */}
      <NotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        onSelectNotification={(n) => {
          setIsNotificationsOpen(false)
          if (n.type === 'follow' && n.target_id) {
            handleOpenProfile(n.target_id)
          } else {
            setStudentSubView('feed')
            setActiveTab('student')
          }
        }}
      />

      {/* 11. Student Profile & Local Data Storage Vault Modal */}
      <ProfileDataVaultModal
        isOpen={isDataVaultOpen}
        onClose={() => setIsDataVaultOpen(false)}
      />

      {/* 9. Mobile Bottom Navigation Bar (Phones only, ≤768px) */}
      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenHostModal={() => setIsHostModalOpen(true)}
        onOpenChat={(agent) => setActiveChatAgent(agent || 'traffic')}
      />
    </>
  )
}
