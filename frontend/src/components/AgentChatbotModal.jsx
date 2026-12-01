import React, { useState, useEffect, useRef } from 'react'
import { X, Send, Key, Bot, User, Navigation, Calendar, Users, Activity, Sparkles, RefreshCw } from 'lucide-react'
import AgentMascot from './AgentMascot.jsx'
import { callBrowserGeminiOrFallback } from '../utils/belagaviResponder.js'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

const AGENT_CONFIGS = {
  traffic: {
    id: 'traffic',
    name: 'Traffic Rover',
    title: 'Transit Intelligence Companion',
    domain: 'Belagavi Arterial Corridors & Commuter Rerouting',
    tag: 'WINE · #930400',
    accentColor: '#930400',
    accentBg: '#FFF0F0',
    accentBorder: 'rgba(147, 4, 0, 0.25)',
    icon: Navigation,
    pose: 'alert',
    welcome: `👋 **Hey there! I'm your Belagavi Transit Rover.**

I monitor live vehicular telemetry across 12 arterial corridors in Belagavi, including the **Market Area (Khade Bazar)** accident bottleneck, **Khanapur Road** slow flow, and **College Road** lane work.

*Ask me anything about routes, commute times, or traffic detours across Belagavi!*`,
    suggestions: [
      { label: '🚦 Khade Bazar accident delay & detour', prompt: 'What is the current delay at Market Area Khade Bazar and what is the best detour?' },
      { label: '🚗 Fastest route to KLS GIT campus', prompt: 'What is the fastest route from Tilakwadi to KLS GIT campus right now?' },
      { label: '🛣️ Is NH48 Bypass free-flowing?', prompt: 'Is the NH48 Bypass corridor clear for campus commuters?' },
      { label: '⚠️ Roadwork status on College Road', prompt: 'Are there active roadworks on College Road near BIMS?' },
    ],
  },
  events: {
    id: 'events',
    name: 'Gathering Scout',
    title: 'Civic & Campus Event Companion',
    domain: '26+ Campus Hackathons, Fests & Meetups',
    tag: 'STRAWBERRY · #F9D1D9',
    accentColor: '#9A243F',
    accentBg: '#FFF0F3',
    accentBorder: 'rgba(154, 36, 63, 0.25)',
    icon: Calendar,
    pose: 'wave',
    welcome: `🎉 **Hello! I'm your Gathering Scout.**

I track 26+ verified campus fests, tech symposiums, and cultural gatherings across **KLE Technological University**, **KLS GIT**, **VTU Jnana Sangama**, and Nehru Nagar Ground.

*Ask me what is happening this weekend, where students are gathering, or how to register!*`,
    suggestions: [
      { label: '🏛️ Weekend gatherings in Belagavi', prompt: 'What are the top gatherings and campus events happening in Belagavi this weekend?' },
      { label: '💻 Tell me about HackGIT 2026', prompt: 'Tell me details about HackGIT and upcoming collegiate hackathons in Belagavi.' },
      { label: '🍲 Nehru Nagar Food Festival details', prompt: 'Where and when is the Belagavi Food & Culture Festival taking place?' },
      { label: '➕ How do I host a campus event?', prompt: 'How can students submit or host a new campus gathering on UrbanPulse?' },
    ],
  },
  student: {
    id: 'student',
    name: 'Scholar Matcher',
    title: 'Collegiate Peer Network Companion',
    domain: '118 Engineering Scholars & Study Guilds',
    tag: 'HEAVENLY · #95BAEB',
    accentColor: '#265B9A',
    accentBg: '#F0F6FF',
    accentBorder: 'rgba(38, 91, 154, 0.25)',
    icon: Users,
    pose: 'curious',
    welcome: `🎓 **Hi! I'm your Scholar Matcher.**

I connect 118 verified engineering scholars across **KLS GIT**, **KLE Tech**, **VTU**, and **Maratha Mandal** for study circles, hackathon teams, and skill matching in **Machine Learning**, **ROS2**, and **Full-Stack**.

*Looking for project partners, peer study rooms, or college guild contacts? Just ask me!*`,
    suggestions: [
      { label: '🤝 Find Machine Learning study partner', prompt: 'Connect me with students working on Machine Learning or PyTorch in Belagavi colleges.' },
      { label: '💻 Connect with React/Python developers', prompt: 'Which student leads are building full-stack applications with React and Python?' },
      { label: '🏫 Active robotics guilds at KLE & GIT', prompt: 'What active student clubs or robotics guilds are open for new members?' },
      { label: '👥 How does peer skill matching work?', prompt: 'How does UrbanPulse match students across Belagavi engineering colleges?' },
    ],
  },
  environment: {
    id: 'environment',
    name: 'Eco Guardian',
    title: 'Campus Climate & Quiet Study Companion',
    domain: 'Air Quality, Acoustic Noise & Quiet Study Havens',
    tag: 'MATCHA · #838F58',
    accentColor: '#5D673B',
    accentBg: '#F5F7ED',
    accentBorder: 'rgba(93, 103, 59, 0.25)',
    icon: Activity,
    pose: 'sleep',
    welcome: `🌿 **Greetings! I'm Eco Guardian, your Campus Climate & Study Haven companion.**

I monitor real-time air quality (AQI), acoustic noise levels (dB), and weather across Belagavi campuses, libraries, and student study havens.

*Ask me about quiet library study zones, campus weather, or outdoor green spots!*`,
    suggestions: [
      { label: '🤫 Quietest study zones in Belagavi', prompt: 'Which campus libraries and quiet zones in Belagavi have the lowest ambient noise levels for focused studying?' },
      { label: '🍃 What is the air quality around campus today?', prompt: 'What is the current average air quality index (AQI) around Belagavi colleges and is it healthy?' },
      { label: '🌡️ Belagavi student weather & temperature', prompt: 'What is the current temperature, weather, and forecast for Belagavi students today?' },
      { label: '📚 Central Library & Camp reading spots', prompt: 'What are the acoustic noise levels and conditions at the Central Library and Camp study spots?' },
    ],
  },
}

