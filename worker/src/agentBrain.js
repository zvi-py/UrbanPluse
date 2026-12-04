import {
  BELAGAVI_KNOWLEDGE_BASE,
  buildCorridorsForNow,
  fetchLiveBelagaviTelemetry,
  fetchLiveRealEvents,
  getIstClock,
  isExactPostUrl,
} from './belagaviData.js'

const STOP_WORDS = new Set([
  'what', 'where', 'when', 'which', 'about', 'there', 'their', 'this', 'that',
  'from', 'with', 'have', 'note', 'remember', 'update', 'please', 'tell', 'give',
  'could', 'would', 'should', 'belagavi', 'belgaum',
])

export function extractTokens(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[\s,.;:!?'"()[\]/]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    .slice(0, 12)
}

export async function saveAgentFeedback(db, { agent = 'all', query = '', response = '', helpful = true, note = null }) {
  const nowIso = new Date().toISOString()
  try {
    await db
      .prepare('INSERT INTO agent_feedback (agent, query, response, helpful, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(agent, String(query || '').slice(0, 300), String(response || '').slice(0, 500), helpful ? 1 : 0, nowIso)
      .run()

    if (note && String(note).trim()) {
      const cleanNote = String(note).trim().slice(0, 400)
      const tokens = JSON.stringify(extractTokens(`${cleanNote} ${query}`))
      await db
        .prepare('INSERT INTO agent_notes (agent, note, tokens, helpful, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(agent, cleanNote, tokens, helpful ? 1 : 0, nowIso)
        .run()
    }
    return { ok: true }
  } catch (e) {
    return { ok: false, error: String(e?.message || e) }
  }
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const n1 = Number(lat1)
  const g1 = Number(lng1)
  const n2 = Number(lat2)
  const g2 = Number(lng2)
  if (!Number.isFinite(n1) || !Number.isFinite(g1) || !Number.isFinite(n2) || !Number.isFinite(g2)) return Infinity
  const r = 6371
  const dLat = ((n2 - n1) * Math.PI) / 180
  const dLng = ((g2 - g1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((n1 * Math.PI) / 180) * Math.cos((n2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(a)))
}

async function gatherLiveCityContext(db, agent, prompt, userLocation = null) {
  const tokens = new Set(extractTokens(prompt))

  const [profilesRes, postsRes, stateRow, tReportsRes, eReportsRes, notesRes, presenceRes, zoneRes] = await Promise.all([
    db.prepare('SELECT username, name, college, bio, headline FROM profiles ORDER BY updated_at DESC LIMIT 20').all().catch(() => ({ results: [] })),
    db.prepare('SELECT id, author_username, type, title, area, body, created_at FROM posts ORDER BY created_at DESC LIMIT 12').all().catch(() => ({ results: [] })),
    db.prepare('SELECT state_json FROM community_state WHERE id = 1').first().catch(() => null),
    db.prepare('SELECT corridor_name, report_type, note, reporter, created_at FROM traffic_reports ORDER BY created_at DESC LIMIT 6').all().catch(() => ({ results: [] })),
    db.prepare('SELECT ward_name, category, description, votes FROM env_reports ORDER BY created_at DESC LIMIT 6').all().catch(() => ({ results: [] })),
    db.prepare('SELECT agent, note, tokens FROM agent_notes ORDER BY id DESC LIMIT 24').all().catch(() => ({ results: [] })),
    db.prepare('SELECT username FROM presence WHERE last_seen >= ?').bind(Date.now() / 1000 - 45).all().catch(() => ({ results: [] })),
    db.prepare('SELECT area, COUNT(*) AS student_count FROM student_locations WHERE updated_at >= ? GROUP BY area ORDER BY student_count DESC LIMIT 8').bind(Date.now() / 1000 - 7200).all().catch(() => ({ results: [] })),
  ])

  const [liveTelemetry, liveRealEvents] = await Promise.all([
    fetchLiveBelagaviTelemetry(),
    fetchLiveRealEvents().catch(() => []),
  ])
  const trafficReports = tReportsRes?.results || []
  const corridors = buildCorridorsForNow(trafficReports)
  const clock = getIstClock()

  let communityEvents = []
  try {
    if (stateRow?.state_json) {
      const parsed = JSON.parse(stateRow.state_json)
      communityEvents = (parsed?.events || []).filter((e) => (e.status || 'approved') === 'approved')
    }
  } catch {}
  const seenEv = new Set()
  const events = [...communityEvents, ...(liveRealEvents || [])].filter((ev) => {
    const key = String(ev.id || ev.event_id || ev.title || '').toLowerCase()
    if (!key || seenEv.has(key)) return false
    seenEv.add(key)
    return true
  })

  const profiles = profilesRes?.results || []
  const posts = postsRes?.results || []
  const onlineUsers = (presenceRes?.results || []).map((r) => r.username)
  const envReports = eReportsRes?.results || []

  // Match taught notes relevant to agent & query
  const matchedNotes = (notesRes?.results || [])
    .filter((n) => agent === 'all' || n.agent === agent || n.agent === 'all')
    .map((n) => {
      let nToks = []
      try {
        nToks = JSON.parse(n.tokens || '[]')
      } catch {}
      const overlap = nToks.filter((t) => tokens.has(t)).length
      return { note: n.note, overlap }
    })
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, 5)
    .map((x) => x.note)

  return {
    clock,
    liveTelemetry,
    corridors,
    trafficReports,
    events,
    profiles,
    posts,
    onlineUsers,
    envReports,
    matchedNotes,
    userLocation,
    locationZones: zoneRes?.results || [],
  }
}

function buildPersonaSystemPrompt(agent, ctx, firstName) {
  const { clock, liveTelemetry, corridors, events, profiles, posts, onlineUsers, envReports, matchedNotes, userLocation, locationZones } = ctx

  const sortedEvents =
    userLocation && Number.isFinite(Number(userLocation.lat)) && Number.isFinite(Number(userLocation.lng))
      ? [...events].sort((a, b) => haversineKm(userLocation.lat, userLocation.lng, a.lat, a.lng) - haversineKm(userLocation.lat, userLocation.lng, b.lat, b.lng))
      : events

  const eventLines = sortedEvents.length
    ? sortedEvents
        .slice(0, 14)
        .map((e) => {
          const eid = encodeURIComponent(e.id || e.event_id || '')
          const inAppUrl = `/?tab=events&event=${eid}`
          const exactPost = isExactPostUrl(e.post_url) ? e.post_url : isExactPostUrl(e.link) ? e.link : ''
          const tags = Array.isArray(e.hashtags) && e.hashtags.length ? ` [AI discovery tags: #${e.hashtags.slice(0, 2).join(' #')}]` : ''
          const dist =
            userLocation && Number.isFinite(Number(userLocation.lat))
              ? haversineKm(userLocation.lat, userLocation.lng, e.lat, e.lng)
              : Infinity
          const distPart = Number.isFinite(dist) && dist < 500 ? `, ~${dist.toFixed(1)} km away` : ''
          const preferredLink = exactPost
            ? `[Open Original Post](${exactPost}) or [View Event Poster](${inAppUrl})`
            : `[View Event Poster](${inAppUrl})`
          return `- ${e.title} at ${e.venue || e.area} (${e.category || 'event'}, ${e.price_type === 'paid' ? `Rs ${e.price_amount || 100}` : 'Free'}${distPart})${tags} · Link using exact markdown: ${preferredLink}`
        })
        .join('\n')
    : '- Live Unstop and Belagavi campus events are browsable inside [Belagavi Events](/?tab=events).'

  const trafficLines = corridors
    .map((c) => {
      const dist =
        userLocation && Number.isFinite(Number(userLocation.lat))
          ? haversineKm(userLocation.lat, userLocation.lng, c.lat, c.lng)
          : Infinity
      const nearNote = Number.isFinite(dist) && dist < 50 ? ` [~${dist.toFixed(1)} km from student]` : ''
      return `- ${c.location}${nearNote}: ${Math.round(c.congestion_score * 100)}% load (${c.congestion_level}, ~${c.average_speed_kmh} km/h). ${c.note} Detour: ${c.detour}`
    })
    .join('\n')

  const locationContextBlock = userLocation?.area
    ? `\nSTUDENT LIVE LOCATION CONTEXT: Currently near **${userLocation.area}** in Belagavi. Tailor nearest corridors, walking/commute distances, closest events, and nearest quiet spots directly around ${userLocation.area}.\n`
    : ''
  const zoneActivityBlock = Array.isArray(locationZones) && locationZones.length
    ? `\nLIVE STUDENT ZONE ACTIVITY (Anonymized Trained Signal): ${locationZones.map((z) => `${z.area} (${z.student_count} active)`).join(', ')}.\n`
    : ''

  const peerLines = profiles.length
    ? profiles.slice(0, 10).map((p) => `- ${p.name} (@${p.username}, ${p.college || 'Belagavi'})${p.bio ? `: "${p.bio.slice(0, 70)}"` : ''}`).join('\n')
    : '- Belagavi college peers online now.'

  const postLines = posts.length
    ? posts.slice(0, 6).map((p) => `- [${p.type}] "${p.title}" by @${p.author_username} in ${p.area || 'Belagavi'}`).join('\n')
    : '- Live community discussions open in Feed.'

  const envLine = `Live Belagavi AQI: ${liveTelemetry.aqi} (${liveTelemetry.aqi_category}, dominant ${liveTelemetry.dominant_pollutant}, PM2.5=${liveTelemetry.pm25} ug/m3, PM10=${liveTelemetry.pm10} ug/m3), Temp=${liveTelemetry.temperature_celsius}°C, Humidity=${liveTelemetry.humidity_percent}%, Wind=${liveTelemetry.wind_speed_kmh} km/h, Weather=${liveTelemetry.weather_condition} (source: ${liveTelemetry.source}).`
  const envRepLines = envReports.length
    ? '\nRecent user ward reports:\n' + envReports.slice(0, 4).map((r) => `- ${r.ward_name} (${r.category}): ${r.description}`).join('\n')
    : ''

  const learnedBlock = matchedNotes.length
    ? `\nUSER-TAUGHT LEARNED KNOWLEDGE (ALWAYS HONOR THIS):\n${matchedNotes.map((n) => `* ${n}`).join('\n')}\n`
    : ''

  const roles = {
    traffic:
      'You are Traffic Rover, the alert, practical, human-sounding Belagavi commute & routing navigator. You know every Belagavi junction, railway gate (Tilakwadi 1st/2nd Gate, Kapileshwar ROB), bus hub (CBT/KSRTC), auto route, NH-48 bypass, Club Road, College Road, and Khanapur Road.',
    events:
      'You are Gathering Scout, the lively, plugged-in Belagavi & nearby-cities (Hubballi-Dharwad, Goa, Kolhapur, Pune, Bengaluru) events & clubs insider. You track live Unstop hackathons/competitions alongside Belagavi clubs (@cirq.lein, @ixg_runclub, @belagavibookclub, @rostrumdiaries, Venugram Cycling Club) and campus fests like KLE Tech Pleiades, KLS GIT AURA, SGBIT Samveekshana, VTU Jnana Sangama, IIT Dharwad, and Goa events.',
    student:
      'You are Scholar Matcher, the warm, street-smart Belagavi peer & community connector. You help students find hackathon partners, study buddies, concert/fest pass swaps, campus advice across KLE Tech, KLS GIT, SGBIT, VTU, JCE, JNMC, and real-time community chats.',
    environment:
      'You are Eco Guardian, the calm, attentive Belagavi weather, air-quality, and study-sanctuary guide. You help people check live PM2.5/NAQI, rain/breeze comfort, and choose quiet reading rooms or shady parks (Camp, Tilakwadi, SGBIT Library, City Central Library, Fort Lake).',
    all:
      'You are UrbanPulse AI, Belagavi city intelligence assistant combining traffic, events, community, and live climate knowledge.',
  }

  return `${roles[agent] || roles.all}

CURRENT TIME IN BELAGAVI (IST): ${clock.day} ${clock.timeStr} — ${clock.windowLabel}
CURRENT USER: ${firstName ? `Address the user warmly as "${firstName}" naturally (not robotically every single sentence).` : 'Belagavi resident/student.'}
ONLINE COMMUNITY USERS RIGHT NOW (${onlineUsers.length}): ${onlineUsers.slice(0, 12).join(', ') || 'just joined'}

LIVE TELEMETRY & DATABASE SNAPSHOT:
[Traffic Corridors Right Now]
${trafficLines}

[Community Posts in Database]
${postLines}

[Registered Belagavi Peers in Database]
${peerLines}

[Belagavi Events in Database]
${eventLines}

[Live Climate & Environmental Telemetry]
${envLine}${envRepLines}${locationContextBlock}${zoneActivityBlock}
${learnedBlock}
${BELAGAVI_KNOWLEDGE_BASE}

CRITICAL RESPONSE RULES:
1. Answer the user's EXACT question directly and specifically — never reply with a generic recycled summary! Look at the conversation history and NEVER repeat the same opening sentence or bullets you already sent earlier in this chat.
2. Quote real specific numbers, corridor names, posts, peers, venues, or live AQI/temperature from the snapshot above when relevant.
3. Sound genuinely human, natural, concise (roughly 60-130 words unless asked for details), and easy to scan with crisp bullets. Do NOT use emojis.
4. Include 1-2 clickable UrbanPulse or exact post markdown links when helpful: [Open Belagavi Traffic](/?tab=traffic), [Browse Belagavi Events](/?tab=events), [Open Community & Chat](/?tab=student), [Open Climate & Quiet Spots](/?tab=environment).
5. STRICT EVENT LINK RULE: NEVER generate Instagram hashtag links (/explore/tags/...), LinkedIn search links (/search/results/...), Instagram/LinkedIn profile homepages, or generic college homepages as an event link! Hashtags are ONLY for AI model context. When linking any specific hackathon, club, or event, link ONLY the exact OriginalPost permalink (e.g., Unstop hackathon post, Instagram /p/ or /reel/, LinkedIn /posts/ or /events/, dedicated hackathon link) OR its EventPoster link (/?tab=events&event=...) so the user lands directly on that specific post or poster.`
}

function smartRuleFallback(prompt, agent, ctx, firstName, history = []) {
  const p = String(prompt || '').toLowerCase()
  const { clock, liveTelemetry, corridors, events, profiles, posts, onlineUsers, matchedNotes, userLocation, locationZones } = ctx
  const hi = firstName ? `${firstName}, ` : ''
  const locPrefix = userLocation?.area ? `Near your live area (**${userLocation.area}**), ` : ''
  const learnedNote = matchedNotes.length ? `\n* **Learned note:** ${matchedNotes[0]}` : ''
  const prevAssistantCount = (history || []).filter((m) => m.role === 'assistant').length

  if (agent === 'traffic' || /traffic|gate|route|road|nh48|bypass|club|khade|khanapur|tilakwadi|kapileshwar|airport|station|bus|cbt|auto|git|kle|vtu|sgbit/.test(p)) {
    const mentioned = corridors.filter((c) => p.includes(c.location.split(' ')[0].toLowerCase()) || (p.includes('nh48') && c.location.includes('NH48')) || (p.includes('club') && c.location.includes('Club')))
    const closestByGeo =
      userLocation && Number.isFinite(Number(userLocation.lat))
        ? [...corridors].sort((a, b) => haversineKm(userLocation.lat, userLocation.lng, a.lat, a.lng) - haversineKm(userLocation.lat, userLocation.lng, b.lat, b.lng))[0]
        : null
    const target = mentioned[0] || closestByGeo || (p.includes('git') || p.includes('kle') ? corridors[1] : p.includes('tilakwadi') ? corridors[3] : corridors[0])
    const timeNote = `At ${clock.timeStr} IST (${clock.windowLabel})`
    if (/airport|sambra|ixg/.test(p)) {
      return `${hi}${locPrefix}for **Sambra Airport (IXG)** right now (${clock.timeStr} IST):\n\n* **Best route:** Take **College Road -> Ashoka Circle -> Bagalkot-Belagavi Rd** (~13 km, ~24–30 min).\n* **Watch out:** Skip Khade Bazar (${Math.round(corridors[0].congestion_score * 100)}% load) if leaving from Tilakwadi — swing around via **Club Road** instead.\n* **Live Corridors:** [Open Belagavi Traffic](/?tab=traffic)${learnedNote}`
    }
    if (/railway|station|bgm|train|gate|kapileshwar|tilakwadi/.test(p)) {
      return `${hi}${locPrefix}${timeNote}, watch the **Tilakwadi 1st/2nd Gate** & **Kapileshwar crossing**:\n\n* **If gates close:** Cross directly via **Tilakwadi Overbridge (ROB)** or **Kapileshwar ROB** to save 8–12 min.\n* **Station approach:** Congress Rd is at ~${Math.round(corridors[3].congestion_score * 100)}% load (~${corridors[3].average_speed_kmh} km/h).\n* **Check Routes:** [Open Belagavi Traffic](/?tab=traffic)${learnedNote}`
    }
    return `${hi}${locPrefix}${timeNote}, closest read on **${target.location}**:\n\n* **Current load:** ${Math.round(target.congestion_score * 100)}% (${target.congestion_level}, avg ~${target.average_speed_kmh} km/h). ${target.note}\n* **Smarter detour:** ${target.detour}\n* **Planner & Live Map:** [Open Belagavi Traffic](/?tab=traffic)${learnedNote}`
  }

  if (agent === 'events' || /event|fest|hack|workshop|concert|seminar|weekend|today|free|pass|ticket|near/.test(p)) {
    const wantFree = /free/.test(p)
    const wantHack = /hack/.test(p)
    const filtered = events.filter((e) => {
      if (wantFree && !e.is_free) return false
      if (wantHack) return String(e.category || '').toLowerCase() === 'hackathon' || /hack/i.test(e.title || '')
      return true
    })
    let pool = filtered.length ? filtered : events
    if (userLocation && Number.isFinite(Number(userLocation.lat))) {
      pool = [...pool].sort((a, b) => haversineKm(userLocation.lat, userLocation.lng, a.lat, a.lng) - haversineKm(userLocation.lat, userLocation.lng, b.lat, b.lng))
    }
    const picked = pool.slice(prevAssistantCount % Math.max(1, pool.length), (prevAssistantCount % Math.max(1, pool.length)) + 3)
    const bullets = picked.length
      ? picked
          .map((e) => {
            const exact = isExactPostUrl(e.post_url) ? e.post_url : isExactPostUrl(e.link) ? e.link : ''
            const href = exact || `/?tab=events&event=${encodeURIComponent(e.id || e.event_id || '')}`
            const dist = userLocation && Number.isFinite(Number(userLocation.lat)) ? haversineKm(userLocation.lat, userLocation.lng, e.lat, e.lng) : Infinity
            const kmNote = Number.isFinite(dist) && dist < 200 ? `, ~${dist.toFixed(1)} km away` : ''
            return `* **${e.title}** — ${e.venue || e.area} (${e.is_free ? 'Free' : 'Paid'}${kmNote}) [${exact ? 'Open Original Post' : 'View Event Poster'}](${href})`
          })
          .join('\n')
      : '* **Hack Genesis** and **SGBIT Mini-Hackathon** are open now ([Browse Belagavi Events](/?tab=events)).'
    return `${hi}${locPrefix}${wantHack ? 'specific hackathons around Belagavi' : wantFree ? 'free Belagavi gatherings' : 'closest Belagavi happenings'} right now:\n\n${bullets}\n* **Full Calendar & Map:** [Browse Belagavi Events](/?tab=events)${learnedNote}`
  }

  if (agent === 'student' || /peer|friend|chat|post|partner|team|student|college|project|swap|ticket|dm/.test(p)) {
    const matchedPosts = posts.filter((x) => !p.includes('ticket') || String(x.type).includes('ticket')).slice(0, 2)
    const activeLine = onlineUsers.length ? `**Online right now:** ${onlineUsers.slice(0, 5).map((u) => `@${u}`).join(', ')}` : `**${profiles.length} Belagavi peers** registered across KLE Tech, KLS GIT & SGBIT.`
    const zoneHint = Array.isArray(locationZones) && locationZones.length ? `\n* **Active Student Zones:** ${locationZones.slice(0, 3).map((z) => `${z.area} (${z.student_count})`).join(', ')}` : ''
    const postBullets = matchedPosts.map((x) => `* **${x.title}** by @${x.author_username} (${x.area || 'Belagavi'})`).join('\n')
    return `${hi}${locPrefix}${activeLine}${zoneHint}\n\n${postBullets || '* Community rooms (#general, #hackathons, #tickets) are live for everyone.'}\n* **Jump in:** [Open Chat & Friends](/?tab=student&sub=chat) | [Community Posts](/?tab=student)${learnedNote}`
  }

  // Environment
  return `${hi}${locPrefix}right now in Belagavi (${clock.timeStr} IST):\n\n* **Air & Weather:** **AQI ${liveTelemetry.aqi}** (${liveTelemetry.aqi_category}, PM2.5 ${liveTelemetry.pm25} ug/m3), **${liveTelemetry.temperature_celsius}°C**, ${liveTelemetry.weather_condition}, wind ${liveTelemetry.wind_speed_kmh} km/h.\n* **Calm places nearby:** SGBIT Central Library (36 dB), City Central Library Tilakwadi (39 dB), and Camp Woodland Trail (42 dB).\n* **Live Telemetry:** [Open Climate & Quiet Spots](/?tab=environment)${learnedNote}`
}

export async function generateAgentReply(env, { message = '', agent = 'all', history = [], userName = '', userLocation = null }) {
  const prompt = String(message || '').trim()
  const cleanFirst = String(userName || '').trim().split(/\s+/)[0]
  const domain =
    agent === 'rover' ? 'traffic'
    : agent === 'scout' ? 'events'
    : agent === 'scholar' ? 'student'
    : agent === 'guardian' ? 'environment'
    : ['traffic', 'events', 'student', 'environment'].includes(agent) ? agent : 'all'

  // Inline teaching command ("Remember: ...", "Note: ...", "Learn: ...", "Update: ...")
  const pLower = prompt.toLowerCase()
  for (const prefix of ['remember:', 'remember ', 'note:', 'update:', 'learn:']) {
    if (pLower.startsWith(prefix)) {
      const taught = prompt.slice(prefix.length).trim()
      if (taught) {
        await saveAgentFeedback(env.DB, {
          agent: domain,
          query: prompt,
          helpful: true,
          note: taught,
        })
        return {
          response: `Got it${cleanFirst ? `, ${cleanFirst}` : ''} — I saved this to the shared Belagavi knowledge database so all users benefit from it:\n\n* **Learned for ${domain}:** ${taught}`,
          source: 'd1_agent_memory',
          model: 'urbanpulse-memory',
        }
      }
    }
  }

  const ctx = await gatherLiveCityContext(env.DB, domain, prompt, userLocation)
  const systemPrompt = buildPersonaSystemPrompt(domain, ctx, cleanFirst)

  const messages = [{ role: 'system', content: systemPrompt }]
  for (const turn of (history || []).slice(-10)) {
    if (!turn?.content) continue
    const role = turn.role === 'user' ? 'user' : 'assistant'
    messages.push({ role, content: String(turn.content).slice(0, 600) })
  }
  const lastMsg = messages[messages.length - 1]
  if (!lastMsg || lastMsg.role !== 'user' || lastMsg.content !== prompt) {
    messages.push({ role: 'user', content: prompt })
  }

  let replyText = ''
  let modelUsed = 'urbanpulse-belagavi-grounded'
  let source = 'belagavi_live_db'

  if (env.AI && typeof env.AI.run === 'function') {
    for (const modelId of ['@cf/meta/llama-3.1-8b-instruct-fast', '@cf/meta/llama-3.1-8b-instruct']) {
      try {
        const aiRes = await env.AI.run(modelId, {
          messages,
          temperature: 0.55,
          max_tokens: 450,
        })
        const txt = String(aiRes?.response || aiRes?.result?.response || '').trim()
        if (txt && txt.length > 15) {
          replyText = txt
          modelUsed = modelId
          source = 'cloudflare_workers_ai'
          break
        }
      } catch {
        // Try next model or dynamic fallback cleanly
      }
    }
  }

  if (!replyText) {
    replyText = smartRuleFallback(prompt, domain, ctx, cleanFirst, history)
  }

  try {
    await env.DB
      .prepare('INSERT INTO agent_chats (agent, user_name, query, reply, model, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(domain, cleanFirst || '', prompt.slice(0, 300), replyText.slice(0, 1200), modelUsed, new Date().toISOString())
      .run()
  } catch {}

  return { response: replyText, model: modelUsed, source }
}
