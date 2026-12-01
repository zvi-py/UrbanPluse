/**
 * Pure JavaScript City Check engine mirroring backend/routers/insights.py
 * against shared cityModel.json constants. Safe for browser & Node ESM tests.
 */

const CATEGORY_ALIASES = {
  college_fest: 'fest',
  cultural: 'fest',
  music: 'concert',
  live_music: 'concert',
  professional: 'talk',
  wellness: 'club',
}

const QUIET_PURPOSES = new Set(['study', 'project', 'meetup'])

export function haversineKm(lat1, lng1, lat2, lng2) {
  const r = 6371.0
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(a)))
}

function parseIsoMs(raw, fallbackMs) {
  if (!raw || !String(raw).trim()) return fallbackMs
  const t = Date.parse(String(raw).trim())
  return Number.isNaN(t) ? null : t
}

function normalizeSize(ev) {
  const explicit = String(ev.expectedSize || '').trim().toLowerCase()
  if (['small', 'medium', 'large', 'very large'].includes(explicit)) {
    return explicit
  }
  const att = Number(ev.expected_attendance || 0)
  if (att >= 2500) return 'very large'
  if (att >= 800) return 'large'
  if (att >= 200) return 'medium'
  return 'small'
}

function windowsOverlap(aStart, aEnd, bStart, bEnd) {
  if (aStart === aEnd) return bStart <= aStart && aStart <= bEnd
  if (bStart === bEnd) return aStart <= bStart && bStart <= aEnd
  return aStart < bEnd && aEnd > bStart
}

