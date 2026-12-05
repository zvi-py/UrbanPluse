import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import 'leaflet/dist/leaflet.css'
import AppSidebar from './components/dashboard/AppSidebar.jsx'
import AppHeader from './components/dashboard/AppHeader.jsx'
import TrafficPanel from './components/TrafficPanel.jsx'
import EventsPanel from './components/EventsPanel.jsx'
import StudentPanel from './components/StudentPanel.jsx'
import EnvironmentPanel from './components/EnvironmentPanel.jsx'
import HostEventModal from './components/HostEventModal.jsx'
import AgentChatbotModal from './components/AgentChatbotModal.jsx'
import GeminiAssistantModal from './components/GeminiAssistantModal.jsx'
import DraggableAgentCompanions from './components/DraggableAgentCompanions.jsx'
import AgentOnboardingBrief from './components/AgentOnboardingBrief.jsx'
import HomeQuickTour from './components/HomeQuickTour.jsx'
import WelcomeMenu from './components/WelcomeMenu.jsx'
import MobileBottomNav from './components/MobileBottomNav.jsx'
import ProfileDataVaultModal from './components/dashboard/ProfileDataVaultModal.jsx'
import SettingsModal from './components/dashboard/SettingsModal.jsx'
import LoginGate from './components/LoginGate.jsx'
import CreateProfileModal from './components/community/CreateProfileModal.jsx'
import ProfileModal from './components/community/ProfileModal.jsx'
import PostComposerModal from './components/community/PostComposerModal.jsx'
import NotificationsModal from './components/community/NotificationsModal.jsx'
import CityCheckPanel from './components/community/CityCheckPanel.jsx'
import { dataService } from './services/dataService.js'
import { MOCK_OVERVIEW_DATA } from './mockData.js'
import { API_BASE, hasBackendApi } from './utils/apiConfig.js'

import './dashboard-video.css'

const VALID_TABS = ['home', 'student', 'events', 'traffic', 'environment']

function normalizeTab(tab) {
  if (tab === 'map') return 'traffic'
  if (tab === 'overview') return 'home'
  if (tab === 'agents_core') return 'home'
  return VALID_TABS.includes(tab) ? tab : 'student'
}

