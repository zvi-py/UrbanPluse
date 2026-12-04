import React, { useState, useEffect } from 'react'
import {
  List,
  Calendar as CalIcon,
  Map as MapIcon,
  Heart,
  CalendarPlus,
  Shield,
  Plus,
  MapPin,
  Clock,
  Search,
  ExternalLink,
} from 'lucide-react'
import { dataService } from '../services/dataService.js'
import { downloadEventIcs } from '../utils/sanitize.js'
import { formatDistanceKm, getStoredStudentLocation, subscribeLocationChanges } from '../utils/locationTracker.js'
import UserAvatar from './community/UserAvatar.jsx'
import SubmitEventModal, { EVENT_CATEGORIES, EVENT_SOURCES } from './events/SubmitEventModal.jsx'
import EventsCalendarView from './events/EventsCalendarView.jsx'
import ModerationQueueModal from './events/ModerationQueueModal.jsx'
import EventPostModal, {
  getEventClubUrl,
  getEventClubLogo,
  extractEventHashtags,
} from './EventPostModal.jsx'
import CityMap from './CityMap.jsx'

export default function EventsPanel({
  data,
  trafficData = null,
  theme = 'light',
  loading = false,
  error = null,
  onOpenHostModal,
  onOpenProfile,
  onOpenChat,
  renderCityCheck = null,
  initialSelectedEvent = null,
  onClearInitialSelectedEvent = null,
}) {
  const [tick, setTick] = useState(0)
  const [viewMode, setViewMode] = useState('list') // 'list' | 'calendar' | 'map'
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategories, setSelectedCategories] = useState([])
  const [dateWindow, setDateWindow] = useState('all') // 'all' | 'today' | 'weekend' | 'next7'
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [cityFilter, setCityFilter] = useState('all')
  const [areaFilter, setAreaFilter] = useState('all')
  const [priceFilter, setPriceFilter] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [onlyInterested, setOnlyInterested] = useState(false)

  const [submitModalOpen, setSubmitModalOpen] = useState(false)
  const [queueModalOpen, setQueueModalOpen] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [studentLoc, setStudentLoc] = useState(() => getStoredStudentLocation())

  useEffect(() => {
    return subscribeLocationChanges((nextLoc) => setStudentLoc(nextLoc))
  }, [])

  useEffect(() => {
    if (initialSelectedEvent) {
      setSelectedEvent(initialSelectedEvent)
      if (onClearInitialSelectedEvent) onClearInitialSelectedEvent()
    }
  }, [initialSelectedEvent, onClearInitialSelectedEvent])

  useEffect(() => {
    return dataService.subscribe(() => setTick((t) => t + 1))
  }, [])

  if (loading) {
    return (
      <div className="glass-card" style={{ padding: '36px' }}>
        <div className="skeleton-shimmer" style={{ width: '50%', height: '24px', marginBottom: '24px' }} />
        {[1, 2, 3].map((i) => (
          <div key={i} className="skeleton-shimmer" style={{ width: '100%', height: '76px', marginBottom: '14px' }} />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="glass-card" style={{ padding: '36px', textAlign: 'center' }}>
        <p style={{ color: 'var(--status-critical)', marginBottom: '8px' }}>Event synchronization offline.</p>
        <p style={{ color: 'var(--text-dim)', fontSize: '13px' }}>{error}</p>
      </div>
    )
  }

  const hubEvents = dataService.listEvents({
    categories: selectedCategories,
    area: areaFilter,
    price: priceFilter,
    source: sourceFilter,
    dateWindow,
    dateFrom,
    dateTo,
    q: searchQuery,
    onlyInterested,
  })

  // Merge all real live backend events (Unstop public API, official Belagavi portals, D1 community events)
  const backendEvents = Array.isArray(data) ? data : data?.events || []
  const allHubEvents = dataService.listEvents({ includePending: false })
  const hubById = new Map(allHubEvents.map((e) => [String(e.id || '').toLowerCase(), e]))
  const liveIds = new Set(backendEvents.map((e) => String(e.id || e.event_id || '').toLowerCase()).filter(Boolean))
  const liveTitles = new Set(backendEvents.map((e) => String(e.title || '').toLowerCase()).filter(Boolean))
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const endOfToday = new Date(startOfToday.getTime() + 86400000)
  const day = now.getDay()
  const daysToSat = day === 0 ? -1 : 6 - day
  const weekendStart = new Date(startOfToday.getTime() + daysToSat * 86400000)
  const weekendEnd = new Date(weekendStart.getTime() + 2 * 86400000)
  const next7End = new Date(startOfToday.getTime() + 7 * 86400000)

  const getEventCity = (ev) => {
    if (ev?.city) return ev.city
    const text = `${ev?.area || ''} ${ev?.venue || ''} ${ev?.title || ''}`.toLowerCase()
    if (/hubballi|hubli|dharwad|iitdh/.test(text)) return 'Hubballi-Dharwad'
    if (/\bgoa\b|panaji|unigoa|bits.*goa/.test(text)) return 'Goa'
    if (/kolhapur|shivaji/.test(text)) return 'Kolhapur'
    if (/bengaluru|bangalore/.test(text)) return 'Bengaluru'
    if (/\bpune\b/.test(text)) return 'Pune'
    return 'Belagavi'
  }

  const normalizedLiveEvents = backendEvents
    .filter((e) => !/^EV-1(0[1-9]|1[0-9]|2[0-5])$/.test(String(e.id || e.event_id || '')))
    .map((e) => {
      const att = Number(e.expected_attendance) || 150
      const eid = String(e.id || e.event_id || '')
      const localMatch = hubById.get(eid.toLowerCase())
      const interestedUsers = Array.from(
        new Set([
          ...(Array.isArray(e.interested_users) ? e.interested_users : []),
          ...(Array.isArray(localMatch?.interested_users) ? localMatch.interested_users : []),
        ])
      )
      return {
        ...e,
        id: eid,
        post_url: localMatch?.post_url || e.post_url || '',
        city: getEventCity(e),
        organiser: e.organiser || e.organizer || 'Live Organiser',
        area: e.area || 'Belagavi',
        price_type: e.price_type || (e.is_free === false || Number(e.price_amount) > 0 ? 'paid' : 'free'),
        source: e.source || 'Live',
        expected_size: e.expected_size || (att >= 2500 ? 'very large' : att >= 800 ? 'large' : 'medium'),
        interested_users: interestedUsers,
      }
    })
    .filter((e) => {
      if (cityFilter !== 'all' && e.city !== cityFilter) return false
      if (onlyInterested && !e.interested_users.includes(dataService.getCurrentUsername() || 'guest')) return false
      if (selectedCategories.length > 0 && !selectedCategories.includes(e.category)) return false
      if (areaFilter !== 'all' && e.area !== areaFilter) return false
      if (priceFilter !== 'all' && e.price_type !== priceFilter) return false
      if (sourceFilter !== 'all' && e.source !== sourceFilter) return false
      const start = new Date(e.start_datetime)
      const rawEnd = e.end_datetime ? new Date(e.end_datetime) : start
      const end = !Number.isNaN(rawEnd.getTime()) && rawEnd >= start ? rawEnd : start
      if (!Number.isNaN(start.getTime())) {
        if (dateWindow === 'today' && (start >= endOfToday || end < startOfToday)) return false
        if (dateWindow === 'weekend' && (start >= weekendEnd || end < weekendStart)) return false
        if (dateWindow === 'next7' && (start >= next7End || end < startOfToday)) return false
        if (dateFrom && end < new Date(dateFrom)) return false
        if (dateTo) {
          const endBound = new Date(dateTo)
          endBound.setHours(23, 59, 59, 999)
          if (start > endBound) return false
        }
      }
      if (!searchQuery.trim()) return true
      const tagBlob = Array.isArray(e.hashtags) ? e.hashtags.join(' ') : ''
      return `${e.title} ${e.venue} ${e.city} ${e.area} ${e.organiser} ${e.handle || ''} ${e.category} ${e.description || ''} ${e.source || ''} ${tagBlob}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
    })

  const filteredHubEvents = hubEvents.filter((e) => {
    const eid = String(e.id || e.event_id || '').toLowerCase()
    const etitle = String(e.title || '').toLowerCase()
    if (liveIds.has(eid) || liveTitles.has(etitle)) return false
    return cityFilter === 'all' || getEventCity(e) === cityFilter
  })

  const todayStartMs = startOfToday.getTime()
  const displayedEvents = [...filteredHubEvents, ...normalizedLiveEvents].sort((a, b) => {
    const aStart = new Date(a.start_datetime).getTime()
    const bStart = new Date(b.start_datetime).getTime()
    const aOngoing = Number.isFinite(aStart) && aStart < todayStartMs
    const bOngoing = Number.isFinite(bStart) && bStart < todayStartMs
    if (aOngoing !== bOngoing) return aOngoing ? 1 : -1
    return aStart - bStart
  })
  const allAreas = Array.from(
    new Set([
      ...dataService.listEvents().map((e) => e.area),
      ...backendEvents.map((e) => e.area),
    ].filter(Boolean))
  ).sort()
  const pendingCount = dataService.listEventSubmissions().filter((s) => s.status === 'pending').length
  const me = dataService.getCurrentUsername() || 'guest'

  const toggleCategory = (cat) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    )
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Upcoming'
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return dateStr
    }
  }

  const activeDetail = selectedEvent
    ? displayedEvents.find((e) => (e.id || e.event_id) === (selectedEvent.id || selectedEvent.event_id)) || selectedEvent
    : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Top Bar: Stats + View Switcher + Actions */}
      <div
        className="glass-card"
        style={{
          padding: '20px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div>
          <span className="editorial-label" style={{ color: 'var(--text-dim)', display: 'block', marginBottom: '2px' }}>
            EVENTS &amp; CLUBS HUB
          </span>
          <span className="numeral-serif" style={{ fontSize: '1.65rem', color: 'var(--text-primary)' }}>
            {displayedEvents.length} Upcoming Gatherings
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* List / Calendar / Map Switcher */}
          <div style={{ display: 'inline-flex', padding: '3px', borderRadius: 'var(--radius-pill)', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)' }}>
            {[
              { id: 'list', label: 'List', icon: List },
              { id: 'calendar', label: 'Calendar', icon: CalIcon },
              { id: 'map', label: 'Map', icon: MapIcon },
            ].map((v) => {
              const Icon = v.icon
              const active = viewMode === v.id
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setViewMode(v.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-pill)',
                    border: 'none',
                    backgroundColor: active ? 'var(--accent)' : 'transparent',
                    color: active ? '#FFFFFF' : 'var(--text-secondary)',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Icon size={13} />
                  <span>{v.label}</span>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => setSubmitModalOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: 'var(--radius-pill)',
              border: 'none',
              backgroundColor: 'var(--accent)',
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Plus size={14} />
            <span>Submit / Import Link</span>
          </button>

          {pendingCount > 0 && (
            <button
              type="button"
              onClick={() => setQueueModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 12px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface-raised)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Shield size={13} color="var(--agent-student)" />
              <span>Queue ({pendingCount})</span>
            </button>
          )}

          {onOpenHostModal && (
            <button
              type="button"
              onClick={onOpenHostModal}
              style={{
                padding: '8px 12px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'transparent',
                color: 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              + Host Campus Event
            </button>
          )}
        </div>
      </div>

      {/* Filters Panel */}
      <div
        className="glass-card"
        style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}
      >
        {/* Nearby Cities Hub Filter Pills */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-dim)', marginRight: '2px' }}>
            City / Nearby:
          </span>
          {['all', 'Belagavi', 'Hubballi-Dharwad', 'Goa', 'Kolhapur', 'Bengaluru', 'Pune'].map((city) => {
            const active = cityFilter === city
            return (
              <button
                key={city}
                type="button"
                onClick={() => setCityFilter(city)}
                style={{
                  padding: '4px 11px',
                  borderRadius: 'var(--radius-pill)',
                  border: active ? '1px solid var(--accent)' : '1px solid var(--border-hairline)',
                  backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface-raised)',
                  color: active ? '#FFFFFF' : 'var(--text-secondary)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {city === 'all' ? 'All Cities & Nearby' : city}
              </button>
            )
          })}
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: '1 1 220px', position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hackathons, fests, venues, organisers..."
              style={{ width: '100%', padding: '8px 12px 8px 34px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px' }}
            />
          </div>

          <select
            aria-label="Filter by area"
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            style={{ padding: '8px 10px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
          >
            <option value="all">All Areas</option>
            {allAreas.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>

          <select
            aria-label="Filter by price"
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value)}
            style={{ padding: '8px 10px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
          >
            <option value="all">Free &amp; Paid</option>
            <option value="free">Free Only</option>
            <option value="paid">Paid Only</option>
          </select>

          <select
            aria-label="Filter by source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            style={{ padding: '8px 10px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
          >
            <option value="all">All Sources</option>
            {EVENT_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          <button
            type="button"
            onClick={() => setOnlyInterested((prev) => !prev)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '7px 12px',
              borderRadius: 'var(--radius-pill)',
              border: onlyInterested ? '1px solid var(--agent-events)' : '1px solid var(--border-hairline)',
              backgroundColor: onlyInterested ? 'var(--agent-events-bg)' : 'var(--bg-surface-raised)',
              color: onlyInterested ? 'var(--agent-events)' : 'var(--text-secondary)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Heart size={12} fill={onlyInterested ? 'var(--agent-events)' : 'none'} />
            <span>Interested</span>
          </button>
        </div>

        {/* Date Presets + Custom Range */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          {[
            { id: 'all', label: 'Any Date' },
            { id: 'today', label: 'Today' },
            { id: 'weekend', label: 'This Weekend' },
            { id: 'next7', label: 'Next 7 Days' },
          ].map((dw) => (
            <button
              key={dw.id}
              type="button"
              onClick={() => {
                setDateWindow(dw.id)
                setDateFrom('')
                setDateTo('')
              }}
              style={{
                padding: '4px 11px',
                borderRadius: 'var(--radius-pill)',
                border: dateWindow === dw.id && !dateFrom && !dateTo ? '1px solid var(--accent)' : '1px solid var(--border-hairline)',
                backgroundColor: dateWindow === dw.id && !dateFrom && !dateTo ? 'var(--accent-light)' : 'transparent',
                color: dateWindow === dw.id && !dateFrom && !dateTo ? 'var(--accent)' : 'var(--text-secondary)',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {dw.label}
            </button>
          ))}

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginLeft: 'auto', flexWrap: 'wrap', fontSize: '11px', color: 'var(--text-dim)' }}>
            <span>From</span>
            <input
              type="date"
              aria-label="Date from"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value)
                setDateWindow('all')
              }}
              style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '11.5px' }}
            />
            <span>To</span>
            <input
              type="date"
              aria-label="Date to"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value)
                setDateWindow('all')
              }}
              style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '11.5px' }}
            />
          </div>
        </div>

        {/* Multi-Select Categories */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setSelectedCategories([])}
            style={{
              padding: '4px 10px',
              borderRadius: 'var(--radius-pill)',
              border: selectedCategories.length === 0 ? '1px solid var(--agent-events)' : '1px solid var(--border-hairline)',
              backgroundColor: selectedCategories.length === 0 ? 'var(--agent-events-bg)' : 'transparent',
              color: selectedCategories.length === 0 ? 'var(--agent-events)' : 'var(--text-secondary)',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            All Categories
          </button>
          {EVENT_CATEGORIES.map((cat) => {
            const active = selectedCategories.includes(cat)
            return (
              <button
                key={cat}
                type="button"
                onClick={() => toggleCategory(cat)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-pill)',
                  border: active ? '1px solid var(--agent-events)' : '1px solid var(--border-hairline)',
                  backgroundColor: active ? 'var(--agent-events-bg)' : 'transparent',
                  color: active ? 'var(--agent-events)' : 'var(--text-secondary)',
                  fontSize: '11px',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                }}
              >
                {cat}
              </button>
            )
          })}
        </div>
      </div>

      {/* View Content */}
      {viewMode === 'list' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '14px' }}>
          {displayedEvents.length === 0 ? (
            <div className="glass-card" style={{ gridColumn: '1 / -1', padding: '36px', textAlign: 'center', color: 'var(--text-dim)', fontSize: '13px' }}>
              No events matched your filters. Try clearing a filter or submit a new event!
            </div>
          ) : (
            displayedEvents.map((ev) => {
              const evId = ev.id || ev.event_id
              const interestedList = ev.interested_users || []
              const isInterested = interestedList.includes(me)
              return (
                <div
                  key={evId}
                  onClick={() => setSelectedEvent(ev)}
                  className="glass-card"
                  style={{
                    padding: '18px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '12px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
                      <span style={{ fontSize: '10.5px', fontWeight: 800, padding: '2px 8px', borderRadius: 'var(--radius-pill)', backgroundColor: 'var(--agent-events-bg)', color: 'var(--agent-events)' }}>
                        {ev.category}
                      </span>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <span
                          style={{
                            fontSize: '10.5px',
                            fontWeight: 700,
                            padding: '2px 7px',
                            borderRadius: 'var(--radius-pill)',
                            backgroundColor:
                              ev.source === 'LinkedIn'
                                ? 'rgba(10, 102, 194, 0.1)'
                                : ev.source === 'Instagram'
                                ? 'rgba(154, 36, 63, 0.1)'
                                : 'var(--bg-surface-raised)',
                            border: '1px solid var(--border-hairline)',
                            color:
                              ev.source === 'LinkedIn'
                                ? '#0A66C2'
                                : ev.source === 'Instagram'
                                ? '#9A243F'
                                : 'var(--text-secondary)',
                          }}
                        >
                          {ev.source || 'Direct'}
                        </span>
                        <span style={{ fontSize: '10.5px', fontWeight: 700, color: ev.price_type === 'free' ? 'var(--status-ok)' : 'var(--text-primary)' }}>
                          {ev.price_type === 'paid' ? `₹${ev.price_amount || 150}` : 'Free'}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '11px', marginBottom: '6px' }}>
                      {getEventClubLogo(ev) && (
                        <img
                          src={getEventClubLogo(ev)}
                          alt={ev.organiser || ev.title}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                          style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '11px',
                            objectFit: 'contain',
                            backgroundColor: '#FFFFFF',
                            padding: '3px',
                            flexShrink: 0,
                            border: '1px solid var(--border-hairline)',
                          }}
                        />
                      )}
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', fontWeight: 700, margin: 0, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                        {ev.title}
                      </h3>
                    </div>

                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <Clock size={12} color="var(--text-dim)" /> {formatDate(ev.start_datetime)}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <MapPin size={12} color="var(--agent-traffic)" /> {ev.area ? `${ev.area} · ` : ''}{ev.venue}
                        {(() => {
                          const distLabel = formatDistanceKm(studentLoc, ev.lat, ev.lng)
                          return distLabel ? ` (${distLabel})` : ''
                        })()}
                      </span>
                    </div>

                    {ev.description && (
                      <p style={{ fontSize: '12px', color: 'var(--text-dim)', margin: '8px 0 0', lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {ev.description}
                      </p>
                    )}

                    {/* Informational AI discovery tags (never redirect to hashtag pages) */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '8px' }}>
                      {extractEventHashtags(ev).slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          style={{
                            fontSize: '10.5px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            backgroundColor: 'var(--bg-surface-raised)',
                            border: '1px solid var(--border-hairline)',
                            color: 'var(--agent-events)',
                          }}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div style={{ paddingTop: '10px', borderTop: '1px solid var(--border-hairline)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', minWidth: 0 }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          if (ev.id) dataService.toggleInterestedEvent(ev.id, ev)
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '5px 10px',
                          borderRadius: 'var(--radius-pill)',
                          border: isInterested ? '1px solid var(--agent-events)' : '1px solid var(--border-hairline)',
                          backgroundColor: isInterested ? 'var(--agent-events-bg)' : 'transparent',
                          color: isInterested ? 'var(--agent-events)' : 'var(--text-secondary)',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <Heart size={12} fill={isInterested ? 'var(--agent-events)' : 'none'} />
                        <span>Interested ({interestedList.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          downloadEventIcs(ev)
                        }}
                        title="Add to calendar (.ics)"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '5px 9px',
                          borderRadius: 'var(--radius-pill)',
                          border: '1px solid var(--border-hairline)',
                          backgroundColor: 'var(--bg-surface-raised)',
                          color: 'var(--text-secondary)',
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <CalendarPlus size={12} />
                        <span>.ics</span>
                      </button>

                      {getEventClubUrl(ev) && (
                        <a
                          href={getEventClubUrl(ev)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          title={ev.source === 'LinkedIn' ? `Open ${ev.organiser || 'LinkedIn'} page` : `Open ${ev.handle || 'club'} page`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '5px 9px',
                            borderRadius: 'var(--radius-pill)',
                            border: '1px solid var(--agent-events-border, var(--border-hairline))',
                            backgroundColor: 'var(--agent-events-bg)',
                            color: 'var(--agent-events)',
                            fontSize: '11px',
                            fontWeight: 700,
                            textDecoration: 'none',
                            cursor: 'pointer',
                          }}
                        >
                          <span>{ev.handle || 'Club IG'}</span>
                          <ExternalLink size={11} />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedEvent(ev)
                        }}
                        title="View upcoming & recent event details"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '5px 10px',
                          borderRadius: 'var(--radius-pill)',
                          border: '1px solid var(--border-hairline)',
                          backgroundColor: 'var(--bg-surface-raised)',
                          color: 'var(--accent)',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <span>View Event Info</span>
                      </button>
                    </div>

                    {ev.submitted_by && (
                      <div style={{ fontSize: '10.5px', color: 'var(--text-dim)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <span>by</span>
                        <UserAvatar username={ev.submitted_by} size={18} showHandle onClickProfile={onOpenProfile} />
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {viewMode === 'calendar' && (
        <div className="glass-card" style={{ padding: '20px' }}>
          <EventsCalendarView events={displayedEvents} onSelectEvent={setSelectedEvent} />
        </div>
      )}

      {viewMode === 'map' && (
        <div className="glass-card" style={{ padding: '16px' }}>
          <CityMap
            events={displayedEvents}
            trafficData={trafficData}
            theme={theme}
            embedded={true}
            onOpenHostModal={onOpenHostModal}
          />
        </div>
      )}

      <SubmitEventModal
        isOpen={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
      />

      <ModerationQueueModal
        isOpen={queueModalOpen}
        onClose={() => setQueueModalOpen(false)}
        onOpenProfile={onOpenProfile}
      />

      <EventPostModal
        isOpen={Boolean(activeDetail)}
        event={activeDetail}
        onClose={() => setSelectedEvent(null)}
        onAskScout={onOpenChat}
        onOpenProfile={onOpenProfile}
        cityCheckSlot={activeDetail && renderCityCheck ? renderCityCheck(activeDetail) : null}
      />
    </div>
  )
}
