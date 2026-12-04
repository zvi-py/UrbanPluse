import React, { useState } from 'react'
import { X, Link2, CalendarPlus, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { API_BASE } from '../../utils/apiConfig.js'
import { dataService } from '../../services/dataService.js'

export const EVENT_CATEGORIES = [
  'Hackathon',
  'Treasure Hunt',
  'Concert',
  'Fest',
  'Workshop',
  'Talk/Seminar',
  'Sports',
  'Competition',
  'Cultural',
  'Meetup',
  'Club',
]

export const EVENT_SOURCES = ['Instagram', 'LinkedIn', 'Devfolio', 'Unstop', 'Direct', 'Campus']

export const BELAGAVI_AREA_VENUES = [
  { area: 'Udyambag', venue: 'KLE Technological University Campus', lat: 15.8530, lng: 74.5010 },
  { area: 'Udyambag', venue: 'KLS GIT Silver Jubilee Hall', lat: 15.8710, lng: 74.5100 },
  { area: 'Nehru Nagar', venue: 'Nehru Nagar Ground Belagavi', lat: 15.8497, lng: 74.4977 },
  { area: 'Camp', venue: 'Town Hall Auditorium', lat: 15.8640, lng: 74.5020 },
  { area: 'Camp', venue: 'Belagavi Sports Complex', lat: 15.8390, lng: 74.4960 },
  { area: 'Tilakwadi', venue: 'Tilakwadi RPD Ground', lat: 15.8380, lng: 74.5080 },
  { area: 'Shivabasava Nagar', venue: 'SGBIT Campus Auditorium', lat: 15.8640, lng: 74.5080 },
  { area: 'Machhe', venue: 'VTU Jnana Sangama Campus', lat: 15.7820, lng: 74.4550 },
  { area: 'College Road', venue: 'Lingaraj College Campus', lat: 15.8460, lng: 74.5050 },
  { area: 'Cantonment', venue: 'Belagavi Race Course Ground', lat: 15.8450, lng: 74.4800 },
  { area: 'Fort Area', venue: 'Belagavi Fort Heritage Zone', lat: 15.8305, lng: 74.4970 },
  { area: 'Hindwadi', venue: 'Municipal Botanical Garden Hindwadi', lat: 15.8400, lng: 74.5200 },
  { area: 'Hubballi-Dharwad', venue: 'IIT Dharwad / KLE Tech Hubballi (~75 km)', lat: 15.3647, lng: 75.1240 },
  { area: 'Goa', venue: 'Panaji / BITS Goa Campus (~115 km)', lat: 15.4909, lng: 73.8278 },
  { area: 'Kolhapur', venue: 'Shivaji University / KIT Kolhapur (~105 km)', lat: 16.7050, lng: 74.2433 },
  { area: 'Bengaluru', venue: 'Bengaluru Campus / Tech Hub', lat: 12.9716, lng: 77.5946 },
  { area: 'Pune', venue: 'Pune Campus / Tech Park', lat: 18.5204, lng: 73.8567 },
]

export default function SubmitEventModal({ isOpen, onClose, onSubmitted }) {
  const [pasteUrl, setPasteUrl] = useState('')
  const [importing, setImporting] = useState(false)
  const [importNotice, setImportNotice] = useState('')

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Hackathon')
  const [source, setSource] = useState('Instagram')
  const [venueIdx, setVenueIdx] = useState(0)
  const [customVenue, setCustomVenue] = useState('')
  const [startDt, setStartDt] = useState(() => {
    const d = new Date(Date.now() + 3 * 24 * 3600 * 1000)
    d.setHours(10, 0, 0, 0)
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  })
  const [endDt, setEndDt] = useState(() => {
    const d = new Date(Date.now() + 3 * 24 * 3600 * 1000)
    d.setHours(17, 0, 0, 0)
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  })
  const [organiser, setOrganiser] = useState('')
  const [description, setDescription] = useState('')
  const [link, setLink] = useState('')
  const [hashtagsText, setHashtagsText] = useState('')
  const [image, setImage] = useState('')
  const [priceType, setPriceType] = useState('free')
  const [priceAmount, setPriceAmount] = useState('150')
  const [expectedSize, setExpectedSize] = useState('medium')

  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  if (!isOpen) return null

  const handleImportLink = async () => {
    if (!pasteUrl.trim()) return
    setImporting(true)
    setImportNotice('')
    setError('')
    const url = pasteUrl.trim()
    setLink(url)

    // Optimistically infer source from hostname
    const lower = url.toLowerCase()
    if (lower.includes('instagram.com')) setSource('Instagram')
    else if (lower.includes('linkedin.com')) setSource('LinkedIn')
    else if (lower.includes('devfolio.co')) setSource('Devfolio')
    else if (lower.includes('unstop.com')) setSource('Unstop')
    else setSource('Direct')

    try {
      const res = await fetch(`${API_BASE}/events/import-link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      if (data.source) setSource(data.source)
      if (data.title) setTitle(data.title)
      if (data.description) setDescription(data.description)
      if (data.image) setImage(data.image)
      setImportNotice(
        data.ok
          ? data.message || 'Imported public metadata! Review and complete date & venue below.'
          : data.message || 'Could not auto-read link preview — please enter the event details manually below.'
      )
    } catch {
      setImportNotice('Link preview service is offline — fill in the manual fields below (your URL has been attached).')
    } finally {
      setImporting(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    try {
      const preset = BELAGAVI_AREA_VENUES[venueIdx] || BELAGAVI_AREA_VENUES[0]
      const sub = dataService.submitEvent({
        title,
        category,
        start_datetime: new Date(startDt).toISOString(),
        end_datetime: new Date(endDt).toISOString(),
        area: preset.area,
        venue: customVenue.trim() || preset.venue,
        lat: preset.lat,
        lng: preset.lng,
        organiser: organiser.trim() || 'Community Organiser',
        description,
        link: link || pasteUrl,
        hashtags: hashtagsText,
        image,
        price_type: priceType,
        price_amount: priceType === 'paid' ? Number(priceAmount) : 0,
        source,
        expected_size: expectedSize,
      })
      setSuccessMsg('Published live to Belagavi Events! Everyone in the community can see it right now.')
      if (onSubmitted) onSubmitted(sub)
      setTimeout(() => {
        setSuccessMsg('')
        setTitle('')
        setDescription('')
        setPasteUrl('')
        setLink('')
        setHashtagsText('')
        setImage('')
        onClose()
      }, 1500)
    } catch (err) {
      setError(err.message || 'Could not submit event.')
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Submit an event"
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
          maxWidth: '620px',
          maxHeight: '92vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 'var(--radius-xl)',
          padding: '26px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.35)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: 'var(--agent-events-bg)', color: 'var(--agent-events)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CalendarPlus size={19} />
            </div>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                Submit an Event to Belagavi Hub
              </h2>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)' }}>
                Paste an Instagram / LinkedIn / Devfolio / Unstop link or fill manually
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close submit event modal"
            style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Paste a link importer */}
        <div
          style={{
            padding: '14px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-surface-raised)',
            border: '1px solid var(--border-hairline)',
            marginBottom: '16px',
          }}
        >
          <label htmlFor="ev-paste-url" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
            Paste a link (optional — reads public preview tags only, never behind logins)
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '210px', position: 'relative' }}>
              <Link2 size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
              <input
                id="ev-paste-url"
                type="url"
                value={pasteUrl}
                onChange={(e) => setPasteUrl(e.target.value)}
                placeholder="https://devfolio.co/... or Instagram/LinkedIn post URL"
                style={{
                  width: '100%',
                  padding: '8px 10px 8px 32px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontSize: '12.5px',
                }}
              />
            </div>
            <button
              type="button"
              onClick={handleImportLink}
              disabled={importing || !pasteUrl.trim()}
              style={{
                padding: '8px 14px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--agent-events-border)',
                backgroundColor: 'var(--agent-events-bg)',
                color: 'var(--agent-events)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {importing && <Loader2 size={13} className="spin" />}
              <span>{importing ? 'Importing...' : 'Import Link'}</span>
            </button>
          </div>
          {importNotice && (
            <div style={{ marginTop: '8px', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
              {importNotice}
            </div>
          )}
        </div>

        {successMsg && (
          <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: 'var(--status-ok-bg)', color: 'var(--status-ok)', fontSize: '12.5px', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={16} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label htmlFor="ev-title" style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Event Title *
            </label>
            <input
              id="ev-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Belagavi Open Source Weekend Sprint"
              style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '13px' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
            <div>
              <label htmlFor="ev-cat" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Category
              </label>
              <select
                id="ev-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px' }}
              >
                {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="ev-source" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Source
              </label>
              <select
                id="ev-source"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px' }}
              >
                {EVENT_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="ev-size" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Expected Size
              </label>
              <select
                id="ev-size"
                value={expectedSize}
                onChange={(e) => setExpectedSize(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px' }}
              >
                <option value="small">Small (&lt; 100)</option>
                <option value="medium">Medium (100–500)</option>
                <option value="large">Large (500–2,000)</option>
                <option value="very large">Very Large (2,000+)</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label htmlFor="ev-start" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Start Date &amp; Time *
              </label>
              <input
                id="ev-start"
                type="datetime-local"
                required
                value={startDt}
                onChange={(e) => setStartDt(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px' }}
              />
            </div>
            <div>
              <label htmlFor="ev-end" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                End Date &amp; Time *
              </label>
              <input
                id="ev-end"
                type="datetime-local"
                required
                value={endDt}
                onChange={(e) => setEndDt(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label htmlFor="ev-area" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Area &amp; Public Venue *
              </label>
              <select
                id="ev-area"
                value={venueIdx}
                onChange={(e) => setVenueIdx(Number(e.target.value))}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px' }}
              >
                {BELAGAVI_AREA_VENUES.map((v, idx) => (
                  <option key={`${v.area}-${v.venue}`} value={idx}>
                    {v.area} — {v.venue}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ev-org" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Organiser
              </label>
              <input
                id="ev-org"
                type="text"
                value={organiser}
                onChange={(e) => setOrganiser(e.target.value)}
                placeholder="e.g. KLE Coding Club"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 0.7fr', gap: '10px' }}>
            <div>
              <label htmlFor="ev-custom-venue" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Specific Public Room / Gate (optional)
              </label>
              <input
                id="ev-custom-venue"
                type="text"
                value={customVenue}
                onChange={(e) => setCustomVenue(e.target.value)}
                placeholder="e.g. Auditorium Block A"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px' }}
              />
            </div>
            <div>
              <label htmlFor="ev-price" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Entry Price
              </label>
              <div style={{ display: 'flex', gap: '6px' }}>
                <select
                  id="ev-price"
                  value={priceType}
                  onChange={(e) => setPriceType(e.target.value)}
                  style={{ flex: 1, padding: '8px 8px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px' }}
                >
                  <option value="free">Free</option>
                  <option value="paid">Paid</option>
                </select>
                {priceType === 'paid' && (
                  <input
                    type="number"
                    min="1"
                    value={priceAmount}
                    onChange={(e) => setPriceAmount(e.target.value)}
                    placeholder="₹"
                    style={{ width: '74px', padding: '8px 8px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px' }}
                  />
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label htmlFor="ev-post-link" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Specific Post / Registration URL (exact post link)
              </label>
              <input
                id="ev-post-link"
                type="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://instagram.com/p/... or unstop.com/..."
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px' }}
              />
            </div>
            <div>
              <label htmlFor="ev-hashtags" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Instagram Search Hashtags (optional)
              </label>
              <input
                id="ev-hashtags"
                type="text"
                value={hashtagsText}
                onChange={(e) => setHashtagsText(e.target.value)}
                placeholder="#belagavi #kletech #hackathon"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px' }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="ev-desc" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Description
            </label>
            <textarea
              id="ev-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Schedule highlights, eligibility, registration notes..."
              style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px', fontFamily: 'inherit' }}
            />
          </div>

          {error && (
            <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#DC2626', fontWeight: 600 }}>
              <AlertCircle size={14} /> <span>{error}</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{ padding: '9px 16px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'transparent', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{ padding: '9px 20px', borderRadius: 'var(--radius-pill)', border: 'none', backgroundColor: 'var(--accent)', color: '#FFFFFF', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer' }}
            >
              Publish Event Live
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
