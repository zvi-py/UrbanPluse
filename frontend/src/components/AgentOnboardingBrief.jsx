import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  Volume2,
  VolumeX,
  ChevronRight,
  ChevronLeft,
  RotateCcw,
  X,
  Pause,
  Play,
  Navigation,
  Compass,
  Users,
  Leaf,
} from 'lucide-react'

const AUDIO_VERSION = 'v=3'

const AGENT_BRIEFS = [
  {
    id: 'traffic',
    name: 'Traffic Rover',
    role: 'Traffic & Route Planner',
    color: '#930400',
    bgSoft: 'rgba(147, 4, 0, 0.08)',
    icon: Navigation,
    bodyImg: '/mascot-art/rover_body.png',
    eyesImg: '/mascot-art/rover_eyes.png',
    audioUrl: `/audio/rover.mp3?${AUDIO_VERSION}`,
    highlights: ['Hub-to-hub Belagavi ETA', 'Tilakwadi & Kapileshwar gates', 'NH-48 & Club Rd detours'],
    script:
      "Hey! I'm Traffic Rover. I keep an eye on Belagavi road bottlenecks, the railway gates at Tilakwadi and Kapileshwar, and faster detours via NH-48 or Club Road.",
  },
  {
    id: 'events',
    name: 'Gathering Scout',
    role: 'Belagavi Events Hub',
    color: '#9A243F',
    bgSoft: 'rgba(154, 36, 63, 0.08)',
    icon: Compass,
    bodyImg: '/mascot-art/scout_body.png',
    eyesImg: '/mascot-art/scout_eyes.png',
    audioUrl: `/audio/scout.mp3?${AUDIO_VERSION}`,
    highlights: ['Hackathons, fests & concerts', 'Calendar, list & venue map', 'Direct links to original posts'],
    script:
      "Hi there! I'm Gathering Scout. I bring Belagavi hackathons, concerts, workshops, and college fests into one calendar with direct links to the original posts.",
  },
  {
    id: 'student',
    name: 'Scholar Matcher',
    role: 'Community, Friends & Chat',
    color: '#265B9A',
    bgSoft: 'rgba(38, 91, 154, 0.08)',
    icon: Users,
    bodyImg: '/mascot-art/scholar_body.png',
    eyesImg: '/mascot-art/scholar_eyes.png',
    audioUrl: `/audio/scholar.mp3?${AUDIO_VERSION}`,
    highlights: ['Project partners & extra tickets', 'Instagram profiles & friends', 'Direct messages & chat rooms'],
    script:
      "Hello! I'm Scholar Matcher. I help you connect with Belagavi peers for projects, swap extra event passes, explore profiles, and chat in real time.",
  },
  {
    id: 'environment',
    name: 'Eco Guardian',
    role: 'Climate, AQI & Quiet Spots',
    color: '#5D673B',
    bgSoft: 'rgba(93, 103, 59, 0.08)',
    icon: Leaf,
    bodyImg: '/mascot-art/guardian_body.png',
    eyesImg: '/mascot-art/guardian_eyes_open.png',
    audioUrl: `/audio/guardian.mp3?${AUDIO_VERSION}`,
    highlights: ['Live Belagavi AQI & weather', 'Quiet libraries & study parks', '58 municipal wards overview'],
    script:
      "Hey, I'm Eco Guardian. Whenever you need a calm spot to study, I track Belagavi air quality, local weather, and quiet reading rooms or shaded parks.",
  },
]

