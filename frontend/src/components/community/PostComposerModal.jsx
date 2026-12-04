import React, { useState, useEffect } from 'react'
import { X, Ticket, Code2, Users, HelpCircle, FileText, AlertTriangle, MapPin, ShieldCheck } from 'lucide-react'
import { dataService } from '../../services/dataService.js'
import { trainAllAgentsFromActivity } from '../../utils/belagaviResponder.js'
import { BELAGAVI_AREA_VENUES } from '../events/SubmitEventModal.jsx'

const POST_TYPES = [
  { id: 'article', label: 'Update', icon: FileText, color: 'var(--agent-student)' },
  { id: 'ticket', label: 'Extra Ticket', icon: Ticket, color: 'var(--agent-events)' },
  { id: 'project', label: 'Project Partner', icon: Code2, color: 'var(--agent-student)' },
  { id: 'meetup', label: 'Meetup', icon: Users, color: 'var(--agent-env)' },
  { id: 'ask', label: 'Ask', icon: HelpCircle, color: 'var(--accent)' },
]

export default function PostComposerModal({
  isOpen,
  onClose,
  onCreated,
  defaultType = 'meetup',
  renderComposerCityCheck = null,
}) {
  const [type, setType] = useState(defaultType)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [tags, setTags] = useState('')

  const [includeLocationTime, setIncludeLocationTime] = useState(defaultType === 'meetup' || defaultType === 'ticket')
  const [showMoreOptions, setShowMoreOptions] = useState(false)

  useEffect(() => {
    if (isOpen) {
      const nextType = defaultType || 'meetup'
      setType(nextType)
      setIncludeLocationTime(nextType === 'meetup' || nextType === 'ticket')
      setShowMoreOptions(false)
      setError('')
    }
  }, [isOpen, defaultType])

  // Location & Time (used by meetup/ticket, optional for others)
  const [venueIdx, setVenueIdx] = useState(0)
  const [customPublicPlace, setCustomPublicPlace] = useState('')
  const [dateTime, setDateTime] = useState(() => {
    const d = new Date(Date.now() + 2 * 24 * 3600 * 1000)
    d.setHours(14, 0, 0, 0)
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  })
  // Extra Ticket fields
  const [selectedEventId, setSelectedEventId] = useState('')
  const [customEventName, setCustomEventName] = useState('')
  const [ticketsCount, setTicketsCount] = useState('1')
  const [faceValue, setFaceValue] = useState('350')
  const [companyNote, setCompanyNote] = useState('Looking for chill company — meet at the main venue gate.')

  // Project Partner fields
  const [projectTitle, setProjectTitle] = useState('')
  const [skillsNeeded, setSkillsNeeded] = useState('React, Python')
  const [commitment, setCommitment] = useState('6 hrs/week')
  const [deadline, setDeadline] = useState(() => new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().slice(0, 10))
  const [mode, setMode] = useState('Hybrid (in-person + Discord)')

  // Meetup fields
  const [purpose, setPurpose] = useState('study')
  const [groupSize, setGroupSize] = useState('4')
  const [spotsLeft, setSpotsLeft] = useState('2')

  // Article / Update fields
  const [articleTopic, setArticleTopic] = useState('City & Campus Update')
  const [sourceLink, setSourceLink] = useState('')

  const [error, setError] = useState('')

  if (!isOpen) return null

  const hubEvents = dataService.listEvents()
  const activeVenue = BELAGAVI_AREA_VENUES[venueIdx] || BELAGAVI_AREA_VENUES[0]

  // Allow Phase 5 City Check "Use this place" callback to update location cleanly
  const handleSelectAlternativePlace = (alt) => {
    if (!alt) return
    const matchIdx = BELAGAVI_AREA_VENUES.findIndex(
      (v) => v.area.toLowerCase() === (alt.area || '').toLowerCase() && v.venue.toLowerCase().includes((alt.name || '').toLowerCase())
    )
    if (matchIdx >= 0) {
      setVenueIdx(matchIdx)
      setCustomPublicPlace('')
    } else {
      const areaIdx = BELAGAVI_AREA_VENUES.findIndex((v) => v.area.toLowerCase() === (alt.area || '').toLowerCase())
      if (areaIdx >= 0) setVenueIdx(areaIdx)
      setCustomPublicPlace(`${alt.name} (${alt.area})`)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    try {
      const chosenEvent = hubEvents.find((ev) => ev.id === selectedEventId)
      const useCoords = type === 'meetup' || type === 'ticket' || (includeLocationTime && type !== 'article')

      let meta = {}
      let postArea = activeVenue.area
      let postVenue = type === 'article' ? customPublicPlace.trim() : (customPublicPlace.trim() || activeVenue.venue)
      let postLat = useCoords ? activeVenue.lat : null
      let postLng = useCoords ? activeVenue.lng : null
      let postTime = useCoords && dateTime ? new Date(dateTime).toISOString() : null

      if (type === 'ticket') {
        if (chosenEvent) {
          postArea = chosenEvent.area
          postVenue = chosenEvent.venue
          postLat = chosenEvent.lat
          postLng = chosenEvent.lng
          postTime = chosenEvent.start_datetime
        }
        meta = {
          eventId: chosenEvent?.id || '',
          eventTitle: chosenEvent?.title || customEventName.trim() || title.trim(),
          ticketsCount: Number(ticketsCount) || 1,
          faceValue: Number(faceValue) || 0,
          companyNote: companyNote.trim(),
        }
      } else if (type === 'project') {
        meta = {
          projectTitle: projectTitle.trim() || title.trim(),
          skillsNeeded: skillsNeeded.split(',').map((s) => s.trim()).filter(Boolean),
          commitment: commitment.trim(),
          deadline,
          mode,
        }
      } else if (type === 'meetup') {
        meta = {
          purpose,
          groupSize: Number(groupSize) || 4,
          spotsLeft: Number(spotsLeft) || 1,
        }
      } else if (type === 'article') {
        meta = {
          topic: articleTopic,
          sourceLink: sourceLink.trim(),
        }
      }

      const created = dataService.createPost({
        type,
        title,
        body,
        area: postArea,
        venue: postVenue,
        lat: postLat,
        lng: postLng,
        event_time: postTime,
        tags,
        meta,
      })

      trainAllAgentsFromActivity({
        category: 'community_post',
        targetAgents: ['student', 'events', 'traffic', 'environment'],
        query: `${title} ${postArea} ${tags}`,
        note: `Community post in ${postArea}: ${title}`,
      })

      setTitle('')
      setBody('')
      setTags('')
      setSourceLink('')
      if (onCreated) onCreated(created)
      onClose()
    } catch (err) {
      setError(err.message || 'Could not publish post.')
    }
  }

  const previewLat = type === 'ticket' && selectedEventId
    ? hubEvents.find((ev) => ev.id === selectedEventId)?.lat ?? activeVenue.lat
    : activeVenue.lat
  const previewLng = type === 'ticket' && selectedEventId
    ? hubEvents.find((ev) => ev.id === selectedEventId)?.lng ?? activeVenue.lng
    : activeVenue.lng
  const previewTime = type === 'ticket' && selectedEventId
    ? hubEvents.find((ev) => ev.id === selectedEventId)?.start_datetime ?? new Date(dateTime).toISOString()
    : new Date(dateTime).toISOString()

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create community post"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10050,
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '540px',
          maxHeight: '92vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 'var(--radius-xl)',
          padding: '22px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.35)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '19px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
            New Post
          </h2>
          <button type="button" onClick={onClose} aria-label="Close composer" style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {/* Compact Post Type Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '14px' }}>
          {POST_TYPES.map((pt) => {
            const Icon = pt.icon
            const active = type === pt.id
            return (
              <button
                key={pt.id}
                type="button"
                onClick={() => {
                  setType(pt.id)
                  setIncludeLocationTime(pt.id === 'meetup' || pt.id === 'ticket')
                }}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-pill)',
                  border: active ? `1.5px solid ${pt.color}` : '1px solid var(--border-hairline)',
                  backgroundColor: active ? 'var(--bg-surface-raised)' : 'transparent',
                  color: active ? pt.color : 'var(--text-secondary)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <Icon size={13} />
                <span>{pt.label}</span>
              </button>
            )
          })}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Primary Title & Message */}
          <div>
            <input
              id="post-title"
              aria-label="Title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'ticket'
                  ? 'Pass headline (e.g. 1 extra concert ticket at face value)'
                  : type === 'project'
                  ? 'Project title (e.g. Need frontend partner for hackathon)'
                  : type === 'meetup'
                  ? 'Meetup headline (e.g. Study session near Camp)'
                  : 'Title *'
              }
              style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '13.5px', fontWeight: 600 }}
            />
          </div>

          <div>
            <textarea
              id="post-body"
              aria-label="Details"
              required
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your update or details here..."
              style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical' }}
            />
          </div>

          {/* Type-specific essentials (minimal & clean) */}
          {type === 'ticket' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '10px 12px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 0.7fr 0.9fr', gap: '8px' }}>
                <input
                  type="text"
                  value={customEventName}
                  onChange={(e) => setCustomEventName(e.target.value)}
                  placeholder="Event name (optional)"
                  style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}
                />
                <input
                  type="number"
                  min="1"
                  max="10"
                  aria-label="Tickets count"
                  value={ticketsCount}
                  onChange={(e) => setTicketsCount(e.target.value)}
                  placeholder="Qty"
                  style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}
                />
                <input
                  type="number"
                  min="0"
                  aria-label="Face value"
                  value={faceValue}
                  onChange={(e) => setFaceValue(e.target.value)}
                  placeholder="₹ Price"
                  style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}
                />
              </div>
              <div style={{ fontSize: '11px', color: 'var(--agent-events)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <AlertTriangle size={12} /> Face-value only · Meet at the public venue gate
              </div>
            </div>
          )}

          {type === 'project' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '8px' }}>
              <input
                type="text"
                value={skillsNeeded}
                onChange={(e) => setSkillsNeeded(e.target.value)}
                placeholder="Skills needed (e.g. React, Python)"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
              />
              <select value={mode} onChange={(e) => setMode(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}>
                <option value="Hybrid (in-person + Discord)">Hybrid</option>
                <option value="In-person (Public campus/café)">In-person</option>
                <option value="Remote">Remote</option>
              </select>
            </div>
          )}

          {(type === 'meetup' || type === 'ticket') && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <select
                aria-label="Area & Public Place"
                value={venueIdx}
                onChange={(e) => setVenueIdx(Number(e.target.value))}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
              >
                {BELAGAVI_AREA_VENUES.map((v, i) => (
                  <option key={`${v.area}-${v.venue}`} value={i}>{v.area} — {v.venue}</option>
                ))}
              </select>
              <input
                type="datetime-local"
                aria-label="Date & Time"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
              />
            </div>
          )}

          {/* Compact Tags + Optional Place/Link Toggle */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              id="post-tags"
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Tags (optional, e.g. clubs, study, tech)"
              style={{ flex: '1 1 200px', padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
            />
            <button
              type="button"
              onClick={() => {
                const next = !showMoreOptions
                setShowMoreOptions(next)
                if (next && type !== 'article') setIncludeLocationTime(true)
              }}
              style={{
                padding: '7px 12px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-hairline)',
                backgroundColor: showMoreOptions ? 'var(--bg-surface-raised)' : 'transparent',
                color: 'var(--text-secondary)',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                whiteSpace: 'nowrap',
              }}
            >
              <MapPin size={12} color="var(--accent)" />
              <span>{showMoreOptions ? 'Hide extra options' : '+ Place, time or link'}</span>
            </button>
          </div>

          {/* Expandable Optional Details */}
          {showMoreOptions && (
            <div style={{ padding: '12px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {type === 'article' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <select
                    value={articleTopic}
                    onChange={(e) => setArticleTopic(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}
                  >
                    <option value="City & Campus Update">City &amp; Campus Update</option>
                    <option value="Tech & Hackathon Brief">Tech &amp; Hackathon Brief</option>
                    <option value="Local Guide / Article">Local Guide / Article</option>
                    <option value="Traffic & Transit Notice">Traffic &amp; Transit Notice</option>
                    <option value="Student Announcement">Student Announcement</option>
                  </select>
                  <input
                    type="url"
                    value={sourceLink}
                    onChange={(e) => setSourceLink(e.target.value)}
                    placeholder="Reference link (https://...)"
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}
                  />
                </div>
              )}

              {type !== 'meetup' && type !== 'ticket' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <select
                    value={venueIdx}
                    onChange={(e) => setVenueIdx(Number(e.target.value))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}
                  >
                    {BELAGAVI_AREA_VENUES.map((v, i) => (
                      <option key={`${v.area}-${v.venue}`} value={i}>{v.area} — {v.venue}</option>
                    ))}
                  </select>
                  <input
                    type="datetime-local"
                    value={dateTime}
                    onChange={(e) => setDateTime(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}
                  />
                </div>
              )}

              <input
                type="text"
                value={customPublicPlace}
                onChange={(e) => setCustomPublicPlace(e.target.value)}
                placeholder="Optional landmark (e.g. Library Cafe, Main Gate)"
                style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}
              />

              {renderComposerCityCheck && (type === 'meetup' || type === 'ticket' || (includeLocationTime && type !== 'article')) && (
                <div style={{ marginTop: '2px' }}>
                  {renderComposerCityCheck({
                    lat: previewLat,
                    lng: previewLng,
                    start: previewTime,
                    purpose: type === 'meetup' ? purpose : type === 'ticket' ? 'ticket' : 'project',
                    skills: type === 'project' ? skillsNeeded.split(',').map((s) => s.trim()).filter(Boolean) : [],
                    onSelectAlternative: handleSelectAlternativePlace,
                  })}
                </div>
              )}
            </div>
          )}

          {error && (
            <div role="alert" style={{ fontSize: '12px', color: '#DC2626', fontWeight: 600 }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-dim)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <ShieldCheck size={12} color="var(--status-ok)" /> No phone numbers or home addresses
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" onClick={onClose} style={{ padding: '8px 16px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'transparent', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>
                Cancel
              </button>
              <button type="submit" style={{ padding: '8px 20px', borderRadius: 'var(--radius-pill)', border: 'none', backgroundColor: 'var(--accent)', color: '#FFFFFF', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer' }}>
                Publish Post
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
