import React from 'react'
import {
  Compass,
  CalendarPlus,
  MessageSquare,
  Navigation,
  LogOut,
  FileText,
  User,
  Settings,
} from 'lucide-react'

export default function AppSidebar({
  activeTab,
  onSelectTab,
  onOpenHostModal,
  onOpenPostModal,
  onOpenProfile,
  onOpenSettings,
  onLogout,
  currentProfile,
  unreadDms = 0,
}) {
  const navItems = [
    { id: 'events', label: 'Belagavi Events', icon: Compass },
    { id: 'traffic', label: 'Belagavi Traffic', icon: Navigation },
  ]

  return (
    <aside
      className="video-sidebar"
      style={{
        width: '230px',
        minWidth: '230px',
        backgroundColor: 'var(--bg-surface)',
        borderRight: '1px solid var(--border-hairline)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100vh',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        userSelect: 'none',
        transition: 'background-color 0.2s ease, border-color 0.2s ease',
      }}
    >
      <div>
        {/* Brand Header (click to return to Community & Chat first page) */}
        <div
          style={{
            padding: '18px 16px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            borderBottom: '1px solid var(--border-hairline)',
          }}
        >
          <div
            onClick={() => onSelectTab('student')}
            title="Return to Belagavi Community & Chat"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: '15px',
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-display)',
                }}
              >
                URBANPULSE
              </div>
              <div
                style={{
                  fontSize: '9px',
                  color: 'var(--text-dim)',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  fontWeight: 700,
                }}
              >
                Belagavi
              </div>
            </div>

            {/* App Brand Icon */}
            <div
              title="UrbanPulse"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                overflow: 'hidden',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#FFFFFF',
                boxShadow: 'var(--shadow-glass)',
              }}
            >
              <img src="/app-icon.png" alt="UrbanPulse Icon" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectTab('student')}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              padding: '6px 10px',
              borderRadius: 'var(--radius-pill)',
              border: activeTab === 'student' ? '1px solid var(--agent-student-border)' : '1px solid var(--border-hairline)',
              backgroundColor: activeTab === 'student' ? 'var(--agent-student-bg)' : 'var(--bg-surface-raised)',
              color: activeTab === 'student' ? 'var(--agent-student)' : 'var(--text-secondary)',
              fontSize: '11px',
              fontWeight: activeTab === 'student' ? 700 : 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <MessageSquare size={12} />
              <span>Feed &amp; Live Chat</span>
            </span>
            {unreadDms > 0 && (
              <span
                style={{
                  fontSize: '9.5px',
                  fontWeight: 800,
                  padding: '1px 6px',
                  borderRadius: '999px',
                  backgroundColor: 'var(--accent)',
                  color: '#FFFFFF',
                }}
              >
                {unreadDms}
              </span>
            )}
          </button>
        </div>

        {/* Focused City Navigation (Events & Traffic only) */}
        <div style={{ padding: '10px 16px 2px', fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-dim)' }}>
          City Live
        </div>
        <nav aria-label="Sidebar Navigation" style={{ padding: '4px 10px 8px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id

            const itemBg = isActive ? 'var(--accent-light)' : 'transparent'
            const itemColor = isActive ? 'var(--accent)' : 'var(--text-secondary)'

            return (
              <div
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '9px 14px',
                  borderRadius: 'var(--radius-pill)',
                  color: itemColor,
                  backgroundColor: itemBg,
                  fontSize: '12.5px',
                  fontWeight: isActive ? 700 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <Icon size={15} color={isActive ? 'var(--accent)' : 'var(--text-dim)'} />
                <span style={{ flex: 1 }}>{item.label}</span>
              </div>
            )
          })}
        </nav>

        {/* Publish & Post Actions (Article / Update / Gathering) */}
        <div style={{ padding: '8px 14px', borderTop: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: '7px' }}>
          <div style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-dim)', padding: '2px 2px 0' }}>
            Publish
          </div>
          {onOpenPostModal && (
            <button
              type="button"
              onClick={onOpenPostModal}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '9px 14px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--accent)',
                border: 'none',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                boxShadow: '0 4px 10px rgba(147, 4, 0, 0.22)',
              }}
            >
              <FileText size={14} />
              <span>Post Article / Update</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenHostModal}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '8px 12px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              color: 'var(--text-primary)',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <CalendarPlus size={13} color="var(--accent)" />
            <span>Host Gathering</span>
          </button>
        </div>

        {/* Profile & Settings Navigation */}
        <div style={{ padding: '8px 10px', borderTop: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <div style={{ padding: '2px 6px 4px', fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-dim)' }}>
            Account
          </div>

          {onOpenProfile && (
            <button
              type="button"
              onClick={() => onOpenProfile()}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '9px 14px',
                borderRadius: 'var(--radius-pill)',
                border: 'none',
                backgroundColor: 'transparent',
                color: 'var(--text-secondary)',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <User size={15} color="var(--text-dim)" />
              <span style={{ flex: 1 }}>Profile</span>
              {currentProfile?.username && (
                <span style={{ fontSize: '10.5px', color: 'var(--text-dim)', fontWeight: 600 }}>
                  @{currentProfile.username}
                </span>
              )}
            </button>
          )}

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '9px 14px',
                borderRadius: 'var(--radius-pill)',
                border: 'none',
                backgroundColor: 'transparent',
                color: 'var(--text-secondary)',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <Settings size={15} color="var(--text-dim)" />
              <span style={{ flex: 1 }}>Settings</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Student Profile Trigger Card */}
      {onOpenProfile && (
        <div
          style={{
            padding: '10px 14px',
            borderTop: '1px solid var(--border-hairline)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div
            onClick={onOpenProfile}
            title="View your profile, followers, projects & Data Vault"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '7px 10px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                background: currentProfile?.color || 'var(--agent-student)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '11.5px',
                fontWeight: 800,
                flexShrink: 0,
                overflow: 'hidden',
              }}
            >
              {currentProfile?.avatarUrl ? (
                <img src={currentProfile.avatarUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                (currentProfile?.name || 'U')[0].toUpperCase()
              )}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentProfile?.name || 'Create Profile'}
              </div>
              <div style={{ fontSize: '9px', color: 'var(--text-dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentProfile ? `@${currentProfile.username} · ${currentProfile.college}` : 'Tap to set up identity'}
              </div>
            </div>
            {onLogout && currentProfile && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onLogout()
                }}
                title="Log out"
                aria-label="Log out from sidebar"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-dim)',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '6px',
                  flexShrink: 0,
                }}
              >
                <LogOut size={13} />
              </button>
            )}
          </div>
        </div>
      )}
    </aside>
  )
}
