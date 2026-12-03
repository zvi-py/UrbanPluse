import React, { useState, useEffect } from 'react'
import { MapPin, RefreshCw, Sun, Moon, Bot, Clock, Lock, Bell } from 'lucide-react'

export default function AppHeader({
  onRefresh,
  loading,
  theme,
  onToggleTheme,
  onOpenAssistant,
  onOpenProfile,
  onLock,
  currentProfile,
  unreadNotifications = 0,
  onOpenNotifications,
}) {
  const isLight = theme === 'light'

  // Live ticking clock & date (Asia/Kolkata IST)
  const [currentTime, setCurrentTime] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const formattedDate = currentTime.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  const formattedTime = currentTime.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })

  return (
    <header
      className="app-header-container"
      style={{
        height: '56px',
        borderBottom: '1px solid var(--border-hairline)',
        backgroundColor: 'var(--bg-surface)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        position: 'sticky',
        top: 0,
        zIndex: 90,
        transition: 'background-color 0.2s ease, border-color 0.2s ease',
      }}
    >
      {/* Mobile Brand Title (Shown only on phone screens) */}
      <div className="app-header-mobile-brand mobile-only">
        <img src="/app-icon.png" alt="UrbanPulse" style={{ width: '28px', height: '28px', borderRadius: '7px', objectFit: 'contain' }} />
        <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
          UrbanPulse
        </span>
      </div>

      {/* Belagavi Location Pill (Desktop) */}
      <div className="app-header-search-desktop desktop-only" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 13px',
            borderRadius: 'var(--radius-pill)',
            backgroundColor: 'var(--bg-surface-raised)',
            border: '1px solid var(--border-hairline)',
            color: 'var(--text-secondary)',
            fontSize: '12px',
            fontWeight: 600,
            whiteSpace: 'nowrap',
          }}
        >
          <MapPin size={13} color="var(--accent)" />
          <span>Belagavi, Karnataka</span>
        </div>
      </div>

      {/* Right Controls: Sync Status, Theme Toggle, Refresh */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {/* All-Agents Multi-Agent City Briefing Assistant */}
        {onOpenAssistant && (
          <button
            onClick={onOpenAssistant}
            title="Open Belagavi Multi-Agent Executive Briefing"
            style={{
              background: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              color: 'var(--text-primary)',
              padding: '5px 12px',
              borderRadius: 'var(--radius-pill)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              fontSize: '11px',
              fontWeight: 700,
              transition: 'all 0.15s ease',
            }}
          >
            <Bot size={13} color="var(--accent)" />
            <span>Briefing</span>
          </button>
        )}

        {/* Live Date & Time Clock (Real-time IST) */}
        <div
          className="desktop-only"
          title={`Live Indian Standard Time: ${formattedDate} ${formattedTime}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 11px',
            borderRadius: 'var(--radius-pill)',
            backgroundColor: 'var(--bg-surface-raised)',
            border: '1px solid var(--border-hairline)',
            color: 'var(--text-secondary)',
            fontSize: '11px',
            fontWeight: 600,
            fontFamily: 'monospace',
            whiteSpace: 'nowrap',
          }}
        >
          <Clock size={12} color="var(--accent)" />
          <span>{formattedDate} · {formattedTime}</span>
        </div>

        {/* Telemetry Refresh */}
        <button
          onClick={onRefresh}
          title="Refresh Telemetry"
          style={{
            background: 'var(--bg-surface-raised)',
            border: '1px solid var(--border-hairline)',
            color: 'var(--text-secondary)',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <RefreshCw size={13} className={loading ? 'spin' : ''} />
        </button>

        {/* Theme Toggle (Light / Dark) */}
        <button
          onClick={onToggleTheme}
          title={`Switch to ${isLight ? 'Dark' : 'Light'} Mode`}
          style={{
            background: 'var(--bg-surface-raised)',
            border: '1px solid var(--border-hairline)',
            color: 'var(--text-primary)',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          {isLight ? <Moon size={14} /> : <Sun size={14} />}
        </button>

        {/* Notifications Bell */}
        {onOpenNotifications && (
          <button
            onClick={onOpenNotifications}
            title="City Check & Community Notifications"
            aria-label="Notifications"
            style={{
              position: 'relative',
              background: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              color: 'var(--text-secondary)',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <Bell size={13} />
            {unreadNotifications > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-3px',
                  right: '-3px',
                  minWidth: '15px',
                  height: '15px',
                  borderRadius: '999px',
                  backgroundColor: 'var(--accent)',
                  color: '#FFFFFF',
                  fontSize: '9px',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 3px',
                }}
              >
                {unreadNotifications}
              </span>
            )}
          </button>
        )}

        {/* Student Profile Trigger */}
        {onOpenProfile && (
          <button
            onClick={onOpenProfile}
            title={currentProfile ? `@${currentProfile.username} · ${currentProfile.college}` : 'Open Profile'}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '3px 10px 3px 4px',
              borderRadius: 'var(--radius-pill)',
              background: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              fontSize: '11.5px',
              fontWeight: 700,
              transition: 'all 0.15s ease',
            }}
          >
            <div
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: currentProfile?.color || 'var(--agent-student)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '11px',
                fontWeight: 800,
                boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                overflow: 'hidden',
              }}
            >
              {currentProfile?.avatarUrl ? (
                <img src={currentProfile.avatarUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                (currentProfile?.name || 'U')[0].toUpperCase()
              )}
            </div>
            <span className="desktop-only" style={{ maxWidth: '95px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {currentProfile ? `@${currentProfile.username}` : 'Profile'}
            </span>
          </button>
        )}

        {/* Lock / Sign Out Button */}
        {onLock && (
          <button
            onClick={onLock}
            title="Lock Dashboard (Return to Login Gate)"
            style={{
              background: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              color: 'var(--text-secondary)',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Lock size={13} />
          </button>
        )}
      </div>
    </header>
  )
}