function formatMessageContent(text) {
  if (!text) return ''
  const lines = text.split('\n')
  return lines.map((line, lIdx) => {
    const trimmed = line.trim()
    const isBullet = trimmed.startsWith('* ') || trimmed.startsWith('- ')
    const contentToParse = isBullet ? trimmed.slice(2) : line

    const segments = contentToParse.split(/(\*\*.*?\*\*|\*.*?\*)/g)
    const formatted = segments.map((seg, sIdx) => {
      if (seg.startsWith('**') && seg.endsWith('**')) {
        return <strong key={sIdx} style={{ fontWeight: 700 }}>{seg.slice(2, -2)}</strong>
      }
      if (seg.startsWith('*') && seg.endsWith('*')) {
        return <em key={sIdx}>{seg.slice(1, -1)}</em>
      }
      return seg
    })

    if (isBullet) {
      return (
        <div key={lIdx} style={{ display: 'flex', alignItems: 'baseline', gap: '6px', margin: '2px 0' }}>
          <span style={{ fontSize: '12px', opacity: 0.6 }}>•</span>
          <span>{formatted}</span>
        </div>
      )
    }

    return (
      <div key={lIdx} style={{ minHeight: line === '' ? '8px' : 'auto' }}>
        {formatted}
      </div>
    )
  })
}

