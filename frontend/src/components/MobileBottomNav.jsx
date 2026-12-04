import React from 'react'
import {
  Home,
  Compass,
  CalendarPlus,
  Navigation,
  MessageSquare,
  Leaf,
} from 'lucide-react'

export default function MobileBottomNav({
  activeTab,
  onSelectTab,
  onOpenHostModal,
}) {
  const tabs = [
    {
      id: 'home',
      label: 'Home',
      icon: Home,
      color: 'var(--accent)',
      activeColor: 'var(--accent)',
      activeBg: 'var(--accent-light)',
    },
    {
      id: 'student',
      label: 'Chat',
      icon: MessageSquare,
      color: 'var(--agent-student)',
      activeColor: 'var(--agent-student)',
      activeBg: 'var(--agent-student-bg)',
    },
    {
      id: 'events',
      label: 'Events',
      icon: Compass,
      color: 'var(--agent-events)',
      activeColor: 'var(--agent-events)',
      activeBg: 'var(--agent-events-bg)',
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
      label: 'Traffic',
      icon: Navigation,
      color: 'var(--agent-traffic)',
      activeColor: 'var(--agent-traffic)',
      activeBg: 'var(--agent-traffic-bg)',
    },
    {
      id: 'environment',
      label: 'Climate',
      icon: Leaf,
      color: 'var(--agent-env, #5D673B)',
      activeColor: 'var(--agent-env, #5D673B)',
      activeBg: 'rgba(93, 103, 59, 0.12)',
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
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                backgroundColor: t.bgColor,
                color: t.color,
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 14px rgba(147, 4, 0, 0.35)',
                cursor: 'pointer',
                transform: 'translateY(-6px)',
                transition: 'all 0.15s ease',
                flexShrink: 0,
              }}
              title="Post Campus Event"
            >
              <IconComponent size={18} />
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
