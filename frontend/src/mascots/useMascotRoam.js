/**
 * frontend/src/mascots/useMascotRoam.js
 * High-performance rAF roaming engine for the 4 UrbanPulse mascots.
 * Writes transforms directly to DOM element refs without triggering React re-renders.
 */
import { useEffect, useRef } from 'react'
import { MASCOTS } from './mascotConfig.js'

export function useMascotRoam({
  mascotRefs,
  activeAgentId,
  hoveredAgentId,
  focusedAgentId,
  onActionTrigger,
  signals = {},
}) {
  const roamStatesRef = useRef({
    traffic: { s: 120, dir: 1, phase: 'rest', t: 2.0, mul: 1, mode: '', r: 0, cx: 0, cy: 0 },
    events: { s: 380, dir: 1, phase: 'rest', t: 3.5, mul: 1, mode: '', r: 0, cx: 0, cy: 0 },
    student: { s: 640, dir: -1, phase: 'rest', t: 4.0, mul: 1, mode: '', r: 0, cx: 0, cy: 0 },
    environment: { s: 900, dir: 1, phase: 'rest', t: 5.0, mul: 1, mode: '', r: 0, cx: 0, cy: 0 },
  })

  useEffect(() => {
    // Respect prefers-reduced-motion
    const reduceMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) {
      // Place static sprites along bottom
      Object.keys(MASCOTS).forEach((id, idx) => {
        const el = mascotRefs.current[id]
        if (el) {
          const W = window.innerWidth || 1200
          const H = window.innerHeight || 800
          const S = W < 600 ? 64 : 88
          const x = 280 + idx * (S + 20)
          const y = H - S - 16
          el.style.transform = `translate3d(${x}px, ${y}px, 0px) rotate(0deg)`
        }
      })
      return
    }

    let animId
    let lastTime = performance.now()

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      // Skip loop if tab is hidden
      if (typeof document !== 'undefined' && document.hidden) {
        animId = requestAnimationFrame(tick)
        return
      }

      const W = window.innerWidth || 1200
      const H = window.innerHeight || 800
      const S = W < 600 ? 64 : 88

      // Measure sidebar width dynamically so left edge is strictly to the right of the sidebar
      const sidebarEl = document.querySelector('aside')
      const sidebarRight = sidebarEl ? sidebarEl.getBoundingClientRect().right : 240
      const minX = Math.max(sidebarRight + 12, 16)
      const maxX = Math.max(minX + 100, W - S - 14)
      const topBound = 68 // Clear of header controls
      const maxY = Math.max(topBound + 100, H - S - 14)

      const side = Math.min((maxY - topBound) * 0.55, 300)
      const bottomSpan = Math.max(maxX - minX, 100)
      const totalPath = 2 * side + bottomSpan

      Object.entries(MASCOTS).forEach(([id, cfg]) => {
        const el = mascotRefs.current[id]
        const state = roamStatesRef.current[id]
        if (!el || !state) return

        const isPaused = (
          activeAgentId === id ||
          hoveredAgentId === id ||
          focusedAgentId === id
        )

        // Action picking state machine
        if (!isPaused) {
          state.t -= dt
          if (state.t <= 0) {
            if (state.phase === 'act') {
              state.phase = 'rest'
              state.walk = false
              state.mode = ''
              const minRest = cfg.rest[0]
              const maxRest = cfg.rest[1]
              state.t = minRest + Math.random() * (maxRest - minRest)
            } else {
              state.phase = 'act'
              // Data-driven signal: if alert active, boost attention-seeking actions
              const hasSignal = Boolean(signals[id])
              const acts = cfg.actions
              let picked = acts[0]

              if (hasSignal && acts.length > 2) {
                // Pick honk, cheer, idea, or alert action
                picked = acts.find((a) => a.say || a.icon) || acts[1]
              } else {
                const totalWeight = acts.reduce((acc, a) => acc + (a.weight || 1), 0)
                let r = Math.random() * totalWeight
                for (let i = 0; i < acts.length; i++) {
                  r -= acts[i].weight || 1
                  if (r <= 0) {
                    picked = acts[i]
                    break
                  }
                }
              }

              if (picked.move) {
                state.walk = true
                state.mode = picked.move.mode || 'walk'
                state.mul = picked.move.mult || 1
                state.t = (picked.move.d || 4000) / 1000
                state.dir = Math.random() < 0.5 ? -1 : 1
              } else {
                state.walk = false
                state.mode = ''
                state.t = (picked.d || 1500) / 1000
              }

              if (onActionTrigger) {
                onActionTrigger(id, picked)
              }
            }
          }
        }

        // Distance advance along perimeter path
        if (state.walk && !isPaused) {
          state.s += state.dir * cfg.speed * state.mul * dt
          if (state.s < 0) {
            state.s = 0
            state.dir = 1
          }
          if (state.s > totalPath) {
            state.s = totalPath
            state.dir = -1
          }
        }

        // Calculate (x, y, r) along U-shaped perimeter:
        // left edge (up/down) -> bottom edge -> right edge (down/up)
        const s = state.s
        let x, y, targetR
        if (s < side) {
          // Left edge (only to the right of fixed sidebar)
          x = minX
          y = maxY - (side - s)
          targetR = 90 // Feet face left screen/sidebar edge
        } else if (s < side + bottomSpan) {
          // Bottom edge
          x = minX + (s - side)
          y = maxY
          targetR = 0 // Feet face bottom edge
        } else {
          // Right edge
          x = maxX
          y = maxY - (s - side - bottomSpan)
          targetR = -90 // Feet face right screen edge
        }

        // Smooth rotation interpolation near corners
        state.r += (targetR - state.r) * 0.15
        state.cx = x
        state.cy = y

        // Update classes for motion modes
        el.classList.toggle('walk', Boolean(state.walk && (state.mode === 'walk' || !state.mode)))
        el.classList.toggle('skip', Boolean(state.walk && state.mode === 'skip'))
        el.classList.toggle('dash', Boolean(state.walk && state.mode === 'dash'))
        el.classList.toggle('scoot', Boolean(state.walk && state.mode === 'scoot'))

        // Direct hardware-accelerated transform write to DOM
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0px) rotate(${state.r.toFixed(1)}deg)`
        el.style.width = `${S}px`
        el.style.height = `${S}px`
      })

      animId = requestAnimationFrame(tick)
    }

    animId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(animId)
  }, [activeAgentId, hoveredAgentId, focusedAgentId, onActionTrigger, signals, mascotRefs])

  return roamStatesRef
}
