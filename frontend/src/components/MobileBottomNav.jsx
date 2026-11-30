import React from 'react'
import {
  Compass,
  Users,
  CalendarPlus,
  Navigation,
  Leaf,
  MessageSquare,
  Radio,
} from 'lucide-react'

export default function MobileBottomNav({
  activeTab,
  onSelectTab,
  onOpenHostModal,
  onOpenChat,
}) {
  const tabs = [
    {
      id: 'overview',
      label: 'Feed',
      icon: Compass,
      color: 'var(--agent-traffic)',
      activeColor: 'var(--agent-traffic)',
      activeBg: 'var(--agent-traffic-bg)',
    },
    {
      id: 'student',
      label: 'Discord',
      icon: MessageSquare,
      color: 'var(--agent-student)',
      activeColor: 'var(--agent-student)',
      activeBg: 'var(--agent-student-bg)',
      badge: 'LIVE',
    },
    {
      id: 'post',
      label: 'Post',
      icon: CalendarPlus,
      isAction: true,
      color: '#FFFFFF',
      bgColor: 'var(--agent-traffic)',
    },
    {
      id: 'traffic',
      label: 'Commute',
      icon: Navigation,
      color: 'var(--agent-traffic)',
      activeColor: 'var(--agent-traffic)',
      activeBg: 'var(--agent-traffic-bg)',
    },
    {
      id: 'environment',
      label: 'Climate',
      icon: Leaf,
      color: 'var(--agent-env)',
      activeColor: 'var(--agent-env)',
      activeBg: 'var(--agent-env-bg)',
    },
  ]

  return (
    <nav
      className="mobile-bottom-nav"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: '62px',
        backgroundColor: 'var(--bg-surface, #FFFFFF)',
        borderTop: '1px solid var(--border-hairline)',
        boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        padding: '0 8px',
        zIndex: 9999,
        backdropFilter: 'blur(10px)',
      }}
    >
      {tabs.map((t) => {
        const IconComponent = t.icon
        const isActive = activeTab === t.id

        if (t.isAction) {
          return (
            <button
              key={t.id}
              onClick={onOpenHostModal}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                backgroundColor: t.bgColor,
                color: t.color,
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 14px rgba(147, 4, 0, 0.35)',
                cursor: 'pointer',
                transform: 'translateY(-8px)',
                transition: 'all 0.15s ease',
              }}
              title="Post Campus Event"
            >
              <IconComponent size={20} />
            </button>
          )
        }

        return (
          <button
            key={t.id}
            onClick={() => onSelectTab(t.id)}
            style={{
              flex: 1,
              minWidth: 0,
              background: 'transparent',
              border: 'none',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '2px',
              padding: '6px 2px',
              borderRadius: 'var(--radius-md, 8px)',
              cursor: 'pointer',
              color: isActive ? t.activeColor : 'var(--text-secondary)',
              position: 'relative',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{ position: 'relative' }}>
              <IconComponent size={19} color={isActive ? t.activeColor : 'currentColor'} />
              {t.badge && (
                <span
                  style={{
                    position: 'absolute',
                    top: '-3px',
                    right: '-8px',
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: '#22C55E',
                    border: '1.5px solid #FFFFFF',
                    animation: 'pulse 1.5s infinite',
                  }}
                />
              )}
            </div>
            <span
              style={{
                fontSize: '10px',
                fontWeight: isActive ? 800 : 600,
                letterSpacing: '-0.01em',
                whiteSpace: 'nowrap',
                textOverflow: 'ellipsis',
                overflow: 'hidden',
                maxWidth: '100%',
              }}
            >
              {t.label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
