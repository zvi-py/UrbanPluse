/**
 * frontend/src/mascots/MascotLayer.jsx
 * Fixed floating layer hosting the 4 roaming mascots and the anchored per-agent chat panel.
 * Pointer events pass through to underlying Leaflet map and UI; only mascots and chat accept clicks.
 */
import React, { useState, useRef, useCallback } from 'react'
import { MASCOTS } from './mascotConfig.js'
import { Mascot } from './Mascot.jsx'
import { AgentChatPanel } from './AgentChatPanel.jsx'
import { useMascotRoam } from './useMascotRoam.js'
import './mascots.css'

export function MascotLayer({ signals = {} }) {
  const [activeChatId, setActiveChatId] = useState(null)
  const [hoveredId, setHoveredId] = useState(null)
  const [focusedId, setFocusedId] = useState(null)

  // Ephemeral action visuals per mascot
  const [bubbles, setBubbles] = useState({})
  const [actionIcons, setActionIcons] = useState({})

  // Mascot element refs for direct rAF transforms
  const mascotRefs = useRef({
    traffic: null,
    events: null,
    student: null,
    environment: null,
  })

  // Trigger speech bubble
  const triggerBubble = useCallback((agentId, text) => {
    const id = Date.now() + Math.random()
    setBubbles((prev) => ({ ...prev, [agentId]: { text, id } }))
    setTimeout(() => {
      setBubbles((prev) => {
        if (prev[agentId]?.id === id) {
          const next = { ...prev }
          delete next[agentId]
          return next
        }
        return prev
      })
    }, 2000)
  }, [])

  // Trigger action icon
  const triggerIcon = useCallback((agentId, iconName) => {
    const id = Date.now() + Math.random()
    setActionIcons((prev) => ({ ...prev, [agentId]: { icon: iconName, id } }))
    setTimeout(() => {
      setActionIcons((prev) => {
        if (prev[agentId]?.id === id) {
          const next = { ...prev }
          delete next[agentId]
          return next
        }
        return prev
      })
    }, 1500)
  }, [])

  // Callback from useMascotRoam when an action triggers
  const handleActionTrigger = useCallback(
    (agentId, action) => {
      if (action.say) triggerBubble(agentId, action.say)
      if (action.icon) triggerIcon(agentId, action.icon)
    },
    [triggerBubble, triggerIcon]
  )

  const roamStatesRef = useMascotRoam({
    mascotRefs,
    activeAgentId: activeChatId,
    hoveredAgentId: hoveredId,
    focusedAgentId: focusedId,
    onActionTrigger: handleActionTrigger,
    signals,
  })

  // Open per-agent chat on click / activation
  const handleMascotClick = (agentId) => {
    const cfg = MASCOTS[agentId]
    if (cfg?.signatureAction) {
      // Play signature action
      const act = cfg.actions.find((a) => a.name === cfg.signatureAction)
      if (act) {
        if (act.say) triggerBubble(agentId, act.say)
        if (act.icon) triggerIcon(agentId, act.icon)
      }
    }
    setActiveChatId(agentId)
  }

  const handleCloseChat = () => {
    const closedId = activeChatId
    setActiveChatId(null)
    // Return focus to the mascot button that opened it
    if (closedId && mascotRefs.current[closedId]) {
      mascotRefs.current[closedId].focus()
    }
  }

  // Determine which side of the screen the mascot is currently on
  const getAnchorSide = (agentId) => {
    if (typeof window === 'undefined') return 'right'
    const state = roamStatesRef.current[agentId]
    const midX = (window.innerWidth || 1200) / 2
    if (state && state.cx < midX) {
      return 'left'
    }
    return 'right'
  }

  const activeMascot = activeChatId ? MASCOTS[activeChatId] : null

  return (
    <div className="upm-fixed-layer" aria-hidden="false">
      {/* 4 Roaming Mascot Sprites */}
      {Object.values(MASCOTS).map((agent) => {
        const hasSignal = Boolean(signals[agent.id])
        const bubble = bubbles[agent.id]?.text
        const actionIcon = actionIcons[agent.id]?.icon
        const isHovered = hoveredId === agent.id

        return (
          <Mascot
            key={agent.id}
            ref={(el) => {
              mascotRefs.current[agent.id] = el
            }}
            agent={agent}
            activeBubble={bubble}
            activeIcon={actionIcon}
            hasSignal={hasSignal}
            isHovered={isHovered}
            onClick={() => handleMascotClick(agent.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleMascotClick(agent.id)
              }
            }}
            onMouseEnter={() => setHoveredId(agent.id)}
            onMouseLeave={() => setHoveredId(null)}
            onFocus={() => setFocusedId(agent.id)}
            onBlur={() => setFocusedId(null)}
          />
        )
      })}

      {/* Anchored Per-Agent Chat Panel */}
      {activeMascot && (
        <AgentChatPanel
          agent={activeMascot}
          anchorSide={getAnchorSide(activeMascot.id)}
          signalMessage={signals[activeMascot.id]}
          onClose={handleCloseChat}
        />
      )}
    </div>
  )
}
