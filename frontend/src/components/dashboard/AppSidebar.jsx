import React from 'react'
import {
  LayoutDashboard,
  Users,
  Compass,
  CalendarPlus,
  MapPin,
  Cpu,
  Activity,
  ShieldCheck,
  Leaf,
  Bot,
  MessageSquare,
  Navigation,
} from 'lucide-react'

export default function AppSidebar({
  activeTab,
  onSelectTab,
  onOpenHostModal,
  onOpenChat,
  onOpenProfile,
  currentProfile,
  unreadDms = 0,
  theme = 'light',
}) {
  const isLight = theme === 'light'

  const navItems = [
    { id: 'overview', label: 'Campus & City Feed', icon: LayoutDashboard },
    { id: 'student', label: 'Student Community', icon: MessageSquare, unread: unreadDms },
    { id: 'events', label: 'Campus Events', icon: Compass },
    { id: 'traffic', label: 'Traffic & Student Commute', icon: Navigation },
    { id: 'environment', label: 'Campus Climate & Eco', icon: Leaf },
    { id: 'map', label: 'Belagavi Map Atlas', icon: MapPin },
    { id: 'agents_core', label: '4 Intelligent Agents', icon: Cpu },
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
        {/* Brand Header */}
        <div
          style={{
            padding: '18px 16px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            borderBottom: '1px solid var(--border-hairline)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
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
                Belagavi City Mesh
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
        </div>

        {/* Primary Navigation */}
        <nav style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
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
                {item.unread > 0 && (
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 800,
                      padding: '1px 7px',
                      borderRadius: '999px',
                      backgroundColor: 'var(--accent)',
                      color: '#FFFFFF',
                    }}
                  >
                    {item.unread}
                  </span>
                )}
              </div>
            )
          })}
        </nav>

        {/* Action Button: Host Gathering */}
        <div style={{ padding: '6px 14px' }}>
          <button
            onClick={onOpenHostModal}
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
            <CalendarPlus size={14} />
            <span>Host Gathering</span>
          </button>
        </div>

        {/* Mascot Perch Drop Ledge (Sidebar Shelf) */}
        <div
          data-snap-ledge="sidebar-shelf"
          title="Drop any Mascot Companion here to perch on the sidebar shelf"
          style={{
            margin: '14px 14px 8px',
            padding: '12px 10px',
            borderRadius: 'var(--radius-md)',
            border: '1.5px dashed var(--border-hairline)',
            backgroundColor: 'var(--bg-surface-raised)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            minHeight: '68px',
            transition: 'all 0.2s ease',
            userSelect: 'none',
          }}
        >
          <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-secondary)' }}>
            Mascot Perch Shelf
          </span>
          <span style={{ fontSize: '9px', color: 'var(--text-dim)' }}>
            Drop on line to dock
          </span>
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
          </div>
        </div>
      )}

      {/* Footer Status with Drop Ledge */}
      <div
        data-snap-ledge="sidebar-footer"
        style={{
          padding: '16px 20px',
          borderTop: '1px solid var(--border-hairline)',
          backgroundColor: 'var(--bg-surface-raised)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              backgroundColor: 'var(--agent-student)',
            }}
          />
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Belagavi Mesh Online
          </span>
        </div>
        <div style={{ fontSize: '10px', color: 'var(--text-dim)', marginTop: '4px', fontFamily: 'monospace' }}>
          Autonomous Multi-Agent v2.4
        </div>
      </div>
    </aside>
  )
}
