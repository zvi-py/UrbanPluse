import React, { useState, useEffect, useRef, useCallback } from 'react'
import AgentMascot from './AgentMascot.jsx'
import { Sparkles, Move, MessageSquare, LayoutGrid, RotateCcw, Eye, EyeOff } from 'lucide-react'

/**
 * DraggableAgentCompanions.jsx
 *
 * Renders all 4 cute 3D mascots as interactive, living desktop companions
 * that can be dragged and dropped anywhere across the dashboard.
 *
 * Distinct features:
 * - Real pointer physics with drag momentum, tilt, and squash/stretch.
 * - Screen boundary constraints so mascots never get lost.
 * - Distinguishes drag vs click: clicking opens that agent's specialized chatbot!
 * - Color-coded speech bubbles on hover with personality tags.
 * - Quick Dock / Scatter companion toolbar.
 * - Persistent position storage in localStorage.
 */

const STORAGE_KEY = 'urbanpulse_companion_positions_v1'

const AGENTS = [
  {
    id: 'traffic',
    name: 'Traffic Rover',
    domain: 'Arterial Corridors',
    colorName: 'WINE',
    colorCode: '#930400',
    colorLight: '#FFF0F0',
    borderColor: 'rgba(147, 4, 0, 0.28)',
    pose: 'alert',
    defaultOffset: { xRel: -105, y: 85 },
  },
  {
    id: 'events',
    name: 'Gathering Scout',
    domain: 'Campus & Cultural Fests',
    colorName: 'STRAWBERRY',
    colorCode: '#9A243F',
    colorLight: '#FFF0F3',
    borderColor: 'rgba(154, 36, 63, 0.28)',
    pose: 'wave',
    defaultOffset: { xRel: -105, y: 195 },
  },
  {
    id: 'student',
    name: 'Scholar Matcher',
    domain: 'Collegiate Peer Network',
    colorName: 'HEAVENLY',
    colorCode: '#265B9A',
    colorLight: '#F0F6FF',
    borderColor: 'rgba(38, 91, 154, 0.28)',
    pose: 'curious',
    defaultOffset: { xRel: -105, y: 305 },
  },
  {
    id: 'environment',
    name: 'Eco Guardian',
    domain: '58 BCC Ward Vitals',
    colorName: 'MATCHA',
    colorCode: '#5D673B',
    colorLight: '#F5F7ED',
    borderColor: 'rgba(93, 103, 59, 0.28)',
    pose: 'sleep',
    defaultOffset: { xRel: -105, y: 415 },
  },
]

