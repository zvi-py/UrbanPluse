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
} from 'lucide-react'
import '../mascots.css'

/**
 * DraggableAgentCompanions.jsx
 *
 * Implements the 4 living 3D mascot companions across the UrbanPulse dashboard.
 * - Reduced compact size (60px) so they never clutter or obstruct UI.
 * - Strict viewport boundary clamping so they NEVER get off-screen.
 * - Smooth edge & floor roaming, walking, and comic animations.
 * - Free drag-and-drop anywhere across the dashboard.
 * - Click opens the specialized Belagavi domain chatbot.
 * - Lucide icons and clean CSS only (no emojis, no sparkles).
 */

const STORAGE_KEY = 'urbanpulse_companion_positions_v5'
const MASCOT_SIZE = 60
const MARGIN = 14
const TOP_OFFSET = 66 // Keep clear of top navigation bar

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
      const bottomDiff = Math.abs(mascotBottom - rect.bottom)
      if (bottomDiff < minDiff && bottomDiff < 20) {
        minDiff = bottomDiff
        closest = {
          y: Math.round(rect.bottom - mascotSize + 6),
          lineY: rect.bottom,
          left: Math.max(0, rect.left),
          right: Math.min(window.innerWidth || 1200, rect.right),
          name: 'border-bottom',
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
    speed: 40,
    rest: [3, 7],
    eyeLeft: { x: 38.4, y: 52.0, w: 14, h: 18 },
    eyeRight: { x: 72.3, y: 43.5, w: 12, h: 16 },
    greet: 'Eyes on the road! Ask me about congestion or detours.',
    clickAction: 'honk',
    hoverIcon: 'Eye',
    defaultOffset: { xRel: -76, y: 80 },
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
    speed: 36,
    rest: [2.5, 6],
    eyeLeft: { x: 38.0, y: 48.0, w: 12, h: 12 },
    eyeRight: { x: 64.0, y: 42.0, w: 12, h: 12 },
    greet: 'Hi hi! Looking for events or crowds nearby? I can help!',
    clickAction: 'cheer',
    hoverIcon: 'Heart',
    defaultOffset: { xRel: -76, y: 165 },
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
    speed: 30,
    rest: [3, 7],
    eyeLeft: { x: 39.2, y: 51.6, w: 13, h: 16 },
    eyeRight: { x: 67.5, y: 45.0, w: 11, h: 15 },
    greet: 'Curious about something? I match you with colleges and study spots.',
    clickAction: 'idea',
    hoverIcon: 'CircleHelp',
    defaultOffset: { xRel: -76, y: 250 },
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
    speed: 15,
    rest: [4, 9],
    eyeLeft: { x: 28.0, y: 64.0, w: 12, h: 10 },
    eyeRight: { x: 50.0, y: 66.0, w: 12, h: 10 },
    greet: 'Mmm... oh, hello! Ask me about air quality or quiet study spots.',
    clickAction: 'sprout',
    hoverIcon: 'Leaf',
    defaultOffset: { xRel: -76, y: 335 },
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

export default function DraggableAgentCompanions({ onOpenChat, signals = {} }) {
  const [positions, setPositions] = useState(() => {
    const width = typeof window !== 'undefined' ? window.innerWidth : 1200
    const height = typeof window !== 'undefined' ? window.innerHeight : 800
    const maxX = Math.max(MARGIN, width - MASCOT_SIZE - MARGIN)
    const maxY = Math.max(TOP_OFFSET, height - MASCOT_SIZE - MARGIN - 30)

    const initial = {
      traffic: {
        x: Math.min(maxX, Math.max(MARGIN, 280)),
        y: 308,
        r: 0,
        anchored: true,
        snappedLedge: 'search-filter',
      },
      events: {
        x: Math.min(maxX, Math.max(MARGIN, 280)),
        y: 72,
        r: 0,
        anchored: true,
        snappedLedge: 'main-banner',
      },
      student: {
        x: 82,
        y: Math.min(maxY, 560),
        r: 0,
        anchored: true,
        snappedLedge: 'sidebar-shelf',
      },
      environment: {
        x: Math.min(maxX, Math.max(MARGIN, width - 420)),
        y: 375,
        r: 0,
        anchored: true,
        snappedLedge: 'commute-card',
      },
    }

    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        Object.keys(parsed).forEach((k) => {
          if (parsed[k]?.x !== undefined && parsed[k]?.y !== undefined) {
            initial[k] = {
              ...initial[k],
              x: parsed[k].x,
              y: parsed[k].y,
              anchored: parsed[k].anchored !== undefined ? parsed[k].anchored : true,
              snappedLedge: parsed[k].snappedLedge || null,
            }
          }
        })
      }
    } catch {}

    return initial
  })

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

  const [sayBubbles, setSayBubbles] = useState({})
  const [particles, setParticles] = useState([])

  // Pet Sleep & Idle States
  const [sleepStates, setSleepStates] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const p = new URLSearchParams(window.location.search)
        if (p.get('sleep') === 'true') {
          return { traffic: true, events: true, student: true, environment: true }
        }
      }
    } catch {}
    return { traffic: false, events: false, student: false, environment: false }
  })
  const lastActivityRef = useRef(
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('sleep') === 'true'
      ? 0
      : Date.now()
  )
  const hasSpokenSleepRef = useRef({})
  const sleepStatesRef = useRef(sleepStates)
  useEffect(() => {
    sleepStatesRef.current = sleepStates
  }, [sleepStates])
  const mascotDomRefs = useRef({})

  const ptrRef = useRef({ x: -999, y: -999 })

  const roamStatesRef = useRef({
    traffic: { s: 180, dir: 1, phase: 'rest', t: 2.0, mul: 1, mode: '', walk: false, lastFx: 0 },
    events: { s: 420, dir: 1, phase: 'rest', t: 3.5, mul: 1, mode: '', walk: false, lastFx: 0 },
    student: { s: 680, dir: -1, phase: 'rest', t: 4.0, mul: 1, mode: '', walk: false, lastFx: 0 },
    environment: { s: 940, dir: 1, phase: 'rest', t: 5.0, mul: 1, mode: '', walk: false, lastFx: 0 },
  })

  const dragRef = useRef({
    agentId: null,
    startX: 0,
    startY: 0,
    startPosX: 0,
    startPosY: 0,
    lastClientX: 0,
    hasMoved: false,
  })

  // Speech bubble helper
  const triggerSay = useCallback((agentId, text) => {
    const id = Date.now() + Math.random()
    setSayBubbles((prev) => ({ ...prev, [agentId]: { text, id } }))
    setTimeout(() => {
      setSayBubbles((prev) => {
        if (prev[agentId]?.id === id) {
          const next = { ...prev }
          delete next[agentId]
          return next
        }
        return prev
      })
    }, 2000)
  }, [])

  // Lucide Icon particle helper
  const triggerParticle = useCallback((agentId, iconName, count = 1) => {
    const newItems = []
    for (let i = 0; i < count; i++) {
      newItems.push({
        id: `${Date.now()}-${Math.random()}`,
        agentId,
        icon: iconName,
      })
    }
    setParticles((prev) => [...prev, ...newItems])
    setTimeout(() => {
      const ids = new Set(newItems.map((n) => n.id))
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)))
    }, 1500)
  }, [])

  // Trigger mascot action
  const playMascotAction = useCallback((agentId, actionName) => {
    const list = ACTIONS[agentId] || []
    const act = list.find((x) => x.n === actionName) || list[0]
    if (!act) return

    if (act.say) triggerSay(agentId, act.say)
    if (act.icon) triggerParticle(agentId, act.icon, 1)

    const rState = roamStatesRef.current[agentId]
    if (rState) {
      rState.phase = 'act'
      if (act.move) {
        rState.walk = true
        rState.mode = act.move.mode || ''
        rState.mul = act.move.mult || 1
        rState.t = (act.move.d || 3000) / 1000
      } else {
        rState.walk = false
        rState.mode = ''
        rState.t = (act.d || 1500) / 1000
      }
    }
  }, [triggerSay, triggerParticle])

  // Track global pointer move for cursor gaze and waking up nearby pets
  useEffect(() => {
    const handleGlobalPointer = (e) => {
      ptrRef.current = { x: e.clientX, y: e.clientY }
      lastActivityRef.current = Date.now()

      // Real-time 60fps eye pupil tracking directly towards cursor (body stays stationary):
      MASCOT_CONFIGS.forEach((agent) => {
        if (sleepStatesRef.current[agent.id]) return
        const el = mascotDomRefs.current[agent.id]
        if (!el) return
        const rect = el.getBoundingClientRect()
        const centerX = rect.left + rect.width / 2
        const centerY = rect.top + rect.height / 2
        const dx = e.clientX - centerX
        const dy = e.clientY - centerY

        // Dynamic pupil gaze movement (up to 4px within eye socket towards cursor)
        const maxEye = 4.0
        const eyeDx = Math.max(-maxEye, Math.min(maxEye, (dx / 220) * maxEye))
        const eyeDy = Math.max(-maxEye, Math.min(maxEye, (dy / 220) * maxEye))

        // Subtle head perspective tilt (NO body translation)
        const lookRY = Math.max(-14, Math.min(14, (dx / 320) * 14))
        const lookRX = Math.max(-10, Math.min(10, -(dy / 320) * 10))

        el.style.setProperty('--eye-dx', `${eyeDx.toFixed(1)}px`)
        el.style.setProperty('--eye-dy', `${eyeDy.toFixed(1)}px`)
        el.style.setProperty('--look-ry', `${lookRY.toFixed(1)}deg`)
        el.style.setProperty('--look-rx', `${lookRX.toFixed(1)}deg`)
        el.style.setProperty('--look-x', '0px')
        el.style.setProperty('--look-y', '0px')
      })

      // Wake up any sleeping pet if cursor comes close (within 120px)
      setSleepStates((prev) => {
        let changed = false
        const next = { ...prev }
        Object.keys(positions).forEach((id) => {
          if (prev[id]) {
            const p = positions[id]
            if (p) {
              const centerHalf = MASCOT_SIZE / 2
              const dx = e.clientX - (p.x + centerHalf)
              const dy = e.clientY - (p.y + centerHalf)
              if (Math.hypot(dx, dy) < 120) {
                next[id] = false
                changed = true
                delete hasSpokenSleepRef.current[id]
                triggerSay(id, 'Yawn~ Awake! ✨')
                triggerParticle(id, 'Heart', 1)
              }
            }
          }
        })
        return changed ? next : prev
      })
    }

    const handleGlobalActivity = () => {
      lastActivityRef.current = Date.now()
    }

    window.addEventListener('pointermove', handleGlobalPointer, { passive: true })
    window.addEventListener('keydown', handleGlobalActivity, { passive: true })
    window.addEventListener('click', handleGlobalActivity, { passive: true })

    return () => {
      window.removeEventListener('pointermove', handleGlobalPointer)
      window.removeEventListener('keydown', handleGlobalActivity)
      window.removeEventListener('click', handleGlobalActivity)
    }
  }, [positions, triggerSay, triggerParticle])

  // Idle Pet Sleep Loop: automatically fall asleep after inactivity
  useEffect(() => {
    const sleepCheckInterval = setInterval(() => {
      const now = Date.now()
      const idleTime = now - lastActivityRef.current

      // Sleep threshold: Eco Guardian loves snoozing (sleeps after 9s); others after 14s
      setSleepStates((prev) => {
        let changed = false
        const next = { ...prev }

        MASCOT_CONFIGS.forEach((agent) => {
          const timeout = agent.id === 'environment' ? 9000 : 14000
          const shouldSleep = idleTime > timeout

          if (shouldSleep && !prev[agent.id]) {
            next[agent.id] = true
            changed = true
            const el = mascotDomRefs.current[agent.id]
            if (el) {
              el.style.setProperty('--look-ry', '0deg')
              el.style.setProperty('--look-rx', '0deg')
              el.style.setProperty('--look-x', '0px')
              el.style.setProperty('--look-y', '0px')
            }
            if (!hasSpokenSleepRef.current[agent.id]) {
              hasSpokenSleepRef.current[agent.id] = true
              const sleepSounds = {
                traffic: 'Snooze mode... 💤',
                events: 'Nap time~ 💤',
                student: 'Brain resting... 💤',
                environment: 'Zzz... 🍃',
              }
              triggerSay(agent.id, sleepSounds[agent.id] || 'Zzz...')
            }
          }
        })

        return changed ? next : prev
      })
    }, 1000)

    return () => clearInterval(sleepCheckInterval)
  }, [triggerSay])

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
            const clampedY = Math.max(TOP_OFFSET, Math.min(maxY, cur.y))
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

      const side = Math.min((maxY - minY) * 0.55, 240)
      const bottomSpan = Math.max(maxX - minX, 100)
      const totalPath = 2 * side + bottomSpan

      setPositions((prev) => {
        let changed = false
        const next = { ...prev }

        MASCOT_CONFIGS.forEach((cfg) => {
          const id = cfg.id
          if (activeDragId === id) return

          const cur = prev[id] || { x: minX, y: maxY }
          if (cur.anchored) {
            // Mascot is anchored on a border or ledge by the user: preserve exact position!
            return
          }
          if (!rState) return

          rState.t -= dt
          if (rState.t <= 0) {
            if (rState.phase === 'act') {
              rState.phase = 'rest'
              rState.walk = false
              rState.mode = ''
              const minRest = cfg.rest[0]
              const maxRest = cfg.rest[1]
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
                rState.mode = picked.move.mode || ''
                rState.mul = picked.move.mult || 1
                rState.t = (picked.move.d || 4000) / 1000
                rState.dir = Math.random() < 0.5 ? -1 : 1
                if (picked.fx) triggerParticle(id, picked.fx.e, picked.fx.n || 1)
              } else {
                rState.walk = false
                rState.mode = ''
                rState.t = (picked.d || 1500) / 1000
                if (picked.say) triggerSay(id, picked.say)
                if (picked.fx) triggerParticle(id, picked.fx.e, picked.fx.n || 1)
              }
            }
          }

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
  }, [isRoaming, activeDragId, triggerSay, triggerParticle])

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
      const minY = 6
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
      lastActivityRef.current = Date.now()

      // If clicked while asleep, wake up first!
      if (sleepStates[agentId]) {
        setSleepStates((prev) => ({ ...prev, [agentId]: false }))
        delete hasSpokenSleepRef.current[agentId]
        triggerSay(agentId, 'Awake! ☀️')
        triggerParticle(agentId, 'Heart', 1)
        return
      }

      const cfg = MASCOT_CONFIGS.find((m) => m.id === agentId)
      if (cfg) {
        playMascotAction(agentId, cfg.clickAction)
      }
      if (onOpenChat) {
        onOpenChat(agentId)
      }
    }
  }

  // Hover enter: Petting or Waking up
  const handlePointerEnter = (agentId) => {
    setHoveredAgent(agentId)
    lastActivityRef.current = Date.now()

    if (sleepStates[agentId]) {
      // Wake up when touched!
      setSleepStates((prev) => ({ ...prev, [agentId]: false }))
      delete hasSpokenSleepRef.current[agentId]
      triggerSay(agentId, 'Yawn~ Awake! ✨')
      triggerParticle(agentId, 'Heart', 1)
      return
    }

    // Playful pet petting response when stroked
    const petSounds = {
      traffic: '*Vroom purr~* 🚗',
      events: '*Happy wiggles!* 💕',
      student: '*Curious chirp* 📚',
      environment: '*Soft purr* 🍃',
    }
    triggerSay(agentId, petSounds[agentId] || 'Hehe~')
    triggerParticle(agentId, 'Heart', 1)
  }

  const handlePointerLeave = () => {
    setHoveredAgent(null)
  }

  // Dock companions neatly on right edge
  const resetToDock = () => {
    const width = window.innerWidth || 1200
    const height = window.innerHeight || 800
    const maxX = Math.max(14, width - MASCOT_SIZE - 14)
    const maxY = Math.max(66, height - MASCOT_SIZE - 30)

    const docked = {}
    MASCOT_CONFIGS.forEach((ag) => {
      docked[ag.id] = {
        x: maxX,
        y: Math.max(66, Math.min(maxY, ag.defaultOffset.y)),
        r: 0,
        walk: false,
        anchored: true,
      }
    })
    setPositions(docked)
    setIsRoaming(false)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(docked))
    } catch {}
  }

  // Scatter companions directly onto the 4 target card borders/ledges
  const scatterCompanions = () => {
    const bannerEl = document.querySelector('[data-snap-ledge="main-banner"]')
    const searchEl = document.querySelector('[data-snap-ledge="search-filter"]')
    const shelfEl = document.querySelector('[data-snap-ledge="sidebar-shelf"]')
    const commuteEl = document.querySelector('[data-snap-ledge="commute-card"]')

    const bannerRect = bannerEl ? bannerEl.getBoundingClientRect() : { left: 260, top: 80 }
    const searchRect = searchEl ? searchEl.getBoundingClientRect() : { left: 260, top: 320 }
    const shelfRect = shelfEl ? shelfEl.getBoundingClientRect() : { left: 20, top: 560 }
    const commuteRect = commuteEl ? commuteEl.getBoundingClientRect() : { left: 880, top: 400 }

    const scattered = {
      traffic: {
        x: Math.round(searchRect.left + 24),
        y: Math.round(searchRect.top - MASCOT_SIZE + 6),
        r: 0,
        walk: false,
        anchored: true,
        snappedLedge: 'search-filter',
      },
      events: {
        x: Math.round(bannerRect.left + 24),
        y: Math.round(bannerRect.top - MASCOT_SIZE + 6),
        r: 0,
        walk: false,
        anchored: true,
        snappedLedge: 'main-banner',
      },
      student: {
        x: Math.round(shelfRect.left + 16),
        y: Math.round(shelfRect.top - MASCOT_SIZE + 6),
        r: 0,
        walk: false,
        anchored: true,
        snappedLedge: 'sidebar-shelf',
      },
      environment: {
        x: Math.round(commuteRect.left + 24),
        y: Math.round(commuteRect.top - MASCOT_SIZE + 6),
        r: 0,
        walk: false,
        anchored: true,
        snappedLedge: 'commute-card',
      },
    }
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

  if (isMobile) return null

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
          const bubble = sayBubbles[agent.id]
          const currentParticles = particles.filter((p) => p.agentId === agent.id)
          const hasSignal = Boolean(signals && signals[agent.id])

          // Dynamic Cursor Tracking & Look Angle (only active when awake)
          const centerHalf = MASCOT_SIZE / 2
          const dx = ptrRef.current.x - (pos.x + centerHalf)
          const dy = ptrRef.current.y - (pos.y + centerHalf)
          const dist = Math.hypot(dx, dy) || 1

          let lookRY = 0
          let lookRX = 0
          let lookX = 0
          let lookY = 0

          if (!isAsleep) {
            // Smooth angular gaze towards cursor (no body translation)
            lookRY = Math.max(-14, Math.min(14, (dx / 320) * 14))
            lookRX = Math.max(-10, Math.min(10, -(dy / 320) * 10))
            lookX = 0
            lookY = 0
          }

          const motionClass = isDragging
            ? 'dragging'
            : isAsleep
            ? 'sleeping'
            : isHovered
            ? 'petted'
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
                transform: `rotate(${isDragging ? dragTilt : 0}deg)`,
                '--mascot-accent': agent.colorCode,
                '--look-ry': `${lookRY.toFixed(1)}deg`,
                '--look-rx': `${lookRX.toFixed(1)}deg`,
                '--look-x': `${lookX.toFixed(1)}px`,
                '--look-y': `${lookY.toFixed(1)}px`,
              }}
              onPointerDown={(e) => handlePointerDown(agent.id, e)}
              onPointerMove={handlePointerMove}
              onPointerUp={(e) => handlePointerUp(agent.id, e)}
              onPointerEnter={() => handlePointerEnter(agent.id)}
              onPointerLeave={handlePointerLeave}
              title={`${agent.name} (${agent.role}) · ${isAsleep ? 'Sleeping 💤' : 'Curious Pet'} · Click to Chat · Drag to Move`}
            >
              {/* Floating Zzz Sleep Indicator */}
              {isAsleep && (
                <div className="upm-sleep-indicator" style={{ color: agent.colorCode }}>
                  <Moon size={11} style={{ marginRight: '1px' }} />
                  <span style={{ fontSize: '13px' }}>Z</span>
                  <span style={{ fontSize: '10px' }}>z</span>
                  <span style={{ fontSize: '8px' }}>z</span>
                </div>
              )}

              {/* Comic Speech Bubble */}
              {bubble && (
                <div className="upm-say-bubble" style={{ borderColor: agent.colorCode }}>
                  {bubble.text}
                </div>
              )}

              {/* Action Lucide Icon Badges (Upright & Colored) */}
              {currentParticles.map((pt) => {
                const IconComp = ICON_MAP[pt.icon] || Radio
                return (
                  <div
                    key={pt.id}
                    className="upm-fx-particle"
                    style={{
                      position: 'absolute',
                      top: '-16px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      zIndex: 15,
                      pointerEvents: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      backgroundColor: '#FFFFFF',
                      border: `1.5px solid ${agent.colorCode}`,
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.12)',
                    }}
                  >
                    <IconComp size={12} color={agent.colorCode} />
                  </div>
                )
              })}

              {/* Hover Helper Badge */}
              {isHovered && !bubble && !isDragging && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: '100%',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    marginBottom: '6px',
                    backgroundColor: '#FFFFFF',
                    border: `1.5px solid ${agent.colorCode}`,
                    borderRadius: '999px',
                    padding: '3px 8px',
                    boxShadow: '0 6px 16px rgba(0, 0, 0, 0.08)',
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    animation: 'fadeIn 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '5px', height: '5px', borderRadius: '50%', backgroundColor: agent.colorCode }} />
                    <span style={{ fontSize: '10px', fontWeight: 800, color: agent.colorCode }}>
                      {agent.name}
                    </span>
                  </div>
                  <div style={{ fontSize: '8.5px', color: '#64748B' }}>
                    Click to Chat · Drag to Move
                  </div>
                </div>
              )}

              {/* 3D Transparent Clay Image Mascot with Bob & Breathing Animation */}
              <div className="upm-bob" style={{ position: 'relative' }}>
                <img
                  src={agent.img}
                  alt={agent.name}
                  className="upm-img"
                  draggable={false}
                />

                {/* Dynamic Eye Pupil Tracker (Pupils glide within eye sockets towards cursor) */}
                {!isAsleep && agent.eyeLeft && agent.eyeRight && (
                  <div className="upm-eyes-tracker">
                    <div
                      className="upm-pupil-socket"
                      style={{
                        left: `${agent.eyeLeft.x}%`,
                        top: `${agent.eyeLeft.y}%`,
                        width: `${agent.eyeLeft.w}px`,
                        height: `${agent.eyeLeft.h}px`,
                      }}
                    >
                      <div className="upm-pupil-gleam" />
                    </div>
                    <div
                      className="upm-pupil-socket"
                      style={{
                        left: `${agent.eyeRight.x}%`,
                        top: `${agent.eyeRight.y}%`,
                        width: `${agent.eyeRight.w}px`,
                        height: `${agent.eyeRight.h}px`,
                      }}
                    >
                      <div className="upm-pupil-gleam" />
                    </div>
                  </div>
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

      {/* 3. Floating Companion Control Dock (Bottom-Right Floating Pill) */}
      <div
        style={{
          position: 'fixed',
          bottom: '16px',
          right: '20px',
          zIndex: 9992,
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          backgroundColor: '#FFFFFF',
          border: '1.5px solid var(--border-hairline)',
          borderRadius: '999px',
          padding: '5px 12px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
        }}
      >
        {/* 4 Agent Color Status Dots */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#930400' }} title="Rover (WINE)" />
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#F9D1D9', border: '1px solid #9A243F' }} title="Scout (STRAWBERRY)" />
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#95BAEB' }} title="Scholar (HEAVENLY)" />
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#838F58' }} title="Guardian (MATCHA)" />
        </div>

        <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '0.01em' }}>
          4 Mascots
        </span>

        <div style={{ width: '1px', height: '12px', backgroundColor: 'var(--border-hairline)', margin: '0 1px' }} />

        {/* Toggle Roam Mode */}
        <button
          onClick={toggleRoam}
          title={isRoaming ? 'Pause autonomous roaming' : 'Start autonomous roaming along perimeter'}
          style={{
            background: isRoaming ? '#FFF0F0' : 'transparent',
            border: isRoaming ? '1px solid #930400' : 'none',
            color: isRoaming ? '#930400' : 'var(--text-secondary)',
            fontSize: '10.5px',
            fontWeight: 700,
            cursor: 'pointer',
            padding: '3px 8px',
            borderRadius: '999px',
            display: 'flex',
            alignItems: 'center',
            gap: '3px',
            transition: 'all 0.15s ease',
          }}
        >
          <Compass size={11} />
          <span>{isRoaming ? 'Roaming' : 'Stationary'}</span>
        </button>

        {/* Toggle Pet Sleep / Wake */}
        <button
          onClick={() => {
            const anyAsleep = Object.values(sleepStates).some(Boolean)
            if (anyAsleep) {
              lastActivityRef.current = Date.now()
              setSleepStates({ traffic: false, events: false, student: false, environment: false })
              hasSpokenSleepRef.current = {}
              Object.keys(positions).forEach((id) => triggerSay(id, 'Awake! ☀️'))
            } else {
              setSleepStates({ traffic: true, events: true, student: true, environment: true })
              Object.keys(positions).forEach((id) => triggerSay(id, 'Zzz... 💤'))
            }
          }}
          title={Object.values(sleepStates).some(Boolean) ? 'Wake all pets up' : 'Put pets to sleep'}
          style={{
            background: Object.values(sleepStates).some(Boolean) ? '#F5F3FF' : 'transparent',
            border: Object.values(sleepStates).some(Boolean) ? '1px solid #6366F1' : 'none',
            color: Object.values(sleepStates).some(Boolean) ? '#6366F1' : 'var(--text-secondary)',
            fontSize: '10.5px',
            fontWeight: 700,
            cursor: 'pointer',
            padding: '3px 8px',
            borderRadius: '999px',
            display: 'flex',
            alignItems: 'center',
            gap: '3px',
            transition: 'all 0.15s ease',
          }}
        >
          <Moon size={11} />
          <span>{Object.values(sleepStates).some(Boolean) ? 'Wake' : 'Sleep'}</span>
        </button>

        {/* Dock Companions */}
        <button
          onClick={resetToDock}
          title="Line up mascots neatly on right edge"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary)',
            fontSize: '10.5px',
            fontWeight: 600,
            cursor: 'pointer',
            padding: '3px 6px',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            gap: '3px',
            transition: 'all 0.15s ease',
          }}
        >
          <RotateCcw size={11} />
          <span>Dock</span>
        </button>

        {/* Scatter Companions */}
        <button
          onClick={scatterCompanions}
          title="Scatter mascots to the 4 corners"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary)',
            fontSize: '10.5px',
            fontWeight: 600,
            cursor: 'pointer',
            padding: '3px 6px',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            gap: '3px',
            transition: 'all 0.15s ease',
          }}
        >
          <LayoutGrid size={11} />
          <span>Scatter</span>
        </button>

        {/* Play Action Menu Trigger */}
        <div ref={actionMenuRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setShowActionMenu(!showActionMenu)}
            title="Mascot actions & animations"
            aria-expanded={showActionMenu}
            style={{
              background: showActionMenu ? '#F1F5F9' : 'transparent',
              border: 'none',
              color: showActionMenu ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontSize: '10.5px',
              fontWeight: 600,
              cursor: 'pointer',
              padding: '3px 6px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '3px',
              transition: 'all 0.15s ease',
            }}
          >
            <Play size={10} />
            <span>Acts</span>
          </button>

          {/* Action Trigger Popover */}
          {showActionMenu && (
            <div
              style={{
                position: 'absolute',
                bottom: '100%',
                right: '0',
                marginBottom: '10px',
                width: '240px',
                backgroundColor: '#FFFFFF',
                border: '1.5px solid var(--border-hairline)',
                borderRadius: '14px',
                padding: '12px',
                boxShadow: '0 12px 36px rgba(0, 0, 0, 0.16)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                zIndex: 9999,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #F1F5F9', paddingBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#1E293B', letterSpacing: '0.01em' }}>
                  Mascot Actions
                </span>
                <button
                  type="button"
                  onClick={() => setShowActionMenu(false)}
                  title="Close actions menu"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#94A3B8',
                    padding: '2px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '4px',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#1E293B')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#94A3B8')}
                >
                  <X size={12} />
                </button>
              </div>
              {MASCOT_CONFIGS.map((ag) => (
                <div key={ag.id} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <span style={{ fontSize: '9.5px', fontWeight: 700, color: ag.colorCode }}>
                    {ag.name}:
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px' }}>
                    {(ACTIONS[ag.id] || []).map((act) => (
                      <button
                        key={act.n}
                        onClick={() => {
                          playMascotAction(ag.id, act.n)
                          setShowActionMenu(false)
                        }}
                        style={{
                          fontSize: '9.5px',
                          padding: '2px 7px',
                          borderRadius: '999px',
                          border: `1px solid ${ag.colorCode}`,
                          background: ag.lightBg,
                          color: ag.colorCode,
                          cursor: 'pointer',
                          fontWeight: 700,
                        }}
                      >
                        {act.n}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Toggle Mascot Visibility */}
        <button
          onClick={() => setIsVisible(false)}
          title="Hide mascots"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-dim)',
            cursor: 'pointer',
            padding: '3px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Eye size={12} />
        </button>
      </div>
    </>
  )
}