function formatSeconds(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00'
  const s = Math.floor(sec)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function AgentOnboardingBrief({ isOpen, onClose, userName = '' }) {
  const [step, setStep] = useState(0)
  const [isMuted, setIsMuted] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [needsTapToHear, setNeedsTapToHear] = useState(false)
  const [audioProgress, setAudioProgress] = useState({ current: 0, duration: 0 })

  const audioElRef = useRef(null)
  const playTokenRef = useRef(0)
  const autoTimerRef = useRef(null)
  const watchdogRef = useRef(null)
  const stepRef = useRef(step)
  const isMutedRef = useRef(isMuted)
  const isPausedRef = useRef(isPaused)
  const onCloseRef = useRef(onClose)

  stepRef.current = step
  isMutedRef.current = isMuted
  isPausedRef.current = isPaused
  onCloseRef.current = onClose

  const clearAudioAndTimers = useCallback(() => {
    playTokenRef.current += 1
    if (autoTimerRef.current) {
      clearTimeout(autoTimerRef.current)
      autoTimerRef.current = null
    }
    if (watchdogRef.current) {
      clearInterval(watchdogRef.current)
      watchdogRef.current = null
    }
    const audio = audioElRef.current
    if (audio) {
      try {
        audio.onloadedmetadata = null
        audio.oncanplay = null
        audio.onplaying = null
        audio.onwaiting = null
        audio.onstalled = null
        audio.onpause = null
        audio.ontimeupdate = null
        audio.onended = null
        audio.onerror = null
        audio.pause()
        if (audio.readyState > 0) {
          audio.currentTime = 0
        }
      } catch {}
    }
    setIsSpeaking(false)
    setNeedsTapToHear(false)
    setAudioProgress({ current: 0, duration: 0 })
  }, [])

  const handleFinish = useCallback(() => {
    clearAudioAndTimers()
    try {
      sessionStorage.setItem('up_agent_brief_seen', '1')
    } catch {}
    if (onCloseRef.current) onCloseRef.current()
  }, [clearAudioAndTimers])

  const advanceNext = useCallback(() => {
    if (stepRef.current < AGENT_BRIEFS.length - 1) {
      setStep((s) => s + 1)
    } else {
      handleFinish()
    }
  }, [handleFinish])

  // Warm the browser HTTP cache for all 4 MP3s when modal opens (without blob: URLs)
  useEffect(() => {
    if (!isOpen || typeof fetch === 'undefined') return
    AGENT_BRIEFS.forEach((ag) => {
      fetch(ag.audioUrl, { cache: 'force-cache' }).catch(() => {})
    })
  }, [isOpen])

  const playStepAudio = useCallback(
    (idx) => {
      clearAudioAndTimers()
      if (isPausedRef.current) return

      const agent = AGENT_BRIEFS[idx]
      if (!agent) return
      const token = playTokenRef.current

      if (isMutedRef.current) {
        autoTimerRef.current = setTimeout(() => {
          if (!isPausedRef.current && playTokenRef.current === token) advanceNext()
        }, 5500)
        return
      }

      const audio = audioElRef.current
      if (!audio) return

      try {
        const srcUrl = agent.audioUrl
        const targetHref = new URL(srcUrl, window.location.href).href
        if (audio.src !== targetHref) {
          audio.src = srcUrl
          audio.load()
        } else if (audio.readyState > 0) {
          audio.currentTime = 0
        }
        audio.muted = false
        audio.volume = 1

        let settled = false
        let lastObservedTime = -1
        let stagnantTicks = 0

        const finishStep = () => {
          if (settled || playTokenRef.current !== token) return
          settled = true
          if (watchdogRef.current) {
            clearInterval(watchdogRef.current)
            watchdogRef.current = null
          }
          setIsSpeaking(false)
          if (!isPausedRef.current) {
            autoTimerRef.current = setTimeout(() => {
              if (playTokenRef.current === token) advanceNext()
            }, 650)
          }
        }

        audio.onloadedmetadata = () => {
          if (playTokenRef.current !== token) return
          setAudioProgress({
            current: audio.currentTime || 0,
            duration: Number.isFinite(audio.duration) ? audio.duration : 0,
          })
        }

        audio.onplaying = () => {
          if (playTokenRef.current !== token) return
          stagnantTicks = 0
          setNeedsTapToHear(false)
          setIsSpeaking(true)
          setAudioProgress({
            current: audio.currentTime || 0,
            duration: Number.isFinite(audio.duration) ? audio.duration : 0,
          })
        }

        audio.ontimeupdate = () => {
          if (playTokenRef.current !== token) return
          const cur = audio.currentTime || 0
          const dur = Number.isFinite(audio.duration) ? audio.duration : 0
          setAudioProgress({ current: cur, duration: dur })
          if (dur > 0 && cur >= dur - 0.08 && audio.ended) {
            finishStep()
          }
        }

        audio.onended = finishStep

        audio.onerror = () => {
          if (settled || playTokenRef.current !== token) return
          settled = true
          if (watchdogRef.current) {
            clearInterval(watchdogRef.current)
            watchdogRef.current = null
          }
          setIsSpeaking(false)
          if (!isPausedRef.current) {
            autoTimerRef.current = setTimeout(() => {
              if (playTokenRef.current === token) advanceNext()
            }, 5200)
          }
        }

        // Watchdog: recovers if Chrome stalls on a buffered MP3 frame or misses onended
        watchdogRef.current = setInterval(() => {
          if (settled || playTokenRef.current !== token || isPausedRef.current) return
          if (audio.ended || (Number.isFinite(audio.duration) && audio.duration > 0 && audio.currentTime >= audio.duration - 0.12)) {
            finishStep()
            return
          }
          if (audio.currentTime > lastObservedTime + 0.05) {
            lastObservedTime = audio.currentTime
            stagnantTicks = 0
          } else if (!audio.paused) {
            stagnantTicks += 1
            if (stagnantTicks >= 5) {
              // Stalled ~3.5s mid-clip: resume cleanly or advance rather than freezing
              stagnantTicks = 0
              audio.play().catch(() => {})
            }
          }
        }, 700)

        const startPlayback = (isRetry = false) => {
          const playPromise = audio.play()
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch((err) => {
              if (settled || playTokenRef.current !== token) return
              setIsSpeaking(false)
              if (err?.name === 'NotAllowedError') {
                setNeedsTapToHear(true)
                return
              }
              if (err?.name === 'AbortError' && !isRetry && !isPausedRef.current) {
                if (audio.readyState >= 2) {
                  setTimeout(() => {
                    if (!settled && playTokenRef.current === token && !isPausedRef.current) startPlayback(true)
                  }, 60)
                } else {
                  audio.oncanplay = () => {
                    audio.oncanplay = null
                    if (!settled && playTokenRef.current === token && !isPausedRef.current) {
                      startPlayback(true)
                    }
                  }
                }
                return
              }
              settled = true
              if (!isPausedRef.current) {
                autoTimerRef.current = setTimeout(() => {
                  if (playTokenRef.current === token) advanceNext()
                }, 5800)
              }
            })
          }
        }
        startPlayback(false)
      } catch {
        autoTimerRef.current = setTimeout(() => {
          if (!isPausedRef.current && playTokenRef.current === token) advanceNext()
        }, 5500)
      }
    },
    [clearAudioAndTimers, advanceNext]
  )

  useEffect(() => {
    if (!isOpen) {
      clearAudioAndTimers()
      setStep(0)
      setIsPaused(false)
      return
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') handleFinish()
    }
    window.addEventListener('keydown', handleEsc)
    return () => {
      window.removeEventListener('keydown', handleEsc)
      clearAudioAndTimers()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  // Start playing current step audio only when modal opens, step changes, or mute toggles
  useEffect(() => {
    if (!isOpen) return
    setIsPaused(false)
    playStepAudio(step)
    return () => clearAudioAndTimers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, step, isMuted])

  const togglePause = () => {
    const audio = audioElRef.current
    if (isPaused) {
      setIsPaused(false)
      if (audio && audio.paused && !audio.ended && audio.src) {
        audio.play().catch(() => setNeedsTapToHear(true))
        setIsSpeaking(true)
      } else {
        playStepAudio(step)
      }
    } else {
      setIsPaused(true)
      if (autoTimerRef.current) {
        clearTimeout(autoTimerRef.current)
        autoTimerRef.current = null
      }
      if (audio) {
        try {
          audio.pause()
        } catch {}
      }
      setIsSpeaking(false)
    }
  }

  if (!isOpen) return null

  const current = AGENT_BRIEFS[step] || AGENT_BRIEFS[0]
  const IconComp = current.icon
  const isLast = step === AGENT_BRIEFS.length - 1

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Meet Belagavi Agents"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10070,
        backgroundColor: 'rgba(15, 23, 42, 0.68)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <style>{`
        @keyframes upm-brief-bar {
          0%, 100% { height: 5px; opacity: 0.45; }
          50% { height: 16px; opacity: 1; }
        }
      `}</style>
      <div
        style={{
          width: '100%',
          maxWidth: '540px',
          backgroundColor: 'var(--bg-surface)',
          border: `1.5px solid ${current.color}44`,
          borderRadius: '20px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.36)',
          overflow: 'hidden',
        }}
      >
        {/* Top Bar */}
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: current.color }}>
              Quick Agent Demo · {step + 1} of {AGENT_BRIEFS.length}
            </div>
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {userName ? `Welcome, ${userName} — meet your Belagavi guides` : 'Meet your 4 Belagavi city guides'}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              title={isMuted ? 'Unmute voice demo' : 'Mute voice demo'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 10px',
                borderRadius: '999px',
                border: '1px solid var(--border-hairline)',
                backgroundColor: isMuted ? 'var(--bg-surface-raised)' : current.bgSoft,
                color: isMuted ? 'var(--text-dim)' : current.color,
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {isMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
              <span>{isMuted ? 'Muted' : 'Voice On'}</span>
            </button>

            <button
              type="button"
              onClick={handleFinish}
              aria-label="Skip agent demo"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 10px',
                borderRadius: '999px',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'transparent',
                color: 'var(--text-secondary)',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <span>Skip</span>
              <X size={13} />
            </button>
          </div>
        </div>

        {/* Agent Stepper Dots */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '6px',
            padding: '12px 20px 0',
          }}
        >
          {AGENT_BRIEFS.map((ag, idx) => {
            const active = idx === step
            const done = idx < step
            return (
              <button
                key={ag.id}
                type="button"
                onClick={() => {
                  setIsPaused(false)
                  setStep(idx)
                }}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div
                  style={{
                    height: '4px',
                    borderRadius: '999px',
                    backgroundColor: active || done ? ag.color : 'var(--border-hairline)',
                    opacity: done ? 0.55 : 1,
                    transition: 'all 0.2s ease',
                  }}
                />
                <span
                  style={{
                    fontSize: '10.5px',
                    fontWeight: active ? 800 : 600,
                    color: active ? ag.color : 'var(--text-dim)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {idx + 1}. {ag.name.split(' ')[0]}
                </span>
              </button>
            )
          })}
        </div>

        {/* Center Agent Spotlight Card */}
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '14px' }}>
          <div
            style={{
              width: '108px',
              height: '108px',
              borderRadius: '28px',
              backgroundColor: current.bgSoft,
              border: `2px solid ${current.color}55`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              boxShadow: `0 12px 28px ${current.color}22`,
            }}
          >
            <div className="upm-bob" style={{ width: '82px', height: '82px' }}>
              <img src={current.bodyImg} alt={current.name} className="upm-img-body" draggable={false} />
              <div className="upm-eye-blink-layer">
                <img src={current.eyesImg} alt="" className="upm-img-eyes" draggable={false} />
              </div>
            </div>
          </div>

          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '3px 10px', borderRadius: '999px', backgroundColor: current.bgSoft, color: current.color, fontSize: '11px', fontWeight: 700, marginBottom: '6px' }}>
              <IconComp size={12} />
              <span>{current.role}</span>
            </div>

            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
              {current.name}
            </h2>
          </div>

          <p
            style={{
              fontSize: '14px',
              lineHeight: 1.55,
              color: 'var(--text-secondary)',
              margin: 0,
              maxWidth: '440px',
              padding: '12px 16px',
              borderRadius: '14px',
              backgroundColor: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            &ldquo;{current.script}&rdquo;
          </p>

          {/* Key Capabilities */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px' }}>
            {current.highlights.map((item) => (
              <span
                key={item}
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '4px 10px',
                  borderRadius: '999px',
                  backgroundColor: 'var(--bg-surface-raised)',
                  border: '1px solid var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                {item}
              </span>
            ))}
          </div>

          {/* Audio Status Equalizer */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '28px', fontSize: '11.5px', color: 'var(--text-dim)', fontWeight: 600 }}>
            <audio ref={audioElRef} preload="auto" playsInline style={{ display: 'none' }} />
            {needsTapToHear && !isMuted && !isPaused ? (
              <button
                type="button"
                onClick={() => playStepAudio(step)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 14px',
                  borderRadius: '999px',
                  border: `1px solid ${current.color}55`,
                  backgroundColor: current.bgSoft,
                  color: current.color,
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Volume2 size={14} />
                <span>Tap to Hear {current.name}</span>
              </button>
            ) : !isMuted && !isPaused ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '3px', height: '18px' }}>
                  {[0, 1, 2, 3].map((b) => (
                    <span
                      key={b}
                      style={{
                        width: '3px',
                        height: isSpeaking ? '12px' : '5px',
                        borderRadius: '999px',
                        backgroundColor: current.color,
                        animation: isSpeaking ? `upm-brief-bar 0.7s ease-in-out ${b * 0.14}s infinite` : 'none',
                      }}
                    />
                  ))}
                </div>
                <span>
                  {isSpeaking
                    ? audioProgress.duration > 0
                      ? `Speaking voice brief · ${formatSeconds(audioProgress.current)} / ${formatSeconds(audioProgress.duration)}`
                      : 'Speaking voice brief...'
                    : 'Loading audio brief...'}
                </span>
              </>
            ) : (
              <span>{isPaused ? 'Paused' : 'Audio muted — auto-advancing'}</span>
            )}
          </div>
        </div>

        {/* Footer Controls */}
        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--border-hairline)',
            backgroundColor: 'var(--bg-surface-raised)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              disabled={step === 0}
              onClick={() => {
                setIsPaused(false)
                setStep((s) => Math.max(0, s - 1))
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '7px 12px',
                borderRadius: '999px',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                color: step === 0 ? 'var(--text-dim)' : 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: step === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              <ChevronLeft size={14} />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={togglePause}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '7px 11px',
                borderRadius: '999px',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {isPaused ? <Play size={13} /> : <Pause size={13} />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPaused(false)
                playStepAudio(step)
              }}
              title="Replay audio for this agent"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '7px 11px',
                borderRadius: '999px',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={13} />
              <span>Replay</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsPaused(false)
              advanceNext()
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '8px 18px',
              borderRadius: '999px',
              border: 'none',
              backgroundColor: current.color,
              color: '#FFFFFF',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <span>{isLast ? 'Enter UrbanPulse' : 'Next Agent'}</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}
