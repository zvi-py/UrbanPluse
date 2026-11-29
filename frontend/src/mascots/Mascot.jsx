/**
 * frontend/src/mascots/Mascot.jsx
 * Accessible, animated mascot button sprite with comic speech bubbles and action icons.
 * Strictly adheres to theme.css tokens, Lucide icons, and keyboard accessibility.
 */
import React from 'react'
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
} from 'lucide-react'

// Icon map using Lucide icons only (no emojis, no sparkles)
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
}

export const Mascot = React.forwardRef(function Mascot(
  {
    agent,
    currentAction,
    activeBubble,
    activeIcon,
    hasSignal = false,
    rotation = 0,
    isHovered = false,
    onClick,
    onKeyDown,
    onMouseEnter,
    onMouseLeave,
    onFocus,
    onBlur,
  },
  ref
) {
  const IconComponent = activeIcon ? ICON_MAP[activeIcon] : null
  const HoverIconComponent = isHovered && !activeBubble && !activeIcon && agent.hoverIcon ? ICON_MAP[agent.hoverIcon] : null

  // Counter-rotation so bubbles and icons remain upright regardless of edge angle
  const counterStyle = {
    transform: `rotate(${-rotation}deg)`,
    transformOrigin: '50% 100%',
  }

  return (
    <button
      ref={ref}
      type="button"
      className="upm-sprite-btn"
      aria-label={`Chat with ${agent.name}`}
      style={{
        '--badge-color': agent.colorToken,
        '--bubble-border': agent.colorToken,
        '--icon-color': agent.colorToken,
      }}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onFocus={onFocus}
      onBlur={onBlur}
      title={`${agent.name} (${agent.role}) · Click to Chat`}
    >
      {/* Data-Driven Alert Signal Badge */}
      {hasSignal && (
        <span
          className="upm-signal-badge"
          title={`Active signal: ${agent.name} has live telemetry alerts`}
        />
      )}

      {/* Comic Speech Bubble (Upright) */}
      {activeBubble && (
        <div className="upm-speech-bubble" style={counterStyle}>
          {IconComponent && <IconComponent size={12} color={agent.colorToken} />}
          <span>{activeBubble}</span>
        </div>
      )}

      {/* Floating Action Icon (Upright) */}
      {!activeBubble && IconComponent && (
        <div className="upm-floating-icon" style={counterStyle}>
          <IconComponent size={14} color={agent.colorToken} />
        </div>
      )}

      {/* Subtle Hover Icon (Upright) */}
      {!activeBubble && !IconComponent && HoverIconComponent && (
        <div className="upm-floating-icon" style={counterStyle}>
          <HoverIconComponent size={13} color={agent.colorToken} />
        </div>
      )}

      {/* Inner Bobbing Character */}
      <div className="upm-sprite-bob">
        <img
          src={agent.image}
          alt=""
          draggable={false}
          className="upm-sprite-img"
        />
      </div>
    </button>
  )
})