export default function DraggableAgentCompanions({ onOpenChat }) {
  const [positions, setPositions] = useState(() => {
    // Initial safe defaults on right edge
    const width = typeof window !== 'undefined' ? window.innerWidth : 1200
    const initial = {}
    AGENTS.forEach((ag) => {
      initial[ag.id] = {
        x: Math.max(20, width + ag.defaultOffset.xRel),
        y: ag.defaultOffset.y,
      }
    })

    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        // Validate positions are within bounds
        Object.keys(parsed).forEach((k) => {
          if (parsed[k]?.x && parsed[k]?.y) {
            initial[k] = {
              x: Math.min(Math.max(10, parsed[k].x), width - 90),
              y: Math.min(Math.max(60, parsed[k].y), 800),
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
  const [isVisible, setIsVisible] = useState(true)

  const dragRef = useRef({
    agentId: null,
    startX: 0,
    startY: 0,
    startPosX: 0,
    startPosY: 0,
    lastClientX: 0,
    hasMoved: false,
  })

  // Handle pointer down on a mascot
  const handlePointerDown = (agentId, e) => {
    e.stopPropagation()
    // Capture pointer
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

  // Handle pointer move
  const handlePointerMove = (e) => {
    if (!dragRef.current.agentId) return

    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY

    // If moved more than 5px, mark as a real drag
    if (!dragRef.current.hasMoved && Math.hypot(dx, dy) > 5) {
      dragRef.current.hasMoved = true
    }

    if (dragRef.current.hasMoved) {
      // Calculate dynamic physics tilt based on horizontal velocity
      const vx = e.clientX - dragRef.current.lastClientX
      dragRef.current.lastClientX = e.clientX
      const tilt = Math.max(-18, Math.min(18, vx * 1.8))
      setDragTilt(tilt)

      // Clamp within viewport
      const maxX = (window.innerWidth || 1200) - 85
      const maxY = (window.innerHeight || 800) - 95
      const newX = Math.max(10, Math.min(maxX, dragRef.current.startPosX + dx))
      const newY = Math.max(60, Math.min(maxY, dragRef.current.startPosY + dy))

      setPositions((prev) => ({
        ...prev,
        [dragRef.current.agentId]: { x: newX, y: newY },
      }))
    }
  }

  // Handle pointer up: distinguish click vs drag
  const handlePointerUp = (agentId, e) => {
    if (dragRef.current.agentId === agentId) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId)
      } catch {}

      if (!dragRef.current.hasMoved) {
        // IT WAS A CLICK! Open this agent's chatbot
        if (onOpenChat) {
          onOpenChat(agentId)
        }
      } else {
        // Save positions to localStorage
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(positions))
        } catch {}
      }
    }

    dragRef.current.agentId = null
    setActiveDragId(null)
    setDragTilt(0)
  }

  // Preset layouts
  const resetToDock = useCallback(() => {
    const width = typeof window !== 'undefined' ? window.innerWidth : 1200
    const docked = {}
    AGENTS.forEach((ag) => {
      docked[ag.id] = {
        x: Math.max(20, width + ag.defaultOffset.xRel),
        y: ag.defaultOffset.y,
      }
    })
    setPositions(docked)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(docked))
    } catch {}
  }, [])

  const scatterCompanions = useCallback(() => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1200
    const h = typeof window !== 'undefined' ? window.innerHeight : 800
    const scattered = {
      traffic: { x: Math.max(20, w - 130), y: 90 },
      events: { x: 280, y: h - 140 },
      student: { x: Math.max(20, w - 130), y: h - 160 },
      environment: { x: 280, y: 90 },
    }
    setPositions(scattered)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(scattered))
    } catch {}
  }, [])

  return (
    <>
      {/* 1. Floating Mascots Overlay Container */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 85,
          overflow: 'hidden',
          display: isVisible ? 'block' : 'none',
        }}
      >
        {AGENTS.map((agent) => {
          const pos = positions[agent.id] || { x: 100, y: 100 }
          const isDragging = activeDragId === agent.id
          const isHovered = hoveredAgent === agent.id

          return (
            <div
              key={agent.id}
              onPointerDown={(e) => handlePointerDown(agent.id, e)}
              onPointerMove={handlePointerMove}
              onPointerUp={(e) => handlePointerUp(agent.id, e)}
              onPointerCancel={(e) => handlePointerUp(agent.id, e)}
              onMouseEnter={() => setHoveredAgent(agent.id)}
              onMouseLeave={() => setHoveredAgent(null)}
              style={{
                position: 'absolute',
                left: `${pos.x}px`,
                top: `${pos.y}px`,
                pointerEvents: 'auto',
                cursor: isDragging ? 'grabbing' : 'grab',
                touchAction: 'none',
                zIndex: isDragging ? 9999 : isHovered ? 900 : 85,
                transform: `scale(${isDragging ? 1.14 : isHovered ? 1.08 : 1})`,
                transition: isDragging ? 'none' : 'transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1)',
                filter: isDragging
                  ? 'drop-shadow(0 18px 26px rgba(0, 0, 0, 0.22))'
                  : 'drop-shadow(0 6px 14px rgba(0, 0, 0, 0.08))',
              }}
              title="Drag anywhere · Click to open agent chatbot"
            >
              {/* Cute Floating Tooltip / Speech Bubble on Hover */}
              {isHovered && !isDragging && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: '100%',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    marginBottom: '8px',
                    backgroundColor: '#FFFFFF',
                    border: `1.5px solid ${agent.borderColor}`,
                    borderRadius: '12px',
                    padding: '6px 12px',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12)',
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                    animation: 'fadeIn 0.15s ease-out',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}>
                    <span
                      style={{
                        width: '7px',
                        height: '7px',
                        borderRadius: '50%',
                        backgroundColor: agent.colorCode,
                      }}
                    />
                    <span style={{ fontSize: '11.5px', fontWeight: 800, color: agent.colorCode }}>
                      {agent.name}
                    </span>
                  </div>
                  <div style={{ fontSize: '10px', color: '#64748B', marginTop: '1px' }}>
                    Click to Chat · Drag to Move
                  </div>
                  {/* Little speech bubble arrow */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: 0,
                      height: 0,
                      borderLeft: '5px solid transparent',
                      borderRight: '5px solid transparent',
                      borderTop: `5px solid #FFFFFF`,
                    }}
                  />
                </div>
              )}

              {/* The 3D Animated Clay Mascot Character */}
              <AgentMascot
                agent={agent.id}
                size={78}
                pose={agent.pose}
                tilt={isDragging ? dragTilt : 0}
                interactive={false}
              />
            </div>
          )
        })}
      </div>

      {/* 2. Floating Companion Control Dock (Bottom-Right Floating Pill) */}
      <div
        style={{
          position: 'fixed',
          bottom: '18px',
          right: '24px',
          zIndex: 86,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(10px)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 'var(--radius-pill)',
          padding: '6px 14px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
        }}
      >
        {/* 4 Colored Companion Dots */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#930400' }} title="Traffic (WINE)" />
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#F9D1D9', border: '1px solid #9A243F' }} title="Events (STRAWBERRY)" />
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#95BAEB' }} title="Student (HEAVENLY)" />
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#838F58' }} title="Environment (MATCHA)" />
        </div>

        <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '0.02em' }}>
          4 Live Mascots
        </span>

        <div style={{ width: '1px', height: '14px', backgroundColor: 'var(--border-hairline)', margin: '0 2px' }} />

        {/* Action: Neat Dock */}
        <button
          onClick={resetToDock}
          title="Line up companions neatly on right edge"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary)',
            fontSize: '11px',
            fontWeight: 600,
            cursor: 'pointer',
            padding: '3px 7px',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            transition: 'all 0.15s ease',
          }}
        >
          <RotateCcw size={11} />
          <span>Dock</span>
        </button>

        {/* Action: Scatter */}
        <button
          onClick={scatterCompanions}
          title="Playfully scatter mascots across the dashboard"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary)',
            fontSize: '11px',
            fontWeight: 600,
            cursor: 'pointer',
            padding: '3px 7px',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            transition: 'all 0.15s ease',
          }}
        >
          <LayoutGrid size={11} />
          <span>Scatter</span>
        </button>

        {/* Toggle Mascots Visibility */}
        <button
          onClick={() => setIsVisible(!isVisible)}
          title={isVisible ? 'Hide floating mascots' : 'Show floating mascots'}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-dim)',
            cursor: 'pointer',
            padding: '4px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
        </button>
      </div>
    </>
  )
}