export default function App() {
  const [activeTab, setActiveTab] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search)
        const tab = params.get('tab')
        if (tab) return normalizeTab(tab)
      }
    } catch {}
    return 'student'
  }) // 'student' | 'events' | 'traffic' | 'environment' | 'home'
  const handleSelectTab = useCallback((tab, subView = null) => {
    const nextTab = normalizeTab(tab)
    if (nextTab === 'student') {
      setStudentSubView(subView || 'feed')
      if (subView !== 'dms') setDmTargetUser(null)
    }
    setActiveTab(nextTab)
    if (typeof window !== 'undefined') {
      try {
        window.scrollTo({ top: 0, behavior: 'instant' })
      } catch {
        window.scrollTo(0, 0)
      }
      document.querySelectorAll('.app-main-column, .app-tab-stage').forEach((el) => {
        el.scrollTop = 0
      })
    }
  }, [])
  const [isHostModalOpen, setIsHostModalOpen] = useState(false)
  const [isPostModalOpen, setIsPostModalOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isAssistantModalOpen, setIsAssistantModalOpen] = useState(false)
  const [isDataVaultOpen, setIsDataVaultOpen] = useState(false)
  const [profileModalUsername, setProfileModalUsername] = useState(null)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [studentSubView, setStudentSubView] = useState('feed')
  const [dmTargetUser, setDmTargetUser] = useState(null)
  const [globalSelectedEvent, setGlobalSelectedEvent] = useState(null)
  const [globalFeedSearch, setGlobalFeedSearch] = useState('')
  const [globalWardId, setGlobalWardId] = useState(null)
  const [communityTick, setCommunityTick] = useState(0)
  const latestEventsRef = useRef([])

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
  const [showAgentBrief, setShowAgentBrief] = useState(false)
  const [showHomeTour, setShowHomeTour] = useState(false)

  const shouldShowIntro = useCallback(() => {
    try {
      if (typeof window !== 'undefined') {
        const p = new URLSearchParams(window.location.search)
        if (p.get('skip_intro') === 'true') return false
        return sessionStorage.getItem('up_agent_brief_seen') !== '1'
      }
    } catch {}
    return true
  }, [])

  const shouldShowHomeTour = useCallback(() => {
    try {
      if (typeof window !== 'undefined') {
        const p = new URLSearchParams(window.location.search)
        if (p.get('skip_intro') === 'true') return false
        return sessionStorage.getItem('up_home_tour_seen') !== '1'
      }
    } catch {}
    return true
  }, [])

  const handleUnlock = useCallback(() => {
    try {
      sessionStorage.setItem('urbanpulse_auth', 'ZSVR_VERIFIED')
    } catch {}
    setIsAuthenticated(true)
    if (dataService.getCurrentProfile()) {
      if (shouldShowIntro()) {
        setShowAgentBrief(true)
      } else if (shouldShowHomeTour()) {
        setShowHomeTour(true)
      }
    }
  }, [shouldShowIntro, shouldShowHomeTour])

  const handleCloseAgentBrief = useCallback(() => {
    setShowAgentBrief(false)
    if (activeTab === 'home' && shouldShowHomeTour()) {
      setShowHomeTour(true)
    }
  }, [activeTab, shouldShowHomeTour])

  const handleLock = useCallback(() => {
    try {
      sessionStorage.removeItem('urbanpulse_auth')
      sessionStorage.removeItem('up_agent_brief_seen')
      sessionStorage.removeItem('up_home_tour_seen')
    } catch {}
    setShowAgentBrief(false)
    setShowHomeTour(false)
    setIsAuthenticated(false)
  }, [])

  const handleLogout = useCallback(() => {
    dataService.signOutCurrentUser()
    try {
      sessionStorage.removeItem('urbanpulse_auth')
      sessionStorage.removeItem('up_agent_brief_seen')
      sessionStorage.removeItem('up_home_tour_seen')
      if (typeof window !== 'undefined' && window.location.search) {
        window.history.replaceState({}, '', window.location.pathname)
      }
    } catch {}
    setIsHostModalOpen(false)
    setIsPostModalOpen(false)
    setIsSettingsOpen(false)
    setIsAssistantModalOpen(false)
    setIsDataVaultOpen(false)
    setIsNotificationsOpen(false)
    setProfileModalUsername(null)
    setActiveChatAgent(null)
    setShowAgentBrief(false)
    setShowHomeTour(false)
    setDmTargetUser(null)
    setGlobalSelectedEvent(null)
    setGlobalFeedSearch('')
    setStudentSubView('feed')
    setActiveTab('student')
    setCommunityTick((t) => t + 1)
    setIsAuthenticated(false)
  }, [])

  const handleNavigateFromChat = useCallback((href) => {
    try {
      const url = new URL(href, window.location.origin)
      const tab = url.searchParams.get('tab')
      const sub = url.searchParams.get('sub')
      const eventParam = url.searchParams.get('event')
      if (eventParam) {
        const needle = decodeURIComponent(eventParam).trim().toLowerCase()
        const pool = [
          ...(Array.isArray(latestEventsRef.current) ? latestEventsRef.current : []),
          ...(dataService.listEvents({ includePending: false }) || []),
        ]
        const found =
          pool.find((ev) => String(ev?.id || ev?.event_id || '').toLowerCase() === needle) ||
          pool.find((ev) => String(ev?.title || '').toLowerCase().includes(needle))
        if (found) setGlobalSelectedEvent(found)
      }
      if (tab) {
        const normalized = normalizeTab(tab)
        if (normalized === 'student' && sub === 'chat') {
          setStudentSubView('chat')
        } else if (normalized === 'student') {
          setStudentSubView('feed')
        }
        if (normalized === 'environment' && sub === 'map') {
          setGlobalWardId(1)
        }
        setActiveTab(normalized)
        setActiveChatAgent(null)
      }
    } catch {}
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
      if (!hasBackendApi()) {
        setOverview(MOCK_OVERVIEW_DATA)
        setEventsData(MOCK_OVERVIEW_DATA.data.events)
        setTrafficData(MOCK_OVERVIEW_DATA.data.traffic)
        setIsMock(true)
        setLoading(false)
        setEventRefreshTick((t) => t + 1)
        return
      }
      // 1. Fetch main /overview
      const res = await fetch(`${API_BASE}/overview`)
      const ct = res.headers.get('content-type') || ''
      if (!res.ok || !ct.includes('application/json')) {
        throw new Error(`Overview unavailable (${res.status})`)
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
        const eCt = eventsRes.headers.get('content-type') || ''
        if (eventsRes.ok && eCt.includes('application/json')) {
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
        const tCt = trafficRes.headers.get('content-type') || ''
        if (trafficRes.ok && tCt.includes('application/json')) {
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
  latestEventsRef.current = Array.isArray(resolvedEvents)
    ? resolvedEvents
    : Array.isArray(resolvedEvents?.events)
    ? resolvedEvents.events
    : []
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
        {/* 1. Left Fixed Sidebar (hidden on clean full-width Home welcome menu) */}
        {activeTab !== 'home' && (
          <AppSidebar
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            onOpenHostModal={() => setIsHostModalOpen(true)}
            onOpenPostModal={() => setIsPostModalOpen(true)}
            onOpenProfile={handleOpenProfile}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onLock={handleLock}
            onLogout={handleLogout}
            currentProfile={currentProfile}
            unreadDms={unreadDms}
          />
        )}

      {/* Main Column (Header + Dynamic Stage) */}
      <div className="app-main-column" style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, height: '100vh', overflow: 'hidden' }}>
        {/* 2. Top Header */}
        <AppHeader
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenProfile={handleOpenProfile}
          currentProfile={currentProfile}
          unreadNotifications={unreadNotifications}
          onOpenNotifications={() => setIsNotificationsOpen(true)}
          onLock={handleLock}
          onLogout={handleLogout}
          trafficLocations={resolvedTrafficData?.locations || []}
          backendEvents={resolvedEvents?.events || (Array.isArray(resolvedEvents) ? resolvedEvents : [])}
          onSelectSearchEvent={(ev) => {
            setGlobalSelectedEvent(ev)
            setActiveTab('events')
          }}
          onSelectSearchPost={(post) => {
            setGlobalFeedSearch(post?.title || '')
            setStudentSubView('feed')
            setActiveTab('student')
          }}
          onSelectSearchTraffic={() => setActiveTab('traffic')}
          onSelectSearchWard={(ward) => {
            setGlobalWardId(ward?.ward_id || null)
            setActiveTab('environment')
          }}
        />

        {/* 3. Center Area (Dashboard Stage) */}
        <div className="app-stage-container" style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* Main Content Area */}
          {activeTab === 'home' && (
            <WelcomeMenu
              currentProfile={currentProfile}
              unreadDms={unreadDms}
              onSelectTab={handleSelectTab}
              onOpenChatSubView={setStudentSubView}
              onOpenAgentChat={(ag) => setActiveChatAgent(ag || 'traffic')}
              onOpenProfile={handleOpenProfile}
              onStartHomeTour={() => setShowHomeTour(true)}
              theme={theme}
            />
          )}

          {activeTab === 'student' && (
            <div className="app-tab-stage" style={{ flex: 1, padding: '24px 28px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '18px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                  Feed &amp; Live Chat
                </h2>
                <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '2px' }}>
                  Browse articles &amp; updates, swap passes, run City Check, or switch to live peer chat rooms
                </div>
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
                initialFeedSearch={globalFeedSearch}
                onClearInitialFeedSearch={() => setGlobalFeedSearch('')}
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
            <div className="app-tab-stage" style={{ flex: 1, padding: '24px 28px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '18px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                  Events &amp; Local Clubs
                </h2>
                <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '2px' }}>
                  Live hackathons, fests, workshops &amp; clubs across Belagavi, Hubballi-Dharwad, Goa, Kolhapur, Bengaluru &amp; Pune
                </div>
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
                initialSelectedEvent={globalSelectedEvent}
                onClearInitialSelectedEvent={() => setGlobalSelectedEvent(null)}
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
            <div className="app-tab-stage" style={{ flex: 1, padding: '24px 28px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '18px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>Live Traffic &amp; Corridors</h2>
                <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '2px' }}>
                  Arterial congestion, railway gate alerts, NH-48 bypass routing, and live road reports
                </div>
              </div>
              <TrafficPanel
                data={resolvedTrafficData}
                eventsData={resolvedEvents}
                theme={theme}
                loading={loading && !overview}
                error={!resolvedTrafficData && !loading ? 'No traffic telemetry available.' : null}
                onOpenChat={(agent) => setActiveChatAgent(agent || 'traffic')}
              />
            </div>
          )}

          {activeTab === 'environment' && (
            <div className="app-tab-stage" style={{ flex: 1, padding: '24px 28px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '18px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                  Air Quality, Weather &amp; Quiet Spots
                </h2>
                <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '2px' }}>
                  Live AQI, weather conditions, quiet reading rooms, and 58-ward telemetry map
                </div>
              </div>
              <EnvironmentPanel
                data={envData}
                loading={loading && !overview}
                error={!envData && !loading ? 'No environmental telemetry available.' : null}
                theme={theme}
                onOpenChat={(agent) => setActiveChatAgent(agent || 'environment')}
                initialWardId={globalWardId}
                onClearInitialWard={() => setGlobalWardId(null)}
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
        onStartTour={() => setShowAgentBrief(true)}
      />

      {/* 4b. Guided 4-Agent One-by-One Audio Walkthrough */}
      <AgentOnboardingBrief
        isOpen={showAgentBrief && Boolean(currentProfile)}
        onClose={handleCloseAgentBrief}
        userName={currentProfile?.name || ''}
      />

      {/* 4c. Home Page Interactive Quick Tour (What is what & how to use) */}
      <HomeQuickTour
        isOpen={showHomeTour && !showAgentBrief && Boolean(currentProfile) && activeTab === 'home'}
        onClose={() => setShowHomeTour(false)}
        userName={currentProfile?.name || ''}
      />

      {/* 5. Domain-Specialized Mascot Chatbot Modal */}
      <AgentChatbotModal
        isOpen={Boolean(activeChatAgent)}
        onClose={() => setActiveChatAgent(null)}
        agent={activeChatAgent || 'traffic'}
        onSelectAgent={(ag) => setActiveChatAgent(ag)}
        userName={currentProfile?.name || currentProfile?.username || ''}
        onNavigateLink={handleNavigateFromChat}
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
        onComplete={() => {
          setStudentSubView('feed')
          setActiveTab('student')
          setCommunityTick((t) => t + 1)
          if (shouldShowIntro()) {
            setShowAgentBrief(true)
          } else if (shouldShowHomeTour()) {
            setShowHomeTour(true)
          }
        }}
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

      {/* 12. Global Post Article / City Update Composer */}
      <PostComposerModal
        isOpen={isPostModalOpen}
        defaultType="article"
        onClose={() => setIsPostModalOpen(false)}
        onCreated={() => {
          setStudentSubView('feed')
          setActiveTab('student')
        }}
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

      {/* 13. Settings & Preferences Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        theme={theme}
        onToggleTheme={toggleTheme}
        currentProfile={currentProfile}
        onOpenProfile={handleOpenProfile}
        onOpenDataVault={() => setIsDataVaultOpen(true)}
        onSelectTab={handleSelectTab}
        onReplayAgentIntro={() => setShowAgentBrief(true)}
        onStartHomeTour={() => setShowHomeTour(true)}
        onLock={handleLock}
        onLogout={handleLogout}
      />

      {/* 14. Mobile Bottom Navigation Bar (Phones only, ≤768px) */}
      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenPostModal={() => setIsPostModalOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />
    </>
  )
}
