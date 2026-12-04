import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  Car,
  Eye,
  Gauge,
  OctagonAlert,
  ArrowUp,
  Hand,
  PartyPopper,
  Flame,
  Heart,
  CircleHelp,
  Lightbulb,
  BookOpen,
  Compass,
  Moon,
  Leaf,
  Sprout,
  LayoutGrid,
  RotateCcw,
  EyeOff,
  Play,
  MessageSquare,
  Radio,
  Bot,
  X,
  Volume2,
} from 'lucide-react'
import '../mascots.css'

/**
 * DraggableAgentCompanions.jsx
 *
 * Implements the 4 living 3D mascot companions across the UrbanPulse dashboard.
 * - 3D clay mascot models (Rover, Scout, Scholar, Guardian)
 * - 60fps natural 3D gaze tracking (yaw, pitch, roll) following cursor
 * - Pet sleep & wake cycles with glowing golden star bursts & floating hearts
 * - Free drag-and-drop & magnetic snapping to lines & cards
 * - Autonomous perimeter roaming & acts
 */

const STORAGE_KEY = 'urbanpulse_companion_positions_v10'
const LEGACY_STORAGE_KEYS = ['urbanpulse_companion_positions_v9']
const MASCOT_SIZE = 60
const MARGIN = 14
const TOP_OFFSET = 68 // Keep clear of top navigation bar

function getSingleLineDockPositions() {
  const width = typeof window !== 'undefined' ? window.innerWidth : 1200
  const height = typeof window !== 'undefined' ? window.innerHeight : 800
  const rightEdge = Math.max(MARGIN, width - MASCOT_SIZE - 20)
  const gap = Math.min(98, Math.max(78, Math.floor((height - 160) / 4)))
  const totalHeight = gap * 3 + MASCOT_SIZE
  const startY = Math.max(92, Math.round((height - totalHeight) / 2))

  return {
    traffic: { x: rightEdge, y: startY, r: 0, walk: false, anchored: true, snappedLedge: 'right-dock' },
    events: { x: rightEdge, y: startY + gap, r: 0, walk: false, anchored: true, snappedLedge: 'right-dock' },
    student: { x: rightEdge, y: startY + gap * 2, r: 0, walk: false, anchored: true, snappedLedge: 'right-dock' },
    environment: { x: rightEdge, y: startY + gap * 3, r: 0, walk: false, anchored: true, snappedLedge: 'right-dock' },
  }
}

// Golden 4-point Sparkle Star (from reference animation)
function SparkleStar({ size = 16, color = '#FFD700' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 0C12 7.2 7.2 12 0 12C7.2 12 12 16.8 12 24C12 16.8 16.8 12 24 12C16.8 12 12 7.2 12 0Z"
        fill={color}
      />
      <circle cx="12" cy="12" r="3.2" fill="#FFFFFF" />
    </svg>
  )
}

// Floating Sweet Heart (from reference animation)
function FloatingHeart({ size = 16, color = '#FF6B8B' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  )
}

/**
 * Finds the closest horizontal line/border (card border, shelf, divider)
 * within magnetic snap threshold.
 */
function findClosestLedge(targetX, targetY, mascotSize = MASCOT_SIZE) {
  if (typeof document === 'undefined') return null

  const mascotBottom = targetY + mascotSize
  const mascotCenterX = targetX + mascotSize / 2

  let closest = null
  let minDiff = 28 // 28px vertical magnetic snap threshold

  const elements = document.querySelectorAll('[data-snap-ledge]')
  elements.forEach((el) => {
    const rect = el.getBoundingClientRect()
    // Check horizontal overlap with generous margin
    if (mascotCenterX >= rect.left - 24 && mascotCenterX <= rect.right + 24) {
      // 1. Top border snap
      const topDiff = Math.abs(mascotBottom - rect.top)
      if (topDiff < minDiff) {
        minDiff = topDiff
        closest = {
          y: Math.round(rect.top - mascotSize + 6), // feet sit directly on the line
          lineY: rect.top,
          left: Math.max(0, rect.left),
          right: Math.min(window.innerWidth || 1200, rect.right),
          name: el.getAttribute('data-snap-ledge') || 'border',
        }
      }

      // 2. Bottom border snap
      const ledgeName = el.getAttribute('data-snap-ledge') || 'border-bottom'
      const bottomDiff = Math.abs(mascotBottom - rect.bottom)
      if (bottomDiff < minDiff && bottomDiff < 22) {
        minDiff = bottomDiff
        closest = {
          y: Math.round(rect.bottom - mascotSize + (ledgeName === 'header' ? 2 : 6)),
          lineY: rect.bottom,
          left: Math.max(0, rect.left),
          right: Math.min(window.innerWidth || 1200, rect.right),
          name: ledgeName,
        }
      }
    }
  })

  return closest
}

