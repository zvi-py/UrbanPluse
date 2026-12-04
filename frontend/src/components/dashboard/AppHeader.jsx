import React, { useState, useEffect, useMemo, useRef } from 'react'
import {
  MapPin,
  Sun,
  Moon,
  Clock,
  Lock,
  LogOut,
  Bell,
  Search,
  X,
  User,
  Calendar,
  MessageSquare,
  Navigation,
} from 'lucide-react'
import { dataService } from '../../services/dataService.js'
import { BELAGAVI_58_WARDS } from '../../data/belagavi58Wards.js'
import { trainAllAgentsFromActivity } from '../../utils/belagaviResponder.js'
import {
  BELAGAVI_AREA_COORDS,
  getStoredStudentLocation,
  requestAndTrackLiveLocation,
  setManualAreaLocation,
  stopLiveLocation,
  subscribeLocationChanges,
} from '../../utils/locationTracker.js'

export default function AppHeader({
  theme,
  onToggleTheme,
  onOpenProfile,
  onLock,
  onLogout,
  currentProfile,
  unreadNotifications = 0,
  onOpenNotifications,
  trafficLocations = [],
  backendEvents = [],
  onSelectSearchEvent,
  onSelectSearchPost,
  onSelectSearchTraffic,
  onSelectSearchWard,
}) {
  const isLight = theme === 'light'

  // Live ticking clock & date (Asia/Kolkata IST)
  const [currentTime, setCurrentTime] = useState(() => new Date())
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [communityTick, setCommunityTick] = useState(0)
  const [studentLoc, setStudentLoc] = useState(() => getStoredStudentLocation())
  const [locMenuOpen, setLocMenuOpen] = useState(false)
  const [locStatusMsg, setLocStatusMsg] = useState('')
  const searchWrapRef = useRef(null)
  const locWrapRef = useRef(null)

  useEffect(() => {
    return dataService.subscribe(() => setCommunityTick((t) => t + 1))
  }, [])

  useEffect(() => {
    return subscribeLocationChanges((nextLoc) => setStudentLoc(nextLoc))
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const onDocClick = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSearchOpen(false)
      }
      if (locWrapRef.current && !locWrapRef.current.contains(e.target)) {
        setLocMenuOpen(false)
      }
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false)
        setLocMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const followingSet = useMemo(() => {
    const me = currentProfile?.username || dataService.getCurrentUsername()
    return new Set(me ? dataService.getFollowing(me) : [])
  }, [currentProfile?.username, communityTick])

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return { accounts: [], events: [], posts: [], places: [], total: 0 }

    const accountQuery = q.replace(/^@+/, '')
    const profiles = dataService.listProfiles({ q: accountQuery }).slice(0, 6)

    const hubEvents = dataService.listEvents({ q })
    const seenEventTitles = new Set(hubEvents.map((e) => (e.title || '').toLowerCase()))
    const extraEvents = (Array.isArray(backendEvents) ? backendEvents : [])
      .filter((e) => !seenEventTitles.has((e.title || '').toLowerCase()))
      .filter((e) => `${e.title || ''} ${e.venue || ''} ${e.area || ''} ${e.category || ''} ${e.handle || ''} ${e.organiser || ''} ${Array.isArray(e.hashtags) ? e.hashtags.join(' ') : ''}`.toLowerCase().includes(q))
    const events = [...hubEvents, ...extraEvents].slice(0, 4)

    const posts = dataService.listPosts({ q }).slice(0, 4)

    const roadMatches = (Array.isArray(trafficLocations) ? trafficLocations : [])
      .filter((loc) => `${loc.location || ''} ${loc.incident || ''}`.toLowerCase().includes(q))
      .slice(0, 2)
      .map((loc) => ({
        kind: 'road',
        id: `road-${loc.location}`,
        title: loc.location,
        sub: `Traffic ${Math.round((loc.congestion_score || 0) * 100)}% load (${loc.congestion_level || 'live'})`,
        raw: loc,
      }))

    const wardMatches = BELAGAVI_58_WARDS
      .filter((w) => `${w.name} ${w.locality} ward ${w.ward_number}`.toLowerCase().includes(q))
      .slice(0, 2)
      .map((w) => ({
        kind: 'ward',
        id: `ward-${w.ward_id}`,
        title: w.name,
        sub: `${w.locality}${w.current_aqi ? ` · ${w.current_aqi} AQI` : ''}`,
        raw: w,
      }))

    const places = [...roadMatches, ...wardMatches].slice(0, 4)
    const total = profiles.length + events.length + posts.length + places.length
    return { accounts: profiles, events, posts, places, total }
  }, [searchQuery, backendEvents, trafficLocations, communityTick])

  const handleSelectItem = (kind, item) => {
    const qText = searchQuery.trim()
    setSearchOpen(false)
    setSearchQuery('')

    if (kind === 'account') {
      trainAllAgentsFromActivity({
        category: 'search_account',
        targetAgents: ['student'],
        query: `${qText} ${item.name} ${item.college}`,
      })
      if (onOpenProfile) onOpenProfile(item.username)
      return
    }
    if (kind === 'event') {
      trainAllAgentsFromActivity({
        category: 'search_event',
        targetAgents: ['events', 'traffic'],
        query: `${qText} ${item.title} ${item.area || item.venue || ''}`,
      })
      if (onSelectSearchEvent) onSelectSearchEvent(item)
      return
    }
    if (kind === 'post') {
      trainAllAgentsFromActivity({
        category: 'search_post',
        targetAgents: ['student', 'events'],
        query: `${qText} ${item.title} ${item.area || ''}`,
      })
      if (onSelectSearchPost) onSelectSearchPost(item)
      return
    }
    if (kind === 'road') {
      trainAllAgentsFromActivity({
        category: 'search_traffic',
        targetAgents: ['traffic'],
        query: `${qText} ${item.title}`,
      })
      if (onSelectSearchTraffic) onSelectSearchTraffic(item.raw)
      return
    }
    if (kind === 'ward') {
      trainAllAgentsFromActivity({
        category: 'search_ward',
        targetAgents: ['environment'],
        query: `${qText} ${item.title}`,
      })
      if (onSelectSearchWard) onSelectSearchWard(item.raw)
    }
  }

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && searchResults.total > 0) {
      e.preventDefault()
      if (searchResults.events.length > 0) handleSelectItem('event', searchResults.events[0])
      else if (searchResults.accounts.length > 0) handleSelectItem('account', searchResults.accounts[0])
      else if (searchResults.posts.length > 0) handleSelectItem('post', searchResults.posts[0])
      else if (searchResults.places.length > 0) handleSelectItem(searchResults.places[0].kind, searchResults.places[0])
    }
  }

  const formattedDate = currentTime.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  const formattedTime = currentTime.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })

  return (
    <header
      className="app-header-container"
      data-snap-ledge="header"
      style={{
        height: '56px',
        borderBottom: '1px solid var(--border-hairline)',
        backgroundColor: 'var(--bg-surface)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '0 24px',
        position: 'sticky',
        top: 0,
        zIndex: 90,
        transition: 'background-color 0.2s ease, border-color 0.2s ease',
      }}
    >
      {/* Mobile Brand Title (Shown only on phone screens) */}
      <div className="app-header-mobile-brand mobile-only">
        <img src="/app-icon.png" alt="UrbanPulse" style={{ width: '28px', height: '28px', borderRadius: '7px', objectFit: 'contain' }} />
        <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
          UrbanPulse
        </span>
      </div>

      {/* Left: Global Search Bar */}
      <div className="app-header-search-row" style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
        {/* Global Search Bar for Events, Accounts, Posts, Roads & Wards */}
        <div ref={searchWrapRef} className="app-header-search-wrap" data-tour-id="global-search" style={{ position: 'relative', flex: 1, maxWidth: '410px', minWidth: '120px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              padding: '6px 11px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--bg-surface-raised)',
              border: searchOpen ? '1px solid var(--accent)' : '1px solid var(--border-hairline)',
              transition: 'border-color 0.15s ease',
            }}
          >
            <Search size={13} color="var(--text-dim)" />
            <input
              type="text"
              aria-label="Global search for events, accounts, posts, and Belagavi areas"
              value={searchQuery}
              onFocus={() => {
                setSearchOpen(true)
                dataService.syncNow?.()
              }}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setSearchOpen(true)
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search events, @accounts, posts, roads..."
              style={{
                border: 'none',
                outline: 'none',
                background: 'transparent',
                color: 'var(--text-primary)',
                fontSize: '12.5px',
                width: '100%',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear global search"
                onClick={() => setSearchQuery('')}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: 0, display: 'flex' }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          {searchOpen && searchQuery.trim().length > 0 && (
            <div
              className="app-header-search-dropdown"
              role="listbox"
              aria-label="Global search results"
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                width: 'min(410px, 100%)',
                maxHeight: '420px',
                overflowY: 'auto',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
                borderRadius: '12px',
                boxShadow: '0 16px 38px rgba(26, 25, 24, 0.16)',
                padding: '8px',
                zIndex: 1100,
              }}
            >
              {searchResults.total === 0 ? (
                <div style={{ padding: '14px 12px', fontSize: '12px', color: 'var(--text-dim)', textAlign: 'center' }}>
                  No accounts, events, posts, or areas matched &ldquo;{searchQuery.trim()}&rdquo;.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {searchResults.accounts.length > 0 && (
                    <div>
                      <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '4px 8px' }}>
                        Accounts
                      </div>
                      {searchResults.accounts.map((acc) => {
                        const isMe = (currentProfile?.username || dataService.getCurrentUsername()) === acc.username
                        const isFollowing = followingSet.has(acc.username)
                        return (
                          <div
                            key={acc.username}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '3px 4px',
                              borderRadius: '8px',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectItem('account', acc)}
                              style={{
                                flex: 1,
                                minWidth: 0,
                                textAlign: 'left',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '9px',
                                padding: '5px 6px',
                                borderRadius: '8px',
                                border: 'none',
                                backgroundColor: 'transparent',
                                cursor: 'pointer',
                              }}
                            >
                              <User size={14} color="var(--agent-student, #265B9A)" />
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {acc.name} <span style={{ fontWeight: 500, color: 'var(--text-dim)' }}>@{acc.username}</span>
                                </div>
                                <div style={{ fontSize: '11px', color: 'var(--text-dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {acc.college}{acc.branch ? ` · ${acc.branch}` : ''}
                                </div>
                              </div>
                            </button>
                            {!isMe && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  dataService.toggleFollow(acc.username)
                                  setCommunityTick((t) => t + 1)
                                }}
                                style={{
                                  flexShrink: 0,
                                  padding: '4px 10px',
                                  borderRadius: 'var(--radius-pill)',
                                  border: `1px solid ${isFollowing ? 'var(--border-hairline)' : 'var(--accent)'}`,
                                  backgroundColor: isFollowing ? 'var(--bg-surface-raised)' : 'var(--accent)',
                                  color: isFollowing ? 'var(--text-primary)' : '#fff',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                {isFollowing ? 'Following' : '+ Follow'}
                              </button>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {searchResults.events.length > 0 && (
                    <div>
                      <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '4px 8px' }}>
                        Events &amp; Clubs
                      </div>
                      {searchResults.events.map((ev) => (
                        <button
                          key={ev.id || ev.event_id || ev.title}
                          type="button"
                          onClick={() => handleSelectItem('event', ev)}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '9px',
                            padding: '7px 8px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: 'transparent',
                            cursor: 'pointer',
                          }}
                        >
                          <Calendar size={14} color="var(--accent, #930400)" />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {ev.title}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {ev.venue || ev.area} · {ev.category || 'Event'}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.posts.length > 0 && (
                    <div>
                      <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '4px 8px' }}>
                        Community Posts
                      </div>
                      {searchResults.posts.map((post) => (
                        <button
                          key={post.id}
                          type="button"
                          onClick={() => handleSelectItem('post', post)}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '9px',
                            padding: '7px 8px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: 'transparent',
                            cursor: 'pointer',
                          }}
                        >
                          <MessageSquare size={14} color="var(--agent-events, #9A243F)" />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {post.title}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              by @{post.author || post.authorUsername || post.authorName || 'member'} · {post.area || 'Belagavi'}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.places.length > 0 && (
                    <div>
                      <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '4px 8px' }}>
                        Roads &amp; Wards
                      </div>
                      {searchResults.places.map((pl) => (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => handleSelectItem(pl.kind, pl)}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '9px',
                            padding: '7px 8px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: 'transparent',
                            cursor: 'pointer',
                          }}
                        >
                          {pl.kind === 'road' ? (
                            <Navigation size={14} color="var(--accent)" />
                          ) : (
                            <MapPin size={14} color="var(--agent-env, #5D673B)" />
                          )}
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {pl.title}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {pl.sub}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Controls: Live Location Pill, Clock, Theme Toggle, Bell, Profile, Lock */}
      <div className="app-header-actions" data-tour-id="header-actions" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
        {/* Live Student Location & Agent Grounding Pill */}
        <div ref={locWrapRef} style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => setLocMenuOpen((o) => !o)}
            title={
              studentLoc?.enabled
                ? `Live area: ${studentLoc.area} (used by your 4 AI agents cleanly without home GPS exposure)`
                : 'Enable live location / area so agents assist nearby & train city models'
            }
            aria-label="Live student location"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '5px 10px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: studentLoc?.enabled ? 'var(--agent-events-bg)' : 'var(--bg-surface-raised)',
              border: `1px solid ${studentLoc?.enabled ? 'var(--accent)' : 'var(--border-hairline)'}`,
              color: studentLoc?.enabled ? 'var(--accent)' : 'var(--text-secondary)',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <MapPin size={12} color={studentLoc?.enabled ? 'var(--accent)' : 'var(--text-dim)'} />
            <span>{studentLoc?.enabled ? studentLoc.area : 'Share Area'}</span>
          </button>

          {locMenuOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                width: '280px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
                borderRadius: '14px',
                boxShadow: '0 16px 40px rgba(0,0,0,0.18)',
                padding: '12px',
                zIndex: 420,
                display: 'flex',
                flexDirection: 'column',
                gap: '9px',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)' }}>
                Live Student Location
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-dim)', lineHeight: 1.4 }}>
                Tailors Traffic Rover detours, nearby Events distance, quiet study spots &amp; trains city zone models (area-level only — private).
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  onClick={async () => {
                    setLocStatusMsg('Locating...')
                    try {
                      const res = await requestAndTrackLiveLocation()
                      setLocStatusMsg(`Active near ${res?.state?.area || 'Belagavi'}`)
                    } catch {
                      setLocStatusMsg('GPS unavailable — pick your Belagavi area below.')
                    }
                  }}
                  style={{
                    flex: 1,
                    padding: '6px 10px',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: 'var(--accent)',
                    color: '#FFFFFF',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Use Live GPS
                </button>
                {studentLoc?.enabled && (
                  <button
                    type="button"
                    onClick={() => {
                      stopLiveLocation()
                      setLocStatusMsg('Tracking paused')
                    }}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '9px',
                      border: '1px solid var(--border-hairline)',
                      backgroundColor: 'var(--bg-surface-raised)',
                      color: 'var(--text-secondary)',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Pause
                  </button>
                )}
              </div>
              {locStatusMsg && (
                <div style={{ fontSize: '10.5px', color: 'var(--accent)', fontWeight: 600 }}>{locStatusMsg}</div>
              )}
              <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Or Pin Belagavi Area
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                {BELAGAVI_AREA_COORDS.slice(0, 8).map((a) => {
                  const active = studentLoc?.enabled && studentLoc?.area === a.name
                  return (
                    <button
                      key={a.name}
                      type="button"
                      onClick={() => {
                        setManualAreaLocation(a.name)
                        setLocStatusMsg(`Pinned near ${a.name}`)
                      }}
                      style={{
                        padding: '4px 8px',
                        borderRadius: '999px',
                        border: `1px solid ${active ? 'var(--accent)' : 'var(--border-hairline)'}`,
                        backgroundColor: active ? 'var(--agent-events-bg)' : 'var(--bg-surface-raised)',
                        color: active ? 'var(--accent)' : 'var(--text-secondary)',
                        fontSize: '10.5px',
                        fontWeight: active ? 700 : 600,
                        cursor: 'pointer',
                      }}
                    >
                      {a.name}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Live Date & Time Clock (Real-time IST) */}
        <div
          className="desktop-only"
          title={`Live Indian Standard Time: ${formattedDate} ${formattedTime}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 11px',
            borderRadius: 'var(--radius-pill)',
            backgroundColor: 'var(--bg-surface-raised)',
            border: '1px solid var(--border-hairline)',
            color: 'var(--text-secondary)',
            fontSize: '11px',
            fontWeight: 600,
            fontFamily: 'monospace',
            whiteSpace: 'nowrap',
          }}
        >
          <Clock size={12} color="var(--accent)" />
          <span>{formattedDate} · {formattedTime}</span>
        </div>

        {/* Theme Toggle (Light / Dark) */}
        <button
          onClick={onToggleTheme}
          title={`Switch to ${isLight ? 'Dark' : 'Light'} Mode`}
          style={{
            background: 'var(--bg-surface-raised)',
            border: '1px solid var(--border-hairline)',
            color: 'var(--text-primary)',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          {isLight ? <Moon size={14} /> : <Sun size={14} />}
        </button>

        {/* Notifications Bell */}
        {onOpenNotifications && (
          <button
            onClick={onOpenNotifications}
            title="City Check & Community Notifications"
            aria-label="Notifications"
            style={{
              position: 'relative',
              background: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              color: 'var(--text-secondary)',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <Bell size={13} />
            {unreadNotifications > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-3px',
                  right: '-3px',
                  minWidth: '15px',
                  height: '15px',
                  borderRadius: '999px',
                  backgroundColor: 'var(--accent)',
                  color: '#FFFFFF',
                  fontSize: '9px',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 3px',
                }}
              >
                {unreadNotifications}
              </span>
            )}
          </button>
        )}

        {/* Student Profile Trigger */}
        {onOpenProfile && (
          <button
            onClick={() => onOpenProfile()}
            title={currentProfile ? `@${currentProfile.username} · ${currentProfile.college}` : 'Open Profile'}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '3px 10px 3px 4px',
              borderRadius: 'var(--radius-pill)',
              background: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              fontSize: '11.5px',
              fontWeight: 700,
              transition: 'all 0.15s ease',
            }}
          >
            <div
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: currentProfile?.color || 'var(--agent-student)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '11px',
                fontWeight: 800,
                boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                overflow: 'hidden',
              }}
            >
              {currentProfile?.avatarUrl ? (
                <img src={currentProfile.avatarUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                (currentProfile?.name || 'U')[0].toUpperCase()
              )}
            </div>
            <span className="desktop-only" style={{ maxWidth: '95px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {currentProfile ? `@${currentProfile.username}` : 'Profile'}
            </span>
          </button>
        )}

        {/* Log Out Account Button */}
        {onLogout && currentProfile && (
          <button
            type="button"
            onClick={onLogout}
            title="Log out and switch profile"
            aria-label="Log out"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '5px 10px',
              borderRadius: 'var(--radius-pill)',
              background: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              color: 'var(--text-secondary)',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <LogOut size={13} />
            <span className="desktop-only">Log out</span>
          </button>
        )}

        {/* Lock / Passcode Gate Button */}
        {onLock && (
          <button
            type="button"
            onClick={onLock}
            title="Lock Dashboard (Return to Login & Passcode Gate)"
            aria-label="Lock"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '5px 10px',
              borderRadius: 'var(--radius-pill)',
              background: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              color: 'var(--text-secondary)',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Lock size={13} />
            <span className="desktop-only">Lock</span>
          </button>
        )}
      </div>
    </header>
  )
}
