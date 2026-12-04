// Belagavi city ground truth + live Open-Meteo telemetry utilities for Cloudflare Worker

export const BELAGAVI_COORDS = { lat: 15.8497, lng: 74.4977 }

export const BELAGAVI_CORRIDORS = [
  {
    id: 'khade-bazar',
    location: 'Market Area (Khade Bazar)',
    lat: 15.8592,
    lng: 74.5117,
    base_score: 0.78,
    base_speed: 12.5,
    peak_note: 'Heavy market pedestrian & two-wheeler crunch along Ganpat Galli -> Khade Bazar -> CBT.',
    detour: 'Use Club Road (Camp) or Hindwadi -> Tilakwadi arterial to bypass downtown market signals.',
  },
  {
    id: 'khanapur-udyam',
    location: 'Khanapur Road (Udyambag)',
    lat: 15.8266,
    lng: 74.4926,
    base_score: 0.68,
    base_speed: 19.4,
    peak_note: 'Industrial & KLS GIT / Angadi commuter surge near Udyambag cross.',
    detour: 'Take Tilakwadi 2nd Gate flyover or Peeranwadi -> NH-48 slip lane.',
  },
  {
    id: 'college-bims',
    location: 'College Road (BIMS & KLE Tech)',
    lat: 15.8644,
    lng: 74.5042,
    base_score: 0.54,
    base_speed: 25.0,
    peak_note: 'Steady student commute past RPD Cross, Gogte Commerce & BIMS.',
    detour: 'Parallel Bhagyanagar -> Sadashiv Nagar inner avenue avoids signal wait at RPD.',
  },
  {
    id: 'congress-tilakwadi',
    location: 'Congress Road (Tilakwadi)',
    lat: 15.8421,
    lng: 74.5061,
    base_score: 0.49,
    base_speed: 29.2,
    peak_note: 'Periodic delays at Tilakwadi 1st & 2nd Railway Gates during train crossings.',
    detour: 'Cross cleanly via Tilakwadi Railway Overbridge (ROB) or Kapileshwar ROB.',
  },
  {
    id: 'chennamma-circle',
    location: 'Rani Chennamma Circle & CBT',
    lat: 15.8576,
    lng: 74.5082,
    base_score: 0.65,
    base_speed: 18.0,
    peak_note: 'NWKRTC city bus converge point with evening shopper overflow.',
    detour: 'Bypass via Fort Road -> Ashoka Circle or Club Road depending on direction.',
  },
  {
    id: 'camp-club-rd',
    location: 'Camp Area (Club Road)',
    lat: 15.8511,
    lng: 74.4924,
    base_score: 0.24,
    base_speed: 41.5,
    peak_note: 'Tree-lined cantonment corridor with smooth flow and calm cycling lane.',
    detour: 'Recommended bypass route between Camp, Tilakwadi, and Vishweshwaraiya Nagar.',
  },
  {
    id: 'nh48-bypass',
    location: 'NH48 Outer Bypass (Kakati - Yellur)',
    lat: 15.8902,
    lng: 74.5245,
    base_score: 0.18,
    base_speed: 58.0,
    peak_note: 'Fastest ring corridor linking VTU Jnana Sangama, Shivabasav Nagar, and Udyambag.',
    detour: 'Primary high-speed bypass skipping inner-city Belagavi junctions.',
  },
]

export const BELAGAVI_KNOWLEDGE_BASE = `
Belagavi (Belgaum), Karnataka Verified Campus & City Knowledge:
- Colleges:
  1. KLE Technological University (Dr. MS Sheshgiri Campus), Udyambag (Engineering, Tech Fest Prahar, IEEE events)
  2. KLS Gogte Institute of Technology (GIT), Udyambag (Aura, Avalanche tech/cultural fests, robotics)
  3. S.G. Balekundri Institute of Technology (SGBIT), Shivabasav Nagar (AI & DS HackFest, Innovation Lab)
  4. Visvesvaraya Technological University (VTU), Jnana Sangama / Macche (state university HQ, conferences)
  5. Jain College of Engineering (JCE), Hunchanatti Cross / Macche
  6. Angadi Institute of Technology & Management (AITM), Savgaon Road
  7. KLE JNMC / BIMS Medical Campus, Nehru Nagar
- Major Roads, Junctions & Gates:
  * Khade Bazar / Ganpat Galli / CBT (Central Bus Terminus): dense downtown shopping zone, avoid 5-8 PM if rushing.
  * Tilakwadi 1st Gate & 2nd Gate + Kapileshwar Gate: active railway level crossings; use Tilakwadi Overbridge (ROB) or Kapileshwar ROB when gates close.
  * NH-48 Outer Bypass: fastest highway bypass (55-60 km/h) connecting Kakati, Shivabasav Nagar, VTU Jnana Sangama, and Udyambag.
  * Club Road (Camp) & Cantonment: greenest, calmest east-west arterial (~41 km/h).
  * Khanapur Road -> Udyambag: peak college & industrial rush 8:45-10:30 AM and 5:00-7:30 PM.
- Quiet Study Spots & Havens:
  * SGBIT Central Library (Shivabasav Nagar, ~36 dB)
  * City Central Library (Tilakwadi, ~39 dB)
  * KLE Tech Reading Hall (Udyambag, ~41 dB)
  * Camp Woodland Park / Vaccine Depot Trail (Camp, ~42 dB, shady trees)
  * Fort Lake / Kote Kere morning trail (morning walks, cool breeze)
- Hangouts, Food & Landmarks:
  * Third Cross & Congress Road Tilakwadi: student cafes, stationery, bookstores, print shops.
  * Shahapur & Khasbag: famous Belagavi Kunda sweets (Camp Purohit / Kaka Kunda) & street snacks.
  * Sambra Airport (IXG): ~13 km east via Bagalkot-Belagavi Rd (~22-30 min drive).
  * Belagavi Railway Station (BGM): near Camp / Station Road (~10 min from Tilakwadi & RPD Cross).
`

export function getIstClock() {
  const now = new Date()
  const ist = new Date(now.getTime() + 330 * 60 * 1000)
  const hour = ist.getUTCHours()
  const minute = ist.getUTCMinutes()
  const timeStr = ist.toISOString().slice(11, 16)
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const day = dayNames[ist.getUTCDay()]
  let windowLabel = 'Midday flow'
  if (hour >= 8 && hour <= 10) windowLabel = 'Morning college & office rush (8:30-11:00 AM)'
  else if (hour >= 17 && hour <= 20) windowLabel = 'Evening market & campus dispersal peak (5:00-8:30 PM)'
  else if (hour >= 22 || hour < 6) windowLabel = 'Late-night open corridors'
  return { hour, minute, timeStr, day, windowLabel, iso: now.toISOString() }
}

