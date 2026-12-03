import React, { useState, useEffect, useRef } from 'react'
import { Send, Check, CheckCheck, Search, ArrowLeft, Flag, Ban, MessageSquare } from 'lucide-react'
import { dataService } from '../../services/dataService.js'
import UserAvatar from './UserAvatar.jsx'
import ReportDialog from './ReportDialog.jsx'

export default function DirectMessagesView({ initialRecipient = null, onOpenProfile }) {
  const [tick, setTick] = useState(0)
  const [activeThreadId, setActiveThreadId] = useState(null)
  const [searchText, setSearchText] = useState('')
  const [draft, setDraft] = useState('')
  const [reportTarget, setReportTarget] = useState(null)
  const endRef = useRef(null)

  useEffect(() => {
    return dataService.subscribe(() => setTick((t) => t + 1))
  }, [])

  useEffect(() => {
    if (initialRecipient) {
      try {
        const th = dataService.openDmThread(initialRecipient)
        setActiveThreadId(th.id)
        dataService.markThreadRead(th.id)
      } catch {}
    }
  }, [initialRecipient])

  const threads = dataService.listDmThreads()
  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0] || null

  useEffect(() => {
    if (activeThread) {
      dataService.markThreadRead(activeThread.id)
    }
  }, [activeThread?.id, tick])

  const messages = activeThread ? dataService.listDmMessages(activeThread.id) : []
  const me = dataService.getCurrentUsername()

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, activeThread?.id])

  const allPeople = dataService
    .listProfiles({ q: searchText })
    .filter((p) => p.username !== me)

  const handleSend = (e) => {
    if (e) e.preventDefault()
    if (!draft.trim() || !activeThread) return
    dataService.sendDmMessage(activeThread.otherUsername, draft.trim())
    setDraft('')
  }

  const formatTime = (iso) => {
    try {
      return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } catch {
      return ''
    }
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(230px, 300px) 1fr',
        minHeight: '520px',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-hairline)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
      }}
      className="dm-split-container"
    >
      {/* Left: Chat List + People Quick Start */}
      <div
        className={activeThread && activeThreadId ? 'dm-list-pane has-active' : 'dm-list-pane'}
        style={{
          borderRight: '1px solid var(--border-hairline)',
          backgroundColor: 'var(--bg-surface-raised)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ padding: '12px', borderBottom: '1px solid var(--border-hairline)' }}>
          <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
            Direct Messages
          </div>
          <div style={{ position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search chats or start DM..."
              style={{
                width: '100%',
                padding: '7px 10px 7px 30px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '12px',
              }}
            />
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {threads.map((th) => {
            const isSelected = activeThread?.id === th.id
            return (
              <button
                key={th.id}
                type="button"
                onClick={() => {
                  setActiveThreadId(th.id)
                  dataService.markThreadRead(th.id)
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '12px',
                  border: 'none',
                  borderBottom: '1px solid var(--border-hairline)',
                  backgroundColor: isSelected ? 'var(--agent-student-bg)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer',
                }}
              >
                <UserAvatar username={th.otherUsername} size={36} showOnlineDot />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {th.otherProfile?.name || `@${th.otherUsername}`}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-dim)', flexShrink: 0 }}>
                      {formatTime(th.last_message_at)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {th.last_message || 'Say hello!'}
                    </span>
                    {th.unreadCount > 0 && (
                      <span
                        style={{
                          minWidth: '18px',
                          height: '18px',
                          borderRadius: '999px',
                          backgroundColor: 'var(--accent)',
                          color: '#FFFFFF',
                          fontSize: '10px',
                          fontWeight: 800,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '0 5px',
                        }}
                      >
                        {th.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            )
          })}

          {/* Start a DM with any person */}
          {(() => {
            const threadPeers = new Set(threads.map((t) => t.otherUsername))
            const list = searchText.trim()
              ? allPeople
              : allPeople.filter((p) => !threadPeers.has(p.username))
            if (list.length === 0) return null
            return (
              <div style={{ padding: '10px 12px', borderTop: threads.length > 0 ? '1px solid var(--border-hairline)' : 'none' }}>
                <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-dim)', marginBottom: '6px' }}>
                  {searchText.trim() ? 'Matching People' : 'Message a Peer'}
                </div>
                {list.map((p) => (
                  <button
                    key={p.username}
                    type="button"
                    onClick={() => {
                      const th = dataService.openDmThread(p.username)
                      setActiveThreadId(th.id)
                      setSearchText('')
                    }}
                    style={{
                      width: '100%',
                      padding: '7px 8px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    <UserAvatar username={p.username} size={28} showOnlineDot showName showHandle />
                  </button>
                ))}
              </div>
            )
          })()}
        </div>
      </div>

      {/* Right: 1-to-1 Chat Window */}
      <div
        className={activeThread && activeThreadId ? 'dm-chat-pane has-active' : 'dm-chat-pane'}
        style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}
      >
        {!activeThread ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px', color: 'var(--text-dim)', textAlign: 'center' }}>
            <MessageSquare size={28} style={{ marginBottom: '8px', opacity: 0.6 }} />
            <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>No conversation selected</div>
            <div style={{ fontSize: '12px' }}>Search a student on the left or click Message on any profile or post.</div>
          </div>
        ) : (
          <>
            <div
              style={{
                padding: '12px 16px',
                borderBottom: '1px solid var(--border-hairline)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setActiveThreadId(null)}
                  className="mobile-only"
                  aria-label="Back to chats"
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', cursor: 'pointer' }}
                >
                  <ArrowLeft size={16} />
                </button>
                <UserAvatar
                  username={activeThread.otherUsername}
                  size={34}
                  showName
                  showHandle
                  showOnlineDot
                  onClickProfile={onOpenProfile}
                />
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => setReportTarget({ type: 'profile', id: activeThread.otherUsername, label: `@${activeThread.otherUsername}` })}
                  title="Report user"
                  style={{ padding: '6px', borderRadius: '50%', border: '1px solid var(--border-hairline)', backgroundColor: 'transparent', color: 'var(--text-dim)', cursor: 'pointer' }}
                >
                  <Flag size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    dataService.blockUser(activeThread.otherUsername)
                    setActiveThreadId(null)
                  }}
                  title="Block user"
                  style={{ padding: '6px', borderRadius: '50%', border: '1px solid var(--border-hairline)', backgroundColor: 'transparent', color: 'var(--text-dim)', cursor: 'pointer' }}
                >
                  <Ban size={13} />
                </button>
              </div>
            </div>

            <div style={{ flex: 1, padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '420px' }}>
              {messages.map((m) => {
                const isMine = m.sender_username === me
                return (
                  <div
                    key={m.id}
                    style={{
                      alignSelf: isMine ? 'flex-end' : 'flex-start',
                      maxWidth: '78%',
                      backgroundColor: isMine ? 'var(--agent-student)' : 'var(--bg-surface-raised)',
                      color: isMine ? '#FFFFFF' : 'var(--text-primary)',
                      border: isMine ? 'none' : '1px solid var(--border-hairline)',
                      borderRadius: isMine ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                      padding: '9px 13px',
                      fontSize: '13px',
                      lineHeight: 1.45,
                    }}
                  >
                    <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{m.body}</div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        gap: '4px',
                        fontSize: '10px',
                        opacity: 0.78,
                        marginTop: '4px',
                      }}
                    >
                      <span>{formatTime(m.created_at)}</span>
                      {isMine && (m.read ? <CheckCheck size={12} /> : <Check size={12} />)}
                    </div>
                  </div>
                )
              })}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={handleSend}
              style={{
                padding: '12px 14px',
                borderTop: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface-raised)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <textarea
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSend()
                  }
                }}
                placeholder={`Message @${activeThread.otherUsername}... (Enter to send)`}
                style={{
                  flex: 1,
                  padding: '9px 14px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontSize: '12.5px',
                  fontFamily: 'inherit',
                  resize: 'none',
                }}
              />
              <button
                type="submit"
                aria-label="Send direct message"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  border: 'none',
                  backgroundColor: 'var(--agent-student)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <Send size={14} />
              </button>
            </form>
          </>
        )}
      </div>

      <ReportDialog
        isOpen={Boolean(reportTarget)}
        targetType={reportTarget?.type || 'profile'}
        targetId={reportTarget?.id || ''}
        targetLabel={reportTarget?.label || ''}
        onClose={() => setReportTarget(null)}
      />
    </div>
  )
}