const ICON_MAP = {
  Car,
  Eye,
  Gauge,
  OctagonAlert,
  ArrowUp,
  Hand,
  PartyPopper,
  Flame,
  Heart,
  CircleHelp,
  Lightbulb,
  BookOpen,
  Compass,
  Moon,
  Leaf,
  Sprout,
  Radio,
}

const MASCOT_CONFIGS = [
  {
    id: 'traffic',
    name: 'Traffic Rover',
    alias: 'rover',
    role: 'Traffic & Corridors',
    colorName: 'WINE',
    colorCode: '#930400',
    accentCode: '#6B0300',
    lightBg: '#FFF0F0',
    img: '/mascot-art/rover.png',
    bodyImg: '/mascot-art/rover_body.png',
    eyesImg: '/mascot-art/rover_eyes.png',
    sleepEyesImg: '/mascot-art/rover_eyes_sleep.png',
    speed: 40,
    rest: [3, 7],
    greet: 'Eyes on the road! Ask me about congestion or detours.',
    tooltipHint: 'Ask about congestion & detours',
    clickAction: 'honk',
    hoverIcon: 'Eye',
    defaultOffset: { xRel: -76, y: 130 },
  },
  {
    id: 'events',
    name: 'Gathering Scout',
    alias: 'scout',
    role: 'Campus Fests & Events',
    colorName: 'STRAWBERRY',
    colorCode: '#9A243F',
    accentCode: '#F9D1D9',
    lightBg: '#FFF0F3',
    img: '/mascot-art/scout.png',
    bodyImg: '/mascot-art/scout_body.png',
    eyesImg: '/mascot-art/scout_eyes.png',
    sleepEyesImg: '/mascot-art/scout_eyes_sleep.png',
    speed: 36,
    rest: [2.5, 6],
    greet: 'Hi hi! Looking for events or crowds nearby? I can help!',
    tooltipHint: 'Ask about fests & meetups',
    clickAction: 'cheer',
    hoverIcon: 'Heart',
    defaultOffset: { xRel: -76, y: 235 },
  },
  {
    id: 'student',
    name: 'Scholar Matcher',
    alias: 'scholar',
    role: 'Libraries & Study Spots',
    colorName: 'HEAVENLY',
    colorCode: '#265B9A',
    accentCode: '#95BAEB',
    lightBg: '#F0F6FF',
    img: '/mascot-art/scholar.png',
    bodyImg: '/mascot-art/scholar_body.png',
    eyesImg: '/mascot-art/scholar_eyes.png',
    sleepEyesImg: '/mascot-art/scholar_eyes_sleep.png',
    speed: 30,
    rest: [3, 7],
    greet: 'Curious about something? I match you with colleges and study spots.',
    tooltipHint: 'Ask about study spots & peers',
    clickAction: 'idea',
    hoverIcon: 'CircleHelp',
    defaultOffset: { xRel: -76, y: 345 },
  },
  {
    id: 'environment',
    name: 'Eco Guardian',
    alias: 'guardian',
    role: 'Campus Climate & Study Spots',
    colorName: 'MATCHA',
    colorCode: '#5D673B',
    accentCode: '#838F58',
    lightBg: '#F5F7ED',
    img: '/mascot-art/guardian.png',
    bodyImg: '/mascot-art/guardian_body.png',
    eyesImg: '/mascot-art/guardian_eyes_open.png',
    sleepEyesImg: '/mascot-art/guardian_eyes.png',
    speed: 15,
    rest: [4, 9],
    greet: 'Mmm... oh, hello! Ask me about air quality or quiet study spots.',
    tooltipHint: 'Ask about AQI & campus air',
    clickAction: 'sprout',
    hoverIcon: 'Leaf',
    defaultOffset: { xRel: -76, y: 460 },
  },
]

