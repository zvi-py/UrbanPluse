import React, { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  X,
  Compass,
  Search,
  MessageSquare,
  Users,
  Calendar,
  Navigation,
  Leaf,
  Bot,
  SlidersHorizontal,
} from 'lucide-react'

const HOME_TOUR_STEPS = [
  {
    id: 'welcome',
    targetId: null,
    tag: 'Overview',
    title: 'Welcome to UrbanPulse Belagavi',
    accent: '#930400',
    icon: Compass,
    whatItIs:
      'Your all-in-one Belagavi hub connecting live community chat, student posts, campus events, traffic corridors, and real-time air quality.',
    howToUse:
      'Choose any tile on the Home screen to jump into a workspace, search anything from the top bar, or click any of the 4 guides on the right.',
  },
  {
    id: 'search',
    targetId: 'global-search',
    tag: 'Top Bar · Search',
    title: 'Global Search Bar',
    accent: '#930400',
    icon: Search,
    whatItIs:
      'Searches across Belagavi events, student @accounts, community posts, main roads, and all 58 municipal wards at once.',
    howToUse:
      'Start typing a name, hackathon, @username, or area (like Tilakwadi) and pick any result to jump straight there.',
  },
  {
    id: 'feed',
    targetId: 'card-feed',
    tag: 'Tile 1 · Social Feed',
    title: 'Community Feed',
    accent: '#265B9A',
    icon: Users,
    whatItIs:
      'Read articles & updates, swap extra fest or concert passes, find hackathon teammates, and run smart meetup City Checks.',
    howToUse:
      'Post updates, filter requests, or click any @username to open their Instagram-style profile and message them.',
  },
  {
    id: 'chat',
    targetId: 'card-chat',
    tag: 'Tile 2 · Real-Time Chat',
    title: 'Live Chat & Friends',
    accent: '#9A243F',
    icon: MessageSquare,
    whatItIs:
      'Live Discord-style chat rooms (#general, #hackathons, #tickets, #projects), online peer list, and 1-on-1 Direct Messages.',
    howToUse:
      'Open this tile to join city rooms, follow classmates across colleges, or message peers in real time.',
  },
  {
    id: 'events',
    targetId: 'card-events',
    tag: 'Tile 3 · Calendar & Map',
    title: 'Belagavi Events',
    accent: '#930400',
    icon: Calendar,
    whatItIs:
      'Aggregates campus fests, hackathons, workshops, and concerts across Belagavi with direct links to original posts.',
    howToUse:
      'Switch between List, Calendar, and Map views, filter by category or area, RSVP, or submit your own event.',
  },
  {
    id: 'traffic',
    targetId: 'card-traffic',
    tag: 'Tile 4 · Live Routes',
    title: 'Belagavi Traffic',
    accent: '#B45309',
    icon: Navigation,
    whatItIs:
      'Tracks Belagavi corridor delays, railway level-crossing gates (Tilakwadi & Kapileshwar), and faster NH-48 or Club Road detours.',
    howToUse:
      'Check live road bottlenecks and hub-to-hub ETA before heading out, or open Traffic Rover for instant route advice.',
  },
  {
    id: 'climate',
    targetId: 'card-climate',
    tag: 'Tile 5 · Live Weather & AQI',
    title: 'Climate & Quiet Spots',
    accent: '#5D673B',
    icon: Leaf,
    whatItIs:
      'Streams live Copernicus CAMS air quality (CPCB NAQI), local weather forecasts, 58-ward conditions, and quiet study spots.',
    howToUse:
      'Open this tab whenever you want live weather alerts, air-quality checks, or calm Belagavi libraries and parks.',
  },
  {
    id: 'agents',
    targetId: 'card-agents',
    tag: 'Tile 6 · Right Dock Guides',
    title: '4 AI City Agents (Always on the Right)',
    accent: '#9A243F',
    icon: Bot,
    whatItIs:
      'Traffic Rover (red), Gathering Scout (pink), Scholar Matcher (blue), and Eco Guardian (green) stay lined up on the right edge on every page.',
    howToUse:
      'Click any mascot on the right (or this tile) to ask questions, click Hear Voice, or teach it notes using "Remember: ...".',
  },
  {
    id: 'header-actions',
    targetId: 'header-actions',
    tag: 'Top Bar · Controls',
    title: 'Profile, Notifications & Log Out',
    accent: '#265B9A',
    icon: SlidersHorizontal,
    whatItIs:
      'Live IST clock, light/dark mode switch, activity notifications, your @profile page, Log out, and Lock screen.',
    howToUse:
      'Click your @username pill anytime to view/edit your bio and profile, or click Log out to switch accounts cleanly.',
  },
]

