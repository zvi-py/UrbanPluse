import cityModel from '../data/cityModel.json'
import { API_BASE } from '../utils/apiConfig'
import { computeAreaCheckLocal, haversineKm } from './areaCheckEngine'
import { dataService } from './dataService'

const AREA_COORD_LOOKUP = new Map(
  (cityModel.areas || []).map((a) => [a.name.toLowerCase(), { lat: a.lat, lng: a.lng }]),
)

export function resolveAreaCoords(areaName, fallback = { lat: 15.853, lng: 74.501 }) {
  if (!areaName) return fallback
  const needle = String(areaName).toLowerCase()
  for (const [key, coords] of AREA_COORD_LOOKUP.entries()) {
    if (needle.includes(key) || key.includes(needle)) return coords
  }
  return fallback
}

function normalizeHubEvents(list) {
  return (list || [])
    .filter((ev) => (ev.status || 'approved') === 'approved')
    .map((ev) => {
      const coords =
        Number.isFinite(Number(ev.lat)) && Number.isFinite(Number(ev.lng))
          ? { lat: Number(ev.lat), lng: Number(ev.lng) }
          : resolveAreaCoords(ev.area || ev.venue)
      return {
        event_id: ev.id || ev.event_id || '',
        title: ev.title,
        category: ev.category || 'social',
        venue: ev.venue || ev.area || 'Belagavi',
        lat: coords.lat,
        lng: coords.lng,
        start: ev.start || ev.start_datetime,
        end: ev.end || ev.end_datetime,
        expected_attendance: ev.expected_attendance || 150,
        expectedSize: ev.expectedSize || '',
      }
    })
}

export async function runAreaCheck({
  lat,
  lng,
  area = '',
  start = '',
  end = '',
  purpose = 'meetup',
  radius_m = 2000,
  skills = [],
}) {
  const coords =
    Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))
      ? { lat: Number(lat), lng: Number(lng) }
      : resolveAreaCoords(area)

  const [hubEvents, profiles] = await Promise.all([
    Promise.resolve(dataService.listEvents({ includePending: false })).catch(() => []),
    Promise.resolve(dataService.listProfiles()).catch(() => []),
  ])
  const localEvents = normalizeHubEvents(hubEvents)
  const localPeers = profiles.map((p) => ({
    username: p.username,
    name: p.name,
    area: p.area || '',
    skills: p.interests?.length ? p.interests : p.skills || [],
  }))

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), 3200) : null

  try {
    const res = await fetch(`${API_BASE}/insights/area-check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller?.signal,
      body: JSON.stringify({
        lat: coords.lat,
        lng: coords.lng,
        start: start || '',
        end: end || '',
        purpose: purpose || 'meetup',
        radius_m: radius_m || 2000,
        skills: skills || [],
      }),
    })
    if (timer) clearTimeout(timer)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const backendData = await res.json()

    // Merge backend nearby events with local Events Hub approved events so newly
    // approved/seeded campus events also surface in unified City Check.
    const backendIds = new Set((backendData?.agents?.events?.nearby || []).map((e) => e.event_id))
    const mergedEvents = [
      ...(backendData?.agents?.events?.nearby || []),
      ...localEvents.filter((e) => !backendIds.has(e.event_id)),
    ]

    const localEval = computeAreaCheckLocal({
      lat: coords.lat,
      lng: coords.lng,
      start,
      end,
      purpose,
      radius_m,
      skills,
      events: mergedEvents,
      peers: localPeers.length > 0 ? localPeers : null,
      model: cityModel,
      offlineFallback: false,
      liveAqiOverride:
        backendData?.data_quality?.aqi === 'live' ? backendData?.agents?.environment?.aqi : null,
    })

    if (!backendData?.verdict_label || (localEval.agents.events.nearby || []).length > (backendData?.agents?.events?.nearby || []).length) {
      return localEval
    }
    return { ...backendData, offlineFallback: false }
  } catch {
    if (timer) clearTimeout(timer)
    return computeAreaCheckLocal({
      lat: coords.lat,
      lng: coords.lng,
      start,
      end,
      purpose,
      radius_m,
      skills,
      events: localEvents,
      peers: localPeers.length > 0 ? localPeers : null,
      model: cityModel,
      offlineFallback: true,
    })
  }
}

export { computeAreaCheckLocal, haversineKm }
