import React, { useState, useEffect } from 'react'
import { X, Shield, Check, Trash2, Flag } from 'lucide-react'
import { dataService } from '../../services/dataService.js'
import UserAvatar from '../community/UserAvatar.jsx'

export default function ModerationQueueModal({ isOpen, onClose, onOpenProfile }) {
  const [tick, setTick] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    return dataService.subscribe(() => setTick((t) => t + 1))
  }, [])

  if (!isOpen) return null

  const profile = dataService.getCurrentProfile()
  const isMod = profile && ['admin', 'moderator'].includes(profile.role)
  const submissions = dataService.listEventSubmissions()
  const reports = dataService.listReports()

  const handleDecision = (subId, decision) => {
    setError('')
    try {
      dataService.reviewEventSubmission(subId, decision)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleReport = (repId, status) => {
    setError('')
    try {
      dataService.resolveReport(repId, status)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Moderation review queue"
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
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '640px',
          maxHeight: '88vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 'var(--radius-xl)',
          padding: '24px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.35)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Shield size={18} color="var(--accent)" />
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              Community Review Queue
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close review queue" style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {!isMod && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              backgroundColor: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              fontSize: '12px',
              color: 'var(--text-secondary)',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <span>Viewing as <strong>@{profile?.username || 'member'}</strong> ({profile?.role || 'member'}). Moderator/admin role is required to approve or reject items.</span>
            <button
              type="button"
              onClick={() => dataService.switchCurrentUser('diya_deshpande')}
              style={{ padding: '4px 10px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--agent-events-border)', backgroundColor: 'var(--agent-events-bg)', color: 'var(--agent-events)', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
            >
              Switch to @diya_deshpande (Mod)
            </button>
          </div>
        )}

        {error && (
          <div role="alert" style={{ color: '#DC2626', fontSize: '12px', fontWeight: 600, marginBottom: '10px' }}>
            {error}
          </div>
        )}

        <h3 style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 10px 0' }}>
          Event Submissions ({submissions.filter((s) => s.status === 'pending').length} pending)
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '22px' }}>
          {submissions.length === 0 ? (
            <div style={{ padding: '16px', textAlign: 'center', fontSize: '12px', color: 'var(--text-dim)', border: '1px dashed var(--border-hairline)', borderRadius: '10px' }}>
              No submitted events in queue.
            </div>
          ) : (
            submissions.map((s) => (
              <div
                key={s.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', padding: '2px 7px', borderRadius: '999px', backgroundColor: s.status === 'approved' ? 'var(--status-ok-bg)' : s.status === 'rejected' ? 'var(--status-critical-bg)' : 'var(--status-info-bg)', color: s.status === 'approved' ? 'var(--status-ok)' : s.status === 'rejected' ? 'var(--status-critical)' : 'var(--status-info)' }}>
                      {s.status}
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>{s.payload.category} · {s.payload.area}</span>
                  </div>
                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>{s.payload.title}</div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>Submitted by</span>
                    <UserAvatar username={s.submitted_by} size={18} showHandle onClickProfile={onOpenProfile} />
                  </div>
                </div>

                {s.status === 'pending' && isMod && (
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => handleDecision(s.id, 'approved')}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 12px', borderRadius: 'var(--radius-pill)', border: 'none', backgroundColor: '#16A34A', color: '#FFFFFF', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      <Check size={12} /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(s.id, 'rejected')}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 12px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'transparent', color: '#DC2626', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      <Trash2 size={12} /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <h3 style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 10px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Flag size={14} color="var(--accent)" /> Safety Reports ({reports.filter((r) => r.status === 'open').length} open)
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {reports.length === 0 ? (
            <div style={{ padding: '16px', textAlign: 'center', fontSize: '12px', color: 'var(--text-dim)', border: '1px dashed var(--border-hairline)', borderRadius: '10px' }}>
              No safety reports open.
            </div>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)', fontWeight: 700, textTransform: 'uppercase' }}>
                    {r.target_type} ({r.target_id}) · {r.status}
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--text-primary)', marginTop: '2px' }}>{r.reason}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '2px' }}>Reported by @{r.reporter_username}</div>
                </div>
                {r.status === 'open' && isMod && (
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => handleReport(r.id, 'resolved')}
                      style={{ padding: '5px 10px', borderRadius: 'var(--radius-pill)', border: 'none', backgroundColor: 'var(--agent-student)', color: '#FFFFFF', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReport(r.id, 'dismissed')}
                      style={{ padding: '5px 10px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'transparent', color: 'var(--text-secondary)', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