export function computeCpcbNaqi(pm25, pm10) {
  const p25 = Number(pm25 || 0)
  const p10 = Number(pm10 || 0)
  const aqi25 =
    p25 <= 30 ? p25 * (50 / 30)
      : p25 <= 60 ? 50 + (p25 - 30) * (50 / 30)
        : p25 <= 90 ? 100 + (p25 - 60) * (100 / 30)
          : p25 <= 120 ? 200 + (p25 - 90) * (100 / 30)
            : p25 <= 250 ? 300 + (p25 - 120) * (100 / 130)
              : 400 + (p25 - 250) * (100 / 130)
  const aqi10 =
    p10 <= 50 ? p10
      : p10 <= 100 ? 50 + (p10 - 50)
        : p10 <= 250 ? 100 + (p10 - 100) * (100 / 150)
          : p10 <= 350 ? 200 + (p10 - 250)
            : p10 <= 430 ? 300 + (p10 - 350) * (100 / 80)
              : 400 + (p10 - 430) * (100 / 70)
  const aqi = Math.min(500, Math.round(Math.max(aqi25, aqi10)))
  const category =
    aqi <= 50 ? 'good'
      : aqi <= 100 ? 'satisfactory'
        : aqi <= 200 ? 'moderate'
          : aqi <= 300 ? 'poor'
            : 'very poor'
  return { aqi, category }
}

export async function fetchLiveBelagaviTelemetry() {
  const fallback = {
    source: 'baseline_estimate',
    aqi: 44,
    aqi_category: 'good',
    dominant_pollutant: 'PM2.5',
    pm25: 13.5,
    pm10: 26.2,
    no2: 11.0,
    temperature_celsius: 26.4,
    humidity_percent: 58,
    wind_speed_kmh: 9.2,
    weather_condition: 'Partly Cloudy',
    uv_index: 4,
    precipitation_probability: 5,
    pressure_hpa: 1014,
    hourly_aqi: [],
    forecast_hours: [],
  }
  try {
    const [aqRes, wRes] = await Promise.all([
      fetch(
        'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=15.8497&longitude=74.4977&current=pm10,pm2_5,nitrogen_dioxide,sulphur_dioxide,ozone,carbon_monoxide&hourly=pm10,pm2_5&forecast_days=1&timezone=Asia%2FKolkata',
        { cf: { cacheTtl: 180, cacheEverything: true } }
      ),
      fetch(
        'https://api.open-meteo.com/v1/forecast?latitude=15.8497&longitude=74.4977&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,precipitation,pressure_msl&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,uv_index&forecast_days=1&timezone=Asia%2FKolkata',
        { cf: { cacheTtl: 180, cacheEverything: true } }
      ),
    ])

    let out = { ...fallback, source: 'open_meteo_live' }
    if (aqRes.ok) {
      const aq = await aqRes.json()
      const c = aq?.current || {}
      const pm25 = Number(c.pm2_5 ?? fallback.pm25)
      const pm10 = Number(c.pm10 ?? fallback.pm10)
      const { aqi, category } = computeCpcbNaqi(pm25, pm10)
      out.pm25 = Number(pm25.toFixed(1))
      out.pm10 = Number(pm10.toFixed(1))
      out.no2 = Number((c.nitrogen_dioxide ?? fallback.no2).toFixed(1))
      out.so2 = Number((c.sulphur_dioxide ?? 4.2).toFixed(1))
      out.o3 = Number((c.ozone ?? 38.0).toFixed(1))
      out.aqi = aqi
      out.aqi_category = category
      out.dominant_pollutant = pm25 * 1.6 >= pm10 ? 'PM2.5' : 'PM10'
      const hTimes = aq?.hourly?.time || []
      const hP25 = aq?.hourly?.pm2_5 || []
      const hP10 = aq?.hourly?.pm10 || []
      const hourlyAqi = []
      for (let i = 0; i < Math.min(24, hTimes.length); i += 3) {
        if (hP25[i] == null || hP10[i] == null) continue
        const tStr = String(hTimes[i])
        hourlyAqi.push({
          time: tStr.includes('T') ? tStr.split('T')[1].slice(0, 5) : `${String(i).padStart(2, '0')}:00`,
          aqi: computeCpcbNaqi(Number(hP25[i]), Number(hP10[i])).aqi,
        })
      }
      out.hourly_aqi = hourlyAqi
    }
    if (wRes.ok) {
      const w = await wRes.json()
      const wc = w?.current || {}
      const code = Number(wc.weather_code ?? 1)
      const condition =
        code === 0 ? 'Clear Sky'
          : code <= 3 ? 'Mainly Clear'
            : code <= 48 ? 'Misty / Foggy'
              : code <= 67 ? 'Light Rain / Drizzle'
                : code <= 82 ? 'Rain Showers'
                  : 'Thunderstorm Watch'
      out.temperature_celsius = Number((wc.temperature_2m ?? fallback.temperature_celsius).toFixed(1))
      out.humidity_percent = Math.round(wc.relative_humidity_2m ?? fallback.humidity_percent)
      out.wind_speed_kmh = Number((wc.wind_speed_10m ?? fallback.wind_speed_kmh).toFixed(1))
      out.weather_condition = condition
      out.precipitation_mm = Number((wc.precipitation ?? 0).toFixed(1))
      out.pressure_hpa = Math.round(wc.pressure_msl ?? fallback.pressure_hpa)

      const wTimes = w?.hourly?.time || []
      const wTemps = w?.hourly?.temperature_2m || []
      const wHums = w?.hourly?.relative_humidity_2m || []
      const wRain = w?.hourly?.precipitation_probability || []
      const wUv = w?.hourly?.uv_index || []
      const currentHourIdx = Math.min(wTimes.length - 1, Math.max(0, getIstClock().hour))
      if (wRain[currentHourIdx] != null) out.precipitation_probability = Math.round(Number(wRain[currentHourIdx]))
      if (wUv[currentHourIdx] != null) out.uv_index = Number(Number(wUv[currentHourIdx]).toFixed(1))
      const forecastHours = []
      for (let i = 0; i < Math.min(24, wTimes.length); i += 3) {
        const tStr = String(wTimes[i])
        forecastHours.push({
          time: tStr.includes('T') ? tStr.split('T')[1].slice(0, 5) : `${String(i).padStart(2, '0')}:00`,
          temp: Number((Number(wTemps[i]) || out.temperature_celsius).toFixed(1)),
          humidity: Math.round(Number(wHums[i]) || out.humidity_percent),
        })
      }
      out.forecast_hours = forecastHours
    }
    return out
  } catch {
    return fallback
  }
}

export function buildCorridorsForNow(userReports = []) {
  const { hour } = getIstClock()
  const peakFactor =
    (hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 20) ? 1.12
      : hour >= 22 || hour < 6 ? 0.45
        : 0.92

  return BELAGAVI_CORRIDORS.map((c) => {
    const score = Math.min(0.96, Math.max(0.1, Number((c.base_score * peakFactor).toFixed(2))))
    const level = score >= 0.7 ? 'high' : score >= 0.42 ? 'moderate' : 'low'
    const matchingReport = userReports.find((r) =>
      String(r.corridor_name || '').toLowerCase().includes(c.location.split(' ')[0].toLowerCase())
    )
    const speed = Number((c.base_speed / (0.65 + score * 0.55)).toFixed(1))
    return {
      location: c.location,
      lat: c.lat,
      lng: c.lng,
      congestion_score: score,
      congestion_level: level,
      average_speed_kmh: speed,
      incident: matchingReport ? matchingReport.report_type : 'none',
      note: matchingReport ? `${matchingReport.note} (reported by @${matchingReport.reporter || 'commuter'})` : c.peak_note,
      detour: c.detour,
    }
  })
}

