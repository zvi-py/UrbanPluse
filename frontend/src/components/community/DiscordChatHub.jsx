import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Ban,
  Check,
  CheckCheck,
  CornerUpLeft,
  Flag,
  Hash,
  MessageCircle,
  MessageSquare,
  Plus,
  Search,
  Send,
  Smile,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { dataService } from '../../services/dataService.js'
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
  // mode: 'friends' | 'dm' | 'room'
  const [mode, setMode] = useState(initialDmUser ? 'dm' : 'friends')
  const [friendsTab, setFriendsTab] = useState('online') // 'online' | 'all' | 'following' | 'suggestions'
  const [activeThreadId, setActiveThreadId] = useState(null)
  const [activeRoomId, setActiveRoomId] = useState('general')

  const [sidebarSearch, setSidebarSearch] = useState('')
  const [friendsSearch, setFriendsSearch] = useState('')
  const [dmDraft, setDmDraft] = useState('')
  const [roomDraft, setRoomDraft] = useState('')
  const [replyTo, setReplyTo] = useState(null)
  const [pickerForMsg, setPickerForMsg] = useState(null)
  const [roomError, setRoomError] = useState('')
  const [reportTarget, setReportTarget] = useState(null)
  const [mobileShowChat, setMobileShowChat] = useState(Boolean(initialDmUser))

  const dmListRef = useRef(null)
  const roomListRef = useRef(null)

  useEffect(() => {
    const sync = () => setTick((t) => t + 1)
    const unsub = dataService.subscribe(sync)
    window.addEventListener('up_data_changed', sync)
    return () => {
      if (typeof unsub === 'function') unsub()
      window.removeEventListener('up_data_changed', sync)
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
  const onlineUserSet = useMemo(() => {
    const live = dataService.getOnlineUsers ? dataService.getOnlineUsers() : []
    return new Set([
      ...live.map((u) => String(u).toLowerCase()),
      ...allProfiles.filter((p) => p.online).map((p) => p.username),
    ])
  }, [allProfiles, tick])

  const profileMap = useMemo(() => {
    const map = new Map()
    allProfiles.forEach((p) => map.set(p.username.toLowerCase(), p))
    return map
  }, [allProfiles])

  const threads = dataService.listDmThreads()
  const rooms = dataService.listRooms()
  const roomUnread = dataService.getRoomUnreadCounts()
  const followingList = dataService.getFollowing(me || '')
  const followingSet = new Set(followingList)
  const suggestedProfiles = dataService.getSuggestedProfiles(me, 12)

  const activeThread = threads.find((t) => t.id === activeThreadId) || null
  const activeRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0] || null

  useEffect(() => {
    if (mode === 'dm' && activeThread) {
      dataService.markThreadRead(activeThread.id)
    } else if (mode === 'room' && activeRoom) {
      dataService.markRoomRead(activeRoom.id)
    }
  }, [mode, activeThread?.id, activeRoom?.id, tick])

  const dmMessages = activeThread ? dataService.listDmMessages(activeThread.id) : []
  const roomMessages = activeRoom ? dataService.listRoomMessages(activeRoom.id) : []
  const roomMsgMap = useMemo(() => {
    const map = new Map()
    roomMessages.forEach((m) => map.set(m.id, m))
    return map
  }, [roomMessages])

  useEffect(() => {
    if (mode === 'dm' && dmListRef.current) {
      dmListRef.current.scrollTop = dmListRef.current.scrollHeight
    }
  }, [dmMessages.length, activeThread?.id, mode])

  useEffect(() => {
    if (mode === 'room' && roomListRef.current) {
      roomListRef.current.scrollTop = roomListRef.current.scrollHeight
    }
  }, [roomMessages.length, activeRoom?.id, mode])

  const openDmWith = (username) => {
    if (!username || username === me) return
    try {
      const th = dataService.openDmThread(username)
      setActiveThreadId(th.id)
      setMode('dm')
      setMobileShowChat(true)
      setSidebarSearch('')
      dataService.markThreadRead(th.id)
    } catch {}
  }

  const openRoomChannel = (roomId) => {
    setActiveRoomId(roomId)
    setMode('room')
    setMobileShowChat(true)
    setReplyTo(null)
    dataService.markRoomRead(roomId)
  }

  const handleSendDm = (e) => {
    if (e) e.preventDefault()
    if (!dmDraft.trim() || !activeThread) return
    dataService.sendDmMessage(activeThread.otherUsername, dmDraft.trim())
    setDmDraft('')
  }

  const handleSendRoom = (e) => {
    if (e) e.preventDefault()
    if (!roomDraft.trim() || !activeRoom) return
    setRoomError('')
    try {
      dataService.sendRoomMessage(activeRoom.id, roomDraft.trim(), replyTo?.id || null)
      setRoomDraft('')
      setReplyTo(null)
    } catch (err) {
      setRoomError(err?.message || 'Unable to send message.')
    }
  }

  // Friends center panel filtered list
  const otherProfiles = allProfiles.filter((p) => p.username !== me)
  const displayedFriends = useMemo(() => {
    const base =
      friendsTab === 'online'
        ? otherProfiles.filter((p) => onlineUserSet.has(p.username))
        : friendsTab === 'following'
        ? otherProfiles.filter((p) => followingSet.has(p.username))
        : friendsTab === 'suggestions'
        ? suggestedProfiles
        : otherProfiles
    const q = friendsSearch.trim().toLowerCase()
    if (!q) return base
    return base.filter((p) =>
      `${p.name} ${p.username} ${p.college} ${(p.skills || []).join(' ')}`.toLowerCase().includes(q)
    )
  }, [friendsTab, otherProfiles, onlineUserSet, followingSet, suggestedProfiles, friendsSearch])

  // Sidebar DM threads + quick-start people
  const sidebarMatches = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase()
    const filteredThreads = q
      ? threads.filter((th) =>
          `${th.otherUsername} ${th.otherProfile?.name || ''} ${th.last_message || ''}`.toLowerCase().includes(q)
        )
      : threads
    const existingPeers = new Set(threads.map((t) => t.otherUsername))
    const quickPeers = otherProfiles
      .filter((p) => !existingPeers.has(p.username))
      .filter((p) => (!q ? true : `${p.name} ${p.username} ${p.college}`.toLowerCase().includes(q)))
    return { filteredThreads, quickPeers }
  }, [threads, otherProfiles, sidebarSearch])

  const activeNowPeers = useMemo(() => {
    return otherProfiles.filter((p) => onlineUserSet.has(p.username)).slice(0, 6)
  }, [otherProfiles, onlineUserSet])

  const totalDmUnread = dataService.getDmUnreadCount()

  return (
    <div
      className={`discord-hub-shell ${mobileShowChat ? 'mobile-chat-open' : ''}`}
      style={{
        display: 'grid',
        gridTemplateColumns: '60px 248px 1fr 240px',
        height: 'clamp(420px, calc(100vh - 245px), 660px)',
        minHeight: '420px',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-hairline)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
      }}
    >
      {/* 1. Far-Left Channel / DM Rail */}
      <div
        className="discord-hub-rail"
        style={{
          backgroundColor: 'var(--bg-surface-raised)',
          borderRight: '1px solid var(--border-hairline)',
          padding: '12px 8px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '8px',
          overflowY: 'auto',
          minHeight: 0,
        }}
      >
        {/* Home / Friends & DMs */}
        <button
          type="button"
          title="Friends & Direct Messages"
          onClick={() => {
            setMode(activeThread ? 'dm' : 'friends')
            setMobileShowChat(false)
          }}
          style={{
            position: 'relative',
            width: '40px',
            height: '40px',
            borderRadius: mode !== 'room' ? '12px' : '20px',
            border: 'none',
            backgroundColor: mode !== 'room' ? 'var(--accent)' : 'var(--bg-surface)',
            color: mode !== 'room' ? '#FFFFFF' : 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            boxShadow: mode !== 'room' ? '0 4px 12px rgba(147, 4, 0, 0.22)' : '0 1px 3px rgba(0,0,0,0.06)',
          }}
        >
          <MessageSquare size={18} />
          {totalDmUnread > 0 && (
            <span
              style={{
                position: 'absolute',
                bottom: '-2px',
                right: '-2px',
                minWidth: '16px',
                height: '16px',
                borderRadius: '999px',
                backgroundColor: '#EF4444',
                color: '#FFFFFF',
                fontSize: '9.5px',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 4px',
                border: '2px solid var(--bg-surface-raised)',
              }}
            >
              {totalDmUnread}
            </span>
          )}
        </button>

        <div style={{ width: '28px', height: '1px', backgroundColor: 'var(--border-hairline)', margin: '2px 0' }} />

        {/* Room Channels */}
        {rooms.map((room) => {
          const isActive = mode === 'room' && activeRoom?.id === room.id
          const unread = roomUnread[room.id] || 0
          const shortLabel = (room.name || room.id).replace(/^#/, '').slice(0, 2).toUpperCase()
          return (
            <button
              key={room.id}
              type="button"
              title={`${room.name} — ${room.topic || ''}`}
              onClick={() => openRoomChannel(room.id)}
              style={{
                position: 'relative',
                width: '40px',
                height: '40px',
                borderRadius: isActive ? '12px' : '20px',
                border: isActive ? '1.5px solid var(--agent-student)' : '1px solid var(--border-hairline)',
                backgroundColor: isActive ? 'var(--agent-student)' : 'var(--bg-surface)',
                color: isActive ? '#FFFFFF' : 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                flexShrink: 0,
              }}
            >
              {shortLabel}
              {unread > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: '-2px',
                    right: '-2px',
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
                    border: '2px solid var(--bg-surface-raised)',
                  }}
                >
                  {unread}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* 2. Inner Navigation & Direct Messages Sidebar */}
      <div
        className="discord-hub-list"
        style={{
          backgroundColor: 'var(--bg-surface-raised)',
          borderRight: '1px solid var(--border-hairline)',
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
        }}
      >
        {/* Top "Find or start a conversation" */}
        <div style={{ padding: '10px', borderBottom: '1px solid var(--border-hairline)' }}>
          <input
            type="text"
            value={sidebarSearch}
            onChange={(e) => setSidebarSearch(e.target.value)}
            placeholder="Find or start a conversation"
            style={{
              width: '100%',
              padding: '7px 10px',
              borderRadius: '6px',
              border: '1px solid var(--border-hairline)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontSize: '12px',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {/* Friends Row */}
          <button
            type="button"
            onClick={() => {
              setMode('friends')
              setActiveThreadId(null)
              setMobileShowChat(true)
            }}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '8px 10px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: mode === 'friends' ? 'var(--bg-surface)' : 'transparent',
              color: mode === 'friends' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontSize: '13px',
              fontWeight: mode === 'friends' ? 700 : 600,
              cursor: 'pointer',
              boxShadow: mode === 'friends' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
            }}
          >
            <Users size={16} />
            <span>Friends</span>
          </button>

          {/* Rooms Quick Jump in Mobile / Narrow Views */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 8px 4px',
              fontSize: '10.5px',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--text-dim)',
            }}
          >
            <span>Direct Messages</span>
            <button
              type="button"
              title="Find someone to DM"
              onClick={() => {
                setMode('friends')
                setFriendsTab('all')
                setMobileShowChat(true)
              }}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: 0 }}
            >
              <Plus size={14} />
            </button>
          </div>

          {sidebarMatches.filteredThreads.map((th) => {
            const isSelected = mode === 'dm' && activeThread?.id === th.id
            return (
              <button
                key={th.id}
                type="button"
                onClick={() => openDmWith(th.otherUsername)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '6px 8px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: isSelected ? 'var(--bg-surface)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                  cursor: 'pointer',
                  boxShadow: isSelected ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                <UserAvatar username={th.otherUsername} size={30} showOnlineDot />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '12.5px',
                      fontWeight: isSelected ? 700 : 600,
                      color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {th.otherProfile?.name || `@${th.otherUsername}`}
                  </div>
                  <div
                    style={{
                      fontSize: '11px',
                      color: 'var(--text-dim)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {th.last_message || `@${th.otherUsername}`}
                  </div>
                </div>
                {th.unreadCount > 0 && (
                  <span
                    style={{
                      minWidth: '17px',
                      height: '17px',
                      borderRadius: '999px',
                      backgroundColor: 'var(--accent)',
                      color: '#FFFFFF',
                      fontSize: '10px',
                      fontWeight: 800,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 4px',
                    }}
                  >
                    {th.unreadCount}
                  </span>
                )}
              </button>
            )
          })}

          {sidebarMatches.quickPeers.length > 0 && (
            <>
              <div
                style={{
                  padding: '10px 8px 4px',
                  fontSize: '10px',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--text-dim)',
                }}
              >
                Classmates
              </div>
              {sidebarMatches.quickPeers.slice(0, 6).map((p) => (
                <button
                  key={p.username}
                  type="button"
                  onClick={() => openDmWith(p.username)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '6px 8px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '9px',
                    cursor: 'pointer',
                  }}
                >
                  <UserAvatar username={p.username} size={28} showOnlineDot />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.name}
                    </div>
                    <div style={{ fontSize: '10.5px', color: 'var(--text-dim)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      @{p.username}
                    </div>
                  </div>
                </button>
              ))}
            </>
          )}
        </div>

        {/* Bottom Current User Bar (clean, no fake voice/mic clutter) */}
        <div
          style={{
            padding: '10px',
            borderTop: '1px solid var(--border-hairline)',
            backgroundColor: 'var(--bg-surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <button
            type="button"
            onClick={() => onOpenProfile && onOpenProfile(me)}
            style={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'transparent',
              border: 'none',
              padding: 0,
              textAlign: 'left',
              cursor: 'pointer',
            }}
            title="View your profile or switch user"
          >
            <UserAvatar username={me} size={30} showOnlineDot />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {myProfile?.name || `@${me}`}
              </div>
              <div style={{ fontSize: '10px', color: '#16A34A', fontWeight: 600 }}>Online · @{me}</div>
            </div>
          </button>
        </div>
      </div>

      {/* 3. Center Main Area: Friends | DM Chat | Channel Room */}
      <div
        className="discord-hub-main"
        style={{
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          minHeight: 0,
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        {/* MODE A: FRIENDS / ONLINE / ALL / SUGGESTIONS */}
        {mode === 'friends' && (
          <>
            <div
              style={{
                padding: '12px 16px',
                borderBottom: '1px solid var(--border-hairline)',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                className="mobile-only"
                onClick={() => setMobileShowChat(false)}
                aria-label="Back to sidebar"
                style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', padding: '2px' }}
              >
                <ArrowLeft size={17} />
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontWeight: 800, fontSize: '14px', color: 'var(--text-primary)' }}>
                <Users size={16} />
                <span>Friends</span>
              </div>
              <div style={{ width: '1px', height: '18px', backgroundColor: 'var(--border-hairline)' }} />
              {[
                { id: 'online', label: 'Online' },
                { id: 'all', label: 'All' },
                { id: 'following', label: 'Following' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFriendsTab(t.id)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: friendsTab === t.id ? 'var(--bg-surface-raised)' : 'transparent',
                    color: friendsTab === t.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontSize: '12.5px',
                    fontWeight: friendsTab === t.id ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {t.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setFriendsTab('suggestions')}
                style={{
                  padding: '5px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: friendsTab === 'suggestions' ? 'var(--agent-student)' : 'var(--accent)',
                  color: '#FFFFFF',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Add Friend
              </button>
            </div>

            <div style={{ padding: '14px 16px 6px' }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
                <input
                  type="text"
                  value={friendsSearch}
                  onChange={(e) => setFriendsSearch(e.target.value)}
                  placeholder="Search friends by name, @username, or college"
                  style={{
                    width: '100%',
                    padding: '8px 12px 8px 34px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface-raised)',
                    color: 'var(--text-primary)',
                    fontSize: '12.5px',
                  }}
                />
              </div>
              <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-dim)', marginTop: '14px' }}>
                {friendsTab} — {displayedFriends.length}
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '4px 16px 16px' }}>
              {displayedFriends.length === 0 ? (
                <div style={{ padding: '40px 16px', textAlign: 'center', fontSize: '13px', color: 'var(--text-dim)' }}>
                  No matching friends right now. Switch to <strong>All</strong> or <strong>Add Friend</strong> to connect with classmates.
                </div>
              ) : (
                displayedFriends.map((p) => {
                  const isOnline = onlineUserSet.has(p.username)
                  const isFollowing = followingSet.has(p.username)
                  return (
                    <div
                      key={p.username}
                      onClick={() => onOpenProfile && onOpenProfile(p.username)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        padding: '10px 10px',
                        borderTop: '1px solid var(--border-hairline)',
                        cursor: 'pointer',
                        borderRadius: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <UserAvatar username={p.username} size={36} showOnlineDot />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>{p.name}</span>
                            <span style={{ fontSize: '11.5px', color: 'var(--text-dim)' }}>@{p.username}</span>
                          </div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {isOnline ? 'Online' : 'Offline'} · {p.college}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => dataService.toggleFollow(p.username)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '6px 12px',
                            borderRadius: 'var(--radius-pill)',
                            border: isFollowing ? '1px solid var(--border-hairline)' : 'none',
                            backgroundColor: isFollowing ? 'var(--bg-surface-raised)' : 'var(--accent)',
                            color: isFollowing ? 'var(--text-secondary)' : '#FFFFFF',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {isFollowing ? <UserCheck size={12} /> : <UserPlus size={12} />}
                          <span>{isFollowing ? 'Following' : 'Follow'}</span>
                        </button>

                        <button
                          type="button"
                          aria-label={`Message @${p.username}`}
                          title="Send Direct Message"
                          onClick={() => openDmWith(p.username)}
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '50%',
                            border: '1px solid var(--border-hairline)',
                            backgroundColor: 'var(--bg-surface-raised)',
                            color: 'var(--text-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <MessageCircle size={15} />
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </>
        )}

        {/* MODE B: DIRECT MESSAGE CONVERSATION */}
        {mode === 'dm' && activeThread && (
          <>
            <div
              style={{
                padding: '10px 14px',
                borderBottom: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface-raised)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <button
                  type="button"
                  className="mobile-only"
                  onClick={() => setMobileShowChat(false)}
                  aria-label="Back to chats"
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', padding: '2px' }}
                >
                  <ArrowLeft size={17} />
                </button>
                <UserAvatar
                  username={activeThread.otherUsername}
                  size={34}
                  showOnlineDot
                  showName
                  subtitle={`@${activeThread.otherUsername}`}
                  onClickProfile={onOpenProfile}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() =>
                    setReportTarget({
                      type: 'profile',
                      id: activeThread.otherUsername,
                      label: `@${activeThread.otherUsername}`,
                    })
                  }
                  title="Report user"
                  style={{ padding: '6px', borderRadius: '50%', border: '1px solid var(--border-hairline)', backgroundColor: 'transparent', color: 'var(--text-dim)', cursor: 'pointer' }}
                >
                  <Flag size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    dataService.blockUser(activeThread.otherUsername)
                    setMode('friends')
                    setActiveThreadId(null)
                  }}
                  title="Block user"
                  style={{ padding: '6px', borderRadius: '50%', border: '1px solid var(--border-hairline)', backgroundColor: 'transparent', color: 'var(--text-dim)', cursor: 'pointer' }}
                >
                  <Ban size={13} />
                </button>
              </div>
            </div>

            <div ref={dmListRef} style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {dmMessages.length === 0 ? (
                <div style={{ margin: 'auto', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-dim)' }}>
                  Say hello to @{activeThread.otherUsername}.
                </div>
              ) : (
                dmMessages.map((m) => {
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
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px', fontSize: '10px', opacity: 0.78, marginTop: '4px' }}>
                        <span>{formatTime(m.created_at)}</span>
                        {isMine && (m.read ? <CheckCheck size={12} /> : <Check size={12} />)}
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            <form
              onSubmit={handleSendDm}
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
                value={dmDraft}
                onChange={(e) => setDmDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSendDm()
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

        {/* MODE C: ROOM CHANNEL CHAT */}
        {mode === 'room' && activeRoom && (
          <>
            <div
              style={{
                padding: '11px 16px',
                borderBottom: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface-raised)',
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
                  aria-label="Back to rooms"
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', padding: '2px' }}
                >
                  <ArrowLeft size={17} />
                </button>
                <Hash size={16} color="var(--agent-student)" />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {(activeRoom.name || activeRoom.id).replace(/^#/, '')}
                  </div>
                  {activeRoom.topic && (
                    <div style={{ fontSize: '11px', color: 'var(--text-dim)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {activeRoom.topic}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div ref={roomListRef} style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {roomMessages.length === 0 ? (
                <div style={{ margin: 'auto', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-dim)' }}>
                  No messages yet in #{(activeRoom.name || activeRoom.id).replace(/^#/, '')}.
                </div>
              ) : (
                roomMessages.map((msg) => {
                  const quoted = msg.reply_to_id ? roomMsgMap.get(msg.reply_to_id) : null
                  const reactions = msg.reactions || {}
                  return (
                    <div
                      key={msg.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                        padding: '8px 10px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--bg-surface-raised)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      {quoted && (
                        <div style={{ fontSize: '11px', color: 'var(--text-dim)', borderLeft: '2px solid var(--agent-student)', paddingLeft: '8px', marginBottom: '2px' }}>
                          Replying to <strong>@{quoted.author_username}</strong>: {String(quoted.body).slice(0, 70)}
                        </div>
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <UserAvatar
                          username={msg.author_username}
                          size={26}
                          showOnlineDot
                          showName
                          showHandle
                          subtitle={formatTime(msg.created_at)}
                          onClickProfile={onOpenProfile}
                        />
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <button
                            type="button"
                            onClick={() => setPickerForMsg((cur) => (cur === msg.id ? null : msg.id))}
                            title="React"
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: '3px' }}
                          >
                            <Smile size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setReplyTo(msg)}
                            title="Reply"
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: '3px' }}
                          >
                            <CornerUpLeft size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setReportTarget({ type: 'room_message', id: msg.id, label: `@${msg.author_username}'s message` })}
                            title="Report"
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: '3px' }}
                          >
                            <Flag size={13} />
                          </button>
                        </div>
                      </div>

                      <div style={{ fontSize: '13px', lineHeight: 1.48, color: 'var(--text-primary)', paddingLeft: '35px', whiteSpace: 'pre-wrap' }}>
                        {renderMentions(msg.body, profileMap, onOpenProfile)}
                      </div>

                      {pickerForMsg === msg.id && (
                        <div style={{ display: 'flex', gap: '4px', paddingLeft: '35px', paddingTop: '2px' }}>
                          {QUICK_REACTIONS.map((em) => (
                            <button
                              key={em}
                              type="button"
                              onClick={() => {
                                dataService.toggleReaction(msg.id, em)
                                setPickerForMsg(null)
                              }}
                              style={{ padding: '2px 7px', borderRadius: '999px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', cursor: 'pointer', fontSize: '12px' }}
                            >
                              {em}
                            </button>
                          ))}
                        </div>
                      )}

                      {Object.keys(reactions).length > 0 && (
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', paddingLeft: '35px', paddingTop: '2px' }}>
                          {Object.entries(reactions).map(([em, users]) => {
                            const mine = users.includes(me)
                            return (
                              <button
                                key={em}
                                type="button"
                                onClick={() => dataService.toggleReaction(msg.id, em)}
                                style={{
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                  border: mine ? '1px solid var(--agent-student)' : '1px solid var(--border-hairline)',
                                  backgroundColor: mine ? 'var(--agent-student-bg)' : 'var(--bg-surface)',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  color: 'var(--text-primary)',
                                  cursor: 'pointer',
                                }}
                              >
                                {em} {users.length}
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>

            {replyTo && (
              <div style={{ padding: '6px 14px', backgroundColor: 'var(--bg-surface-raised)', borderTop: '1px solid var(--border-hairline)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                <span>Replying to <strong>@{replyTo.author_username}</strong>: {String(replyTo.body).slice(0, 60)}</span>
                <button type="button" onClick={() => setReplyTo(null)} style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}>
                  <X size={13} />
                </button>
              </div>
            )}

            {roomError && <div style={{ padding: '4px 14px', fontSize: '11.5px', color: '#DC2626', fontWeight: 600 }}>{roomError}</div>}

            <form
              onSubmit={handleSendRoom}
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
                value={roomDraft}
                onChange={(e) => setRoomDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSendRoom()
                  }
                }}
                placeholder={`Message #${(activeRoom.name || activeRoom.id).replace(/^#/, '')}...`}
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
                aria-label="Send message"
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

      {/* 4. Right Rail: Active Now */}
      <div
        className="discord-hub-active"
        style={{
          borderLeft: '1px solid var(--border-hairline)',
          backgroundColor: 'var(--bg-surface-raised)',
          padding: '16px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          overflowY: 'auto',
          minHeight: 0,
        }}
      >
        <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
          Active Now
        </div>

        {activeNowPeers.length === 0 ? (
          <div
            style={{
              padding: '18px 14px',
              borderRadius: '10px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
              It's quiet for now...
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', lineHeight: 1.45 }}>
              When classmates come online or post in Belagavi rooms, they'll show up here.
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {activeNowPeers.map((peer) => (
              <div
                key={peer.username}
                onClick={() => openDmWith(peer.username)}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-hairline)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <UserAvatar username={peer.username} size={28} showOnlineDot showName subtitle={peer.college} />
                <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                  Click to message @{peer.username}
                </div>
              </div>
            ))}
          </div>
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
