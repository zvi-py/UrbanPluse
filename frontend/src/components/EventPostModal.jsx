import React, { useState, useEffect } from 'react'
import {
  X,
  ExternalLink,
  Share2,
  Heart,
  MapPin,
  Clock,
  Users,
  MessageSquare,
  CheckCircle2,
  Calendar,
  CalendarPlus,
  Flag,
  Hash,
} from 'lucide-react'
import { downloadEventIcs } from '../utils/sanitize.js'
import { dataService } from '../services/dataService.js'
import UserAvatar from './community/UserAvatar.jsx'
import ReportDialog from './community/ReportDialog.jsx'

export function extractEventHashtags(ev) {
  if (!ev) return ['belagavievents', 'belagavi']
  const seen = new Set()
  const out = []
  const pushTag = (raw) => {
    const clean = String(raw || '')
      .trim()
      .replace(/^#+/, '')
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '')
    if (clean.length >= 3 && clean.length <= 28 && !seen.has(clean)) {
      seen.add(clean)
      out.push(clean)
    }
  }

  // 1. Explicit hashtags / tags on event or inline #hashtags in title & description
  const explicitList = Array.isArray(ev.hashtags)
    ? ev.hashtags
    : String(ev.hashtags || '').split(/[\s,]+/)
  explicitList.forEach(pushTag)
  if (Array.isArray(ev.tags)) ev.tags.forEach(pushTag)

  const rawText = `${ev.title || ''} ${ev.description || ''}`
  for (const m of rawText.matchAll(/#([a-zA-Z0-9_]{3,28})/g)) {
    pushTag(m[1])
  }

  // 2. Recognised Belagavi fests, campuses & organisations
  const blob = `${ev.title || ''} ${ev.venue || ''} ${ev.organiser || ev.organizer || ''} ${ev.description || ''}`.toLowerCase()
  if (/\baura\b/.test(blob)) pushTag('aurabelagavi')
  if (/samveekshana/.test(blob)) pushTag('samveekshana')
  if (/pleiades/.test(blob)) pushTag('klepleiades')
  if (/kle|kletech|\bbvb\b/.test(blob)) pushTag('kletech')
  if (/gogte|\bgit\b|klsgit/.test(blob)) pushTag('klsgit')
  if (/\bvtu\b|jnana sangama/.test(blob)) pushTag('vtubelagavi')
  if (/sgbit|balekundri/.test(blob)) pushTag('sgbit')
  if (/jcer|jain college/.test(blob)) pushTag('jcerbelagavi')

  // 3. Concise title keyword tag (max 2 meaningful words) + city/category fallback
  const stopWords = new Set([
    'official', 'campus', 'events', 'event', 'notices', 'notice', 'feed', 'student',
    'students', 'chapters', 'chapter', 'circulars', 'university', 'college', 'institute',
    'technology', 'belagavi', 'belgaum', 'karnataka', 'with', 'and', 'for', 'the', 'from',
  ])
  const titleWords = String(ev.title || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w) && !/^\d+$/.test(w))
  if (titleWords.length > 0 && out.length < 3) {
    pushTag(titleWords.slice(0, 2).join(''))
  }

  const catClean = String(ev.category || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  if (catClean) pushTag(`belagavi${catClean}`)
  pushTag('belagavievents')
  pushTag('belagavi')

  return out.slice(0, 4)
}

export function isExactPostUrl(raw) {
  if (typeof raw !== 'string') return false
  let trimmed = raw.trim()
  if (!trimmed) return false
  if (/^(www\.)?(instagram\.com|linkedin\.com|devfolio\.co|unstop\.com)/i.test(trimmed)) {
    trimmed = `https://${trimmed}`
  }
  if (!/^https?:\/\//i.test(trimmed)) return false
  if (/example\.(org|com)/i.test(trimmed)) return false
  try {
    const u = new URL(trimmed)
    const host = u.hostname.toLowerCase()
    const path = u.pathname || '/'
    if (host.includes('instagram.com')) {
      return /^\/(p|reel|reels|tv)\/[A-Za-z0-9_-]+/i.test(path)
    }
    if (host.includes('linkedin.com')) {
      return /^\/(posts|events|feed\/update|pulse)\/[A-Za-z0-9_.%:?=&-]+/i.test(path)
    }
    if (/\/(explore\/tags|search\/results)\b/i.test(path)) return false
    return (path && path !== '/' && path.length > 1) || host === 'hackgenesis.klescet.ac.in'
  } catch {
    return false
  }
}

export function getInstagramHashtagSearchUrl(ev, specificTag = null) {
  const tags = extractEventHashtags(ev)
  const tag = String(specificTag || tags[0] || 'belagavievents')
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
  return `https://www.instagram.com/explore/tags/${tag || 'belagavievents'}/`
}

export function getEventPostUrl(ev) {
  if (!ev) return ''
  const candidates = [ev.post_url, ev.link, ev.source_url, ev.url]
  for (const raw of candidates) {
    if (!isExactPostUrl(raw)) continue
    const trimmed = String(raw).trim()
    return /^(www\.)?(instagram\.com|linkedin\.com|devfolio\.co|unstop\.com)/i.test(trimmed)
      ? `https://${trimmed}`
      : trimmed
  }
  return ''
}

export function getEventClubUrl(ev) {
  if (!ev) return ''
  const raw = typeof ev.club_url === 'string' ? ev.club_url.trim() : ''
  if (!raw) return ''
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw.replace(/^\/+/, '')}`
}

const CLUB_LOGO_MAP = {
  'BELAGAVI-KLETECH-PORTAL': '/clubs/kletech.png',
  'BELAGAVI-KLSGIT-PORTAL': '/clubs/kls_git.webp',
  'LINKEDIN-KLSGIT-IEEE': '/clubs/kls_git.webp',
  'BELAGAVI-VTU-PORTAL': '/clubs/vtu.png',
  'BELAGAVI-SGBIT-PORTAL': '/clubs/sgbit.png',
  'BELAGAVI-HACK-SGBIT': '/clubs/sgbit.png',
  'BELAGAVI-HACK-GENESIS': '/clubs/hackgenesis_ieee.png',
  'BELAGAVI-CLUB-BOOKCLUB': '/clubs/belagavi_bookclub.png',
  'BELAGAVI-CLUB-VCC': '/clubs/venugram_cycling.jpg',
  'BELAGAVI-SPORTS-DUATHLON': '/clubs/venugram_cycling.jpg',
  '@belagavibookclub': '/clubs/belagavi_bookclub.png',
  '@venugramcycling': '/clubs/venugram_cycling.jpg',
}

export function getEventClubLogo(ev) {
  if (!ev) return ''
  const rawLogo = typeof ev.logo === 'string' ? ev.logo.trim() : ''
  if (rawLogo && !/\/clubs\/[^/]+\.svg$/i.test(rawLogo)) return rawLogo
  return CLUB_LOGO_MAP[ev.id] || CLUB_LOGO_MAP[ev.event_id] || CLUB_LOGO_MAP[String(ev.handle || '').toLowerCase()] || ''
}

export function getEventSocialMeta(ev) {
  if (!ev) {
    return {
      platform: 'Campus Bulletin',
      author: 'SGBIT Student Cell',
      handle: '@sgbit_belagavi',
      caption: 'Stay tuned for more updates on campus activities and student community events in Belagavi!',
      likes: 120,
      comments: 14,
    }
  }

  const src = String(ev.source || '').toLowerCase()
  const isInsta =
    src === 'instagram' ||
    ev.event_id?.includes('fest') ||
    /fest|cultural|theatre|music|concert|arts/i.test(ev.title || '')
  const isLinkedIn =
    src === 'linkedin' ||
    /hackathon|tech|ai|robotics|ieee|acm|workshop|dev|code|founder|pitch/i.test(ev.title || '')

  const platform =
    src === 'devfolio'
      ? 'Devfolio'
      : src === 'unstop'
      ? 'Unstop'
      : isInsta
      ? 'Instagram'
      : isLinkedIn
      ? 'LinkedIn'
      : 'Campus Bulletin'
  const author = ev.author || ev.organiser || ev.organizer || (isInsta ? 'Belagavi Youth & Fests' : isLinkedIn ? 'Belagavi Tech Guild' : 'SGBIT Campus Community')
  const handle =
    ev.handle ||
    `@${(author || 'belagavi')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '_')
      .slice(0, 18)}`

  const defaultCaption = isInsta
    ? `${ev.title} at ${ev.venue || 'Belagavi'}. Share with friends and add to your calendar.`
    : isLinkedIn
    ? `${ev.title} at ${ev.venue || 'Belagavi'}. Open for students, builders, and campus teams.`
    : `${ev.title} at ${ev.venue || 'Belagavi'}.`

  const caption = ev.caption || defaultCaption
  const likes = ev.likes || (ev.expected_attendance ? Math.round(ev.expected_attendance * 0.18) + 42 : 168)
  const comments = ev.comments || Math.round(likes * 0.14) + 6

  return {
    platform,
    author,
    handle,
    caption,
    likes,
    comments,
    isInsta,
    isLinkedIn,
  }
}

export default function EventPostModal({
  isOpen,
  event,
  onClose,
  onRsvp,
  isRsvp = false,
  onShareWhatsApp,
  onAskScout,
  onOpenProfile,
  cityCheckSlot = null,
}) {
  const [reportOpen, setReportOpen] = useState(false)
  const [attachedPostUrl, setAttachedPostUrl] = useState('')
  const [draftPostUrl, setDraftPostUrl] = useState('')
  const [postUrlError, setPostUrlError] = useState('')
  const [, setTick] = useState(0)

  useEffect(() => {
    setAttachedPostUrl('')
    setDraftPostUrl('')
    setPostUrlError('')
  }, [event?.id, event?.event_id])

  if (!isOpen || !event) return null

  const evId = event.id || event.event_id
  const currentUser = dataService.getCurrentUsername() || 'guest'
  const interestedList = event.interested_users || []
  const isHubInterested = interestedList.includes(currentUser)
  const effectiveInterested = event.id ? isHubInterested : isRsvp
  const interestedCount = event.id ? interestedList.length : (isRsvp ? 1 : 0)

  const handleToggleInterested = () => {
    if (event.id) {
      dataService.toggleInterestedEvent(event.id)
      setTick((t) => t + 1)
    } else if (onRsvp) {
      onRsvp(evId)
    }
  }

  const resolvedPostUrl = attachedPostUrl || getEventPostUrl(event)
  const postUrl = resolvedPostUrl
  const clubUrl = getEventClubUrl(event)
  const clubLogo = getEventClubLogo(event)
  const hashtags = extractEventHashtags(event)
  const meta = getEventSocialMeta(event)

  const isInsta = meta.isInsta
  const isLinkedIn = meta.isLinkedIn

  const accentColor = isInsta ? 'var(--agent-events)' : isLinkedIn ? 'var(--agent-student)' : 'var(--agent-traffic)'
  const accentBg = isInsta ? 'var(--agent-events-bg)' : isLinkedIn ? 'var(--agent-student-bg)' : 'var(--agent-traffic-bg)'

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Upcoming'
    try {
      const dt = new Date(dateStr)
      return dt.toLocaleDateString('en-US', {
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

  const handleOpenPostDirectly = () => {
    if (!postUrl) return
    window.open(postUrl, '_blank', 'noopener,noreferrer')
  }

  const handleAttachPostUrl = (e) => {
    e.preventDefault()
    const candidate = draftPostUrl.trim()
    if (!isExactPostUrl(candidate)) {
      setPostUrlError('Enter an exact post permalink (instagram.com/p/..., instagram.com/reel/..., linkedin.com/posts/..., or official event URL).')
      return
    }
    const normalized = /^(www\.)?(instagram\.com|linkedin\.com|devfolio\.co|unstop\.com)/i.test(candidate)
      ? `https://${candidate}`
      : candidate
    setPostUrlError('')
    setAttachedPostUrl(normalized)
    setDraftPostUrl('')
    if (evId) {
      dataService.attachEventPostUrl(evId, normalized, event)
    }
  }

  const handleWhatsAppShare = () => {
    if (onShareWhatsApp) {
      onShareWhatsApp(event)
      return
    }
    const shareTarget = postUrl || `${window.location.origin}/?tab=events&event=${encodeURIComponent(evId || '')}`
    const text = `Check out "${event.title}" in ${event.area || event.venue || 'Belagavi'} (${formatDate(event.start || event.start_datetime)}) — ${shareTarget}`
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(8px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        animation: 'fadeIn 0.2s ease',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        style={{
          width: '580px',
          maxWidth: '96vw',
          maxHeight: '92vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-surface, #FFFFFF)',
          borderRadius: 'var(--radius-xl, 16px)',
          border: '1px solid var(--border-hairline)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.28)',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Bar */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          {/* Author info + source */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: clubLogo ? '11px' : '50%',
                backgroundColor: accentBg,
                color: accentColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '15px',
                border: `1.5px solid ${accentColor}33`,
                overflow: 'hidden',
                flexShrink: 0,
              }}
            >
              {clubLogo ? (
                <img
                  src={clubLogo}
                  alt={meta.author}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                  style={{ width: '100%', height: '100%', objectFit: 'contain', backgroundColor: '#FFFFFF', padding: '2px' }}
                />
              ) : (
                meta.author.charAt(0).toUpperCase()
              )}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {meta.author}
                </span>
                <CheckCircle2 size={14} color={accentColor} fill={accentBg} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'var(--text-dim)' }}>
                <span>{meta.handle}</span>
                <span>•</span>
                <span
                  style={{
                    color: accentColor,
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: accentBg,
                  }}
                >
                  {meta.platform}
                </span>
              </div>
            </div>
          </div>

          {/* Close button */}
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-dim)',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            title="Close post (Esc)"
          >
            <X size={20} />
          </button>
        </div>

        {/* Post Content Body */}
        <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Title */}
          <div>
            <div
              style={{
                display: 'inline-block',
                fontSize: '11px',
                fontWeight: 800,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: accentColor,
                marginBottom: '6px',
              }}
            >
              #{event.category || 'EVENT'} · BELAGAVI
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-display, Playfair Display)',
                fontSize: '22px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                margin: 0,
                lineHeight: 1.3,
              }}
            >
              {event.title}
            </h2>
          </div>

          {/* Key Event Metadata Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '10px',
              backgroundColor: 'var(--bg-surface-raised, #F8FAFC)',
              padding: '12px 14px',
              borderRadius: 'var(--radius-lg, 12px)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <MapPin size={16} color="var(--agent-traffic)" style={{ marginTop: '2px', flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '10px', color: 'var(--text-dim)', fontWeight: 700, textTransform: 'uppercase' }}>
                  Venue
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {event.venue || 'Belagavi, Karnataka'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Clock size={16} color="var(--text-dim)" style={{ marginTop: '2px', flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '10px', color: 'var(--text-dim)', fontWeight: 700, textTransform: 'uppercase' }}>
                  Date & Time
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {formatDate(event.start_datetime)}
                </div>
              </div>
            </div>

            {event.expected_attendance && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                <Users size={16} color="var(--agent-student)" style={{ marginTop: '2px', flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: '10px', color: 'var(--text-dim)', fontWeight: 700, textTransform: 'uppercase' }}>
                    Turnout Expected
                  </div>
                  <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    ~{event.expected_attendance} Students & Attendees
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Calendar size={16} color={accentColor} style={{ marginTop: '2px', flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '10px', color: 'var(--text-dim)', fontWeight: 700, textTransform: 'uppercase' }}>
                  Organizer
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {event.organiser || event.organizer || meta.author}
                </div>
              </div>
            </div>
          </div>

          {/* Submitted by attribution & Price / Size badges */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', fontSize: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span style={{ padding: '3px 9px', borderRadius: 'var(--radius-pill)', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', fontWeight: 700, color: 'var(--text-primary)' }}>
                {event.price_type === 'paid' ? `₹${event.price_amount || 150}` : 'Free Entry'}
              </span>
              {event.expected_size && (
                <span style={{ padding: '3px 9px', borderRadius: 'var(--radius-pill)', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                  Size: {event.expected_size}
                </span>
              )}
              {event.source && (
                <span style={{ padding: '3px 9px', borderRadius: 'var(--radius-pill)', backgroundColor: accentBg, color: accentColor, fontWeight: 700 }}>
                  Source: {event.source}
                </span>
              )}
            </div>

            {event.submitted_by && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-dim)' }}>
                <span>Submitted by</span>
                <UserAvatar username={event.submitted_by} size={20} showHandle onClickProfile={onOpenProfile} />
              </div>
            )}
          </div>

          {event.image && (
            <img
              src={event.image}
              alt={event.title}
              style={{ width: '100%', maxHeight: '220px', objectFit: 'cover', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-hairline)' }}
            />
          )}

          {/* Description / Social Caption */}
          <div
            style={{
              fontSize: '13.5px',
              lineHeight: 1.6,
              color: 'var(--text-secondary)',
              whiteSpace: 'pre-wrap',
              borderLeft: `3px solid ${accentColor}`,
              paddingLeft: '12px',
              margin: '4px 0',
            }}
          >
            {event.description || meta.caption}
          </div>

          {/* Recent & Upcoming Event Details Panel */}
          {(event.recent_event_info || (Array.isArray(event.event_highlights) && event.event_highlights.length > 0)) && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '12px',
                backgroundColor: accentBg,
                border: `1px solid ${accentColor}28`,
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: accentColor }}>
                Recent &amp; Upcoming Event Info
              </div>
              {event.recent_event_info && (
                <p style={{ margin: 0, fontSize: '12.5px', lineHeight: 1.55, color: 'var(--text-primary)' }}>
                  {event.recent_event_info}
                </p>
              )}
              {Array.isArray(event.event_highlights) && event.event_highlights.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {event.event_highlights.map((item) => (
                    <span
                      key={item}
                      style={{
                        padding: '3px 9px',
                        borderRadius: '999px',
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-hairline)',
                        color: 'var(--text-primary)',
                        fontSize: '11px',
                        fontWeight: 600,
                      }}
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* AI Discovery & Model Training Hashtags (informational only — never redirects to tag pages) */}
          {hashtags.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-dim)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                <Hash size={12} color="var(--agent-events)" />
                AI discovery tags:
              </span>
              {hashtags.map((tag) => (
                <span
                  key={tag}
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    backgroundColor: 'var(--agent-events-bg)',
                    border: '1px solid var(--border-hairline)',
                    color: 'var(--agent-events)',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* City Check Block Slot (Phase 5) */}
          {cityCheckSlot}

          {/* Social Stats Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              paddingTop: '6px',
              borderTop: '1px solid var(--border-hairline)',
              fontSize: '12px',
              color: 'var(--text-dim)',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Heart size={14} color="var(--agent-events)" fill="var(--agent-events-bg)" />
              <strong>{meta.likes}</strong> likes
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <MessageSquare size={14} />
              <strong>{meta.comments}</strong> comments
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Share2 size={14} />
              <strong>Verified Post</strong>
            </span>
          </div>

          {/* Direct Original Post URL Display Box or Exact Post Permalink Attacher */}
          {postUrl ? (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 'var(--radius-md, 8px)',
                backgroundColor: 'var(--bg-surface-raised, #F8FAFC)',
                border: '1px dashed var(--border-hairline)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                fontSize: '11.5px',
              }}
            >
              <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-dim)' }}>
                <span style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>{postUrl}</span>
              </div>
              <button
                onClick={handleOpenPostDirectly}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: accentColor,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  flexShrink: 0,
                }}
              >
                <span>Open Original Post</span>
                <ExternalLink size={12} />
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleAttachPostUrl}
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-md, 8px)',
                backgroundColor: 'var(--bg-surface-raised, #F8FAFC)',
                border: '1px dashed var(--border-hairline)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Have the exact Insta / LinkedIn post link? Attach it directly to this card:
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <input
                  type="url"
                  value={draftPostUrl}
                  onChange={(e) => setDraftPostUrl(e.target.value)}
                  placeholder="https://www.instagram.com/p/... or https://www.linkedin.com/posts/..."
                  style={{
                    flex: 1,
                    minWidth: '210px',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    fontSize: '11.5px',
                  }}
                />
                <button
                  type="submit"
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: accentColor,
                    color: '#FFFFFF',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Attach Post
                </button>
              </div>
              {postUrlError && (
                <div style={{ fontSize: '11px', color: 'var(--status-critical)' }}>{postUrlError}</div>
              )}
            </form>
          )}
        </div>

        {/* Footer Actions Bar */}
        <div
          style={{
            padding: '16px 20px',
            borderTop: '1px solid var(--border-hairline)',
            backgroundColor: 'var(--bg-surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          {/* Primary Action: Direct Go To Original Post Button (shown only when an exact post permalink exists) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {postUrl && (
              <button
                onClick={handleOpenPostDirectly}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 18px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: accentColor,
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12.5px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: `0 4px 14px ${accentColor}44`,
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-1px)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
              >
                <span>
                  {meta.platform === 'Devfolio'
                    ? 'Open on Devfolio'
                    : meta.platform === 'Unstop'
                    ? 'Open Exact Unstop Post'
                    : isInsta
                    ? 'Open Original Insta Post'
                    : isLinkedIn
                    ? 'Open Original LinkedIn Post'
                    : 'Open Exact Event Link'}
                </span>
                <ExternalLink size={14} />
              </button>
            )}

            {clubUrl && (
              <a
                href={clubUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 14px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid var(--accent)',
                  backgroundColor: 'var(--accent-light)',
                  color: 'var(--accent)',
                  fontSize: '12px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                <ExternalLink size={13} />
                <span>{meta.handle ? `Club ${meta.handle}` : 'Open Club Page'}</span>
              </a>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {/* Share Link Button */}
            <button
              onClick={handleWhatsAppShare}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 14px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface-raised)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Share2 size={13} />
              <span>Share</span>
            </button>

            {/* Interested Button */}
            <button
              onClick={handleToggleInterested}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '9px 14px',
                borderRadius: 'var(--radius-pill)',
                border: effectiveInterested ? '1px solid var(--agent-events)' : '1px solid var(--border-hairline)',
                backgroundColor: effectiveInterested ? 'var(--agent-events-bg)' : 'transparent',
                color: effectiveInterested ? 'var(--agent-events)' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Heart size={13} fill={effectiveInterested ? 'var(--agent-events)' : 'none'} />
              <span>{effectiveInterested ? 'Interested ✓' : 'Interested'} ({interestedCount})</span>
            </button>

            {/* Add to Calendar (.ics) */}
            <button
              onClick={() => downloadEventIcs(event)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '9px 12px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface-raised)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <CalendarPlus size={13} />
              <span>Add to Calendar</span>
            </button>

            {/* Report */}
            <button
              onClick={() => setReportOpen(true)}
              title="Report event"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '9px 10px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'transparent',
                color: 'var(--text-dim)',
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              <Flag size={13} />
            </button>

            {/* Ask Gathering Scout */}
            {onAskScout && (
              <button
                onClick={() => {
                  onClose()
                  onAskScout('events')
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '9px 14px',
                  borderRadius: 'var(--radius-pill)',
                  border: 'none',
                  backgroundColor: 'var(--agent-events-bg)',
                  color: 'var(--agent-events)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <MessageSquare size={13} />
                <span>Ask Scout</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <ReportDialog
        isOpen={reportOpen}
        targetType="event"
        targetId={evId || event.title}
        targetLabel={event.title}
        onClose={() => setReportOpen(false)}
      />
    </div>
  )
}
