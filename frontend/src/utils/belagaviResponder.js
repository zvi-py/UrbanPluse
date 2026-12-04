/**
 * belagaviResponder.js
 * Grounded client-side multi-agent responder & live local learning loop
 * for Belagavi UrbanPulse (works both offline/Cloudflare static and alongside FastAPI).
 */
import { dataService } from '../services/dataService.js'
import { API_BASE, hasBackendApi } from '../utils/apiConfig.js'

const TRAINING_KEY = 'up_agent_training_v1'
const TRAFFIC_REPORTS_KEY = 'up_belagavi_traffic_reports_v1'
export const ALL_BELAGAVI_AGENTS = ['traffic', 'events', 'student', 'environment']

function loadTrainingState() {
  try {
    const raw = localStorage.getItem(TRAINING_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') {
        return {
          notes: Array.isArray(parsed.notes) ? parsed.notes : [],
          helpfulCount: Number(parsed.helpfulCount || 0),
          improveCount: Number(parsed.improveCount || 0),
          agentInteractions:
            parsed.agentInteractions && typeof parsed.agentInteractions === 'object' ? parsed.agentInteractions : {},
          topicScores: parsed.topicScores && typeof parsed.topicScores === 'object' ? parsed.topicScores : {},
        }
      }
    }
  } catch {}
  return { notes: [], helpfulCount: 0, improveCount: 0, agentInteractions: {}, topicScores: {} }
}

function saveTrainingState(state) {
  try {
    localStorage.setItem(TRAINING_KEY, JSON.stringify(state))
  } catch {}
}

function extractTokens(text = '') {
  const stop = new Set(['what', 'where', 'when', 'which', 'about', 'there', 'their', 'this', 'that', 'from', 'with', 'have', 'remember', 'note', 'update'])
  return String(text)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !stop.has(w))
    .slice(0, 12)
}

export function teachAgent(agent = 'all', noteText = '') {
  const clean = String(noteText || '').trim()
  if (!clean) return null
  const state = loadTrainingState()
  const entry = {
    id: `note-${Date.now()}`,
    agent,
    note: clean,
    tokens: extractTokens(clean),
    createdAt: new Date().toISOString(),
  }
  state.notes = [entry, ...state.notes].slice(0, 40)
  saveTrainingState(state)
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('up-agent-trained', { detail: { agents: [agent], category: 'teach' } }))
    }
  } catch {}
  return entry
}

