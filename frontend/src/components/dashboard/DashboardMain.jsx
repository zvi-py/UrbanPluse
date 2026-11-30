import React, { useState } from 'react'
import CityMap from '../CityMap.jsx'
import AgentMascot from '../AgentMascot.jsx'
import AgentLineup from '../AgentLineup.jsx'
import EventPostModal, { getEventPostUrl } from '../EventPostModal.jsx'
import {
  CalendarPlus,
  Search,
  Share2,
  Heart,
  MapPin,
  Users,
  Navigation,
  Activity,
  ShieldCheck,
  Clock,
  ArrowUpRight,
  MessageSquare,
  Bot,
  Flame,
  Radio,
  Check,
  Compass,
} from 'lucide-react'

export default function DashboardMain({
  overview,
  eventsData,
  trafficData,
  envData,
  studentData,
  alerts = [],
  onOpenHostModal,
  onOpenChat,
  onSelectTab,
  theme = 'light',
  agentSources,
}) {
  const isLight = theme === 'light'
  const [activeFilter, setActiveFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [rsvps, setRsvps] = useState({})

  // Format events list with fallback to realistic Belagavi campus gatherings
  const rawEvents = (Array.isArray(eventsData) ? eventsData : eventsData?.events) || [
    {
      event_id: 'E034',
      title: 'Smart City Hackathon 2026',
      category: 'hackathon',
      venue: 'Belagavi Smart City Command Centre',
      organizer: 'Belagavi Student Tech Club & SGBIT',
      start_datetime: '2026-12-05T09:00:00+00:00',
      expected_attendance: 280,
      high_attendance: true,
      source: 'linkedin',
    },
    {
      event_id: 'E001',
      title: 'KLE Tech Fest: Prahar 2026',
      category: 'college_fest',
      venue: 'KLE Technological University Campus',
      organizer: 'Student Council',
      start_datetime: '2026-12-08T10:00:00+00:00',
      expected_attendance: 6000,
      high_attendance: true,
      source: 'instagram',
    },
    {
      event_id: 'E009',
      title: 'Inter-College Cricket Tournament',
      category: 'sports',
      venue: 'KLE University Cricket Ground',
      organizer: 'Belagavi Sports Club',
      start_datetime: '2026-12-10T08:30:00+00:00',
      expected_attendance: 800,
      high_attendance: false,
      source: 'student',
    },
    {
      event_id: 'E032',
      title: 'Belagavi Youth Theatre Arts Festival',
      category: 'cultural',
      venue: 'Bharat Natya Mandir Belagavi',
      organizer: 'Cultural Guild',
      start_datetime: '2026-12-12T17:00:00+00:00',
      expected_attendance: 350,
      high_attendance: false,
      source: 'instagram',
    },
    {
      event_id: 'E003',
      title: 'HackGIT 24h AI & Robotics Challenge',
      category: 'hackathon',
      venue: 'KLS GIT Silver Jubilee Hall',
      organizer: 'KLS GIT IEEE Student Branch',
      start_datetime: '2026-12-14T09:00:00+00:00',
      expected_attendance: 400,
      high_attendance: false,
      source: 'linkedin',
    },
    {
      event_id: 'E004',
      title: 'Classical Music & Folk Evening',
      category: 'cultural',
      venue: 'Town Hall Auditorium Belagavi',
      organizer: 'Kannada Sahitya Parishad',
      start_datetime: '2026-12-18T18:00:00+00:00',
      expected_attendance: 250,
      high_attendance: false,
      source: 'student',
    },
  ]

  const [selectedPost, setSelectedPost] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const evId = params.get('event')
      if (evId) {
        return rawEvents.find((e) => e.event_id === evId) || null
      }
    } catch {}
    return null
  })

  // Filter & Search processing
  const filteredEvents = rawEvents.filter((ev) => {
    // 1. Category / Source match
    if (activeFilter === 'instagram') {
      const isInsta = ev.source === 'instagram' || ev.event_id?.includes('fest') || (ev.title && /fest|cultural/i.test(ev.title))
      if (!isInsta) return false
    } else if (activeFilter === 'linkedin') {
      const isLinked = ev.source === 'linkedin' || (ev.title && /hackathon|tech|ai|robotics/i.test(ev.title))
      if (!isLinked) return false
    } else if (activeFilter === 'tech') {
      const isTech = /hackathon|tech|coding|ai|robotics/i.test(ev.category || '') || /hackathon|tech|ai/i.test(ev.title || '')
      if (!isTech) return false
    } else if (activeFilter === 'cultural') {
      const isCult = /cultural|music|theatre|art/i.test(ev.category || '') || /cultural|fest|music|arts/i.test(ev.title || '')
      if (!isCult) return false
    } else if (activeFilter === 'sports') {
      const isSports = /sports|cricket|football|chess/i.test(ev.category || '') || /cricket|tournament|sports/i.test(ev.title || '')
      if (!isSports) return false
    } else if (activeFilter === 'sgbit') {
      const isSgbit = /sgbit/i.test(ev.venue || '') || /sgbit/i.test(ev.organizer || '') || /sgbit/i.test(ev.title || '')
      if (!isSgbit) return false
    }

    // 2. Search query match
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const haystack = `${ev.title || ''} ${ev.venue || ''} ${ev.category || ''} ${ev.organizer || ''} ${ev.description || ''}`.toLowerCase()
      if (!haystack.includes(q)) return false
    }

    return true
  })

  const toggleRsvp = (id, e) => {
    e.stopPropagation()
    setRsvps((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const shareWhatsApp = (ev, e) => {
    e.stopPropagation()
    const text = encodeURIComponent(
      `Check out this event on UrbanPulse Belagavi!\n\n*${ev.title}*\nVenue: ${ev.venue || 'Belagavi'}\nCategory: ${ev.category || 'Gathering'}\nView Post & RSVP: http://localhost:5173/?event=${ev.event_id || ''}`
    )
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank')
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Upcoming'
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    } catch {
      return dateStr
    }
  }

  const corridorDelay = trafficData?.locations?.[0]?.congestion_score
    ? `${Math.round(trafficData.locations[0].congestion_score * 100)}%`
    : '85%'

  return (
    <div
      className="dashboard-main-container"
      style={{
        flex: 1,
        padding: '24px 32px 64px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
        maxWidth: '1440px',
        margin: '0 auto',
        width: '100%',
      }}
    >
      {/* 1. Student Super-App Welcome & Action Banner */}
      <div
        data-snap-ledge="main-banner"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1.5px solid var(--border-hairline)',
          borderRadius: 'var(--radius-xl)',
          padding: '24px 28px',
          boxShadow: 'var(--shadow-glass)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '3px 10px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--agent-traffic-bg)',
                  color: 'var(--agent-traffic)',
                  letterSpacing: '0.04em',
                }}
              >
                🎓 SGBIT BELAGAVI · AI & DATA SCIENCE
              </span>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: 'var(--text-dim)',
                }}
              >
                Instagram + LinkedIn + WhatsApp + Maps for Belagavi Students
              </span>
            </div>

            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '28px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                letterSpacing: '-0.02em',
                margin: 0,
                lineHeight: 1.2,
              }}
            >
              UrbanPulse · Campus & City Life Stream
            </h1>

            <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: '6px 0 0 0', maxWidth: '780px' }}>
              Discover verified campus fests, hackathons, and city events posted across LinkedIn & Instagram.
              Connect with engineering student guilds, plan commute detours, and find quiet study spots with fresh air.
            </p>
          </div>

          {/* Primary Action Button: Post Campus Event */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={onOpenHostModal}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '11px 22px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--agent-traffic)',
                color: '#FFFFFF',
                border: 'none',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 6px 18px rgba(147, 4, 0, 0.28)',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-1px)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              <CalendarPlus size={16} />
              <span>+ Post Campus Event</span>
            </button>
          </div>
        </div>

        {/* 4 Agent Mascots Lineup Bar (All 4 Next to Each Other) */}
        <div
          data-snap-ledge="banner-divider"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            paddingTop: '12px',
            borderTop: '1px solid var(--border-hairline)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <AgentLineup size={36} gap={6} onSelectAgent={(id) => onOpenChat && onOpenChat(id)} />
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                4 AI Companions Active
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                Click any mascot to open its specialized chatbot · Drag them anywhere on screen!
              </div>
            </div>
          </div>

          {/* Quick Metrics Badges */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              onClick={() => onSelectTab && onSelectTab('events')}
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--agent-events-bg)',
                color: 'var(--agent-events)',
                cursor: 'pointer',
              }}
            >
              📱 26+ Live Events
            </span>
            <span
              onClick={() => onSelectTab && onSelectTab('student')}
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--agent-student-bg)',
                color: 'var(--agent-student)',
                cursor: 'pointer',
              }}
            >
              👥 118 Student Devs
            </span>
            <span
              onClick={() => onSelectTab && onSelectTab('traffic')}
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--agent-traffic-bg)',
                color: 'var(--agent-traffic)',
                cursor: 'pointer',
              }}
            >
              🚗 Khade Bazar Delay: {corridorDelay}
            </span>
            <span
              onClick={() => onSelectTab && onSelectTab('environment')}
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--agent-env-bg)',
                color: 'var(--agent-env)',
                cursor: 'pointer',
              }}
            >
              🍃 Campus Air: 42 (Clean & Fresh)
            </span>
          </div>
        </div>
      </div>

      {/* 2. Interactive Search & Category Filter Pills */}
      <div
        data-snap-ledge="search-filter"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          backgroundColor: 'var(--bg-surface)',
          padding: '12px 18px',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-hairline)',
          boxShadow: 'var(--shadow-glass)',
        }}
      >
        {/* Search Input */}
        <div style={{ flex: 1, minWidth: '260px', maxWidth: '420px', position: 'relative' }}>
          <Search
            size={14}
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-dim)',
            }}
          />
          <input
            type="text"
            placeholder="Search hackathons, fests, workshops, student clubs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px 8px 34px',
              borderRadius: 'var(--radius-pill)',
              border: '1px solid var(--border-hairline)',
              backgroundColor: 'var(--bg-surface-raised)',
              color: 'var(--text-primary)',
              fontSize: '12.5px',
              outline: 'none',
              fontFamily: 'inherit',
            }}
          />
        </div>

        {/* Category Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {[
            { id: 'all', label: '🌟 All Stream' },
            { id: 'instagram', label: '📱 Instagram Feed' },
            { id: 'linkedin', label: '💼 LinkedIn Campus' },
            { id: 'tech', label: '💻 Tech & Hackathons' },
            { id: 'cultural', label: '🎉 Cultural Fests' },
            { id: 'sports', label: '⚽ Sports' },
            { id: 'sgbit', label: '🎓 SGBIT Campus' },
          ].map((pill) => {
            const isSelected = activeFilter === pill.id
            return (
              <button
                key={pill.id}
                onClick={() => setActiveFilter(pill.id)}
                style={{
                  padding: '5px 12px',
                  borderRadius: 'var(--radius-pill)',
                  border: isSelected ? '1.5px solid var(--agent-traffic)' : '1px solid var(--border-hairline)',
                  backgroundColor: isSelected ? 'var(--agent-traffic-bg)' : 'transparent',
                  color: isSelected ? 'var(--agent-traffic)' : 'var(--text-secondary)',
                  fontSize: '11.5px',
                  fontWeight: isSelected ? 800 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap',
                }}
              >
                {pill.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* 3. Main 2-Column Split: Social Events Feed (Left 60%) + Live Hub (Right 40%) */}
      <div
        className="dashboard-main-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.45fr) minmax(320px, 1fr)',
          gap: '24px',
          alignItems: 'start',
        }}
      >
        {/* COLUMN 1: Student Social Events Stream (Gathering Scout / Events Agent) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--agent-events-bg)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--agent-events)',
                }}
              >
                <Compass size={14} />
              </div>
              <h2 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                Belagavi Campus & City Stream
              </h2>
            </div>
            <span style={{ fontSize: '11.5px', color: 'var(--text-dim)', fontWeight: 600 }}>
              Showing {filteredEvents.length} Gatherings
            </span>
          </div>

          {filteredEvents.length === 0 ? (
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: 'var(--radius-lg)',
                border: '1px dashed var(--border-hairline)',
                padding: '48px 24px',
                textAlign: 'center',
              }}
            >
              <p style={{ fontSize: '14px', color: 'var(--text-dim)', margin: '0 0 12px 0' }}>
                No events matched your search or filter.
              </p>
              <button
                onClick={onOpenHostModal}
                style={{
                  padding: '8px 16px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--agent-traffic)',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                + Be the first to post this event
              </button>
            </div>
          ) : (
            filteredEvents.map((ev) => {
              const isRsvp = Boolean(rsvps[ev.event_id])
              const isHigh = Boolean(ev.high_attendance || (ev.expected_attendance && ev.expected_attendance >= 1000))
              const isInsta = ev.source === 'instagram' || ev.event_id?.includes('fest') || /fest|cultural/i.test(ev.title || '')
              const isLinkedIn = ev.source === 'linkedin' || /hackathon|tech|ai/i.test(ev.title || '')
              const postUrl = getEventPostUrl(ev)

              const sourceLabel = isInsta ? '📱 Instagram Stream' : isLinkedIn ? '💼 LinkedIn Campus' : '👥 Student Post'
              const sourceColor = isInsta ? 'var(--agent-events)' : isLinkedIn ? 'var(--agent-student)' : 'var(--agent-traffic)'
              const sourceBg = isInsta ? 'var(--agent-events-bg)' : isLinkedIn ? 'var(--agent-student-bg)' : 'var(--agent-traffic-bg)'

              return (
                <div
                  key={ev.event_id || ev.title}
                  data-snap-ledge="event-card"
                  onClick={() => setSelectedPost(ev)}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '18px 20px',
                    boxShadow: 'var(--shadow-glass)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    transition: 'all 0.15s ease',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-accent)'
                    e.currentTarget.style.transform = 'translateY(-1px)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-hairline)'
                    e.currentTarget.style.transform = 'translateY(0)'
                  }}
                >
                  {/* Card Header: Source Tag + Direct View Post Link + High Attendance */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-pill)',
                          backgroundColor: sourceBg,
                          color: sourceColor,
                        }}
                      >
                        {sourceLabel}
                      </span>
                      {ev.category && (
                        <span
                          style={{
                            fontSize: '10.5px',
                            color: 'var(--text-dim)',
                            textTransform: 'uppercase',
                            fontWeight: 700,
                            letterSpacing: '0.04em',
                          }}
                        >
                          #{ev.category}
                        </span>
                      )}

                      {/* Direct View Post Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          window.open(postUrl, '_blank', 'noopener,noreferrer')
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-pill)',
                          border: `1px solid ${sourceColor}44`,
                          backgroundColor: 'transparent',
                          color: sourceColor,
                          fontSize: '10.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = sourceBg
                          e.currentTarget.style.transform = 'translateY(-1px)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent'
                          e.currentTarget.style.transform = 'translateY(0)'
                        }}
                        title={`Open ${sourceLabel} post directly in new tab`}
                      >
                        <span>View Post</span>
                        <ArrowUpRight size={11} />
                      </button>
                    </div>

                    {isHigh && (
                      <span
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '10.5px',
                          fontWeight: 800,
                          color: 'var(--agent-traffic)',
                          backgroundColor: 'var(--agent-traffic-bg)',
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-pill)',
                        }}
                      >
                        <Flame size={12} />
                        <span>High Attendance</span>
                      </span>
                    )}
                  </div>

                  {/* Event Title */}
                  <h3
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedPost(ev)
                    }}
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '18px',
                      fontWeight: 700,
                      color: 'var(--text-primary)',
                      margin: 0,
                      lineHeight: 1.3,
                      cursor: 'pointer',
                      transition: 'color 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = sourceColor)}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
                    title="Click to view full post details & open link"
                  >
                    {ev.title}
                  </h3>

                  {/* Venue & Time Row */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <MapPin size={13} color="var(--agent-traffic)" />
                      <span>{ev.venue || 'Belagavi, Karnataka'}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Clock size={13} color="var(--text-dim)" />
                      <span>{formatDate(ev.start_datetime)}</span>
                    </div>

                    {ev.expected_attendance && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Users size={13} color="var(--agent-student)" />
                        <span>~{ev.expected_attendance} Expected</span>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons: RSVP, WhatsApp Share, Ask Gathering Scout */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: '10px',
                      borderTop: '1px solid var(--border-hairline)',
                      flexWrap: 'wrap',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {/* RSVP Button */}
                      <button
                        onClick={(e) => toggleRsvp(ev.event_id, e)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '6px 12px',
                          borderRadius: 'var(--radius-pill)',
                          border: isRsvp ? '1px solid var(--agent-events)' : '1px solid var(--border-hairline)',
                          backgroundColor: isRsvp ? 'var(--agent-events-bg)' : 'transparent',
                          color: isRsvp ? 'var(--agent-events)' : 'var(--text-secondary)',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Heart size={13} fill={isRsvp ? 'var(--agent-events)' : 'none'} />
                        <span>{isRsvp ? 'Going' : 'RSVP / Interested'}</span>
                      </button>

                      {/* WhatsApp Share Button */}
                      <button
                        onClick={(e) => shareWhatsApp(ev, e)}
                        title="Share on WhatsApp college groups"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '6px 12px',
                          borderRadius: 'var(--radius-pill)',
                          border: '1px solid #25D366',
                          backgroundColor: 'rgba(37, 211, 102, 0.08)',
                          color: '#128C7E',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Share2 size={13} />
                        <span>WhatsApp</span>
                      </button>
                    </div>

                    {/* Ask Scout */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onOpenChat && onOpenChat('events')
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '6px 10px',
                        borderRadius: 'var(--radius-pill)',
                        border: 'none',
                        backgroundColor: 'var(--agent-events-bg)',
                        color: 'var(--agent-events)',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <MessageSquare size={12} />
                      <span>Ask Gathering Scout</span>
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* COLUMN 2: 3 Companion Pillars (Traffic Commute Map, Student Guilds, Climate) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Pillar 1: Belagavi Commute & Maps (Traffic Rover) */}
          <div
            data-snap-ledge="commute-card"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
              borderRadius: 'var(--radius-lg)',
              padding: '18px 20px',
              boxShadow: 'var(--shadow-glass)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--agent-traffic-bg)',
                    color: 'var(--agent-traffic)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Navigation size={14} />
                </div>
                <div>
                  <h3 style={{ fontSize: '14px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                    Student Commute & City Map
                  </h3>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                    Traffic Rover · Arterial Corridors
                  </div>
                </div>
              </div>

              <button
                onClick={() => onOpenChat && onOpenChat('traffic')}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--agent-traffic)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Ask Rover &rarr;
              </button>
            </div>

            {/* Embedded Mini Cartographic Map */}
            <div style={{ height: '240px', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border-hairline)' }}>
              <CityMap
                events={rawEvents}
                trafficData={trafficData}
                theme={theme}
                embedded={true}
                onOpenChat={onOpenChat}
                onOpenHostModal={onOpenHostModal}
              />
            </div>

            {/* Live Corridor Status Pill */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface-raised)',
                border: '1px solid var(--border-hairline)',
                fontSize: '11.5px',
              }}
            >
              <span style={{ color: 'var(--text-secondary)' }}>Market Area (Khade Bazar)</span>
              <span style={{ fontWeight: 800, color: 'var(--agent-traffic)' }}>{corridorDelay} Delay</span>
            </div>
          </div>

          {/* Pillar 2: Student Dev Guilds & Study Circles (Scholar Matcher) */}
          <div
            data-snap-ledge="guilds-card"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
              borderRadius: 'var(--radius-lg)',
              padding: '18px 20px',
              boxShadow: 'var(--shadow-glass)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--agent-student-bg)',
                    color: 'var(--agent-student)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Users size={14} />
                </div>
                <div>
                  <h3 style={{ fontSize: '14px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                    Student Peer Guilds
                  </h3>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                    Scholar Matcher · SGBIT, KLE Tech, KLS GIT
                  </div>
                </div>
              </div>

              <button
                onClick={() => onSelectTab && onSelectTab('student')}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--agent-student)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Open Mesh &rarr;
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {[
                { skill: 'Machine Learning & AI', count: '42 Peers', colleges: 'SGBIT, KLE, GIT' },
                { skill: 'Robotics & ROS2', count: '28 Peers', colleges: 'KLE Tech, KLS GIT' },
                { skill: 'Full-Stack Web Dev (React/FastAPI)', count: '48 Peers', colleges: 'SGBIT, VTU, MMEC' },
              ].map((guild, idx) => (
                <div
                  key={idx}
                  onClick={() => onSelectTab && onSelectTab('student')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-surface-raised)',
                    border: '1px solid var(--border-hairline)',
                    cursor: 'pointer',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {guild.skill}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-dim)' }}>
                      {guild.colleges}
                    </div>
                  </div>
                  <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--agent-student)' }}>
                    {guild.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Pillar 3: Campus Climate & Quiet Study Spots (Eco Guardian) */}
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
              borderRadius: 'var(--radius-lg)',
              padding: '18px 20px',
              boxShadow: 'var(--shadow-glass)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--agent-env-bg)',
                    color: 'var(--agent-env)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Activity size={14} />
                </div>
                <div>
                  <h3 style={{ fontSize: '14px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                    Campus Climate & Study Spots
                  </h3>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                    Eco Guardian · Study Havens & Clean Air
                  </div>
                </div>
              </div>

              <button
                onClick={() => onOpenChat && onOpenChat('environment')}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--agent-env)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Ask Guardian &rarr;
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div style={{ fontSize: '10px', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Campus AQI
                </div>
                <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--agent-env)', fontFamily: 'monospace' }}>
                  42 · Good
                </div>
              </div>

              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div style={{ fontSize: '10px', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Quiet Study Spot
                </div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Central Library (36 dB)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Social Post Detail View Modal */}
      <EventPostModal
        isOpen={Boolean(selectedPost)}
        event={selectedPost}
        onClose={() => setSelectedPost(null)}
        onRsvp={(id) => toggleRsvp(id, { stopPropagation: () => {} })}
        isRsvp={selectedPost ? Boolean(rsvps[selectedPost.event_id]) : false}
        onShareWhatsApp={(ev) => shareWhatsApp(ev, { stopPropagation: () => {} })}
        onAskScout={onOpenChat}
      />
    </div>
  )
}