export function computeAreaCheckLocal({
  lat,
  lng,
  start = '',
  end = '',
  purpose = 'meetup',
  radius_m = 2000,
  skills = [],
  events = [],
  peers = null,
  model,
  offlineFallback = true,
  liveAqiOverride = null,
}) {
  if (!model) {
    throw new Error('cityModel configuration is required')
  }
  const nowMs = Date.now()
  const winStart = parseIsoMs(start, nowMs)
  const winEnd = end && String(end).trim() ? parseIsoMs(end, null) : winStart + 2 * 3600 * 1000
  if (winStart === null || winEnd === null || winEnd < winStart) {
    throw new Error('Invalid start/end timestamp window')
  }

  const numLat = Number(lat)
  const numLng = Number(lng)
  const radiusM = Number(radius_m || model.default_radius_m || 2000)
  const radiusKm = radiusM / 1000

  let nearestArea = model.areas[0]
  let bestAreaDist = Infinity
  for (const area of model.areas) {
    const d = haversineKm(numLat, numLng, Number(area.lat), Number(area.lng))
    if (d < bestAreaDist) {
      bestAreaDist = d
      nearestArea = area
    }
  }

  const categoryBoosts = model.category_noise_boost_db || {}
  const sizeFactors = model.size_factors || {}
  const thresholds = model.thresholds || {}

  const nearbyEvents = []
  const impacts = []

  for (const ev of events || []) {
    const evLat = Number(ev.lat)
    const evLng = Number(ev.lng)
    if (!Number.isFinite(evLat) || !Number.isFinite(evLng)) continue

    const evStart = parseIsoMs(ev.start || ev.start_datetime || ev.startTime, null)
    if (evStart === null) continue
    const evEnd = parseIsoMs(
      ev.end || ev.end_datetime || ev.endTime,
      evStart + 3 * 3600 * 1000,
    )
    if (evEnd === null) continue

    const distKm = haversineKm(numLat, numLng, evLat, evLng)
    if (distKm > radiusKm) continue
    if (!windowsOverlap(winStart, winEnd, evStart, evEnd)) continue

    const rawCat = String(ev.category || 'social').trim().toLowerCase()
    const catKey = CATEGORY_ALIASES[rawCat] || rawCat
    const catBoost = Number(categoryBoosts[catKey] ?? categoryBoosts.default ?? 8)
    const sizeKey = normalizeSize(ev)
    const sizeFactor = Number(sizeFactors[sizeKey] ?? 0.5)
    const distM = distKm * 1000
    const impact = sizeFactor * Math.max(0.25, 1.0 - distM / Math.max(radiusM, 1))
    const noiseContrib = catBoost * sizeFactor * Math.max(0.35, 1.0 - (distM / Math.max(radiusM, 1)) * 0.6)
    const attendance = Math.round(Number(ev.expected_attendance || 100))

    nearbyEvents.push({
      event_id: String(ev.event_id || ev.id || ''),
      title: String(ev.title || 'Local event'),
      category: rawCat,
      venue: String(ev.venue || ev.area || 'Belagavi'),
      lat: evLat,
      lng: evLng,
      start: String(ev.start || ev.start_datetime || ''),
      end: String(ev.end || ev.end_datetime || ''),
      expected_attendance: attendance,
      distance_km: Math.round(distKm * 100) / 100,
    })

    impacts.push({
      impact,
      noise_contrib: noiseContrib,
      attendance,
      distance_km: distKm,
    })
  }

  nearbyEvents.sort((a, b) => b.expected_attendance - a.expected_attendance || a.distance_km - b.distance_km)

  const congestionSum = impacts.reduce((acc, item) => acc + 0.36 * item.impact, 0)
  const congestion = Math.min(0.98, Number(nearestArea.baseline_congestion) + congestionSum)
  const trafficScore = Math.round(congestion * 100)

  let trafficLevel = 'low'
  if (trafficScore >= Math.round(Number(thresholds.congestion_avoid || 0.75) * 100)) {
    trafficLevel = 'high'
  } else if (trafficScore >= Math.round(Number(thresholds.congestion_caution || 0.55) * 100)) {
    trafficLevel = 'moderate'
  }

  const maxNoiseBoost = impacts.reduce((m, item) => Math.max(m, item.noise_contrib), 0)
  const extraCrowdBoost = Math.min(8, 3 * Math.max(0, impacts.length - 1))
  const noiseDb = Math.round(Math.min(105, Number(nearestArea.baseline_noise_db) + maxNoiseBoost + extraCrowdBoost))

  const baseAqi = liveAqiOverride !== null && Number.isFinite(liveAqiOverride)
    ? liveAqiOverride
    : Number(nearestArea.baseline_aqi)
  const aqiBoost = Math.min(65, impacts.reduce((acc, item) => acc + 24 * item.impact, 0))
  const aqi = Math.round(baseAqi + aqiBoost)

  const wb = nearestArea.weather_baseline || { temp_c: 25, condition: 'Clear', wind_kph: 10 }
  const weatherSummary = `${wb.temp_c}°C · ${wb.condition} · Wind ${wb.wind_kph} km/h`

  const peerPool = Array.isArray(peers) && peers.length > 0 ? peers : (model.student_peers || [])
  const reqSkills = (skills || []).map((s) => String(s || '').trim().toLowerCase()).filter(Boolean)
  let matchedPeers
  if (reqSkills.length > 0) {
    matchedPeers = peerPool.filter((p) => {
      const peerSkills = (p.skills || []).map((sk) => String(sk || '').toLowerCase())
      return reqSkills.some((rs) => peerSkills.some((ps) => ps.includes(rs) || rs.includes(ps)))
    })
  } else {
    const areaMatched = peerPool.filter(
      (p) => String(p.area || '').trim().toLowerCase() === String(nearestArea.name).trim().toLowerCase(),
    )
    matchedPeers = areaMatched.length > 0 ? areaMatched : peerPool
  }

  const normPurpose = String(purpose || 'meetup').trim().toLowerCase()
  const isQuietPurpose = QUIET_PURPOSES.has(normPurpose)
  const maxAttendance = impacts.reduce((m, item) => Math.max(m, item.attendance), 0)
  const nearestEvDistKm = impacts.reduce((m, item) => Math.min(m, item.distance_km), 99)

  let verdict = 'good'
  if (
    (isQuietPurpose &&
      (noiseDb >= Number(thresholds.noise_avoid_study_db || 85) ||
        trafficScore >= Math.round(Number(thresholds.congestion_avoid || 0.75) * 100) ||
        (nearbyEvents.length > 0 && maxAttendance >= 2000 && nearestEvDistKm <= 1.2))) ||
    trafficScore >= 82 ||
    aqi >= Number(thresholds.aqi_avoid || 151)
  ) {
    verdict = 'avoid'
  } else if (
    noiseDb >= Number(thresholds.noise_caution_db || 70) ||
    trafficScore >= Math.round(Number(thresholds.congestion_caution || 0.55) * 100) ||
    nearbyEvents.length > 0 ||
    aqi >= Number(thresholds.aqi_caution || 101)
  ) {
    verdict = 'caution'
  }

  const reasons = []
  if (nearbyEvents.length > 0) {
    const top = nearbyEvents[0]
    reasons.push(
      `${top.title} (~${top.expected_attendance.toLocaleString()} expected, ${top.distance_km} km away) overlaps your time window.`,
    )
  }
  if (trafficLevel === 'high' || trafficLevel === 'moderate') {
    const altRoute = (nearestArea.alternate_routes && nearestArea.alternate_routes[0]) || 'nearby bypass roads'
    reasons.push(`Traffic Rover estimates ${trafficScore}% congestion around ${nearestArea.name}; bypass via ${altRoute}.`)
  } else {
    reasons.push(`Traffic Rover estimates smooth arterial flow (${trafficScore}% load) around ${nearestArea.name}.`)
  }

  if (noiseDb >= Number(thresholds.noise_caution_db || 70)) {
    reasons.push(`Eco Guardian estimates elevated ambient noise (~${noiseDb} dB) and AQI ${aqi} during the overlap.`)
  } else {
    reasons.push(`Eco Guardian estimates calm sound levels (~${noiseDb} dB) and AQI ${aqi} (${weatherSummary}).`)
  }

  let summary
  if (verdict === 'avoid') {
    summary = `Avoid ${nearestArea.name} for a ${normPurpose} right now — ${
      nearbyEvents[0] ? nearbyEvents[0].title : 'heavy congestion'
    } pushes traffic to ${trafficScore}% and noise to ~${noiseDb} dB. Pick one of the quieter spots below.`
  } else if (verdict === 'caution') {
    summary = `Caution near ${nearestArea.name} — overlapping activity (${trafficScore}% traffic load, ~${noiseDb} dB noise). Plan a buffer or shift to a quieter lane nearby.`
  } else {
    summary = `Good spot for a ${normPurpose} around ${nearestArea.name} — light traffic (${trafficScore}%), low noise (~${noiseDb} dB), and no clashing large events.`
  }

  const candidates = []
  for (const venue of model.quiet_venues || []) {
    const vLat = Number(venue.lat)
    const vLng = Number(venue.lng)
    const insideImpact = nearbyEvents.some((ev) => haversineKm(vLat, vLng, ev.lat, ev.lng) * 1000 <= radiusM)
    if (insideImpact) continue
    const distFromReq = Math.round(haversineKm(numLat, numLng, vLat, vLng) * 100) / 100
    const scoreRank = distFromReq * 4.0 + Number(venue.baseline_noise_db || 48) * 0.4
    candidates.push({ scoreRank, distFromReq, venue })
  }
  candidates.sort((a, b) => a.scoreRank - b.scoreRank)

  const alternatives = candidates.slice(0, 3).map(({ distFromReq, venue }) => {
    const tags = Array.isArray(venue.tags) ? venue.tags : []
    return {
      name: venue.name,
      area: venue.area,
      lat: Number(venue.lat),
      lng: Number(venue.lng),
      distance_km: distFromReq,
      why: `Outside active event crowd zones, ~${venue.baseline_noise_db || 46} dB quiet, ${distFromReq} km away in ${venue.area} (${tags.slice(0, 3).join(', ')}).`,
      tags,
    }
  })

  return {
    verdict,
    summary,
    reasons,
    agents: {
      traffic: {
        score: trafficScore,
        level: trafficLevel,
        headline:
          trafficLevel !== 'low'
            ? `${trafficScore}% estimated load around ${nearestArea.name}`
            : `Clear flow (~${trafficScore}% load) near ${nearestArea.name}`,
        alternate_routes: Array.isArray(nearestArea.alternate_routes) ? nearestArea.alternate_routes : [],
      },
      environment: {
        aqi,
        noise_db: noiseDb,
        weather_summary: weatherSummary,
        headline: `~${noiseDb} dB noise · AQI ${aqi}`,
      },
      events: {
        nearby: nearbyEvents.slice(0, 6),
        headline:
          nearbyEvents.length > 0
            ? `${nearbyEvents.length} overlapping event(s) within ${(radiusKm).toFixed(1)} km`
            : `No overlapping events within ${(radiusKm).toFixed(1)} km`,
      },
      student: {
        matching_peers_count: matchedPeers.length,
        headline:
          reqSkills.length > 0
            ? `${matchedPeers.length} student peer(s) match your skills`
            : `${matchedPeers.length} active student peers in Belagavi network`,
      },
    },
    alternatives,
    data_quality: {
      traffic: 'estimated',
      noise: 'estimated',
      aqi: liveAqiOverride !== null ? 'live' : 'seeded',
    },
    generated_at: new Date().toISOString(),
    offlineFallback,
  }
}
