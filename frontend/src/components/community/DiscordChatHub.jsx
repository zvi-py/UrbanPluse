import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  CheckCheck,
  CornerUpLeft,
  Flag,
  Hash,
  Plus,
  Search,
  Send,
  Smile,
  UserPlus,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { dataService } from '../../services/dataService.js'
import { trainAllAgentsFromActivity } from '../../utils/belagaviResponder.js'
import UserAvatar from './UserAvatar.jsx'
import ReportDialog from './ReportDialog.jsx'

const QUICK_REACTIONS = ['👍', '🔥', '✅', '❤️', '🎉']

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

export default function DiscordChatHub({
  initialDmUser = null,
  onClearInitialDm = null,
  onOpenProfile = null,
}) {
  const [tick, setTick] = useState(0)
  // mode: 'room' | 'dm' — opens directly into #general like real Discord
  const [mode, setMode] = useState(initialDmUser ? 'dm' : 'room')
  const [activeRoomId, setActiveRoomId] = useState('general')
  const [activeThreadId, setActiveThreadId] = useState(null)
  const [showMembersDrawer, setShowMembersDrawer] = useState(false)

  const [sidebarSearch, setSidebarSearch] = useState('')
  const [showNewChannel, setShowNewChannel] = useState(false)
  const [newChannelName, setNewChannelName] = useState('')
  const [draft, setDraft] = useState('')
  const [replyTo, setReplyTo] = useState(null)
  const [pickerForMsg, setPickerForMsg] = useState(null)
  const [sendError, setSendError] = useState('')
  const [reportTarget, setReportTarget] = useState(null)
  const [mobileShowChat, setMobileShowChat] = useState(Boolean(initialDmUser))
  const [typingUsers, setTypingUsers] = useState({})

  const scrollRef = useRef(null)
  const lastTypingSentAt = useRef(0)

  useEffect(() => {
    dataService.syncNow?.()
    const sync = () => setTick((t) => t + 1)
    const unsub = dataService.subscribe(sync)
    window.addEventListener('up_data_changed', sync)

    const unsubTyping = dataService.subscribeTyping
      ? dataService.subscribeTyping((pkt) => {
          if (!pkt?.username) return
          const uname = String(pkt.username).toLowerCase()
          setTypingUsers((prev) => ({
            ...prev,
            [uname]: { ...pkt, expiresAt: Date.now() + 2600 },
          }))
        })
      : null

    const typingGc = setInterval(() => {
      const now = Date.now()
      setTypingUsers((prev) => {
        const keys = Object.keys(prev)
        if (!keys.length) return prev
        const next = {}
        let changed = false
        for (const k of keys) {
          if ((prev[k]?.expiresAt || 0) > now) next[k] = prev[k]
          else changed = true
        }
        return changed ? next : prev
      })
    }, 1000)

    return () => {
      if (typeof unsub === 'function') unsub()
      if (typeof unsubTyping === 'function') unsubTyping()
      window.removeEventListener('up_data_changed', sync)
      clearInterval(typingGc)
    }
  }, [])

  useEffect(() => {
    if (initialDmUser) {
      try {
        const th = dataService.openDmThread(initialDmUser)
        setActiveThreadId(th.id)
        setMode('dm')
        setMobileShowChat(true)
        dataService.markThreadRead(th.id)
      } catch {}
      if (onClearInitialDm) onClearInitialDm()
    }
  }, [initialDmUser, onClearInitialDm])

  const me = dataService.getCurrentUsername()
  const myProfile = dataService.getCurrentProfile()
  const allProfiles = dataService.listProfiles()
  const realtimeStatus = dataService.getRealtimeStatus ? dataService.getRealtimeStatus() : 'sync'

  const onlineUserSet = useMemo(() => {
    const live = dataService.getOnlineUsers ? dataService.getOnlineUsers() : []
    const set = new Set(live.map((u) => String(u).toLowerCase()))
    if (me) set.add(me.toLowerCase())
    return set
  }, [tick, me])

  const profileMap = useMemo(() => {
    const map = new Map()
    allProfiles.forEach((p) => map.set(p.username.toLowerCase(), p))
    return map
  }, [allProfiles])

  const rooms = dataService.listRooms()
  const roomUnread = dataService.getRoomUnreadCounts()
  const threads = dataService.listDmThreads()
  const followingSet = new Set(dataService.getFollowing(me || ''))

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0] || null
  const activeThread = threads.find((t) => t.id === activeThreadId) || null

  useEffect(() => {
    if (mode === 'dm' && activeThread) {
      dataService.markThreadRead(activeThread.id)
    } else if (mode === 'room' && activeRoom) {
      dataService.markRoomRead(activeRoom.id)
    }
  }, [mode, activeThread?.id, activeRoom?.id, tick])

  const messages = useMemo(() => {
    if (mode === 'dm') {
      return activeThread ? dataService.listDmMessages(activeThread.id) : []
    }
    return activeRoom ? dataService.listRoomMessages(activeRoom.id) : []
  }, [mode, activeThread?.id, activeRoom?.id, tick])

  const roomMsgMap = useMemo(() => {
    const map = new Map()
    if (mode === 'room') {
      messages.forEach((m) => map.set(m.id, m))
    }
    return map
  }, [messages, mode])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages.length, mode, activeRoom?.id, activeThread?.id])

  const activeTypingList = useMemo(() => {
    const meLow = (me || '').toLowerCase()
    return Object.values(typingUsers)
      .filter((t) => t.username && t.username !== meLow)
      .filter((t) =>
        mode === 'dm'
          ? activeThread && t.threadId === activeThread.id
          : activeRoom && t.channelId === activeRoom.id
      )
      .map((t) => profileMap.get(t.username)?.name || `@${t.username}`)
  }, [typingUsers, me, mode, activeThread?.id, activeRoom?.id, profileMap])

  const filteredRooms = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase().replace(/^#+/, '')
    if (!q) return rooms
    return rooms.filter((r) => `${r.name} ${r.topic || ''}`.toLowerCase().includes(q))
  }, [rooms, sidebarSearch])

  const directMessagePeers = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase().replace(/^@+/, '')
    const others = allProfiles.filter((p) => p.username !== me)
    const threadByOther = new Map(threads.map((t) => [t.otherUsername, t]))
    const list = others.map((p) => {
      const th = threadByOther.get(p.username)
      return {
        profile: p,
        thread: th || null,
        online: onlineUserSet.has(p.username.toLowerCase()),
        lastMsgAt: th?.last_message_at || '',
        unreadCount: th?.unreadCount || 0,
        lastMessage: th?.last_message || '',
      }
    })
    list.sort((a, b) => {
      if (a.unreadCount !== b.unreadCount) return b.unreadCount - a.unreadCount
      if (a.online !== b.online) return a.online ? -1 : 1
      if (a.lastMsgAt && b.lastMsgAt) return b.lastMsgAt.localeCompare(a.lastMsgAt)
      if (a.lastMsgAt) return -1
      if (b.lastMsgAt) return 1
      return (a.profile.name || '').localeCompare(b.profile.name || '')
    })
    if (!q) return list
    return list.filter((item) =>
      `${item.profile.name} ${item.profile.username} ${item.profile.college || ''}`.toLowerCase().includes(q)
    )
  }, [allProfiles, me, threads, onlineUserSet, sidebarSearch])

  const selectChannel = (roomId) => {
    setActiveRoomId(roomId)
    setMode('room')
    setReplyTo(null)
    setSendError('')
    setMobileShowChat(true)
    dataService.markRoomRead(roomId)
  }

  const selectDm = (username) => {
    if (!username || username === me) return
    try {
      const th = dataService.openDmThread(username)
      setActiveThreadId(th.id)
      setMode('dm')
      setReplyTo(null)
      setSendError('')
      setMobileShowChat(true)
      dataService.markThreadRead(th.id)
    } catch {}
  }

  const handleDraftChange = (val) => {
    setDraft(val)
    const now = Date.now()
    if (val.trim() && now - lastTypingSentAt.current > 1500 && dataService.sendTypingIndicator) {
      lastTypingSentAt.current = now
      dataService.sendTypingIndicator(
        mode === 'dm' ? { threadId: activeThread?.id } : { channelId: activeRoom?.id }
      )
    }
  }

  const handleSend = (e) => {
    if (e) e.preventDefault()
    const clean = draft.trim()
    if (!clean) return
    setSendError('')
    try {
      if (mode === 'dm' && activeThread) {
        dataService.sendDmMessage(activeThread.otherUsername, clean)
      } else if (activeRoom) {
        dataService.sendRoomMessage(activeRoom.id, clean, replyTo?.id || null)
      }
      trainAllAgentsFromActivity({
        category: 'discord_chat',
        targetAgents: ['student'],
        query: clean,
      })
      setDraft('')
      setReplyTo(null)
    } catch (err) {
      setSendError(err?.message || 'Unable to send message.')
    }
  }

  const displayRooms = filteredRooms

  const handleCreateChannel = (e) => {
    if (e) e.preventDefault()
    if (!newChannelName.trim()) return
    try {
      const created = dataService.createRoom({ name: newChannelName })
      setNewChannelName('')
      setShowNewChannel(false)
      selectChannel(created.id)
    } catch (err) {
      setSendError(err?.message || 'Unable to create channel.')
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        height: 'clamp(340px, calc(100dvh - 235px), 660px)',
        minHeight: 0,
        backgroundColor: 'var(--bg-surface)',
        borderRadius: 'var(--radius-lg, 14px)',
        border: '1px solid var(--border-hairline)',
        overflow: 'hidden',
        boxShadow: 'var(--shadow-glass)',
      }}
    >
      {/* COLUMN 1: CLEAN DISCORD CHANNELS + DIRECT MESSAGES SIDEBAR */}
      <aside
        className={mobileShowChat ? 'desktop-only' : ''}
        style={{
          width: '250px',
          minWidth: '250px',
          minHeight: 0,
          borderRight: '1px solid var(--border-hairline)',
          backgroundColor: 'var(--bg-surface-raised)',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
        }}
      >
        {/* Server Header */}
        <div
          style={{
            padding: '13px 14px',
            borderBottom: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
              Community Channels
            </div>
            <div style={{ fontSize: '10.5px', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '5px', marginTop: '1px' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#16A34A' }} />
              <span>{onlineUserSet.size} online · {realtimeStatus === 'live' ? 'Live' : 'Sync'}</span>
            </div>
          </div>
        </div>

        {/* Single Search Input */}
        <div style={{ padding: '10px 10px 6px' }}>
          <div style={{ position: 'relative' }}>
            <Search size={12} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
            <input
              type="text"
              aria-label="Search channels or friends by name or @username"
              value={sidebarSearch}
              onFocus={() => dataService.syncNow?.()}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="Find @friend or #channel"
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '6px 10px 6px 28px',
                borderRadius: '7px',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                outline: 'none',
              }}
            />
          </div>
        </div>

        {/* Scrollable Channels + DMs */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '6px 8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 8px 4px' }}>
            <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-dim)', letterSpacing: '0.06em' }}>
              TEXT CHANNELS
            </span>
            <button
              type="button"
              onClick={() => setShowNewChannel((v) => !v)}
              title="Create a new channel"
              aria-label="Create new channel"
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--text-dim)',
                cursor: 'pointer',
                padding: '2px',
                display: 'inline-flex',
                alignItems: 'center',
                borderRadius: '4px',
              }}
            >
              <Plus size={13} />
            </button>
          </div>

          {showNewChannel && (
            <form onSubmit={handleCreateChannel} style={{ display: 'flex', gap: '4px', padding: '2px 4px 6px' }}>
              <input
                type="text"
                value={newChannelName}
                onChange={(e) => setNewChannelName(e.target.value)}
                placeholder="#channel-name"
                autoFocus
                style={{
                  flex: 1,
                  minWidth: 0,
                  padding: '5px 8px',
                  borderRadius: '6px',
                  border: '1px solid var(--accent)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontSize: '11.5px',
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                style={{
                  padding: '5px 9px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: 'var(--accent)',
                  color: '#FFFFFF',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Add
              </button>
            </form>
          )}
          {displayRooms.map((room) => {
            const active = mode === 'room' && activeRoom?.id === room.id
            const unread = roomUnread[room.id] || 0
            const cleanName = String(room.name || room.id).replace(/^#/, '')
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => selectChannel(room.id)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '6px 8px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: active ? 'var(--agent-student-bg)' : 'transparent',
                  color: active ? 'var(--agent-student)' : unread > 0 ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontSize: '12.5px',
                  fontWeight: active || unread > 0 ? 700 : 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                  marginBottom: '2px',
                }}
              >
                <Hash size={14} style={{ opacity: active ? 1 : 0.65, flexShrink: 0 }} />
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {cleanName}
                </span>
                {unread > 0 && (
                  <span style={{ fontSize: '10px', fontWeight: 800, padding: '1px 6px', borderRadius: '999px', backgroundColor: 'var(--accent)', color: '#FFFFFF' }}>
                    {unread}
                  </span>
                )}
              </button>
            )
          })}

          <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-dim)', letterSpacing: '0.06em', padding: '12px 8px 4px' }}>
            FRIENDS &amp; DIRECT MESSAGES
          </div>
          {directMessagePeers.map(({ profile, online, unreadCount, lastMessage }) => {
            const isSelected = mode === 'dm' && activeThread?.otherUsername === profile.username
            const isFollowing = followingSet.has(profile.username)
            return (
              <div
                key={profile.username}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '2px 4px',
                  borderRadius: '6px',
                  backgroundColor: isSelected ? 'var(--agent-student-bg)' : 'transparent',
                  marginBottom: '2px',
                }}
              >
                <button
                  type="button"
                  onClick={() => selectDm(profile.username)}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '9px',
                    padding: '4px',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: 'transparent',
                    color: isSelected ? 'var(--agent-student)' : 'var(--text-primary)',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <UserAvatar username={profile.username} size={26} showOnlineDot={online} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '12.5px', fontWeight: unreadCount > 0 || isSelected ? 700 : 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {profile.name}
                    </div>
                    <div style={{ fontSize: '10.5px', color: 'var(--text-dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {lastMessage || `@${profile.username}`}
                    </div>
                  </div>
                  {unreadCount > 0 && (
                    <span style={{ fontSize: '10px', fontWeight: 800, padding: '1px 6px', borderRadius: '999px', backgroundColor: 'var(--accent)', color: '#FFFFFF' }}>
                      {unreadCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  aria-label={isFollowing ? `Unfollow @${profile.username}` : `Follow @${profile.username}`}
                  title={isFollowing ? 'Following' : 'Follow friend'}
                  onClick={(e) => {
                    e.stopPropagation()
                    dataService.toggleFollow(profile.username)
                  }}
                  style={{
                    flexShrink: 0,
                    padding: '4px 7px',
                    borderRadius: '999px',
                    border: `1px solid ${isFollowing ? 'var(--border-hairline)' : 'var(--accent)'}`,
                    backgroundColor: isFollowing ? 'var(--bg-surface)' : 'var(--accent)',
                    color: isFollowing ? 'var(--text-primary)' : '#FFFFFF',
                    fontSize: '10px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                  }}
                >
                  {isFollowing ? <UserCheck size={10} /> : <UserPlus size={10} />}
                  <span>{isFollowing ? 'Following' : 'Follow'}</span>
                </button>
              </div>
            )
          })}
        </div>

        {/* Bottom Logged-In User Strip */}
        {myProfile && (
          <div
            style={{
              padding: '9px 12px',
              borderTop: '1px solid var(--border-hairline)',
              backgroundColor: 'var(--bg-surface)',
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
            }}
          >
            <UserAvatar username={myProfile.username} size={28} showOnlineDot />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {myProfile.name}
              </div>
              <div style={{ fontSize: '10px', color: '#16A34A', fontWeight: 600 }}>
                Online · @{myProfile.username}
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* COLUMN 2: SPACIOUS DISCORD CHAT AREA */}
      <div
        className={!mobileShowChat ? 'desktop-only' : ''}
        style={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-surface)' }}
      >
        {/* Channel / DM Header Bar */}
        <div
          style={{
            padding: '11px 16px',
            borderBottom: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <button
              type="button"
              className="mobile-only"
              onClick={() => setMobileShowChat(false)}
              style={{ border: 'none', background: 'transparent', color: 'var(--text-primary)', cursor: 'pointer', padding: '4px' }}
              aria-label="Back to channels"
            >
              <ArrowLeft size={16} />
            </button>

            {mode === 'dm' && activeThread ? (
              <>
                <UserAvatar
                  username={activeThread.otherUsername}
                  size={28}
                  showOnlineDot={onlineUserSet.has(activeThread.otherUsername.toLowerCase())}
                />
                <div style={{ minWidth: 0 }}>
                  <button
                    type="button"
                    onClick={() => onOpenProfile && onOpenProfile(activeThread.otherUsername)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      padding: 0,
                      fontSize: '14px',
                      fontWeight: 800,
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                    }}
                  >
                    {activeThread.otherProfile?.name || `@${activeThread.otherUsername}`}
                  </button>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    @{activeThread.otherUsername}
                    {activeThread.otherProfile?.college ? ` · ${activeThread.otherProfile.college}` : ''}
                  </div>
                </div>
              </>
            ) : (
              <>
                <Hash size={17} color="var(--text-dim)" />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {String(activeRoom?.name || 'general').replace(/^#/, '')}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {activeRoom?.topic || 'Real-time community discussion channel'}
                  </div>
                </div>
              </>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '3px 9px',
                borderRadius: '999px',
                backgroundColor: realtimeStatus === 'live' ? 'rgba(22, 163, 74, 0.12)' : 'var(--bg-surface-raised)',
                color: realtimeStatus === 'live' ? '#15803D' : 'var(--text-dim)',
                fontSize: '11px',
                fontWeight: 700,
              }}
            >
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: realtimeStatus === 'live' ? '#16A34A' : '#94A3B8' }} />
              {realtimeStatus === 'live' ? 'Live' : 'Sync'}
            </span>

            <button
              type="button"
              onClick={() => setShowMembersDrawer((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 10px',
                borderRadius: '999px',
                border: showMembersDrawer ? '1px solid var(--agent-student)' : '1px solid var(--border-hairline)',
                backgroundColor: showMembersDrawer ? 'var(--agent-student-bg)' : 'transparent',
                color: showMembersDrawer ? 'var(--agent-student)' : 'var(--text-secondary)',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Users size={13} />
              <span>Members ({allProfiles.length})</span>
            </button>
          </div>
        </div>

        {/* Body: Messages + Optional Members Drawer */}
        <div style={{ flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden' }}>
          {/* Message Feed */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <div
              ref={scrollRef}
              style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              {messages.length === 0 ? (
                <div style={{ margin: 'auto', textAlign: 'center', maxWidth: '340px', color: 'var(--text-dim)', fontSize: '13px' }}>
                  {mode === 'dm' && activeThread
                    ? `Start a direct real-time conversation with ${activeThread.otherProfile?.name || activeThread.otherUsername}.`
                    : `Welcome to #${String(activeRoom?.name || 'general').replace(/^#/, '')}! Say hello — updates sync across connected users instantaneously.`}
                </div>
              ) : (
                messages.map((m) => {
                  const senderUsername = mode === 'dm' ? m.sender_username : m.author_username
                  const sender = profileMap.get(String(senderUsername || '').toLowerCase()) || {
                    username: senderUsername,
                    name: senderUsername,
                    color: '#930400',
                  }
                  const isMine = senderUsername === me
                  const parentMsg = mode === 'room' && m.reply_to_id ? roomMsgMap.get(m.reply_to_id) : null
                  const reactions = m.reactions || {}
                  const reactionEntries = Object.entries(reactions).filter(([, list]) => Array.isArray(list) && list.length > 0)

                  return (
                    <div
                      key={m.id}
                      style={{
                        display: 'flex',
                        gap: '11px',
                        alignItems: 'flex-start',
                        padding: '4px 6px',
                        borderRadius: '8px',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => onOpenProfile && onOpenProfile(sender.username)}
                        style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', flexShrink: 0, marginTop: '2px' }}
                      >
                        <UserAvatar
                          username={sender.username}
                          size={34}
                          showOnlineDot={onlineUserSet.has(String(sender.username || '').toLowerCase())}
                        />
                      </button>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        {parentMsg && (
                          <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <CornerUpLeft size={10} />
                            <span>@{parentMsg.author_username}: {parentMsg.body.slice(0, 65)}</span>
                          </div>
                        )}

                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '7px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => onOpenProfile && onOpenProfile(sender.username)}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              padding: 0,
                              fontSize: '13.5px',
                              fontWeight: 700,
                              color: isMine ? 'var(--accent)' : 'var(--text-primary)',
                              cursor: 'pointer',
                            }}
                          >
                            {sender.name || `@${sender.username}`}
                          </button>
                          <span style={{ fontSize: '10.5px', color: 'var(--text-dim)' }}>
                            {formatTime(m.created_at)}
                          </span>
                          {mode === 'dm' && isMine && (
                            <CheckCheck size={12} color={m.read ? '#16A34A' : 'var(--text-dim)'} />
                          )}
                        </div>

                        <div style={{ fontSize: '13.5px', color: 'var(--text-primary)', lineHeight: 1.5, marginTop: '2px', wordBreak: 'break-word' }}>
                          {renderMentions(m.body, profileMap, onOpenProfile)}
                        </div>

                        {/* Reactions + Compact Actions */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '5px' }}>
                          {reactionEntries.map(([emoji, users]) => {
                            const active = users.includes(me)
                            return (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => dataService.toggleReaction(m.id, emoji)}
                                style={{
                                  padding: '1px 7px',
                                  borderRadius: '999px',
                                  border: active ? '1px solid var(--agent-student)' : '1px solid var(--border-hairline)',
                                  backgroundColor: active ? 'var(--agent-student-bg)' : 'var(--bg-surface-raised)',
                                  color: 'var(--text-primary)',
                                  fontSize: '11px',
                                  cursor: 'pointer',
                                }}
                              >
                                {emoji} {users.length}
                              </button>
                            )
                          })}

                          {mode === 'room' && (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', opacity: 0.72 }}>
                              <button
                                type="button"
                                onClick={() => setReplyTo(m)}
                                title="Reply"
                                style={{ border: 'none', background: 'transparent', color: 'var(--text-dim)', cursor: 'pointer', padding: '2px', display: 'inline-flex' }}
                              >
                                <CornerUpLeft size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setPickerForMsg(pickerForMsg === m.id ? null : m.id)}
                                title="Add reaction"
                                style={{ border: 'none', background: 'transparent', color: 'var(--text-dim)', cursor: 'pointer', padding: '2px', display: 'inline-flex' }}
                              >
                                <Smile size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setReportTarget({ targetType: 'room_message', targetId: m.id, label: m.body.slice(0, 80) })}
                                title="Report message"
                                style={{ border: 'none', background: 'transparent', color: 'var(--text-dim)', cursor: 'pointer', padding: '2px', display: 'inline-flex' }}
                              >
                                <Flag size={11} />
                              </button>
                            </div>
                          )}

                          {pickerForMsg === m.id && (
                            <div style={{ display: 'inline-flex', gap: '4px', padding: '2px 6px', borderRadius: '999px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}>
                              {QUICK_REACTIONS.map((em) => (
                                <button
                                  key={em}
                                  type="button"
                                  onClick={() => {
                                    dataService.toggleReaction(m.id, em)
                                    setPickerForMsg(null)
                                  }}
                                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '13px', padding: '1px 3px' }}
                                >
                                  {em}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* Real-time Typing Indicator */}
            {activeTypingList.length > 0 && (
              <div style={{ padding: '4px 20px', fontSize: '11.5px', color: 'var(--agent-student)', fontWeight: 600 }}>
                {activeTypingList.join(', ')} {activeTypingList.length === 1 ? 'is' : 'are'} typing...
              </div>
            )}

            {/* Reply Banner + Input */}
            <form
              onSubmit={handleSend}
              style={{
                padding: '10px 16px 14px',
                borderTop: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              {replyTo && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 10px', marginBottom: '6px', borderRadius: '7px', backgroundColor: 'var(--bg-surface-raised)', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                  <span>Replying to <strong>@{replyTo.author_username}</strong>: {replyTo.body.slice(0, 60)}</span>
                  <button type="button" onClick={() => setReplyTo(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-dim)', padding: 0 }}>
                    <X size={13} />
                  </button>
                </div>
              )}

              {sendError && (
                <div style={{ marginBottom: '6px', fontSize: '11.5px', color: 'var(--status-critical)' }}>{sendError}</div>
              )}

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => handleDraftChange(e.target.value)}
                  placeholder={
                    mode === 'dm' && activeThread
                      ? `Message @${activeThread.otherUsername}...`
                      : `Message #${String(activeRoom?.name || 'general').replace(/^#/, '')} (use @username to mention)...`
                  }
                  style={{
                    flex: 1,
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface-raised)',
                    color: 'var(--text-primary)',
                    fontSize: '13px',
                    outline: 'none',
                  }}
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '10px 15px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: draft.trim() ? 'var(--accent)' : 'var(--border-hairline)',
                    color: '#FFFFFF',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: draft.trim() ? 'pointer' : 'default',
                  }}
                >
                  <Send size={14} />
                  <span>Send</span>
                </button>
              </div>
            </form>
          </div>

          {/* Optional Compact Members Drawer (Hidden by default) */}
          {showMembersDrawer && (
            <div
              style={{
                width: '220px',
                borderLeft: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface-raised)',
                padding: '12px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div style={{ fontSize: '10.5px', fontWeight: 800, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Members ({allProfiles.length})
              </div>
              {allProfiles.map((p) => {
                const isSelf = p.username === me
                const online = onlineUserSet.has(p.username.toLowerCase())
                const following = followingSet.has(p.username)
                return (
                  <div key={p.username} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '5px 4px' }}>
                    <UserAvatar username={p.username} size={26} showOnlineDot={online} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <button
                        type="button"
                        onClick={() => onOpenProfile && onOpenProfile(p.username)}
                        style={{ border: 'none', background: 'transparent', padding: 0, fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', cursor: 'pointer', textAlign: 'left', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}
                      >
                        {p.name}
                      </button>
                      <div style={{ fontSize: '10px', color: online ? '#16A34A' : 'var(--text-dim)' }}>
                        {online ? 'Online' : `@${p.username}`}
                      </div>
                    </div>
                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() => dataService.toggleFollow(p.username)}
                        title={following ? 'Following' : 'Follow'}
                        style={{
                          padding: '4px 6px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-hairline)',
                          backgroundColor: following ? 'var(--bg-surface)' : 'var(--accent)',
                          color: following ? 'var(--text-primary)' : '#FFFFFF',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        {following ? <UserCheck size={11} /> : <UserPlus size={11} />}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <ReportDialog
        isOpen={Boolean(reportTarget)}
        targetLabel={reportTarget?.label || ''}
        onClose={() => setReportTarget(null)}
        onSubmit={({ reason, details }) => {
          if (reportTarget) {
            dataService.submitReport({ ...reportTarget, reason, details })
          }
        }}
      />
    </div>
  )
}
