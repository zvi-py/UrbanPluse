import React, { useState, useEffect } from 'react'
import { X, Ticket, Code2, Users, HelpCircle, FileText, AlertTriangle, MapPin, ShieldCheck } from 'lucide-react'
import { dataService } from '../../services/dataService.js'
import { trainAllAgentsFromActivity } from '../../utils/belagaviResponder.js'
import { BELAGAVI_AREA_VENUES } from '../events/SubmitEventModal.jsx'

const POST_TYPES = [
  { id: 'article', label: 'Article / Update', icon: FileText, color: 'var(--agent-student)' },
  { id: 'ticket', label: 'Extra Ticket / Plus-One', icon: Ticket, color: 'var(--agent-events)' },
  { id: 'project', label: 'Project Partner', icon: Code2, color: 'var(--agent-student)' },
  { id: 'meetup', label: 'Meetup / Study Group', icon: Users, color: 'var(--agent-env)' },
  { id: 'ask', label: 'Ask the City', icon: HelpCircle, color: 'var(--accent)' },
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

  useEffect(() => {
    if (isOpen) {
      setType(defaultType || 'meetup')
      setError('')
    }
  }, [isOpen, defaultType])

  // Location & Time (used by ticket, meetup, optional for project/ask)
  const [venueIdx, setVenueIdx] = useState(0)
  const [customPublicPlace, setCustomPublicPlace] = useState('')
  const [dateTime, setDateTime] = useState(() => {
    const d = new Date(Date.now() + 2 * 24 * 3600 * 1000)
    d.setHours(14, 0, 0, 0)
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  })
  const [includeLocationTime, setIncludeLocationTime] = useState(true)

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
          maxWidth: '640px',
          maxHeight: '92vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 'var(--radius-xl)',
          padding: '24px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.35)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
            New Community Post
          </h2>
          <button type="button" onClick={onClose} aria-label="Close composer" style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {/* Post Type Selector */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '8px', marginBottom: '16px' }}>
          {POST_TYPES.map((pt) => {
            const Icon = pt.icon
            const active = type === pt.id
            return (
              <button
                key={pt.id}
                type="button"
                onClick={() => setType(pt.id)}
                style={{
                  padding: '9px 10px',
                  borderRadius: '10px',
                  border: active ? `1.5px solid ${pt.color}` : '1px solid var(--border-hairline)',
                  backgroundColor: active ? 'var(--bg-surface-raised)' : 'transparent',
                  color: active ? pt.color : 'var(--text-secondary)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  justifyContent: 'center',
                }}
              >
                <Icon size={14} />
                <span>{pt.label}</span>
              </button>
            )
          })}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Scam-Safety Notice for Extra Ticket */}
          {type === 'ticket' && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                backgroundColor: 'var(--status-warning-bg)',
                border: '1px solid var(--agent-events-border)',
                color: 'var(--agent-events)',
                fontSize: '11.5px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                lineHeight: 1.45,
              }}
            >
              <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>
                <strong>Ticket Safety Rule:</strong> Tickets must never be resold above face value. No in-app payments — never pay in advance, and always meet at the public venue gate.
              </span>
            </div>
          )}

          {/* Extra Ticket Fields */}
          {type === 'ticket' && (
            <div style={{ padding: '12px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Pick Event from Hub (optional)
                  </label>
                  <select
                    value={selectedEventId}
                    onChange={(e) => {
                      setSelectedEventId(e.target.value)
                      const found = hubEvents.find((ev) => ev.id === e.target.value)
                      if (found && !title) setTitle(`Extra pass for ${found.title}`)
                    }}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}
                  >
                    <option value="">Other / Enter manually</option>
                    {hubEvents.map((ev) => (
                      <option key={ev.id} value={ev.id}>{ev.title}</option>
                    ))}
                  </select>
                </div>
                {!selectedEventId && (
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      Event Name
                    </label>
                    <input
                      type="text"
                      value={customEventName}
                      onChange={(e) => setCustomEventName(e.target.value)}
                      placeholder="e.g. Saturday Concert"
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}
                    />
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.5fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Tickets
                  </label>
                  <input type="number" min="1" max="10" value={ticketsCount} onChange={(e) => setTicketsCount(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Face Value (₹)
                  </label>
                  <input type="number" min="0" value={faceValue} onChange={(e) => setFaceValue(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Plus-One Note
                  </label>
                  <input type="text" value={companyNote} onChange={(e) => setCompanyNote(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }} />
                </div>
              </div>
            </div>
          )}

          {/* Project Partner Fields */}
          {type === 'project' && (
            <div style={{ padding: '12px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Project Title
                  </label>
                  <input type="text" value={projectTitle} onChange={(e) => setProjectTitle(e.target.value)} placeholder="e.g. Campus Carpool Matcher" style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Skills Needed (comma-separated)
                  </label>
                  <input type="text" value={skillsNeeded} onChange={(e) => setSkillsNeeded(e.target.value)} placeholder="React, Python, Figma" style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Commitment
                  </label>
                  <input type="text" value={commitment} onChange={(e) => setCommitment(e.target.value)} placeholder="6 hrs/week" style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Deadline
                  </label>
                  <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Mode
                  </label>
                  <select value={mode} onChange={(e) => setMode(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}>
                    <option value="Hybrid (in-person + Discord)">Hybrid</option>
                    <option value="In-person (Public campus/café)">In-person</option>
                    <option value="Remote">Remote</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Article / Update Fields */}
          {type === 'article' && (
            <div style={{ padding: '12px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Update Category
                </label>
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
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Reference Link (optional)
                </label>
                <input
                  type="url"
                  value={sourceLink}
                  onChange={(e) => setSourceLink(e.target.value)}
                  placeholder="https://..."
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}
                />
              </div>
            </div>
          )}

          {/* Meetup / Study Group Fields */}
          {type === 'meetup' && (
            <div style={{ padding: '12px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Purpose
                </label>
                <select value={purpose} onChange={(e) => setPurpose(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}>
                  <option value="study">Study Group</option>
                  <option value="project">Project Meetup</option>
                  <option value="meetup">Casual Meetup</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Group Size
                </label>
                <input type="number" min="2" max="50" value={groupSize} onChange={(e) => setGroupSize(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Spots Left
                </label>
                <input type="number" min="1" max="49" value={spotsLeft} onChange={(e) => setSpotsLeft(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }} />
              </div>
            </div>
          )}

          {/* Common Title & Body */}
          <div>
            <label htmlFor="post-title" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Headline *
            </label>
            <input
              id="post-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'ticket'
                  ? 'e.g. 1 extra ticket for Saturday concert, looking for chill company'
                  : type === 'project'
                  ? 'e.g. Building an ML study assistant, need 1 frontend partner'
                  : type === 'meetup'
                  ? 'e.g. Planning a project meetup near KLE Tech'
                  : 'e.g. Best quiet cafes in Camp for 3 hours of laptop work?'
              }
              style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '13px' }}
            />
          </div>

          <div>
            <label htmlFor="post-body" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Details * (contact via in-app DM only — no phone numbers or home addresses)
            </label>
            <textarea
              id="post-body"
              required
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Describe what you're looking for..."
              style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px', fontFamily: 'inherit' }}
            />
          </div>

          {/* Public Area + Date/Time Step */}
          <div style={{ padding: '12px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
              <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <MapPin size={13} color="var(--accent)" /> Public Area / Place &amp; Time
              </span>
              {(type === 'project' || type === 'ask' || type === 'article') && (
                <label style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={includeLocationTime} onChange={(e) => setIncludeLocationTime(e.target.checked)} />
                  Include time &amp; place for City Check
                </label>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-dim)', marginBottom: '4px' }}>
                  Belagavi Area &amp; Public Place
                </label>
                <select
                  value={venueIdx}
                  onChange={(e) => setVenueIdx(Number(e.target.value))}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}
                >
                  {BELAGAVI_AREA_VENUES.map((v, i) => (
                    <option key={`${v.area}-${v.venue}`} value={i}>{v.area} — {v.venue}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-dim)', marginBottom: '4px' }}>
                  Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}
                />
              </div>
            </div>

            <input
              type="text"
              value={customPublicPlace}
              onChange={(e) => setCustomPublicPlace(e.target.value)}
              placeholder="Optional specific public landmark (e.g. Library Cafe, Main Gate)"
              style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px' }}
            />

            {/* Phase 5 City Check Hook inside Composer */}
            {renderComposerCityCheck && (type === 'meetup' || type === 'ticket' || (includeLocationTime && type !== 'article')) && (
              <div style={{ marginTop: '4px' }}>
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

          <div>
            <label htmlFor="post-tags" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Tags (comma-separated)
            </label>
            <input
              id="post-tags"
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="ml, react, concert, study"
              style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
            />
          </div>

          {error && (
            <div role="alert" style={{ fontSize: '12px', color: '#DC2626', fontWeight: 600 }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-dim)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <ShieldCheck size={12} color="var(--status-ok)" /> Meet only in public places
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
