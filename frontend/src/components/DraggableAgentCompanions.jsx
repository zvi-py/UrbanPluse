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
 * - 3D clay mascot models (Rover, Scout, Scholar, Guardian)
 * - 60fps natural 3D gaze tracking (yaw, pitch, roll) following cursor
 * - Pet sleep & wake cycles with glowing golden star bursts & floating hearts
 * - Free drag-and-drop & magnetic snapping to lines & cards
 * - Autonomous perimeter roaming & acts
 */

const STORAGE_KEY = 'urbanpulse_companion_positions_v7'
const MASCOT_SIZE = 64
const MARGIN = 14
const TOP_OFFSET = 66 // Keep clear of top navigation bar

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

export default function DraggableAgentCompanions({ onOpenChat, signals = {} }) {
  const [positions, setPositions] = useState(() => {
    const width = typeof window !== 'undefined' ? window.innerWidth : 1200
    const height = typeof window !== 'undefined' ? window.innerHeight : 800
    const rightEdge = Math.max(MARGIN, width - MASCOT_SIZE - 20)

    const initial = {
      traffic: {
        x: rightEdge,
        y: 130,
        r: 0,
        anchored: true,
        snappedLedge: 'right-dock',
      },
      events: {
        x: rightEdge,
        y: 235,
        r: 0,
        anchored: true,
        snappedLedge: 'right-dock',
      },
      student: {
        x: rightEdge,
        y: 345,
        r: 0,
        anchored: true,
        snappedLedge: 'right-dock',
      },
      environment: {
        x: rightEdge,
        y: 460,
        r: 0,
        anchored: true,
        snappedLedge: 'right-dock',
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
  const [wakingAgents, setWakingAgents] = useState({})

  // Pet Sleep & Idle States (Eco Guardian starts peacefully sleeping at the bottom, matching reference video)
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
    return { traffic: false, events: false, student: false, environment: true }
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

  // Golden Sparkle Stars & Floating Hearts Burst Helper (from reference animation)
  const triggerSparkleBurst = useCallback((agentId, count = 7) => {
    const newBursts = []
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * 2 * Math.PI + (Math.random() - 0.5) * 0.4
      const dist = 32 + Math.random() * 34
      const tx = Math.cos(angle) * dist
      const ty = Math.sin(angle) * dist
      const isHeart = Math.random() < 0.35
      newBursts.push({
        id: `${Date.now()}-${Math.random()}`,
        agentId,
        isBurst: true,
        type: isHeart ? 'heart' : 'sparkle',
        tx,
        ty,
        size: 13 + Math.random() * 8,
        color: isHeart
          ? Math.random() < 0.5
            ? '#FF6B8B'
            : '#FF8DA1'
          : Math.random() < 0.3
          ? '#FFE066'
          : '#FFD700',
      })
    }
    setParticles((prev) => [...prev, ...newBursts])
    setTimeout(() => {
      const ids = new Set(newBursts.map((b) => b.id))
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)))
    }, 1150)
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

  // Wake up a specific mascot with joyful leap and golden star burst
  const wakeUpAgent = useCallback(
    (agentId) => {
      setSleepStates((prev) => ({ ...prev, [agentId]: false }))
      delete hasSpokenSleepRef.current[agentId]
      setWakingAgents((prev) => ({ ...prev, [agentId]: true }))
      setTimeout(() => {
        setWakingAgents((prev) => {
          const next = { ...prev }
          delete next[agentId]
          return next
        })
      }, 850)
      triggerSay(agentId, 'Yawn~ Awake! ✨')
      triggerSparkleBurst(agentId, 9)
    },
    [triggerSay, triggerSparkleBurst]
  )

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

      // Real-time 60fps 3D gaze & head tracking towards cursor (matching reference companion):
      MASCOT_CONFIGS.forEach((agent) => {
        if (sleepStatesRef.current[agent.id]) return
        const el = mascotDomRefs.current[agent.id]
        if (!el) return
        const rect = el.getBoundingClientRect()
        const centerX = rect.left + rect.width / 2
        const centerY = rect.top + rect.height * 0.45
        const dx = e.clientX - centerX
        const dy = e.clientY - centerY

        // Pure directional eye tracking across the face oval (body stays completely stationary):
        const eyeMaxX = 5.2
        const eyeMaxY = 4.2
        const normDist = Math.hypot(dx, dy, 45)
        const eyeX = (dx / normDist) * eyeMaxX
        const eyeY = (dy / normDist) * eyeMaxY

        el.style.setProperty('--eye-x', `${eyeX.toFixed(2)}px`)
        el.style.setProperty('--eye-y', `${eyeY.toFixed(2)}px`)
      })

      // Wake up any sleeping pet if cursor comes close (within 130px)
      Object.keys(positions).forEach((id) => {
        if (sleepStatesRef.current[id]) {
          const p = positions[id]
          if (p) {
            const centerHalf = MASCOT_SIZE / 2
            const dx = e.clientX - (p.x + centerHalf)
            const dy = e.clientY - (p.y + centerHalf)
            if (Math.hypot(dx, dy) < 130) {
              wakeUpAgent(id)
            }
          }
        }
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
  }, [positions, wakeUpAgent])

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
              el.style.setProperty('--eye-x', '0px')
              el.style.setProperty('--eye-y', '0px')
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
        wakeUpAgent(agentId)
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
      wakeUpAgent(agentId)
      return
    }

    // Playful pet petting response with sparkling stars & hearts!
    const petSounds = {
      traffic: '*Vroom purr!* 🚗✨',
      events: '*Happy wiggles!* 💕✨',
      student: '*Curious chirp!* 📚✨',
      environment: '*Soft cozy purr* 🍃✨',
    }
    triggerSay(agentId, petSounds[agentId] || 'Hehe~ ✨')
    triggerSparkleBurst(agentId, 6)
  }

  const handlePointerLeave = () => {
    setHoveredAgent(null)
  }

  // Dock companions neatly on right edge (vertical stack matching reference video)
  const resetToDock = () => {
    const width = window.innerWidth || 1200
    const height = window.innerHeight || 800
    const rightEdge = Math.max(14, width - MASCOT_SIZE - 20)

    const docked = {}
    MASCOT_CONFIGS.forEach((ag) => {
      docked[ag.id] = {
        x: rightEdge,
        y: Math.max(66, Math.min(height - MASCOT_SIZE - 20, ag.defaultOffset.y)),
        r: 0,
        walk: false,
        anchored: true,
        snappedLedge: 'right-dock',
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

          let eyeX = 0
          let eyeY = 0

          if (!isAsleep && ptrRef.current.x >= 0) {
            // Pure directional eye tracking across the face oval (body stays stationary)
            const eyeMaxX = 5.2
            const eyeMaxY = 4.2
            const normDist = Math.hypot(dx, dy, 45)
            eyeX = (dx / normDist) * eyeMaxX
            eyeY = (dy / normDist) * eyeMaxY
          }

          const motionClass = isDragging
            ? 'dragging'
            : isAsleep
            ? 'sleeping'
            : wakingAgents[agent.id]
            ? 'wake-leap'
            : isHovered
            ? 'petted pet-happy'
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
                '--eye-x': `${eyeX.toFixed(2)}px`,
                '--eye-y': `${eyeY.toFixed(2)}px`,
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

              {/* Action Particles & Golden Sparkle / Heart Bursts (Matching reference video) */}
              {currentParticles.map((pt) => {
                if (pt.isBurst) {
                  return (
                    <div
                      key={pt.id}
                      className="upm-particle-burst"
                      style={{
                        '--tx': `${pt.tx.toFixed(1)}px`,
                        '--ty': `${pt.ty.toFixed(1)}px`,
                      }}
                    >
                      {pt.type === 'heart' ? (
                        <FloatingHeart size={pt.size} color={pt.color} />
                      ) : (
                        <SparkleStar size={pt.size} color={pt.color} />
                      )}
                    </div>
                  )
                }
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

              {/* Reference-Style Hover Badge (e.g. Atelier Agent · Ask about any fabric) */}
              {isHovered && !bubble && !isDragging && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: '100%',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    marginBottom: '8px',
                    backgroundColor: '#1E0E12',
                    color: '#FFFFFF',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '999px',
                    padding: '4px 12px',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.28)',
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '11px',
                    fontWeight: 600,
                    animation: 'fadeIn 0.15s ease',
                    zIndex: 40,
                  }}
                >
                  <span style={{ fontWeight: 700, color: '#FFD7D7' }}>{agent.name}</span>
                  <span style={{ opacity: 0.4 }}>·</span>
                  <span style={{ opacity: 0.9 }}>{agent.tooltipHint || agent.role}</span>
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
                />

                {/* 2. Authentic Living Eyes (Glides across the face following cursor) */}
                {!isAsleep && agent.eyesImg && (
                  <img
                    src={agent.eyesImg}
                    alt={`${agent.name} Eyes`}
                    className="upm-img-eyes"
                    draggable={false}
                  />
                )}

                {/* 3. Sleeping Eyes for Sleeping Mascot (aligned per mascot) */}
                {isAsleep && agent.sleepEyesImg && (
                  <img
                    src={agent.sleepEyesImg}
                    alt={`${agent.name} Sleeping Eyes`}
                    className="upm-img-eyes sleeping"
                    draggable={false}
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
