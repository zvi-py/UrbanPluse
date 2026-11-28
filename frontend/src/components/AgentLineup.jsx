import React from 'react'
import AgentMascot from './AgentMascot.jsx'

/**
 * AgentLineup.jsx
 * Displays all four autonomous agents standing next to each other in a unified row.
 * - Agent 1: Traffic Intelligence (WINE · #930400)
 * - Agent 2: Event Intelligence (STRAWBERRY · #F9D1D9)
 * - Agent 3: Student Connectivity (HEAVENLY · #95BAEB)
 * - Agent 4: Environmental Vitals (MATCHA · #838F58)
 */
export default function AgentLineup({
  size = 48,
  gap = 6,
  onSelectAgent = null,
  showLabels = false,
  className = '',
}) {
  const agents = [
    { id: 'traffic', label: 'Traffic', colorTag: 'WINE', color: '#930400', bg: '#FAECEB', border: '#E8B8B6', pose: 'alert' },
    { id: 'events', label: 'Events', colorTag: 'STRAWBERRY', color: '#9A243F', bg: '#FDF2F4', border: '#F9D1D9', pose: 'wave' },
    { id: 'student', label: 'Student', colorTag: 'HEAVENLY', color: '#265B9A', bg: '#F0F6FD', border: '#95BAEB', pose: 'curious' },
    { id: 'environment', label: 'Env', colorTag: 'MATCHA', color: '#838F58', bg: '#F4F6EE', border: '#CBD2B2', pose: 'sleep' },
  ]

  return (
    <div
      className={`agent-lineup-row ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: `${gap}px`,
        padding: '3px 6px',
        borderRadius: 'var(--radius-pill)',
        backgroundColor: 'var(--bg-surface-raised)',
        border: '1px solid var(--border-hairline)',
        boxShadow: 'var(--shadow-glass)',
      }}
    >
      {agents.map((ag) => (
        <div
          key={ag.id}
          onClick={() => onSelectAgent && onSelectAgent(ag.id)}
          title={`${ag.label} Agent (${ag.colorTag})`}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            cursor: onSelectAgent ? 'pointer' : 'default',
            transition: 'transform 0.18s ease',
          }}
          onMouseEnter={(e) => {
            if (onSelectAgent) e.currentTarget.style.transform = 'translateY(-2px) scale(1.06)'
          }}
          onMouseLeave={(e) => {
            if (onSelectAgent) e.currentTarget.style.transform = 'translateY(0) scale(1)'
          }}
        >
          <div
            style={{
              width: size,
              height: size,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AgentMascot agent={ag.id} size={size} pose={ag.pose} interactive={false} />
          </div>
          {showLabels && (
            <span
              style={{
                fontSize: '9px',
                fontWeight: 700,
                color: ag.color,
                marginTop: '2px',
                fontFamily: 'monospace',
              }}
            >
              {ag.colorTag}
            </span>
          )}
        </div>
      ))}
    </div>
  )
}