export function trainAllAgentsFromActivity({
  category = 'activity',
  query = '',
  note = '',
  targetAgents = ALL_BELAGAVI_AGENTS,
  helpful = true,
} = {}) {
  const agents = Array.isArray(targetAgents) && targetAgents.length > 0 ? targetAgents : ALL_BELAGAVI_AGENTS
  const state = loadTrainingState()
  if (!state.agentInteractions || typeof state.agentInteractions !== 'object') {
    state.agentInteractions = {}
  }
  const tokens = extractTokens(query || note || category)
  const cleanNote = String(note || '').trim()

  for (const ag of agents) {
    state.agentInteractions[ag] = Number(state.agentInteractions[ag] || 0) + 1
    const scores = state.topicScores[ag] || {}
    const delta = helpful ? 0.5 : -0.25
    for (const tok of tokens) {
      scores[tok] = Number(((scores[tok] || 0) + delta).toFixed(2))
    }
    state.topicScores[ag] = scores
  }

  if (cleanNote) {
    const scopeAgent = agents.length >= ALL_BELAGAVI_AGENTS.length ? 'all' : agents[0]
    const entry = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      agent: scopeAgent,
      note: cleanNote,
      tokens: extractTokens(cleanNote),
      createdAt: new Date().toISOString(),
    }
    state.notes = [entry, ...state.notes].slice(0, 40)
  }

  saveTrainingState(state)
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('up-agent-trained', { detail: { agents, category } }))
    }
  } catch {}

  if (hasBackendApi() && typeof fetch !== 'undefined' && API_BASE) {
    for (const ag of agents) {
      fetch(`${API_BASE}/gemini/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent: ag,
          query: String(query || cleanNote || category).slice(0, 200),
          helpful,
          note: ag === agents[0] && cleanNote ? cleanNote : undefined,
        }),
      }).catch(() => {})
    }
  }

  return state
}

export function recordAgentFeedback(agent = 'all', query = '', helpful = true) {
  const state = loadTrainingState()
  if (helpful) state.helpfulCount += 1
  else state.improveCount += 1

  const scores = state.topicScores[agent] || {}
  const delta = helpful ? 1 : -0.5
  for (const tok of extractTokens(query)) {
    scores[tok] = Number(((scores[tok] || 0) + delta).toFixed(2))
  }
  state.topicScores[agent] = scores
  saveTrainingState(state)
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('up-agent-trained', { detail: { agents: [agent], category: 'feedback' } }))
    }
  } catch {}
  return state
}

export function getAgentTrainingStats(agent = 'all') {
  const state = loadTrainingState()
  const agentNotes = state.notes.filter((n) => agent === 'all' || n.agent === agent || n.agent === 'all')
  const interactions = state.agentInteractions || {}
  const interactionCount =
    agent === 'all'
      ? Object.values(interactions).reduce((sum, n) => sum + Number(n || 0), 0)
      : Number(interactions[agent] || 0)
  return {
    notesCount: agentNotes.length,
    helpfulCount: state.helpfulCount,
    improveCount: state.improveCount,
    interactionCount,
  }
}

function matchLearnedNotes(agent, prompt, limit = 2) {
  const state = loadTrainingState()
  const qTokens = new Set(extractTokens(prompt))
  return state.notes
    .filter((n) => agent === 'all' || n.agent === agent || n.agent === 'all')
    .map((n) => {
      const overlap = (n.tokens || []).filter((t) => qTokens.has(t)).length
      return { ...n, overlap }
    })
    .filter((n) => n.overlap > 0 || qTokens.size === 0)
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, limit)
    .map((n) => n.note)
}

export async function callBrowserGeminiOrFallback({ prompt, agent = 'all', apiKey = '', history = [], userName = '', userLocation = null }) {
  const firstName = String(userName || '').trim().split(/\s+/)[0]
  if (apiKey && apiKey.trim()) {
    try {
      const locNote = userLocation?.area ? ` User is currently near ${userLocation.area}, Belagavi — tailor distances and routes accordingly.` : ''
      const systemPrompt = `${getAgentSystemPrompt(agent)}${firstName ? ` Address the user as ${firstName}.` : ''}${locNote} Include clickable markdown links like [Open Belagavi Events](/?tab=events), [Open Belagavi Traffic](/?tab=traffic), [Open Community & Chat](/?tab=student), or [Open Climate & Quiet Spots](/?tab=environment) when suggesting pages.`
      const contents = (history || [])
        .slice(-8)
        .filter((m) => m && m.content)
        .map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: String(m.content) }],
        }))

      if (!contents.length || contents[contents.length - 1].parts[0].text !== prompt) {
        contents.push({ role: 'user', parts: [{ text: prompt }] })
      }

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: { temperature: 0.35, maxOutputTokens: 450 },
          }),
        }
      )

      if (res.ok) {
        const data = await res.json()
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
        if (text) {
          return {
            response: text,
            source: 'google_gemini_direct',
            model: 'gemini-1.5-flash',
            citations: [],
          }
        }
      }
    } catch {
      // Fall through cleanly to live Belagavi synthesis
    }
  }

  const text = synthesizeBelagaviReply(prompt, agent, userName, history, userLocation)
  return {
    response: text,
    source: 'belagavi_learned_synthesis',
    model: 'urbanpulse-belagavi',
    citations: [],
  }
}

function getAgentSystemPrompt(agent) {
  switch (agent) {
    case 'traffic':
      return 'You are Traffic Rover for Belagavi. Be brief and clear about corridors (Khade Bazar, Khanapur Rd, Tilakwadi gates, NH48 Bypass, Club Rd).'
    case 'events':
      return 'You are Gathering Scout for Belagavi. Be concise about upcoming Belagavi fests, hackathons, concerts, and workshops.'
    case 'student':
      return 'You are Scholar Matcher for Belagavi students. Be concise about project teammates, community posts, and friend chats.'
    case 'environment':
      return 'You are Eco Guardian for Belagavi. Be concise about air quality (AQI), weather, and quiet reading spots.'
    default:
      return 'You are UrbanPulse Belagavi assistant. Keep answers short, helpful, and easy to scan.'
  }
}

export function synthesizeBelagaviReply(prompt = '', agent = 'all', userName = '', history = [], userLocation = null) {
  const raw = String(prompt || '').trim()
  const p = raw.toLowerCase()
  const firstName = String(userName || '').trim().split(/\s+/)[0]
  const turnIdx = (history || []).filter((m) => m?.role === 'assistant').length
  const greetings = firstName
    ? [`${firstName}, `, `Here is the live read, ${firstName}: `, `Sure ${firstName} — `]
    : ['', 'Here is the live read: ', 'Update: ']
  const locPrefix = userLocation?.area ? `near your live area (**${userLocation.area}**) ` : ''
  const hiPrefix = `${greetings[turnIdx % greetings.length]}${locPrefix}`
  const domain =
    agent === 'rover'
      ? 'traffic'
      : agent === 'scout'
      ? 'events'
      : agent === 'scholar'
      ? 'student'
      : agent === 'guardian'
      ? 'environment'
      : agent

  // Inline user teaching ("Remember: ...", "Note: ...", "Update: ...", "Learn: ...")
  for (const prefix of ['remember:', 'remember ', 'note:', 'update:', 'learn:']) {
    if (p.startsWith(prefix)) {
      const taught = raw.slice(prefix.length).trim()
      if (taught) {
        teachAgent(domain, taught)
        return `Got it${firstName ? ` ${firstName}` : ''} — saved and learned for future replies:\n\n* **Learned:** ${taught}`
      }
    }
  }

  const learned = matchLearnedNotes(domain, raw)
  const learnedLine = learned.length ? `\n* **Learned Update:** ${learned.join(' | ')}` : ''

  if (domain === 'traffic' || (domain === 'all' && /traffic|khade|khanapur|nh48|college road|route|detour|delay|gate|airport|station|bus|cbt|git|kle|vtu|sgbit/.test(p))) {
    let liveReportLine = ''
    try {
      const rawReports = localStorage.getItem(TRAFFIC_REPORTS_KEY)
      const parsed = rawReports ? JSON.parse(rawReports) : []
      if (Array.isArray(parsed) && parsed.length > 0) {
        const latest = parsed[0]
        liveReportLine = `\n* **Latest User Report:** ${latest.corridorName} (${latest.type}) — ${latest.note}`
      }
    } catch {}

    if (/airport|sambra|ixg/.test(p)) {
      return (
        `${hiPrefix}for **Sambra Airport (IXG)** from central Belagavi:\n\n` +
        '* **Fastest Path:** Take **College Road -> Ashoka Circle -> Bagalkot Rd** (~13 km, 24–30 min).\n' +
        '* **Avoid:** Khade Bazar & Chennamma Circle market pinch during evening rush; loop via Club Rd if starting from Tilakwadi.\n' +
        '* **Live Tracker:** [Open Belagavi Traffic](/?tab=traffic)' +
        liveReportLine +
        learnedLine
      )
    }
    if (/rail|station|gate|tilakwadi|kapileshwar|train/.test(p)) {
      return (
        `${hiPrefix}watching **Tilakwadi 1st/2nd Gate** & **Kapileshwar crossing**:\n\n` +
        '* **Skip Stopped Trains:** Use **Tilakwadi Railway Overbridge (ROB)** or **Kapileshwar ROB** to save 8–12 minutes.\n' +
        '* **Rail Station Road:** Usually clear outside arrival bursts near Station Rd / Camp.\n' +
        '* **Planner:** [Open Belagavi Traffic](/?tab=traffic)' +
        liveReportLine +
        learnedLine
      )
    }
    if (/git|kle|udyambag|khanapur/.test(p)) {
      return (
        `${hiPrefix}heading toward **Udyambag / KLS GIT / KLE Tech**:\n\n` +
        '* **Corridor Load:** Khanapur Rd slows near Udyambag Cross during 9 AM & 5–7 PM college shifts.\n' +
        '* **Faster Bypass:** Hop onto **NH-48 Outer Bypass** or **Tilakwadi 2nd Gate -> Angol Rd**.\n' +
        '* **Live Speeds:** [Open Belagavi Traffic](/?tab=traffic)' +
        liveReportLine +
        learnedLine
      )
    }

    return (
      `${hiPrefix}Belagavi Traffic Update:\n\n` +
      '* **Busy Now:** Khade Bazar (~78% load) and Khanapur Rd Udyambag move slowly.\n' +
      '* **Faster Route:** Take **NH48 Bypass** or **Club Road (Camp)** to skip market signals.\n' +
      '* **Live Map & Detours:** [Open Belagavi Traffic](/?tab=traffic)' +
      liveReportLine +
      learnedLine
    )
  }

  if (domain === 'events' || (domain === 'all' && /event|fest|hack|gathering|concert|workshop|weekend|free|pass/.test(p))) {
    let liveEvents = []
    try {
      liveEvents = dataService.listEvents() || []
    } catch {}
    const wantHack = /hack/.test(p)
    const filtered = liveEvents.filter((e) => {
      if (/free/.test(p) && !e.is_free) return false
      if (wantHack) return String(e.category || '').toLowerCase() === 'hackathon' || /hack/i.test(e.title || '')
      return true
    })
    const pool = filtered.length ? filtered : liveEvents
    const offset = (turnIdx * 2) % Math.max(1, pool.length)
    const topEvents = [...pool.slice(offset), ...pool.slice(0, offset)]
      .slice(0, 3)
      .map((ev) => `* **${ev.title}** — ${ev.venue || ev.area} [View Event Poster](/?tab=events&event=${encodeURIComponent(ev.id || ev.event_id || '')})`)
    const listText = topEvents.length
      ? topEvents.join('\n')
      : '* **Hack Genesis** & **SGBIT Mini-Hackathon** are featured in Belagavi Events.'
    return (
      `${hiPrefix}highlighting ${filtered.length || 'upcoming'} ${wantHack ? 'hackathon ' : /free/.test(p) ? 'free ' : ''}Belagavi events:\n\n` +
      listText +
      '\n* **Explore & RSVP:** [Browse Belagavi Events](/?tab=events)' +
      learnedLine
    )
  }

  if (domain === 'student' || (domain === 'all' && /student|peer|partner|team|ml|ros2|react|python|friend|chat|post|ticket|study/.test(p))) {
    let profiles = []
    let posts = []
    try {
      profiles = dataService.listProfiles() || []
      posts = dataService.listPosts() || []
    } catch {}
    const tokens = extractTokens(raw)
    const matchedProfiles = profiles
      .filter((pr) =>
        tokens.length
          ? tokens.some((t) => `${pr.name} ${pr.college} ${pr.bio || ''}`.toLowerCase().includes(t))
          : true
      )
      .slice(0, 2)
    const peerBullets = matchedProfiles.map(
      (pr) => `* **${pr.name}** (@${pr.username}, ${pr.college || 'Belagavi'})`
    )
    const postBullets = posts.slice(0, 2).map((pt) => `* **${pt.title}** — by @${pt.author_username} (${pt.area || 'Belagavi'})`)
    return (
      `${hiPrefix}connected to **${profiles.length} Belagavi peers** and **${posts.length} live posts**:\n\n` +
      (postBullets.length ? postBullets.join('\n') + '\n' : '') +
      (peerBullets.length ? peerBullets.join('\n') + '\n' : '') +
      '* **Jump In:** [Open Community Posts](/?tab=student) | [Open Chat & Friends](/?tab=student&sub=chat)' +
      learnedLine
    )
  }

  if (domain === 'environment' || (domain === 'all' && /air|aqi|noise|quiet|weather|climate|library|study|park|rain/.test(p))) {
    if (/quiet|library|study|calm|park/.test(p)) {
      return (
        `${hiPrefix}best quiet study & chill spots in Belagavi right now:\n\n` +
        '* **SGBIT Central Library** (Shivabasav Nagar, ~36 dB) and **City Central Library** (Tilakwadi, ~39 dB).\n' +
        '* **Outdoors:** **Camp Woodland / Vaccine Depot Trail** (~42 dB shaded trees) or **Fort Lake** at dusk.\n' +
        '* **Ward Noise Map:** [View 58-Ward Map](/?tab=environment&sub=map)' +
        learnedLine
      )
    }
    return (
      `${hiPrefix}Belagavi Air & Weather overview:\n\n` +
      '* **Live Telemetry:** Check Copernicus CAMS PM2.5/PM10 NAQI, rain showers, and wind speed directly in Climate.\n' +
      '* **Check Live Air & Map:** [Open Climate & Quiet Spots](/?tab=environment) | [View 58-Ward Map](/?tab=environment&sub=map)' +
      learnedLine
    )
  }

  return (
    `${hiPrefix}ask me anything specific about Belagavi — road gates, Airport/Sambra ETA, free fests, live AQI, study libraries, or who is online.\n\n` +
    '* **Shortcuts:** [Traffic](/?tab=traffic) · [Events](/?tab=events) · [Chat & Posts](/?tab=student) · [Climate](/?tab=environment)' +
    learnedLine
  )
}
