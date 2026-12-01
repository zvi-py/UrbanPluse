import React, { useState, useEffect } from 'react'
import { Bell, X, CheckCheck, AlertTriangle } from 'lucide-react'
import { dataService } from '../../services/dataService.js'

export default function NotificationsModal({ isOpen, onClose, onSelectNotification }) {
  const [tick, setTick] = useState(0)

  useEffect(() => {
    return dataService.subscribe(() => setTick((t) => t + 1))
  }, [])

  if (!isOpen) return null

  const notifications = dataService.listNotifications()

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10065,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'flex-end',
        padding: '64px 20px 20px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '400px',
          maxHeight: '78vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.25)',
        }}
      >
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-hairline)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Bell size={16} color="var(--accent)" />
            <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
              Notifications ({notifications.length})
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {notifications.some((n) => !n.read) && (
              <button
                type="button"
                onClick={() => dataService.markAllNotificationsRead()}
                style={{ background: 'transparent', border: 'none', color: 'var(--agent-student)', fontSize: '11px', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                <CheckCheck size={12} /> Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {notifications.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-dim)' }}>
              No notifications yet.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => {
                  dataService.markNotificationRead(n.id)
                  if (onSelectNotification) onSelectNotification(n)
                }}
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  backgroundColor: n.read ? 'var(--bg-surface-raised)' : 'var(--accent-light)',
                  border: `1px solid ${n.read ? 'var(--border-hairline)' : 'var(--border-accent)'}`,
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                  {n.type === 'city_check_alert' && <AlertTriangle size={13} color="var(--accent)" />}
                  <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {n.title}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  {n.body}
                </div>
                <div style={{ fontSize: '10px', color: 'var(--text-dim)', marginTop: '4px' }}>
                  {new Date(n.created_at).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