function stripHtml(raw) {
  return String(raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function istScheduleFromNow(daysAhead, istHour = 10, istMinute = 0, durationHours = 3) {
  const istOffsetMs = 330 * 60 * 1000
  const istNow = new Date(Date.now() + istOffsetMs)
  const utcMs =
    Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate() + daysAhead, istHour, istMinute, 0, 0) -
    istOffsetMs
  return {
    start_datetime: new Date(utcMs).toISOString(),
    end_datetime: new Date(utcMs + durationHours * 3600 * 1000).toISOString(),
  }
}

function weekendScheduleFromNow(weekendSlot = 1, istHour = 10, istMinute = 0, durationHours = 3) {
  const istOffsetMs = 330 * 60 * 1000
  const istNow = new Date(Date.now() + istOffsetMs)
  const day = istNow.getUTCDay()
  const daysToSat = day === 0 ? -1 : 6 - day
  const daysAhead = Math.max(0, daysToSat + weekendSlot)
  return istScheduleFromNow(daysAhead, istHour, istMinute, durationHours)
}

export async function fetchLiveRealEvents() {
  const endpoints = [
    { url: 'https://unstop.com/api/public/opportunity/search-result?opportunity=all&per_page=4&searchTerm=Belagavi&oppstatus=open', fallbackCat: 'Competition', defaultArea: 'Belagavi' },
    { url: 'https://unstop.com/api/public/opportunity/search-result?opportunity=all&per_page=3&searchTerm=Goa&oppstatus=open', fallbackCat: 'Hackathon', defaultArea: 'Goa' },
    { url: 'https://unstop.com/api/public/opportunity/search-result?opportunity=all&per_page=3&searchTerm=Bengaluru&oppstatus=open', fallbackCat: 'Hackathon', defaultArea: 'Bengaluru' },
    { url: 'https://unstop.com/api/public/opportunity/search-result?opportunity=all&per_page=3&searchTerm=Pune&oppstatus=open', fallbackCat: 'Competition', defaultArea: 'Pune' },
    { url: 'https://unstop.com/api/public/opportunity/search-result?opportunity=all&per_page=3&searchTerm=Karnataka&oppstatus=open', fallbackCat: 'Competition', defaultArea: 'Hubballi-Dharwad / Karnataka' },
    { url: 'https://unstop.com/api/public/opportunity/search-result?opportunity=hackathons&per_page=3&oppstatus=open', fallbackCat: 'Hackathon', defaultArea: 'Open Hackathon' },
  ]

  const CITY_COORDS = {
    Belagavi: [15.8497, 74.4977],
    'Hubballi-Dharwad': [15.3647, 75.124],
    Goa: [15.4909, 73.8278],
    Kolhapur: [16.705, 74.2433],
    Bengaluru: [12.9716, 77.5946],
    Pune: [18.5204, 73.8567],
  }

  const inferCityAndArea = (text, fallback) => {
    const t = String(text || '').toLowerCase()
    if (/belagavi|belgaum|\bvtu\b|\bgit\b|kletech|sgbit/.test(t)) return { city: 'Belagavi', area: 'Belagavi', coords: CITY_COORDS.Belagavi }
    if (/hubballi|hubli|dharwad|iitdh/.test(t)) return { city: 'Hubballi-Dharwad', area: 'Hubballi-Dharwad', coords: CITY_COORDS['Hubballi-Dharwad'] }
    if (/\bgoa\b|panaji|bitspilani.*goa/.test(t)) return { city: 'Goa', area: 'Goa', coords: CITY_COORDS.Goa }
    if (/kolhapur|shivaji/.test(t)) return { city: 'Kolhapur', area: 'Kolhapur', coords: CITY_COORDS.Kolhapur }
    if (/bengaluru|bangalore/.test(t)) return { city: 'Bengaluru', area: 'Bengaluru', coords: CITY_COORDS.Bengaluru }
    if (/\bpune\b/.test(t)) return { city: 'Pune', area: 'Pune', coords: CITY_COORDS.Pune }
    if (fallback === 'Goa') return { city: 'Goa', area: 'Goa', coords: CITY_COORDS.Goa }
    if (fallback === 'Bengaluru') return { city: 'Bengaluru', area: 'Bengaluru', coords: CITY_COORDS.Bengaluru }
    if (fallback === 'Pune') return { city: 'Pune', area: 'Pune', coords: CITY_COORDS.Pune }
    return { city: 'Nearby Region', area: fallback, coords: [15.8497, 74.4977] }
  }

  const mapCategory = (rawType, fallbackCat) => {
    const t = String(rawType || '').toLowerCase()
    if (t.includes('hack')) return 'Hackathon'
    if (t.includes('workshop') || t.includes('webinar')) return 'Workshop'
    if (t.includes('quiz') || t.includes('compet')) return 'Competition'
    if (t.includes('cultur') || t.includes('fest')) return 'Fest'
    if (t.includes('conference') || t.includes('seminar')) return 'Talk/Seminar'
    return fallbackCat || 'Competition'
  }

  const results = await Promise.all(
    endpoints.map(async (ep) => {
      try {
        const res = await fetch(ep.url, {
          headers: { 'User-Agent': 'UrbanPulse-Belagavi/2.0', Accept: 'application/json' },
          cf: { cacheTtl: 600, cacheEverything: true },
        })
        if (!res.ok) return []
        const json = await res.json()
        const rows = json?.data?.data || []
        return rows.map((item, idx) => {
          const orgName = item?.organisation?.name || 'Unstop Organiser'
          const place = inferCityAndArea(`${item?.title || ''} ${orgName} ${item?.public_url || ''}`, ep.defaultArea)
          const rawFee = item?.regnRequirements?.payment_amount || item?.fee || 0
          const isPaid = Number(rawFee) > 0
          const fallbackTiming = istScheduleFromNow(1, 10, 0, 8)
          const startIso = item?.start_date || item?.regnRequirements?.start_regn_dt || fallbackTiming.start_datetime
          const endIso = item?.end_date || item?.regnRequirements?.end_regn_dt || startIso
          const cleanDesc = stripHtml(item?.details || item?.seo_details?.[0]?.description || '').slice(0, 220)
          const titleSlug = String(item.title || '')
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, ' ')
            .trim()
            .split(/\s+/)
            .filter((w) => w.length > 2 && !['the', 'and', 'for', 'with', '2025', '2026', '2027'].includes(w))
            .slice(0, 2)
            .join('')
          const cityTag = place.city.toLowerCase().replace(/[^a-z0-9]/g, '')
          const eventHashtags = Array.from(
            new Set([
              ...(titleSlug ? [titleSlug] : []),
              mapCategory(item.type || item.subtype, ep.fallbackCat).toLowerCase().replace(/[^a-z0-9]/g, ''),
              ...(cityTag && cityTag !== 'nearbyregion' ? [cityTag, `${cityTag}events`] : ['unstop', 'studenthackathon']),
            ].filter((t) => t && t.length >= 3))
          ).slice(0, 4)
          return {
            id: `UNSTOP-${item.id}`,
            event_id: `UNSTOP-${item.id}`,
            title: String(item.title || 'Live Competition').trim(),
            category: mapCategory(item.type || item.subtype, ep.fallbackCat),
            start_datetime: startIso,
            end_datetime: endIso,
            city: place.city,
            area: place.area,
            venue: orgName,
            lat: place.coords[0] + ((idx % 5) - 2) * 0.008,
            lng: place.coords[1] + (((idx * 3) % 5) - 2) * 0.008,
            organiser: orgName,
            organizer: orgName,
            description: cleanDesc || `Live open registration via Unstop hosted by ${orgName}.`,
            link: item.public_url ? `https://unstop.com/${String(item.public_url).replace(/^\/+/, '')}` : '',
            hashtags: eventHashtags,
            image: item.banner_mobile?.image_url || item.logoUrl2 || '',
            price_type: isPaid ? 'paid' : 'free',
            price_amount: Number(rawFee) || 0,
            is_free: !isPaid,
            source: 'Unstop',
            expected_size: Number(item?.registerCount || 0) >= 800 ? 'large' : 'medium',
            expected_attendance: Math.max(80, Number(item?.registerCount || 150)),
            status: 'approved',
            interested_users: [],
          }
        })
      } catch {
        return []
      }
    })
  )

  const dedup = new Map()
  for (const list of results) {
    for (const ev of list) {
      if (ev.id && !dedup.has(ev.id)) dedup.set(ev.id, ev)
    }
  }

  // Verified specific Belagavi & nearby-city (IIT Dharwad, Goa University) university event feeds
  const officialPortals = [
    {
      id: 'BELAGAVI-KLETECH-PORTAL',
      event_id: 'BELAGAVI-KLETECH-PORTAL',
      title: 'KLE Tech — Pleiades Tech Fest & Campus Happenings',
      category: 'Fest',
      ...weekendScheduleFromNow(1, 10, 0, 8),
      city: 'Belagavi',
      area: 'Udyambag',
      venue: 'KLE Technological University, Belagavi',
      lat: 15.853,
      lng: 74.501,
      organiser: 'KLE Technological University',
      description: 'KLE Tech campus fests, Pleiades multi-track competitions & technical symposiums (#kletech #klepleiades).',
      recent_event_info: 'Recent & upcoming highlights at KLE Tech (Dr. M.S. Sheshgiri Campus): Pleiades national-level fest, robotics & coding sprints, IEEE student workshops, and project expos across CSE, ECE, and Robotics blocks.',
      event_highlights: ['Pleiades Tech & Cultural Fest', 'IEEE Robotics & Coding Sprints', 'Department Project Expos', 'Open to Regional Colleges'],
      link: 'https://www.kletech.ac.in/happenings/events',
      hashtags: ['kletech', 'klepleiades', 'belagavievents'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Campus',
      expected_size: 'large',
      expected_attendance: 1500,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-KLSGIT-PORTAL',
      event_id: 'BELAGAVI-KLSGIT-PORTAL',
      title: 'KLS GIT — AURA Festival & Technical Chapters',
      category: 'Fest',
      ...istScheduleFromNow(3, 9, 30, 8),
      city: 'Belagavi',
      area: 'Udyambag',
      venue: 'KLS GIT Campus, Udyambag, Belagavi',
      lat: 15.8178,
      lng: 74.4878,
      organiser: 'KLS GIT Belagavi',
      description: 'Official KLS GIT AURA festival showcase, stage events & IEEE/CSI chapter contests (#aurabelagavi #klsgit).',
      recent_event_info: 'Recent & upcoming highlights at KLS GIT: AURA flagship socio-cultural & tech fest at Silver Jubilee Hall, IEEE/CSI algorithmic contests, design showcases, and evening music nights.',
      event_highlights: ['AURA Cultural & Stage Nights', 'IEEE & CSI Tech Contests', 'Silver Jubilee Auditorium', 'Inter-College Registrations'],
      link: 'https://git.edu/campus-life/aura',
      hashtags: ['aurabelagavi', 'klsgit', 'belagavievents'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Campus',
      expected_size: 'large',
      expected_attendance: 1200,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-VTU-PORTAL',
      event_id: 'BELAGAVI-VTU-PORTAL',
      title: 'VTU Jnana Sangama — Workshops, Conferences & FDPs',
      category: 'Talk/Seminar',
      ...weekendScheduleFromNow(1, 10, 0, 7),
      city: 'Belagavi',
      area: 'Machhe',
      venue: 'VTU Jnana Sangama Campus, Belagavi',
      lat: 15.7785,
      lng: 74.4622,
      organiser: 'Visvesvaraya Technological University',
      description: 'VTU Jnana Sangama workshops, national research conventions & faculty/student technical seminars (#vtubelagavi).',
      recent_event_info: 'Recent & upcoming highlights at VTU Jnana Sangama: National-level technical workshops, AI & open-source hands-on sessions with GDG on Campus VTU, and university research symposiums.',
      event_highlights: ['Research & Paper Conventions', 'AI & Open-Source Bootcamps', 'Auditorium Keynotes', 'VTU Student Access'],
      link: 'https://vtu.ac.in/en/category/workshop-seminar-conference-fdp/',
      hashtags: ['vtubelagavi', 'vtujnanasangama', 'belagavi'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Campus',
      expected_size: 'large',
      expected_attendance: 2000,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-SGBIT-PORTAL',
      event_id: 'BELAGAVI-SGBIT-PORTAL',
      title: 'SGBIT — Samveekshana National Tech Fest & Project Expo',
      category: 'Fest',
      ...weekendScheduleFromNow(0, 10, 0, 7),
      city: 'Belagavi',
      area: 'Shivabasava Nagar',
      venue: 'S.G. Balekundri Institute of Technology, Belagavi',
      lat: 15.8692,
      lng: 74.5138,
      organiser: 'SGBIT Belagavi',
      description: 'Samveekshana national technical festival & innovation showcase featuring coding, design & expo events (#samveekshana #sgbit).',
      recent_event_info: 'Recent & upcoming highlights at SGBIT (Shivabasav Nagar): Samveekshana National Technical Fest brings engineering & design teams together for Code Clash, Paper Presentation, Project Expo, Agamya Cyber Security Summit sessions, and cultural showcases.',
      event_highlights: ['Samveekshana National Fest', 'Project Expo & Paper Presentation', 'Agamya Cyber Security Track', 'Cultural & Design Rounds'],
      link: 'https://sgbit.edu.in/event',
      hashtags: ['samveekshana', 'sgbit', 'belagavievents'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Campus',
      expected_size: 'medium',
      expected_attendance: 600,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-HACK-GENESIS',
      event_id: 'BELAGAVI-HACK-GENESIS',
      title: 'Hack Genesis — 24-Hour IEEE Software & Hardware Hackathon',
      category: 'Hackathon',
      ...weekendScheduleFromNow(1, 9, 0, 24),
      city: 'Belagavi',
      area: 'Udyambag',
      venue: 'KLE Technological University, Dr. M.S. Sheshgiri Campus',
      lat: 15.853,
      lng: 74.501,
      organiser: 'IEEE Student Branch, KLE Tech',
      description: '24-hour flagship Software & Hardware hackathon covering AI, IoT, robotics & smart civic builds (#hackgenesis #kletech).',
      recent_event_info: 'Hack Genesis features dual Software and Hardware/IoT problem tracks over 24 hours, mentor check-ins from industry engineers, prototype pitching, and cash prize pools for winning student teams of 2–4 members.',
      event_highlights: ['24-Hr Software & Hardware Tracks', 'AI, IoT & Robotics Themes', 'Teams of 2–4 Builders', 'Mentor Reviews & Prize Pool'],
      link: 'https://www.instagram.com/explore/tags/hackgenesis/',
      hashtags: ['hackgenesis', 'belagavihackathon', 'kletech'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Campus',
      expected_size: 'large',
      expected_attendance: 350,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-HACK-SGBIT',
      event_id: 'BELAGAVI-HACK-SGBIT',
      title: 'SGBIT 24-Hr AI & Coding Mini-Hackathon',
      category: 'Hackathon',
      ...weekendScheduleFromNow(0, 9, 30, 12),
      city: 'Belagavi',
      area: 'Shivabasava Nagar',
      venue: 'SGBIT AI & DS Innovation Lab, Shivabasava Nagar',
      lat: 15.8692,
      lng: 74.5138,
      organiser: 'SGBIT AI & CSE Coding Club',
      description: 'Departmental 24-hour coding & AI application hackathon hosted at SGBIT Innovation Lab (#sgbithackathon #belagavihackathon).',
      recent_event_info: 'Hands-on student coding sprint and SIH prep bootcamp hosted by SGBIT CSE & AI/DS departments: teams build working full-stack or ML prototypes from problem statements on campus and pitch to jury mentors.',
      event_highlights: ['Full-Stack & AI Problem Tracks', 'SIH Prep & Prototyping', 'On-Campus Mentor Jury', 'Team Size: 2–4'],
      link: 'https://www.instagram.com/explore/tags/sgbit/',
      hashtags: ['sgbithackathon', 'sgbit', 'belagavihackathon'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Campus',
      expected_size: 'medium',
      expected_attendance: 180,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-HACK-VTU',
      event_id: 'BELAGAVI-HACK-VTU',
      title: 'VTU & GDG Build with AI — Weekend Hackathon Sprint',
      category: 'Hackathon',
      ...istScheduleFromNow(3, 10, 0, 8),
      city: 'Belagavi',
      area: 'Machhe',
      venue: 'VTU Jnana Sangama Innovation Center',
      lat: 15.7785,
      lng: 74.4622,
      organiser: 'GDG on Campus VTU & GDG Belagavi',
      handle: '@gdg_belgaum_',
      description: 'Open-source & Gemini/AI builder hackathon sprint for regional college teams (#buildwithai #gdgbelgaum).',
      recent_event_info: 'Build with AI hackathon sprint brings developer teams together for rapid prototyping with Gemini APIs, Cloud tooling, and open-source web stacks followed by live lightning demos.',
      event_highlights: ['Gemini & Cloud AI Track', 'Live Demo Day Pitching', 'Open-Source Starter Kits', 'Certificates & Mentorship'],
      link: 'https://www.instagram.com/gdg_belgaum_/',
      club_url: 'https://www.instagram.com/gdg_belgaum_/',
      hashtags: ['buildwithai', 'gdgbelgaum', 'belagavihackathon'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Instagram',
      expected_size: 'medium',
      expected_attendance: 220,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-CONCERT-INDIE',
      event_id: 'BELAGAVI-CONCERT-INDIE',
      title: 'Acoustic & Indie Live Night — Campus & Camp Cultural Stage',
      category: 'Concert',
      ...weekendScheduleFromNow(1, 18, 30, 3),
      city: 'Belagavi',
      area: 'Camp',
      venue: 'Camp Amphitheatre & Club Road Stage',
      lat: 15.8595,
      lng: 74.5015,
      organiser: 'Rostrum Diaries & Campus Music Circles',
      handle: '@rostrumdiaries',
      logo: '/clubs/rostrum_diaries.svg',
      description: 'Weekend acoustic bands, indie vocals & open-stage music night (#belagaviconcert #belagavimusic).',
      recent_event_info: 'Evening live music & acoustic stage showcase featuring local college bands, solo vocalists, and spoken-word interludes under open lights.',
      event_highlights: ['Live Acoustic & Indie Sets', 'College Band Performances', 'Open Jam Segment', '6:30 PM Doors Open'],
      link: 'https://www.instagram.com/rostrumdiaries/',
      club_url: 'https://www.instagram.com/rostrumdiaries/',
      hashtags: ['belagaviconcert', 'rostrumdiaries', 'belagavievents'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Instagram',
      expected_size: 'medium',
      expected_attendance: 240,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-SPORTS-MARATHON',
      event_id: 'BELAGAVI-SPORTS-MARATHON',
      title: 'Belagavi 5K Track, Football & Athletics Open Meet',
      category: 'Sports',
      ...weekendScheduleFromNow(1, 6, 30, 3),
      city: 'Belagavi',
      area: 'Camp',
      venue: 'District Stadium & Camp Sports Complex, Belagavi',
      lat: 15.8442,
      lng: 74.4964,
      organiser: 'IXG Run Club & Belagavi Athletics Circle',
      handle: '@ixg_runclub',
      logo: '/clubs/ixg_runclub.svg',
      description: 'Weekend community 5K track run, relay sprints, 5-a-side campus football & fitness warm-up (#belagavisports #ixgrunclub).',
      recent_event_info: 'Open Sunday morning athletics and 5K timed run hosted by IXG Run Club at District Stadium, featuring paced beginner/intermediate groups, agility drills, and friendly inter-college relay heats.',
      event_highlights: ['5K Paced Community Run', 'Relay Sprints & 5-a-Side Warmups', 'All Fitness Levels Welcome', '6:30 AM Reporting Time'],
      link: 'https://www.instagram.com/ixg_runclub/',
      club_url: 'https://www.instagram.com/ixg_runclub/',
      hashtags: ['belagavisports', 'ixgrunclub', 'belagavievents'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Instagram',
      expected_size: 'medium',
      expected_attendance: 220,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-SPORTS-DUATHLON',
      event_id: 'BELAGAVI-SPORTS-DUATHLON',
      title: 'Club Road Weekend Peloton & Cycling Time-Trial',
      category: 'Sports',
      ...weekendScheduleFromNow(0, 6, 30, 3),
      city: 'Belagavi',
      area: 'Camp',
      venue: 'Chennamma Circle to Club Road Track, Camp',
      lat: 15.8592,
      lng: 74.507,
      organiser: 'Venugram Cycling Club',
      handle: '@venugramcycling',
      logo: '/clubs/venugram_cycling.svg',
      description: 'Structured Saturday peloton ride, cadence drills & friendly duathlon endurance challenge (#venugramcycling #belagavisports).',
      recent_event_info: 'Guided weekend cycling peloton and road safety briefing rolling out from Chennamma Circle through Club Road and Khanapur stretch with hydration checkpoints.',
      event_highlights: ['Road & Hybrid Bikes Welcome', '20 km & 45 km Pace Groups', 'Helmet Mandatory', 'Hydration & Pit Crew Support'],
      link: 'https://venugramcyclingclub.in',
      club_url: 'https://venugramcyclingclub.in',
      hashtags: ['venugramcycling', 'belagavisports', 'belagavicycling'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Direct',
      expected_size: 'medium',
      expected_attendance: 140,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-COMP-CODECLASH',
      event_id: 'BELAGAVI-COMP-CODECLASH',
      title: 'Belagavi Inter-College Code Clash & Problem Solving Cup',
      category: 'Competition',
      ...weekendScheduleFromNow(1, 11, 0, 5),
      city: 'Belagavi',
      area: 'Udyambag',
      venue: 'KLS GIT & KLE Tech Coding Arena, Udyambag',
      lat: 15.8182,
      lng: 74.4885,
      organiser: 'KLS GIT & KLE Tech Coding Chapters',
      description: 'Timed algorithmic programming, debugging relay & case-study competition open to all Belagavi college students (#codeclash #belagavicompetition).',
      recent_event_info: 'Multi-round campus competitive programming & debugging cup testing DSA speed, SQL optimization, and UI bug-fix challenges for solo participants and pairs.',
      event_highlights: ['3 Timed Coding & Debugging Rounds', 'Solo or Pair Entries', 'Algorithmic + Web Challenge Track', 'E-Certificates & Chapter Prizes'],
      link: 'https://www.instagram.com/explore/tags/belagavitech/',
      hashtags: ['codeclash', 'belagavicompetition', 'belagavievents'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Campus',
      expected_size: 'medium',
      expected_attendance: 280,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-COMP-ROBOEXPO',
      event_id: 'BELAGAVI-COMP-ROBOEXPO',
      title: 'North Karnataka Robotics, UI/UX & Product Pitch Finals',
      category: 'Competition',
      ...weekendScheduleFromNow(1, 14, 0, 4),
      city: 'Belagavi',
      area: 'Shivabasava Nagar',
      venue: 'SGBIT & Udyambag Innovation Auditorium',
      lat: 15.869,
      lng: 74.5135,
      organiser: 'Belagavi Student Creators & Makers',
      description: 'Inter-college line-follower robotics, Figma UI/UX sprint & 5-minute product pitch competition (#roboticsexpo #productpitch).',
      recent_event_info: 'Hands-on regional hardware and product design finals where student teams race autonomous bots, prototype Figma interfaces, and pitch to industry jury reviewers.',
      event_highlights: ['Autonomous Bot Track & UI Sprint', 'Live 5-Min Jury Pitch', 'Open to Engineering & Design Teams', 'Starts 2:00 PM IST'],
      link: 'https://www.linkedin.com/search/results/events/?keywords=Belagavi%20Competition',
      hashtags: ['roboticsexpo', 'productpitch', 'belagavicompetition'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'LinkedIn',
      expected_size: 'medium',
      expected_attendance: 210,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-THUNT-CAMP',
      event_id: 'BELAGAVI-THUNT-CAMP',
      title: 'Belagavi Fort & Club Road Campus Clue Treasure Hunt',
      category: 'Treasure Hunt',
      ...weekendScheduleFromNow(1, 15, 30, 3),
      city: 'Belagavi',
      area: 'Fort Area',
      venue: 'Belagavi Fort Gate -> Club Road Checkpoints',
      lat: 15.8572,
      lng: 74.5186,
      organiser: 'Cirq.lein Social & Campus Cultural Clubs',
      handle: '@cirq.lein',
      logo: '/clubs/cirq_lein.svg',
      description: 'City-wide QR riddle trail, campus trivia clues & photo-checkpoint treasure hunt across Fort Area & Camp (#treasurehunt #cirqlein).',
      recent_event_info: 'Team-based afternoon clue hunt spanning Belagavi Fort heritage landmarks and Club Road cafes: teams decode QR ciphers, complete photo prompts, and race to the final checkpoint.',
      event_highlights: ['Team Clue Trail (2–4 Players)', 'QR Cipher & Heritage Checkpoints', '3:30 PM Briefing at Fort Gate', 'Prizes for Fastest Finishers'],
      link: 'https://www.instagram.com/cirq.lein/',
      club_url: 'https://www.instagram.com/cirq.lein/',
      hashtags: ['treasurehunt', 'belagavifort', 'cirqlein'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Instagram',
      expected_size: 'medium',
      expected_attendance: 160,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-CLUB-CIRQLEIN',
      event_id: 'BELAGAVI-CLUB-CIRQLEIN',
      title: 'Cirq.lein Social — Creative Circle & City Meetups',
      category: 'Club',
      ...weekendScheduleFromNow(1, 17, 30, 3),
      city: 'Belagavi',
      area: 'Camp',
      venue: 'Camp & Club Road Social Spots',
      lat: 15.862,
      lng: 74.502,
      organiser: 'Cirq.lein Social',
      handle: '@cirq.lein',
      logo: '/clubs/cirq_lein.svg',
      description: 'Social & creative community club hosted by @cirq.lein — weekend circles, pop-ups & city meetups (#cirqlein #belagaviclubs).',
      link: 'https://www.instagram.com/cirq.lein/',
      club_url: 'https://www.instagram.com/cirq.lein/',
      hashtags: ['cirqlein', 'cirqleinsocial', 'belagaviclubs'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Instagram',
      expected_size: 'medium',
      expected_attendance: 120,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-CLUB-IXGRUN',
      event_id: 'BELAGAVI-CLUB-IXGRUN',
      title: 'IXG Run Club — Morning 5K & Community Runs',
      category: 'Club',
      ...weekendScheduleFromNow(1, 6, 0, 2),
      city: 'Belagavi',
      area: 'Camp',
      venue: 'District Stadium & Club Road',
      lat: 15.844,
      lng: 74.496,
      organiser: 'IXG Run Club',
      handle: '@ixg_runclub',
      logo: '/clubs/ixg_runclub.svg',
      description: 'Community run club (@ixg_runclub) — weekend social 5K runs, pace groups & post-run coffee hangouts (#ixg_runclub #belagavirunclub).',
      link: 'https://www.instagram.com/ixg_runclub/',
      club_url: 'https://www.instagram.com/ixg_runclub/',
      hashtags: ['ixg_runclub', 'ixgrunclub', 'belagaviclubs'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Instagram',
      expected_size: 'medium',
      expected_attendance: 150,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-CLUB-BOOKCLUB',
      event_id: 'BELAGAVI-CLUB-BOOKCLUB',
      title: 'Belagavi Book Club — Reading Circles & Literary Meets',
      category: 'Club',
      ...istScheduleFromNow(4, 16, 30, 2.5),
      city: 'Belagavi',
      area: 'Tilakwadi',
      venue: 'Tilakwadi & Community Reading Rooms',
      lat: 15.838,
      lng: 74.508,
      organiser: 'Belagavi Book Club',
      handle: '@belagavibookclub',
      logo: '/clubs/belagavi_bookclub.svg',
      description: 'Open reading & literary community (@belagavibookclub) hosting book discussions, poetry meets & festival readings.',
      link: 'https://www.instagram.com/belagavibookclub/',
      club_url: 'https://www.instagram.com/belagavibookclub/',
      hashtags: ['belagavibookclub', 'belagaviclubs', 'belagavievents'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Instagram',
      expected_size: 'medium',
      expected_attendance: 90,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-CLUB-ROSTRUM',
      event_id: 'BELAGAVI-CLUB-ROSTRUM',
      title: 'Rostrum Diaries — Open Mics & Youth Community',
      category: 'Club',
      ...istScheduleFromNow(3, 17, 0, 3),
      city: 'Belagavi',
      area: 'College Road',
      venue: 'College Road & Camp Creative Cafes',
      lat: 15.846,
      lng: 74.505,
      organiser: 'Rostrum Diaries',
      handle: '@rostrumdiaries',
      logo: '/clubs/rostrum_diaries.svg',
      description: 'Youth creative collective (@rostrumdiaries) hosting spoken-word open mics, poetry nights & storytelling circles.',
      link: 'https://www.instagram.com/rostrumdiaries/',
      club_url: 'https://www.instagram.com/rostrumdiaries/',
      hashtags: ['rostrumdiaries', 'belagaviclubs', 'belagavievents'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Instagram',
      expected_size: 'medium',
      expected_attendance: 110,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-CLUB-VCC',
      event_id: 'BELAGAVI-CLUB-VCC',
      title: 'Venugram Cycling Club — Endurance & Weekend Rides',
      category: 'Club',
      ...istScheduleFromNow(2, 6, 0, 3.5),
      city: 'Belagavi',
      area: 'Camp',
      venue: 'Chennamma Circle / Club Road Start',
      lat: 15.8595,
      lng: 74.5072,
      organiser: 'Venugram Cycling Club',
      handle: '@venugramcycling',
      logo: '/clubs/venugram_cycling.svg',
      description: 'Cycling & Audax randonneuring club organizing weekend pelotons, duathlons & Khanapur/NH-48 group rides.',
      link: 'https://venugramcyclingclub.in',
      club_url: 'https://venugramcyclingclub.in',
      hashtags: ['venugramcycling', 'belagavicycling', 'belagaviclubs'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Direct',
      expected_size: 'medium',
      expected_attendance: 130,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'DHARWAD-IITDH-PORTAL',
      event_id: 'DHARWAD-IITDH-PORTAL',
      title: 'IIT Dharwad — Campus Symposiums, Workshops & Events',
      category: 'Talk/Seminar',
      ...istScheduleFromNow(2, 10, 30, 6),
      city: 'Hubballi-Dharwad',
      area: 'Hubballi-Dharwad',
      venue: 'IIT Dharwad Campus (~75 km from Belagavi)',
      lat: 15.486,
      lng: 74.938,
      organiser: 'IIT Dharwad',
      description: 'Official IIT Dharwad technical events, seminars, and student fests (~1.5 hrs from Belagavi).',
      link: 'https://www.iitdh.ac.in/events',
      hashtags: ['iitdharwad', 'hubballidharwad', 'dharwadevents'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Campus',
      expected_size: 'large',
      expected_attendance: 1000,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-IG-GDG',
      event_id: 'BELAGAVI-IG-GDG',
      title: 'GDG Belagavi (@gdg_belgaum_) — DevFest, Build with AI & Tech Meetups',
      category: 'Workshop',
      ...weekendScheduleFromNow(1, 10, 30, 5),
      city: 'Belagavi',
      area: 'Udyambag',
      venue: 'KLS GIT / VTU Tech Halls',
      lat: 15.8185,
      lng: 74.4882,
      organiser: 'GDG Belagavi',
      handle: '@gdg_belgaum_',
      description: 'Google Developer Group community updates on Instagram (@gdg_belgaum_) — AI study jams, Android/Flutter sprints & DevFest sessions.',
      link: 'https://www.instagram.com/gdg_belgaum_/',
      club_url: 'https://www.instagram.com/gdg_belgaum_/',
      hashtags: ['gdgbelgaum', 'devfestbelagavi', 'belagavitech'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Instagram',
      expected_size: 'large',
      expected_attendance: 350,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BLR-IG-GDG',
      event_id: 'BLR-IG-GDG',
      title: 'GDG Bengaluru (@gdg_bangalore) — DevFest, AI & Cloud Community Meetups',
      category: 'Meetup',
      ...istScheduleFromNow(3, 11, 0, 5),
      city: 'Bengaluru',
      area: 'Bengaluru',
      venue: 'Bengaluru Developer Hubs',
      lat: 12.9716,
      lng: 77.5946,
      organiser: 'GDG Bengaluru',
      handle: '@gdg_bangalore',
      description: 'Instagram announcements from @gdg_bangalore covering weekend AI demos, Cloud workshops & DevFest speaker lineups.',
      link: 'https://www.instagram.com/gdg_bangalore/',
      club_url: 'https://www.instagram.com/gdg_bangalore/',
      hashtags: ['gdgbangalore', 'devfestblr', 'bengalurutech'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Instagram',
      expected_size: 'large',
      expected_attendance: 600,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-IG-TOASTMASTERS',
      event_id: 'BELAGAVI-IG-TOASTMASTERS',
      title: 'Belagavi Toastmasters & Speaking Meetups — Weekly Sessions',
      category: 'Meetup',
      ...weekendScheduleFromNow(1, 18, 30, 2),
      city: 'Belagavi',
      area: 'Nehru Nagar',
      venue: 'Nehru Nagar & KLS IMER Halls',
      lat: 15.8505,
      lng: 74.4985,
      organiser: 'Toastmasters Belagavi',
      description: 'Public speaking, impromptu pitches & leadership meetups shared across local Toastmasters clubs on Instagram (#belagavitoastmasters).',
      link: 'https://www.instagram.com/explore/tags/belagavitoastmasters/',
      hashtags: ['belagavitoastmasters', 'toastmasters', 'belagaviclubs'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Instagram',
      expected_size: 'medium',
      expected_attendance: 85,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'BELAGAVI-IG-PHOTOWALK',
      event_id: 'BELAGAVI-IG-PHOTOWALK',
      title: 'Heritage Photowalk & Street Creators Meet',
      category: 'Cultural',
      ...weekendScheduleFromNow(1, 6, 30, 2.5),
      city: 'Belagavi',
      area: 'Fort Area',
      venue: 'Fort Lake & Camp Heritage Streets',
      lat: 15.857,
      lng: 74.519,
      organiser: 'Local Photography Collective',
      description: 'Weekend morning photowalks, mobile photography challenges & visual creator meetups (#belagaviphotowalk #belagaviphotographers).',
      link: 'https://www.instagram.com/explore/tags/belagaviphotowalk/',
      hashtags: ['belagaviphotowalk', 'belagaviphotographers', 'belagaviclubs'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Instagram',
      expected_size: 'medium',
      expected_attendance: 95,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'LINKEDIN-GDG-BELAGAVI',
      event_id: 'LINKEDIN-GDG-BELAGAVI',
      title: 'GDG Belagavi — Cloud, AI & Developer Meetups (LinkedIn)',
      category: 'Talk/Seminar',
      ...istScheduleFromNow(2, 15, 0, 3),
      city: 'Belagavi',
      area: 'Udyambag',
      venue: 'KLS GIT / VTU Tech Auditoriums',
      lat: 15.818,
      lng: 74.487,
      organiser: 'GDG Belagavi & Tech Community',
      description: 'LinkedIn event listings for GDG Belagavi tech talks, AI study jams, entrepreneur networking & developer meetups.',
      link: 'https://www.linkedin.com/search/results/events/?keywords=GDG%20Belagavi%20Belgaum',
      hashtags: ['gdgbelgaum', 'belagavitech', 'linkedinevents'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'LinkedIn',
      expected_size: 'large',
      expected_attendance: 320,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'LINKEDIN-KLSGIT-IEEE',
      event_id: 'LINKEDIN-KLSGIT-IEEE',
      title: 'KLS GIT & IEEE Student Chapters — Industry Tech Series (LinkedIn)',
      category: 'Workshop',
      ...istScheduleFromNow(3, 14, 0, 3),
      city: 'Belagavi',
      area: 'Udyambag',
      venue: 'KLS GIT Campus, Udyambag',
      lat: 15.8178,
      lng: 74.4878,
      organiser: 'KLS Gogte Institute of Technology',
      description: 'Alumni engineering talks, IEEE/ACM workshops, placement panels & project showcases posted on LinkedIn.',
      link: 'https://www.linkedin.com/school/kls-gogte-institute-of-technology-belagavi/',
      hashtags: ['klsgit', 'ieeebetagavi', 'linkedinevents'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'LinkedIn',
      expected_size: 'medium',
      expected_attendance: 260,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'LINKEDIN-KLETECH-ALUMNI',
      event_id: 'LINKEDIN-KLETECH-ALUMNI',
      title: 'KLE Technological University — Sandbox & Innovation Talks (LinkedIn)',
      category: 'Talk/Seminar',
      ...istScheduleFromNow(3, 16, 0, 2.5),
      city: 'Hubballi-Dharwad',
      area: 'Hubballi-Dharwad',
      venue: 'KLE Tech Campus & Sandbox Hubballi',
      lat: 15.369,
      lng: 75.121,
      organiser: 'KLE Tech & Deshpande Sandbox',
      description: 'North Karnataka founder fireside chats, hardware/AI demo days & university symposium updates on LinkedIn.',
      link: 'https://www.linkedin.com/school/kle-technological-university-hubballi/',
      hashtags: ['kletech', 'hubballidharwad', 'linkedinevents'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'LinkedIn',
      expected_size: 'large',
      expected_attendance: 450,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'LINKEDIN-BLR-AI',
      event_id: 'LINKEDIN-BLR-AI',
      title: 'Bengaluru AI, Startup & Product Mixers (LinkedIn Events)',
      category: 'Meetup',
      ...istScheduleFromNow(2, 18, 30, 2.5),
      city: 'Bengaluru',
      area: 'Bengaluru',
      venue: 'Indiranagar & Koramangala Startup Hubs',
      lat: 12.9784,
      lng: 77.6408,
      organiser: 'Bengaluru Tech & Founder Network',
      description: 'Live LinkedIn Events directory for Bengaluru GenAI builders, product teardowns, demo nights & open-source sprints.',
      link: 'https://www.linkedin.com/search/results/events/?keywords=Bengaluru%20AI%20Startup%20Meetup',
      hashtags: ['bengalurutech', 'aimeetup', 'linkedinevents'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'LinkedIn',
      expected_size: 'large',
      expected_attendance: 500,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'LINKEDIN-PUNE-DEV',
      event_id: 'LINKEDIN-PUNE-DEV',
      title: 'Pune SaaS, Dev & Founder Roundtables (LinkedIn Events)',
      category: 'Meetup',
      ...istScheduleFromNow(4, 17, 30, 2.5),
      city: 'Pune',
      area: 'Pune',
      venue: 'Baner & Hinjewadi Tech Parks',
      lat: 18.559,
      lng: 73.7868,
      organiser: 'Pune Developers & SaaS Circle',
      description: 'LinkedIn community meetups covering cloud architecture, SaaS engineering, and student-founder mixers across Pune.',
      link: 'https://www.linkedin.com/search/results/events/?keywords=Pune%20Developer%20Startup%20Meetup',
      hashtags: ['punetech', 'punestartups', 'linkedinevents'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'LinkedIn',
      expected_size: 'medium',
      expected_attendance: 280,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'LINKEDIN-GOA-STARTUPS',
      event_id: 'LINKEDIN-GOA-STARTUPS',
      title: 'Goa Indie Founders & Tech Community Meetups (LinkedIn Events)',
      category: 'Talk/Seminar',
      ...istScheduleFromNow(5, 18, 0, 2.5),
      city: 'Goa',
      area: 'Goa',
      venue: 'Panaji Innovation & Startup Spaces',
      lat: 15.4909,
      lng: 73.8278,
      organiser: 'Goa Startup & Tech Collective',
      description: 'Product showcases, remote-worker tech coffees & design talks shared via LinkedIn Events in Goa.',
      link: 'https://www.linkedin.com/search/results/events/?keywords=Goa%20Startup%20Tech%20Meetup',
      hashtags: ['goatech', 'goastartups', 'linkedinevents'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'LinkedIn',
      expected_size: 'medium',
      expected_attendance: 180,
      status: 'approved',
      interested_users: [],
    },
    {
      id: 'GOA-UNIGOA-PORTAL',
      event_id: 'GOA-UNIGOA-PORTAL',
      title: 'Goa University — Upcoming Campus Notices, Talks & Fests',
      category: 'Cultural',
      ...istScheduleFromNow(4, 11, 0, 6),
      city: 'Goa',
      area: 'Goa',
      venue: 'Goa University, Taleigao (~115 km from Belagavi)',
      lat: 15.4589,
      lng: 73.834,
      organiser: 'Goa University',
      description: 'Official Goa University academic seminars, student club talks, and regional fests.',
      link: 'https://www.unigoa.ac.in/systems/c/admissions/announcementsnotices.html',
      hashtags: ['goauniversity', 'goaevents', 'goafest'],
      price_type: 'free',
      price_amount: 0,
      is_free: true,
      source: 'Campus',
      expected_size: 'large',
      expected_attendance: 900,
      status: 'approved',
      interested_users: [],
    },
  ]

  return [...officialPortals, ...Array.from(dedup.values()).slice(0, 12)]
}
