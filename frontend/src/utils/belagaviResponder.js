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

export async function callBrowserGeminiOrFallback({ prompt, agent = 'all', apiKey = '', history = [], userName = '' }) {
  const firstName = String(userName || '').trim().split(/\s+/)[0]
  if (apiKey && apiKey.trim()) {
    try {
      const systemPrompt = `${getAgentSystemPrompt(agent)}${firstName ? ` Address the user as ${firstName}.` : ''} Include clickable markdown links like [Open Belagavi Events](/?tab=events), [Open Belagavi Traffic](/?tab=traffic), [Open Community & Chat](/?tab=student), or [Open Climate & Quiet Spots](/?tab=environment) when suggesting pages.`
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

  const text = synthesizeBelagaviReply(prompt, agent, userName)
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

export function synthesizeBelagaviReply(prompt = '', agent = 'all', userName = '') {
  const raw = String(prompt || '').trim()
  const p = raw.toLowerCase()
  const firstName = String(userName || '').trim().split(/\s+/)[0]
  const hiPrefix = firstName ? `Hey **${firstName}** — ` : ''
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

  if (domain === 'traffic' || (domain === 'all' && /traffic|khade|khanapur|nh48|college road|route|detour|delay|gate/.test(p))) {
    let liveReportLine = ''
    try {
      const rawReports = localStorage.getItem(TRAFFIC_REPORTS_KEY)
      const parsed = rawReports ? JSON.parse(rawReports) : []
      if (Array.isArray(parsed) && parsed.length > 0) {
        const latest = parsed[0]
        liveReportLine = `\n* **Latest User Report:** ${latest.corridorName} (${latest.type}) — ${latest.note}`
      }
    } catch {}

    return (
      `${hiPrefix}Belagavi Traffic Update:\n\n` +
      '* **Busy Now:** Khade Bazar (~78% load) and Khanapur Rd Udyambag move slowly.\n' +
      '* **Faster Route:** Take **NH48 Bypass** or **Club Road (Camp)** to skip market signals.\n' +
      '* **Live Map & Detours:** [Open Belagavi Traffic](/?tab=traffic)' +
      liveReportLine +
      learnedLine
    )
  }

  if (domain === 'events' || (domain === 'all' && /event|fest|hack|gathering|concert|workshop|weekend/.test(p))) {
    let liveEvents = []
    try {
      liveEvents = dataService.listEvents() || []
    } catch {}
    const topEvents = liveEvents.slice(0, 3).map((ev) => `* **${ev.title}** — ${ev.venue || ev.area} (${ev.source})`)
    const listText = topEvents.length
      ? topEvents.join('\n')
      : '* **KLE Tech Fest** & **SGBIT HackFest** are featured in Belagavi Events.'
    return (
      `${hiPrefix}showing ${liveEvents.length || 'upcoming'} Belagavi events:\n\n` +
      listText +
      '\n* **Explore & RSVP:** [Browse Belagavi Events](/?tab=events)' +
      learnedLine
    )
  }

  if (domain === 'student' || (domain === 'all' && /student|peer|partner|team|ml|ros2|react|python|friend|chat|post/.test(p))) {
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
          ? tokens.some((t) => `${pr.name} ${pr.college} ${(pr.skills || []).join(' ')}`.toLowerCase().includes(t))
          : true
      )
      .slice(0, 2)
    const peerBullets = matchedProfiles.map(
      (pr) => `* **${pr.name}** (@${pr.username}, ${pr.college}) — ${(pr.skills || []).slice(0, 3).join(', ')}`
    )
    return (
      `${hiPrefix}connected to ${profiles.length} Belagavi peers and ${posts.length} community posts:\n\n` +
      (peerBullets.length ? peerBullets.join('\n') + '\n' : '') +
      '* **Jump In:** [Open Community Posts](/?tab=student) | [Open Chat & Friends](/?tab=student&sub=chat)' +
      learnedLine
    )
  }

  if (domain === 'environment' || (domain === 'all' && /air|aqi|noise|quiet|weather|climate|library|study/.test(p))) {
    return (
      `${hiPrefix}Belagavi Air & Quiet Spots:\n\n` +
      '* **Quiet Study Spots:** SGBIT Central Library (36 dB), City Central Library (39 dB), and KLE Tech Reading Hall (41 dB).\n' +
      '* **Check Live Air & Map:** [Open Climate & Quiet Spots](/?tab=environment) | [View 58-Ward Map](/?tab=environment&sub=map)' +
      learnedLine
    )
  }

  return (
    `${hiPrefix}quick Belagavi Summary:\n\n` +
    '* **Traffic:** [Open Belagavi Traffic](/?tab=traffic) for live corridors and detours.\n' +
    '* **Events & Community:** [Browse Belagavi Events](/?tab=events) | [Open Community & Chat](/?tab=student)\n' +
    '* **Climate:** [Open Climate & Quiet Spots](/?tab=environment) for live AQI & quiet rooms.' +
    learnedLine
  )
}