export default function AgentChatbotModal({
  agent = 'traffic',
  isOpen = false,
  onClose,
  onSelectAgent,
}) {
  const currentKey = agent || 'traffic'
  const currentConfig = AGENT_CONFIGS[currentKey] || AGENT_CONFIGS.traffic

  // Messages state grouped by agent
  const [messagesByAgent, setMessagesByAgent] = useState({
    traffic: [{ role: 'assistant', content: AGENT_CONFIGS.traffic.welcome, citations: ['Traffic Intelligence'] }],
    events: [{ role: 'assistant', content: AGENT_CONFIGS.events.welcome, citations: ['Event Intelligence'] }],
    student: [{ role: 'assistant', content: AGENT_CONFIGS.student.welcome, citations: ['Student Connectivity'] }],
    environment: [{ role: 'assistant', content: AGENT_CONFIGS.environment.welcome, citations: ['Environmental Vitals'] }],
  })

  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [apiKey, setApiKey] = useState(() => {
    try {
      return localStorage.getItem('urbanpulse_gemini_key') || ''
    } catch {
      return ''
    }
  })
  const [showKeyDrawer, setShowKeyDrawer] = useState(false)
  const messagesEndRef = useRef(null)

  const activeMessages = messagesByAgent[currentKey] || []

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeMessages, loading])

  if (!isOpen) return null

  const handleSaveKey = (val) => {
    setApiKey(val)
    try {
      localStorage.setItem('urbanpulse_gemini_key', val)
    } catch {}
  }

  const handleSend = async (userPrompt) => {
    const promptToSend = userPrompt || input.trim()
    if (!promptToSend || loading) return

    setInput('')
    // Add user message to active agent conversation
    setMessagesByAgent((prev) => ({
      ...prev,
      [currentKey]: [...(prev[currentKey] || []), { role: 'user', content: promptToSend }],
    }))
    setLoading(true)

    try {
      const res = await fetch(`${API_BASE}/gemini/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { 'x-gemini-key': apiKey } : {}),
        },
        body: JSON.stringify({
          message: promptToSend,
          agent: currentKey,
          api_key: apiKey || undefined,
        }),
      })

      if (!res.ok) {
        throw new Error(`Agent intelligence service responded with HTTP ${res.status}`)
      }

      const data = await res.json()
      setMessagesByAgent((prev) => ({
        ...prev,
        [currentKey]: [
          ...(prev[currentKey] || []),
          {
            role: 'assistant',
            content: data.response,
            citations: data.citations || [currentConfig.name],
            source: data.source,
          },
        ],
      }))
    } catch (err) {
      console.warn('Backend mesh unreachable, using edge Belagavi intelligence:', err)
      const fallback = await callBrowserGeminiOrFallback({
        prompt: promptToSend,
        agent: currentKey,
        apiKey,
        history: messagesByAgent[currentKey] || [],
      })
      setMessagesByAgent((prev) => ({
        ...prev,
        [currentKey]: [
          ...(prev[currentKey] || []),
          {
            role: 'assistant',
            content: fallback.response,
            citations: fallback.citations || [currentConfig.name],
            source: fallback.source,
          },
        ],
      }))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10050,
        backgroundColor: 'rgba(28, 25, 23, 0.45)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '760px',
          height: '86vh',
          maxHeight: '760px',
          backgroundColor: '#FFFFFF',
          border: `1.5px solid ${currentConfig.accentBorder}`,
          borderRadius: 'var(--radius-xl)',
          boxShadow: '0 25px 60px -12px rgba(0, 0, 0, 0.28)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'fadeIn 0.18s ease-out',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top 4-Agent Selection Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 16px',
            backgroundColor: '#FAFAFA',
            borderBottom: '1px solid var(--border-hairline)',
            overflowX: 'auto',
          }}
        >
          {Object.values(AGENT_CONFIGS).map((ag) => {
            const isSelected = ag.id === currentKey
            return (
              <button
                key={ag.id}
                onClick={() => onSelectAgent && onSelectAgent(ag.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-pill)',
                  border: isSelected ? `1.5px solid ${ag.accentColor}` : '1px solid var(--border-hairline)',
                  backgroundColor: isSelected ? ag.accentBg : '#FFFFFF',
                  color: isSelected ? ag.accentColor : '#64748B',
                  fontSize: '11.5px',
                  fontWeight: isSelected ? 800 : 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap',
                }}
              >
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: ag.accentColor,
                  }}
                />
                <span>{ag.name}</span>
                <span style={{ fontSize: '9.5px', opacity: 0.8, fontFamily: 'monospace' }}>
                  ({ag.tag.split('·')[0].trim()})
                </span>
              </button>
            )
          })}
        </div>

        {/* Agent Header with 3D Animated Character Mascot */}
        <div
          style={{
            padding: '16px 22px',
            borderBottom: '1px solid var(--border-hairline)',
            backgroundColor: currentConfig.accentBg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            transition: 'background-color 0.2s ease',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {/* Live Animated Mascot Avatar */}
            <div
              style={{
                width: '60px',
                height: '60px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <AgentMascot
                agent={currentConfig.id}
                size={60}
                pose={currentConfig.pose}
                interactive={false}
              />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3
                  style={{
                    fontSize: '17px',
                    fontWeight: 800,
                    margin: 0,
                    color: currentConfig.accentColor,
                    letterSpacing: '-0.01em',
                  }}
                >
                  {currentConfig.name}
                </h3>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: '#FFFFFF',
                    color: currentConfig.accentColor,
                    border: `1px solid ${currentConfig.accentBorder}`,
                    fontFamily: 'monospace',
                  }}
                >
                  {currentConfig.tag}
                </span>
              </div>
              <p style={{ fontSize: '12px', color: '#475569', margin: '3px 0 0 0', fontWeight: 500 }}>
                {currentConfig.domain}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* API Key Toggle */}
            <button
              onClick={() => setShowKeyDrawer(!showKeyDrawer)}
              title="Configure Optional Gemini API Key"
              style={{
                padding: '6px 11px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-hairline)',
                backgroundColor: apiKey ? currentConfig.accentBg : '#FFFFFF',
                color: apiKey ? currentConfig.accentColor : '#64748B',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Key size={12} />
              <span>{apiKey ? 'Key Set' : 'Set API Key'}</span>
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              style={{
                background: '#FFFFFF',
                border: '1px solid var(--border-hairline)',
                color: '#64748B',
                cursor: 'pointer',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Optional Custom API Key Drawer */}
        {showKeyDrawer && (
          <div
            style={{
              padding: '10px 22px',
              backgroundColor: '#FAFAFA',
              borderBottom: '1px solid var(--border-hairline)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#475569', flexShrink: 0 }}>
              Gemini API Key (Optional):
            </span>
            <input
              type="password"
              placeholder="Paste Google Gemini Key for live AI responses (or leave empty for local synthesis)"
              value={apiKey}
              onChange={(e) => handleSaveKey(e.target.value)}
              style={{
                flex: 1,
                fontSize: '11.5px',
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid var(--border-hairline)',
                backgroundColor: '#FFFFFF',
                color: '#1E293B',
                outline: 'none',
              }}
            />
            {apiKey && (
              <button
                onClick={() => handleSaveKey('')}
                style={{
                  fontSize: '11px',
                  color: '#DC2626',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* Chat Messages Body */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '20px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            backgroundColor: '#FFFFFF',
          }}
        >
          {activeMessages.map((msg, idx) => {
            const isUser = msg.role === 'user'
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isUser ? 'flex-end' : 'flex-start',
                  maxWidth: '90%',
                  alignSelf: isUser ? 'flex-end' : 'flex-start',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    marginBottom: '4px',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: isUser ? '#64748B' : currentConfig.accentColor,
                  }}
                >
                  {isUser ? (
                    <User size={12} />
                  ) : (
                    <span
                      style={{
                        width: '7px',
                        height: '7px',
                        borderRadius: '50%',
                        backgroundColor: currentConfig.accentColor,
                      }}
                    />
                  )}
                  <span>{isUser ? 'You' : currentConfig.name}</span>
                </div>

                <div
                  style={{
                    padding: '12px 16px',
                    borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                    backgroundColor: isUser ? currentConfig.accentColor : currentConfig.accentBg,
                    color: isUser ? '#FFFFFF' : '#1E293B',
                    border: isUser ? 'none' : `1px solid ${currentConfig.accentBorder}`,
                    fontSize: '13px',
                    lineHeight: 1.6,
                    wordBreak: 'break-word',
                  }}
                >
                  {formatMessageContent(msg.content)}
                </div>

                {/* Agent Citations Tags */}
                {msg.citations && msg.citations.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                    {msg.citations.map((cite, cIdx) => (
                      <span
                        key={cIdx}
                        style={{
                          fontSize: '10px',
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-pill)',
                          backgroundColor: '#F1F5F9',
                          border: '1px solid #E2E8F0',
                          color: '#475569',
                          fontWeight: 600,
                        }}
                      >
                        ✓ {cite}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )
          })}

          {loading && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: currentConfig.accentColor,
                fontSize: '12.5px',
                padding: '8px 12px',
                borderRadius: '8px',
                backgroundColor: currentConfig.accentBg,
                width: 'fit-content',
              }}
            >
              <RefreshCw size={13} className="spin" />
              <span>{currentConfig.name} is synthesizing Belagavi telemetry...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Domain-Specific Quick Chips */}
        <div
          style={{
            padding: '10px 18px',
            borderTop: '1px solid var(--border-hairline)',
            backgroundColor: '#FAFAFA',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            overflowX: 'auto',
          }}
        >
          <span
            style={{
              fontSize: '10px',
              fontWeight: 800,
              color: '#94A3B8',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              flexShrink: 0,
            }}
          >
            Topics:
          </span>
          {currentConfig.suggestions.map((qp, qIdx) => (
            <button
              key={qIdx}
              onClick={() => handleSend(qp.prompt)}
              style={{
                fontSize: '11px',
                padding: '4px 11px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: '#FFFFFF',
                border: '1px solid var(--border-hairline)',
                color: '#334155',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                fontWeight: 600,
                transition: 'all 0.15s ease',
              }}
            >
              {qp.label}
            </button>
          ))}
        </div>

        {/* Bottom Input Field */}
        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            backgroundColor: '#FFFFFF',
          }}
        >
          <input
            type="text"
            placeholder={`Ask ${currentConfig.name} about ${currentConfig.domain.toLowerCase()}...`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSend()
            }}
            style={{
              flex: 1,
              fontSize: '13px',
              padding: '10px 16px',
              borderRadius: 'var(--radius-pill)',
              border: '1px solid var(--border-hairline)',
              backgroundColor: '#F8FAFC',
              color: '#0F172A',
              outline: 'none',
              fontFamily: 'inherit',
            }}
          />

          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || loading}
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: input.trim() && !loading ? currentConfig.accentColor : '#E2E8F0',
              color: '#FFFFFF',
              border: 'none',
              cursor: input.trim() && !loading ? 'pointer' : 'default',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
          >
            <Send size={15} />
          </button>
        </div>
      </div>
    </div>
  )
}