const ACTIONS = {
  traffic: [
    { n: 'patrol', w: 3, move: { d: 5000 } },
    { n: 'scan', w: 2, d: 1800, say: 'Scanning...', icon: 'Eye' },
    { n: 'honk', w: 2, d: 900, say: 'Beep beep!', icon: 'Car' },
    { n: 'dash', w: 1.5, move: { mode: 'dash', mult: 2.8, d: 1800 }, icon: 'ArrowUp' },
    { n: 'stop', w: 1.5, d: 1600, say: 'Stop!', icon: 'OctagonAlert' },
    { n: 'hop', w: 1.5, d: 1000, icon: 'Gauge' },
  ],
  events: [
    { n: 'skip', w: 3, move: { mode: 'skip', mult: 1.4, d: 4500 } },
    { n: 'wave', w: 2, d: 1800, say: 'Hi there!', icon: 'Hand' },
    { n: 'cheer', w: 2, d: 1100, icon: 'PartyPopper' },
    { n: 'spin', w: 1.5, d: 900, icon: 'Flame' },
    { n: 'hearts', w: 1.5, d: 1500, icon: 'Heart' },
    { n: 'giggle', w: 1.5, d: 900, say: 'Hehe!' },
  ],
  student: [
    { n: 'shuffle', w: 3, move: { d: 5000 } },
    { n: 'tilt', w: 2, d: 1800, icon: 'CircleHelp' },
    { n: 'idea', w: 2, d: 1000, icon: 'Lightbulb' },
    { n: 'read', w: 1.5, d: 2400, icon: 'BookOpen' },
    { n: 'ponder', w: 1.5, d: 2000, say: 'Hmm...' },
    { n: 'nod', w: 1.5, d: 1200, say: 'Got it!' },
  ],
  environment: [
    { n: 'snooze', w: 3, d: 3000, icon: 'Moon' },
    { n: 'stretch', w: 2, d: 2200, say: 'Yawn~' },
    { n: 'scoot', w: 2, move: { mode: 'scoot', mult: 1.5, d: 3800 } },
    { n: 'leaves', w: 1.5, d: 1400, icon: 'Leaf' },
    { n: 'sprout', w: 1.5, d: 1000, icon: 'Sprout' },
    { n: 'startle', w: 1, d: 1200, say: '!?' },
  ],
}

