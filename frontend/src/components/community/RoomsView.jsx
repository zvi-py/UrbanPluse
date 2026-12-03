import { useEffect, useMemo, useRef, useState } from 'react'
import { CornerUpLeft, Flag, Hash, Send, Smile, Sparkles, Users, X } from 'lucide-react'
import { dataService } from '../../services/dataService'
import ReportDialog from './ReportDialog'
import UserAvatar from './UserAvatar'

const QUICK_REACTIONS = ['👍', '🔥', '🚀', '✅', '❤️', '🎉']

function formatTime(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

function renderMentions(text, profileMap, onOpenProfile) {
  const parts = String(text || '').split(/(@[a-zA-Z0-9_]+)/g)
  return parts.map((part, idx) => {
    if (part.startsWith('@') && part.length > 1) {
      const uname = part.slice(1).toLowerCase()
      const known = profileMap.has(uname)
      return (
        <button
          key={idx}
          type="button"
          onClick={() => known && onOpenProfile && onOpenProfile(uname)}
          style={{
            display: 'inline',
            padding: '0 4px',
            margin: '0 1px',
            borderRadius: '4px',
            border: 'none',
            backgroundColor: 'var(--agent-student-bg)',
            color: 'var(--agent-student)',
            fontWeight: 700,
            fontSize: 'inherit',
            cursor: known ? 'pointer' : 'default',
          }}
        >
          {part}
        </button>
      )
    }
    return <span key={idx}>{part}</span>
  })
}

export default function RoomsView({ onOpenProfile }) {
  const [rooms, setRooms] = useState([])
  const [activeRoomId, setActiveRoomId] = useState('general')
  const [messages, setMessages] = useState([])
  const [profiles, setProfiles] = useState([])
  const [unreadCounts, setUnreadCounts] = useState({})
  const [draft, setDraft] = useState('')
  const [replyTo, setReplyTo] = useState(null)
  const [pickerForMsg, setPickerForMsg] = useState(null)
  const [error, setError] = useState('')
  const [reportTarget, setReportTarget] = useState(null)
  const [showMembersMobile, setShowMembersMobile] = useState(false)
  const endRef = useRef(null)

  const me = dataService.getCurrentUsername()

  const loadData = async (roomIdToLoad = activeRoomId) => {
    const [roomList, msgList, profList, unreads] = await Promise.all([
      dataService.listRooms(),
      dataService.listRoomMessages(roomIdToLoad),
      dataService.listProfiles(),
      dataService.getRoomUnreadCounts(),
    ])
    setRooms(roomList || [])
    setMessages(msgList || [])
    setProfiles(profList || [])
    setUnreadCounts(unreads || {})
  }

  useEffect(() => {
    dataService.markRoomRead(activeRoomId)
    loadData(activeRoomId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoomId])

  useEffect(() => {
    const handleSync = () => loadData(activeRoomId)
    const unsub = dataService.subscribe(handleSync)
    window.addEventListener('up_data_changed', handleSync)
    return () => {
      if (typeof unsub === 'function') unsub()
      window.removeEventListener('up_data_changed', handleSync)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoomId])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, activeRoomId])

  const profileMap = useMemo(() => {
    const map = new Map()
    profiles.forEach((p) => map.set(String(p.username).toLowerCase(), p))
    return map
  }, [profiles])

  const messageMap = useMemo(() => {
    const map = new Map()
    messages.forEach((m) => map.set(m.id, m))
    return map
  }, [messages])

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0]
  const coreRooms = rooms.filter((r) => !r.isAutoEvent)
  const eventRooms = rooms.filter((r) => r.isAutoEvent)

  const handleSend = async () => {
    setError('')
    const trimmed = draft.trim()
    if (!trimmed) return
    try {
      await dataService.sendRoomMessage(activeRoomId, trimmed, replyTo?.id || null)
      setDraft('')
      setReplyTo(null)
      await loadData(activeRoomId)
    } catch (err) {
      setError(err?.message || 'Unable to send message.')
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const insertMention = (username) => {
    setDraft((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}@${username} `)
  }

  return (
    <div
      className="rooms-split-container"
      style={{
        display: 'grid',
        gridTemplateColumns: '220px 1fr 200px',
        borderRadius: 'var(--radius-lg, 14px)',
        border: '1px solid var(--border-hairline)',
        backgroundColor: 'var(--bg-surface)',
        overflow: 'hidden',
        minHeight: '560px',
      }}
    >
      {/* Left Room List */}
      <aside
        aria-label="Community rooms list"
        style={{
          borderRight: '1px solid var(--border-hairline)',
          backgroundColor: 'var(--bg-surface-raised)',
          padding: '12px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          overflowY: 'auto',
          maxHeight: '620px',
        }}
      >
        <div>
          <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.07em', padding: '0 8px 6px' }}>
            Belagavi Channels
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {coreRooms.map((room) => {
              const active = room.id === activeRoomId
              const unread = unreadCounts[room.id] || 0
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => setActiveRoomId(room.id)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '6px',
                    padding: '7px 9px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: active ? 'var(--agent-student-bg)' : 'transparent',
                    color: active ? 'var(--agent-student)' : 'var(--text-secondary)',
                    fontWeight: active ? 700 : 500,
                    fontSize: '12px',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                    <Hash size={13} style={{ flexShrink: 0 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {String(room.name || room.slug).replace(/^#/, '')}
                    </span>
                  </span>
                  {unread > 0 && !active && (
                    <span
                      style={{
                        minWidth: '18px',
                        padding: '1px 6px',
                        borderRadius: 'var(--radius-pill)',
                        backgroundColor: 'var(--accent)',
                        color: '#FFFFFF',
                        fontSize: '10px',
                        fontWeight: 800,
                        textAlign: 'center',
                      }}
                    >
                      {unread}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {eventRooms.length > 0 && (
          <div>
            <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.07em', padding: '0 8px 6px', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Sparkles size={11} color="var(--agent-events)" />
              <span>Auto Event Rooms</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {eventRooms.map((room) => {
                const active = room.id === activeRoomId
                const unread = unreadCounts[room.id] || 0
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setActiveRoomId(room.id)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '6px',
                      padding: '7px 9px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: active ? 'var(--agent-events-bg)' : 'transparent',
                      color: active ? 'var(--agent-events)' : 'var(--text-secondary)',
                      fontWeight: active ? 700 : 500,
                      fontSize: '11.5px',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                      <Hash size={12} style={{ flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {String(room.name || room.slug).replace(/^#/, '')}
                      </span>
                    </span>
                    {unread > 0 && !active && (
                      <span
                        style={{
                          minWidth: '18px',
                          padding: '1px 6px',
                          borderRadius: 'var(--radius-pill)',
                          backgroundColor: 'var(--agent-events)',
                          color: '#FFFFFF',
                          fontSize: '10px',
                          fontWeight: 800,
                        }}
                      >
                        {unread}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </aside>

      {/* Center Message Stream */}
      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, height: '620px' }}>
        {/* Room Header */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <Hash size={16} color={activeRoom?.isAutoEvent ? 'var(--agent-events)' : 'var(--agent-student)'} style={{ flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                {activeRoom?.name || `#${activeRoomId}`}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-dim)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeRoom?.topic}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="mobile-only"
            onClick={() => setShowMembersMobile((v) => !v)}
            style={{
              alignItems: 'center',
              gap: '5px',
              padding: '5px 10px',
              borderRadius: 'var(--radius-pill)',
              border: '1px solid var(--border-hairline)',
              backgroundColor: 'var(--bg-surface-raised)',
              color: 'var(--text-secondary)',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Users size={12} />
            <span>{profiles.length}</span>
          </button>
        </div>

        {showMembersMobile && (
          <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {profiles.map((p) => (
              <button
                key={p.username}
                type="button"
                onClick={() => onOpenProfile && onOpenProfile(p.username)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '3px 8px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontSize: '11px',
                  cursor: 'pointer',
                }}
              >
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#22C55E' }} />
                <span>@{p.username}</span>
              </button>
            ))}
          </div>
        )}

        {/* Messages Feed */}
        <div
          style={{
            flex: 1,
            padding: '14px 16px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          {messages.length === 0 ? (
            <div style={{ margin: 'auto', textAlign: 'center', padding: '24px', color: 'var(--text-dim)', fontSize: '12.5px' }}>
              No messages in {activeRoom?.name} yet. Say hello to start the thread!
            </div>
          ) : (
            messages.map((msg, idx) => {
              const prev = idx > 0 ? messages[idx - 1] : null
              const sameAuthor = prev && prev.author_username === msg.author_username
              const withinWindow =
                prev && Math.abs(new Date(msg.created_at).getTime() - new Date(prev.created_at).getTime()) < 5 * 60 * 1000
              const isGrouped = Boolean(sameAuthor && withinWindow && !msg.reply_to_id)

              const author = profileMap.get(String(msg.author_username).toLowerCase()) || {
                username: msg.author_username,
                name: msg.author_username,
              }
              const repliedMsg = msg.reply_to_id ? messageMap.get(msg.reply_to_id) : null
              const reactionsEntries = Object.entries(msg.reactions || {}).filter(([, users]) => users.length > 0)

              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    marginTop: isGrouped ? '2px' : '12px',
                    padding: '4px 6px',
                    borderRadius: '8px',
                  }}
                >
                  {isGrouped ? (
                    <div style={{ width: '32px', flexShrink: 0, textAlign: 'center', fontSize: '9.5px', color: 'var(--text-dim)', paddingTop: '4px' }}>
                      {formatTime(msg.created_at)}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenProfile && onOpenProfile(msg.author_username)}
                      aria-label={`Open ${author.name} profile`}
                      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', flexShrink: 0 }}
                    >
                      <UserAvatar profile={author} size={32} />
                    </button>
                  )}

                  <div style={{ flex: 1, minWidth: 0 }}>
                    {!isGrouped && (
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', flexWrap: 'wrap', marginBottom: '2px' }}>
                        <button
                          type="button"
                          onClick={() => onOpenProfile && onOpenProfile(msg.author_username)}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            fontSize: '12.5px',
                            fontWeight: 800,
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                          }}
                        >
                          {author.name || author.username}
                        </button>
                        <span style={{ fontSize: '10.5px', color: 'var(--text-dim)' }}>
                          @{author.username} · {formatTime(msg.created_at)}
                        </span>
                      </div>
                    )}

                    {repliedMsg && (
                      <div
                        style={{
                          fontSize: '11px',
                          color: 'var(--text-dim)',
                          borderLeft: '2px solid var(--agent-student)',
                          paddingLeft: '8px',
                          marginBottom: '4px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Replying to @{repliedMsg.author_username}: &ldquo;{repliedMsg.body}&rdquo;
                      </div>
                    )}

                    <div
                      style={{
                        fontSize: '13px',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.5,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                      }}
                    >
                      {renderMentions(msg.body, profileMap, onOpenProfile)}
                    </div>

                    {/* Reactions + Inline Action Strip */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '5px' }}>
                      {reactionsEntries.map(([emoji, users]) => {
                        const mine = me && users.includes(me)
                        return (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => dataService.toggleReaction(msg.id, emoji)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '2px 7px',
                              borderRadius: 'var(--radius-pill)',
                              border: `1px solid ${mine ? 'var(--agent-student)' : 'var(--border-hairline)'}`,
                              backgroundColor: mine ? 'var(--agent-student-bg)' : 'var(--bg-surface-raised)',
                              color: mine ? 'var(--agent-student)' : 'var(--text-secondary)',
                              fontSize: '11px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <span>{emoji}</span>
                            <span>{users.length}</span>
                          </button>
                        )
                      })}

                      <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <button
                          type="button"
                          aria-label="Add reaction"
                          onClick={() => setPickerForMsg((prevId) => (prevId === msg.id ? null : msg.id))}
                          style={{
                            padding: '2px 6px',
                            borderRadius: '6px',
                            border: '1px solid var(--border-hairline)',
                            backgroundColor: 'transparent',
                            color: 'var(--text-dim)',
                            fontSize: '10.5px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                          }}
                        >
                          <Smile size={11} />
                        </button>
                        <button
                          type="button"
                          aria-label="Reply to message"
                          onClick={() => setReplyTo(msg)}
                          style={{
                            padding: '2px 7px',
                            borderRadius: '6px',
                            border: '1px solid var(--border-hairline)',
                            backgroundColor: 'transparent',
                            color: 'var(--text-dim)',
                            fontSize: '10.5px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                        >
                          <CornerUpLeft size={10} />
                          <span>Reply</span>
                        </button>
                        {msg.author_username !== me && (
                          <button
                            type="button"
                            aria-label="Report message"
                            onClick={() => setReportTarget(msg)}
                            style={{
                              padding: '2px 6px',
                              borderRadius: '6px',
                              border: '1px solid var(--border-hairline)',
                              backgroundColor: 'transparent',
                              color: 'var(--text-dim)',
                              fontSize: '10.5px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                          >
                            <Flag size={10} />
                          </button>
                        )}

                        {pickerForMsg === msg.id && (
                          <div
                            style={{
                              position: 'absolute',
                              bottom: '24px',
                              left: 0,
                              zIndex: 20,
                              display: 'flex',
                              gap: '4px',
                              padding: '4px 6px',
                              borderRadius: 'var(--radius-pill)',
                              border: '1px solid var(--border-hairline)',
                              backgroundColor: 'var(--bg-surface)',
                              boxShadow: 'var(--shadow-glass)',
                            }}
                          >
                            {QUICK_REACTIONS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => {
                                  dataService.toggleReaction(msg.id, emoji)
                                  setPickerForMsg(null)
                                }}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  fontSize: '14px',
                                  cursor: 'pointer',
                                  padding: '2px',
                                }}
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })
          )}
          <div ref={endRef} />
        </div>

        {/* Reply / Typing / Error strip */}
        <div style={{ borderTop: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {replyTo && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: '11px', color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '6px', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                Replying to @{replyTo.author_username}: &ldquo;{replyTo.body}&rdquo;
              </span>
              <button
                type="button"
                aria-label="Cancel reply"
                onClick={() => setReplyTo(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', display: 'flex' }}
              >
                <X size={12} />
              </button>
            </div>
          )}

          {draft.trim().length > 0 && (
            <div style={{ fontSize: '10.5px', color: 'var(--agent-student)', fontWeight: 600 }}>
              {me ? `@${me} is typing in ${activeRoom?.name || '#room'}…` : 'Typing…'}
            </div>
          )}

          {error && <div style={{ fontSize: '11.5px', color: 'var(--accent)', fontWeight: 600 }}>{error}</div>}

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
            <textarea
              rows={1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Message ${activeRoom?.name || '#room'} — Enter to send, Shift+Enter for newline`}
              aria-label={`Message ${activeRoom?.name || 'room'}`}
              style={{
                flex: 1,
                resize: 'none',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '12.5px',
                fontFamily: 'inherit',
                minHeight: '38px',
                maxHeight: '96px',
              }}
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!draft.trim()}
              aria-label="Send message"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                border: 'none',
                backgroundColor: draft.trim() ? 'var(--agent-student)' : 'var(--border-hairline)',
                color: '#FFFFFF',
                cursor: draft.trim() ? 'pointer' : 'not-allowed',
                flexShrink: 0,
              }}
            >
              <Send size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Right Member List */}
      <aside
        className="student-panel-online-sidebar"
        aria-label="Room members"
        style={{
          borderLeft: '1px solid var(--border-hairline)',
          backgroundColor: 'var(--bg-surface-raised)',
          padding: '12px 10px',
          overflowY: 'auto',
          maxHeight: '620px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.07em', padding: '0 6px' }}>
          Belagavi Members ({profiles.length})
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {profiles.map((p, idx) => {
            const online = p.username === me || idx < 4
            return (
              <div
                key={p.username}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px',
                  padding: '5px 6px',
                  borderRadius: '8px',
                }}
              >
                <button
                  type="button"
                  onClick={() => onOpenProfile && onOpenProfile(p.username)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    minWidth: 0,
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    textAlign: 'left',
                    flex: 1,
                  }}
                >
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <UserAvatar profile={p} size={24} />
                    <span
                      title={online ? 'Active' : 'Away'}
                      style={{
                        position: 'absolute',
                        bottom: '-1px',
                        right: '-1px',
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: online ? '#22C55E' : '#94A3B8',
                        border: '1.5px solid var(--bg-surface-raised)',
                      }}
                    />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.name}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-dim)' }}>@{p.username}</div>
                  </div>
                </button>
                <button
                  type="button"
                  title={`Mention @${p.username}`}
                  onClick={() => insertMention(p.username)}
                  style={{
                    padding: '2px 5px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-dim)',
                    fontSize: '10px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  @
                </button>
              </div>
            )
          })}
        </div>
      </aside>

      <ReportDialog
        isOpen={Boolean(reportTarget)}
        targetType="room_message"
        targetId={reportTarget?.id}
        targetLabel={reportTarget ? `@${reportTarget.author_username}'s message` : ''}
        onClose={() => setReportTarget(null)}
      />
    </div>
  )
}
