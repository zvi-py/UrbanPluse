import React, { useState } from 'react'
import { Flag, X, CheckCircle2 } from 'lucide-react'
import { dataService } from '../../services/dataService.js'

const REASONS = [
  'Spam or misleading content',
  'Ticket scalping above face value / advance payment ask',
  'Harassment or abusive language',
  'Private phone number or home address shared publicly',
  'Unsafe meetup venue or misinformation',
]

export default function ReportDialog({ isOpen, targetType, targetId, targetLabel = '', onClose }) {
  const [selectedReason, setSelectedReason] = useState(REASONS[0])
  const [notes, setNotes] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    try {
      const fullReason = notes.trim() ? `${selectedReason} — ${notes.trim()}` : selectedReason
      dataService.createReport({ targetType, targetId, reason: fullReason })
      setSubmitted(true)
      setTimeout(() => {
        setSubmitted(false)
        setNotes('')
        onClose()
      }, 1100)
    } catch (err) {
      setError(err.message || 'Could not submit report.')
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Report content"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10080,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(6px)',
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
          maxWidth: '430px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 'var(--radius-lg)',
          padding: '22px',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.28)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Flag size={16} color="var(--accent)" />
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Report {targetType}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        {targetLabel && (
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '12px', padding: '8px 10px', borderRadius: '8px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)' }}>
            {targetLabel}
          </div>
        )}

        {submitted ? (
          <div style={{ padding: '20px 10px', textAlign: 'center', color: 'var(--status-ok)', fontWeight: 700, fontSize: '13.5px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={28} />
            <span>Submitted to the moderator review queue. Thank you!</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-dim)', marginBottom: '6px', textTransform: 'uppercase' }}>
                Reason
              </label>
              <select
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-primary)',
                  fontSize: '12.5px',
                }}
              >
                {REASONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-dim)', marginBottom: '6px', textTransform: 'uppercase' }}>
                Additional context (optional)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Describe what happened..."
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-primary)',
                  fontSize: '12.5px',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            {error && (
              <div role="alert" style={{ fontSize: '12px', color: '#DC2626', fontWeight: 600 }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={onClose}
                style={{
                  padding: '8px 16px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'transparent',
                  color: 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  padding: '8px 18px',
                  borderRadius: 'var(--radius-pill)',
                  border: 'none',
                  backgroundColor: 'var(--accent)',
                  color: '#FFFFFF',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Submit Report
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