export default function DraggableAgentCompanions({ onOpenChat, signals = {}, onStartTour }) {
  // Always start neatly aligned in a single vertical line on entry across every page
  const [positions, setPositions] = useState(() => getSingleLineDockPositions())

  useEffect(() => {
    try {
      LEGACY_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k))
      localStorage.removeItem(STORAGE_KEY)
    } catch {}
    // Preload mascot body, open-eye, and sleep-eye assets so swapping states never flickers or breaks
    if (typeof Image !== 'undefined') {
      MASCOT_CONFIGS.forEach((ag) => {
        ;[ag.bodyImg, ag.eyesImg, ag.sleepEyesImg].forEach((src) => {
          if (!src) return
          const img = new Image()
          img.src = src
        })
      })
    }
  }, [])

  const [activeDragId, setActiveDragId] = useState(null)
  const [dragTilt, setDragTilt] = useState(0)
  const [hoveredAgent, setHoveredAgent] = useState(null)
  const [isRoaming, setIsRoaming] = useState(false)
  const [isVisible, setIsVisible] = useState(true)
  const [showActionMenu, setShowActionMenu] = useState(false)
  const actionMenuRef = useRef(null)

  // Close action menu on click outside or Escape
  useEffect(() => {
    if (!showActionMenu) return

    const handleClickOutside = (e) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) {
        setShowActionMenu(false)
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowActionMenu(false)
      }
    }

    document.addEventListener('pointerdown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [showActionMenu])

  const [snapIndicator, setSnapIndicator] = useState(null)

  const lastTouchRef = useRef({
    traffic: Date.now(),
    events: Date.now(),
    student: Date.now(),
    environment: Date.now(),
  })
  const nextSleepWindowRef = useRef({
    traffic: Date.now() + 45000 + Math.random() * 45000,
    events: Date.now() + 55000 + Math.random() * 45000,
    student: Date.now() + 50000 + Math.random() * 45000,
    environment: Date.now() + 35000 + Math.random() * 35000,
  })

  // Random sleep states across all 4 mascots (hover/click wakes any mascot calmly)
  const [sleepStates, setSleepStates] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const p = new URLSearchParams(window.location.search)
        if (p.get('sleep') === 'true') {
          return { traffic: true, events: true, student: true, environment: true }
        }
        if (p.get('sleep') === 'false') {
          return { traffic: false, events: false, student: false, environment: false }
        }
      }
    } catch {}
    return { traffic: false, events: false, student: false, environment: false }
  })
  const sleepStatesRef = useRef(sleepStates)
  useEffect(() => {
    sleepStatesRef.current = sleepStates
  }, [sleepStates])
  const mascotDomRefs = useRef({})

  const ptrRef = useRef({ x: -999, y: -999 })

  const roamStatesRef = useRef((() => {
    const H = typeof window !== 'undefined' ? window.innerHeight : 800
    const W = typeof window !== 'undefined' ? window.innerWidth : 1200
    const maxY = Math.max(TOP_OFFSET, H - MASCOT_SIZE - MARGIN - 28)
    const side = Math.min(Math.max(240, (maxY - TOP_OFFSET) * 0.85), 520)
    const bottomSpan = Math.max(Math.max(100, W - MASCOT_SIZE - 2 * MARGIN), 100)
    // Start nicely spaced along the right edge dock band so they begin gliding & hopping immediately
    return {
      traffic: { s: side + bottomSpan + Math.round(side * 0.88), dir: -1, phase: 'act', t: 1.8, mul: 1.15, mode: 'skip', walk: true, lastFx: 0 },
      events: { s: side + bottomSpan + Math.round(side * 0.65), dir: 1, phase: 'act', t: 2.2, mul: 1.2, mode: 'skip', walk: true, lastFx: 0 },
      student: { s: side + bottomSpan + Math.round(side * 0.40), dir: -1, phase: 'act', t: 1.6, mul: 1.0, mode: 'walk', walk: true, lastFx: 0 },
      environment: { s: side + bottomSpan + Math.round(side * 0.16), dir: 1, phase: 'act', t: 2.0, mul: 1.1, mode: 'scoot', walk: true, lastFx: 0 },
    }
  })())

  const dragRef = useRef({
    agentId: null,
    startX: 0,
    startY: 0,
    startPosX: 0,
    startPosY: 0,
    lastClientX: 0,
    hasMoved: false,
  })

  // Calmly wake up a specific agent (no jump, no popup text or emojis)
  const wakeUpAgent = useCallback((agentId) => {
    const now = Date.now()
    if (lastTouchRef.current) {
      lastTouchRef.current[agentId] = now
    }
    if (nextSleepWindowRef.current) {
      nextSleepWindowRef.current[agentId] = now + 50000 + Math.random() * 55000
    }
    setSleepStates((prev) => ({ ...prev, [agentId]: false }))
  }, [])

  // Trigger mascot movement action silently (no popup text or icon badges)
  const playMascotAction = useCallback((agentId, actionName) => {
    const list = ACTIONS[agentId] || []
    const act = list.find((x) => x.n === actionName) || list[0]
    if (!act) return

    const rState = roamStatesRef.current[agentId]
    if (rState) {
      rState.phase = 'act'
      if (act.move) {
        rState.walk = true
        rState.mode = act.move.mode || 'walk'
        rState.mul = act.move.mult || 1
        rState.t = (act.move.d || 3000) / 1000
      } else {
        rState.walk = false
        rState.mode = ''
        rState.t = (act.d || 1500) / 1000
      }
    }
  }, [])

  // Track global pointer move for 60fps cursor eye-tracking (zero jumps, zero text/emoji popups)
  useEffect(() => {
    const handleGlobalPointer = (e) => {
      ptrRef.current = { x: e.clientX, y: e.clientY }

      MASCOT_CONFIGS.forEach((agent) => {
        if (sleepStatesRef.current[agent.id]) return
        const el = mascotDomRefs.current[agent.id]
        if (!el) return
        const rect = el.getBoundingClientRect()
        const centerX = rect.left + rect.width / 2
        const centerY = rect.top + rect.height * 0.45
        const dx = e.clientX - centerX
        const dy = e.clientY - centerY

        const eyeMaxX = 6.2
        const eyeMaxY = 4.8
        const normDist = Math.hypot(dx, dy, 45)
        const eyeX = (dx / normDist) * eyeMaxX
        const eyeY = (dy / normDist) * eyeMaxY

        el.style.setProperty('--eye-x', `${eyeX.toFixed(2)}px`)
        el.style.setProperty('--eye-y', `${eyeY.toFixed(2)}px`)
      })
    }

    window.addEventListener('pointermove', handleGlobalPointer, { passive: true })
    return () => {
      window.removeEventListener('pointermove', handleGlobalPointer)
    }
  }, [])

  // Mascots stay awake most of the time and occasionally take a brief nap (at most 1 sleeping at once)
  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search)
      if (p.get('sleep') === 'false' || p.get('sleep') === 'true') return undefined
    } catch {}

    const sleepCheckInterval = setInterval(() => {
      const now = Date.now()
      let currentlySleeping = MASCOT_CONFIGS.filter((m) => sleepStatesRef.current[m.id]).length

      MASCOT_CONFIGS.forEach((ag) => {
        const isAsleep = Boolean(sleepStatesRef.current[ag.id])
        const targetAt = nextSleepWindowRef.current[ag.id] || now + 45000
        if (now < targetAt) return

        if (!isAsleep) {
          // Only let one mascot nap occasionally at a time so the crew stays lively
          if (currentlySleeping >= 1 || Math.random() > 0.35) {
            nextSleepWindowRef.current[ag.id] = now + 25000 + Math.random() * 30000
            return
          }
          currentlySleeping += 1
          setSleepStates((prev) => (prev[ag.id] ? prev : { ...prev, [ag.id]: true }))
          const el = mascotDomRefs.current[ag.id]
          if (el) {
            el.style.setProperty('--eye-x', '0px')
            el.style.setProperty('--eye-y', '0px')
          }
          const napDuration = 6000 + Math.random() * 5000
          nextSleepWindowRef.current[ag.id] = now + napDuration
        } else {
          // Wake up cleanly and stay awake for ~1–2 minutes
          currentlySleeping = Math.max(0, currentlySleeping - 1)
          setSleepStates((prev) => (!prev[ag.id] ? prev : { ...prev, [ag.id]: false }))
          nextSleepWindowRef.current[ag.id] = now + 55000 + Math.random() * 65000
        }
      })
    }, 2000)

    return () => clearInterval(sleepCheckInterval)
  }, [])

  // Keep strictly within screen on window resize
  useEffect(() => {
    const handleResize = () => {
      const W = window.innerWidth || 1200
      const H = window.innerHeight || 800
      const maxX = Math.max(MARGIN, W - MASCOT_SIZE - MARGIN)
      const maxY = Math.max(TOP_OFFSET, H - MASCOT_SIZE - MARGIN - 30)

      setPositions((prev) => {
        let changed = false
        const next = { ...prev }
        Object.keys(next).forEach((k) => {
          const cur = next[k]
          if (cur) {
            const clampedX = Math.max(MARGIN, Math.min(maxX, cur.x))
            const minClampY = cur.anchored ? -2 : TOP_OFFSET
            const clampedY = Math.max(minClampY, Math.min(maxY, cur.y))
            if (clampedX !== cur.x || clampedY !== cur.y) {
              next[k] = { ...cur, x: clampedX, y: clampedY }
              changed = true
            }
          }
        })
        return changed ? next : prev
      })
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Autonomous Roaming Animation Loop
  useEffect(() => {
    if (!isRoaming) return

    let animId
    let lastTime = performance.now()

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      const W = window.innerWidth || 1200
      const H = window.innerHeight || 800
      const S = MASCOT_SIZE
      const minX = MARGIN
      const maxX = Math.max(minX, W - S - MARGIN)
      const minY = TOP_OFFSET
      const maxY = Math.max(minY, H - S - MARGIN - 28) // Stays well above bottom dock

      const side = Math.min(Math.max(240, (maxY - minY) * 0.85), 520)
      const bottomSpan = Math.max(maxX - minX, 100)
      const totalPath = 2 * side + bottomSpan

      setPositions((prev) => {
        let changed = false
        const next = { ...prev }

        MASCOT_CONFIGS.forEach((cfg) => {
          const id = cfg.id
          if (activeDragId === id) return

          const cur = prev[id] || { x: maxX, y: maxY }
          if (cur.anchored) {
            // Mascot is anchored on a border or ledge by the user: preserve exact position!
            return
          }
          const rState = roamStatesRef.current[id]
          if (!rState) return

          rState.t -= dt
          if (rState.t <= 0) {
            if (rState.phase === 'act') {
              rState.phase = 'rest'
              rState.walk = false
              rState.mode = ''
              const minRest = Math.max(1.2, cfg.rest[0] * 0.55)
              const maxRest = Math.max(2.6, cfg.rest[1] * 0.6)
              rState.t = minRest + Math.random() * (maxRest - minRest)
            } else {
              rState.phase = 'act'
              const acts = ACTIONS[id] || []
              const tot = acts.reduce((acc, a) => acc + (a.w || 1), 0)
              let r = Math.random() * tot
              let picked = acts[0]
              for (let i = 0; i < acts.length; i++) {
                r -= acts[i].w || 1
                if (r <= 0) {
                  picked = acts[i]
                  break
                }
              }

              if (picked.move) {
                rState.walk = true
                rState.mode = picked.move.mode || 'walk'
                rState.mul = picked.move.mult || 1.1
                rState.t = (picked.move.d || 3600) / 1000
                rState.dir = Math.random() < 0.5 ? -1 : 1
              } else {
                rState.walk = false
                rState.mode = ''
                rState.t = (picked.d || 1300) / 1000
              }
            }
          }

          // Keep sleeping agent peacefully settled in place
          if (sleepStatesRef.current[id]) return

          if (rState.walk) {
            rState.s += rState.dir * cfg.speed * rState.mul * dt
            if (rState.s < 0) {
              rState.s = 0
              rState.dir = 1
            }
            if (rState.s > totalPath) {
              rState.s = totalPath
              rState.dir = -1
            }
          }

          // Strict bounded perimeter mapping
          const s = rState.s
          let x, y
          if (s < side) {
            // Left edge
            x = minX
            y = maxY - (side - s)
          } else if (s < side + bottomSpan) {
            // Bottom floor
            x = minX + (s - side)
            y = maxY
          } else {
            // Right edge
            x = maxX
            y = maxY - (s - side - bottomSpan)
          }

          // Guaranteed clamping within visible canvas
          const clampedX = Math.max(minX, Math.min(maxX, Math.round(x)))
          const clampedY = Math.max(minY, Math.min(maxY, Math.round(y)))

          next[id] = {
            ...cur,
            x: clampedX,
            y: clampedY,
            r: 0,
            walk: rState.walk,
            mode: rState.mode,
          }
          changed = true
        })

        return changed ? next : prev
      })

      animId = requestAnimationFrame(tick)
    }

    animId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(animId)
  }, [isRoaming, activeDragId])

  // Drag: Pointer Down
  const handlePointerDown = (agentId, e) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)

    const currentPos = positions[agentId] || { x: 100, y: 100 }
    dragRef.current = {
      agentId,
      startX: e.clientX,
      startY: e.clientY,
      startPosX: currentPos.x,
      startPosY: currentPos.y,
      lastClientX: e.clientX,
      hasMoved: false,
    }

    setActiveDragId(agentId)
    setDragTilt(0)
  }

  // Drag: Pointer Move
  const handlePointerMove = (e) => {
    if (!dragRef.current.agentId) return

    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY

    if (!dragRef.current.hasMoved && Math.hypot(dx, dy) > 4) {
      dragRef.current.hasMoved = true
    }

    if (dragRef.current.hasMoved) {
      const vx = e.clientX - dragRef.current.lastClientX
      dragRef.current.lastClientX = e.clientX
      const tilt = Math.max(-16, Math.min(16, vx * 1.5))
      setDragTilt(tilt)

      const W = window.innerWidth || 1200
      const H = window.innerHeight || 800
      const minX = 6
      const maxX = Math.max(minX, W - MASCOT_SIZE - 6)
      const minY = -2
      const maxY = Math.max(minY, H - MASCOT_SIZE - 8)

      const rawX = dragRef.current.startPosX + dx
      const rawY = dragRef.current.startPosY + dy

      // Magnetic snap detection to any line, card border, or shelf
      const snap = findClosestLedge(rawX, rawY, MASCOT_SIZE)
      const finalY = snap ? snap.y : Math.max(minY, Math.min(maxY, rawY))
      const finalX = Math.max(minX, Math.min(maxX, rawX))

      setSnapIndicator(snap ? { id: dragRef.current.agentId, ...snap } : null)

      setPositions((prev) => ({
        ...prev,
        [dragRef.current.agentId]: {
          ...(prev[dragRef.current.agentId] || {}),
          x: finalX,
          y: finalY,
          r: 0,
          walk: false,
          anchored: true,
          snappedLedge: snap ? snap.name : null,
        },
      }))
    }
  }

  // Drag: Pointer Up (Release or Click)
  const handlePointerUp = (agentId, e) => {
    if (!dragRef.current.agentId) return

    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {}

    const wasRealDrag = dragRef.current.hasMoved
    dragRef.current.agentId = null
    setActiveDragId(null)
    setDragTilt(0)
    setSnapIndicator(null)

    if (wasRealDrag) {
      setPositions((prev) => {
        const next = {
          ...prev,
          [agentId]: {
            ...(prev[agentId] || {}),
            anchored: true,
          },
        }
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        } catch {}
        return next
      })
    } else {
      lastTouchRef.current[agentId] = Date.now()
      if (sleepStates[agentId]) {
        wakeUpAgent(agentId)
      }
      if (onOpenChat) {
        onOpenChat(agentId)
      }
    }
  }

  // Hover enter: calmly wake if asleep (no jump, no text or emoji popups)
  const handlePointerEnter = (agentId) => {
    setHoveredAgent(agentId)
    lastTouchRef.current[agentId] = Date.now()
    if (sleepStates[agentId]) {
      wakeUpAgent(agentId)
    }
  }

  const handlePointerLeave = () => {
    setHoveredAgent(null)
  }

  // Dock companions neatly on right edge (single vertical line)
  const resetToDock = () => {
    const docked = getSingleLineDockPositions()
    setPositions(docked)
    setIsRoaming(false)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(docked))
    } catch {}
  }

  // Scatter companions directly onto visible card tops or clean screen corners
  const scatterCompanions = () => {
    const W = window.innerWidth || 1200
    const H = window.innerHeight || 800
    const cards = Array.from(document.querySelectorAll('[data-snap-ledge], .glass-card'))
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 180 && r.top > 90 && r.top < H - 100)

    const fallbackSlots = [
      { x: Math.round(W - MASCOT_SIZE - 26), y: 120 },
      { x: Math.round(W - MASCOT_SIZE - 108), y: 140 },
      { x: Math.round(W - MASCOT_SIZE - 26), y: Math.max(240, H - 200) },
      { x: Math.round(W - MASCOT_SIZE - 110), y: Math.max(240, H - 180) },
    ]

    const pickPos = (idx) => {
      const card = cards[idx]
      if (card) {
        return {
          x: Math.round(Math.min(W - MASCOT_SIZE - 16, card.right - MASCOT_SIZE - 18)),
          y: Math.round(card.top - MASCOT_SIZE + 8),
        }
      }
      return fallbackSlots[idx]
    }

    const scattered = {}
    MASCOT_CONFIGS.forEach((cfg, idx) => {
      const p = pickPos(idx)
      scattered[cfg.id] = {
        x: p.x,
        y: p.y,
        r: 0,
        walk: false,
        anchored: true,
        snappedLedge: 'card-top',
      }
    })
    setPositions(scattered)
    setIsRoaming(false)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(scattered))
    } catch {}
  }

  // Toggle roaming: release anchor if turning roam on
  const toggleRoam = () => {
    if (isRoaming) {
      setIsRoaming(false)
    } else {
      setIsRoaming(true)
      setPositions((prev) => {
        const next = { ...prev }
        Object.keys(next).forEach((k) => {
          next[k] = { ...next[k], anchored: false }
        })
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        } catch {}
        return next
      })
    }
  }

  // Mobile viewport detection: disable and hide roaming/floating mascots on mobile phones
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth <= 768
    }
    return false
  })

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  if (isMobile) {
    return (
      <div
        aria-label="Belagavi AI Guides"
        style={{
          position: 'fixed',
          bottom: '70px',
          right: '12px',
          zIndex: 9985,
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '5px 8px',
          borderRadius: '999px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.14)',
          backdropFilter: 'blur(8px)',
        }}
      >
        {MASCOT_CONFIGS.map((agent, idx) => (
          <button
            key={agent.id}
            type="button"
            onClick={() => {
              if (onOpenChat) onOpenChat(agent.id)
            }}
            title={agent.name}
            aria-label={`Chat with ${agent.name}`}
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              border: `1.5px solid ${agent.colorCode}44`,
              backgroundColor: agent.lightBg,
              padding: '2px',
              cursor: 'pointer',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div className="upm-bob" style={{ width: '28px', height: '28px', '--blink-delay': `${-(idx * 1.15).toFixed(2)}s` }}>
              <img src={agent.bodyImg || agent.img} alt={agent.name} className="upm-img-body" draggable={false} />
              {agent.eyesImg && (
                <div className="upm-eye-blink-layer">
                  <img src={agent.eyesImg} alt="" aria-hidden="true" className="upm-img-eyes" draggable={false} />
                </div>
              )}
            </div>
          </button>
        ))}
      </div>
    )
  }

  if (!isVisible) {
    return (
      <button
        onClick={() => setIsVisible(true)}
        title="Show Living Mascots"
        style={{
          position: 'fixed',
          bottom: '18px',
          right: '24px',
          zIndex: 9995,
          backgroundColor: '#FFFFFF',
          border: '1.5px solid var(--border-hairline)',
          borderRadius: '999px',
          padding: '6px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12)',
          cursor: 'pointer',
          fontSize: '11px',
          fontWeight: 700,
          color: 'var(--text-primary)',
        }}
      >
        <Bot size={13} color="#930400" />
        <span>Show Mascots</span>
      </button>
    )
  }

  return (
    <>
      {/* 1. The 4 Living Mascot Characters */}
      <div style={{ position: 'relative', zIndex: 9990 }}>
        {MASCOT_CONFIGS.map((agent) => {
          const pos = positions[agent.id] || { x: MARGIN, y: MARGIN, r: 0, walk: false, mode: '' }
          const isDragging = activeDragId === agent.id
          const isHovered = hoveredAgent === agent.id
          const isAsleep = Boolean(sleepStates[agent.id])
          const agentIndex = MASCOT_CONFIGS.findIndex((m) => m.id === agent.id)

          // Dynamic Cursor Tracking & Look Angle (only active when awake)
          const centerHalf = MASCOT_SIZE / 2
          const dx = ptrRef.current.x - (pos.x + centerHalf)
          const dy = ptrRef.current.y - (pos.y + centerHalf)

          let eyeX = 0
          let eyeY = 0

          if (!isAsleep && ptrRef.current.x >= 0) {
            const eyeMaxX = 6.2
            const eyeMaxY = 4.8
            const normDist = Math.hypot(dx, dy, 45)
            eyeX = (dx / normDist) * eyeMaxX
            eyeY = (dy / normDist) * eyeMaxY
          }

          const motionClass = isDragging
            ? 'dragging'
            : isAsleep
            ? 'sleeping'
            : isHovered
            ? 'hover'
            : pos.walk
            ? pos.mode || 'walk'
            : ''

          return (
            <div
              key={agent.id}
              ref={(el) => { mascotDomRefs.current[agent.id] = el }}
              className={`upm-mascot-container ${motionClass}`}
              style={{
                left: `${pos.x}px`,
                top: `${pos.y}px`,
                width: `${MASCOT_SIZE}px`,
                height: `${MASCOT_SIZE}px`,
                '--mascot-accent': agent.colorCode,
                '--eye-x': `${eyeX.toFixed(2)}px`,
                '--eye-y': `${eyeY.toFixed(2)}px`,
                '--bob-delay': `${-(agentIndex * 0.65).toFixed(2)}s`,
                '--blink-delay': `${-(agentIndex * 1.15).toFixed(2)}s`,
              }}
              onPointerDown={(e) => handlePointerDown(agent.id, e)}
              onPointerMove={handlePointerMove}
              onPointerUp={(e) => handlePointerUp(agent.id, e)}
              onPointerEnter={() => handlePointerEnter(agent.id)}
              onPointerLeave={handlePointerLeave}
            >
              {/* Floating Zzz Sleep Indicator */}
              {isAsleep && (
                <div className="upm-sleep-indicator" style={{ color: agent.colorCode }}>
                  <span style={{ fontSize: '13px' }}>Z</span>
                  <span style={{ fontSize: '10px' }}>z</span>
                  <span style={{ fontSize: '8px' }}>z</span>
                </div>
              )}

              {/* Dual-Layer Living Clay Mascot: Body + Moving Eyes */}
              <div className="upm-bob">
                {/* 1. Mascot Clay Body with Clean Face Mask */}
                <img
                  src={agent.bodyImg || agent.img}
                  alt={agent.name}
                  className="upm-img-body"
                  draggable={false}
                  onError={(e) => {
                    if (agent.img && e.currentTarget.dataset.fallbackApplied !== '1') {
                      e.currentTarget.dataset.fallbackApplied = '1'
                      e.currentTarget.src = agent.img
                    }
                  }}
                />

                {/* 2. Authentic Living Eyes (Blinks naturally + Glides across face following cursor) */}
                {!isAsleep && agent.eyesImg && (
                  <div className="upm-eye-blink-layer">
                    <img
                      src={agent.eyesImg}
                      alt=""
                      aria-hidden="true"
                      className="upm-img-eyes"
                      draggable={false}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  </div>
                )}

                {/* 3. Sleeping Eyes for Sleeping Mascot (aligned per mascot) */}
                {isAsleep && agent.sleepEyesImg && (
                  <img
                    src={agent.sleepEyesImg}
                    alt=""
                    aria-hidden="true"
                    className="upm-img-eyes sleeping"
                    draggable={false}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                )}
              </div>

              {/* Perched Ground Shadow when sitting on line/border */}
              <div
                style={{
                  position: 'absolute',
                  bottom: '2px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: '38px',
                  height: '4px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(0, 0, 0, 0.12)',
                  filter: 'blur(1px)',
                  pointerEvents: 'none',
                }}
              />
            </div>
          )
        })}
      </div>

      {/* 2. Magnetic Snap Ledge Glowing Indicator Line */}
      {snapIndicator && (
        <div
          style={{
            position: 'fixed',
            left: `${snapIndicator.left}px`,
            top: `${snapIndicator.lineY - 1}px`,
            width: `${snapIndicator.right - snapIndicator.left}px`,
            height: '3px',
            backgroundColor: 'var(--agent-traffic)',
            boxShadow: '0 0 12px rgba(147, 4, 0, 0.75)',
            borderRadius: '2px',
            zIndex: 9988,
            pointerEvents: 'none',
            transition: 'all 0.08s ease',
          }}
        />
      )}
    </>
  )
}
