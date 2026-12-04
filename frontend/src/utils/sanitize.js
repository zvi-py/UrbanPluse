/**
 * frontend/src/utils/sanitize.js
 * Input sanitization, privacy/PII guards (no public phone numbers/home addresses),
 * safe URL validation, and .ics calendar generation.
 */

export function sanitizeText(input, maxLen = 2000) {
  if (input === null || input === undefined) return ''
  return String(input)
    .replace(/[<>]/g, (ch) => (ch === '<' ? '&lt;' : '&gt;'))
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, maxLen)
}

export function sanitizeUsername(input) {
  return String(input || '')
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 24)
}

export function sanitizeUrl(url) {
  if (!url) return ''
  const trimmed = String(url).trim()
  if (!trimmed) return ''
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString()
    }
  } catch {
    return ''
  }
  return ''
}

export function containsPhoneOrPrivateAddress(text) {
  if (!text) return null
  const str = String(text)
  // Indian mobile / general 10-digit phone numbers (allowing spaces/hyphens/+91)
  const phonePattern = /(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}|\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/
  if (phonePattern.test(str)) {
    return 'Public posts cannot include phone numbers. Use in-app DMs to connect safely.'
  }
  const homeAddrPattern = /\b(flat\s*no\.?|house\s*no\.?|door\s*no\.?|apartment\s*#?|my\s+home|my\s+house|pg\s+room)\b/i
  if (homeAddrPattern.test(str)) {
    return 'Please share only a public area or campus/café venue — never a home or PG address.'
  }
  return null
}

export function formatIcsDate(isoDate) {
  const d = new Date(isoDate)
  if (Number.isNaN(d.getTime())) {
    return new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  }
  return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
}

export function escapeIcsText(val) {
  return String(val || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

export function downloadEventIcs(event) {
  if (!event) return
  const start = formatIcsDate(event.start_datetime)
  const end = formatIcsDate(
    event.end_datetime || new Date(new Date(event.start_datetime).getTime() + 3 * 3600 * 1000).toISOString()
  )
  const uid = `${event.id || event.event_id || Date.now()}@urbanpulse.belagavi`
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//UrbanPulse//Belagavi Events Hub//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatIcsDate(new Date().toISOString())}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `LOCATION:${escapeIcsText(`${event.venue || ''}${event.area ? ', ' + event.area : ''}, Belagavi`)}`,
    `DESCRIPTION:${escapeIcsText(event.description || '')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${(event.title || 'urbanpulse-event').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
