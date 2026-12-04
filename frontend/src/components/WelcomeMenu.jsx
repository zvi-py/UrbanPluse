import React, { useState, useEffect } from 'react'
import {
  Users,
  MessageSquare,
  Compass,
  Navigation,
  Leaf,
  Bot,
  X,
  HelpCircle,
} from 'lucide-react'
import CityTownBackdrop from './CityTownBackdrop.jsx'

export default function WelcomeMenu({
  currentProfile,
  unreadDms = 0,
  onSelectTab,
  onOpenChatSubView,
  onOpenAgentChat,
  onOpenProfile,
  onStartHomeTour,
  theme = 'light',
}) {
  const [showWelcomeToast, setShowWelcomeToast] = useState(true)
  const [hoveredId, setHoveredId] = useState(null)

  useEffect(() => {
    const t = setTimeout(() => setShowWelcomeToast(false), 5000)
    return () => clearTimeout(t)
  }, [])

  const firstName = (currentProfile?.name || currentProfile?.username || 'there').split(' ')[0]

  const cards = [
    {
      id: 'feed',
      title: 'Community Feed',
      description: 'Read articles & updates, swap extra passes & find project partners.',
      icon: Users,
      accent: '#265B9A',
      tint: 'rgba(38, 91, 154, 0.12)',
      glow: 'rgba(38, 91, 154, 0.2)',
      onClick: () => {
        if (onOpenChatSubView) onOpenChatSubView('feed')
        onSelectTab('student', 'feed')
      },
    },
    {
      id: 'chat',
      title: 'Live Chat & Friends',
      description: 'Message classmates, join rooms & connect with friends.',
      icon: MessageSquare,
      accent: '#9A243F',
      tint: 'rgba(154, 36, 63, 0.12)',
      glow: 'rgba(154, 36, 63, 0.22)',
      badge: unreadDms > 0 ? `${unreadDms} unread` : null,
      onClick: () => {
        if (onOpenChatSubView) onOpenChatSubView('chat')
        onSelectTab('student', 'chat')
      },
    },
    {
      id: 'events',
      title: 'Events & Clubs',
      description: 'Browse hackathons, fests, concerts & local community clubs.',
      icon: Compass,
      accent: '#930400',
      tint: 'rgba(147, 4, 0, 0.11)',
      glow: 'rgba(147, 4, 0, 0.2)',
      onClick: () => onSelectTab('events'),
    },
    {
      id: 'traffic',
      title: 'Traffic & Routes',
      description: 'Check corridor congestion, railway gates & faster detours.',
      icon: Navigation,
      accent: '#B45309',
      tint: 'rgba(180, 83, 9, 0.12)',
      glow: 'rgba(180, 83, 9, 0.18)',
      onClick: () => onSelectTab('traffic'),
    },
    {
      id: 'climate',
      title: 'Climate & Quiet Spots',
      description: 'See live air quality, weather & calm study places.',
      icon: Leaf,
      accent: '#5D673B',
      tint: 'rgba(93, 103, 59, 0.13)',
      glow: 'rgba(93, 103, 59, 0.2)',
      onClick: () => onSelectTab('environment'),
    },
    {
      id: 'agents',
      title: 'Ask City Agents',
      description: 'Talk with Rover, Scout, Scholar & Guardian anytime.',
      icon: Bot,
      accent: '#9A243F',
      tint: 'rgba(154, 36, 63, 0.12)',
      glow: 'rgba(154, 36, 63, 0.22)',
      onClick: () => {
        if (onOpenAgentChat) onOpenAgentChat('traffic')
        else if (onOpenProfile) onOpenProfile()
      },
    },
  ]

  return (
    <div
      className="welcome-menu-wrap"
      style={{
        flex: 1,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 24px 72px',
        minHeight: '100%',
        position: 'relative',
      }}
    >
      <CityTownBackdrop theme={theme} />
      <div style={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: '880px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {/* Clean Greeting Heading */}
        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(28px, 4vw, 40px)',
            fontWeight: 700,
            color: 'var(--accent)',
            margin: '0 0 8px 0',
            textAlign: 'center',
            letterSpacing: '-0.02em',
          }}
        >
          Welcome back, {firstName}!
        </h1>
        <p
          style={{
            fontSize: '14.5px',
            color: 'var(--text-secondary)',
            margin: '0 0 14px 0',
            textAlign: 'center',
          }}
        >
          What would you like to do today?
        </p>

        {onStartHomeTour && (
          <button
            type="button"
            onClick={onStartHomeTour}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              marginBottom: '26px',
              borderRadius: '999px',
              border: '1px solid var(--border-hairline)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
            }}
          >
            <HelpCircle size={13} color="var(--accent)" />
            <span>Quick tour: How to use this page</span>
          </button>
        )}

        {/* 3x2 Centered Action Tiles Grid */}
        <div
          className="welcome-cards-grid"
          style={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '18px',
          }}
        >
          {cards.map((card) => {
            const Icon = card.icon
            const isHovered = hoveredId === card.id
            return (
              <button
                key={card.id}
                type="button"
                className="welcome-card-btn"
                data-tour-id={`card-${card.id}`}
                onClick={card.onClick}
                onMouseEnter={() => setHoveredId(card.id)}
                onMouseLeave={() => setHoveredId(null)}
                style={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  padding: '28px 22px',
                  borderRadius: '18px',
                  backgroundColor: theme === 'dark' ? 'rgba(28, 24, 22, 0.88)' : 'rgba(255, 255, 255, 0.88)',
                  backdropFilter: 'blur(4px)',
                  border: isHovered ? `1.5px solid ${card.accent}66` : '1px solid var(--border-hairline)',
                  boxShadow: isHovered
                    ? `0 14px 34px ${card.glow}, 0 4px 12px rgba(0, 0, 0, 0.04)`
                    : '0 2px 10px rgba(0, 0, 0, 0.03)',
                  transform: isHovered ? 'translateY(-3px)' : 'translateY(0)',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  cursor: 'pointer',
                }}
              >
                {card.badge && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '12px',
                      right: '14px',
                      fontSize: '10px',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      backgroundColor: card.tint,
                      color: card.accent,
                    }}
                  >
                    {card.badge}
                  </span>
                )}

                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    backgroundColor: card.tint,
                    color: card.accent,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '14px',
                    boxShadow: isHovered ? `0 0 24px ${card.glow}` : 'none',
                    transition: 'box-shadow 0.2s ease',
                  }}
                >
                  <Icon size={21} />
                </div>

                <div
                  className="welcome-card-title"
                  style={{
                    fontSize: '16px',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    marginBottom: '6px',
                  }}
                >
                  {card.title}
                </div>

                <div
                  className="welcome-card-desc"
                  style={{
                    fontSize: '12.5px',
                    color: 'var(--text-dim)',
                    lineHeight: 1.45,
                    maxWidth: '220px',
                  }}
                >
                  {card.description}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Subtle Bottom Welcome Toast Card */}
      {showWelcomeToast && (
        <div
          className="welcome-toast-card"
          style={{
            position: 'fixed',
            bottom: '70px',
            right: '24px',
            zIndex: 9980,
            width: '260px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-hairline)',
            borderRadius: '14px',
            padding: '12px 14px',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.1)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Welcome!
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Nice to see you, {firstName}.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowWelcomeToast(false)}
            aria-label="Dismiss welcome note"
            style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: '2px' }}
          >
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  )
}
