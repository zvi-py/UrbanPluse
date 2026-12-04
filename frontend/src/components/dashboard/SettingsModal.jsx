import React, { useState, useEffect } from 'react'
import {
  X,
  Sun,
  Moon,
  Volume2,
  Compass,
  Leaf,
  Home,
  Database,
  Shield,
  LogOut,
  Trash2,
  User,
  Lock,
} from 'lucide-react'
import { dataService } from '../../services/dataService.js'
import {
  getStoredStudentLocation,
  requestAndTrackLiveLocation,
  setManualAreaLocation,
  stopLiveLocation,
  subscribeLocationChanges,
} from '../../utils/locationTracker.js'

/**
 * Global application Settings modal opened from the left sidebar.
 * Provides appearance controls, city views/tour shortcuts, privacy unblock list,
 * and account management (profile, lock screen, sign out, delete account).
 */
export default function SettingsModal({
  isOpen,
  onClose,
  theme,
  onToggleTheme,
  currentProfile,
  onOpenProfile,
  onOpenDataVault,
  onSelectTab,
  onReplayAgentIntro,
  onStartHomeTour,
  onLock,
  onLogout,
}) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [tick, setTick] = useState(0)
  const [studentLoc, setStudentLoc] = useState(() => getStoredStudentLocation())
  const [locHint, setLocHint] = useState('')

  useEffect(() => {
    return subscribeLocationChanges((nextLoc) => setStudentLoc(nextLoc))
  }, [])

  useEffect(() => {
    if (!isOpen) {
      setConfirmDelete(false)
      setDeleteError('')
    }
  }, [isOpen])

  if (!isOpen) return null

  const isLight = theme === 'light'
  const blockedUsers = dataService.getBlockedUsers()

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="UrbanPulse Settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10060,
        backgroundColor: 'rgba(15, 23, 42, 0.7)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          maxHeight: '90vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 'var(--radius-xl)',
          padding: '24px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        {/* Modal Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              Settings &amp; Preferences
            </h2>
            <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: 'var(--text-dim)' }}>
              Customize appearance, Belagavi city tools, privacy &amp; your account
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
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
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Section 1: Appearance */}
        <div style={{ padding: '14px', borderRadius: '12px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isLight ? <Sun size={18} color="var(--accent)" /> : <Moon size={18} color="var(--accent)" />}
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>Theme Mode</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)' }}>
                Currently using {isLight ? 'Light Campus' : 'Dark Studio'} theme
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            style={{
              padding: '7px 14px',
              borderRadius: 'var(--radius-pill)',
              border: '1px solid var(--border-hairline)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Switch to {isLight ? 'Dark' : 'Light'}
          </button>
        </div>

        {/* Section 1b: Live Student Location & Agent Training */}
        <div style={{ padding: '14px', borderRadius: '12px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Live Location &amp; Agent Training
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)' }}>
                {studentLoc?.enabled
                  ? `Active near ${studentLoc.area} (trains zone activity & personalizes routes/events)`
                  : 'Paused — share your general Belagavi area to personalize all 4 agents'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await requestAndTrackLiveLocation()
                    setLocHint(`Tracking active near ${res?.state?.area || 'Belagavi'}`)
                  } catch {
                    setManualAreaLocation('Camp')
                    setLocHint('GPS blocked by browser — pinned area to Camp cleanly.')
                  }
                }}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-pill)',
                  border: 'none',
                  backgroundColor: 'var(--accent)',
                  color: '#FFFFFF',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {studentLoc?.enabled ? 'Refresh GPS' : 'Enable Live GPS'}
              </button>
              {studentLoc?.enabled && (
                <button
                  type="button"
                  onClick={() => {
                    stopLiveLocation()
                    setLocHint('Location tracking paused.')
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-pill)',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-secondary)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Pause
                </button>
              )}
            </div>
          </div>
          {locHint && <div style={{ fontSize: '11px', color: 'var(--accent)', fontWeight: 600 }}>{locHint}</div>}
        </div>

        {/* Section 2: City Views & Guides */}
        <div style={{ padding: '14px', borderRadius: '12px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-dim)' }}>
            City Modules &amp; Agents
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              type="button"
              onClick={() => {
                onSelectTab?.('environment')
                onClose()
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Leaf size={14} color="var(--agent-env)" />
              <span>Climate &amp; AQI</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectTab?.('home')
                onClose()
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Home size={14} color="var(--accent)" />
              <span>Welcome Menu</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose()
                onReplayAgentIntro?.()
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Volume2 size={14} color="var(--agent-events)" />
              <span>Agent Voice Intro</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose()
                onStartHomeTour?.()
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Compass size={14} color="var(--agent-student)" />
              <span>Quick Tour</span>
            </button>
          </div>
        </div>

        {/* Section 3: Privacy & Local Storage */}
        <div style={{ padding: '14px', borderRadius: '12px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Shield size={15} color="var(--agent-student)" />
              <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>Privacy &amp; Data</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose()
                onOpenDataVault?.()
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 11px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Database size={12} />
              <span>Open Data Vault</span>
            </button>
          </div>

          {blockedUsers.length === 0 ? (
            <div data-refresh={tick} style={{ fontSize: '11.5px', color: 'var(--text-dim)' }}>
              No blocked accounts.
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {blockedUsers.map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => {
                    dataService.unblockUser(u)
                    setTick((t) => t + 1)
                  }}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-pill)',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-secondary)',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Unblock @{u}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Section 4: Account */}
        {currentProfile && (
          <div style={{ padding: '14px', borderRadius: '12px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-dim)' }}>
              Account (@{currentProfile.username})
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onOpenProfile?.(currentProfile.username)
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <User size={13} />
                <span>Edit Profile</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose()
                  onLogout?.()
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <LogOut size={13} />
                <span>Sign Out</span>
              </button>

              {onLock && (
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onLock()
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 12px',
                    borderRadius: 'var(--radius-pill)',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <Lock size={13} />
                  <span>Lock / Login Screen</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setDeleteError('')
                  setConfirmDelete((v) => !v)
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid rgba(220, 38, 38, 0.35)',
                  backgroundColor: 'rgba(220, 38, 38, 0.08)',
                  color: '#DC2626',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Trash2 size={13} />
                <span>Delete Account</span>
              </button>
            </div>

            {confirmDelete && (
              <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(220, 38, 38, 0.35)', backgroundColor: 'var(--bg-surface)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-primary)', fontWeight: 600 }}>
                  Permanently delete @{currentProfile.username} and remove your posts, comments &amp; memberships?
                </div>
                {deleteError && <div style={{ fontSize: '11.5px', color: '#DC2626' }}>{deleteError}</div>}
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    style={{ padding: '5px 12px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '11.5px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        dataService.deleteProfile(currentProfile.username)
                        setConfirmDelete(false)
                        onClose()
                      } catch (err) {
                        setDeleteError(err?.message || 'Unable to delete account.')
                      }
                    }}
                    style={{ padding: '5px 14px', borderRadius: 'var(--radius-pill)', border: 'none', backgroundColor: '#DC2626', color: '#FFFFFF', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Confirm Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
