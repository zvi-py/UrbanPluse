import cityModel from '../data/cityModel.json'
import { haversineKm } from '../services/areaCheckEngine.js'
import { dataService } from '../services/dataService.js'
import { API_BASE, hasBackendApi } from './apiConfig.js'
import { trainAllAgentsFromActivity } from './belagaviResponder.js'

const LOC_STORAGE_KEY = 'up_student_location_v1'
const LOC_EVENT = 'up-location-updated'

export const BELAGAVI_AREA_COORDS = [
  ...(cityModel.areas || []).map((a) => ({ name: a.name, lat: a.lat, lng: a.lng })),
  { name: 'Shivabasava Nagar', lat: 15.8692, lng: 74.5138 },
  { name: 'Khade Bazar', lat: 15.8592, lng: 74.5117 },
  { name: 'Fort Area', lat: 15.8572, lng: 74.5186 },
].filter((item, idx, arr) => arr.findIndex((x) => x.name === item.name) === idx)

let activeWatchId = null
let lastServerPushAt = 0
let lastPushedArea = ''

export function resolveNearestBelagaviArea(lat, lng) {
  let best = BELAGAVI_AREA_COORDS[0]
  let bestDist = Infinity
  for (const a of BELAGAVI_AREA_COORDS) {
    const d = haversineKm(lat, lng, a.lat, a.lng)
    if (d < bestDist) {
      bestDist = d
      best = a
    }
  }
  return { area: best?.name || 'Belagavi', distanceKm: bestDist }
}

export function getStoredStudentLocation() {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(LOC_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || !parsed.enabled) return null
    return parsed
  } catch {
    return null
  }
}

export function isLocationTrackingEnabled() {
  return Boolean(getStoredStudentLocation()?.enabled)
}

function saveLocationState(nextState) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(LOC_STORAGE_KEY, JSON.stringify(nextState))
    window.dispatchEvent(new CustomEvent(LOC_EVENT, { detail: nextState }))
  } catch {}
}

export function subscribeLocationChanges(callback) {
  if (typeof window === 'undefined') return () => {}
  const handler = () => callback(getStoredStudentLocation())
  window.addEventListener(LOC_EVENT, handler)
  return () => window.removeEventListener(LOC_EVENT, handler)
}

async function syncLocationToServer(locPayload, force = false) {
  if (!hasBackendApi() || !API_BASE || typeof fetch === 'undefined') return null
  const now = Date.now()
  if (!force && locPayload.area === lastPushedArea && now - lastServerPushAt < 120000) {
    return null
  }
  lastServerPushAt = now
  lastPushedArea = locPayload.area || ''
  const username = dataService.getCurrentUsername() || ''
  try {
    const res = await fetch(`${API_BASE}/community/location`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username,
        area: locPayload.area || '',
        lat: locPayload.lat,
        lng: locPayload.lng,
        accuracy_m: locPayload.accuracy_m || 0,
        source: locPayload.mode || 'gps',
        enabled: locPayload.enabled !== false,
      }),
    })
    if (res.ok) return await res.json()
  } catch {}
  return null
}

function applyCoordsUpdate(lat, lng, accuracy = 0, mode = 'gps', explicitArea = '') {
  const nearest = resolveNearestBelagaviArea(lat, lng)
  const area = explicitArea || (nearest.distanceKm <= 25 ? nearest.area : 'Outside Belagavi')
  const state = {
    enabled: true,
    area,
    lat: Number(lat),
    lng: Number(lng),
    accuracy_m: Math.round(Number(accuracy) || 0),
    mode,
    updatedAt: new Date().toISOString(),
  }
  saveLocationState(state)
  if (lastPushedArea !== area) {
    trainAllAgentsFromActivity({
      category: 'live_location',
      targetAgents: ['traffic', 'events', 'student', 'environment'],
      query: `Student live area: ${area}`,
    })
  }
  syncLocationToServer(state, lastPushedArea !== area)
  return state
}

export function setManualAreaLocation(areaName) {
  const match = BELAGAVI_AREA_COORDS.find((a) => a.name.toLowerCase() === String(areaName || '').trim().toLowerCase())
  if (!match) return null
  return applyCoordsUpdate(match.lat, match.lng, 150, 'area', match.name)
}

export function stopLiveLocation() {
  if (typeof navigator !== 'undefined' && navigator.geolocation && activeWatchId !== null) {
    try {
      navigator.geolocation.clearWatch(activeWatchId)
    } catch {}
    activeWatchId = null
  }
  lastPushedArea = ''
  saveLocationState({ enabled: false, area: '', updatedAt: new Date().toISOString() })
  syncLocationToServer({ enabled: false, area: '' }, true)
}

export function requestAndTrackLiveLocation() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      const fallback = setManualAreaLocation('Camp')
      resolve({ ok: true, mode: 'area', state: fallback })
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const st = applyCoordsUpdate(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, 'gps')
        if (activeWatchId === null) {
          try {
            activeWatchId = navigator.geolocation.watchPosition(
              (watchPos) => {
                if (isLocationTrackingEnabled()) {
                  applyCoordsUpdate(watchPos.coords.latitude, watchPos.coords.longitude, watchPos.coords.accuracy, 'gps')
                }
              },
              () => {},
              { enableHighAccuracy: false, maximumAge: 60000, timeout: 15000 }
            )
          } catch {}
        }
        resolve({ ok: true, mode: 'gps', state: st })
      },
      (err) => {
        reject(err)
      },
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 8000 }
    )
  })
}

export function formatDistanceKm(loc, targetLat, targetLng) {
  if (!loc?.enabled || !Number.isFinite(Number(loc.lat)) || !Number.isFinite(Number(loc.lng))) return ''
  const tLat = Number(targetLat)
  const tLng = Number(targetLng)
  if (!Number.isFinite(tLat) || !Number.isFinite(tLng)) return ''
  const km = haversineKm(loc.lat, loc.lng, tLat, tLng)
  if (!Number.isFinite(km) || km > 200) return ''
  return km < 1 ? `${Math.round(km * 1000)} m away` : `${km.toFixed(1)} km away`
}