export default function HomeQuickTour({ isOpen, onClose, userName = '' }) {
  const [stepIndex, setStepIndex] = useState(0)
  const [targetRect, setTargetRect] = useState(null)
  const [cardSize, setCardSize] = useState({ width: 356, height: 248 })
  const cardRef = useRef(null)

  const currentStep = HOME_TOUR_STEPS[stepIndex] || HOME_TOUR_STEPS[0]
  const firstName = String(userName || '').trim().split(/\s+/)[0]

  const handleDone = useCallback(() => {
    try {
      sessionStorage.setItem('up_home_tour_seen', '1')
    } catch {}
    if (onClose) onClose()
  }, [onClose])

  const measureTarget = useCallback(() => {
    if (cardRef.current) {
      const cr = cardRef.current.getBoundingClientRect()
      if (cr.width > 0 && cr.height > 0) {
        setCardSize((prev) =>
          Math.abs(prev.height - cr.height) > 4 || Math.abs(prev.width - cr.width) > 4
            ? { width: Math.round(cr.width), height: Math.round(cr.height) }
            : prev
        )
      }
    }
    if (!isOpen || !currentStep?.targetId) {
      setTargetRect(null)
      return
    }
    const el = document.querySelector(`[data-tour-id="${currentStep.targetId}"]`)
    if (!el) {
      setTargetRect(null)
      return
    }
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
    } catch {}
    const r = el.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0) {
      setTargetRect(null)
      return
    }
    const pad = 6
    setTargetRect({
      top: Math.max(4, Math.round(r.top - pad)),
      left: Math.max(4, Math.round(r.left - pad)),
      width: Math.round(r.width + pad * 2),
      height: Math.round(r.height + pad * 2),
    })
  }, [isOpen, currentStep])

  useEffect(() => {
    if (!isOpen) {
      setStepIndex(0)
      setTargetRect(null)
    }
  }, [isOpen])

  useLayoutEffect(() => {
    if (!isOpen) return
    measureTarget()
    const t = setTimeout(measureTarget, 120)
    window.addEventListener('resize', measureTarget)
    window.addEventListener('scroll', measureTarget, true)
    return () => {
      clearTimeout(t)
      window.removeEventListener('resize', measureTarget)
      window.removeEventListener('scroll', measureTarget, true)
    }
  }, [isOpen, stepIndex, measureTarget])

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') handleDone()
      if (e.key === 'ArrowRight') {
        if (stepIndex < HOME_TOUR_STEPS.length - 1) setStepIndex((s) => s + 1)
        else handleDone()
      }
      if (e.key === 'ArrowLeft' && stepIndex > 0) {
        setStepIndex((s) => s - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, stepIndex, handleDone])

  if (!isOpen) return null

  const Icon = currentStep.icon
  const isFirst = stepIndex === 0
  const isLast = stepIndex === HOME_TOUR_STEPS.length - 1

  // Compute guaranteed non-overlapping viewport placement using real measured card height
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const isPhone = vw <= 768
  const cardW = Math.min(356, vw - 24)
  const cardH = Math.min(cardSize.height || 248, vh - 40)

  let cardStyle = {
    position: 'fixed',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: `${cardW}px`,
    maxHeight: 'calc(100vh - 28px)',
    overflowY: 'auto',
  }

  if (targetRect) {
    const gap = 14
    const bottomSafe = isPhone ? 86 : 20
    const rightSafe = isPhone ? 12 : 96 // stay clear of the right mascot dock
    const topSafe = targetRect.top < 70 ? 12 : 64

    const fitsBelow = targetRect.top + targetRect.height + gap + cardH <= vh - bottomSafe
    const fitsAbove = targetRect.top - gap - cardH >= 14
    const fitsRight = !isPhone && targetRect.left + targetRect.width + gap + cardW <= vw - rightSafe
    const fitsLeft = !isPhone && targetRect.left - gap - cardW >= 16

    let topPos
    let leftPos

    // For short header controls, prefer directly below; for Bento grid cards, place Beside cleanly if above/below would crowd
    const isShortTarget = targetRect.height < 90
    if (isShortTarget && fitsBelow) {
      topPos = targetRect.top + targetRect.height + gap
      leftPos = Math.max(14, Math.min(vw - cardW - rightSafe, targetRect.left + targetRect.width / 2 - cardW / 2))
    } else if (!isShortTarget && fitsRight) {
      leftPos = targetRect.left + targetRect.width + gap
      topPos = Math.max(topSafe, Math.min(vh - cardH - bottomSafe, targetRect.top + targetRect.height / 2 - cardH / 2))
    } else if (!isShortTarget && fitsLeft) {
      leftPos = targetRect.left - cardW - gap
      topPos = Math.max(topSafe, Math.min(vh - cardH - bottomSafe, targetRect.top + targetRect.height / 2 - cardH / 2))
    } else if (fitsBelow) {
      topPos = targetRect.top + targetRect.height + gap
      leftPos = Math.max(12, Math.min(vw - cardW - 12, targetRect.left + targetRect.width / 2 - cardW / 2))
    } else if (fitsAbove) {
      topPos = targetRect.top - cardH - gap
      leftPos = Math.max(12, Math.min(vw - cardW - 12, targetRect.left + targetRect.width / 2 - cardW / 2))
    } else {
      topPos = vh - cardH - bottomSafe
      leftPos = Math.max(12, (vw - cardW) / 2)
    }

    cardStyle = {
      position: 'fixed',
      top: `${Math.max(12, Math.min(vh - cardH - bottomSafe, Math.round(topPos)))}px`,
      left: `${Math.max(12, Math.min(vw - cardW - 12, Math.round(leftPos)))}px`,
      width: `${cardW}px`,
      maxHeight: 'calc(100vh - 28px)',
      overflowY: 'auto',
      transition: 'top 0.22s ease, left 0.22s ease',
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="UrbanPulse Home Quick Tour"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10075,
        pointerEvents: 'auto',
      }}
    >
      {/* Dimmed backdrop or spotlight cutout */}
      {targetRect ? (
        <div
          style={{
            position: 'fixed',
            top: `${targetRect.top}px`,
            left: `${targetRect.left}px`,
            width: `${targetRect.width}px`,
            height: `${targetRect.height}px`,
            borderRadius: '18px',
            border: `2px solid ${currentStep.accent}`,
            boxShadow: `0 0 0 4px ${currentStep.accent}24, 0 0 0 9999px rgba(15, 23, 42, 0.44)`,
            pointerEvents: 'none',
            transition: 'all 0.24s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      ) : (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.44)',
            backdropFilter: 'blur(3px)',
          }}
        />
      )}

      {/* Floating Explanation Card */}
      <div
        ref={cardRef}
        style={{
          ...cardStyle,
          zIndex: 10076,
          backgroundColor: 'var(--bg-surface, #FFFFFF)',
          border: '1px solid var(--border-hairline)',
          borderTop: `3.5px solid ${currentStep.accent}`,
          borderRadius: '16px',
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.24)',
          overflow: 'hidden',
        }}
      >
        <div style={{ padding: '16px 18px 14px' }}>
          {/* Top badge + Skip */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '10px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <div
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '8px',
                  backgroundColor: `${currentStep.accent}18`,
                  color: currentStep.accent,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon size={14} />
              </div>
              <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: currentStep.accent }}>
                {currentStep.tag} · {stepIndex + 1}/{HOME_TOUR_STEPS.length}
              </span>
            </div>

            <button
              type="button"
              onClick={handleDone}
              aria-label="Skip home tour"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                padding: '4px 9px',
                borderRadius: '999px',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'transparent',
                color: 'var(--text-dim)',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <span>Skip</span>
              <X size={12} />
            </button>
          </div>

          <h3 style={{ margin: '0 0 8px 0', fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {isFirst && firstName ? `Welcome, ${firstName}! Here is what is where` : currentStep.title}
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', fontSize: '12.5px', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>What it is: </strong>
              {currentStep.whatItIs}
            </div>
            <div
              style={{
                padding: '8px 10px',
                borderRadius: '10px',
                backgroundColor: 'var(--bg-surface-raised)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <strong style={{ color: currentStep.accent }}>How to use: </strong>
              {currentStep.howToUse}
            </div>
          </div>
        </div>

        {/* Step dots + Footer controls */}
        <div
          style={{
            padding: '11px 18px',
            borderTop: '1px solid var(--border-hairline)',
            backgroundColor: 'var(--bg-surface-raised)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            {HOME_TOUR_STEPS.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                aria-label={`Go to step ${idx + 1}: ${st.title}`}
                onClick={() => setStepIndex(idx)}
                style={{
                  width: idx === stepIndex ? '16px' : '6px',
                  height: '6px',
                  borderRadius: '999px',
                  border: 'none',
                  padding: 0,
                  backgroundColor: idx <= stepIndex ? currentStep.accent : 'var(--border-hairline)',
                  opacity: idx < stepIndex ? 0.55 : 1,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              />
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((s) => Math.max(0, s - 1))}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  padding: '6px 11px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <ChevronLeft size={13} />
                <span>Back</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (isLast) handleDone()
                else setStepIndex((s) => s + 1)
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 14px',
                borderRadius: '999px',
                border: 'none',
                backgroundColor: currentStep.accent,
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <span>{isLast ? 'Got it' : 'Next'}</span>
              {!isLast && <ChevronRight size={13} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
